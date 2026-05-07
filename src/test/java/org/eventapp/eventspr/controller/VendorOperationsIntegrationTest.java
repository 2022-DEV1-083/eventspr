package org.eventapp.eventspr.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.eventapp.eventspr.dto.JwtResponse;
import org.eventapp.eventspr.dto.LoginRequest;
import org.eventapp.eventspr.dto.RegisterRequest;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashSet;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
public class VendorOperationsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VendorProfileRepository vendorProfileRepository;

    @Autowired
    private VendorServiceRepository vendorServiceRepository;

    @Autowired
    private VendorAvailabilityRepository vendorAvailabilityRepository;

    private String token;
    private UUID vendorProfileId;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.deleteAll();
        vendorProfileRepository.deleteAll();

        // 1. Register vendor
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setEmail("vendor_ops@test.com");
        registerRequest.setPassword("password123");
        registerRequest.setFullName("Ops Vendor");
        registerRequest.setRoles(new HashSet<>(Collections.singletonList("VENDOR")));

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        // 2. Login
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("vendor_ops@test.com");
        loginRequest.setPassword("password123");

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String response = result.getResponse().getContentAsString();
        JwtResponse jwtResponse = objectMapper.readValue(response, JwtResponse.class);
        token = "Bearer " + jwtResponse.getToken();
        
        VendorProfile profile = vendorProfileRepository.findByUserId(jwtResponse.getId()).orElseThrow();
        vendorProfileId = profile.getId();
    }

    @Test
    void addService_Success() throws Exception {
        VendorService service = VendorService.builder()
                .name("New Service")
                .description("Service Description")
                .price(new BigDecimal("500.00"))
                .priceType("fixed")
                .build();

        mockMvc.perform(post("/api/v1/vendors/" + vendorProfileId + "/services")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(service)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Service"))
                .andExpect(jsonPath("$.price").value(500.00));
    }

    @Test
    void toggleAvailability_Success() throws Exception {
        String date = "2026-05-20";
        String status = "unavailable";
        String reason = "Vacation";

        mockMvc.perform(post("/api/v1/vendors/" + vendorProfileId + "/availabilities")
                .header("Authorization", token)
                .param("date", date)
                .param("status", status)
                .param("reason", reason))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("unavailable"))
                .andExpect(jsonPath("$.reason").value("Vacation"));
        
        // Verify in DB
        assert(vendorAvailabilityRepository.findAll().size() == 1);
    }
    
    @Test
    void getCurrentVendor_Success() throws Exception {
        mockMvc.perform(get("/api/v1/vendors/me")
                .header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessName").value("Ops Vendor"));
    }

    @Test
    void getVendorCalendar_AsVendor_Success() throws Exception {
        mockMvc.perform(get("/api/v1/vendors/" + vendorProfileId + "/calendar")
                .header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookings").isArray())
                .andExpect(jsonPath("$.availabilities").isArray());
    }

    @Test
    void getVendorCalendar_AsAdmin_Success() throws Exception {
        // 1. Login as Admin
        RegisterRequest adminRegister = new RegisterRequest();
        adminRegister.setEmail("admin_ops@test.com");
        adminRegister.setPassword("admin123");
        adminRegister.setFullName("Ops Admin");
        adminRegister.setRoles(new HashSet<>(Collections.singletonList("ADMIN")));

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(adminRegister)))
                .andExpect(status().isOk());

        LoginRequest adminLogin = new LoginRequest();
        adminLogin.setEmail("admin_ops@test.com");
        adminLogin.setPassword("admin123");

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(adminLogin)))
                .andExpect(status().isOk())
                .andReturn();

        String response = result.getResponse().getContentAsString();
        JwtResponse jwtResponse = objectMapper.readValue(response, JwtResponse.class);
        String adminToken = "Bearer " + jwtResponse.getToken();

        // 2. Access vendor calendar
        mockMvc.perform(get("/api/v1/admin/" + vendorProfileId + "/calendar")
                .header("Authorization", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookings").isArray())
                .andExpect(jsonPath("$.availabilities").isArray());
    }
}
