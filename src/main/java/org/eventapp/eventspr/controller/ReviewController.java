package org.eventapp.eventspr.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.model.Review;
import org.eventapp.eventspr.model.User;
import org.eventapp.eventspr.model.VendorProfile;
import org.eventapp.eventspr.repository.BookingRepository;
import org.eventapp.eventspr.repository.ReviewRepository;
import org.eventapp.eventspr.repository.UserRepository;
import org.eventapp.eventspr.repository.VendorProfileRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reviews")
@RequiredArgsConstructor
@Tag(name = "Review Management", description = "Endpoints for vendor reviews")
@SecurityRequirement(name = "bearerAuth")
public class ReviewController {
    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final VendorProfileRepository vendorProfileRepository;
    private final UserRepository userRepository;

    @GetMapping("/vendor/{vendorId}")
    @Operation(summary = "Get reviews for a vendor")
    public List<Review> getVendorReviews(@PathVariable UUID vendorId) {
        return reviewRepository.findByVendorId(vendorId);
    }

    @PostMapping("/vendor/{vendorId}")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Add a review for a vendor")
    public ResponseEntity<?> addReview(@PathVariable UUID vendorId, @RequestBody Review reviewRequest, @RequestParam UUID clientId) {
        // Validation: Check if client has a completed booking with this vendor
        boolean hasCompletedBooking = bookingRepository.existsByClientIdAndVendorIdAndStatus(clientId, vendorId, "completed");
        
        if (!hasCompletedBooking) {
            return ResponseEntity.badRequest().body("You can only review vendors after a completed booking.");
        }

        // Check if already reviewed
        if (reviewRepository.existsByClientIdAndVendorId(clientId, vendorId)) {
            return ResponseEntity.badRequest().body("You have already reviewed this vendor.");
        }

        VendorProfile vendor = vendorProfileRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));

        Review review = Review.builder()
                .vendor(vendor)
                .client(client)
                .rating(reviewRequest.getRating())
                .comment(reviewRequest.getComment())
                .approved(true) // Auto-approve for now
                .build();

        Review saved = reviewRepository.save(review);
        
        // Update vendor rating (simplified logic)
        updateVendorRating(vendor);

        return ResponseEntity.ok(saved);
    }

    @GetMapping("/can-review")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Check if client can review a vendor")
    public ResponseEntity<Boolean> canReview(@RequestParam UUID clientId, @RequestParam UUID vendorId) {
        boolean hasCompletedBooking = bookingRepository.existsByClientIdAndVendorIdAndStatus(clientId, vendorId, "completed");
        boolean alreadyReviewed = reviewRepository.existsByClientIdAndVendorId(clientId, vendorId);
        return ResponseEntity.ok(hasCompletedBooking && !alreadyReviewed);
    }

    private void updateVendorRating(VendorProfile vendor) {
        List<Review> reviews = reviewRepository.findByVendorId(vendor.getId());
        if (reviews.isEmpty()) return;

        double avgRating = reviews.stream()
                .mapToInt(Review::getRating)
                .average()
                .orElse(0.0);
        
        vendor.setRating(BigDecimal.valueOf(avgRating).setScale(1, RoundingMode.HALF_UP));
        vendor.setReviewCount(reviews.size());
        vendorProfileRepository.save(vendor);
    }
}
