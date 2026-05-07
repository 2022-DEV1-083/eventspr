package org.eventapp.eventspr.repository;

import org.eventapp.eventspr.model.VendorAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VendorAvailabilityRepository extends JpaRepository<VendorAvailability, UUID> {
    List<VendorAvailability> findByVendorId(UUID vendorId);
    Optional<VendorAvailability> findByVendorIdAndDate(UUID vendorId, LocalDate date);
    void deleteByVendorIdAndDate(UUID vendorId, LocalDate date);
}
