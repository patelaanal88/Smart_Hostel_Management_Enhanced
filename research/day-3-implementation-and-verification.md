# Day 3 implementation and verification

**Student** Aanal Patel

**Work date** 10 December 2026

Day 3 connects the native student app to the enhanced backend and the website's existing MySQL records. The app includes a current-day and weekly mess menu, complaint submission and tracking, leave application and history, read-only fees and payment records, and dated activity. Dashboard cards link to these services and summarize meals, pending requests and the latest recorded payment status.

## Research traceability

| Day 1 finding | Day 3 outcome |
| --- | --- |
| R1 · Web-only baseline | Added working native student service screens under `mobile/src/features/` and connected them through the protected Expo Router layout. |
| R2 · Manual UTR workflow | Mobile displays recorded fee components, transaction references and payment statuses. The website retains payment submission and verification. The mobile API has no payment mutation route or calculated outstanding balance. |
| R3 · Existing leave workflow | Mobile submits to the shared leave records, uses the existing pending and approved leave rules, and displays administrator decisions. QR gate passes remain outside scope. |
| R4 · Literal configuration | Backend verification used the ignored local environment and a dedicated loopback MySQL instance. Original credential revocation is a separate task. |
| R5 · Legacy login and broad responses | The mobile service controller checks the expiring server session and current student role on every protected operation. DTOs omit account passwords, Aadhaar numbers, family details, and unnecessary image or payment data. |
| R6 · Hardcoded network addresses | Mobile service requests continue to use `EXPO_PUBLIC_API_URL`. The mobile README records LAN, Android emulator and iOS simulator addresses and requires HTTPS for deployment. |
| R7 · Ownership | The authenticated session supplies the registration number for mobile reads and writes. Integration tests cover two students and supplied identifiers. The legacy website still requires its own authorization controls. |

## Implementation

Backend and live integration tests are in commit `e6ec07b`. The Expo screens, API adapter, and service tests are in commit `f62d52b`.

- `MobileServicesController.java` exposes protected mess, complaint, leave and fee endpoints. Complaint attachments accept validated JPEG or PNG data up to 2 MiB and 4096 pixels per side.
- `HostelRecords.java` shares complaint and leave creation and fee category selection with the website. Creation uses new rows and records actual submission times. Leave submissions serialize on the student's database row to enforce the existing pending-leave rule safely.
- The existing website administrator actions update the same records. The complaint and leave web screens escape displayed record text. The integration tests intercepted notification mail locally using only synthetic addresses.
- Backend mode shows real server data and errors. Demo mode is explicitly selected and supports synthetic menu, fee, complaint and leave flows. Activity uses recorded dates and shows the current status of each dated record.

## Verification

| Check | Result |
| --- | --- |
| Java 17 and Maven | `clean verify` passed and produced the Spring Boot JAR. |
| MySQL and REST API | The baseline and updated apps started against project-local MySQL 8.4. The integration script adds synthetic fixtures without resetting existing data. The real TypeScript adapter also passed live service reads and logout. |
| Mobile security | Live requests verified missing, invalid, expired and revoked sessions, rejection of administrator credentials on mobile sign-in, two-student record isolation, and ignored client-supplied ownership and record IDs. Mobile requests cannot update complaint or leave records or submit payments. |
| Validation and shared workflows | Valid image submission, invalid and oversized attachments, invalid leave timing and the pending-leave rule passed. Website admin APIs saw mobile complaints and leave applications. Status updates, menu edits and verified payments appeared in mobile responses. |
| Mobile toolchain | TypeScript, lint, eight Node tests and the Expo compatibility check passed. Metro exported Android and iOS bundles. |
| Device or browser UI | Pending. Verification of website workflows was at the API level. |

Run the backend integration test using [the local setup and verification instructions](../mobile/README.md#checks-and-limitations). The endpoint contracts appear in the [mobile API mapping](../mobile/API.md).

## Remaining work and Day 4

- Test navigation, photo attachment, date and time pickers, refresh and expiry on a physical device. Generate and verify the Android APK after the device checks.
- Existing website endpoints still lack equivalent authorization and password-storage protections. Limit this build to synthetic data. Add server-side legacy role and ownership checks, restrict administrator enrollment, and migrate password storage before real-data deployment.
- Older complaint and leave records can have no submission timestamp. Payment dates can be absent, and approval or resolution timestamps and balance periods are unavailable. Activity omits undated entries and does not create separate approval events.
- Events and receipt downloads remain pending. The app does not process payments or generate gate passes.
