package com.hostel.smart_hostel.service;

import com.hostel.smart_hostel.model.*;
import com.hostel.smart_hostel.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Optional;

@Service
public class HostelRecords {
    private final StudentRepository students;
    private final ComplaintRepository complaints;
    private final LeaveRepository leaves;
    private final RoomRepository rooms;
    private final FeeRepository fees;

    public HostelRecords(StudentRepository students, ComplaintRepository complaints, LeaveRepository leaves,
                         RoomRepository rooms, FeeRepository fees) {
        this.students = students;
        this.complaints = complaints;
        this.leaves = leaves;
        this.rooms = rooms;
        this.fees = fees;
    }

    public Complaint submitComplaint(Complaint complaint) {
        Student student = students.findByRegistrationNumber(complaint.getRegistrationNumber())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Complete your student profile before submitting."));
        complaint.setId(null);
        complaint.setStudentName(student.getFullName());
        complaint.setRoomNumber(student.getAssignedRoom());
        complaint.setStatus("PENDING");
        complaint.setResolutionTime("Awaiting Review");
        complaint.setSubmittedAt(Instant.now());
        return complaints.save(complaint);
    }

    @Transactional
    public LeaveApplication applyForLeave(LeaveApplication leave) {
        String registration = leave.getRegistrationNumber();
        Student student = students.lockByRegistrationNumber(registration)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Complete your student profile before applying."));
        if (!leaves.findActiveApprovedLeaves(registration, LocalDate.now().toString()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An active approved leave already exists.");
        }
        if (!leaves.findByRegistrationNumberAndStatus(registration, "PENDING").isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A pending leave application already exists.");
        }
        leave.setId(null);
        leave.setStudentName(student.getFullName());
        leave.setRoomNumber(student.getAssignedRoom());
        leave.setParentNumber(student.getParentPhone());
        leave.setFatherName(student.getFatherName());
        leave.setStatus("PENDING");
        leave.setRejectReason(null);
        leave.setSubmittedAt(Instant.now());
        return leaves.save(leave);
    }

    public String feeCategory(Student student) {
        return Optional.ofNullable(student.getAssignedRoom()).filter(room -> !room.isBlank())
                .flatMap(rooms::findByRoomNumber).map(Room::getType)
                .map(type -> type.toUpperCase(Locale.ROOT)).orElse("NON-AC");
    }

    public Optional<FeeStructure> feeForCategory(String category) {
        return fees.findById(category);
    }
}
