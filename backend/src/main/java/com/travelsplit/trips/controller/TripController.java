package com.travelsplit.trips.controller;

import com.travelsplit.auth.AccountController;
import com.travelsplit.auth.AccountService;
import com.travelsplit.trips.dto.CreateTripRequest;
import com.travelsplit.trips.dto.TripResponse;
import com.travelsplit.trips.service.TripService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
public class TripController {

    private final TripService trips;

    public TripController(TripService trips) {
        this.trips = trips;
    }

    record ErrorResponse(String message) {}

    @PostMapping("/api/trips")
    @ResponseStatus(HttpStatus.CREATED)
    public TripResponse createTrip(@RequestBody CreateTripRequest input, HttpServletRequest request) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        return trips.createTrip(profile, input);
    }

    @GetMapping("/api/me/trips")
    public ResponseEntity<List<TripResponse>> myTrips(HttpServletRequest request) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(trips.getTripsForUser(profile.id()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ErrorResponse> handle(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(new ErrorResponse(error.getReason()));
    }
}
