package com.example.salaryservice.service;

import com.example.salaryservice.entity.Salary;
import com.example.salaryservice.repository.SalaryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class SalaryService {

    private final SalaryRepository salaryRepository;

    @Autowired
    public SalaryService(SalaryRepository salaryRepository) {
        this.salaryRepository = salaryRepository;
    }

    public List<Salary> getAllSalaries() {
        return salaryRepository.findAll();
    }

    public Optional<Salary> getSalaryById(Long id) {
        return salaryRepository.findById(id);
    }

    public List<Salary> getSalariesByEmployee(Long employeId) {
        return salaryRepository.findByEmployeId(employeId);
    }

    public Salary createSalary(Salary salary) {
        return salaryRepository.save(salary);
    }

    public Salary updateSalary(Long id, Salary salaryDetails) {
        Salary salary = salaryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Salaire non trouvé avec l'id: " + id));

        salary.setEmployeId(salaryDetails.getEmployeId());
        salary.setMontant(salaryDetails.getMontant());
        salary.setDateVersement(salaryDetails.getDateVersement());
        return salaryRepository.save(salary);
    }

    public void deleteSalary(Long id) {
        Salary salary = salaryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Salaire non trouvé avec l'id: " + id));
        salaryRepository.delete(salary);
    }
}
