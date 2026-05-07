package org.eventapp.eventspr.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.dto.*;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@Tag(name = "Admin Management", description = "Endpoints for platform administration")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;
    private final VendorProfileRepository vendorProfileRepository;
    private final ReviewRepository reviewRepository;
    private final PackageOfferRepository packageOfferRepository;
    private final VendorServiceRepository vendorServiceRepository;
    private final org.eventapp.eventspr.service.VendorServiceManager vendorServiceManager;

    @DeleteMapping("/clear-data")
    @Transactional
    @Operation(summary = "Clear all bookings, reviews, and events (Caution!)")
    public ResponseEntity<String> clearData() {
        reviewRepository.deleteAll();
        bookingRepository.deleteAll();
        // Clear events
        eventRepository.deleteAll();
        
        // Reset vendor ratings and review counts
        List<VendorProfile> vendors = vendorProfileRepository.findAll();
        vendors.forEach(v -> {
            v.setRating(BigDecimal.ZERO);
            v.setReviewCount(0);
        });
        vendorProfileRepository.saveAll(vendors);

        return ResponseEntity.ok("All bookings, reviews, and events have been cleared.");
    }

    @GetMapping("/users")
    @Operation(summary = "Get all users")
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToUserDTO)
                .collect(Collectors.toList());
    }

    @GetMapping("/events")
    @Operation(summary = "Get all events")
    public List<EventDTO> getAllEvents() {
        return eventRepository.findAll().stream()
                .map(this::convertToEventDTO)
                .collect(Collectors.toList());
    }

    @GetMapping("/payments")
    @Operation(summary = "Get all payments and payment statuses")
    public List<PaymentStatusDTO> getAllPaymentStatuses() {
        return bookingRepository.findAll().stream()
                .map(booking -> PaymentStatusDTO.builder()
                        .bookingId(booking.getId())
                        .eventName(booking.getEvent() != null ? booking.getEvent().getEventType() + " " + booking.getEvent().getEventDate() : "N/A")
                        .clientName(booking.getClient() != null ? booking.getClient().getFullName() : "N/A")
                        .vendorName(booking.getVendor() != null ? booking.getVendor().getBusinessName() : "N/A")
                        .totalAmount(booking.getTotalAmount())
                        .paidAmount(booking.getPaidAmount())
                        .remainingAmount(booking.getTotalAmount().subtract(booking.getPaidAmount()))
                        .status(booking.getStatus())
                        .build())
                .collect(Collectors.toList());
    }

    @GetMapping("/stats")
    @Operation(summary = "Get platform statistics")
    public ResponseEntity<?> getStats() {
        System.out.println("[DEBUG_LOG] AdminController - getStats called");
        long users = userRepository.count();
        long events = eventRepository.count();
        long vendors = vendorProfileRepository.count();
        BigDecimal totalVolume = bookingRepository.findAll().stream()
                .map(Booking::getTotalAmount)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal commissions = totalVolume.multiply(new BigDecimal("0.10")); // 10% commission simulation

        return ResponseEntity.ok(java.util.Map.of(
            "totalUsers", users,
            "totalEvents", events,
            "totalVendors", vendors,
            "totalVolume", totalVolume,
            "totalCommissions", commissions
        ));
    }

    @DeleteMapping("/users/{id}")
    @Operation(summary = "Delete a user")
    public ResponseEntity<Void> deleteUser(@PathVariable UUID id) {
        userRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/users/{id}")
    @Operation(summary = "Full update of a user (Admin only)")
    @Transactional
    public ResponseEntity<UserDTO> updateUser(@PathVariable UUID id, @RequestBody AdminUserUpdateDTO updateDTO) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (updateDTO.getFullName() != null) user.setFullName(updateDTO.getFullName());
        if (updateDTO.getPhone() != null) user.setPhone(updateDTO.getPhone());
        
        if (updateDTO.getRoles() != null) {
            // Clear and replace roles
            user.getRoles().clear();
            user.getRoles().addAll(updateDTO.getRoles());
        }
        
        if (updateDTO.getActive() != null) user.setActive(updateDTO.getActive());
        if (updateDTO.getVerified() != null) user.setVerified(updateDTO.getVerified());

        return ResponseEntity.ok(convertToUserDTO(userRepository.save(user)));
    }

    @GetMapping("/users/{id}/bookings")
    @Operation(summary = "Get booking history for a specific user")
    public List<BookingDTO> getUserBookingHistory(@PathVariable UUID id) {
        return bookingRepository.findByClientId(id).stream()
                .map(this::convertToBookingDTO)
                .collect(Collectors.toList());
    }

    @PutMapping("/bookings/{id}")
    @Operation(summary = "Update reservation data")
    public ResponseEntity<BookingDTO> updateBooking(@PathVariable UUID id, @RequestBody Booking bookingUpdates) {
        return ResponseEntity.ok(convertToBookingDTO(vendorServiceManager.updateBooking(id, bookingUpdates)));
    }

    @PutMapping("/packages/{id}")
    @Operation(summary = "Update package data")
    public ResponseEntity<PackageOffer> updatePackage(@PathVariable UUID id, @RequestBody PackageOffer packageUpdates) {
        PackageOffer pkg = packageOfferRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Package not found"));

        if (packageUpdates.getName() != null) pkg.setName(packageUpdates.getName());
        if (packageUpdates.getTier() != null) pkg.setTier(packageUpdates.getTier());
        if (packageUpdates.getTotalPrice() != null) pkg.setTotalPrice(packageUpdates.getTotalPrice());
        if (packageUpdates.getDiscountPercent() != null) pkg.setDiscountPercent(packageUpdates.getDiscountPercent());
        if (packageUpdates.getFinalPrice() != null) pkg.setFinalPrice(packageUpdates.getFinalPrice());
        if (packageUpdates.getStatus() != null) pkg.setStatus(packageUpdates.getStatus());

        return ResponseEntity.ok(packageOfferRepository.save(pkg));
    }

    @GetMapping("/packages")
    @Operation(summary = "Get all packages (Admin only)")
    public ResponseEntity<List<PackageOfferDTO>> getAllPackages() {
        System.out.println("[DEBUG_LOG] AdminController - getAllPackages called");
        List<PackageOfferDTO> packages = packageOfferRepository.findAll().stream()
                .map(this::convertToPackageOfferDTO)
                .collect(Collectors.toList());
        System.out.println("[DEBUG_LOG] AdminController - Found packages: " + packages.size());
        return ResponseEntity.ok(packages);
    }

    @GetMapping("/vendors")
    @Operation(summary = "Get all vendors with services")
    public List<VendorDTO> getAllVendors() {
        System.out.println("[DEBUG_LOG] AdminController - getAllVendors called");
        List<VendorDTO> vendors = vendorProfileRepository.findAll().stream()
                .map(this::convertToVendorDTO)
                .collect(Collectors.toList());
        System.out.println("[DEBUG_LOG] AdminController - Found vendors: " + vendors.size());
        return vendors;
    }

    @PostMapping("/vendors/{vendorId}/services")
    @Operation(summary = "Add service to vendor")
    public ResponseEntity<VendorDTO.ServiceDTO> addService(@PathVariable UUID vendorId, @RequestBody VendorDTO.ServiceDTO serviceDTO) {
        VendorProfile vendor = vendorProfileRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        VendorService service = VendorService.builder()
                .vendor(vendor)
                .name(serviceDTO.getName())
                .description(serviceDTO.getDescription())
                .price(serviceDTO.getPrice())
                .priceType(serviceDTO.getPriceType() != null ? serviceDTO.getPriceType() : "fixed")
                .active(true)
                .build();

        VendorService saved = vendorServiceRepository.save(service);
        return ResponseEntity.ok(VendorDTO.ServiceDTO.builder()
                .id(saved.getId())
                .name(saved.getName())
                .description(saved.getDescription())
                .price(saved.getPrice())
                .priceType(saved.getPriceType())
                .active(saved.isActive())
                .build());
    }

    @PostMapping("/vendors/{vendorId}/packages")
    @Operation(summary = "Add package to vendor's event (simulation)")
    public ResponseEntity<PackageOfferDTO> addPackageToVendor(@PathVariable UUID vendorId, @RequestBody PackageOfferDTO packageDTO) {
        // En tant qu'admin, on peut vouloir créer un package directement lié à un événement
        // Mais ici la demande est d'ajouter un package "proposé" par le vendor
        // Pour simplifier, nous allons permettre de créer un package orphelin ou lié à un événement existant
        
        PackageOffer pkg = PackageOffer.builder()
                .name(packageDTO.getName())
                .tier(packageDTO.getTier() != null ? packageDTO.getTier() : "essential")
                .totalPrice(packageDTO.getTotalPrice())
                .discountPercent(packageDTO.getDiscountPercent() != null ? packageDTO.getDiscountPercent() : java.math.BigDecimal.ZERO)
                .finalPrice(packageDTO.getFinalPrice())
                .status("proposed")
                .build();

        PackageOffer saved = packageOfferRepository.save(pkg);
        return ResponseEntity.ok(convertToPackageOfferDTO(saved));
    }

    private BookingDTO convertToBookingDTO(Booking booking) {
        if (booking == null) return null;
        java.math.BigDecimal remaining = booking.getTotalAmount()
                .subtract(booking.getPaidAmount() != null ? booking.getPaidAmount() : java.math.BigDecimal.ZERO)
                .subtract(booking.getDiscountAmount() != null ? booking.getDiscountAmount() : java.math.BigDecimal.ZERO);
        if (remaining.compareTo(java.math.BigDecimal.ZERO) < 0) remaining = java.math.BigDecimal.ZERO;

        return BookingDTO.builder()
                .id(booking.getId())
                .eventId(booking.getEvent() != null ? booking.getEvent().getId() : null)
                .eventName(booking.getEvent() != null ? (booking.getEvent().getEventType() + " " + booking.getEvent().getEventDate()) : null)
                .packageId(booking.getPackageOffer() != null ? booking.getPackageOffer().getId() : null)
                .packageName(booking.getPackageOffer() != null ? booking.getPackageOffer().getName() : null)
                .clientId(booking.getClient() != null ? booking.getClient().getId() : null)
                .clientName(booking.getClient() != null ? booking.getClient().getFullName() : null)
                .vendorId(booking.getVendor() != null ? booking.getVendor().getId() : null)
                .vendorBusinessName(booking.getVendor() != null ? booking.getVendor().getBusinessName() : null)
                .bookingDate(booking.getBookingDate())
                .totalAmount(booking.getTotalAmount())
                .paidAmount(booking.getPaidAmount())
                .discountPercent(booking.getDiscountPercent())
                .discountAmount(booking.getDiscountAmount())
                .remainingAmount(remaining)
                .status(booking.getStatus())
                .event(convertToEventDTO(booking.getEvent()))
                .build();
    }

    private VendorDTO convertToVendorDTO(VendorProfile vendor) {
        if (vendor == null) return null;
        return VendorDTO.builder()
                .id(vendor.getId())
                .userId(vendor.getUser() != null ? vendor.getUser().getId() : null)
                .businessName(vendor.getBusinessName())
                .category(vendor.getCategory())
                .description(vendor.getDescription())
                .location(vendor.getLocation())
                .basePrice(vendor.getBasePrice())
                .priceRange(vendor.getPriceRange())
                .rating(vendor.getRating())
                .reviewCount(vendor.getReviewCount())
                .verified(vendor.isVerified())
                .workingHourStart(vendor.getWorkingHourStart())
                .workingHourEnd(vendor.getWorkingHourEnd())
                .services(vendor.getServices().stream()
                        .map(s -> VendorDTO.ServiceDTO.builder()
                                .id(s.getId())
                                .name(s.getName())
                                .description(s.getDescription())
                                .price(s.getPrice())
                                .priceType(s.getPriceType())
                                .active(s.isActive())
                                .build())
                        .collect(Collectors.toList()))
                .build();
    }

    private UserDTO convertToUserDTO(User user) {
        if (user == null) return null;
        return UserDTO.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .verified(user.isVerified())
                .active(user.isActive())
                .createdAt(user.getCreatedAt())
                .roles(user.getRoles())
                .build();
    }

    private EventDTO convertToEventDTO(Event event) {
        if (event == null) return null;
        return EventDTO.builder()
                .id(event.getId())
                .eventType(event.getEventType())
                .eventDate(event.getEventDate())
                .guestCount(event.getGuestCount())
                .budget(event.getBudget())
                .location(event.getLocation())
                .description(event.getDescription())
                .status(event.getStatus())
                .createdAt(event.getCreatedAt())
                .client(convertToUserDTO(event.getClient()))
                .build();
    }

    private PackageOfferDTO convertToPackageOfferDTO(PackageOffer pkg) {
        if (pkg == null) return null;
        return PackageOfferDTO.builder()
                .id(pkg.getId())
                .name(pkg.getName())
                .tier(pkg.getTier())
                .totalPrice(pkg.getTotalPrice())
                .discountPercent(pkg.getDiscountPercent())
                .finalPrice(pkg.getFinalPrice())
                .status(pkg.getStatus())
                .eventId(pkg.getEvent() != null ? pkg.getEvent().getId() : null)
                .eventType(pkg.getEvent() != null ? pkg.getEvent().getEventType() : null)
                .build();
    }

    @PatchMapping("/users/{id}/status")
    @Operation(summary = "Toggle user active status (block/unblock)")
    public ResponseEntity<UserDTO> toggleUserStatus(@PathVariable UUID id, @RequestParam boolean active) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setActive(active);
        return ResponseEntity.ok(convertToUserDTO(userRepository.save(user)));
    }

    private VendorAvailabilityDTO convertToVendorAvailabilityDTO(VendorAvailability va) {
        if (va == null) return null;
        return VendorAvailabilityDTO.builder()
                .id(va.getId())
                .date(va.getDate())
                .status(va.getStatus())
                .build();
    }

    @GetMapping("/{id}/calendar")
    @PreAuthorize("hasAnyRole('VENDOR', 'ADMIN')")
    @Operation(summary = "View a vendor's calendar (bookings and availabilities)")
    public ResponseEntity<VendorCalendarDTO> getVendorCalendar(@PathVariable UUID id) {
        return ResponseEntity.ok(vendorServiceManager.getVendorCalendar(id));
    }
}
