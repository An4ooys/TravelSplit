package com.travelsplit.itinerary.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ItineraryItemResponse(
    UUID id,
    UUID tripId,
    LocalDate date,
    String time,
    String title,
    String location,
    String notes,
    int sortOrder,
    OffsetDateTime createdAt
) {}
