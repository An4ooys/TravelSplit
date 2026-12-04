package com.travelsplit.itinerary.controller;

import com.travelsplit.auth.AccountController;
import com.travelsplit.auth.AccountService;
import com.travelsplit.itinerary.dto.CreateItineraryItemRequest;
import com.travelsplit.itinerary.dto.ItineraryItemResponse;
import com.travelsplit.itinerary.dto.UpdateItineraryItemRequest;
import com.travelsplit.itinerary.service.ItineraryService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/trips/{tripId}/itinerary")
public class ItineraryController {

    private final ItineraryService itinerary;

    public ItineraryController(ItineraryService itinerary) {
        this.itinerary = itinerary;
    }

    record ErrorResponse(String message) {}

    @GetMapping
    public ResponseEntity<List<ItineraryItemResponse>> list(
        @PathVariable UUID tripId,
        HttpServletRequest request
    ) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(itinerary.listItems(tripId, profile.id()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ItineraryItemResponse create(
        @PathVariable UUID tripId,
        @RequestBody CreateItineraryItemRequest input,
        HttpServletRequest request
    ) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        return itinerary.createItem(tripId, profile.id(), input);
    }

    @PatchMapping("/{itemId}")
    public ItineraryItemResponse update(
        @PathVariable UUID tripId,
        @PathVariable UUID itemId,
        @RequestBody UpdateItineraryItemRequest input,
        HttpServletRequest request
    ) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        return itinerary.updateItem(tripId, itemId, profile.id(), input);
    }

    @DeleteMapping("/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
        @PathVariable UUID tripId,
        @PathVariable UUID itemId,
        HttpServletRequest request
    ) {
        AccountService.Profile profile = AccountController.requireProfile(request);
        itinerary.deleteItem(tripId, itemId, profile.id());
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ErrorResponse> handleStatusException(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(new ErrorResponse(error.getReason()));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ErrorResponse> handleBadUuid() {
        return ResponseEntity.badRequest().body(new ErrorResponse("Некорректный идентификатор."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErrorResponse> handleBadPayload() {
        return ResponseEntity.badRequest().body(new ErrorResponse("Некорректный формат данных остановки."));
    }
}
