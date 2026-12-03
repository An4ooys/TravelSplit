package com.travelsplit.trips.dto;

import java.util.UUID;

public record TripMemberResponse(
    UUID id,
    String username,
    String displayName,
    String avatarColor,
    String role
) {}
