let registrations = [];
let currentFilter = "all";
let pendingCancelId = null;

function ticketCard(reg) {
  const event = reg.event;
  if (!event) return "";
  const cancelled = reg.status === "cancelled";

  return `
    <article class="ticket ${cancelled ? "ticket--cancelled" : ""}">
      <div class="ticket-main">
        <div class="ticket-date">
          <strong>${dayNumber(event.date)}</strong>
          <span>${monthShort(event.date)}</span>
        </div>
        <div class="ticket-info">
          <h3>${event.title}</h3>
          <div class="meta">${ICON.calendar}<span>${formatDate(event.date)} · ${formatTime(event.date)} WIB</span></div>
          <div class="meta">${ICON.pin}<span>${event.venue}</span></div>
          <div style="margin-top:8px">${statusBadge(reg.status)}</div>
          <div class="ticket-actions">
            <button class="btn btn--secondary btn--sm" data-view="${reg.id}">Lihat Kode</button>
            ${reg.status === "active"
              ? `<button class="btn btn--danger btn--sm" data-cancel="${reg.id}">Batalkan</button>`
              : ""}
          </div>
        </div>
      </div>
      <div class="ticket-side">
        <div class="qr-box"><img src="${API.qrUrl(reg.ticket_code)}" alt="QR ${reg.ticket_code}"></div>
        <span class="ticket-code">${reg.ticket_code}</span>
        <span class="small muted">${cancelled ? "Tiket dibatalkan" : "Tunjukkan saat check-in"}</span>
      </div>
    </article>`;
}

function applyFilter() {
  const visible = registrations.filter((reg) => currentFilter === "all" || reg.status === currentFilter);
  const list = $("#ticket-list");
  if (!visible.length) {
    list.innerHTML = `<div class="empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1Z"/></svg>
      <h3>Belum ada tiket di tab ini</h3>
      <p>Daftar event menarik di halaman Jelajahi Event.</p>
    </div>`;
    return;
  }
  list.innerHTML = visible.map(ticketCard).join("");
}

function updateCounts() {
  const count = (status) => registrations.filter((r) => r.status === status).length;
  $("#count-all").textContent = registrations.length;
  $("#count-active").textContent = count("active");
  $("#count-checked").textContent = count("checked_in");
  $("#count-cancelled").textContent = count("cancelled");
}

async function loadTickets() {
  const session = requireLogin();
  if (!session) return;

  try {
    const result = await API.registrations(`?attendee_id=${session.user.id}`);
    registrations = result.data;
    updateCounts();
    applyFilter();
  } catch (error) {
    $("#ticket-list").innerHTML = `<div class="empty"><h3>Gagal memuat tiket</h3><p>${error.message}</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadTickets();

  $$("#ticket-tabs .tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$("#ticket-tabs .tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentFilter = tab.dataset.status;
      applyFilter();
    });
  });

  $("#ticket-list").addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    const cancelButton = event.target.closest("[data-cancel]");

    if (viewButton) {
      const reg = registrations.find((r) => r.id === viewButton.dataset.view);
      if (!reg) return;
      $("#qr-title").textContent = reg.event.title;
      $("#qr-sub").textContent = `${reg.event.venue} · ${formatDate(reg.event.date)}`;
      $("#qr-image").src = API.qrUrl(reg.ticket_code);
      $("#qr-code").textContent = reg.ticket_code;
      openModal("qr-modal");
    }

    if (cancelButton) {
      pendingCancelId = cancelButton.dataset.cancel;
      openModal("cancel-modal");
    }
  });

  $("#confirm-cancel").addEventListener("click", async () => {
    if (!pendingCancelId) return;
    const button = $("#confirm-cancel");
    button.disabled = true;
    try {
      await API.cancel(pendingCancelId);
      closeModal("cancel-modal");
      toast("Pendaftaran berhasil dibatalkan.");
      await loadTickets();
    } catch (error) {
      toast(error.message, "error");
    } finally {
      button.disabled = false;
      pendingCancelId = null;
    }
  });
});
