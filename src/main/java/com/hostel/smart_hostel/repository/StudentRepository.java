package com.hostel.smart_hostel.repository;

import com.hostel.smart_hostel.model.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    // Used by ComplaintController to sync names
    Optional<Student> findByRegistrationNumber(String registrationNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Student s WHERE s.registrationNumber = :registration")
    Optional<Student> lockByRegistrationNumber(@Param("registration") String registration);

    // Only fetch students where assignedRoom is null or empty
    @Query("SELECT s FROM Student s WHERE s.assignedRoom IS NULL OR s.assignedRoom = ''")
    List<Student> findUnassignedStudents();
}
