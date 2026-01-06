package com.example.authservice.controller;

import com.example.authservice.dto.AuthRequest;
import com.example.authservice.dto.AuthResponse;
import com.example.authservice.dto.ChangePasswordRequest;
import com.example.authservice.dto.UserDTO;
import com.example.authservice.entity.User;
import com.example.authservice.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody AuthRequest request) {
        try {
            User user = authService.register(request.getUsername(), request.getPassword());
            AuthResponse response = new AuthResponse(
                    "Inscription réussie. Votre compte est en attente de confirmation par l'administrateur.",
                    false);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            AuthResponse response = new AuthResponse(e.getMessage(), false);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody AuthRequest request) {
        try {
            String token = authService.authenticate(request.getUsername(), request.getPassword());
            User user = authService.getUserByUsername(request.getUsername());
            return ResponseEntity.ok(
                    new AuthResponse(token, request.getUsername(), user.getRole().name(), user.isMustChangePassword()));
        } catch (RuntimeException e) {
            AuthResponse response = new AuthResponse(e.getMessage(), false);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestHeader("X-User-Name") String username,
            @RequestBody ChangePasswordRequest request) {
        try {
            authService.changePassword(username, request.getCurrentPassword(), request.getNewPassword());
            return ResponseEntity.ok(Map.of("message", "Mot de passe modifié avec succès"));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/validate")
    public ResponseEntity<AuthResponse> validate(@RequestParam String token) {
        try {
            boolean isValid = authService.validateToken(token);
            if (isValid) {
                String username = authService.extractUsername(token);
                String role = authService.extractRole(token);
                AuthResponse response = new AuthResponse();
                response.setUsername(username);
                response.setRole(role);
                response.setMessage("Token is valid");
                response.setConfirmed(true);
                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse("Token is invalid or expired", false));
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new AuthResponse("Token validation failed", false));
        }
    }

    // Admin endpoints
    @GetMapping("/admin/pending")
    public ResponseEntity<List<UserDTO>> getPendingUsers() {
        List<UserDTO> users = authService.getPendingUsers().stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getRole().name(), u.isConfirmed(), u.isBlocked()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }

    @GetMapping("/admin/users")
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        List<UserDTO> users = authService.getAllUsers().stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getRole().name(), u.isConfirmed(), u.isBlocked()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }

    @PostMapping("/admin/confirm/{userId}")
    public ResponseEntity<UserDTO> confirmUser(@PathVariable Long userId) {
        try {
            User user = authService.confirmUser(userId);
            return ResponseEntity
                    .ok(new UserDTO(user.getId(), user.getUsername(), user.getRole().name(), user.isConfirmed(),
                            user.isBlocked()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }

    @DeleteMapping("/admin/reject/{userId}")
    public ResponseEntity<Void> rejectUser(@PathVariable Long userId) {
        try {
            authService.rejectUser(userId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @PostMapping("/admin/block/{userId}")
    public ResponseEntity<UserDTO> blockUser(@PathVariable Long userId) {
        try {
            User user = authService.blockUser(userId);
            return ResponseEntity
                    .ok(new UserDTO(user.getId(), user.getUsername(), user.getRole().name(), user.isConfirmed(),
                            user.isBlocked()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }

    @PostMapping("/admin/unblock/{userId}")
    public ResponseEntity<UserDTO> unblockUser(@PathVariable Long userId) {
        try {
            User user = authService.unblockUser(userId);
            return ResponseEntity
                    .ok(new UserDTO(user.getId(), user.getUsername(), user.getRole().name(), user.isConfirmed(),
                            user.isBlocked()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }

    @PostMapping("/admin/reset-password/{userId}")
    public ResponseEntity<Map<String, String>> resetUserPassword(@PathVariable Long userId) {
        try {
            String newPassword = authService.resetUserPassword(userId);
            return ResponseEntity.ok(Map.of(
                    "message", "Mot de passe réinitialisé avec succès",
                    "password", newPassword));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/admin/delete-user/{userId}")
    public ResponseEntity<Map<String, String>> deleteUser(@PathVariable Long userId) {
        try {
            authService.deleteUserById(userId);
            return ResponseEntity.ok(Map.of("message", "Utilisateur supprimé avec succès"));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/internal/create-employee-user")
    public ResponseEntity<Map<String, String>> createEmployeeUser(
            @RequestBody com.example.authservice.dto.CreateEmployeeUserRequest request) {
        try {
            String generatedPassword = authService.createEmployeeUser(request.getEmail(), request.getNom());
            return ResponseEntity.ok(Map.of(
                    "message", "Compte utilisateur créé",
                    "username", request.getEmail(),
                    "password", generatedPassword));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // Internal endpoint to delete user when employee is deleted
    @DeleteMapping("/internal/delete-user/{username}")
    public ResponseEntity<Map<String, String>> deleteUserByUsername(@PathVariable String username) {
        try {
            authService.deleteUserByUsername(username);
            return ResponseEntity.ok(Map.of("message", "Utilisateur supprimé"));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}
