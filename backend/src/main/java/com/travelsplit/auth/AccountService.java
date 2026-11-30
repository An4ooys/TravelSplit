package com.travelsplit.auth;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class AccountService {
    static final Set<String> DEMO_NAMES = Set.of("anna", "ivan", "maria", "dmitry");
    private static final String PROFILE_FIELDS = "id, username, display_name, email, avatar_color";
    private final JdbcTemplate jdbc;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final SecureRandom random = new SecureRandom();
    private final String missingUserHash = passwords.encode(UUID.randomUUID().toString());

    public AccountService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Profile(UUID id, String username, String name, String email, String avatarBg) {}
    public record Registration(String username, String name, String email, String password, String avatarBg) {
        @Override public String toString() { return "Registration[redacted]"; }
    }
    private record StoredAccount(Profile profile, String hash) {}

    public Profile register(Registration input) {
        String username = normalize(input.username()).replaceFirst("^@", "");
        String name = input.name() == null ? "" : input.name().trim();
        String email = normalize(input.email());
        String password = input.password();
        String avatar = input.avatarBg();
        if (!username.matches("[a-z0-9_.-]{3,24}") || name.isEmpty() || name.length() > 100
            || email.length() > 254 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
            || password == null || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Проверьте имя, username, email и пароль (от 8 символов).");
        }
        if (DEMO_NAMES.contains(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Это имя выделено для демо-профиля.");
        }
        if (avatar == null || !avatar.matches("#[0-9a-fA-F]{6}")) avatar = "#3b6555";
        UUID id = UUID.randomUUID();
        try {
            jdbc.update("INSERT INTO users (id, username, display_name, email, password_hash, avatar_color) VALUES (?, ?, ?, ?, ?, ?)",
                id, username, name, email, passwords.encode(password), avatar);
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username или email уже занят.");
        }
        return new Profile(id, username, name, email, avatar);
    }

    public Profile login(String identifier, String password) {
        String key = normalize(identifier).replaceFirst("^@", "");
        if (key.length() > 254 || password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalidCredentials();
        }
        var matches = jdbc.query("SELECT " + PROFILE_FIELDS + ", password_hash FROM users WHERE (LOWER(username) = ? OR LOWER(email) = ?) AND password_hash IS NOT NULL",
            (row, number) -> new StoredAccount(new Profile(row.getObject("id", UUID.class), row.getString("username"), row.getString("display_name"),
                row.getString("email"), row.getString("avatar_color")), row.getString("password_hash")), key, key);
        StoredAccount account = matches.isEmpty() ? null : matches.get(0);
        if (!passwords.matches(password, account == null ? missingUserHash : account.hash()) || account == null) throw invalidCredentials();
        return account.profile();
    }

    @Transactional
    public String createLinkCode(Profile profile) {
        jdbc.queryForObject("SELECT username FROM users WHERE id = ? FOR UPDATE", String.class, profile.id());
        jdbc.update("DELETE FROM telegram_link_codes WHERE username = ? OR expires_at <= CURRENT_TIMESTAMP", profile.username());
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        try {
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8)));
            jdbc.update("INSERT INTO telegram_link_codes (code_hash, username, expires_at) VALUES (?, ?, ?)",
                hash, profile.username(), OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(10));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
        return code;
    }

    private static ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Неверный логин или пароль.");
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
