package org.eventapp.eventspr.service;

import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.dto.SimulationRequest;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventManager {
    private final EventRepository eventRepository;
    private final PackageOfferRepository packageOfferRepository;
    private final VendorProfileRepository vendorProfileRepository;
    private final PackageService packageService;
    private final BookingRepository bookingRepository;

    public Event createEvent(Event event) {
        return eventRepository.save(event);
    }

    public List<Event> getClientEvents(UUID clientId) {
        return eventRepository.findByClientId(clientId);
    }

    public Event getEvent(UUID id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found"));
    }

    @Transactional
    public List<Booking> bookPackage(UUID packageId) {
        PackageOffer pkg = packageOfferRepository.findById(packageId)
                .orElseThrow(() -> new RuntimeException("Package not found"));
        
        pkg.setStatus("confirmed");
        packageOfferRepository.save(pkg);

        List<Booking> bookings = new ArrayList<>();
        for (PackageServiceItem item : pkg.getItems()) {
            Booking booking = Booking.builder()
                    .client(pkg.getEvent().getClient())
                    .vendor(item.getVendor())
                    .event(pkg.getEvent())
                    .totalAmount(item.getPrice())
                    .paidAmount(BigDecimal.ZERO)
                    .status("completed")
                    .bookingDate(pkg.getEvent().getEventDate())
                    .build();
            bookings.add(bookingRepository.save(booking));
        }
        return bookings;
    }

    @Transactional
    public List<PackageOffer> generatePackages(UUID eventId) {
        Event event = getEvent(eventId);
        
        // Supprimer les anciens packages s'ils ne sont pas confirmés
        List<PackageOffer> oldPackages = packageOfferRepository.findByEventId(eventId);
        oldPackages.stream()
                .filter(p -> !"confirmed".equals(p.getStatus()))
                .forEach(packageOfferRepository::delete);

        // Simulation de la génération intelligente (AI-inspired)
        List<PackageOffer> packages = new ArrayList<>();
        
        // Essential: Budget bas, minimum de services requis
        packages.add(createBudgetOptimizedPackage(event, "essential", 0.30)); 
        
        // Premium: Budget moyen, services recommandés
        packages.add(createBudgetOptimizedPackage(event, "premium", 0.60));
        
        // Luxury: Utilise la majorité du budget, services haute qualité
        packages.add(createBudgetOptimizedPackage(event, "luxury", 0.90));
        
        return packageOfferRepository.saveAll(packages);
    }

    @Transactional(readOnly = true)
    public List<PackageOffer> simulatePackages(SimulationRequest request) {
        Event dummyEvent = Event.builder()
                .eventType(request != null ? request.getEventType() : "Mariage")
                .budget(request != null ? request.getBudget() : BigDecimal.valueOf(10000))
                .guestCount(request != null ? request.getGuestCount() : 100)
                .location(request != null ? request.getLocation() : "Casablanca")
                .eventDate(request != null && request.getEventDate() != null ? request.getEventDate() : java.time.LocalDate.now().plusMonths(3))
                .build();

        List<PackageOffer> packages = new ArrayList<>();
        packages.add(createBudgetOptimizedPackage(dummyEvent, "essential", 0.30));
        packages.add(createBudgetOptimizedPackage(dummyEvent, "premium", 0.60));
        packages.add(createBudgetOptimizedPackage(dummyEvent, "luxury", 0.90));

        // On ne sauvegarde pas en DB pour une simulation anonyme
        // Mais on s'assure que les relations sont chargées pour le JSON
        packages.forEach(p -> p.getItems().forEach(item -> {
            item.getVendor().getBusinessName(); 
            item.getService().getName();
        }));
        
        return packages;
    }

    private PackageOffer createBudgetOptimizedPackage(Event event, String tier, double budgetUsageRatio) {
        BigDecimal targetBudget = event.getBudget() != null ? 
                event.getBudget().multiply(BigDecimal.valueOf(budgetUsageRatio)) : 
                BigDecimal.valueOf(5000 * budgetUsageRatio);

        List<VendorProfile> allVendors = vendorProfileRepository.findAll();
        
        // Catégories prioritaires selon le type d'événement (Simple mapping pour MVP)
        List<String> priorityCategories = getPriorityCategories(event.getEventType());
        
        PackageOffer pkg = PackageOffer.builder()
                .event(event)
                .name(tier.substring(0, 1).toUpperCase() + tier.substring(1) + " Plan")
                .tier(tier)
                .status("proposed")
                .items(new HashSet<>())
                .build();

        BigDecimal currentTotal = BigDecimal.ZERO;
        
        for (String category : priorityCategories) {
            VendorProfile bestMatch = findBestVendorForCategory(allVendors, category, tier, targetBudget.subtract(currentTotal));
            if (bestMatch != null) {
                VendorService service = bestMatch.getServices().stream()
                        .filter(VendorService::isActive)
                        .findFirst()
                        .orElse(null);
                
                if (service != null) {
                    PackageServiceItem item = PackageServiceItem.builder()
                            .packageOffer(pkg)
                            .vendor(bestMatch)
                            .service(service)
                            .price(service.getPrice())
                            .build();
                    pkg.getItems().add(item);
                    currentTotal = currentTotal.add(service.getPrice());
                }
            }
        }

        packageService.applyDiscount(pkg);
        return pkg;
    }

    private List<String> getPriorityCategories(String eventType) {
        // En fonction du type d'événement, on priorise certains services
        switch (eventType.toLowerCase()) {
            case "mariage": return Arrays.asList("Salle de fête", "Traiteur", "Photographe", "Décoration", "Musique");
            case "anniversaire": return Arrays.asList("Salle de fête", "Pâtissier", "Décoration", "DJ");
            case "conférence": return Arrays.asList("Hôtel", "Traiteur", "Vidéaste");
            default: return Arrays.asList("Salle de fête", "Traiteur", "Photographe");
        }
    }

    private VendorProfile findBestVendorForCategory(List<VendorProfile> vendors, String category, String tier, BigDecimal remainingBudget) {
        return vendors.stream()
                .filter(v -> v.getCategory().equalsIgnoreCase(category))
                .filter(v -> !v.getServices().isEmpty())
                .filter(v -> {
                    BigDecimal price = v.getServices().get(0).getPrice();
                    if (tier.equals("essential")) return price.compareTo(remainingBudget.divide(BigDecimal.valueOf(2), 2, java.math.RoundingMode.HALF_UP)) <= 0;
                    return price.compareTo(remainingBudget) <= 0;
                })
                .sorted(Comparator.comparing(VendorProfile::getRating, Comparator.nullsLast(Comparator.reverseOrder())))
                .findFirst()
                .orElse(null);
    }
}
