package com.example.authservice.dto;

public class AuthResponse {
    private String token;
    private String username;
    private String role;
    private String message;
    private boolean confirmed;
    private boolean mustChangePassword;

    public AuthResponse() {
    }

    public AuthResponse(String token, String username, String role) {
        this.token = token;
        this.username = username;
        this.role = role;
        this.message = "Success";
        this.confirmed = true;
        this.mustChangePassword = false;
    }

    public AuthResponse(String token, String username, String role, boolean mustChangePassword) {
        this.token = token;
        this.username = username;
        this.role = role;
        this.message = "Success";
        this.confirmed = true;
        this.mustChangePassword = mustChangePassword;
    }

    public AuthResponse(String message, boolean confirmed) {
        this.message = message;
        this.confirmed = confirmed;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public boolean isConfirmed() {
        return confirmed;
    }

    public void setConfirmed(boolean confirmed) {
        this.confirmed = confirmed;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public void setMustChangePassword(boolean mustChangePassword) {
        this.mustChangePassword = mustChangePassword;
    }
}
