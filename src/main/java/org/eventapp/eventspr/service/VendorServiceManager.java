package org.eventapp.eventspr.service;

import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.eventapp.eventspr.security.UserDetailsImpl;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VendorServiceManager {
    private final VendorProfileRepository vendorProfileRepository;
    private final VendorServiceRepository vendorServiceRepository;
    private final VendorAvailabilityRepository vendorAvailabilityRepository;
    private final BookingRepository bookingRepository;
    private final BadgeService badgeService;
    private final EventRepository eventRepository;
    private final PackageOfferRepository packageOfferRepository;
    private final UserRepository userRepository;
    private final VendorNotificationService vendorNotificationService;

    @Transactional(readOnly = true)
    public VendorProfile getCurrentVendorProfile() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return vendorProfileRepository.findByUserId(userDetails.getId())
                .orElseThrow(() -> new RuntimeException("Vendor profile not found for current user"));
    }

    @Transactional(readOnly = true)
    public List<VendorProfile> getAllVendors() {
        List<VendorProfile> vendors = vendorProfileRepository.findAll();
        vendors.forEach(v -> v.getServices().size()); // Initialize lazy collection
        return vendors;
    }

    @Transactional(readOnly = true)
    public List<VendorProfile> getVendorsByCategory(String category) {
        List<VendorProfile> vendors = vendorProfileRepository.findByCategory(category);
        vendors.forEach(v -> v.getServices().size()); // Initialize lazy collection
        return vendors;
    }

    public VendorProfile getVendorById(UUID id) {
        return vendorProfileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));
    }

    @Transactional
    public VendorProfile updateVendorProfile(UUID vendorId, VendorProfile updatedProfile) {
        VendorProfile existing = getVendorById(vendorId);
        existing.setBusinessName(updatedProfile.getBusinessName());
        existing.setDescription(updatedProfile.getDescription());
        existing.setLocation(updatedProfile.getLocation());
        existing.setBasePrice(updatedProfile.getBasePrice());
        existing.setPriceRange(updatedProfile.getPriceRange());
        existing.setWorkingHourStart(updatedProfile.getWorkingHourStart());
        existing.setWorkingHourEnd(updatedProfile.getWorkingHourEnd());
        return vendorProfileRepository.save(existing);
    }

    public List<VendorService> getVendorServices(UUID vendorId) {
        return vendorServiceRepository.findByVendorId(vendorId);
    }

    @Transactional
    public VendorService addService(UUID vendorId, VendorService service) {
        VendorProfile vendor = getVendorById(vendorId);
        service.setVendor(vendor);
        return vendorServiceRepository.save(service);
    }
    @Transactional
    public VendorService updateService(UUID serviceId, VendorService updatedService) {
        VendorService existing = vendorServiceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Service not found"));
        existing.setName(updatedService.getName());
        existing.setDescription(updatedService.getDescription());
        existing.setPrice(updatedService.getPrice());
        existing.setPriceType(updatedService.getPriceType());
        existing.setImages(updatedService.getImages());
        existing.setVideos(updatedService.getVideos());
        existing.setTags(updatedService.getTags());
        existing.setContact(updatedService.getContact());
        existing.setPromoLabel(updatedService.getPromoLabel());
        existing.setDiscountAmount(updatedService.getDiscountAmount());
        existing.setDiscountPercentage(updatedService.getDiscountPercentage());
        existing.setAddress(updatedService.getAddress());
        
        // Update equipments
        existing.getEquipments().clear();
        if (updatedService.getEquipments() != null) {
            updatedService.getEquipments().forEach(e -> {
                e.setService(existing);
                existing.getEquipments().add(e);
            });
        }

        // Update options
        existing.getOptions().clear();
        if (updatedService.getOptions() != null) {
            updatedService.getOptions().forEach(o -> {
                o.setService(existing);
                existing.getOptions().add(o);
            });
        }

        return vendorServiceRepository.save(existing);
    }

    @Transactional
    public void deleteService(UUID serviceId) {
        vendorServiceRepository.deleteById(serviceId);
    }

    @Transactional
    public List<VendorAvailability> getAvailabilities(UUID vendorId) {
        return vendorAvailabilityRepository.findByVendorId(vendorId);
    }

    @Transactional
    public VendorAvailability toggleAvailability(UUID vendorId, LocalDate date, String status, String reason) {
        return vendorAvailabilityRepository.findByVendorIdAndDate(vendorId, date)
                .map(availability -> {
                    availability.setStatus(status);
                    availability.setReason(reason);
                    return vendorAvailabilityRepository.save(availability);
                })
                .orElseGet(() -> {
                    VendorProfile vendor = getVendorById(vendorId);
                    VendorAvailability availability = VendorAvailability.builder()
                            .vendor(vendor)
                            .date(date)
                            .status(status)
                            .reason(reason)
                            .build();
                    return vendorAvailabilityRepository.save(availability);
                });
    }

    @Transactional
    public void deleteAvailability(UUID vendorId, LocalDate date) {
        vendorAvailabilityRepository.deleteByVendorIdAndDate(vendorId, date);
    }

    @Transactional
    public Booking updateBookingStatus(UUID bookingId, String status) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        
        // Sécurité : vérifier que l'utilisateur est soit Admin, soit le Vendor concerné
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        
        if (!isAdmin) {
            VendorProfile currentVendor = getCurrentVendorProfile();
            if (!booking.getVendor().getId().equals(currentVendor.getId())) {
                throw new RuntimeException("Unauthorized: This booking does not belong to you");
            }
        }

        booking.setStatus(status);
        Booking saved = bookingRepository.save(booking);
        
        // Recalculer les badges si le statut change (ex: complété ou annulé)
        if ("completed".equalsIgnoreCase(status) || "cancelled".equalsIgnoreCase(status)) {
            badgeService.updateBadgesForVendor(booking.getVendor());
        }
        
        return saved;
    }

    @Transactional
    public Booking updateBooking(UUID bookingId, Booking updatedBooking) {
        Booking existing = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        // Sécurité : Admin, Vendor concerné, ou Client concerné
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin) {
            Object principal = authentication.getPrincipal();
            if (!(principal instanceof UserDetailsImpl)) {
                throw new RuntimeException("Unauthorized: Invalid session");
            }
            UserDetailsImpl userDetails = (UserDetailsImpl) principal;

            boolean isVendor = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_VENDOR"));
            if (isVendor) {
                VendorProfile currentVendor = getCurrentVendorProfile();
                if (!existing.getVendor().getId().equals(currentVendor.getId())) {
                    throw new RuntimeException("Unauthorized: This booking does not belong to you");
                }
            } else {
                // Client
                if (existing.getClient() == null || !existing.getClient().getId().equals(userDetails.getId())) {
                    throw new RuntimeException("Unauthorized: This booking is not yours");
                }
            }
        }

        if (updatedBooking.getBookingDate() != null) existing.setBookingDate(updatedBooking.getBookingDate());
        if (updatedBooking.getTotalAmount() != null) existing.setTotalAmount(updatedBooking.getTotalAmount());
        if (updatedBooking.getPaidAmount() != null) existing.setPaidAmount(updatedBooking.getPaidAmount());
        if (updatedBooking.getDiscountPercent() != null) existing.setDiscountPercent(updatedBooking.getDiscountPercent());
        if (updatedBooking.getDiscountAmount() != null) existing.setDiscountAmount(updatedBooking.getDiscountAmount());
        if (updatedBooking.getStatus() != null) existing.setStatus(updatedBooking.getStatus());
        
        // Update Event details if provided
        if (updatedBooking.getEvent() != null && existing.getEvent() != null) {
            Event existingEvent = existing.getEvent();
            Event updatedEvent = updatedBooking.getEvent();
            if (updatedEvent.getEventType() != null) existingEvent.setEventType(updatedEvent.getEventType());
            if (updatedEvent.getEventDate() != null) existingEvent.setEventDate(updatedEvent.getEventDate());
            if (updatedEvent.getGuestCount() != null) existingEvent.setGuestCount(updatedEvent.getGuestCount());
            if (updatedEvent.getLocation() != null) existingEvent.setLocation(updatedEvent.getLocation());
            if (updatedEvent.getDescription() != null) existingEvent.setDescription(updatedEvent.getDescription());
        }

        return bookingRepository.save(existing);
    }

    @Transactional
    public void deleteBooking(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        // Sécurité : Admin, Vendor concerné, ou Client concerné
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin) {
            Object principal = authentication.getPrincipal();
            if (!(principal instanceof UserDetailsImpl)) {
                throw new RuntimeException("Unauthorized: Invalid session");
            }
            UserDetailsImpl userDetails = (UserDetailsImpl) principal;

            boolean isVendor = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_VENDOR"));
            if (isVendor) {
                VendorProfile currentVendor = getCurrentVendorProfile();
                if (!booking.getVendor().getId().equals(currentVendor.getId())) {
                    throw new RuntimeException("Unauthorized: This booking does not belong to you");
                }
            } else {
                // Client
                if (booking.getClient() == null || !booking.getClient().getId().equals(userDetails.getId())) {
                    throw new RuntimeException("Unauthorized: This booking is not yours");
                }
            }
        }

        bookingRepository.delete(booking);
    }
    @Transactional(readOnly = true)
    public org.eventapp.eventspr.dto.VendorCalendarDTO getVendorCalendar(UUID vendorId) {
        List<org.eventapp.eventspr.dto.BookingDTO> bookings = bookingRepository.findByVendorId(vendorId).stream()
                .map(this::convertToBookingDTO)
                .collect(Collectors.toList());

        List<org.eventapp.eventspr.dto.VendorAvailabilityDTO> availabilities = vendorProfileRepository.findById(vendorId)
                .map(v -> v.getAvailabilities().stream()
                        .map(va -> org.eventapp.eventspr.dto.VendorAvailabilityDTO.builder()
                                .id(va.getId())
                                .date(va.getDate())
                                .status(va.getStatus())
                                .build())
                        .collect(Collectors.toList()))
                .orElse(java.util.List.of());

        return org.eventapp.eventspr.dto.VendorCalendarDTO.builder()
                .bookings(bookings)
                .availabilities(availabilities)
                .build();
    }

    @Transactional(readOnly = true)
    public java.util.List<java.time.LocalDate> getAvailableDates(UUID vendorId) {
        // Dates explicitly marked available and not already booked
        java.util.Set<java.time.LocalDate> available = vendorAvailabilityRepository.findByVendorId(vendorId).stream()
                .filter(va -> "available".equalsIgnoreCase(va.getStatus()))
                .map(org.eventapp.eventspr.model.VendorAvailability::getDate)
                .collect(java.util.stream.Collectors.toSet());

        java.util.Set<java.time.LocalDate> bookedDates = bookingRepository.findByVendorId(vendorId).stream()
                .map(org.eventapp.eventspr.model.Booking::getBookingDate)
                .collect(java.util.stream.Collectors.toSet());

        available.removeAll(bookedDates);
        return new java.util.ArrayList<>(available).stream()
                .sorted()
                .collect(java.util.stream.Collectors.toList());
    }

    @Transactional
    public org.eventapp.eventspr.model.Booking createBookingByDate(UUID vendorId, LocalDate date, UUID eventId, UUID packageId) {
        // Security: ensure a client is authenticated
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserDetailsImpl)) {
            throw new RuntimeException("Unauthorized: invalid session");
        }
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        VendorProfile vendor = vendorProfileRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));
        org.eventapp.eventspr.model.Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        org.eventapp.eventspr.model.User client = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Validate availability
        boolean isDateBlocked = vendorAvailabilityRepository.findByVendorIdAndDate(vendorId, date)
                .map(a -> !"available".equalsIgnoreCase(a.getStatus()))
                .orElse(false);
        boolean isAlreadyBooked = bookingRepository.findByVendorId(vendorId).stream()
                .anyMatch(b -> date.equals(b.getBookingDate()));
        if (isDateBlocked || isAlreadyBooked) {
            throw new RuntimeException("Date is not available");
        }

        org.eventapp.eventspr.model.PackageOffer pkg = null;
        if (packageId != null) {
            pkg = packageOfferRepository.findById(packageId)
                    .orElseThrow(() -> new RuntimeException("Package not found"));
        }

        java.math.BigDecimal total = java.math.BigDecimal.ZERO;
        if (pkg != null && pkg.getFinalPrice() != null) {
            total = pkg.getFinalPrice();
        } else if (vendor.getBasePrice() != null) {
            total = vendor.getBasePrice();
        }

        org.eventapp.eventspr.model.Booking booking = org.eventapp.eventspr.model.Booking.builder()
                .event(event)
                .packageOffer(pkg)
                .client(client)
                .vendor(vendor)
                .bookingDate(date)
                .totalAmount(total)
                .status("pending")
                .build();

        org.eventapp.eventspr.model.Booking saved = bookingRepository.save(booking);

        // Notify vendor in real time
        vendorNotificationService.send(vendorId, "BOOKING_CREATED", convertToBookingDTO(saved));
        return saved;
    }

    @Transactional
    public org.eventapp.eventspr.model.Booking confirmBooking(UUID bookingId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserDetailsImpl)) {
            throw new RuntimeException("Unauthorized: invalid session");
        }
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        org.eventapp.eventspr.model.Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        if (booking.getClient() == null || !booking.getClient().getId().equals(userDetails.getId())) {
            throw new RuntimeException("Unauthorized: This booking is not yours");
        }
        booking.setStatus("confirmed");
        org.eventapp.eventspr.model.Booking saved = bookingRepository.save(booking);
        if (saved.getVendor() != null) {
            vendorNotificationService.send(saved.getVendor().getId(), "BOOKING_CONFIRMED", convertToBookingDTO(saved));
        }
        return saved;
    }

    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter subscribeVendorNotifications(UUID vendorId) {
        return vendorNotificationService.subscribe(vendorId);
    }

    private org.eventapp.eventspr.dto.BookingDTO convertToBookingDTO(Booking booking) {
        if (booking == null) return null;
        java.math.BigDecimal remaining = booking.getTotalAmount()
                .subtract(booking.getPaidAmount() != null ? booking.getPaidAmount() : java.math.BigDecimal.ZERO)
                .subtract(booking.getDiscountAmount() != null ? booking.getDiscountAmount() : java.math.BigDecimal.ZERO);
        if (remaining.compareTo(java.math.BigDecimal.ZERO) < 0) remaining = java.math.BigDecimal.ZERO;

        return org.eventapp.eventspr.dto.BookingDTO.builder()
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
                .build();
    }
}
