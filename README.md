# Smart Hostel Management System Enhanced

Smart Hostel Management is a web application for student and hostel administrator workflows. Spring Boot serves the existing browser interface and REST APIs, and MySQL stores application records.

## Existing features

- Student and administrator signup and login, with email OTP sign-in.
- Student profiles, room and bed assignments, and room-change requests.
- Hostel complaints and leave applications, with administrator review and email notifications.
- Mess menus, events and event registration, and hostel staff directory management.
- Fee setup, UPI payment details, payment submissions, and administrator verification.

## Technology stack

Java 17, Spring Boot 4.0.1, Spring MVC, Spring Data JPA, MySQL, Maven, and a browser interface written in HTML, CSS, and JavaScript. The student app uses Expo, React Native, Expo Router, and TypeScript. A Dockerfile is available for packaging the backend.

## Local setup

1. Use JDK 17, Maven 3.6.3 or later, and a running local MySQL instance. The project builds with Maven directly.
2. Create an empty development schema named `smart_hostel` and a dedicated local MySQL user. Grant that user privileges within the development schema so Hibernate can create and update the application tables.
3. From the project root, copy the environment template and edit `.env` with the new development credentials.

   ```sh
   cp .env.example .env
   ```

4. Build and start Spring Boot from the project root.

   ```sh
   mvn clean verify
   mvn spring-boot:run
   ```

5. Open [the local landing page](http://localhost:8080/landing.html). Create test accounts and enter synthetic student, staff, and payment details only. Keep the backend local while reviewing the inherited authentication and authorization before any deployment with real data.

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

If `.local/mysql/data` and the private root `.env` are already provisioned, keep that environment file and start the isolated database from the repository root in a separate terminal:

```sh
mysqld --no-defaults --basedir=/opt/anaconda3 --lc-messages-dir=/opt/anaconda3/share/mysql \
  --datadir="$PWD/.local/mysql/data" --socket=/tmp/smart-hostel-day2-mysql.sock \
  --bind-address=127.0.0.1 --port=33316 --mysqlx=OFF \
  --pid-file="$PWD/.local/mysql/mysql.pid" --log-error="$PWD/.local/mysql/server.log"
```

This uses the installed Anaconda MySQL binary. The private environment is configured for the `smart_hostel_dev` schema. Use the general local setup above on a machine without this directory.

## Student mobile app

The native app provides student sign-in, protected tabs, a personalized dashboard, profile and room assignment. Day 3 adds the weekly mess menu, complaint submission and history, leave applications and history, read-only fees and payments, and dated activity. The mobile API scopes each student's records to the authenticated server session. The browser and mobile app share the same MySQL records.

Use the dedicated local database and synthetic accounts. The legacy website still needs server-side role and ownership checks and a password-storage migration before it can handle real student data.

```sh
cd mobile
npm ci
test -f .env || cp .env.example .env
npm start
```

See the [mobile setup and device configuration](mobile/README.md), [REST API mapping](mobile/API.md), and [Day 3 implementation and verification](research/day-3-implementation-and-verification.md).

## Research and Planning

The [Day 1 enhancement research and architecture analysis](research/day-1-enhancement-research.md) covers the original system, the alternatives considered, the proposed mobile architecture, and the development status verified on 10 December 2026.

## Original project

[Smart Hostel Management](https://github.com/patelaanal88/Smart_Hostel_Management)
