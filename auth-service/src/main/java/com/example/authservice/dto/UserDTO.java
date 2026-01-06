package com.example.authservice.dto;

public class UserDTO {
    private Long id;
    private String username;
    private String role;
    private boolean confirmed;
    private boolean blocked;

    public UserDTO() {
    }

    public UserDTO(Long id, String username, String role, boolean confirmed) {
        this.id = id;
        this.username = username;
        this.role = role;
        this.confirmed = confirmed;
        this.blocked = false;
    }

    public UserDTO(Long id, String username, String role, boolean confirmed, boolean blocked) {
        this.id = id;
        this.username = username;
        this.role = role;
        this.confirmed = confirmed;
        this.blocked = blocked;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public boolean isConfirmed() {
        return confirmed;
    }

    public void setConfirmed(boolean confirmed) {
        this.confirmed = confirmed;
    }

    public boolean isBlocked() {
        return blocked;
    }

    public void setBlocked(boolean blocked) {
        this.blocked = blocked;
    }
}
