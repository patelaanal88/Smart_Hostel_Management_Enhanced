# Day 4 final testing and delivery

**Student** Aanal Patel

**Work period** 11–12 December 2026

**Verification compiled** 12 December 2026

## Objective and outcome

Complete the final student workflows, verify their integration with the existing website, and prepare a reproducible demonstration. The delivered source includes mobile events, student registrations, verified receipt viewing and PDF sharing, explicit demo fixtures, and an Android preview profile. The final verification includes live API tests, two administrator pages rendered in headless Chrome, and Android and iOS JavaScript bundles.

## Completed mobile functionality

| Area | Delivered functionality |
| --- | --- |
| Access and navigation | Student sign-in and sign-out, protected Home, Services, Activity, and Profile tabs, and navigation to service details |
| Dashboard, profile, and room | Meal and request summaries, latest payment status, next upcoming event, student profile, and assigned room and bed |
| Mess and complaints | Daily and weekly menu, complaints with an optional JPEG or PNG photo, and complaint history and responses |
| Leave | Date and time pickers, application and history, and administrator decisions |
| Fees and receipts | Read-only fee components and payment records, plus receipt viewing and a PDF share action for owned verified payments |
| Events | Upcoming events, detail with an image when supported, registration, and My registrations |
| Activity and demo | Chronological dated records. Separately selected synthetic demo data includes varied statuses, payments, and events. |

The events and receipt screens follow the existing layout and shared loading, error, empty, and status components. Dashboard event data loads independently of the other summaries. The preview build uses the existing Smart Hostel icon and splash branding with application ID `com.hostel.smarthostel`, version `1.0.0`, and Android version code `1`.

## Final architecture

```mermaid
flowchart TD
    W[Existing website] --> L[Legacy Spring Boot endpoints]
    M[Expo student app] --> A[Protected mobile REST endpoints]
    M --> P[Local receipt PDF and share sheet]
    M --> Q[Explicit synthetic demo adapter]
    A --> S[Student session and ownership checks]
    S --> R[Shared Spring Data JPA repositories]
    L --> R
    R --> D[(MySQL hostel records)]
    L --> E[SMTP notifications]
```

Mobile registration links the authenticated student to the existing event and updates the shared administrator count in the same transaction. The database enforces a unique event and student pair. An owned, successful payment supplies the record used by the receipt view and PDF. The PDF contains the recorded payment fields and marks synthetic demo exports.

## Research findings R1–R7

| Finding and proposed improvement | Implementation and source | Verification, status, and limitation |
| --- | --- | --- |
| R1 · The original system had a web UI. Add a native student app. | Protected Expo Router screens and new events and receipt views in `mobile/src/app/` and `mobile/src/features/`. | Implemented. Android and iOS bundles passed. Physical-device UI testing is pending. |
| R2 · Payment verification was manual. Consider gateway verification and improve student visibility. | Read-only fee records and owner-checked receipts in `MobileServicesController.java` and `receipt.ts`. | Receipt eligibility and record ownership passed. Gateway integration remains a future proposal. |
| R3 · The website managed leave. Consider QR gate passes and improve student access. | Mobile leave applies and reads history through `HostelRecords.java` and `Leave.tsx`. | Shared administrator decisions verified through API tests. QR passes remain a future proposal. |
| R4 · Database and SMTP settings contained literals. Externalize credentials. | Spring Boot configuration and ignored local files from the sanitized baseline. | Local database and mail sink runs passed. Rotation of previously exposed original credentials remains unverified. |
| R5 · Legacy sign-in and record responses exposed too much. Add student sessions and narrow the returned fields. | Mobile sessions, server-derived ownership, and DTOs in `MobileStudentController.java` and `MobileServicesController.java`. | Missing, invalid, expired, and revoked sessions and administrator sign-in rejection passed. Legacy website authorization and password storage need separate hardening. |
| R6 · Static API addresses limited device connectivity. Configure the mobile server origin. | `EXPO_PUBLIC_API_URL`, backend adapter, and device setup. | Live loopback API and demo bundles passed. Trusted-LAN mobile interaction still needs a device check. |
| R7 · Legacy APIs lacked equivalent record ownership checks. Scope mobile reads and writes. | Protected mobile profile, complaint, leave, fee, receipt, and event registration routes. `EventRegistration.java` adds uniqueness. | Two-student isolation, foreign receipt rejection, tampered IDs, and concurrent duplicate registration passed. Legacy routes are outside the mobile authorization boundary. |

## Verification

| Check | Result |
| --- | --- |
| Backend | Java 17 Maven `clean verify` passed and packaged the Spring Boot JAR. |
| Live API regression | Passed against project-local MySQL 8.4 with synthetic accounts. Verified authentication, session expiry and revocation, shared mess and administrator updates, complaint photo validation, leave rules, payment data, registration ownership, and receipt access. |
| Events and receipts | Concurrent attempts from one student returned one registration. The website’s event endpoint showed the updated count. Archived events rejected new registrations. Verified receipts were available to the owner. Foreign, pending, and failed receipts were rejected. |
| Notifications and website | Complaint and leave notifications reached a local mail sink. Headless Chrome rendered seeded records on the administrator complaint and event pages. Administrator mutations and other website workflows were verified through API calls. |
| Mobile | TypeScript checking, lint, ten Node tests, the Expo SDK dependency check, and both platform bundles passed. The live API adapter passed student service reads and logout. |
| Demo data | Ran the seed twice on the project-local schema. The seeded record IDs were identical after the second run. |
| Device and screenshots | A mobile device, Android emulator, or iOS simulator was unavailable. Native interaction, splash appearance, and the PDF share sheet still need device verification. Genuine mobile screenshots remain pending. |
| Android APK | Temporary Android prebuild succeeded. The local run stopped when it could not find the Android SDK or `adb`. The Expo account check showed no active login. APK generation, checksum, and installation remain pending. |

## Technical delivery

The local seed provides synthetic records shared by the web and mobile clients. Expo Go supports the live backend and standalone demo mode. The Android preview profile selects demo mode and requires an available Android build environment. [Local seed instructions](../README.md#synthetic-data-and-android-preview) · [Mobile setup and APK commands](../mobile/README.md#android-preview-apk) · [Mobile API reference](../mobile/API.md)

The final source is ready for a local demonstration using Expo Go and synthetic data. Event dates and the administrator count come from the existing records. Event time, venue, and capacity are unavailable, and past anonymous website registrations cannot be assigned to individual students. Receipt eligibility uses the current verification status, and payment dates and references can be absent. Legacy website authorization and password storage require further work before real-data deployment. Payment gateways and QR-based gate passes remain future enhancements.

The final work extends the published baseline at `56a2a95`. Commit `cca9daf` contains the protected APIs, event persistence, synthetic seed, and live regression tests. Commit `25545e9` contains the Expo screens, PDF sharing, demo fixtures, and Android preview profile. The earlier implementation evidence appears in the Day 2 and Day 3 reports. [Day 2 report](day-2-mobile-setup-and-development.md) · [Day 3 report](day-3-implementation-and-verification.md)
