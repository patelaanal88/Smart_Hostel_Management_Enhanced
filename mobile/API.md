# Mobile API mapping

The route contracts come from the enhanced project's Spring MVC controllers, JPA entities, repositories and browser JavaScript. Calls send JSON where a body is listed. The legacy controllers often return plain-text errors.

## Day 2 mobile endpoints

| Method and path | Request | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/mobile/session` | `{"username":"ST1234","password":"<student-password>"}`. The inherited login field `username` carries the registration number. | `200` with `token`, `expiresAt` (ISO UTC timestamp), and `registrationNumber`. | `401` for bad credentials, `403` for a valid non-student login, `503` if session capacity is exhausted. |
| `GET /api/mobile/profile` | `Authorization: Bearer <token>`. Student identity comes from the server session. | `200` with `registrationNumber`, `name`, `email`, `collegeName`, `branch`, `assignedRoom`, and `assignedBed`. The last five fields may be null. When a profile record is absent, the name and email come from the account. | `401` for a missing, expired or revoked session, or an account that can no longer access the student profile. |
| `DELETE /api/mobile/session` | `Authorization: Bearer <token>`. | `204`. Revokes the presented session and is idempotent for a correctly formatted token. | `401` for a missing or malformed token. |

Bearer tokens live in memory for 30 minutes on the server and in the client. A new login replaces that student's previous mobile session. The server rechecks the student role on profile access. Logout clears client state immediately and attempts server revocation. Responses containing credentials for a mobile session or student profile use `Cache-Control: no-store`.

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

The legacy website uses unprotected endpoints and compares stored passwords as plaintext. The mobile session protects the new profile endpoint only. Keep this build on a local network with synthetic data. Before connecting Day 3 write and history routes, add server-side ownership checks and response projections, migrate password storage, and secure the legacy website and APIs before handling real student data.
