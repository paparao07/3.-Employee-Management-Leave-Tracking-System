package com.example.employeemanagement.controller;

import com.example.employeemanagement.entity.Employee;
import com.example.employeemanagement.entity.LeaveRequest;
import com.example.employeemanagement.repository.EmployeeRepository;
import com.example.employeemanagement.repository.LeaveRequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/leaves")
public class LeaveRequestController {
    private final LeaveRequestRepository leaveRepository;
    private final EmployeeRepository employeeRepository;

    public LeaveRequestController(LeaveRequestRepository leaveRepository, EmployeeRepository employeeRepository) {
        this.leaveRepository = leaveRepository;
        this.employeeRepository = employeeRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<LeaveRequest> getAllLeaves() { return leaveRepository.findAll(); }

    @GetMapping("/me")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public List<LeaveRequest> getMyLeaves(Authentication authentication) {
        Employee employee = findEmployeeByEmail(authentication.getName());
        return leaveRepository.findByEmployeeIdOrderByAppliedDateDesc(employee.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('EMPLOYEE')")
    public LeaveRequest applyLeave(@RequestBody Map<String, String> body, Authentication authentication) {
        Employee employee = findEmployeeByEmail(authentication.getName());
        LocalDate fromDate = parseDate(body.get("fromDate"));
        LocalDate toDate = parseDate(body.get("toDate"));
        if (toDate.isBefore(fromDate) || fromDate.isBefore(LocalDate.now()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter valid future leave dates");
        String reason = body.getOrDefault("reason", "").trim();
        if (reason.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reason is required");

        LeaveRequest request = new LeaveRequest();
        request.setEmployee(employee);
        request.setFromDate(fromDate);
        request.setToDate(toDate);
        request.setReason(reason);
        request.setStatus("PENDING");
        request.setAppliedDate(LocalDate.now());
        return leaveRepository.save(request);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public LeaveRequest updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        LeaveRequest request = findLeave(id);
        String status = body.getOrDefault("status", "").toUpperCase();
        if (!status.equals("APPROVED") && !status.equals("REJECTED"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        if (!request.getStatus().equals("PENDING"))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be updated");
        request.setStatus(status);
        return leaveRepository.save(request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('EMPLOYEE')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelLeave(@PathVariable Long id, Authentication authentication) {
        LeaveRequest request = findLeave(id);
        Employee employee = findEmployeeByEmail(authentication.getName());
        if (!request.getEmployee().getId().equals(employee.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own leave request");
        if (!request.getStatus().equals("PENDING"))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be cancelled");
        leaveRepository.delete(request);
    }

    private Employee findEmployeeByEmail(String email) {
        return employeeRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    private LeaveRequest findLeave(Long id) {
        return leaveRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Leave request not found"));
    }

    private LocalDate parseDate(String value) {
        try { return LocalDate.parse(value); }
        catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter valid leave dates"); }
    }
}
