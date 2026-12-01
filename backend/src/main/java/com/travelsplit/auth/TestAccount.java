package com.travelsplit.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
@ConditionalOnProperty(prefix = "travelsplit.test-account", name = "enabled", havingValue = "true")
class TestAccount implements ApplicationRunner {
    record Seed(UUID id, String username, String displayName, String avatarColor) {}

    static final Seed DEMO = new Seed(UUID.fromString("dedce501-b0ed-4348-a318-1dfcadab0002"), "demo", "Путешественник", "#3d6b7b");
    private static final List<Seed> SEEDS = List.of(
        new Seed(UUID.fromString("dedce501-b0ed-4348-a318-1dfcadab0001"), "admin", "Админ", "#3b6555"),
        DEMO
    );

    static boolean hasId(UUID id) {
        return SEEDS.stream().anyMatch(seed -> seed.id().equals(id));
    }

    static boolean hasUsername(String username) {
        return SEEDS.stream().anyMatch(seed -> seed.username().equals(username));
    }

    private final AccountService accounts;
    private final String password;
    private final String address;

    TestAccount(AccountService accounts, @Value("${travelsplit.test-account.password:}") String password,
                @Value("${server.address:127.0.0.1}") String address) {
        this.accounts = accounts;
        this.password = password;
        this.address = address;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!Set.of("127.0.0.1", "::1", "localhost").contains(address)) {
            throw new IllegalStateException("The test account requires a loopback server address");
        }
        if (password.isBlank() || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("Set TRAVELSPLIT_TEST_ACCOUNT_PASSWORD when enabling the test account");
        }
        for (var seed : SEEDS) {
            accounts.provisionTestAccount(seed, password);
        }
    }
}
