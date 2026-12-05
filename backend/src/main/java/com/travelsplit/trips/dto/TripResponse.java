package com.travelsplit.trips.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record TripResponse(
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
    List<TripMemberResponse> members,
    OffsetDateTime createdAt
) {}
