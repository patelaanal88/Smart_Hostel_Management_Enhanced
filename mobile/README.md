# Smart Hostel mobile

Smart Hostel is a native Android and iOS student app built with Expo SDK 58, React Native 0.88, Expo Router, and TypeScript. It shares the Spring Boot and MySQL backend with the student and administrator website. [Project overview and architecture](../README.md#current-architecture)

## Completed student features

- Student sign-in and sign-out, protected navigation, and a dashboard with meal, request, and payment summaries.
- Student profile, allocated room and bed details, and the weekly mess menu.
- Complaint submission with an optional photo, complaint history, and administrator responses.
- Leave applications with date and time pickers, history, and administrator decisions.
- Read-only fees and payment records, verified receipt viewing and PDF sharing, and activity linked to dated records.
- Upcoming events, event details, registration, and My registrations.

## Run with Expo Go

Use Node 22.13 or newer on the Node 22 release line and npm. Install Expo Go supporting SDK 58, and run these commands from the enhanced project root.

```sh
cd mobile
npm ci
test -f .env || cp .env.example .env
npm start
```

Keep `EXPO_PUBLIC_API_MODE=demo` to use the synthetic data shown on the sign-in screen. Scan the QR code from Expo Go on Android or with the iPhone camera. On a running Android emulator or iOS simulator, press `a` or `i` in the Expo terminal. Use a development build if your installed Expo Go release cannot load SDK 58. [Expo Go](https://expo.dev/go) · [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)

Demo mode provides synthetic sign-in, profile, room, menu, fee and event data. It keeps complaint and leave submissions and event registrations in memory for the current app process. Activity uses dated records in either mode.

## Connect to Spring Boot

From the repository root, use a dedicated running local MySQL schema and fill a private `.env` with fresh local credentials. See the [backend README](../README.md#project-local-mysql-on-the-development-mac) if the project-local database is already provisioned.

```sh
test -f .env || cp .env.example .env
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"  # macOS
mvn clean verify
mvn spring-boot:run -Dspring-boot.run.arguments=--server.address=127.0.0.1
```

Create a synthetic student account in the existing site at `http://localhost:8080/landing.html`. The student ID format is `ST` followed by four digits. Complete the student profile in the site before submitting a complaint or leave request. Review room and fee configuration in the website to populate the mobile fee screen. On a physical phone or when the Android emulator needs host LAN access, restart the backend with `--server.address=<computer-private-LAN-IP>` (or bind to `0.0.0.0` only on a trusted development network). MySQL should stay on loopback. Use synthetic credentials when testing over local HTTP.

In `mobile/.env`, set `EXPO_PUBLIC_API_MODE=backend` and choose `EXPO_PUBLIC_API_URL` from the table. Restart Expo after changing these values. Expo public variables are embedded in the bundle and should contain only public configuration.

| Device | Example API URL |
| --- | --- |
| Physical Android phone | `http://192.168.1.50:8080`, using the computer's real private LAN IP |
| Physical iPhone | Same private LAN URL. Allow local network access for Expo Go if prompted. |
| Android Studio emulator | `http://10.0.2.2:8080`, the emulator alias for the computer's loopback |
| iOS simulator | `http://127.0.0.1:8080` |

Put physical devices on the same trusted network as the computer. `localhost` on a physical phone refers to the phone. Pass only the server origin to the Expo client, without a trailing `/api`. A failed backend request stays in backend mode and shows an error. The detailed contracts are in [API.md](API.md).

## Source layout

- `src/app` contains the public routes, protected tabs and service routes.
- `src/components` contains the shared native UI.
- `src/context` manages the session, sign-out and student profile.
- `src/services` contains the API contracts, HTTP client, backend adapter and service catalogue.
- `src/features` and `src/hooks` contain service screens and their shared loading and submission behavior.
- `src/mocks` contains the synthetic demo and its separate adapter.
- `src/theme`, `src/utils` and `assets` contain design tokens, validation and app branding.

## Checks and limitations

```sh
npm test
npm run typecheck
npm run lint
npx expo install --check
```

TypeScript, lint, ten Node tests, the Expo dependency check, and Android and iOS bundling passed. The live API regression covers ownership, event registration, and verified receipt access. Physical-device interaction and PDF sharing remain pending. [Day 4 verification report](../research/day-4-final-testing-and-delivery.md#verification)

The backend integration test starts a loopback-only application instance and mail sink. It uses the running project-local MySQL development schema and adds synthetic fixtures. Run it from the repository root after `mvn clean verify` with `JAVA_HOME` set to JDK 17 and Node.js 22.13 or later on PATH.

```sh
python3 tests/day3_mobile_integration.py
```

On a phone, check sign-in, meal selection, complaint photos and history, leave pickers, fees, event registration, PDF sharing, refresh, and sign-out. Use backend mode to check that administrator updates appear after refreshing the corresponding mobile screen. Use HTTPS for deployed API traffic and real credentials.

Mobile sessions are in memory and expire after 30 minutes by default. App relaunch requires sign-in again. Legacy website endpoints remain outside the mobile authorization boundary. Use local synthetic data until the legacy endpoints, administrator role enrollment, and password storage are hardened. Student registration remains a website workflow. Payment records without dates remain in Fees and are omitted from Activity. Event images are available on the detail screen when supported. The Android preview profile uses synthetic demo mode. [APK build instructions](#android-preview-apk)

## Android preview APK

From the mobile directory, use an authorized Expo account and configure the EAS project when prompted.

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure --platform android
npx eas-cli@latest build --platform android --profile preview
```

The preview profile builds an installable APK in demo mode. Expo Go supports both demo and local backend demonstrations. See the final report for build and device verification status. [Day 4 report](../research/day-4-final-testing-and-delivery.md) · [Video demonstration guide](../docs/demo-guide.md)
