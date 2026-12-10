package com.hostel.smart_hostel.controller;

import com.hostel.smart_hostel.model.*;
import com.hostel.smart_hostel.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import com.hostel.smart_hostel.service.HostelRecords;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/leaves")
@CrossOrigin(origins = "*")
public class LeaveController {

    @Autowired private LeaveRepository leaveRepository;
    @Autowired private HostelRecords hostelRecords;
    @Autowired private UserRepository userRepository;
    @Autowired private JavaMailSender mailSender;

    @PostMapping("/apply")
    public ResponseEntity<?> applyLeave(@RequestBody LeaveApplication leave) {
        try {
            return ResponseEntity.ok(hostelRecords.applyForLeave(leave));
        } catch (ResponseStatusException failure) {
            return ResponseEntity.badRequest().body(failure.getReason());
        }
    }

    @GetMapping("/admin/all")
    public List<LeaveApplication> getAllPending() {
        return leaveRepository.findByStatus("PENDING");
    }

    @GetMapping("/admin/archived")
    public List<LeaveApplication> getArchived() {
        return leaveRepository.findAll().stream()
                .filter(l -> !l.getStatus().equals("PENDING"))
                .collect(java.util.stream.Collectors.toList());
    }

    @PutMapping("/process")
    public ResponseEntity<?> processLeave(@RequestBody LeaveApplication details) {
        return leaveRepository.findById(details.getId()).map(l -> {
            l.setStatus(details.getStatus());
            l.setRejectReason(details.getRejectReason());
            LeaveApplication updatedLeave = leaveRepository.save(l);

            // Send Notification
            sendLeaveStatusEmail(updatedLeave);

            return ResponseEntity.ok(updatedLeave);
        }).orElse(ResponseEntity.notFound().build());
    }

    private void sendLeaveStatusEmail(LeaveApplication leave) {
        userRepository.findByRegistrationNumberOrIdentificationNumber(leave.getRegistrationNumber(), leave.getRegistrationNumber())
                .ifPresent(user -> {
                    try {
                        SimpleMailMessage message = new SimpleMailMessage();
                        message.setTo(user.getEmail());
                        message.setSubject("Leave Application Update - Smart Hostel");
                        String statusMsg = leave.getStatus().equalsIgnoreCase("APPROVED") ?
                                "Your leave has been APPROVED." :
                                "Your leave has been REJECTED. Reason: " + leave.getRejectReason();

                        message.setText("Dear " + leave.getStudentName() + ",\n\n" +
                                statusMsg + "\n" +
                                "Leave Dates: " + leave.getFromDate() + " to " + leave.getToDate() + "\n\n" +
                                "Regards,\nHostel Administration");
                        mailSender.send(message);
                    } catch (Exception e) {
                        System.err.println("Mail Error: " + e.getMessage());
                    }
                });
    }

    @GetMapping("/student/{regNo}")
    public List<LeaveApplication> getStudentLeaves(@PathVariable String regNo) {
        return leaveRepository.findByRegistrationNumber(regNo);
    }
}
