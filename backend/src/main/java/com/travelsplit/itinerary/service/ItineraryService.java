package com.travelsplit.itinerary.service;

import com.travelsplit.itinerary.dto.CreateItineraryItemRequest;
import com.travelsplit.itinerary.dto.ItineraryItemResponse;
import com.travelsplit.itinerary.dto.UpdateItineraryItemRequest;
import com.travelsplit.trips.service.TripAccessService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Time;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.UUID;

@Service
public class ItineraryService {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DATE_RU = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    private final JdbcTemplate jdbc;
    private final TripAccessService tripAccess;

    public ItineraryService(JdbcTemplate jdbc, TripAccessService tripAccess) {
        this.jdbc = jdbc;
        this.tripAccess = tripAccess;
    }

    public List<ItineraryItemResponse> listItems(UUID tripId, UUID userId) {
        tripAccess.requireMember(tripId, userId);
        return jdbc.query(
            """
            SELECT id, trip_id, item_date, item_time, title, location, notes, sort_order, created_at
            FROM itinerary_items
            WHERE trip_id = ?
            ORDER BY item_date ASC, sort_order ASC, item_time ASC NULLS LAST, created_at ASC
            """,
            (rs, rowNum) -> readRow(rs),
            tripId
        );
    }

    @Transactional
    public ItineraryItemResponse createItem(UUID tripId, UUID userId, CreateItineraryItemRequest input) {
        TripAccessService.TripAccess access = tripAccess.requireMember(tripId, userId);
        if (input == null) {
            throw badRequest("Передайте данные остановки.");
        }

        LocalDate date = input.date();
        validateDateInTripRange(date, access);

        String title = validateTitle(input.title());
        String location = validateLocation(input.location());
        String notes = validateNotes(input.notes());
        LocalTime time = parseTime(input.time());

        int sortOrder;
        if (input.sortOrder() != null) {
            if (input.sortOrder() < 0) {
                throw badRequest("Порядок сортировки не может быть отрицательным.");
            }
            sortOrder = input.sortOrder();
        } else {
            Integer maxOrder = jdbc.queryForObject(
                "SELECT COALESCE(MAX(sort_order), -1) FROM itinerary_items WHERE trip_id = ? AND item_date = ?",
                Integer.class,
                tripId, date
            );
            sortOrder = (maxOrder == null ? -1 : maxOrder) + 1;
        }

        UUID id = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC);

        jdbc.update(
            """
            INSERT INTO itinerary_items (id, trip_id, item_date, item_time, title, location, notes, sort_order, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            id, tripId, date, time == null ? null : Time.valueOf(time), title, location, notes, sortOrder, createdAt
        );

        return new ItineraryItemResponse(
            id,
            tripId,
            date,
            time == null ? null : time.format(TIME_FORMAT),
            title,
            location,
            notes,
            sortOrder,
            createdAt
        );
    }

    @Transactional
    public ItineraryItemResponse updateItem(UUID tripId, UUID itemId, UUID userId, UpdateItineraryItemRequest input) {
        TripAccessService.TripAccess access = tripAccess.requireMember(tripId, userId);
        if (itemId == null) {
            throw badRequest("Некорректный идентификатор остановки.");
        }
        if (input == null) {
            throw badRequest("Передайте данные для обновления остановки.");
        }

        var rows = jdbc.query(
            """
            SELECT id, trip_id, item_date, item_time, title, location, notes, sort_order, created_at
            FROM itinerary_items
            WHERE id = ? AND trip_id = ?
            """,
            (rs, rowNum) -> readRow(rs),
            itemId, tripId
        );
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Остановка не найдена.");
        }
        ItineraryItemResponse existing = rows.get(0);

        LocalDate nextDate = input.date() != null ? input.date() : existing.date();
        validateDateInTripRange(nextDate, access);

        String nextTitle = input.title() != null ? validateTitle(input.title()) : existing.title();
        String nextLocation = input.location() != null ? validateLocation(input.location()) : existing.location();
        String nextNotes = input.notes() != null ? validateNotes(input.notes()) : existing.notes();

        LocalTime nextTime;
        if (Boolean.TRUE.equals(input.clearTime()) || (input.time() != null && input.time().isBlank())) {
            nextTime = null;
        } else if (input.time() != null) {
            nextTime = parseTime(input.time());
        } else {
            nextTime = existing.time() == null ? null : LocalTime.parse(existing.time(), TIME_FORMAT);
        }

        int nextSortOrder = existing.sortOrder();
        if (input.sortOrder() != null) {
            if (input.sortOrder() < 0) {
                throw badRequest("Порядок сортировки не может быть отрицательным.");
            }
            nextSortOrder = input.sortOrder();
        }

        jdbc.update(
            """
            UPDATE itinerary_items
            SET item_date = ?, item_time = ?, title = ?, location = ?, notes = ?, sort_order = ?
            WHERE id = ? AND trip_id = ?
            """,
            nextDate,
            nextTime == null ? null : Time.valueOf(nextTime),
            nextTitle,
            nextLocation,
            nextNotes,
            nextSortOrder,
            itemId,
            tripId
        );

        return new ItineraryItemResponse(
            existing.id(),
            existing.tripId(),
            nextDate,
            nextTime == null ? null : nextTime.format(TIME_FORMAT),
            nextTitle,
            nextLocation,
            nextNotes,
            nextSortOrder,
            existing.createdAt()
        );
    }

    @Transactional
    public void deleteItem(UUID tripId, UUID itemId, UUID userId) {
        tripAccess.requireMember(tripId, userId);
        if (itemId == null) {
            throw badRequest("Некорректный идентификатор остановки.");
        }
        int deleted = jdbc.update(
            "DELETE FROM itinerary_items WHERE id = ? AND trip_id = ?",
            itemId, tripId
        );
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Остановка не найдена.");
        }
    }

    private static void validateDateInTripRange(LocalDate date, TripAccessService.TripAccess access) {
        if (date == null) {
            throw badRequest("Укажите дату остановки.");
        }
        if (date.isBefore(access.startsOn()) || date.isAfter(access.endsOn())) {
            throw badRequest(String.format(
                "Дата остановки должна входить в даты поездки (%s — %s).",
                access.startsOn().format(DATE_RU),
                access.endsOn().format(DATE_RU)
            ));
        }
    }

    private static String validateTitle(String rawTitle) {
        String title = rawTitle == null ? "" : rawTitle.trim();
        if (title.isEmpty() || title.length() > 200) {
            throw badRequest("Название остановки должно содержать от 1 до 200 символов.");
        }
        return title;
    }

    private static String validateLocation(String rawLocation) {
        if (rawLocation == null) return null;
        String trimmed = rawLocation.trim();
        if (trimmed.isEmpty()) return null;
        if (trimmed.length() > 255) {
            throw badRequest("Местоположение не должно превышать 255 символов.");
        }
        return trimmed;
    }

    private static String validateNotes(String rawNotes) {
        if (rawNotes == null) return null;
        String trimmed = rawNotes.trim();
        if (trimmed.isEmpty()) return null;
        if (trimmed.length() > 5000) {
            throw badRequest("Заметка к остановке слишком длинная (максимум 5000 символов).");
        }
        return trimmed;
    }

    private static LocalTime parseTime(String rawTime) {
        if (rawTime == null || rawTime.isBlank()) {
            return null;
        }
        String trimmed = rawTime.trim();
        try {
            return LocalTime.parse(trimmed, DateTimeFormatter.ISO_LOCAL_TIME);
        } catch (DateTimeParseException ignored) {
            try {
                return LocalTime.parse(trimmed, TIME_FORMAT);
            } catch (DateTimeParseException e) {
                throw badRequest("Время остановки должно быть в формате ЧЧ:ММ.");
            }
        }
    }

    private static ItineraryItemResponse readRow(ResultSet rs) throws SQLException {
        Time sqlTime = rs.getTime("item_time");
        String timeStr = sqlTime == null ? null : sqlTime.toLocalTime().format(TIME_FORMAT);
        return new ItineraryItemResponse(
            rs.getObject("id", UUID.class),
            rs.getObject("trip_id", UUID.class),
            rs.getObject("item_date", LocalDate.class),
            timeStr,
            rs.getString("title"),
            rs.getString("location"),
            rs.getString("notes"),
            rs.getInt("sort_order"),
            rs.getObject("created_at", OffsetDateTime.class)
        );
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
