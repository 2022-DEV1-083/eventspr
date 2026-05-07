package org.eventapp.eventspr.service;

import org.eventapp.eventspr.dto.JwtResponse;
import org.eventapp.eventspr.dto.LoginRequest;
import org.eventapp.eventspr.dto.RegisterRequest;
import org.eventapp.eventspr.model.PasswordResetToken;
import org.eventapp.eventspr.model.Role;
import org.eventapp.eventspr.model.User;
import org.eventapp.eventspr.repository.PasswordResetTokenRepository;
import org.eventapp.eventspr.repository.UserRepository;
import org.eventapp.eventspr.security.JwtUtils;
import org.eventapp.eventspr.security.UserDetailsImpl;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;
    private final JavaMailSender mailSender;
    private final org.eventapp.eventspr.repository.VendorProfileRepository vendorProfileRepository;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       PasswordResetTokenRepository tokenRepository,
                       PasswordEncoder encoder,
                       JwtUtils jwtUtils,
                       JavaMailSender mailSender,
                       org.eventapp.eventspr.repository.VendorProfileRepository vendorProfileRepository) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.encoder = encoder;
        this.jwtUtils = jwtUtils;
        this.mailSender = mailSender;
        this.vendorProfileRepository = vendorProfileRepository;
    }

    public JwtResponse authenticateUser(LoginRequest loginRequest) {
        User user = userRepository.findByEmail(loginRequest.getEmail())
                .orElseThrow(() -> new RuntimeException("Erreur: Utilisateur non trouvé avec l'email: " + loginRequest.getEmail()));

        if (!user.isActive()) {
            throw new RuntimeException("Erreur: Le compte est bloqué. Veuillez contacter le support.");
        }

        if (!encoder.matches(loginRequest.getPassword(), user.getPassword())) {
            throw new RuntimeException("Erreur: Email ou mot de passe incorrect");
        }

        String jwt = jwtUtils.generateJwtTokenFromUsername(user.getEmail());

        List<String> roles = user.getRoles().stream()
                .map(role -> "ROLE_" + role.name())
                .collect(Collectors.toList());

        return new JwtResponse(jwt,
                user.getId(),
                user.getEmail(),
                roles);
    }

    public void registerUser(RegisterRequest signUpRequest) {
        if (userRepository.existsByEmail(signUpRequest.getEmail())) {
            throw new RuntimeException("Error: Email is already in use!");
        }

        User user = User.builder()
                .fullName(signUpRequest.getFullName())
                .email(signUpRequest.getEmail())
                .password(encoder.encode(signUpRequest.getPassword()))
                .phone(signUpRequest.getPhone())
                .build();

        Set<String> strRoles = signUpRequest.getRoles();
        Set<Role> roles = new HashSet<>();

        if (strRoles == null) {
            roles.add(Role.CLIENT);
        } else {
            strRoles.forEach(role -> {
                switch (role.toLowerCase()) {
                    case "admin" -> roles.add(Role.ADMIN);
                    case "vendor", "partner" -> roles.add(Role.VENDOR);
                    case "guest" -> roles.add(Role.GUEST);
                    default -> roles.add(Role.CLIENT);
                }
            });
        }

        user.setRoles(roles);
        User savedUser = userRepository.save(user);

        // Si le rôle est VENDOR, créer automatiquement un profil de prestataire vide
        if (roles.contains(Role.VENDOR)) {
            org.eventapp.eventspr.model.VendorProfile profile = org.eventapp.eventspr.model.VendorProfile.builder()
                    .user(savedUser)
                    .businessName(savedUser.getFullName())
                    .category("Non spécifié")
                    .verified(false)
                    .build();
            vendorProfileRepository.save(profile);
        }
    }

    public void createPasswordResetTokenForUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Error: User not found with email: " + email));

        // Delete existing tokens for this user
        tokenRepository.deleteByUser(user);

        String token = java.util.UUID.randomUUID().toString();
        PasswordResetToken myToken = PasswordResetToken.builder()
                .token(token)
                .user(user)
                .expiryDate(java.time.LocalDateTime.now().plusHours(24))
                .build();

        tokenRepository.save(myToken);

        // Send email (Simulation if no SMTP configured, but we use mailSender)
        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setTo(user.getEmail());
            mailMessage.setSubject("Reset Password - Eventora");
            mailMessage.setText("To reset your password, click the link below:\n"
                    + "http://localhost:5173/reset-password?token=" + token);
            mailSender.send(mailMessage);
        } catch (Exception e) {
            // Log error but don't fail if mail sending is not configured
            System.err.println("Failed to send email: " + e.getMessage());
            System.out.println("DEBUG: Reset Token for " + email + " is: " + token);
        }
    }

    public void resetPassword(String token, String newPassword) {
        PasswordResetToken resetToken = tokenRepository.findByToken(token)
                .orElseThrow(() -> new RuntimeException("Error: Invalid token"));

        if (resetToken.isExpired()) {
            tokenRepository.delete(resetToken);
            throw new RuntimeException("Error: Token expired");
        }

        User user = resetToken.getUser();
        user.setPassword(encoder.encode(newPassword));
        userRepository.save(user);

        tokenRepository.delete(resetToken);
    }
}
