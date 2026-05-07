package org.eventapp.eventspr.repository;

import org.eventapp.eventspr.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByVendorId(UUID vendorId);
    boolean existsByClientIdAndVendorId(UUID clientId, UUID vendorId);
}
