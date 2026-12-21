package com.example.employeemanagement.controller;

import com.example.employeemanagement.entity.Employee;
import com.example.employeemanagement.repository.EmployeeRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeRepository repository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeController(EmployeeRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<Employee> getAllEmployees() { return repository.findAll(); }

    @GetMapping("/me")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public Employee getMyProfile(Authentication authentication) {
        return repository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Employee getEmployee(@PathVariable Long id) { return findEmployee(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Employee addEmployee(@Valid @RequestBody Employee employee) {
        if (repository.findByEmail(employee.getEmail()).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        if (employee.getPassword() == null || employee.getPassword().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Set an employee password");
        employee.setId(null);
        employee.setPasswordHash(passwordEncoder.encode(employee.getPassword()));
        employee.setPassword(null);
        return repository.save(employee);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Employee updateEmployee(@PathVariable Long id, @Valid @RequestBody Employee updated) {
        Employee employee = findEmployee(id);
        repository.findByEmail(updated.getEmail()).ifPresent(existing -> {
            if (!existing.getId().equals(id))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        });
        employee.setFirstName(updated.getFirstName());
        employee.setLastName(updated.getLastName());
        employee.setEmail(updated.getEmail());
        employee.setDepartment(updated.getDepartment());
        employee.setDesignation(updated.getDesignation());
        employee.setPhone(updated.getPhone());
        employee.setJoiningDate(updated.getJoiningDate());
        if (updated.getPassword() != null && !updated.getPassword().isBlank())
            employee.setPasswordHash(passwordEncoder.encode(updated.getPassword()));
        employee.setPassword(null);
        return repository.save(employee);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteEmployee(@PathVariable Long id) { repository.delete(findEmployee(id)); }

    private Employee findEmployee(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }
}
