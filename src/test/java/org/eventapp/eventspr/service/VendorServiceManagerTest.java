package org.eventapp.eventspr.service;

import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.BookingRepository;
import org.eventapp.eventspr.repository.VendorAvailabilityRepository;
import org.eventapp.eventspr.repository.VendorProfileRepository;
import org.eventapp.eventspr.repository.VendorServiceRepository;
import org.eventapp.eventspr.security.UserDetailsImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class VendorServiceManagerTest {

    @Mock
    private VendorProfileRepository vendorProfileRepository;
    @Mock
    private VendorServiceRepository vendorServiceRepository;
    @Mock
    private VendorAvailabilityRepository vendorAvailabilityRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private BadgeService badgeService;
    @Mock
    private Authentication authentication;
    @Mock
    private SecurityContext securityContext;

    @InjectMocks
    private VendorServiceManager vendorServiceManager;

    private UUID vendorId;
    private UUID clientId;
    private UUID bookingId;
    private VendorProfile vendorProfile;
    private User client;
    private Booking booking;
    private UserDetailsImpl vendorUserDetails;
    private UserDetailsImpl clientUserDetails;

    @BeforeEach
    void setUp() {
        vendorId = UUID.randomUUID();
        clientId = UUID.randomUUID();
        bookingId = UUID.randomUUID();

        vendorProfile = VendorProfile.builder()
                .id(vendorId)
                .businessName("Test Vendor")
                .build();

        client = User.builder()
                .id(clientId)
                .email("client@test.com")
                .build();

        booking = Booking.builder()
                .id(bookingId)
                .vendor(vendorProfile)
                .client(client)
                .totalAmount(new BigDecimal("1000"))
                .paidAmount(new BigDecimal("200"))
                .status("PENDING")
                .event(Event.builder().eventType("Wedding").build())
                .build();

        vendorUserDetails = new UserDetailsImpl(vendorId, "vendor@test.com", "pass", true, 
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_VENDOR")));
        
        clientUserDetails = new UserDetailsImpl(clientId, "client@test.com", "pass", true, 
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_CLIENT")));

        SecurityContextHolder.setContext(securityContext);
    }

    @Test
    void updateBooking_AsAdmin_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN"))).when(authentication).getAuthorities();
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArguments()[0]);

        Booking updatedBooking = Booking.builder()
                .totalAmount(new BigDecimal("1200"))
                .status("CONFIRMED")
                .build();

        // Act
        Booking result = vendorServiceManager.updateBooking(bookingId, updatedBooking);

        // Assert
        assertEquals(new BigDecimal("1200"), result.getTotalAmount());
        assertEquals("CONFIRMED", result.getStatus());
        verify(bookingRepository).save(any(Booking.class));
    }

    @Test
    void updateBooking_AsOwnerVendor_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_VENDOR"))).when(authentication).getAuthorities();
        when(authentication.getPrincipal()).thenReturn(vendorUserDetails);
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(booking));
        
        when(vendorProfileRepository.findByUserId(any(UUID.class))).thenReturn(Optional.of(vendorProfile));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArguments()[0]);

        Booking updatedBooking = Booking.builder()
                .paidAmount(new BigDecimal("500"))
                .build();

        // Act
        Booking result = vendorServiceManager.updateBooking(bookingId, updatedBooking);

        // Assert
        assertEquals(new BigDecimal("500"), result.getPaidAmount());
        verify(bookingRepository).save(any(Booking.class));
    }

    @Test
    void updateBooking_AsOtherVendor_ThrowsException() {
        // Arrange
        UUID otherVendorId = UUID.randomUUID();
        VendorProfile otherVendor = VendorProfile.builder().id(otherVendorId).build();
        UserDetailsImpl otherVendorUserDetails = new UserDetailsImpl(otherVendorId, "other@test.com", "pass", true, 
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_VENDOR")));

        when(securityContext.getAuthentication()).thenReturn(authentication);
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_VENDOR"))).when(authentication).getAuthorities();
        when(authentication.getPrincipal()).thenReturn(otherVendorUserDetails);
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(booking));
        when(vendorProfileRepository.findByUserId(any(UUID.class))).thenReturn(Optional.of(otherVendor));

        Booking updatedBooking = Booking.builder().paidAmount(new BigDecimal("500")).build();

        // Act & Assert
        assertThrows(RuntimeException.class, () -> vendorServiceManager.updateBooking(bookingId, updatedBooking));
    }

    @Test
    void updateBooking_AsOwnerClient_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_CLIENT"))).when(authentication).getAuthorities();
        when(authentication.getPrincipal()).thenReturn(clientUserDetails);
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArguments()[0]);

        Booking updatedBooking = Booking.builder()
                .event(Event.builder().description("Updated description").build())
                .build();

        // Act
        Booking result = vendorServiceManager.updateBooking(bookingId, updatedBooking);

        // Assert
        assertEquals("Updated description", result.getEvent().getDescription());
        verify(bookingRepository).save(any(Booking.class));
    }

    @Test
    void updateBookingStatus_TriggersBadgeUpdate() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN"))).when(authentication).getAuthorities();
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArguments()[0]);

        // Act
        vendorServiceManager.updateBookingStatus(bookingId, "COMPLETED");

        // Assert
        verify(badgeService).updateBadgesForVendor(any(VendorProfile.class));
    }
}
