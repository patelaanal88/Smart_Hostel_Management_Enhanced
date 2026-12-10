# Day 2 mobile setup, development, and verification

**Student** Aanal Patel

**Work date** 9 December 2026

**Retrospective compiled** 10 December 2026

This report was compiled retrospectively from the verified Day 2 commits `ce72f1c`, `58ca8a5`, and `0857211`, together with the Day 2 verification results. The implementation described here is scoped to the source at `0857211`.

## 1. Day 2 objective

Prepare a sanitized enhanced project and establish a working native Android and iOS student app. The Day 2 scope covered student sign-in, a dashboard, profile and room details, protected navigation, and a live connection to the existing Spring Boot backend.

## 2. Enhanced project and repository setup

The enhanced project began with a fresh Git history. Its root commit, `ce72f1c`, imported the required Spring Boot, Maven, and website source from the original project. The import excluded the original Git history, IDE files, and generated build outputs. The separate enhanced repository records the mobile work while retaining the existing browser application and database model. [Original Smart Hostel Management project](https://github.com/patelaanal88/Smart_Hostel_Management) · [Enhanced project overview](../README.md)

## 3. Environment-based configuration

The sanitized baseline moved the original hardcoded database and SMTP credentials out of versioned Spring Boot configuration. `application.properties` reads variables such as `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `SMTP_USERNAME`, and `SMTP_PASSWORD`. Spring Boot can read them from the process environment or an optional root `.env` file in Java properties format. The tracked `.env.example` supplies placeholders, and Git ignores local environment files. Rotation or revocation of previously exposed original credentials was recorded separately and remained unverified during Day 2.

## 4. Backend and MySQL setup

The enhanced baseline used Java 17, Spring Boot 4.0.1, Spring Data JPA, Maven, and MySQL 8.4. Day 2 verification used an isolated project-local schema, a dedicated database user with fresh credentials, and synthetic student and administrator accounts. MySQL and the verification backend listened on loopback. The project-local database files and private backend configuration stayed outside version control. [Backend setup](../README.md#backend-and-website)

## 5. Existing REST API analysis

| Area | Inherited endpoints and Day 2 decision |
| --- | --- |
| Sign-in and registration | Reviewed `POST /api/auth/login` and `POST /api/auth/signup`. Website registration supplied the synthetic accounts. Mobile sign-in used a dedicated student session endpoint because the legacy login returned the full user record. |
| Profile and room | Reviewed `GET /api/students/{regNo}` and `GET /api/rooms/all`. The mobile profile endpoint derived the student from the session and returned that student's allocated room and bed. |
| Mess and events | Mapped `GET /api/mess/all` and the active and archived event routes as service candidates. |
| Complaints, leave, and fees | Documented legacy submission, history, fee breakdown, and payment status endpoints. The individual student routes and broad responses informed the later mobile authorization design. |

The Day 2 API mapping was committed in `0857211`. The maintained mapping also covers the later mobile service endpoints. [Mobile API reference](../mobile/API.md)

## 6. React Native, Expo, and TypeScript setup

The mobile app lived under `mobile/` and used Expo SDK 58, React Native 0.88, TypeScript, and Expo Router. The package manifest selected Node.js 22.13 or later, and the lockfile pinned the dependency tree used by `npm ci`. The source also established shared UI components, a theme, and separate backend and demo adapters.

## 7. Mobile application architecture

```mermaid
flowchart TD
    N[Expo Router screens] --> C[Authentication context]
    C --> A[Student API interface]
    A -->|Backend mode| H[HTTP client]
    A -->|Explicit demo mode| D[Synthetic in-memory adapter]
    H -->|REST and session bearer| B[Spring Boot mobile session and profile endpoints]
    B --> J[Existing JPA repositories]
    J --> M[(Shared MySQL database)]
    W[Existing website] --> L[Legacy Spring Boot endpoints]
    L --> J
```

The HTTP client handled the backend URL, requests, cancellation on timeout, and error mapping. The server managed session validity and selected the permitted profile fields. The demo adapter supplied synthetic data when explicitly selected.

## 8. Mobile application folder structure

| Path at `0857211` | Responsibility |
| --- | --- |
| `mobile/src/app/` | Welcome and login routes, protected tabs, and service route shells |
| `mobile/src/components/`, `mobile/src/theme/`, `mobile/assets/` | Shared UI, design tokens, and app branding |
| `mobile/src/context/` | Student session, profile loading, and sign-out state |
| `mobile/src/services/`, `mobile/src/mocks/` | API contracts, HTTP and backend adapters, service catalogue, and synthetic demo data |
| `mobile/src/utils/`, `mobile/tests/` | Input validation and service tests |

## 9. Student login, dashboard, and profile

| Screen | Completed on Day 2 |
| --- | --- |
| Welcome and login | Student registration-number and password form with input validation, visibility control, loading and error feedback, and a demo-mode label when selected. |
| Home | Personalized greeting, room and bed summary, profile shortcut, and service navigation. |
| Profile and room details | Read-only student profile with assigned room and bed. Pending assignments and unavailable profile data had distinct display states. |
| Services and Activity | Protected navigation was in place. Room details used the profile data. Other service routes and Activity displayed coming-soon states. |

## 10. Protected navigation and session authentication

Expo Router guarded the student Home, Services, Activity, and Profile tabs. The Spring Boot controller validated student credentials and issued a 30-minute in-memory session. A new sign-in replaced the student's prior mobile session. Profile requests used the server session to resolve the student and rechecked the role. The app cleared its authenticated state at expiry, after an unauthorized profile response, or on sign-out. Sign-out also requested server revocation. The client stored the session in memory and never persisted the password.

## 11. Backend API integration and configuration

| Mobile route at `58ca8a5` | Responsibility |
| --- | --- |
| `POST /api/mobile/session` | Validate sign-in and return a student session identifier, expiry, and registration number. Invalid credentials returned `401`, and administrator sign-in returned `403`. |
| `GET /api/mobile/profile` | Return the permitted profile fields for the authenticated student, including room and bed when assigned. |
| `DELETE /api/mobile/session` | Revoke the supplied active session and return `204`. |

The app used `EXPO_PUBLIC_API_URL` for the server origin. Emulator and simulator addresses were documented alongside the private LAN address used by physical phones. `EXPO_PUBLIC_API_MODE=demo` selected the synthetic adapter. A failed backend request surfaced an error in backend mode. [Device networking and configuration](../mobile/README.md#connect-to-spring-boot)

## 12. Actual Day 2 verification

| Check | Day 2 result |
| --- | --- |
| Backend build and startup | Maven verification and Spring Boot packaging succeeded with Java 17. The application started against the dedicated MySQL schema. |
| Live API checks | Verified invalid credentials, administrator rejection, student login, profile fallback, stored profile and assigned room and bed, and session revocation. The existing mess and active-events endpoints were checked at the API level. |
| TypeScript adapter | Exercised real sign-in, profile retrieval, and sign-out against Spring Boot. Access using the revoked session was rejected. |
| Mobile tooling | TypeScript and ESLint passed. All five Node tests passed, covering validation, synthetic sign-in and sign-out, adapter requests, error handling, and timeouts. The Expo dependency check passed. |
| Expo development server | Metro returned native bundles for Android and iOS. On-device navigation and form interactions remained unverified. |

## 13. Relevant source and commit evidence

| Commit | Implementation evidence |
| --- | --- |
| `ce72f1c` · Initialize sanitized hostel management project | `src/main/resources/application.properties`, `.env.example`, `.gitignore`, and the imported browser and backend source |
| `58ca8a5` · Add student mobile session and profile APIs | `src/main/java/com/hostel/smart_hostel/controller/MobileStudentController.java` |
| `0857211` · Build Expo student app and protected navigation | `mobile/package.json`, `mobile/src/app/_layout.tsx`, `mobile/src/context/AuthContext.tsx`, `mobile/src/services/backend.ts`, `mobile/API.md`, and `mobile/tests/services.test.mjs` |

The file paths in this table refer to the historical commits.

## 14. Research findings addressed

| Day 1 finding | Day 2 outcome |
| --- | --- |
| R1 · Web-only baseline | Established the native app and implemented the student entry flow, dashboard, and profile. |
| R2 · Manual payment verification | Mapped the existing browser workflow. Mobile fee and payment views were pending. |
| R3 · Existing leave workflow | Mapped leave requests and approvals. Mobile submission and history were pending. QR passes remained an alternative proposal. |
| R4 · Literal configuration | Externalized credentials in the sanitized baseline and documented ignored local configuration. |
| R5 · Legacy authentication and broad responses | Added an expiring student session and a scoped profile response. Legacy password storage and authorization remained open. |
| R6 · Hardcoded API addresses | Added configurable mobile server access and documented local device networking. |
| R7 · Record ownership | Enforced server-derived ownership for mobile profile reads. Ownership checks for service records were planned for Day 3. |

[Day 1 enhancement research and architecture analysis](day-1-enhancement-research.md)

## 15. Challenges and solutions

- Maven dependency resolution initially failed. Cached dependencies enabled compilation, and a later network-enabled run completed packaging.
- MySQL initialization initially failed in the restricted process environment. Running it with the installed distribution's support files and loopback access allowed the dedicated database to initialize.
- npm initially failed to reach the registry. A network-enabled retry installed the Expo dependency tree, and the Expo compatibility check confirmed the installed versions.
- The legacy login response carried fields the mobile app did not need. The mobile controller issued a student session and returned a limited profile from a separate route.

## 16. Remaining limitations and planned Day 3 work

Day 2 left the mobile mess menu, complaints, leave applications, read-only fees and payments, and activity feed for Day 3. Those services needed dedicated mobile authorization and verification against records shared with the website. Mobile events and receipt downloads were still pending. The inherited website required separate authorization and password-storage hardening. Physical-device testing and Android APK verification remained future work. [Day 3 implementation and verification report](day-3-implementation-and-verification.md)
