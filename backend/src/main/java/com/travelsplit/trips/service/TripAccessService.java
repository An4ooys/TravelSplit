package com.travelsplit.trips.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Shared trip access verification for trip sub-resources (itinerary, bookings, expenses, etc.).
 */
@Service
public class TripAccessService {

    private final JdbcTemplate jdbc;

    public TripAccessService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record TripAccess(UUID tripId, UUID teamId, LocalDate startsOn, LocalDate endsOn, String role) {}

    public TripAccess requireMember(UUID tripId, UUID userId) {
        if (tripId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Некорректный идентификатор поездки.");
        }
        var rows = jdbc.query("""
            SELECT t.id, t.team_id, t.starts_on, t.ends_on, tm.role
            FROM trips t
            LEFT JOIN team_memberships tm ON tm.team_id = t.team_id AND tm.user_id = ?
            WHERE t.id = ?
            """,
            (row, number) -> new TripAccess(
                row.getObject("id", UUID.class),
                row.getObject("team_id", UUID.class),
                row.getObject("starts_on", LocalDate.class),
                row.getObject("ends_on", LocalDate.class),
                row.getString("role")
            ),
            userId, tripId
        );
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Поездка не найдена.");
        }
        TripAccess access = rows.get(0);
        if (access.role() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Нет доступа к поездке.");
        }
        return access;
    }

    public TripAccess requireOrganizer(UUID tripId, UUID userId) {
        TripAccess access = requireMember(tripId, userId);
        if (!"ORGANIZER".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Действие доступно только организатору поездки.");
        }
        return access;
    }
}
