package com.example.employeemanagement.controller;

import com.example.employeemanagement.entity.Employee;
import com.example.employeemanagement.repository.EmployeeRepository;
import com.example.employeemanagement.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final EmployeeRepository employees;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${app.admin.username:admin}") private String adminUsername;
    @Value("${app.admin.password:Admin@123}") private String adminPassword;

    public AuthController(EmployeeRepository employees, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.employees = employees;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String role = body.getOrDefault("role", "");
        String username = body.getOrDefault("username", "").trim();
        String password = body.getOrDefault("password", "");

        Map<String, Object> response = new LinkedHashMap<>();
        if ("admin".equalsIgnoreCase(role)) {
            if (!adminUsername.equals(username) || !adminPassword.equals(password)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
            }
            response.put("role", "admin");
            response.put("username", adminUsername);
            response.put("token", jwtService.generateToken(adminUsername, "ADMIN", null));
            return response;
        }

        if ("employee".equalsIgnoreCase(role)) {
            Employee employee = employees.findByEmail(username).orElse(null);
            if (employee == null || employee.getPasswordHash() == null ||
                    !passwordEncoder.matches(password, employee.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
            }
            employee.setPassword(null);
            response.put("role", "employee");
            response.put("employee", employee);
            response.put("token", jwtService.generateToken(employee.getEmail(), "EMPLOYEE", employee.getId()));
            return response;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be admin or employee");
    }
}
