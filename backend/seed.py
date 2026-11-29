"""Membuat data contoh (data.json) untuk aplikasi EventKita.

Jalankan sekali saja:  python seed.py
File data.json bisa dihapus lalu dibuat ulang kapan pun dengan script ini.
"""
import json
import os
import random
import string

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "data.json")

random.seed(47)  # supaya data contoh selalu sama

FIRST_NAMES = [
    "Alya", "Bagas", "Citra", "Dimas", "Eka", "Farhan", "Gita", "Hafiz",
    "Intan", "Joko", "Kirana", "Luthfi", "Maya", "Naufal", "Olivia", "Putra",
    "Qonita", "Raka", "Salsabila", "Tegar", "Ulfa", "Vino", "Wulan", "Yoga",
    "Zahra", "Arif", "Bella", "Candra", "Dewi", "Erlangga",
]
LAST_NAMES = [
    "Pratama", "Saputra", "Wijaya", "Ramadhan", "Nugroho", "Maharani",
    "Firmansyah", "Kusuma", "Hidayat", "Lestari", "Permana", "Santoso",
    "Anggraini", "Setiawan", "Wibowo", "Rahmawati", "Siregar", "Halim",
]

organizers = [
    {
        "id": "org-001",
        "name": "BEM Fakultas Informatika",
        "email": "panitia@telkomuniversity.ac.id",
        "unit": "BEM FRI",
        "password": "panitia123",
    },
    {
        "id": "org-002",
        "name": "Himpunan Mahasiswa Informatika",
        "email": "hima@telkomuniversity.ac.id",
        "unit": "HIMA IF",
        "password": "hima123",
    },
    {
        "id": "org-003",
        "name": "Admin EventKita",
        "email": "admin@telkomuniversity.ac.id",
        "unit": "Administrator",
        "password": "admin123",
    },
]

events = [
    {
        "id": "evt-001",
        "title": "Telkom Fest 2026",
        "category": "Seni",
        "venue": "Lapangan Rektorat Telkom University",
        "date": "2026-11-28T19:00:00",
        "quota": 100,
        "price": 50000,
        "organizer_id": "org-001",
        "status": "closed",
        "description": (
            "Telkom Fest adalah puncak perayaan kreativitas mahasiswa Telkom "
            "University. Nikmati penampilan band kampus, tari tradisional, "
            "pameran karya, dan bazar UMKM dalam satu malam."
        ),
    },
    {
        "id": "evt-002",
        "title": "Hackathon IFEST 2026",
        "category": "Kompetisi",
        "venue": "Gedung TULT 0301",
        "date": "2026-12-05T08:00:00",
        "quota": 60,
        "price": 0,
        "organizer_id": "org-002",
        "status": "open",
        "description": (
            "Kompetisi hackathon 24 jam untuk mahasiswa yang ingin membangun "
            "solusi digital bertema smart campus. Peserta akan dibimbing "
            "mentor dari industri dan memperebutkan total hadiah 15 juta rupiah."
        ),
    },
    {
        "id": "evt-003",
        "title": "Seminar Nasional AI & Cloud",
        "category": "Seminar",
        "venue": "Aula Fakultas Informatika",
        "date": "2026-12-08T09:00:00",
        "quota": 150,
        "price": 25000,
        "organizer_id": "org-001",
        "status": "open",
        "description": (
            "Seminar nasional yang membahas tren kecerdasan artifisial dan "
            "komputasi awan bersama praktisi dari AWS, Google Cloud, dan "
            "akademisi. Cocok untuk mahasiswa yang ingin memperluas wawasan "
            "tentang karier di bidang cloud."
        ),
    },
    {
        "id": "evt-004",
        "title": "Workshop UI/UX untuk Pemula",
        "category": "Workshop",
        "venue": "Lab Desain 2, Gedung FRI",
        "date": "2026-12-10T13:00:00",
        "quota": 40,
        "price": 15000,
        "organizer_id": "org-002",
        "status": "open",
        "description": (
            "Workshop praktik langsung membuat wireframe dan prototype "
            "menggunakan Figma. Peserta akan belajar dasar design thinking, "
            "design system, dan usability testing."
        ),
    },
    {
        "id": "evt-005",
        "title": "E-Sport Championship: Mobile Legends",
        "category": "Kompetisi",
        "venue": "GOR Telkom University",
        "date": "2026-12-15T10:00:00",
        "quota": 64,
        "price": 30000,
        "organizer_id": "org-001",
        "status": "open",
        "description": (
            "Turnamen Mobile Legends antar fakultas dengan format best of "
            "three. Daftar sebagai tim (5 pemain + 1 cadangan) dan tunjukkan "
            "skill terbaikmu di panggung kampus."
        ),
    },
    {
        "id": "evt-006",
        "title": "Konser Orchestra Kampus",
        "category": "Seni",
        "venue": "Gedung Serbaguna Telkom University",
        "date": "2026-12-20T18:30:00",
        "quota": 200,
        "price": 75000,
        "organizer_id": "org-002",
        "status": "open",
        "description": (
            "Malam konser orchestra mahasiswa dengan repertoar musik klasik "
            "dan aransemen lagu populer Indonesia. Acara ini merupakan "
            "kolaborasi Unit Kegiatan Mahasiswa Musik dan Paduan Suara."
        ),
    },
]

# Mahasiswa demo yang dipakai untuk login di halaman front-end.
attendees = [
    {
        "id": "att-001",
        "name": "Muhammad Najib Robbani",
        "nim": "103042580006",
        "email": "mahasiswa@telkomuniversity.ac.id",
        "faculty": "Informatika",
        "phone": "081234567890",
        "password": "password123",
    }
]

used_emails = {"mahasiswa@telkomuniversity.ac.id"}
used_names = {"Muhammad Najib Robbani"}

for i in range(2, 61):
    name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
    while name in used_names:
        name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
    used_names.add(name)
    email = name.lower().replace(" ", ".") + f"{i}@student.telkomuniversity.ac.id"
    attendees.append({
        "id": f"att-{i:03d}",
        "name": name,
        "nim": f"10304258{i:04d}",
        "email": email,
        "faculty": random.choice(["Informatika", "Rekayasa Industri", "Desain Komunikasi Visual", "Ekonomi Bisnis"]),
        "phone": f"08{random.randint(1000000000, 9999999999)}",
        "password": "password123",
    })
    used_emails.add(email)

registrations = []
counter = 1


def make_ticket_code():
    chars = string.ascii_uppercase + string.digits
    return "TIX-" + "".join(random.choice(chars) for _ in range(6))


def add_registration(event_id, attendee_id, status, day):
    global counter
    reg = {
        "id": f"reg-{counter:03d}",
        "event_id": event_id,
        "attendee_id": attendee_id,
        "ticket_code": make_ticket_code(),
        "status": status,
        "registered_at": (
            f"2026-11-{day:02d}T{random.randint(8, 21):02d}:"
            f"{random.choice([0, 15, 30, 45]):02d}:00"
        ),
        "checked_in_at": None,
    }
    if status == "checked_in":
        reg["checked_in_at"] = "2026-11-28T18:45:00"
    registrations.append(reg)
    counter += 1


# Telkom Fest: 58 pendaftar (41 sudah check-in, 15 aktif, 2 batal)
status_plan = ["checked_in"] * 41 + ["active"] * 15 + ["cancelled"] * 2
random.shuffle(status_plan)
# Pastikan mahasiswa demo mendapat tiket yang sudah check-in.
status_plan.remove("checked_in")
status_plan.insert(0, "checked_in")
day_weights = [2, 3, 4, 6, 9, 12, 10, 7, 5]
for idx, status in enumerate(status_plan):
    day = random.choices(range(20, 29), weights=day_weights)[0]
    add_registration("evt-001", attendees[idx]["id"], status, day)

# Event lain
plans = {
    "evt-002": (22, 20, 2),
    "evt-003": (35, 33, 2),
    "evt-004": (18, 18, 0),
    "evt-005": (12, 12, 0),
    "evt-006": (30, 29, 1),
}
for event_id, (total, active, cancelled) in plans.items():
    pool = [a["id"] for a in attendees if a["id"] != "att-001"]
    random.shuffle(pool)
    for n in range(total):
        status = "active" if n < active else "cancelled"
        day = 29 if n < 3 else random.choices(
            range(17, 29), weights=[1, 1, 2, 2, 3, 4, 6, 8, 10, 8, 6, 4]
        )[0]
        add_registration(event_id, pool[n], status, day)

# Tiket tambahan milik mahasiswa demo: satu aktif dan satu dibatalkan.
add_registration("evt-003", "att-001", "active", 26)
add_registration("evt-006", "att-001", "cancelled", 27)

data = {
    "events": events,
    "attendees": attendees,
    "organizers": organizers,
    "registrations": registrations,
}

with open(DATA_FILE, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print(f"data.json dibuat: {len(events)} event, {len(attendees)} mahasiswa, "
      f"{len(organizers)} panitia, {len(registrations)} pendaftaran")
