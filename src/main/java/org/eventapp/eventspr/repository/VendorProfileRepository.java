package org.eventapp.eventspr.repository;

import org.eventapp.eventspr.model.VendorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VendorProfileRepository extends JpaRepository<VendorProfile, UUID> {
    List<VendorProfile> findByCategory(String category);
    List<VendorProfile> findByVerifiedTrue();
    java.util.Optional<VendorProfile> findByUserId(UUID userId);
}
