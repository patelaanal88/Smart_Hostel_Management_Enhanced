# Smart Hostel Management System Enhanced

Smart Hostel Management is a web application for student and hostel administrator workflows. Spring Boot serves the existing browser interface and REST APIs, and MySQL stores application records.

## Existing features

- Student and administrator signup and login, with email OTP sign-in.
- Student profiles, room and bed assignments, and room-change requests.
- Hostel complaints and leave applications, with administrator review and email notifications.
- Mess menus, events and event registration, and hostel staff directory management.
- Fee setup, UPI payment details, payment submissions, and administrator verification.

## Technology stack

Java 17, Spring Boot 4.0.1, Spring MVC, Spring Data JPA, MySQL, Maven, and a browser interface written in HTML, CSS, and JavaScript. A Dockerfile is available for packaging the backend.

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

## Planned mobile enhancement

A cross-platform React Native application built with Expo is planned. It will use the Spring Boot REST APIs backed by MySQL. The mobile application is pending implementation.

## Original project

[Smart Hostel Management](https://github.com/patelaanal88/Smart_Hostel_Management)
