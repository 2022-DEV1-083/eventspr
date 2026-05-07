package org.eventapp.eventspr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.util.Set;

@Getter
@Setter
@Schema(description = "User Registration Request DTO")
public class RegisterRequest {
    @NotBlank
    @Email
    @Schema(example = "user@example.com")
    private String email;

    @NotBlank
    @Schema(example = "password123")
    private String password;

    @NotBlank
    @Schema(example = "John Doe")
    private String fullName;

    @Schema(example = "+33600000000")
    private String phone;

    @Schema(example = "[\"ROLE_CLIENT\"]")
    private Set<String> roles;
}
