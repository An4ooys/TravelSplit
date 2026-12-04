package com.travelsplit.itinerary.dto;

import java.time.LocalDate;

public record CreateItineraryItemRequest(
    LocalDate date,
    String time,
    String title,
    String location,
    String notes,
    Integer sortOrder
) {}
