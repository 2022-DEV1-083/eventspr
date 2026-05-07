package org.eventapp.eventspr.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.eventapp.eventspr.dto.JwtResponse;
import org.eventapp.eventspr.dto.LoginRequest;
import org.eventapp.eventspr.dto.RegisterRequest;
import org.eventapp.eventspr.model.Event;
import org.eventapp.eventspr.model.Role;
import org.eventapp.eventspr.repository.EventRepository;
import org.eventapp.eventspr.repository.UserRepository;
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
import java.time.LocalDate;
import java.util.Collections;
import java.util.HashSet;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
public class ClientOperationsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EventRepository eventRepository;

    private String clientToken;
    private UUID clientId;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.deleteAll();
        eventRepository.deleteAll();

        // Register client
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setEmail("client@test.com");
        registerRequest.setPassword("password123");
        registerRequest.setFullName("Test Client");
        registerRequest.setRoles(new HashSet<>(Collections.singletonList("CLIENT")));

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        // Login
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("client@test.com");
        loginRequest.setPassword("password123");

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String response = result.getResponse().getContentAsString();
        JwtResponse jwtResponse = objectMapper.readValue(response, JwtResponse.class);
        clientToken = "Bearer " + jwtResponse.getToken();
        clientId = jwtResponse.getId();
    }

    @Test
    void getMyEvents_Success() throws Exception {
        // Create an event manually
        Event event = Event.builder()
                .client(userRepository.findById(clientId).orElseThrow())
                .eventType("Mariage")
                .eventDate(LocalDate.now().plusMonths(1))
                .budget(new BigDecimal("10000.00"))
                .location("Casablanca")
                .status("draft")
                .build();
        eventRepository.save(event);

        mockMvc.perform(get("/api/v1/events/my?clientId=" + clientId)
                .header("Authorization", clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].eventType").value("Mariage"));
    }

    @Test
    void getMyEvents_InvalidUUID_ReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/v1/events/my?clientId=invalid-uuid")
                .header("Authorization", clientToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getMyEvents_MissingClientId_ReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/v1/events/my")
                .header("Authorization", clientToken))
                .andExpect(status().isBadRequest());
    }
}
