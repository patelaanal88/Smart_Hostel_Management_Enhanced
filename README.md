# Smart Hostel Management System Enhanced

Smart Hostel Management supports student and administrator workflows for a campus hostel. This enhancement adds a native Android and iOS student app that shares the existing Spring Boot backend and MySQL records with the website. Students can check hostel information and submit requests from a phone. Administrators continue to manage hostel operations in the browser. [Original Smart Hostel Management project](https://github.com/patelaanal88/Smart_Hostel_Management)

## Existing web application

- Student and administrator registration and sign-in, including email OTP sign-in.
- Student profiles, room and bed assignments, and room-change requests.
- Complaint and leave review with email notifications.
- Mess menus, staff directory, events, and event registration.
- Fee configuration, UPI payment details, submissions, administrator verification, and receipt generation.

## Completed mobile features

- Student sign-in and sign-out, protected navigation, and a dashboard with meal, request, and payment summaries.
- Student profile and allocated room and bed details.
- Weekly mess menu, complaint submission with an optional photo, and complaint tracking.
- Leave applications with date and time pickers, history, and administrator decisions.
- Read-only hostel fees and payment records, verified receipt viewing and PDF sharing, and an activity feed for dated records.
- Upcoming events, event details, and student-owned registrations.
- Configurable backend access and an explicitly selected synthetic demo mode.

## Technology stack

| Layer | Technology |
| --- | --- |
| Web | HTML, CSS, and JavaScript |
| Mobile | Expo SDK 58, React Native 0.88, Expo Router, and TypeScript |
| Backend | Java 17, Spring Boot 4.0.1, Spring MVC, and Spring Data JPA |
| Data and tooling | MySQL, SMTP, Maven, npm, and Docker for backend packaging |

## Current architecture

```mermaid
flowchart TD
    W[Student and administrator browsers] --> L
    M[Expo student app] -->|REST and student session token| A
    subgraph B[Spring Boot backend]
        L[Web pages and legacy REST endpoints] --> R[Shared workflows and Spring Data JPA]
        A[Protected mobile endpoints] --> R
    end
    R --> D[(Shared MySQL database)]
    M --> P[On-device receipt PDF and share sheet]
    L --> S[SMTP notifications]
```

The mobile backend resolves record ownership from the authenticated student session. Mobile complaints and leave requests appear in the existing administrator workflows. Event registrations update the existing administrator count, and only the owning student can retrieve a verified receipt.

## Project structure

```text
src/main/java/                 Spring Boot controllers, services, models, and repositories
src/main/resources/static/     Existing browser application
mobile/src/                    Expo routes, screens, API client, and demo data
mobile/tests/                  Mobile service tests
tests/                         Live backend and mobile API integration test
research/                      Enhancement research and verification reports
scripts/                       Local synthetic demonstration seed
docs/                          Video demonstration guide
```

## Local setup

### Backend and website

1. Install JDK 17, Maven 3.6.3 or later, and MySQL. Start a local MySQL instance, create a development schema named `smart_hostel`, and grant a dedicated development user schema-level privileges so Hibernate can create and update tables. If this workspace already has an isolated database, follow the [project-local MySQL instructions](#project-local-mysql-on-the-development-mac).
2. From the repository root, create `.env` if needed and fill in the development database settings.

   ```sh
   test -f .env || cp .env.example .env
   ```

3. Run the following with JDK 17 active.

   ```sh
   mvn clean verify
   mvn spring-boot:run -Dspring-boot.run.arguments=--server.address=127.0.0.1
   ```

4. Open the website and create synthetic test accounts. [Local hostel website](http://localhost:8080/landing.html)

### Student mobile app

Use Node.js 22.13 or later on the Node 22 release line and run the following from the repository root.

```sh
cd mobile
npm ci
test -f .env || cp .env.example .env
npm start
```

The mobile template selects demo mode. Set `EXPO_PUBLIC_API_MODE=backend` and configure `EXPO_PUBLIC_API_URL` to use Spring Boot. For a physical phone, use the development computer’s private LAN address and follow the backend binding instructions. [Expo Go and device setup](mobile/README.md)

## Environment variables


Spring Boot reads the optional `.env` file in the working directory as a Java properties file. Use plain `KEY=value` entries without shell quotes or an `export` prefix. You can also set the same names in your shell, IDE run configuration, or deployment environment. Environment variables take precedence over `.env`. The template uses placeholders and `.env` is ignored by Git.

| Variable | Purpose |
| --- | --- |
| `DB_URL` | JDBC URL for the MySQL development schema. |
| `DB_USERNAME`, `DB_PASSWORD` | Dedicated database user and fresh password. |
| `SMTP_HOST`, `SMTP_PORT` | SMTP endpoint. Defaults to a local mail catcher on `localhost:1025`. |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Credentials for an authenticated SMTP server. Leave these blank for a local mail catcher that accepts anonymous connections. |
| `SMTP_AUTH`, `SMTP_STARTTLS` | Set according to your SMTP provider. Both default to `false` for local development. |

Start a local mail catcher to exercise OTP and email notifications with synthetic addresses. If you configure an authenticated SMTP provider, use fresh development credentials and enable SMTP authentication and STARTTLS as required.

## Project-local MySQL on the development Mac

If `.local/mysql/data` and the private root `.env` are already provisioned, keep that environment file and start the isolated database from the repository root in a separate terminal.

```sh
mysqld --no-defaults --basedir=/opt/anaconda3 --lc-messages-dir=/opt/anaconda3/share/mysql \
  --datadir="$PWD/.local/mysql/data" --socket=/tmp/smart-hostel-day2-mysql.sock \
  --bind-address=127.0.0.1 --port=33316 --mysqlx=OFF \
  --pid-file="$PWD/.local/mysql/mysql.pid" --log-error="$PWD/.local/mysql/server.log"
```

This uses the installed Anaconda MySQL binary. The private environment is configured for the `smart_hostel_dev` schema. Use the general local setup above on a machine without this directory.

## Demonstration and Android preview

Run the Expo app in demo mode for standalone synthetic data. Use the seeded local backend when demonstrating updates between the administrator website and the mobile app. The Android preview build profile selects demo mode. [Video demonstration guide](docs/demo-guide.md) · [Android APK build instructions](mobile/README.md#android-preview-apk)

## Research and Planning

- Enhancement alternatives, baseline architecture, and the selected plan. [Day 1 research and architecture analysis](research/day-1-enhancement-research.md)
- Sanitized project setup, mobile architecture, and historical verification results. [Day 2 mobile development and verification](research/day-2-mobile-setup-and-development.md)
- Mobile endpoint contracts and legacy API boundaries. [REST API mapping](mobile/API.md)
- Research traceability, implementation commits, and verification evidence. [Day 3 implementation and verification](research/day-3-implementation-and-verification.md)
- Final scope, security results, and delivery evidence. [Day 4 final testing and delivery](research/day-4-final-testing-and-delivery.md)

## Development progress

| Day | Status and outcome |
| --- | --- |
| Day 1 · 8 December 2026 | Selected the mobile enhancement and planned the architecture. Supplementary source evidence was compiled on 10 December. |
| Day 2 · 9 December 2026 | Established the sanitized baseline and built mobile sign-in, protected navigation, dashboard, and profile and room screens. |
| Day 3 · 10 December 2026 | Implemented mess, complaints, leave, fees, and activity. Verified mobile authorization and shared website workflows at the API level. |
| Day 4 · 11 December 2026 | Completed events, verified receipts, synthetic demonstration data, final regression checks, and the Android preview profile. Device and APK verification remain pending. |

## Final verification

| Check | Verified result |
| --- | --- |
| Backend | Maven `clean verify` passed with Java 17. Spring Boot ran against project-local MySQL 8.4. |
| Live integration | The TypeScript API adapter passed service reads and logout. Live tests verified two-student ownership, session expiry and revocation, form validation, shared administrator updates, concurrent event registration, and receipt eligibility. |
| Website and demo | Headless Chrome rendered seeded administrator complaint and event records. The live seed ran twice with identical record IDs. |
| Mobile toolchain | TypeScript, lint, all ten Node tests, and the Expo dependency check passed. Metro exported Android and iOS bundles. |

## Known limitations and pending work

- Mobile device interaction, native PDF sharing, and APK installation remain unverified. A local Android SDK or an authorized EAS account is required to build the APK.
- Use synthetic records for local testing. Legacy website endpoints still need server-side role and ownership checks, restricted administrator enrollment, and password-storage hardening.
- Activity omits undated entries. Fee records show recorded amounts and statuses, and the available data does not establish an outstanding balance.
- The event model has no time, venue, or capacity. Existing anonymous website registrations are represented by their aggregate count. Payment submission and approval are website workflows.
- Payment gateways and QR-based gate passes are future enhancement options.
