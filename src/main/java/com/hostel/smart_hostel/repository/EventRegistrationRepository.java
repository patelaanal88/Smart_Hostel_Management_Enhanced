package com.hostel.smart_hostel.repository;

import com.hostel.smart_hostel.model.EventRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {
    List<EventRegistration> findByRegistrationNumber(String registrationNumber);
    boolean existsByEventIdAndRegistrationNumber(Long eventId, String registrationNumber);
}
