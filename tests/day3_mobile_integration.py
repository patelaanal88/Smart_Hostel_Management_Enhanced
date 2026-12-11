"""Run from the enhanced root with Java 17 and the project-local synthetic MySQL database."""
from concurrent.futures import ThreadPoolExecutor
import base64
import json
import os
from pathlib import Path
import secrets
import socket
import socketserver
import struct
import subprocess
import tempfile
import threading
import time
import zlib
from datetime import date, datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class MailSink(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b"220 local test mail sink\r\n")
        for line in self.rfile:
            command = line.upper().split(maxsplit=1)[0] if line.strip() else b""
            if command == b"DATA":
                self.wfile.write(b"354 Enter message\r\n")
                for data in self.rfile:
                    if data == b".\r\n":
                        break
                self.server.messages += 1
            if command == b"RCPT" and b"@example.invalid>" not in line.lower():
                self.wfile.write(b"550 Synthetic recipients only\r\n")
            elif command == b"QUIT":
                self.wfile.write(b"221 Goodbye\r\n")
                return
            else:
                self.wfile.write(b"250 OK\r\n")


def png():
    def chunk(kind, value):
        return struct.pack(">I", len(value)) + kind + value + struct.pack(">I", zlib.crc32(kind + value))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)) + chunk(
        b"IDAT", zlib.compress(b"\0\x31\x45\x9f")) + chunk(b"IEND", b"")


def integration(origin, sink):
    def request(method, path, expected, data=None, token=None):
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        if data is not None:
            headers["Content-Type"] = "application/json"
        body = json.dumps(data).encode() if data is not None else None
        try:
            response = urlopen(Request(origin + path, data=body, headers=headers, method=method), timeout=5)
        except HTTPError as failure:
            response = failure
        with response:
            assert response.status == expected, (method, path.split("?")[0], expected, response.status)
            if path.startswith("/api/fees/admin/verify/"):
                assert response.read() == b"Verified"
                return None
            if response.headers.get("Content-Type", "").startswith("application/json") and expected < 300:
                assert not path.startswith("/api/mobile") or "no-store" in response.headers.get("Cache-Control", "")
                return json.load(response)
        return None

    suffix = secrets.token_hex(5)
    synthetic_password = secrets.token_urlsafe(18)

    def account(role):
        prefix = "ST" if role == "STUDENT" else "AD"
        # Unique database IDs can be retried without touching pre-existing records.
        for attempt in range(15):
            number = prefix + f"{secrets.randbelow(10000):04d}"
            identity_field = "registrationNumber" if role == "STUDENT" else "identificationNumber"
            data = {identity_field: number, "username": f"{role.lower()}-{suffix}-{attempt}-{number}",
                    "email": f"{role.lower()}-{suffix}-{number}@example.invalid",
                    "role": role, "password": synthetic_password}
            try:
                if role == "STUDENT":
                    try:
                        request("GET", f"/api/students/{number}", 404)
                    except AssertionError as failure:
                        if failure.args[0][-1] == 200:
                            continue
                        raise
                request("POST", "/api/auth/signup", 200, data)
                break
            except AssertionError as failure:
                if failure.args[0][-1] != 500:
                    raise
        else:
            raise AssertionError("Could not allocate an unused synthetic account")
        if role == "STUDENT":
            student = dict(registrationNumber=number, fullName="Synthetic Student", email=data["email"],
                           aadharNumber=f"{secrets.randbelow(10**12):012d}", studentPhone="0000000000",
                           fatherName="Synthetic Parent", motherName="Synthetic Parent", parentPhone="0000000000",
                           collegeName="Synthetic Institute", branch="Computer Science", city="Example City",
                           relativeContact="Synthetic Contact")
            request("POST", "/api/students/save", 200, student)
        return number

    def sign_in(number, status=200, secret=synthetic_password):
        return request("POST", "/api/mobile/session", status, {"username": number, "password": secret})

    owner, other, admin = account("STUDENT"), account("STUDENT"), account("ADMIN")
    request("POST", "/api/auth/login", 200, {"username": admin, "password": synthetic_password})
    sign_in(admin, 403)
    sign_in(owner, 401, "synthetic-incorrect")
    first, second = sign_in(owner)["token"], sign_in(other)["token"]
    for path in ("profile", "mess", "complaints", "leaves", "fees", "events", "events/1", "payments/1/receipt"):
        request("GET", "/api/mobile/" + path, 401)
        request("GET", "/api/mobile/" + path, 401, token="x" * 43)
    assert request("GET", f"/api/mobile/profile?registrationNumber={other}", 200, token=first)["registrationNumber"] == owner

    meal = request("POST", "/api/mess/add", 200, {"day": "Monday", "mealType": "Breakfast", "itemName": suffix})
    request("PUT", "/api/mess/update", 200, meal | {"itemName": "Synthetic meal " + suffix})
    assert any(item["id"] == meal["id"] and item["itemName"].endswith(suffix)
               for item in request("GET", "/api/mobile/mess", 200, token=first))

    complaint = {"type": "Food Related", "description": "Synthetic complaint", "registrationNumber": other}
    request("POST", "/api/mobile/complaints", 401, complaint)
    request("POST", "/api/mobile/complaints", 400, complaint | {"imageData": "data:image/png;base64,YQ=="}, first)
    request("POST", "/api/mobile/complaints", 413, complaint | {"imageData": "data:image/png;base64," + "A" * 2_800_000}, first)
    request("POST", "/api/mobile/complaints", 400, complaint | {"type": "Unknown"}, first)
    image = "data:image/png;base64," + base64.b64encode(png()).decode()
    c1 = request("POST", "/api/mobile/complaints", 201, complaint | {"imageData": image}, first)
    c2 = request("POST", "/api/mobile/complaints", 201, complaint | {"id": c1["id"]}, second)
    assert c1["id"] != c2["id"] and c1["hasImage"] and c1["submittedAt"]
    assert "imageData" not in c1 and "registrationNumber" not in c1
    assert datetime.fromisoformat(c1["submittedAt"]).tzinfo is not None
    assert [item["id"] for item in request("GET", f"/api/mobile/complaints?registrationNumber={other}", 200, token=first)] == [c1["id"]]
    assert [item["id"] for item in request("GET", "/api/mobile/complaints", 200, token=second)] == [c2["id"]]
    request("PUT", "/api/mobile/complaints/" + str(c2["id"]), 404, {"status": "RESOLVED"}, first)
    assert any(c["id"] == c1["id"] and c["registrationNumber"] == owner
               for c in request("GET", "/api/complaints/admin/all", 200))
    request("PUT", "/api/complaints/update-status", 200, {"id": c1["id"], "status": "RESOLVED", "resolutionTime": "Synthetic reply"})
    assert request("GET", "/api/mobile/complaints", 200, token=first)[0]["status"] == "RESOLVED"

    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    leave = {"reason": "Synthetic leave", "fromDate": tomorrow, "toDate": tomorrow, "departureTime": "09:00",
             "arrivalTime": "18:00", "registrationNumber": other}
    request("POST", "/api/mobile/leaves", 401, leave)
    request("POST", "/api/mobile/leaves", 400, leave | {"arrivalTime": "08:00"}, first)
    l1 = request("POST", "/api/mobile/leaves", 201, leave, first)
    l2 = request("POST", "/api/mobile/leaves", 201, leave | {"id": l1["id"]}, second)
    request("POST", "/api/mobile/leaves", 409, leave, first)
    assert l1["id"] != l2["id"] and l1["submittedAt"] and "parentNumber" not in l1 and "fatherName" not in l1
    assert datetime.fromisoformat(l1["submittedAt"]).tzinfo is not None
    assert [item["id"] for item in request("GET", f"/api/mobile/leaves?registrationNumber={other}", 200, token=first)] == [l1["id"]]
    assert [item["id"] for item in request("GET", "/api/mobile/leaves", 200, token=second)] == [l2["id"]]
    request("PUT", "/api/mobile/leaves/" + str(l2["id"]), 404, {"status": "APPROVED"}, first)
    assert any(l["id"] == l1["id"] and l["registrationNumber"] == owner
               for l in request("GET", "/api/leaves/admin/all", 200))
    request("PUT", "/api/leaves/process", 200, {"id": l1["id"], "status": "REJECTED", "rejectReason": "Synthetic note"})
    assert request("GET", "/api/mobile/leaves", 200, token=first)[0]["rejectReason"] == "Synthetic note"
    assert sink.messages == 2

    category = "SYNTH-" + suffix.upper()
    request("POST", "/api/rooms/add", 200, {"roomNumber": category, "floor": 1, "capacity": 1, "type": category})
    request("PUT", "/api/students/assignRoom", 200, {"registrationNumber": owner, "assignedRoom": category, "assignedBed": "A"})
    assert request("GET", "/api/mobile/profile", 200, token=first)["assignedRoom"] == category
    request("POST", "/api/fees/admin/update", 200, {"roomType": category, "rent": 100, "mess": 20})
    payment_ids = {}
    for student in (owner, other):
        payment = request("POST", "/api/fees/submit-payment", 200, {"registrationNumber": student, "amount": 120,
                          "transactionId": "SYNTH-" + student, "paymentDate": tomorrow})
        payment_ids[student] = payment["id"]
        if student == owner:
            query = urlencode({"status": "SUCCESSFUL"})
            request("PUT", f"/api/fees/admin/verify/{payment['id']}?{query}", 200)
    fees = request("GET", f"/api/mobile/fees?registrationNumber={other}", 200, token=first)
    assert fees["breakdown"]["total"] == 120 and "adminUpiId" not in fees["breakdown"]
    assert [(p["transactionId"], p["status"]) for p in fees["payments"]] == [("SYNTH-" + owner, "SUCCESSFUL")]
    assert [p["transactionId"] for p in request("GET", "/api/mobile/fees", 200, token=second)["payments"]] == ["SYNTH-" + other]
    request("POST", "/api/mobile/fees", 405, {"registrationNumber": other}, first)

    own_receipt = f"/api/mobile/payments/{payment_ids[owner]}/receipt"
    pending_receipt = f"/api/mobile/payments/{payment_ids[other]}/receipt"
    receipt = request("GET", own_receipt, 200, token=first)
    assert set(receipt) == {"id", "amount", "status", "transactionId", "paymentDate"}
    assert receipt["amount"] == 120 and receipt["status"] == "SUCCESSFUL"
    request("GET", own_receipt + f"?registrationNumber={owner}", 404, token=second)
    request("GET", pending_receipt, 404, token=second)
    request("PUT", f"/api/fees/admin/verify/{payment_ids[other]}?status=FAILED", 200)
    request("GET", pending_receipt, 404, token=second)
    request("GET", own_receipt, 401)

    event = request("POST", "/api/events/admin/add", 200, {
        "title": "Synthetic event " + suffix, "description": "Test registration",
        "eventDate": tomorrow, "category": "Workshop", "images": [image],
    })
    event_id = event["id"]
    event_path = f"/api/mobile/events/{event_id}"
    registration_path = event_path + "/registration"
    upcoming = request("GET", "/api/mobile/events", 200, token=first)["upcoming"]
    assert any(item["id"] == event_id and item["imageData"] is None for item in upcoming)
    assert request("GET", event_path, 200, token=first)["imageData"] == image
    request("PUT", registration_path, 401, {})
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: request("PUT", registration_path, 200,
                                                 {"registrationNumber": other}, first), range(2)))
    assert all(result["registrationCount"] == 1 and result["registered"] for result in results)
    assert request("GET", "/api/mobile/events", 200, token=first)["registered"][0]["id"] == event_id
    assert not request("GET", f"/api/mobile/events?registrationNumber={owner}", 200, token=second)["registered"]
    assert not request("GET", event_path, 200, token=second)["registered"]
    assert any(event["id"] == event_id and event["registrationCount"] == 1
               for event in request("GET", "/api/events/active", 200))
    request("PUT", f"/api/events/admin/archive/{event_id}", 200)
    request("PUT", registration_path, 409, {}, second)
    request("GET", event_path, 404, token=second)
    assert request("GET", event_path, 200, token=first)["archived"]
    request("GET", "/api/mobile/events/-1", 404, token=first)
    request("PUT", "/api/mobile/events/-1/registration", 404, {}, first)

    request("DELETE", "/api/mobile/session", 204, token=first)
    request("GET", "/api/mobile/fees", 401, token=first)
    request("GET", own_receipt, 401, token=first)
    adapter = """
import assert from 'node:assert/strict';
import { createBackendApi } from './mobile/src/services/backend.ts';
const api = createBackendApi(process.env.SMOKE_ORIGIN);
const { token } = await api.signIn({ username: process.env.SMOKE_STUDENT, password: process.env.SMOKE_SECRET });
const [profile, menu, complaints, leaves, fees] = await Promise.all([
  api.profile(token), api.mess(token), api.complaints(token), api.leaves(token), api.fees(token),
]);
assert.equal(profile.registrationNumber, process.env.SMOKE_STUDENT);
assert.ok(menu.length > 0);
assert.equal(complaints.length, 1);
assert.equal(leaves.length, 1);
assert.equal(fees.payments.length, 1);
await api.signOut(token);
await assert.rejects(api.fees(token), { status: 401 });
console.log('Expo API adapter passed live service reads and logout.');
"""
    subprocess.run(["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--input-type=module", "-e", adapter],
                   env=os.environ | {"SMOKE_ORIGIN": origin, "SMOKE_STUDENT": other, "SMOKE_SECRET": synthetic_password},
                   check=True)
    expired = sign_in(owner)
    deadline = datetime.fromisoformat(expired["expiresAt"])
    time.sleep(max(0, (deadline - datetime.now(timezone.utc)).total_seconds()) + .15)
    request("GET", "/api/mobile/complaints", 401, token=expired["token"])
    request("GET", "/api/mobile/events", 401, token=expired["token"])
    print("Passed live MySQL integration, cross-student isolation, validation, expiry, revocation and website workflow checks.")


def main():
    java_home = Path(os.environ["JAVA_HOME"])
    jar = Path("target/smart-hostel-0.0.1-SNAPSHOT.jar")
    assert jar.is_file() and Path(".env").is_file()
    with socketserver.TCPServer(("127.0.0.1", 0), MailSink) as sink, tempfile.TemporaryFile() as log:
        sink.messages = 0
        threading.Thread(target=sink.serve_forever, daemon=True).start()
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        origin = f"http://127.0.0.1:{port}"
        proc = subprocess.Popen([str(java_home / "bin/java"), "-jar", str(jar),
                                 f"--server.port={port}", "--server.address=127.0.0.1",
                                 "--hostel.mobile.session-seconds=15", "--spring.mail.host=127.0.0.1",
                                 f"--spring.mail.port={sink.server_address[1]}", "--spring.mail.username=",
                                 "--spring.mail.password=", "--spring.mail.properties.mail.smtp.auth=false",
                                 "--spring.mail.properties.mail.smtp.starttls.enable=false"],
                                stdout=log, stderr=subprocess.STDOUT)
        try:
            for _ in range(100):
                assert proc.poll() is None, "Spring Boot exited during startup"
                try:
                    with urlopen(origin + "/api/mess/all", timeout=1):
                        break
                except URLError:
                    time.sleep(.2)
            else:
                raise AssertionError("Spring Boot readiness timed out")
            integration(origin, sink)
        finally:
            proc.terminate()
            proc.wait(timeout=15)
            sink.shutdown()


if __name__ == "__main__":
    main()
