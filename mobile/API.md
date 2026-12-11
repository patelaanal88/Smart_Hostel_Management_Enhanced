# Mobile API mapping

The route contracts come from the enhanced project's Spring MVC controllers, JPA entities, repositories and browser JavaScript. Calls send JSON where a body is listed. The legacy controllers often return plain-text errors.

## Mobile authentication and profile

| Method and path | Request | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/mobile/session` | `{"username":"ST1234","password":"<student-password>"}`. The inherited login field `username` carries the registration number. | `200` with `token`, `expiresAt` (ISO UTC timestamp), and `registrationNumber`. | `401` for bad credentials, `403` for a valid non-student login, `503` if session capacity is exhausted. |
| `GET /api/mobile/profile` | `Authorization: Bearer <token>`. Student identity comes from the server session. | `200` with `registrationNumber`, `name`, `email`, `collegeName`, `branch`, `assignedRoom`, and `assignedBed`. The last five fields may be null. When a profile record is absent, the name and email come from the account. | `401` for a missing, expired or revoked session, or an account that can no longer access the student profile. |
| `DELETE /api/mobile/session` | `Authorization: Bearer <token>`. | `204`. Revokes the presented session and is idempotent for a correctly formatted token. | `401` for a missing or malformed token. |

Bearer tokens live in memory for 30 minutes by default on the server and in the client. A new login replaces that student's previous mobile session. The server rechecks the student role on profile access. Logout clears client state immediately and attempts server revocation. Responses containing credentials for a mobile session or student profile use `Cache-Control: no-store`.

## Protected hostel services

Each route under `/api/mobile` below requires `Authorization: Bearer <token>`. The server resolves the student from the token and rechecks the account role. The request bodies and query strings do not grant access based on student IDs, record IDs, or statuses. Responses use `Cache-Control: no-store`.

| Method and path | Request | Response |
| --- | --- | --- |
| `GET /api/mobile/mess` | No body | `200` with an array of `id`, `day`, `mealType`, `itemName`. |
| `GET /api/mobile/complaints` | No body | `200` with owned complaints in descending ID order. Fields are `id`, `type`, `description`, `status`, `resolutionTime`, nullable ISO `submittedAt`, and `hasImage`. |
| `POST /api/mobile/complaints` | `type`, `description` (up to 2,000 characters), optional `imageData` (base64 data URI containing JPEG or PNG, up to 2 MiB and 4096 px per side) | `201` with the created complaint DTO. |
| `GET /api/mobile/leaves` | No body | `200` with owned applications in descending ID order. Includes `id`, `reason`, `fromDate`, `toDate`, `departureTime`, `arrivalTime`, `status`, `rejectReason`, and nullable ISO `submittedAt`. |
| `POST /api/mobile/leaves` | `reason` (up to 255 characters), `fromDate` and `toDate` as `YYYY-MM-DD`, and `departureTime` and `arrivalTime` as `HH:mm`. | `201` with created leave DTO. `409` for pending or active approved leave. |
| `GET /api/mobile/fees` | No body | `200` with nullable `roomCategory` and `breakdown` (`rent`, `mess`, `electricity`, `maintenance`, `total`), plus owned `payments` in descending ID order. Payment fields are `id`, `amount`, `status`, `transactionId`, and nullable `paymentDate`. |

Service errors use `{"message":"…"}`. Missing, invalid, revoked or expired sessions return `401`. Invalid input or missing student profile on submission returns `400`. An oversized attachment returns `413`. Mobile complaint and leave updates occur through the existing administrator workflow. Fees are read-only in the app. Current fee components do not establish an outstanding balance or the period that any payment covers.

Activity combines real submission timestamps and supported recorded payment dates in chronological order. Earlier records without dates remain available in their service histories. Approval and resolution timestamps are unavailable, so activity shows each record's current status without creating separate update events.

## Events and verified receipts

These mobile routes require the authenticated student session and return `Cache-Control: no-store`.

| Route | Result |
| --- | --- |
| `GET /api/mobile/events` | `200` with `upcoming` and `registered` arrays. Registered items belong to the caller. |
| `GET /api/mobile/events/{id}` | `200` with event details and the first supported image when present. Archived and past events are visible here only to the caller who registered. |
| `PUT /api/mobile/events/{id}/registration` | No body required. `200` with the updated event. Retrying an existing registration returns the same registration state and leaves the count intact. New registration for an archived or past event returns `409`. |
| `GET /api/mobile/payments/{id}/receipt` | `200` with `id`, `amount`, `status`, `transactionId`, and `paymentDate` for the caller’s payment when its status is `SUCCESSFUL`. An unavailable, unverified, or foreign receipt returns `404`. |

Event records contain `id`, `title`, `description`, `date`, `category`, `registrationCount`, `registered`, `registrationOpen`, `archived`, and nullable `imageData`. The lists omit image bytes. The source event model records a calendar date and has no venue, time of day, or capacity. A missing or invalid session returns `401`. The existing administrator view reads the shared aggregate count. Earlier anonymous web registrations have no student association to recover.

The app renders receipt details and generates the PDF locally for the share sheet. Demo exports are visibly marked as synthetic.

## Inherited endpoints and response shapes

| Area | Method and path | JSON request body | Response |
| --- | --- | --- | --- |
| Registration | `POST /api/auth/signup` | `User`. The web student form sends `registrationNumber`, `identificationNumber: null`, `username`, `email`, `password`, `role: "STUDENT"`. | Saved `User` with `id`, registration/identification numbers, username, email, password and role. Duplicate username gives `400`. |
| Legacy login | `POST /api/auth/login` | `username` holds the registration or identification number. Also send `password`. | Full `User`, including the stored password. Invalid credentials give `401`. |
| Legacy OTP | `POST /api/auth/send-otp`, `POST /api/auth/verify-otp` | Send takes `email`. Verify takes `email` and `code`. | Send returns text (`404` if unregistered or `500` for mail failure). Verify returns full `User` or `400`. |
| Legacy profile | `GET /api/students/{regNo}`, `POST /api/students/save` | GET has no body. Save accepts a `Student` with registration number, name, contact/family details, college, branch, city and address. Existing room/bed assignments survive an update. | Full `Student` entity, including private profile fields. GET returns `404` when the record is missing. |
| Room inventory | `GET /api/rooms/all` | — | `Room[]` with `id`, `roomNumber`, `floor`, `capacity`, `type`, `assignedStudents`. No student-scoped room inventory endpoint exists. The Day 2 app reads room and bed from mobile profile. |
| Room change | `POST /api/students/requestChange` | `RoomRequest` with `registrationNumber`, `fullName`, `branch`, `currentRoom`, `preference1`, `preference2`. | Saved request including `id` and `status`. Existing pending request gives `400`. |
| Mess menu | `GET /api/mess/all` | — | `MessMenu[]` with `id`, `day`, `mealType`, `itemName`. |
| Complaint submission | `POST /api/complaints/submit` | `registrationNumber`, `type`, `description`, optional `imageData` (data URL used by the web form). | Saved `Complaint` with student name, room, `id`, `PENDING` status and `resolutionTime`. Unknown student gives `400`. |
| Complaint history | `GET /api/complaints/student/{regNo}` | — | `Complaint[]` with the submission and server-populated fields above. |
| Leave application | `POST /api/leaves/apply` | `registrationNumber`, `reason`, `fromDate`, `toDate`, `departureTime`, `arrivalTime` as strings. Web dates use ISO dates. | Saved `LeaveApplication` with student name, room, parent details, `id`, `status`, and optional `rejectReason`. Unknown student, active approved leave, or a pending application gives `400`. |
| Leave history | `GET /api/leaves/student/{regNo}` | — | `LeaveApplication[]` with the request and server-populated fields above. |
| Fee details | `GET /api/fees/structure/{regNo}` | — | `FeeStructure` with `roomType`, `rent`, `mess`, `electricity`, `maintenance`, `adminUpiId`. Falls back to NON-AC for unassigned students. Unknown student gives `404`, missing fee structure gives `400`. |
| Payment submission | `POST /api/fees/submit-payment` | `registrationNumber`, `studentName`, `transactionId`, numeric `amount`, `paymentDate`, `roomType`. | Saved `PaymentRecord` with `id` and `PENDING` status. |
| Payment status | `GET /api/fees/student-status/{regNo}` | — | The last `PaymentRecord` returned by the repository, or `200` with no body. No student payment-history list or guaranteed ordering exists. |
| Events | `GET /api/events/active`, `GET /api/events/archived` | — | `Event[]` with `id`, `title`, `description`, ISO `eventDate`, `category`, `images`, `registrationCount`, `archived`. |
| Event registration | `PUT /api/events/register/{id}` | — | Empty success response. The controller increments a counter if the event exists. It has no student ownership or duplicate-registration tracking. |

The legacy website uses unprotected endpoints and compares stored passwords as plaintext. The mobile session protects the mobile profile and hostel services. Legacy profile, complaint, leave, fee and administrative routes still lack equivalent server-side safeguards. The web screens escape displayed complaint and leave records, and shared submissions create new rows even if a caller supplies an ID. Keep this build on a local network with synthetic data. Before handling real student data, migrate password storage and enforce authentication, role checks and record ownership across the legacy website and APIs.
