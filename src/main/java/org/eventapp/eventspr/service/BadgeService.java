package org.eventapp.eventspr.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.eventapp.eventspr.model.Booking;
import org.eventapp.eventspr.model.VendorProfile;
import org.eventapp.eventspr.repository.BookingRepository;
import org.eventapp.eventspr.repository.VendorProfileRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class BadgeService {

    private final VendorProfileRepository vendorProfileRepository;
    private final BookingRepository bookingRepository;

    /**
     * Met à jour les badges de tous les prestataires.
     * S'exécute tous les jours à minuit.
     */
    @Scheduled(cron = "0 0 0 * * ?")
    @Transactional
    public void updateAllVendorBadges() {
        log.info("Démarrage de la mise à jour des badges des prestataires...");
        List<VendorProfile> vendors = vendorProfileRepository.findAll();
        for (VendorProfile vendor : vendors) {
            updateBadgesForVendor(vendor);
        }
        log.info("Mise à jour des badges terminée.");
    }

    @Transactional
    public void updateBadgesForVendor(VendorProfile vendor) {
        List<Booking> bookings = bookingRepository.findByVendorId(vendor.getId());
        
        if (bookings.isEmpty()) {
            vendor.setBadges(new HashSet<>());
            vendor.setCompletionRate(BigDecimal.ZERO);
            vendorProfileRepository.save(vendor);
            return;
        }

        long totalBookings = bookings.size();
        long completedBookings = bookings.stream()
                .filter(b -> "completed".equalsIgnoreCase(b.getStatus()))
                .count();
        long cancelledBookings = bookings.stream()
                .filter(b -> "cancelled".equalsIgnoreCase(b.getStatus()))
                .count();

        BigDecimal completionRate = BigDecimal.valueOf(completedBookings)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalBookings), 2, RoundingMode.HALF_UP);
        
        vendor.setCompletionRate(completionRate);

        Set<String> newBadges = new HashSet<>();

        // Badge: Elite (Haut taux de complétion et bon rating)
        if (completionRate.compareTo(BigDecimal.valueOf(95)) >= 0 && totalBookings >= 10 && vendor.getRating().compareTo(BigDecimal.valueOf(4.5)) >= 0) {
            newBadges.add("ELITE_PARTNER");
        }

        // Badge: Rising Star (Nouveau mais bien noté)
        if (totalBookings >= 3 && totalBookings < 10 && vendor.getRating().compareTo(BigDecimal.valueOf(4.8)) >= 0) {
            newBadges.add("RISING_STAR");
        }

        // Badge: Reliable (Faible taux d'annulation)
        double cancellationRate = (double) cancelledBookings / totalBookings;
        if (cancellationRate < 0.05 && totalBookings >= 5) {
            newBadges.add("RELIABLE");
        }

        // Badge: Popular (Beaucoup de réservations)
        if (totalBookings >= 50) {
            newBadges.add("POPULAR");
        }

        vendor.setBadges(newBadges);
        vendorProfileRepository.save(vendor);
        log.debug("Badges mis à jour pour le prestataire {}: {}", vendor.getBusinessName(), newBadges);
    }
}
