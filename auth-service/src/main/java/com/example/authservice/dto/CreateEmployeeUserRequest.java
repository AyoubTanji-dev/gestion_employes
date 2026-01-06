package com.example.authservice.dto;

public class CreateEmployeeUserRequest {
    private String email;
    private String nom;
    private String password;

    public CreateEmployeeUserRequest() {
    }

    public CreateEmployeeUserRequest(String email, String nom, String password) {
        this.email = email;
        this.nom = nom;
        this.password = password;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
