package org.eventapp.eventspr.service;

import lombok.RequiredArgsConstructor;
import org.eventapp.eventspr.dto.ClientUpdateDTO;
import org.eventapp.eventspr.dto.ContractDTO;
import org.eventapp.eventspr.dto.PaymentMethodDTO;
import org.eventapp.eventspr.model.*;
import org.eventapp.eventspr.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ClientService {
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final ContractRepository contractRepository;

    public User getProfile(UUID clientId) {
        return userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
    }

    @Transactional
    public User updateProfile(UUID clientId, ClientUpdateDTO dto) {
        User user = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
        if (dto.getFullName() != null) user.setFullName(dto.getFullName());
        if (dto.getPhone() != null) user.setPhone(dto.getPhone());
        if (dto.getAvatarUrl() != null) user.setAvatarUrl(dto.getAvatarUrl());
        return userRepository.save(user);
    }

    public List<Booking> getReservations(UUID clientId) {
        return bookingRepository.findByClientId(clientId);
    }

    public List<PaymentMethod> getPaymentMethods(UUID clientId) {
        return paymentMethodRepository.findByUserId(clientId);
    }

    @Transactional
    public PaymentMethod addPaymentMethod(UUID clientId, PaymentMethodDTO dto) {
        User user = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));

        PaymentMethod method = PaymentMethod.builder()
                .user(user)
                .type(dto.getType())
                .label(dto.getLabel())
                .detailsMasked(dto.getDetailsMasked())
                .isDefault(dto.isDefault())
                .build();

        if (dto.isDefault()) {
            // unset other defaults
            paymentMethodRepository.findByUserId(clientId).forEach(pm -> {
                if (pm.isDefault()) {
                    pm.setDefault(false);
                    paymentMethodRepository.save(pm);
                }
            });
        }

        return paymentMethodRepository.save(method);
    }

    @Transactional
    public PaymentMethod updatePaymentMethod(UUID clientId, UUID paymentMethodId, PaymentMethodDTO dto) {
        PaymentMethod method = paymentMethodRepository.findById(paymentMethodId)
                .orElseThrow(() -> new RuntimeException("Payment method not found"));
        if (!method.getUser().getId().equals(clientId)) {
            throw new RuntimeException("Unauthorized: Payment method does not belong to this client");
        }
        if (dto.getType() != null) method.setType(dto.getType());
        if (dto.getLabel() != null) method.setLabel(dto.getLabel());
        if (dto.getDetailsMasked() != null) method.setDetailsMasked(dto.getDetailsMasked());

        if (dto.isDefault() && !method.isDefault()) {
            paymentMethodRepository.findByUserId(clientId).forEach(pm -> {
                if (pm.isDefault()) {
                    pm.setDefault(false);
                    paymentMethodRepository.save(pm);
                }
            });
            method.setDefault(true);
        }
        return paymentMethodRepository.save(method);
    }

    @Transactional
    public void deletePaymentMethod(UUID clientId, UUID paymentMethodId) {
        PaymentMethod method = paymentMethodRepository.findById(paymentMethodId)
                .orElseThrow(() -> new RuntimeException("Payment method not found"));
        if (!method.getUser().getId().equals(clientId)) {
            throw new RuntimeException("Unauthorized: Payment method does not belong to this client");
        }
        paymentMethodRepository.delete(method);
    }

    @Transactional
    public ContractDTO generateContract(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        // Ensure directory exists: Documents/mydocument
        String userHome = System.getProperty("user.home");
        Path docsDir = Paths.get(userHome, "Documents", "mydocument");
        try {
            Files.createDirectories(docsDir);
        } catch (IOException e) {
            throw new RuntimeException("Unable to create contract directory", e);
        }

        String fileName = "contract-" + booking.getId() + ".txt";
        Path filePath = docsDir.resolve(fileName);

        String content = buildContractContent(booking);
        try {
            Files.writeString(filePath, content);
        } catch (IOException e) {
            throw new RuntimeException("Failed to write contract file", e);
        }

        Contract contract = contractRepository.findByBookingId(bookingId)
                .orElse(Contract.builder().booking(booking).build());
        contract.setFilePath(filePath.toString());
        contractRepository.save(contract);

        return new ContractDTO(bookingId, filePath.toString());
    }

    public ContractDTO getContract(UUID bookingId) {
        Contract contract = contractRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new RuntimeException("Contract not found for this booking"));
        return new ContractDTO(bookingId, contract.getFilePath());
    }

    private String buildContractContent(Booking booking) {
        DateTimeFormatter df = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        String clientName = booking.getClient() != null ? booking.getClient().getFullName() : "Client";
        String vendorName = booking.getVendor() != null ? booking.getVendor().getBusinessName() : "Vendor";
        String eventInfo = booking.getEvent() != null ? (booking.getEvent().getEventType() + " on " + df.format(booking.getEvent().getEventDate())) : "Event";
        return "Service Contract\n" +
                "Booking ID: " + booking.getId() + "\n" +
                "Client: " + clientName + "\n" +
                "Vendor: " + vendorName + "\n" +
                "Event: " + eventInfo + "\n" +
                "Total Amount: " + booking.getTotalAmount() + "\n\n" +
                "This contract is generated after confirmation between the client and the vendor.\n" +
                "Both parties agree to the terms and conditions associated with this booking.\n";
    }
}
