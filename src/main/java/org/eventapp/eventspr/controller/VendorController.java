package org.eventapp.eventspr.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.model.Booking;
import org.eventapp.eventspr.model.VendorProfile;
import org.eventapp.eventspr.model.VendorService;
import org.eventapp.eventspr.service.VendorServiceManager;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/vendors")
@RequiredArgsConstructor
@Tag(name = "Vendor Profile", description = "Vendor Profile Management APIs")
public class VendorController {
    private final VendorServiceManager vendorServiceManager;

    @GetMapping
    @Operation(summary = "Get all vendors with optional category filter")
    public List<VendorProfile> getAllVendors(@RequestParam(required = false) String category) {
        if (category != null) {
            return vendorServiceManager.getVendorsByCategory(category);
        }
        return vendorServiceManager.getAllVendors();
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Get current vendor profile", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<VendorProfile> getCurrentVendor() {
        return ResponseEntity.ok(vendorServiceManager.getCurrentVendorProfile());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get vendor details by ID")
    public ResponseEntity<VendorProfile> getVendor(@PathVariable UUID id) {
        return ResponseEntity.ok(vendorServiceManager.getVendorById(id));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Update vendor profile", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<VendorProfile> updateProfile(@RequestBody VendorProfile profile) {
        // Assume vendor ID is retrieved from security context or simplified for now
        return ResponseEntity.ok(vendorServiceManager.updateVendorProfile(profile.getId(), profile));
    }

    @GetMapping("/{id}/services")
    @Operation(summary = "Get services offered by a vendor")
    public List<VendorService> getServices(@PathVariable UUID id) {
        return vendorServiceManager.getVendorServices(id);
    }

    @PostMapping("/{id}/services")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Add a new service to vendor profile", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<VendorService> addService(@PathVariable UUID id, @RequestBody VendorService service) {
        return ResponseEntity.ok(vendorServiceManager.addService(id, service));
    }

    @PutMapping("/services/{serviceId}")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Update a specific service", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<VendorService> updateService(@PathVariable UUID serviceId, @RequestBody VendorService service) {
        return ResponseEntity.ok(vendorServiceManager.updateService(serviceId, service));
    }

    @DeleteMapping("/services/{serviceId}")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Delete a specific service", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Void> deleteService(@PathVariable UUID serviceId) {
        vendorServiceManager.deleteService(serviceId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/availabilities")
    @Operation(summary = "Get vendor availabilities")
    public List<org.eventapp.eventspr.model.VendorAvailability> getAvailabilities(@PathVariable UUID id) {
        return vendorServiceManager.getAvailabilities(id);
    }

    @PostMapping("/{id}/availabilities")
    @PreAuthorize("hasRole('VENDOR')")
    @Operation(summary = "Set or update vendor availability", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<org.eventapp.eventspr.model.VendorAvailability> setAvailability(
            @PathVariable UUID id,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate date,
            @RequestParam String status,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(vendorServiceManager.toggleAvailability(id, date, status, reason));
    }

    @PatchMapping("/bookings/{bookingId}/status")
    @PreAuthorize("hasAnyRole('VENDOR', 'ADMIN')")
    @Operation(summary = "Update booking status (accept/reject)", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Booking> updateBookingStatus(@PathVariable UUID bookingId, @RequestParam String status) {
        return ResponseEntity.ok(vendorServiceManager.updateBookingStatus(bookingId, status));
    }

    @PutMapping("/bookings/{bookingId}")
    @PreAuthorize("hasAnyRole('VENDOR', 'ADMIN', 'CLIENT')")
    @Operation(summary = "Update booking details", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Booking> updateBooking(@PathVariable UUID bookingId, @RequestBody Booking booking) {
        return ResponseEntity.ok(vendorServiceManager.updateBooking(bookingId, booking));
    }

    @DeleteMapping("/bookings/{bookingId}")
    @PreAuthorize("hasAnyRole('VENDOR', 'ADMIN', 'CLIENT')")
    @Operation(summary = "Delete a booking", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Void> deleteBooking(@PathVariable UUID bookingId) {
        vendorServiceManager.deleteBooking(bookingId);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/{id}/calendar")
    @PreAuthorize("hasAnyRole('VENDOR', 'ADMIN', 'CLIENT')")
    @Operation(summary = "View a vendor's calendar (bookings and availabilities)")
    public ResponseEntity<org.eventapp.eventspr.dto.VendorCalendarDTO> getVendorCalendar(@PathVariable UUID id) {
        return ResponseEntity.ok(vendorServiceManager.getVendorCalendar(id));
    }

    @GetMapping("/{id}/available-dates")
    @Operation(summary = "Get vendor available dates (public for clients)")
    public ResponseEntity<java.util.List<java.time.LocalDate>> getAvailableDates(@PathVariable UUID id) {
        return ResponseEntity.ok(vendorServiceManager.getAvailableDates(id));
    }

    @PostMapping("/{vendorId}/book")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Book a vendor for a specific date", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Booking> bookVendor(
            @PathVariable UUID vendorId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate date,
            @RequestParam UUID eventId,
            @RequestParam(required = false) UUID packageId) {
        return ResponseEntity.ok(vendorServiceManager.createBookingByDate(vendorId, date, eventId, packageId));
    }

    @PostMapping("/bookings/{bookingId}/confirm")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Client final confirmation of a booking", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Booking> confirmBooking(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(vendorServiceManager.confirmBooking(bookingId));
    }

    @GetMapping("/{vendorId}/notifications/stream")
    @PreAuthorize("hasAnyRole('VENDOR','ADMIN')")
    @Operation(summary = "Subscribe to vendor real-time notifications (SSE)", security = @SecurityRequirement(name = "bearerAuth"))
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter subscribeNotifications(@PathVariable UUID vendorId) {
        return vendorServiceManager.subscribeVendorNotifications(vendorId);
    }
}
