package com.hostel.smart_hostel.service;

import com.hostel.smart_hostel.model.Event;
import com.hostel.smart_hostel.model.EventRegistration;
import com.hostel.smart_hostel.repository.EventRegistrationRepository;
import com.hostel.smart_hostel.repository.EventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MobileEvents {
    private static final Comparator<Event> BY_DATE = Comparator.comparing(Event::getEventDate,
            Comparator.nullsLast(Comparator.naturalOrder())).thenComparing(Event::getId);
    private final EventRepository events;
    private final EventRegistrationRepository registrations;

    public MobileEvents(EventRepository events, EventRegistrationRepository registrations) {
        this.events = events;
        this.registrations = registrations;
    }

    @Transactional(readOnly = true)
    public EventLists list(String student) {
        LocalDate today = LocalDate.now();
        var registeredIds = registrations.findByRegistrationNumber(student).stream()
                .map(EventRegistration::getEventId).collect(Collectors.toSet());
        List<EventItem> upcoming = events.findByArchivedFalseAndEventDateGreaterThanEqual(today).stream()
                .sorted(BY_DATE).map(event -> toItem(event, registeredIds.contains(event.getId()), today, false)).toList();
        List<EventItem> registered = events.findAllById(registeredIds).stream()
                .sorted(BY_DATE).map(event -> toItem(event, true, today, false)).toList();
        return new EventLists(upcoming, registered);
    }

    @Transactional(readOnly = true)
    public EventItem detail(Long id, String student) {
        Event event = events.findById(id).orElseThrow(MobileEvents::notFound);
        LocalDate today = LocalDate.now();
        boolean registered = registrations.existsByEventIdAndRegistrationNumber(id, student);
        if (!available(event, today) && !registered) throw notFound();
        return toItem(event, registered, today, true);
    }

    @Transactional
    public EventItem register(Long id, String student) {
        Event event = events.lockById(id).orElseThrow(MobileEvents::notFound);
        LocalDate today = LocalDate.now();
        if (!registrations.existsByEventIdAndRegistrationNumber(id, student)) {
            if (!available(event, today)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Registration is closed for this event.");
            }
            registrations.save(new EventRegistration(id, student));
            event.setRegistrationCount(event.getRegistrationCount() + 1);
        }
        return toItem(event, true, today, true);
    }

    private static EventItem toItem(Event event, boolean registered, LocalDate today, boolean withImage) {
        String image = withImage ? event.getImages().stream().filter(MobileEvents::supportedImage).findFirst().orElse(null) : null;
        return new EventItem(event.getId(), event.getTitle(), event.getDescription(), event.getEventDate(),
                event.getCategory(), event.getRegistrationCount(), registered, available(event, today), event.isArchived(), image);
    }

    private static boolean supportedImage(String value) {
        if (value == null || value.length() > 4 * 1024 * 1024) return false;
        int delimiter = value.indexOf(',');
        if (delimiter < 0 || delimiter == value.length() - 1) return false;
        String type = value.substring(0, delimiter);
        return switch (type) {
            case "data:image/jpeg;base64", "data:image/png;base64", "data:image/webp;base64",
                 "data:image/gif;base64" -> value.substring(delimiter + 1).matches("[A-Za-z0-9+/]+=*");
            default -> false;
        };
    }

    private static boolean available(Event event, LocalDate today) {
        return !event.isArchived() && event.getEventDate() != null && !event.getEventDate().isBefore(today);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "This event is unavailable.");
    }

    public record EventLists(List<EventItem> upcoming, List<EventItem> registered) {}
    public record EventItem(Long id, String title, String description, LocalDate date, String category,
                            int registrationCount, boolean registered, boolean registrationOpen, boolean archived,
                            String imageData) {}
}
