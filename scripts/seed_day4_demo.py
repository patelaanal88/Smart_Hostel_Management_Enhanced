"""Seed a dedicated local synthetic database through the hostel APIs."""
from datetime import date, timedelta
from getpass import getpass
import json
import os
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ORIGIN = "http://127.0.0.1:8080"
STUDENT = "ST8404"
EMAIL = "day4.student@example.invalid"
ROOM = "DEMO-D4"
MARKER = "[Day 4 demo]"


def call(method, path, body=None, token=None, accepted=(200, 201, 204)):
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None if body is None else json.dumps(body).encode()
    try:
        response = urlopen(Request(ORIGIN + path, data=data, headers=headers, method=method), timeout=8)
    except HTTPError as error:
        response = error
    with response:
        if response.status not in accepted:
            raise RuntimeError(f"{method} {path.split('?')[0]} returned HTTP {response.status}")
        raw = response.read()
        if not raw or response.status >= 400:
            return None
        try:
            return json.loads(raw)
        except ValueError:
            return None


def main():
    password = os.environ.get("HOSTEL_DEMO_PASSWORD") or getpass("Choose or enter the local synthetic student's passphrase: ")
    if not password.strip():
        raise SystemExit("A passphrase is required.")
    login = {"username": STUDENT, "password": password}
    profile = call("GET", f"/api/students/{STUDENT}", accepted=(200, 404))
    if profile and profile.get("email") != EMAIL:
        raise SystemExit("The demo ID belongs to an existing non-demo profile.")
    session = call("POST", "/api/mobile/session", login, accepted=(200, 401))
    if not session:
        if profile:
            raise SystemExit("The demo profile already exists. Use its original passphrase.")
        call("POST", "/api/auth/signup", {"username": "day4-demo-student", "email": EMAIL,
             "password": password, "role": "STUDENT", "registrationNumber": STUDENT})
        session = call("POST", "/api/mobile/session", login)
    token = session["token"]
    try:
        if call("GET", "/api/mobile/profile", token=token)["email"] != EMAIL:
            raise SystemExit("The demo ID belongs to another account.")
        if not profile:
            call("POST", "/api/students/save", {
                "registrationNumber": STUDENT, "fullName": "Avery Morgan", "email": EMAIL,
                "aadharNumber": str(8404).zfill(12), "studentPhone": "0000000000", "fatherName": "Demo Parent",
                "motherName": "Demo Parent", "parentPhone": "0000000000", "collegeName": "Example Institute",
                "branch": "Computer Science", "city": "Example City", "relativeContact": "Synthetic contact",
            })
        rooms = call("GET", "/api/rooms/all")
        existing_room = next((item for item in rooms if item["roomNumber"] == ROOM), None)
        if existing_room and existing_room["type"] != ROOM:
            raise SystemExit("The demo room identifier is already in use.")
        if not existing_room:
            call("POST", "/api/rooms/add", {"roomNumber": ROOM, "floor": 2, "capacity": 2, "type": ROOM})
        call("PUT", "/api/students/assignRoom", {"registrationNumber": STUDENT, "assignedRoom": ROOM, "assignedBed": "A"})
        fees = call("GET", "/api/mobile/fees", token=token)
        if fees["breakdown"] is None:
            call("POST", "/api/fees/admin/update", {"roomType": ROOM, "rent": 8000, "mess": 3500,
                 "electricity": 500, "maintenance": 500})
        records = {item["transactionId"]: item for item in fees["payments"]}
        for label, amount in (("VERIFIED", 12500), ("PENDING", 500)):
            reference = "D4-DEMO-" + label
            payment = records.get(reference)
            if payment is None:
                payment = call("POST", "/api/fees/submit-payment", {"registrationNumber": STUDENT,
                               "amount": amount, "transactionId": reference, "paymentDate": date.today().isoformat()})
            if label == "VERIFIED" and payment["status"] == "PENDING":
                call("PUT", f"/api/fees/admin/verify/{payment['id']}?status=SUCCESSFUL")
        meals = call("GET", "/api/mobile/mess", token=token)
        for day in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"):
            for meal, item in (("Breakfast", "Poha and fruit"), ("Dinner", "Dal, vegetables and chapati")):
                name = MARKER + " " + item
                if not any((row["day"], row["mealType"], row["itemName"]) == (day, meal, name) for row in meals):
                    call("POST", "/api/mess/add", {"day": day, "mealType": meal, "itemName": name})
        complaints = call("GET", "/api/mobile/complaints", token=token)
        for label, resolved in (("Desk lamp repair", True), ("Study room Wi-Fi", False)):
            description = MARKER + " " + label
            record = next((item for item in complaints if item["description"] == description), None)
            if record is None:
                record = call("POST", "/api/mobile/complaints",
                              {"type": "Room Appliances" if resolved else "Internet/WiFi",
                               "description": description}, token)
            if resolved and record["status"] == "PENDING":
                call("PUT", "/api/complaints/update-status",
                     {"id": record["id"], "status": "RESOLVED", "resolutionTime": "Replaced by maintenance."})
        leaves = call("GET", "/api/mobile/leaves", token=token)
        reason = MARKER + " Family visit"
        record = next((item for item in leaves if item["reason"] == reason), None)
        if record is None and not any(
                item["status"] == "PENDING" or (item["status"] == "APPROVED" and item["toDate"] >= date.today().isoformat())
                for item in leaves):
            past = (date.today() - timedelta(days=3)).isoformat()
            record = call("POST", "/api/leaves/apply", {"registrationNumber": STUDENT, "reason": reason,
                          "fromDate": past, "toDate": past, "departureTime": "09:00", "arrivalTime": "18:00"})
        if record and record["status"] == "PENDING":
            call("PUT", "/api/leaves/process", {"id": record["id"], "status": "APPROVED"})
        events = call("GET", "/api/mobile/events", token=token)["upcoming"]
        title = MARKER + " Board game evening"
        if not any(event["title"] == title for event in events):
            call("POST", "/api/events/admin/add", {"title": title, "description": "Open to synthetic hostel residents.",
                 "eventDate": (date.today() + timedelta(days=5)).isoformat(), "category": "Recreation"})
    finally:
        call("DELETE", "/api/mobile/session", token=token)
    print("Local synthetic fixtures are ready. Student registration number: " + STUDENT)


if __name__ == "__main__":
    main()
