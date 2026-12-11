# Smart Hostel demonstration guide

Use the seeded backend for the main walkthrough so the website and mobile app share records. The standalone demo mode is a fallback for showing the mobile screens without a server.

## Start the live demonstration

Run from the enhanced repository root. On the development Mac, start the existing isolated MySQL instance in the first terminal.

```sh
mysqld --no-defaults --basedir=/opt/anaconda3 --lc-messages-dir=/opt/anaconda3/share/mysql \
  --datadir="$PWD/.local/mysql/data" --socket=/tmp/smart-hostel-day2-mysql.sock \
  --bind-address=127.0.0.1 --port=33316 --mysqlx=OFF \
  --pid-file="$PWD/.local/mysql/mysql.pid" --log-error="$PWD/.local/mysql/server.log"
```

In a second terminal, start Spring Boot. Use loopback for a local-only test. For a physical phone, set its API URL to the computer’s private LAN address in the mobile configuration below. SMTP is directed to a local catcher.

```sh
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
mvn clean verify
SMTP_HOST=127.0.0.1 SMTP_PORT=1025 SMTP_AUTH=false SMTP_STARTTLS=false \
  java -jar target/smart-hostel-0.0.1-SNAPSHOT.jar --server.address=0.0.0.0
```

Bind the application to the trusted development LAN only, and keep MySQL on loopback. The binding above also keeps localhost available for the legacy website and seed. Start a local SMTP catcher on port 1025 if you want to show notifications.

Seed the dedicated synthetic database. On the verified development Mac, a generated demo passphrase is stored in the ignored, owner-readable `.local/day4-demo-passphrase`. Read it privately, then enter it at the seed prompt and at mobile sign-in. For a fresh dev database, choose a new passphrase when prompted. Use registration number `ST8404`.

```sh
python3 scripts/seed_day4_demo.py
```

For the student app, create `mobile/.env` from the example if needed. Put the URL for your phone or emulator in that file. The example below is for a physical phone on the same network.

```dotenv
EXPO_PUBLIC_API_MODE=backend
EXPO_PUBLIC_API_URL=http://192.168.1.50:8080
```

```sh
cd mobile
npm ci
npm start
```

Scan the QR code with Expo Go. For Android Studio use `http://10.0.2.2:8080`, and for the iOS simulator use `http://127.0.0.1:8080`. Press `a` or `i` from the Expo terminal with the respective emulator or simulator running. Open the website in the computer’s browser and use a synthetic administrator account. [Local website](http://localhost:8080/landing.html) · [Mobile setup](../mobile/README.md)

For standalone demo mode, set `EXPO_PUBLIC_API_MODE=demo`, restart Expo, and use the synthetic sign-in shown on the login screen. The demo app shows a **Demo mode** label and keeps changes in memory. Use backend mode for website-to-mobile updates.

## Suggested recording sequence

| Time | Show |
| --- | --- |
| 0:00–0:40 | Explain the original website, the mobile enhancement, and how both use Spring Boot and MySQL. Open student Home, Services, and Profile. |
| 0:40–1:20 | Show the allocation, daily and weekly mess menu, and the activity feed. |
| 1:20–2:25 | Submit a synthetic complaint on the phone. Open the administrator complaint page, resolve that record, then refresh the phone to show the updated status. |
| 2:25–3:25 | Submit a new leave request for future dates and approve it from the administrator leave page. Refresh the phone’s leave history. |
| 3:25–4:35 | Show pending and verified payments. Open the receipt for the verified payment and show the PDF share action. Show an upcoming hostel event, register, and open My registrations. |
| 4:35–5:30 | Show the architecture diagram, research reports, and Git history. Summarize the verified checks and sign out. |

For Git history, use `git log --oneline -12` from the enhanced repository or the GitHub commit list once published. [Architecture and research links](../README.md#current-architecture)

## Recording checklist

- Check phone and computer connectivity, Expo Go compatibility, and the correct backend URL.
- Preview login, photo selection, leave pickers, event registration, and PDF sharing on the device before recording.
- Use synthetic accounts, fixtures, and photos. Keep passphrases, terminals containing configuration, and notifications off-screen.
- Capture genuine login, Home, Services, mess, complaint form and history, leave form and history, fees, receipt, activity, events, and profile screens. Save selected images under `docs/screenshots/`.
