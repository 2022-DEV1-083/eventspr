package org.eventapp.eventspr.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.eventapp.eventspr.dto.JwtResponse;
import org.eventapp.eventspr.dto.LoginRequest;
import org.eventapp.eventspr.dto.RegisterRequest;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.eventapp.eventspr.service.AuthService;
import org.eventapp.eventspr.dto.RegisterRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.HashSet;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
public class VendorControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VendorProfileRepository vendorProfileRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthService authService;

    private String token;
    private UUID vendorUserId;
    private UUID vendorProfileId;
    private UUID bookingId;

    @BeforeEach
    void setUp() throws Exception {
        System.out.println("[DEBUG_LOG] Starting setUp");
        userRepository.deleteAll();
        vendorProfileRepository.deleteAll();

        // 1. Register a vendor user
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setEmail("vendor@integration.com");
        registerRequest.setPassword("password123");
        registerRequest.setFullName("Integration Vendor");
        registerRequest.setRoles(new HashSet<>(Collections.singletonList("VENDOR")));

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andDo(result -> {
                    System.out.println("[DEBUG_LOG] Registration Status: " + result.getResponse().getStatus());
                    System.out.println("[DEBUG_LOG] Registration Response: " + result.getResponse().getContentAsString());
                    if (result.getResponse().getStatus() != 200) {
                        System.out.println("[DEBUG_LOG] ERROR MESSAGE: " + result.getResponse().getErrorMessage());
                    }
                })
                .andExpect(status().isOk());
        System.out.println("[DEBUG_LOG] Registration passed");

        // 2. Login to get token
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("vendor@integration.com");
        loginRequest.setPassword("password123");

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String response = result.getResponse().getContentAsString();
        JwtResponse jwtResponse = objectMapper.readValue(response, JwtResponse.class);
        token = "Bearer " + jwtResponse.getToken();
        vendorUserId = jwtResponse.getId();

        // Get the vendor profile (automatically created by AuthService)
        VendorProfile profile = vendorProfileRepository.findByUserId(vendorUserId).orElseThrow();
        vendorProfileId = profile.getId();

        // 3. Create a booking for this vendor
        User client = User.builder()
                .email("client@integration.com")
                .password(passwordEncoder.encode("password"))
                .fullName("Integration Client")
                .roles(Collections.singleton(Role.CLIENT))
                .build();
        userRepository.save(client);

        Event event = Event.builder()
                .eventType("Wedding")
                .eventDate(LocalDate.now().plusMonths(1))
                .location("Paris")
                .client(client)
                .build();
        eventRepository.save(event);

        Booking booking = Booking.builder()
                .vendor(profile)
                .client(client)
                .event(event)
                .bookingDate(LocalDate.now())
                .totalAmount(new BigDecimal("2000"))
                .paidAmount(new BigDecimal("500"))
                .status("PENDING")
                .build();
        booking = bookingRepository.save(booking);
        bookingId = booking.getId();
    }

    @Test
    void getCurrentVendor_Success() throws Exception {
        mockMvc.perform(get("/api/v1/vendors/me")
                .header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(vendorProfileId.toString()))
                .andExpect(jsonPath("$.businessName").value("Integration Vendor"));
    }

    @Test
    void updateBooking_Success() throws Exception {
        Booking updateRequest = new Booking();
        updateRequest.setPaidAmount(new BigDecimal("1000"));
        updateRequest.setStatus("CONFIRMED");

        mockMvc.perform(put("/api/v1/vendors/bookings/" + bookingId)
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paidAmount").value(1000))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void updateBooking_Unauthorized_Fail() throws Exception {
        // Create another vendor using AuthService for proper setup
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setEmail("other@vendor.com");
        registerRequest.setPassword("password");
        registerRequest.setFullName("Other Vendor");
        registerRequest.setRoles(Collections.singleton("vendor"));
        authService.registerUser(registerRequest);

        // Login as other vendor
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("other@vendor.com");
        loginRequest.setPassword("password");

        String loginResponse = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String otherToken = "Bearer " + objectMapper.readValue(loginResponse, JwtResponse.class).getToken();

        // Try to update booking of the first vendor
        Booking updateRequest = new Booking();
        updateRequest.setPaidAmount(new BigDecimal("1000"));

        mockMvc.perform(put("/api/v1/vendors/bookings/" + bookingId)
                .header("Authorization", otherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isBadRequest()); // Service throws RuntimeException which maps to 400
    }
}
