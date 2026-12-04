package com.travelsplit.itinerary.dto;

import java.time.LocalDate;

public record UpdateItineraryItemRequest(
    LocalDate date,
    String time,
    Boolean clearTime,
    String title,
    String location,
    String notes,
    Integer sortOrder
) {}
