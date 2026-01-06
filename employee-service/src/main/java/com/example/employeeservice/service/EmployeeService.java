package com.example.employeeservice.service;

import com.example.employeeservice.entity.Employee;
import com.example.employeeservice.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final RestTemplate restTemplate;
    private static final String AUTH_SERVICE_URL = "http://localhost:8080/auth";

    @Autowired
    public EmployeeService(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
        this.restTemplate = new RestTemplate();
    }

    public List<Employee> getAllEmployees() {
        return employeeRepository.findAll();
    }

    public Optional<Employee> getEmployeeById(Long id) {
        return employeeRepository.findById(id);
    }

    public List<Employee> getEmployeesByDepartment(Long departementId) {
        return employeeRepository.findByDepartementId(departementId);
    }

    public Map<String, Object> createEmployee(Employee employee) {
        // First create user account in auth-service
        String generatedPassword = createUserAccount(employee.getEmail(), employee.getNom());

        // Then save employee
        Employee savedEmployee = employeeRepository.save(employee);

        return Map.of(
                "employee", savedEmployee,
                "generatedPassword", generatedPassword);
    }

    private String createUserAccount(String email, String nom) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, String> requestBody = Map.of(
                    "email", email,
                    "nom", nom);

            HttpEntity<Map<String, String>> request = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    AUTH_SERVICE_URL + "/internal/create-employee-user",
                    request,
                    Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return (String) response.getBody().get("password");
            }
            return "Erreur";
        } catch (Exception e) {
            System.err.println("Erreur création compte: " + e.getMessage());
            return "Erreur: " + e.getMessage();
        }
    }

    public Employee updateEmployee(Long id, Employee employeeDetails) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employé non trouvé avec l'id: " + id));

        employee.setNom(employeeDetails.getNom());
        employee.setEmail(employeeDetails.getEmail());
        employee.setPoste(employeeDetails.getPoste());
        employee.setDepartementId(employeeDetails.getDepartementId());
        return employeeRepository.save(employee);
    }

    public void deleteEmployee(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employé non trouvé avec l'id: " + id));

        // Delete user account first
        try {
            restTemplate.delete(AUTH_SERVICE_URL + "/internal/delete-user/" + employee.getEmail());
        } catch (Exception e) {
            System.err.println("Erreur suppression compte: " + e.getMessage());
        }

        employeeRepository.delete(employee);
    }
}
