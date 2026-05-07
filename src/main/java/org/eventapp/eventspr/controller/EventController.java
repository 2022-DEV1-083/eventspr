package org.eventapp.eventspr.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.dto.SimulationRequest;
import org.eventapp.eventspr.model.Booking;
import org.eventapp.eventspr.model.Event;
import org.eventapp.eventspr.model.PackageOffer;
import org.eventapp.eventspr.repository.BookingRepository;
import org.eventapp.eventspr.service.EventManager;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/events")
@RequiredArgsConstructor
@Tag(name = "Event Management", description = "Endpoints for creating and managing events and AI packages")
@SecurityRequirement(name = "bearerAuth")
public class EventController {
    private final EventManager eventManager;
    private final BookingRepository bookingRepository;

    @PostMapping
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Create a new event")
    public ResponseEntity<Event> createEvent(@RequestBody Event event) {
        return ResponseEntity.ok(eventManager.createEvent(event));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Get current user's events")
    public List<Event> getMyEvents(@RequestParam(required = false) @io.swagger.v3.oas.annotations.Parameter(description = "UUID of the client", example = "00000000-0000-0000-0000-000000000002") UUID clientId) {
        if (clientId == null) {
            throw new IllegalArgumentException("Client ID is required");
        }
        return eventManager.getClientEvents(clientId);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('CLIENT', 'ADMIN')")
    @Operation(summary = "Get event details")
    public ResponseEntity<Event> getEvent(@PathVariable UUID id) {
        return ResponseEntity.ok(eventManager.getEvent(id));
    }

    @PostMapping("/{id}/generate-packages")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Generate AI-powered packages for an event")
    public List<PackageOffer> generatePackages(@PathVariable UUID id) {
        return eventManager.generatePackages(id);
    }

    @PostMapping("/simulate")
    @Operation(summary = "Simulate packages without creating an event (Public)")
    public List<PackageOffer> simulatePackages(@RequestBody SimulationRequest request) {
        return eventManager.simulatePackages(request);
    }

    @PostMapping("/packages/{packageId}/book")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Confirm and book a package")
    public ResponseEntity<List<org.eventapp.eventspr.model.Booking>> bookPackage(@PathVariable UUID packageId) {
        return ResponseEntity.ok(eventManager.bookPackage(packageId));
    }

    @GetMapping("/clients/{clientId}/calendar")
    @PreAuthorize("hasAnyRole('CLIENT', 'ADMIN')")
    @Operation(summary = "View a client's calendar (bookings)")
    public List<Booking> getClientCalendar(@PathVariable UUID clientId) {
        return bookingRepository.findByClientId(clientId);
    }
}
