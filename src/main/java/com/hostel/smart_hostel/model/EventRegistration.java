package com.hostel.smart_hostel.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "event_registrations", uniqueConstraints = @UniqueConstraint(columnNames = {"event_id", "registration_number"}))
public class EventRegistration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id", nullable = false)
    private Long eventId;

    @Column(name = "registration_number", nullable = false)
    private String registrationNumber;

    protected EventRegistration() {}

    public EventRegistration(Long eventId, String registrationNumber) {
        this.eventId = eventId;
        this.registrationNumber = registrationNumber;
    }

    public Long getEventId() {
        return eventId;
    }
}
