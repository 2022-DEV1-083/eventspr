package org.eventapp.eventspr.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.dto.ClientUpdateDTO;
import org.eventapp.eventspr.dto.ContractDTO;
import org.eventapp.eventspr.dto.PaymentMethodDTO;
import org.eventapp.eventspr.model.Booking;
import org.eventapp.eventspr.model.PaymentMethod;
import org.eventapp.eventspr.model.User;
import org.eventapp.eventspr.service.ClientService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/clients")
@RequiredArgsConstructor
@Tag(name = "Client Management", description = "Endpoints for client profiles, reservations, payments and contracts")
@SecurityRequirement(name = "bearerAuth")
public class ClientController {

    private final ClientService clientService;

    @GetMapping("/{clientId}")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Get client profile")
    public ResponseEntity<User> getProfile(@PathVariable UUID clientId) {
        return ResponseEntity.ok(clientService.getProfile(clientId));
    }

    @PutMapping("/{clientId}")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Update client profile")
    public ResponseEntity<User> updateProfile(@PathVariable UUID clientId, @RequestBody ClientUpdateDTO dto) {
        return ResponseEntity.ok(clientService.updateProfile(clientId, dto));
    }

    @GetMapping("/{clientId}/reservations")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "List client's reservations")
    public List<Booking> getReservations(@PathVariable UUID clientId) {
        return clientService.getReservations(clientId);
    }

    @GetMapping("/{clientId}/payment-methods")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "List client's payment methods")
    public List<PaymentMethod> getPaymentMethods(@PathVariable UUID clientId) {
        return clientService.getPaymentMethods(clientId);
    }

    @PostMapping("/{clientId}/payment-methods")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Add a payment method for client")
    public ResponseEntity<PaymentMethod> addPaymentMethod(@PathVariable UUID clientId, @RequestBody PaymentMethodDTO dto) {
        return ResponseEntity.ok(clientService.addPaymentMethod(clientId, dto));
    }

    @PutMapping("/{clientId}/payment-methods/{paymentMethodId}")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Update a payment method")
    public ResponseEntity<PaymentMethod> updatePaymentMethod(@PathVariable UUID clientId,
                                                             @PathVariable UUID paymentMethodId,
                                                             @RequestBody PaymentMethodDTO dto) {
        return ResponseEntity.ok(clientService.updatePaymentMethod(clientId, paymentMethodId, dto));
    }

    @DeleteMapping("/{clientId}/payment-methods/{paymentMethodId}")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Delete a payment method")
    public ResponseEntity<Void> deletePaymentMethod(@PathVariable UUID clientId,
                                                    @PathVariable UUID paymentMethodId) {
        clientService.deletePaymentMethod(clientId, paymentMethodId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/bookings/{bookingId}/contract")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Generate contract file for a booking in user's Documents/mydocument and store a link")
    public ResponseEntity<ContractDTO> generateContract(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(clientService.generateContract(bookingId));
    }

    @GetMapping("/bookings/{bookingId}/contract")
    @PreAuthorize("hasAnyRole('CLIENT','ADMIN')")
    @Operation(summary = "Get contract file metadata for a booking")
    public ResponseEntity<ContractDTO> getContract(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(clientService.getContract(bookingId));
    }
}
