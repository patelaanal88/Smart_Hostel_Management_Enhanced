# Smart Hostel mobile

Smart Hostel is a native student app for Android and iOS built with Expo SDK 58, React Native 0.88, TypeScript and Expo Router. Day 2 covers the welcome screen, student sign-in, protected Home, Services, Activity and Profile tabs, room assignment, sign-out and navigation to upcoming services. The existing browser app continues to serve student and administrator workflows.

## Run with Expo Go

Use Node 22.13 or newer on the Node 22 release line and npm. Install Expo Go supporting SDK 58, and run these commands from the enhanced project root.

```sh
cd mobile
npm ci
test -f .env || cp .env.example .env
npm start
```

Keep `EXPO_PUBLIC_API_MODE=demo` to use the synthetic data shown on the sign-in screen. Scan the QR code from Expo Go on Android or with the iPhone camera. On a running Android emulator or iOS simulator, press `a` or `i` in the Expo terminal. Use a development build if your installed Expo Go release cannot load SDK 58. [Expo Go](https://expo.dev/go) · [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)

The demo supports student sign-in, room assignment, profile and sign-out. Mess, complaints, leave, fees, events and activity are labelled Day 3 screens.

## Connect to Spring Boot

From the repository root, use a dedicated running local MySQL schema and fill a private `.env` with fresh local credentials. See the [backend README](../README.md#project-local-mysql-on-the-development-mac) if the project-local database is already provisioned.

```sh
test -f .env || cp .env.example .env
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"  # macOS
mvn clean verify
mvn spring-boot:run -Dspring-boot.run.arguments=--server.address=127.0.0.1
```

Create a synthetic student account in the existing site at `http://localhost:8080/landing.html`. The student ID format is `ST` followed by four digits. Complete the student profile in the site if you want to see course and room fields in the app. On a physical phone or when the Android emulator needs host LAN access, restart the backend with `--server.address=<computer-private-LAN-IP>` (or bind to `0.0.0.0` only on a trusted development network). MySQL should stay on loopback. Use synthetic credentials when testing over local HTTP.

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
- `src/mocks` contains the synthetic demo and its separate adapter.
- `src/theme`, `src/utils` and `assets` contain design tokens, validation and app branding.

## Checks and limitations

```sh
npm test
npm run typecheck
npm run lint
npx expo install --check
```

Mobile sessions are in-memory and expire after 30 minutes. App relaunch requires sign-in again. Legacy endpoints are outside the mobile authorization boundary, and the backend is for local synthetic data until those endpoints and password storage are hardened. Student registration remains a website workflow. Full mobile service workflows are pending Day 3.
