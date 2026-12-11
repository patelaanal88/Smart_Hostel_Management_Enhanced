package com.hostel.smart_hostel.controller;

import com.hostel.smart_hostel.model.*;
import com.hostel.smart_hostel.repository.*;
import com.hostel.smart_hostel.service.HostelRecords;
import com.hostel.smart_hostel.service.MobileEvents;
import org.springframework.data.domain.Sort;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/mobile")
public class MobileServicesController {
    private static final String AUTH = HttpHeaders.AUTHORIZATION;
    private static final int MAX_IMAGE_BYTES = 2 * 1024 * 1024;
    private static final Set<String> COMPLAINT_TYPES = Set.of("Food Related", "Room Appliances",
            "Plumbing/Washroom", "Cleaning/Housekeeping", "Internet/WiFi");

    private final MobileStudentController sessions;
    private final HostelRecords records;
    private final StudentRepository students;
    private final MessMenuRepository menu;
    private final ComplaintRepository complaints;
    private final LeaveRepository leaves;
    private final PaymentRepository payments;
    private final MobileEvents events;

    public MobileServicesController(MobileStudentController sessions, HostelRecords records, StudentRepository students,
                                    MessMenuRepository menu, ComplaintRepository complaints, LeaveRepository leaves,
                                    PaymentRepository payments, MobileEvents events) {
        this.sessions = sessions;
        this.records = records;
        this.students = students;
        this.menu = menu;
        this.complaints = complaints;
        this.leaves = leaves;
        this.payments = payments;
        this.events = events;
    }

    @GetMapping("/mess")
    public ResponseEntity<List<Meal>> mess(@ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(menu.findAll(Sort.by("id")).stream()
                .map(item -> new Meal(item.getId(), item.getDay(), item.getMealType(), item.getItemName())).toList());
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<ComplaintItem>> complaints(@ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(complaints.findByRegistrationNumber(registration).stream()
                .sorted(Comparator.comparing(Complaint::getId).reversed()).map(ComplaintItem::from).toList());
    }

    @PostMapping("/complaints")
    public ResponseEntity<ComplaintItem> submitComplaint(
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration, @RequestBody ComplaintInput input) {
        String type = required(input.type(), 60, "Choose a complaint category.");
        if (!COMPLAINT_TYPES.contains(type)) throw badRequest("Choose a supported complaint category.");
        Complaint complaint = new Complaint();
        complaint.setRegistrationNumber(registration);
        complaint.setType(type);
        complaint.setDescription(required(input.description(), 2000, "Enter a description of up to 2,000 characters."));
        complaint.setImageData(validateImage(input.imageData()));
        return created(ComplaintItem.from(records.submitComplaint(complaint)));
    }

    @GetMapping("/leaves")
    public ResponseEntity<List<LeaveItem>> leaves(@ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(leaves.findByRegistrationNumber(registration).stream()
                .sorted(Comparator.comparing(LeaveApplication::getId).reversed()).map(LeaveItem::from).toList());
    }

    @PostMapping("/leaves")
    public ResponseEntity<LeaveItem> submitLeave(
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration, @RequestBody LeaveInput input) {
        String reason = required(input.reason(), 255, "Enter a leave reason of up to 255 characters.");
        LocalDate from = date(input.fromDate());
        LocalDate to = date(input.toDate());
        LocalTime departure = time(input.departureTime());
        LocalTime arrival = time(input.arrivalTime());
        if (from.isBefore(LocalDate.now()) || to.isBefore(from) || (from.equals(to) && !arrival.isAfter(departure))) {
            throw badRequest("Choose a current or future departure and a later return.");
        }
        LeaveApplication leave = new LeaveApplication();
        leave.setRegistrationNumber(registration);
        leave.setReason(reason);
        leave.setFromDate(from.toString());
        leave.setToDate(to.toString());
        leave.setDepartureTime(departure.toString());
        leave.setArrivalTime(arrival.toString());
        return created(LeaveItem.from(records.applyForLeave(leave)));
    }

    @GetMapping("/fees")
    public ResponseEntity<FeeDetails> fees(@ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        List<PaymentItem> history = payments.findByRegistrationNumber(registration).stream()
                .sorted(Comparator.comparing(PaymentRecord::getId).reversed())
                .map(p -> new PaymentItem(p.getId(), p.getAmount(), p.getStatus(), p.getTransactionId(), p.getPaymentDate()))
                .toList();
        String roomCategory = students.findByRegistrationNumber(registration).map(records::feeCategory).orElse(null);
        FeeBreakdown fee = roomCategory == null ? null : records.feeForCategory(roomCategory)
                .map(f -> new FeeBreakdown(f.getRent(), f.getMess(), f.getElectricity(), f.getMaintenance(), f.getTotal()))
                .orElse(null);
        return read(new FeeDetails(roomCategory, fee, history));
    }

    @GetMapping("/events")
    public ResponseEntity<MobileEvents.EventLists> events(
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(events.list(registration));
    }

    @GetMapping("/events/{id}")
    public ResponseEntity<MobileEvents.EventItem> event(@PathVariable Long id,
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(events.detail(id, registration));
    }

    @PutMapping("/events/{id}/registration")
    public ResponseEntity<MobileEvents.EventItem> register(@PathVariable Long id,
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        return read(events.register(id, registration));
    }

    @GetMapping("/payments/{id}/receipt")
    public ResponseEntity<PaymentItem> receipt(@PathVariable Long id,
            @ModelAttribute(name = "mobileRegistration", binding = false) String registration) {
        PaymentRecord payment = payments.findByIdAndRegistrationNumber(id, registration)
                .filter(record -> "SUCCESSFUL".equals(record.getStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This receipt is unavailable."));
        return read(new PaymentItem(payment.getId(), payment.getAmount(), payment.getStatus(),
                payment.getTransactionId(), payment.getPaymentDate()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiFailure> failure(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(new ApiFailure(error.getReason() == null ? "Request could not be authorized." : error.getReason()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiFailure> malformed() {
        return failure(badRequest("Send a valid JSON request."));
    }

    @ModelAttribute("mobileRegistration")
    String registration(@RequestHeader(name = AUTH, required = false) String authorization) {
        return sessions.authenticatedStudent(authorization).getRegistrationNumber();
    }

    private static <T> ResponseEntity<T> read(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    private static <T> ResponseEntity<T> created(T body) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(body);
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static String required(String value, int max, String message) {
        if (value == null || value.isBlank() || value.strip().length() > max) throw badRequest(message);
        return value.strip();
    }

    private static LocalDate date(String value) {
        try {
            if (value != null && value.matches("\\d{4}-\\d{2}-\\d{2}")) return LocalDate.parse(value);
        } catch (DateTimeParseException ignored) {}
        throw badRequest("Use a valid date in YYYY-MM-DD format.");
    }

    private static LocalTime time(String value) {
        try {
            if (value != null && value.matches("\\d{2}:\\d{2}")) return LocalTime.parse(value);
        } catch (DateTimeParseException ignored) {}
        throw badRequest("Use a valid time in HH:mm format.");
    }

    private static String validateImage(String data) {
        if (data == null || data.isEmpty()) return null;
        if (data.length() > 4 * ((MAX_IMAGE_BYTES + 2) / 3) + 24) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Images must be 2 MiB or smaller.");
        }
        int delimiter = data.indexOf(',');
        String prefix = delimiter < 0 ? "" : data.substring(0, delimiter);
        String format = switch (prefix) {
            case "data:image/jpeg;base64" -> "JPEG";
            case "data:image/png;base64" -> "PNG";
            default -> throw badRequest("Choose a JPEG or PNG image.");
        };
        try {
            byte[] bytes = Base64.getDecoder().decode(data.substring(delimiter + 1));
            if (bytes.length > MAX_IMAGE_BYTES) {
                throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Images must be 2 MiB or smaller.");
            }
            try (var stream = new javax.imageio.stream.MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
                var readers = ImageIO.getImageReaders(stream);
                if (!readers.hasNext()) throw badRequest("The attachment is not a valid image.");
                var reader = readers.next();
                try {
                    reader.setInput(stream, true, true);
                    if (!reader.getFormatName().equalsIgnoreCase(format) ||
                            reader.getWidth(0) > 4096 || reader.getHeight(0) > 4096 || reader.read(0) == null) {
                        throw badRequest("Choose a valid JPEG or PNG image up to 4096 pixels per side.");
                    }
                } finally {
                    reader.dispose();
                }
            }
            return prefix + "," + Base64.getEncoder().encodeToString(bytes);
        } catch (IOException | IllegalArgumentException invalid) {
            throw badRequest("The attachment is not a valid image.");
        }
    }

    public record ComplaintInput(String type, String description, String imageData) {}
    public record LeaveInput(String reason, String fromDate, String toDate, String departureTime, String arrivalTime) {}
    public record ApiFailure(String message) {}
    public record Meal(Long id, String day, String mealType, String itemName) {}
    public record ComplaintItem(Long id, String type, String description, String status, String resolutionTime,
                                Instant submittedAt, boolean hasImage) {
        static ComplaintItem from(Complaint c) {
            return new ComplaintItem(c.getId(), c.getType(), c.getDescription(), c.getStatus(), c.getResolutionTime(),
                    c.getSubmittedAt(), c.getImageData() != null && !c.getImageData().isBlank());
        }
    }
    public record LeaveItem(Long id, String reason, String fromDate, String toDate, String departureTime,
                            String arrivalTime, String status, String rejectReason, Instant submittedAt) {
        static LeaveItem from(LeaveApplication l) {
            return new LeaveItem(l.getId(), l.getReason(), l.getFromDate(), l.getToDate(), l.getDepartureTime(),
                    l.getArrivalTime(), l.getStatus(), l.getRejectReason(), l.getSubmittedAt());
        }
    }
    public record FeeBreakdown(double rent, double mess, double electricity, double maintenance, double total) {}
    public record PaymentItem(Long id, double amount, String status, String transactionId, String paymentDate) {}
    public record FeeDetails(String roomCategory, FeeBreakdown breakdown, List<PaymentItem> payments) {}
}
