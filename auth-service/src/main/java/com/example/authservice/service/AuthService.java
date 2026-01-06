package com.example.authservice.service;

import com.example.authservice.entity.User;
import com.example.authservice.entity.User.Role;
import com.example.authservice.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.util.List;
import java.util.Optional;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Value("${admin.username:admin}")
    private String adminUsername;

    @Value("${admin.password:Admin@2024!Secure}")
    private String adminPassword;

    // Create default admin user on startup if not exists
    @PostConstruct
    public void initAdminUser() {
        if (!userRepository.existsByUsername(adminUsername)) {
            User admin = new User(adminUsername, passwordEncoder.encode(adminPassword), Role.ADMIN, true, true);
            userRepository.save(admin);
            System.out.println("Admin user created: " + adminUsername + " (password change required on first login)");
        }
    }

    public User register(String username, String password) {
        if (userRepository.existsByUsername(username)) {
            throw new RuntimeException("Ce nom d'utilisateur existe déjà");
        }

        // New employees need admin confirmation
        User user = new User(username, passwordEncoder.encode(password), Role.EMPLOYEE, false);
        return userRepository.save(user);
    }

    public String authenticate(String username, String password) {
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            throw new RuntimeException("Utilisateur non trouvé");
        }

        User user = userOpt.get();

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Mot de passe incorrect");
        }

        if (!user.isConfirmed()) {
            throw new RuntimeException("Votre compte est en attente de confirmation par l'administrateur");
        }

        if (user.isBlocked()) {
            throw new RuntimeException("Votre compte a été bloqué. Contactez l'administrateur.");
        }

        return jwtService.generateToken(username, user.getRole().name());
    }

    public boolean validateToken(String token) {
        return jwtService.validateToken(token);
    }

    public String extractUsername(String token) {
        return jwtService.extractUsername(token);
    }

    public String extractRole(String token) {
        return jwtService.extractRole(token);
    }

    // Password change
    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Mot de passe actuel incorrect");
        }

        if (newPassword.length() < 6) {
            throw new RuntimeException("Le nouveau mot de passe doit contenir au moins 6 caractères");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        userRepository.save(user);
    }

    // Admin functions
    public List<User> getPendingUsers() {
        return userRepository.findByConfirmedFalse();
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User confirmUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setConfirmed(true);
        return userRepository.save(user);
    }

    public void rejectUser(Long userId) {
        userRepository.deleteById(userId);
    }

    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
    }

    public User blockUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setBlocked(true);
        return userRepository.save(user);
    }

    public User unblockUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setBlocked(false);
        return userRepository.save(user);
    }

    // Create user account for new employee
    public String createEmployeeUser(String email, String nom) {
        if (userRepository.existsByUsername(email)) {
            throw new RuntimeException("Un compte existe déjà avec cet email");
        }

        // Generate password: Nom@2024
        String cleanNom = nom.replaceAll("\\s+", "");
        String generatedPassword = cleanNom + "@2024";

        User user = new User();
        user.setUsername(email);
        user.setPassword(passwordEncoder.encode(generatedPassword));
        user.setRole(User.Role.EMPLOYEE);
        user.setConfirmed(true); // Auto-confirm employee accounts
        user.setBlocked(false);
        user.setMustChangePassword(true); // Force password change

        userRepository.save(user);
        System.out.println("Compte employé créé: " + email + " (mot de passe: " + generatedPassword + ")");

        return generatedPassword;
    }

    // Delete user when employee is deleted
    public void deleteUserByUsername(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        userRepository.delete(user);
    }

    // Reset user password (admin function)
    public String resetUserPassword(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));

        // Generate temporary password
        String tempPassword = "Reset@" + System.currentTimeMillis() % 10000;

        user.setPassword(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        userRepository.save(user);

        System.out
                .println("Mot de passe réinitialisé pour: " + user.getUsername() + " (nouveau: " + tempPassword + ")");

        return tempPassword;
    }

    // Delete user by ID (admin function)
    public void deleteUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));

        // Prevent deleting admin
        if (user.getRole() == Role.ADMIN) {
            throw new RuntimeException("Impossible de supprimer un administrateur");
        }

        userRepository.delete(user);
        System.out.println("Utilisateur supprimé: " + user.getUsername());
    }
}
