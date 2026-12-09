package com.hostel.smart_hostel.controller;

import com.hostel.smart_hostel.model.Student;
import com.hostel.smart_hostel.model.User;
import com.hostel.smart_hostel.repository.StudentRepository;
import com.hostel.smart_hostel.repository.UserRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/mobile")
public class MobileStudentController {
    private static final Duration SESSION_LIFETIME = Duration.ofMinutes(30);
    private static final int MAX_SESSIONS = 2_000;
    private static final String BEARER = "Bearer ";

    private final UserRepository users;
    private final StudentRepository students;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, StudentSession> sessions = new HashMap<>();

    public MobileStudentController(UserRepository users, StudentRepository students) {
        this.users = users;
        this.students = students;
    }

    @PostMapping("/session")
    public ResponseEntity<SessionResponse> signIn(@RequestBody LoginRequest request) {
        String username = request.username();
        if (username == null || !username.matches("(?:ST|AD)[0-9]{4}") ||
                request.password() == null || request.password().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        User user = users.findByRegistrationNumberOrIdentificationNumber(username, username)
                .filter(account -> Objects.equals(account.getPassword(), request.password()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (!"STUDENT".equals(user.getRole()) || !username.equals(user.getRegistrationNumber()) ||
                !username.startsWith("ST")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(openSession(user));
    }

    @GetMapping("/profile")
    public ResponseEntity<ProfileResponse> profile(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        String token = bearerToken(authorization);
        StudentSession session = requireSession(token);
        User user = users.findById(session.userId())
                .filter(account -> "STUDENT".equals(account.getRole()) &&
                        session.registrationNumber().equals(account.getRegistrationNumber()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        Student student = students.findByRegistrationNumber(user.getRegistrationNumber()).orElse(null);
        ProfileResponse profile = student == null
                ? new ProfileResponse(user.getRegistrationNumber(), user.getUsername(), user.getEmail(),
                        null, null, null, null)
                : new ProfileResponse(user.getRegistrationNumber(), prefer(student.getFullName(), user.getUsername()),
                        prefer(student.getEmail(), user.getEmail()), student.getCollegeName(), student.getBranch(),
                        student.getAssignedRoom(), student.getAssignedBed());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile);
    }

    @DeleteMapping("/session")
    public ResponseEntity<Void> signOut(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        String token = bearerToken(authorization);
        synchronized (sessions) {
            sessions.remove(token);
        }
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    private SessionResponse openSession(User user) {
        synchronized (sessions) {
            Instant now = Instant.now();
            sessions.values().removeIf(session -> !session.expiresAt().isAfter(now)
                    || session.userId().equals(user.getId()));
            if (sessions.size() >= MAX_SESSIONS) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
            }

            byte[] bytes = new byte[32];
            random.nextBytes(bytes);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            Instant expiresAt = now.plus(SESSION_LIFETIME);
            sessions.put(token, new StudentSession(user.getId(), user.getRegistrationNumber(), expiresAt));
            return new SessionResponse(token, expiresAt.toString(), user.getRegistrationNumber());
        }
    }

    private StudentSession requireSession(String token) {
        synchronized (sessions) {
            StudentSession session = sessions.get(token);
            if (session != null && session.expiresAt().isAfter(Instant.now())) {
                return session;
            }
            sessions.remove(token);
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    private static String bearerToken(String authorization) {
        if (authorization == null || !authorization.startsWith(BEARER) ||
                authorization.length() != BEARER.length() + 43) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return authorization.substring(BEARER.length());
    }

    private static String prefer(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    public record LoginRequest(String username, String password) {}
    public record SessionResponse(String token, String expiresAt, String registrationNumber) {}
    public record ProfileResponse(String registrationNumber, String name, String email, String collegeName,
                                  String branch, String assignedRoom, String assignedBed) {}
    private record StudentSession(Long userId, String registrationNumber, Instant expiresAt) {}
}
