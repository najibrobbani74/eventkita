"""EventKita — front-end statis + REST API Flask (Tugas 13, prinsip SaaS).

Tiga prinsip Twelve-Factor yang diterapkan:
  * Codebase   : satu repositori, satu artefak yang sama untuk semua environment.
  * Dependencies: dependensi Python dan Node dideklarasikan serta dikunci.
  * Config     : seluruh nilai per-environment dibaca dari environment variable.

Jalankan lokal:
    python app.py

Production:
    gunicorn --bind 0.0.0.0:$PORT app:app
"""
from __future__ import annotations

import io
import json
import logging
import os
import secrets
import shutil
import time
from datetime import datetime

import qrcode
from flask import Flask, Response, abort, jsonify, request, send_file, send_from_directory

from config import Config, load_config

CFG: Config = load_config()
logging.basicConfig(
    level=getattr(logging, CFG.log_level),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
log = logging.getLogger("eventkita")

os.makedirs(os.path.dirname(os.path.abspath(CFG.data_file)) or ".", exist_ok=True)
if not os.path.exists(CFG.data_file):
    shutil.copyfile(CFG.seed_file, CFG.data_file)

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = CFG.max_content_length

# Token sesi disimpan di memori dan kedaluwarsa sesuai konfigurasi.
TOKENS: dict[str, dict] = {}


# --------------------------------------------------------------------------
# Helper
# --------------------------------------------------------------------------
def prune_tokens() -> None:
    now = time.time()
    expired = [token for token, data in TOKENS.items() if data["expires_at"] <= now]
    for token in expired:
        TOKENS.pop(token, None)


def load_data():
    with open(CFG.data_file, "r", encoding="utf-8") as f:
        return json.load(f)


def save_data(data):
    with open(CFG.data_file, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def now_iso():
    return datetime.now().isoformat(timespec="seconds")


def next_id(items, prefix):
    number = 1
    for item in items:
        try:
            number = max(number, int(item["id"].split("-")[-1]) + 1)
        except ValueError:
            continue
    return f"{prefix}-{number:03d}"


def new_ticket_code(data):
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    existing = {r["ticket_code"] for r in data["registrations"]}
    while True:
        code = "TIX-" + "".join(secrets.choice(chars) for _ in range(6))
        if code not in existing:
            return code


def find_event(data, event_id):
    return next((e for e in data["events"] if e["id"] == event_id), None)


def find_attendee(data, attendee_id):
    return next((a for a in data["attendees"] if a["id"] == attendee_id), None)


def seats_taken(data, event_id):
    return sum(
        1 for r in data["registrations"]
        if r["event_id"] == event_id and r["status"] in ("active", "checked_in")
    )


def event_public(data, event):
    taken = seats_taken(data, event["id"])
    organizer = next(
        (o for o in data["organizers"] if o["id"] == event["organizer_id"]), None
    )
    result = dict(event)
    result["seats_taken"] = taken
    result["remaining"] = max(event["quota"] - taken, 0)
    result["organizer_name"] = organizer["name"] if organizer else "-"
    return result


def safe_user(user):
    result = {k: v for k, v in user.items() if k != "password"}
    return result


def error(message, status=400):
    return jsonify({"error": message}), status


# --------------------------------------------------------------------------
# Auth
# --------------------------------------------------------------------------
@app.post("/api/login")
def login():
    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""
    role = body.get("role") or "mahasiswa"

    data = load_data()
    if role == "mahasiswa":
        user = next((a for a in data["attendees"] if a["email"].lower() == email), None)
    else:
        user = next((o for o in data["organizers"] if o["email"].lower() == email), None)

    if not user or user["password"] != password:
        return error("Email atau password salah", 401)

    if role == "panitia":
        role_name = "admin" if user.get("unit") == "Administrator" else "panitia"
    else:
        role_name = "mahasiswa"

    prune_tokens()
    token = secrets.token_urlsafe(24)
    TOKENS[token] = {
        "id": user["id"],
        "role": role_name,
        "expires_at": time.time() + CFG.token_ttl_seconds,
    }
    return jsonify({
        "message": "Login berhasil",
        "data": {"user": safe_user(user), "role": role_name, "token": token},
    })


# --------------------------------------------------------------------------
# Event
# --------------------------------------------------------------------------
@app.get("/api/events")
def list_events():
    data = load_data()
    keyword = (request.args.get("q") or "").strip().lower()
    category = (request.args.get("category") or "").strip()
    status = (request.args.get("status") or "").strip()

    items = [event_public(data, e) for e in data["events"]]
    if keyword:
        items = [
            e for e in items
            if keyword in e["title"].lower() or keyword in e["venue"].lower()
        ]
    if category and category != "Semua":
        items = [e for e in items if e["category"] == category]
    if status:
        items = [e for e in items if e["status"] == status]

    items.sort(key=lambda e: e["date"])
    return jsonify({"data": items, "total": len(items)})


@app.get("/api/events/<event_id>")
def get_event(event_id):
    data = load_data()
    event = find_event(data, event_id)
    if not event:
        return error("Event tidak ditemukan", 404)
    return jsonify({"data": event_public(data, event)})


@app.post("/api/events")
def create_event():
    body = request.get_json(silent=True) or {}
    required = ["title", "category", "venue", "date", "quota", "organizer_id"]
    if any(not body.get(field) for field in required):
        return error("Judul, kategori, lokasi, tanggal, kuota, dan panitia wajib diisi")

    data = load_data()
    event = {
        "id": next_id(data["events"], "evt"),
        "title": body["title"].strip(),
        "category": body["category"],
        "venue": body["venue"].strip(),
        "date": body["date"],
        "quota": int(body["quota"]),
        "price": int(body.get("price") or 0),
        "organizer_id": body["organizer_id"],
        "status": body.get("status") or "open",
        "description": (body.get("description") or "").strip(),
    }
    if event["quota"] <= 0:
        return error("Kuota harus lebih dari 0")

    data["events"].append(event)
    save_data(data)
    return jsonify({"message": "Event berhasil dibuat", "data": event_public(data, event)}), 201


@app.put("/api/events/<event_id>")
def update_event(event_id):
    body = request.get_json(silent=True) or {}
    data = load_data()
    event = find_event(data, event_id)
    if not event:
        return error("Event tidak ditemukan", 404)

    for field in ("title", "category", "venue", "date", "status", "description"):
        if field in body:
            event[field] = body[field]
    if "price" in body:
        event["price"] = int(body["price"])
    if "quota" in body:
        quota = int(body["quota"])
        if quota < seats_taken(data, event_id):
            return error("Kuota tidak boleh lebih kecil dari jumlah pendaftar")
        event["quota"] = quota

    save_data(data)
    return jsonify({"message": "Event berhasil diperbarui", "data": event_public(data, event)})


@app.delete("/api/events/<event_id>")
def delete_event(event_id):
    data = load_data()
    if not find_event(data, event_id):
        return error("Event tidak ditemukan", 404)
    data["events"] = [e for e in data["events"] if e["id"] != event_id]
    data["registrations"] = [
        r for r in data["registrations"] if r["event_id"] != event_id
    ]
    save_data(data)
    return jsonify({"message": "Event dan pendaftarannya berhasil dihapus"})


@app.get("/api/events/<event_id>/report")
def event_report(event_id):
    data = load_data()
    event = find_event(data, event_id)
    if not event:
        return error("Event tidak ditemukan", 404)

    regs = [r for r in data["registrations"] if r["event_id"] == event_id]
    checked_in = sum(1 for r in regs if r["status"] == "checked_in")
    cancelled = sum(1 for r in regs if r["status"] == "cancelled")
    active = sum(1 for r in regs if r["status"] == "active")
    paid = checked_in + active
    return jsonify({"data": {
        "event_id": event_id,
        "event_title": event["title"],
        "total_registered": paid + cancelled,
        "active": active,
        "checked_in": checked_in,
        "cancelled": cancelled,
        "remaining": max(event["quota"] - paid, 0),
        "revenue": paid * event["price"],
    }})


# --------------------------------------------------------------------------
# Pendaftaran (registrations)
# --------------------------------------------------------------------------
@app.get("/api/registrations")
def list_registrations():
    data = load_data()
    attendee_id = request.args.get("attendee_id")
    event_id = request.args.get("event_id")
    status = request.args.get("status")

    items = data["registrations"]
    if attendee_id:
        items = [r for r in items if r["attendee_id"] == attendee_id]
    if event_id:
        items = [r for r in items if r["event_id"] == event_id]
    if status:
        items = [r for r in items if r["status"] == status]

    result = []
    for reg in items:
        item = dict(reg)
        event = find_event(data, reg["event_id"])
        attendee = find_attendee(data, reg["attendee_id"])
        item["event"] = event_public(data, event) if event else None
        item["attendee"] = safe_user(attendee) if attendee else None
        result.append(item)

    result.sort(key=lambda r: r["registered_at"], reverse=True)
    return jsonify({"data": result, "total": len(result)})


@app.post("/api/registrations")
def create_registration():
    body = request.get_json(silent=True) or {}
    attendee_id = body.get("attendee_id")
    event_id = body.get("event_id")

    data = load_data()
    event = find_event(data, event_id)
    attendee = find_attendee(data, attendee_id)
    if not event:
        return error("Event tidak ditemukan", 404)
    if not attendee:
        return error("Mahasiswa tidak ditemukan", 404)
    if event["status"] != "open":
        return error("Pendaftaran event ini sudah ditutup", 409)

    duplicate = next(
        (r for r in data["registrations"]
         if r["event_id"] == event_id and r["attendee_id"] == attendee_id
         and r["status"] in ("active", "checked_in")),
        None,
    )
    if duplicate:
        return error("Kamu sudah terdaftar pada event ini", 409)

    taken = seats_taken(data, event_id)
    if taken >= event["quota"]:
        return error("Kuota event sudah penuh", 409)

    registration = {
        "id": next_id(data["registrations"], "reg"),
        "event_id": event_id,
        "attendee_id": attendee_id,
        "ticket_code": new_ticket_code(data),
        "status": "active",
        "registered_at": now_iso(),
        "checked_in_at": None,
    }
    data["registrations"].append(registration)
    save_data(data)
    return jsonify({
        "message": "Pendaftaran berhasil. Tiket kamu sudah dibuat.",
        "data": registration,
    }), 201


@app.patch("/api/registrations/<reg_id>/cancel")
def cancel_registration(reg_id):
    data = load_data()
    reg = next((r for r in data["registrations"] if r["id"] == reg_id), None)
    if not reg:
        return error("Pendaftaran tidak ditemukan", 404)
    if reg["status"] == "checked_in":
        return error("Tiket yang sudah check-in tidak dapat dibatalkan", 409)
    if reg["status"] == "cancelled":
        return error("Pendaftaran sudah dibatalkan", 409)

    reg["status"] = "cancelled"
    save_data(data)
    return jsonify({"message": "Pendaftaran dibatalkan", "data": reg})


@app.patch("/api/registrations/<reg_id>/checkin")
def checkin_registration(reg_id):
    data = load_data()
    reg = next((r for r in data["registrations"] if r["id"] == reg_id), None)
    if not reg:
        return error("Pendaftaran tidak ditemukan", 404)
    if reg["status"] == "cancelled":
        return error("Tiket sudah dibatalkan", 409)
    if reg["status"] == "checked_in":
        return error("Tiket sudah pernah check-in", 409)

    reg["status"] = "checked_in"
    reg["checked_in_at"] = now_iso()
    save_data(data)
    return jsonify({"message": "Check-in berhasil", "data": reg})


# --------------------------------------------------------------------------
# Mahasiswa dan panitia
# --------------------------------------------------------------------------
@app.get("/api/attendees")
def list_attendees():
    data = load_data()
    return jsonify({"data": [safe_user(a) for a in data["attendees"]]})


@app.post("/api/attendees")
def create_attendee():
    body = request.get_json(silent=True) or {}
    required = ["name", "nim", "email", "password"]
    if any(not body.get(field) for field in required):
        return error("Nama, NIM, email, dan password wajib diisi")

    data = load_data()
    email = body["email"].strip().lower()
    if any(a["email"].lower() == email for a in data["attendees"]):
        return error("Email sudah terdaftar", 409)
    if any(a["nim"] == body["nim"] for a in data["attendees"]):
        return error("NIM sudah terdaftar", 409)

    attendee = {
        "id": next_id(data["attendees"], "att"),
        "name": body["name"].strip(),
        "nim": body["nim"].strip(),
        "email": email,
        "faculty": (body.get("faculty") or "-").strip(),
        "phone": (body.get("phone") or "-").strip(),
        "password": body["password"],
    }
    data["attendees"].append(attendee)
    save_data(data)
    return jsonify({
        "message": "Akun berhasil dibuat",
        "data": {"user": safe_user(attendee), "role": "mahasiswa"},
    }), 201


@app.get("/api/organizers")
def list_organizers():
    data = load_data()
    return jsonify({"data": [safe_user(o) for o in data["organizers"]]})


# --------------------------------------------------------------------------
# QR tiket, health check, dan runtime configuration
# --------------------------------------------------------------------------
@app.get("/api/qr/<ticket_code>")
def ticket_qr(ticket_code):
    image = qrcode.make(ticket_code)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    buffer.seek(0)
    return send_file(buffer, mimetype="image/png")


@app.get("/api/health")
def health():
    data = load_data()
    return jsonify({
        "status": "ok",
        "env": CFG.app_env,
        "time": now_iso(),
        "events": len(data["events"]),
        "registrations": len(data["registrations"]),
    })


@app.get("/js/runtime-config.js")
def runtime_config():
    """Nilai config untuk front-end, dibaca dari environment saat request.

    Front-end tidak menyimpan alamat API atau nama environment di source.
    Route ini memenangkan routing di atas file statis dengan nama yang sama,
    sehingga nilai yang dikirim selalu sesuai environment proses berjalan.
    """
    payload = {"appEnv": CFG.app_env, "apiBase": CFG.api_base}
    body = "window.EVENTKITA_CONFIG = " + json.dumps(payload, separators=(",", ":")) + ";\n"
    return Response(
        body,
        mimetype="application/javascript",
        headers={"Cache-Control": "no-store"},
    )


# --------------------------------------------------------------------------
# Front-end statis
# --------------------------------------------------------------------------
@app.get("/")
def home():
    return send_from_directory(CFG.public_dir, "index.html")


@app.get("/<path:filename>")
def public_file(filename):
    """Layani file dari public/ dan izinkan URL tanpa ekstensi .html."""
    if filename.startswith("api/"):
        abort(404)
    candidate = os.path.join(CFG.public_dir, filename)
    if os.path.isfile(candidate):
        return send_from_directory(CFG.public_dir, filename)
    if not filename.endswith(".html") and os.path.isfile(candidate + ".html"):
        return send_from_directory(CFG.public_dir, filename + ".html")
    abort(404)


if __name__ == "__main__":
    app.run(host=CFG.host, port=CFG.port, debug=CFG.is_development)
