package com.travelsplit.trips.service;

import com.travelsplit.auth.AccountService;
import com.travelsplit.trips.dto.CreateTripRequest;
import com.travelsplit.trips.dto.TripMemberResponse;
import com.travelsplit.trips.dto.TripResponse;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class TripService {

    private static final int MAX_TRIP_DAYS = 366;
    private static final String ORGANIZER_ROLE = "ORGANIZER";

    private final JdbcTemplate jdbc;

    private final TripAccessService access;

    public TripService(JdbcTemplate jdbc, TripAccessService access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @Transactional
    public TripResponse createTrip(AccountService.Profile author, CreateTripRequest input) {
        if (input == null) {
            throw badRequest("Передайте данные поездки.");
        }
        String title = trimToEmpty(input.title());
        String destination = trimToEmpty(input.destination());
        LocalDate startsOn = input.startsOn();
        LocalDate endsOn = input.endsOn();
        String currency = trimToEmpty(input.currency()).isEmpty()
            ? "RUB"
            : trimToEmpty(input.currency()).toUpperCase(Locale.ROOT);
        long budgetMinor = input.budgetMinor() == null ? 0L : input.budgetMinor();
        String description = input.description() == null ? "" : input.description().trim();
        String coverImageUrl = trimToNull(input.coverImageUrl());

        if (title.isEmpty() || title.length() > 150) {
            throw badRequest("Название поездки должно содержать от 1 до 150 символов.");
        }
        if (destination.isEmpty() || destination.length() > 255) {
            throw badRequest("Направление должно содержать от 1 до 255 символов.");
        }
        if (startsOn == null || endsOn == null || endsOn.isBefore(startsOn)
            || ChronoUnit.DAYS.between(startsOn, endsOn) + 1 > MAX_TRIP_DAYS) {
            throw badRequest("Проверьте даты поездки (до 366 дней).");
        }
        if (!currency.matches("[A-Z]{3}")) {
            throw badRequest("Валюта должна состоять из 3 латинских букв.");
        }
        if (budgetMinor < 0) {
            throw badRequest("Бюджет не может быть отрицательным.");
        }
        if (description.length() > 10000) {
            throw badRequest("Описание поездки слишком длинное.");
        }
        if (coverImageUrl != null && coverImageUrl.length() > 500) {
            throw badRequest("Ссылка на обложку слишком длинная.");
        }

        UUID teamId = UUID.randomUUID();
        UUID tripId = UUID.randomUUID();
        String teamName = title.length() > 120 ? title.substring(0, 120) : title;
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC);

        jdbc.update(
            "INSERT INTO teams (id, name, owner_user_id, created_at) VALUES (?, ?, ?, ?)",
            teamId, teamName, author.id(), createdAt
        );
        jdbc.update(
            "INSERT INTO team_memberships (team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)",
            teamId, author.id(), ORGANIZER_ROLE, createdAt
        );
        jdbc.update(
            """
            INSERT INTO trips (id, team_id, title, destination, starts_on, ends_on, currency, budget_minor, description, cover_image_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            tripId, teamId, title, destination, startsOn, endsOn, currency, budgetMinor, description, coverImageUrl, createdAt
        );

        TripMemberResponse authorMember = new TripMemberResponse(
            author.id(),
            author.username(),
            author.name(),
            author.avatarBg(),
            ORGANIZER_ROLE
        );

        return new TripResponse(
            tripId,
            teamId,
            title,
            destination,
            startsOn,
            endsOn,
            currency,
            budgetMinor,
            description,
            coverImageUrl,
            ORGANIZER_ROLE,
            List.of(authorMember),
            createdAt
        );
    }

    @Transactional
    public String updateNotes(UUID tripId, UUID userId, String notes) {
        access.requireMember(tripId, userId);
        if (notes == null || notes.length() > 10000) {
            throw badRequest("Заметка должна содержать не более 10000 символов.");
        }
        if (jdbc.update("UPDATE trips SET description = ? WHERE id = ?", notes, tripId) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Поездка не найдена.");
        }
        return notes;
    }

    @Transactional
    public void deleteTrip(UUID tripId, UUID userId) {
        UUID teamId = access.requireOrganizer(tripId, userId).teamId();
        jdbc.update("DELETE FROM trips WHERE id = ?", tripId);
        jdbc.update("""
            DELETE FROM teams WHERE id = ?
            AND NOT EXISTS (SELECT 1 FROM trips WHERE team_id = ?)
            """, teamId, teamId);
    }

    public List<TripResponse> getTripsForUser(UUID userId) {
        List<TripRow> rows = jdbc.query(
            """
            SELECT t.id, t.team_id, t.title, t.destination, t.starts_on, t.ends_on,
                   t.currency, t.budget_minor, t.description, t.cover_image_url,
                   tm.role, t.created_at
            FROM trips t
            JOIN team_memberships tm ON tm.team_id = t.team_id
            WHERE tm.user_id = ?
            ORDER BY t.starts_on ASC, t.created_at DESC
            """,
            (rs, rowNum) -> readTripRow(rs),
            userId
        );
        if (rows.isEmpty()) {
            return List.of();
        }
        Map<UUID, List<TripMemberResponse>> membersByTeam = loadMembersByTeam(
            rows.stream().map(TripRow::teamId).distinct().toList()
        );
        return rows.stream()
            .map(row -> new TripResponse(
                row.id(),
                row.teamId(),
                row.title(),
                row.destination(),
                row.startsOn(),
                row.endsOn(),
                row.currency(),
                row.budgetMinor(),
                row.description(),
                row.coverImageUrl(),
                row.role(),
                membersByTeam.getOrDefault(row.teamId(), List.of()),
                row.createdAt()
            ))
            .toList();
    }

    private Map<UUID, List<TripMemberResponse>> loadMembersByTeam(List<UUID> teamIds) {
        String placeholders = String.join(",", Collections.nCopies(teamIds.size(), "?"));
        String sql = """
            SELECT tm.team_id, u.id, u.username, u.display_name, u.avatar_color, tm.role
            FROM team_memberships tm
            JOIN users u ON u.id = tm.user_id
            WHERE tm.team_id IN (%s)
            ORDER BY CASE WHEN tm.role = 'ORGANIZER' THEN 0 ELSE 1 END, tm.joined_at ASC
            """.formatted(placeholders);

        Map<UUID, List<TripMemberResponse>> result = new LinkedHashMap<>();
        jdbc.query(sql, rs -> {
            UUID teamId = rs.getObject("team_id", UUID.class);
            TripMemberResponse member = new TripMemberResponse(
                rs.getObject("id", UUID.class),
                rs.getString("username"),
                rs.getString("display_name"),
                rs.getString("avatar_color"),
                rs.getString("role")
            );
            result.computeIfAbsent(teamId, ignored -> new ArrayList<>()).add(member);
        }, teamIds.toArray());
        return result;
    }

    private record TripRow(
        UUID id,
        UUID teamId,
        String title,
        String destination,
        LocalDate startsOn,
        LocalDate endsOn,
        String currency,
        long budgetMinor,
        String description,
        String coverImageUrl,
        String role,
        OffsetDateTime createdAt
    ) {}

    private static TripRow readTripRow(ResultSet rs) throws SQLException {
        return new TripRow(
            rs.getObject("id", UUID.class),
            rs.getObject("team_id", UUID.class),
            rs.getString("title"),
            rs.getString("destination"),
            rs.getObject("starts_on", LocalDate.class),
            rs.getObject("ends_on", LocalDate.class),
            rs.getString("currency"),
            rs.getLong("budget_minor"),
            rs.getString("description"),
            rs.getString("cover_image_url"),
            rs.getString("role"),
            rs.getObject("created_at", OffsetDateTime.class)
        );
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
