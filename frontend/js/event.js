let currentEvent = null;
let currentSession = null;
let myRegistration = null;

const categoryBanner = {
  Seminar: "seminar",
  Workshop: "workshop",
  Kompetisi: "kompetisi",
  Seni: "seni",
  Olahraga: "olahraga",
};

function renderEvent(event) {
  document.title = `${event.title} — EventKita`;
  $("#crumb-title").textContent = event.title;
  $("#detail-title").textContent = event.title;

  const banner = $("#detail-banner");
  banner.className = `detail-banner banner--${categoryBanner[event.category] || "seminar"}`;
  $("#detail-category").textContent = event.category;
  $("#detail-description").textContent = event.description;
  $("#poster-date").textContent = new Date(event.date)
    .toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    .toUpperCase();

  $("#detail-sub").innerHTML = `
    ${statusBadge(event.status)}
    <span>Diselenggarakan oleh <strong>${event.organizer_name}</strong></span>`;

  $("#meta-grid").innerHTML = `
    <div class="meta-box">${ICON.calendar}<span>Tanggal</span><strong>${formatDate(event.date)}</strong></div>
    <div class="meta-box">${ICON.clock}<span>Waktu</span><strong>${formatTime(event.date)} WIB</strong></div>
    <div class="meta-box">${ICON.pin}<span>Lokasi</span><strong>${event.venue}</strong></div>
    <div class="meta-box">${ICON.users}<span>Kuota</span><strong>${event.quota} peserta</strong></div>`;

  $("#ticket-price").innerHTML = event.price
    ? `${formatRupiah(event.price)} <small>/ peserta</small>`
    : `Gratis <small>tanpa biaya</small>`;

  const percent = Math.round((event.seats_taken / event.quota) * 100);
  $("#quota-text").textContent = `${event.seats_taken}/${event.quota} terisi`;
  const bar = $("#quota-bar");
  bar.style.width = `${Math.min(percent, 100)}%`;
  bar.className = percent >= 100 ? "full" : percent >= 80 ? "warn" : "";

  $("#organizer-avatar").textContent = initials(event.organizer_name);
  $("#organizer-name").textContent = event.organizer_name;

  $("#confirm-title").textContent = event.title;
  $("#confirm-date").textContent = `${formatDate(event.date)} · ${formatTime(event.date)}`;
  $("#confirm-price").textContent = formatRupiah(event.price);
  updateRegisterButton();
}

function updateRegisterButton() {
  const button = $("#btn-register");
  const note = $("#register-note");
  const event = currentEvent;

  if (!event) return;

  if (event.status === "closed") {
    button.disabled = true;
    button.textContent = "Pendaftaran ditutup";
    note.textContent = "Event ini sudah selesai diselenggarakan.";
    return;
  }
  if (event.remaining <= 0) {
    button.disabled = true;
    button.textContent = "Kuota penuh";
    note.textContent = "Kuota event sudah habis. Coba event lain, ya!";
    return;
  }
  if (myRegistration && myRegistration.status !== "cancelled") {
    button.disabled = false;
    button.className = "btn btn--secondary btn--block";
    button.textContent = "Kamu sudah terdaftar — lihat tiket";
    note.textContent = "Tiket kamu tersimpan di halaman Tiket Saya.";
    return;
  }

  button.disabled = false;
  button.className = "btn btn--primary btn--block";
  button.textContent = "Daftar Sekarang";
  note.textContent = currentSession
    ? "Klik daftar untuk membuat e-ticket secara otomatis."
    : "Kamu akan diarahkan ke halaman masuk terlebih dahulu.";
}

async function loadPage() {
  const params = new URLSearchParams(location.search);
  const eventId = params.get("id");
  if (!eventId) {
    window.location.href = "index.html";
    return;
  }

  currentSession = getSession();
  try {
    const result = await API.event(eventId);
    currentEvent = result.data;
    renderEvent(currentEvent);

    if (currentSession) {
      const regs = await API.registrations(`?attendee_id=${currentSession.user.id}`);
      myRegistration = regs.data.find((r) => r.event_id === eventId) || null;
      updateRegisterButton();
    }
  } catch (error) {
    $("#detail-title").textContent = "Event tidak ditemukan";
    $("#detail-description").textContent = error.message;
    $("#btn-register").disabled = true;
    $("#btn-register").textContent = "Tidak tersedia";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadPage();

  $("#btn-register").addEventListener("click", () => {
    if (!currentEvent) return;
    if (myRegistration && myRegistration.status !== "cancelled") {
      window.location.href = "tickets.html";
      return;
    }
    if (!currentSession) {
      window.location.href = `login.html?next=${encodeURIComponent(`event.html?id=${currentEvent.id}`)}`;
      return;
    }
    openModal("confirm-modal");
  });

  $("#confirm-register").addEventListener("click", async () => {
    const button = $("#confirm-register");
    button.disabled = true;
    button.textContent = "Memproses...";
    try {
      const result = await API.register({
        event_id: currentEvent.id,
        attendee_id: currentSession.user.id,
      });
      closeModal("confirm-modal");
      $("#success-code").textContent = result.data.ticket_code;
      $("#success-qr").src = API.qrUrl(result.data.ticket_code);
      openModal("success-modal");
      myRegistration = result.data;
      toast("Pendaftaran berhasil dibuat.");
      const refreshed = await API.event(currentEvent.id);
      currentEvent = refreshed.data;
      renderEvent(currentEvent);
    } catch (error) {
      toast(error.message, "error");
    } finally {
      button.disabled = false;
      button.textContent = "Ya, daftar sekarang";
    }
  });
});
