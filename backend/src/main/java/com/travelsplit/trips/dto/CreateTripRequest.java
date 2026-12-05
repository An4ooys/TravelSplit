package com.travelsplit.trips.dto;

import java.time.LocalDate;

public record CreateTripRequest(
    String title,
    String destination,
    LocalDate startsOn,
    LocalDate endsOn,
    String currency,
    Long budgetMinor,
    String description,
    String coverImageUrl
) {}
