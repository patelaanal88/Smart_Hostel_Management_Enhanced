# Smart Hostel Management System — Enhancement Research and Architecture

**Student:** Aanal Patel

**Research topic:** Day 1 — Research and Enhancement Planning (8 December 2026)

**Supplementary evidence compiled:** 10 December 2026

This document expands the Day 1 enhancement plan. The detailed source-code inspection and official documentation checks recorded here were performed on 10 December; this is supplementary evidence, not a timestamped record of activities on 8 December. The original project is the baseline, and the proposed architecture describes the intended enhancement, not a claim that every feature has been completed.

## 1. Objective and approach

Identify practical improvements to the existing hostel management system without rebuilding the backend or database. Review its source structure and representative workflows, compare three potential enhancements, and select an achievable mobile application scope for the remaining three development days.

## 2. Existing system

The original project uses HTML, CSS and JavaScript for student and administrator web pages, Java 17 and Spring Boot for REST endpoints, Spring Data JPA for database access, MySQL for persistent data, and SMTP for email features. The original project contains student registration and login, room and bed management, fee management, complaints, leave applications, mess menus, staff and events. The fee interface also includes a UPI QR workflow and PDF receipt generation. These are existing features, not newly proposed work.

### Current architecture (original baseline)

```mermaid
flowchart TD
    S[Student] --> W[Student web pages]
    A[Administrator] --> AW[Admin web pages]
    W -->|HTTP REST requests| C[Spring Boot REST controllers]
    AW -->|HTTP REST requests| C
    C --> R[Spring Data JPA repositories]
    R --> D[(MySQL database)]
    C --> M[SMTP email service]
```

The frontend stores user information locally in the browser and calls backend endpoints. The fee page also calls a third-party QR image service for its UPI payment instructions. The controllers in the original source interact with repositories directly in several workflows. The original project does not contain a dedicated React Native or Flutter mobile client.

## 3. Source-code evidence and improvement opportunities

The following locations were cross-checked against the adjacent original Git clone at commit `5f6167a`. Line numbers refer to that baseline. No credential values or personal records are reproduced.

Java paths below are relative to `src/main/java/com/hostel/smart_hostel/`. Web paths are relative to `src/main/resources/static/`.

| ID | Evidence (original source) | Finding | Proposed improvement |
| --- | --- | --- | --- |
| R1 | `student_dashboard.html`, `admin_dashboard.html`; project directory structure | Existing user interfaces are web pages; no dedicated mobile app in the supplied source. | Native mobile student frontend sharing the backend. |
| R2 | `controller/FeeController.java:63–100`; `student-fees.html:45–46, 119–137`; `model/PaymentRecord.java:14–17` | Payment record begins as pending; students enter a UTR and an administrator updates status. | Future gateway integration with server-side transaction verification, status reconciliation and duplicate prevention. |
| R3 | `controller/LeaveController.java:24–53, 65–77, 101 onward` | Leave application and status processing exist; no QR gate-pass generation or scan workflow is implemented in this controller. | Future approved-leave pass with expiry, authenticated scanning and entry/exit logging. |
| R4 | `src/main/resources/application.properties:2–4, 10–11` | Database and SMTP credentials are configured as literals. | Externalize sensitive configuration; exclude local environment files from Git; rotate exposed live credentials separately. |
| R5 | `controller/AuthController.java:37–44, 72–82`; `model/User.java:27, 51–52`; `login.html:79–86, 124–132` | Login directly compares passwords and returns the user object; the browser stores the response. | Student-only expiring sessions, limited profile responses, no password storage on the client; plan password hashing and full legacy API authorization separately. |
| R6 | `login.html:79, 101, 124`; `student-fees.html:69, 100, 137` | API calls use hardcoded localhost addresses. A physical phone cannot use its own localhost to reach the development machine. | Configurable mobile API base URL; document emulator/phone networking; use HTTPS for deployed services. |
| R7 | `controller/StudentController.java:19–48`; `controller/ComplaintController.java:23–49`; `controller/LeaveController.java:101 onward` | Some legacy endpoints take student identifiers or expose broad records without an ownership check visible in the endpoint. | Verify student identity on the server and scope mobile reads/writes to the authenticated student; enforce administrator roles before using real data. |

These are static inspection findings, not the results of penetration testing or production incident verification.

## 4. Comparison of proposed enhancements

| Enhancement | Main benefit | Dependencies and risks | Estimated effort (planning estimate) |
| --- | --- | --- | --- |
| Mobile application | Convenient access to multiple hostel services on phones | React Native/Expo setup, existing API compatibility, secure sessions, device networking and testing | 2–3 focused days for a student MVP |
| Automated payment gateway | Reduce manual UTR verification | Gateway test account, order lifecycle, signature verification and handling failed/duplicate payments | 1–2 days for a limited test integration |
| QR digital gate pass | Improve leave verification and entry/exit records | Pass lifecycle, authorized scanner interface, expiry and replay protection | 1–2 days for a limited prototype |

The estimates are not measured implementation times. Payment and gate passes are alternatives for future work, not commitments for the selected mobile MVP.

### Mobile technology selection

| Approach | Assessment |
| --- | --- |
| React Native + Expo | Shared JavaScript/TypeScript mobile codebase, native UI components, REST networking and development tooling; selected for this project. |
| Flutter | Cross-platform alternative; requires Dart and a separate UI/tooling learning path. |
| PWA or WebView | Faster reuse of web pages but offers less scope for a dedicated native student UI. |

Expo provides cross-platform application tooling, and React Native offers HTTP networking through Fetch. These capabilities support reusing the Spring Boot backend rather than creating another database or backend. Expo public environment variables may configure an API base URL but must not contain secrets.

## 5. Selected enhancement and proposed architecture

The selected enhancement is a dedicated student mobile application using React Native, Expo and TypeScript. Existing student and administrator websites remain available. The mobile app communicates with the existing Spring Boot backend through REST APIs. The backend owns authentication, authorization and database access; the mobile app must never connect directly to MySQL.

```mermaid
flowchart TD
    A[Admin and student browsers] --> W[Existing HTML CSS JavaScript website]
    S[Student Android or iOS phone] --> N[React Native and Expo screens]
    N --> L[Navigation and authentication state]
    L --> P[Central mobile API client]
    P -->|REST and student session token| G[Student mobile API and authorization]
    W -->|Existing REST APIs| B[Spring Boot controllers and workflows]
    G --> R[Spring Data JPA repositories]
    B --> R
    R --> D[(Shared MySQL database)]
    B --> M[SMTP email service]
    E[Private server environment configuration] -.-> G
    E -.-> B
```

The main architectural change is the addition of a mobile presentation layer and a protected mobile API boundary, not a replacement of the existing server or database. The website and mobile app share the same underlying hostel records. Legacy website authorization and password-storage hardening remain separate requirements.

### Planned mobile scope

- Student sign-in, sign-out, dashboard, profile and allocated room/bed details.
- Mess menu, complaint submission/history, leave application/history and read-only fee details, subject to verified API compatibility and authorization.
- Central API client, configurable backend address, validation, loading/error states, and explicit synthetic demo mode if needed.
- Test backend operations and physical-device interactions; attempt an Android APK if the build environment permits.

## 6. Four-day plan

| Day | Target |
| --- | --- |
| 8 Dec — Day 1 | Identify enhancements, compare feasibility and select mobile development. |
| 9 Dec — Day 2 | Sanitize baseline, configure backend/database, initialize Expo app, implement navigation, student authentication and profile/dashboard. |
| 10 Dec — Day 3 | Implement additional hostel service screens and enforce server-side student ownership checks. |
| 11 Dec — Day 4 | Verify integration, test on a device, fix issues, improve documentation and attempt Android APK generation. |

## 7. Completed development at the supplementary review

| Area | Verified in the enhanced source |
| --- | --- |
| Configuration | The enhanced `application.properties` uses environment variables and supports a local ignored `.env`. The repository provides placeholder configuration. Revocation of credentials exposed in the original history remains separate and was not verified. |
| Mobile foundation | The [Expo app](../mobile/README.md) has student sign-in, dashboard and profile screens, allocated room and bed details, and sign-out. It has a configurable backend URL and an explicit synthetic demo mode. |
| Mobile API | The [mobile API mapping](../mobile/API.md) documents a student-only session endpoint and a session-scoped profile. The server issues 30-minute sessions, rejects administrator logins on that endpoint, and excludes passwords and sensitive profile fields from the mobile response. Existing website endpoints still need authorization and password-storage hardening. |
| Pending work | The mobile mess, complaints, leave, fees, events and activity routes show planned screens. Payment gateway integration and QR gate passes remain proposals. Physical-device testing and an Android APK are not recorded as complete here. |

## 8. Verification criteria

- A student can sign in and sign out; invalid credentials and administrator access are rejected by mobile authentication.
- The application displays only the authorized student's records; direct attempts to access another student's records are denied.
- A mobile complaint or leave submission appears in the existing administrator workflow when connected to the same backend.
- The mess menu and fee status reflect backend data, not silently substituted mock values.
- Backend configuration contains no committed live credentials. Demo mode uses synthetic data and is clearly labelled.
- Record actual build, API and device testing results; do not describe planned features or an untested APK as complete.

## 9. References

- [Original project repository](https://github.com/patelaanal88/Smart_Hostel_Management) — original architecture and source modules, cross-checked against the adjacent Git clone.
- [Expo documentation](https://docs.expo.dev/) — cross-platform tooling and navigation.
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/) — public API configuration and secret-handling limits.
- [React Native networking](https://reactnative.dev/docs/network) — HTTP requests and REST integration.
- [Razorpay integration steps](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) — order creation and server-side payment verification, for the alternative enhancement.
- [Spring Boot externalized configuration](https://docs.spring.io/spring-boot/reference/features/external-config.html) — external configuration and environment variables.

Official documentation was checked on 10 December 2026. This supplementary document does not establish that the sources were visited on 8 December.
