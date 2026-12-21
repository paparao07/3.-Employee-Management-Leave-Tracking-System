package com.example.employeemanagement.controller;

import com.example.employeemanagement.repository.EmployeeRepository;
import com.example.employeemanagement.repository.LeaveRequestRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final EmployeeRepository employees;
    private final LeaveRequestRepository leaves;

    public DashboardController(EmployeeRepository employees, LeaveRequestRepository leaves) {
        this.employees = employees;
        this.leaves = leaves;
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Long> summary() {
        return Map.of(
            "totalEmployees", employees.count(),
            "totalLeaves", leaves.count(),
            "pendingLeaves", leaves.countByStatus("PENDING"),
            "approvedLeaves", leaves.countByStatus("APPROVED"),
            "rejectedLeaves", leaves.countByStatus("REJECTED")
        );
    }
}
