package org.eventapp.eventspr.repository;

import org.eventapp.eventspr.model.VendorService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VendorServiceRepository extends JpaRepository<VendorService, UUID> {
    List<VendorService> findByVendorId(UUID vendorId);
    List<VendorService> findByVendorIdAndActiveTrue(UUID vendorId);
}
