const PAGE_SIZE = 8;

const orgState = {
  session: null,
  events: [],
  activeEvent: null,
  report: null,
  registrations: [],
  search: "",
  page: 1,
  editingId: null,
};

function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function activeRegistrations() {
  const keyword = orgState.search.toLowerCase();
  return orgState.registrations.filter((reg) => {
    if (!keyword) return true;
    const attendee = reg.attendee || {};
    return [attendee.name, attendee.nim, reg.ticket_code]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(keyword));
  });
}

function renderTable() {
  const rows = activeRegistrations();
  const totalPages = Math.max(Math.ceil(rows.length / PAGE_SIZE), 1);
  orgState.page = Math.min(orgState.page, totalPages);
  const start = (orgState.page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);
  const body = $("#participant-body");

  if (!pageRows.length) {
    body.innerHTML = `<tr><td colspan="5" class="center muted" style="padding:34px">
      Tidak ada peserta yang cocok dengan pencarian.</td></tr>`;
  } else {
    body.innerHTML = pageRows.map((reg) => {
      const attendee = reg.attendee || {};
      const action = reg.status === "active"
        ? `<button class="btn btn--secondary btn--sm" data-checkin="${reg.id}">Check-in</button>`
        : reg.status === "checked_in"
          ? `<span class="badge badge--blue">Hadir</span>`
          : `<span class="small muted">—</span>`;
      return `<tr>
        <td><div class="who"><span class="avatar">${initials(attendee.name || "?")}</span>
          <div><strong>${esc(attendee.name || "-")}</strong><small>${esc(attendee.nim || "-")} · ${esc(attendee.faculty || "-")}</small></div>
        </div></td>
        <td class="mono">${reg.ticket_code}</td>
        <td>${formatDate(reg.registered_at, false)}<br><span class="small muted">${formatTime(reg.registered_at)}</span></td>
        <td>${statusBadge(reg.status)}</td>
        <td><div class="row-actions">${action}</div></td>
      </tr>`;
    }).join("");
  }

  $("#page-info").textContent = rows.length
    ? `Menampilkan ${start + 1}–${Math.min(start + PAGE_SIZE, rows.length)} dari ${rows.length} peserta`
    : "0 peserta";
  $("#table-sub").textContent = `${orgState.activeEvent?.title || "-"} · ${rows.length} peserta`;

  const pager = $("#pager");
  const buttons = [];
  buttons.push(`<button data-page="${orgState.page - 1}" ${orgState.page === 1 ? "disabled" : ""}>‹</button>`);
  for (let i = 1; i <= totalPages; i += 1) {
    if (totalPages > 6 && i > 2 && i < totalPages - 1 && Math.abs(i - orgState.page) > 1) {
      if (buttons.at(-1) !== "<span class='muted'>…</span>") buttons.push("<span class='muted'>…</span>");
      continue;
    }
    buttons.push(`<button data-page="${i}" class="${i === orgState.page ? "active" : ""}">${i}</button>`);
  }
  buttons.push(`<button data-page="${orgState.page + 1}" ${orgState.page === totalPages ? "disabled" : ""}>›</button>`);
  pager.innerHTML = buttons.join("");
}

function renderChart() {
  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    days.push(date);
  }

  const counts = days.map((date) => {
    const key = date.toISOString().slice(0, 10);
    return orgState.registrations.filter((reg) => reg.registered_at.slice(0, 10) === key).length;
  });
  const max = Math.max(...counts, 1);

  $("#chart").innerHTML = days.map((date, index) => {
    const height = counts[index] === 0 ? 4 : Math.max(Math.round((counts[index] / max) * 100), 8);
    return `<div class="chart-col ${index === 6 ? "today" : ""}">
      <small>${counts[index]}</small>
      <div class="chart-bar" style="height:${height}%"></div>
      <span>${date.toLocaleDateString("id-ID", { weekday: "short" })}</span>
    </div>`;
  }).join("");

  $("#chart-sub").textContent = `${counts.reduce((a, b) => a + b, 0)} pendaftaran dalam 7 hari terakhir`;
}

function renderReport() {
  const report = orgState.report;
  if (!report) return;
  $("#kpi-total").textContent = report.total_registered;
  $("#kpi-checkin").textContent = report.checked_in;
  $("#kpi-remaining").textContent = report.remaining;
  $("#kpi-revenue").textContent = formatRupiah(report.revenue);
}

async function loadEvent(eventId) {
  const [report, regs] = await Promise.all([
    API.report(eventId),
    API.registrations(`?event_id=${eventId}`),
  ]);
  orgState.report = report.data;
  orgState.registrations = regs.data;
  orgState.page = 1;
  orgState.activeEvent = orgState.events.find((event) => event.id === eventId) || null;
  renderReport();
  renderChart();
  renderTable();
}

async function loadEvents(preferredId = null) {
  const result = await API.events();
  const all = result.data;
  orgState.events = orgState.session.role === "admin"
    ? all
    : all.filter((event) => event.organizer_id === orgState.session.user.id);

  const select = $("#event-select");
  select.innerHTML = orgState.events.length
    ? orgState.events.map((event) => `<option value="${event.id}">${event.title}</option>`).join("")
    : `<option value="">Belum ada event</option>`;

  if (!orgState.events.length) {
    $("#welcome-title").textContent = "Belum ada event";
    $("#kpi-total").textContent = "0";
    $("#kpi-checkin").textContent = "0";
    $("#kpi-remaining").textContent = "0";
    $("#kpi-revenue").textContent = "Rp0";
    $("#chart-sub").textContent = "Buat event pertama kamu.";
    $("#participant-body").innerHTML = `<tr><td colspan="5" class="center muted" style="padding:34px">Belum ada event.</td></tr>`;
    return;
  }

  const chosen = preferredId && orgState.events.some((e) => e.id === preferredId)
    ? preferredId
    : orgState.events[0].id;
  select.value = chosen;
  await loadEvent(chosen);
}

function openEventModal(event = null) {
  orgState.editingId = event ? event.id : null;
  $("#event-modal-title").textContent = event ? "Edit event" : "Buat event baru";
  $("#btn-save-event").textContent = event ? "Simpan perubahan" : "Simpan event";
  $("#ev-title").value = event?.title || "";
  $("#ev-category").value = event?.category || "Seminar";
  $("#ev-date").value = event ? event.date.slice(0, 16) : "2026-12-22T09:00";
  $("#ev-venue").value = event?.venue || "";
  $("#ev-quota").value = event?.quota || 50;
  $("#ev-price").value = event?.price ?? 0;
  $("#ev-description").value = event?.description || "";
  openModal("event-modal");
}

document.addEventListener("DOMContentLoaded", async () => {
  const session = requireLogin("panitia");
  if (!session) return;
  orgState.session = session;

  const displayName = session.role === "admin"
    ? "Admin EventKita"
    : session.user.unit || session.user.name;
  $("#side-avatar").textContent = initials(displayName);
  $("#side-name").textContent = displayName;
  $("#side-role").textContent = session.role === "admin" ? "Administrator" : "Panitia";
  $("#welcome-title").textContent = `Halo, ${displayName} 👋`;

  $("#btn-logout-side").addEventListener("click", () => {
    clearSession();
    window.location.href = "login.html";
  });

  try {
    await loadEvents();
  } catch (error) {
    toast(error.message, "error");
  }

  $("#event-select").addEventListener("change", (event) => loadEvent(event.target.value));

  $("#table-search").addEventListener("input", (event) => {
    orgState.search = event.target.value.trim();
    orgState.page = 1;
    renderTable();
  });

  $("#pager").addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;
    orgState.page = Number(button.dataset.page);
    renderTable();
  });

  $("#participant-body").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-checkin]");
    if (!button) return;
    button.disabled = true;
    try {
      const result = await API.checkin(button.dataset.checkin);
      const reg = orgState.registrations.find((r) => r.id === button.dataset.checkin);
      if (reg) reg.status = "checked_in";
      toast(`Check-in berhasil: ${reg?.attendee?.name || "peserta"}`);
      orgState.report = (await API.report(orgState.activeEvent.id)).data;
      renderReport();
      renderTable();
    } catch (error) {
      toast(error.message, "error");
      button.disabled = false;
    }
  });

  $("#btn-checkin").addEventListener("click", async () => {
    const code = $("#checkin-code").value.trim().toUpperCase();
    const box = $("#checkin-result");
    box.className = "checkin-result";
    if (!code) {
      box.className = "checkin-result err";
      box.textContent = "Masukkan kode tiket terlebih dahulu.";
      return;
    }

    const reg = orgState.registrations.find((r) => r.ticket_code === code);
    if (!reg) {
      box.className = "checkin-result err";
      box.textContent = `Kode ${code} tidak ditemukan pada event ini.`;
      return;
    }
    if (reg.status === "checked_in") {
      box.className = "checkin-result err";
      box.textContent = `${reg.attendee?.name || "Peserta"} sudah melakukan check-in.`;
      return;
    }
    if (reg.status === "cancelled") {
      box.className = "checkin-result err";
      box.textContent = "Tiket ini sudah dibatalkan.";
      return;
    }

    try {
      await API.checkin(reg.id);
      reg.status = "checked_in";
      $("#checkin-code").value = "";
      box.className = "checkin-result ok";
      box.textContent = `Berhasil! ${reg.attendee?.name || "Peserta"} sudah check-in.`;
      orgState.report = (await API.report(orgState.activeEvent.id)).data;
      renderReport();
      renderTable();
      toast("Check-in peserta berhasil.");
    } catch (error) {
      box.className = "checkin-result err";
      box.textContent = error.message;
    }
  });

  $("#btn-new-event").addEventListener("click", () => openEventModal(null));
  $("#btn-edit-event").addEventListener("click", () => {
    if (orgState.activeEvent) openEventModal(orgState.activeEvent);
  });

  $("#form-event").addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
      title: $("#ev-title").value.trim(),
      category: $("#ev-category").value,
      date: $("#ev-date").value,
      venue: $("#ev-venue").value.trim(),
      quota: Number($("#ev-quota").value),
      price: Number($("#ev-price").value),
      description: $("#ev-description").value.trim(),
      organizer_id: orgState.session.user.id,
    };

    const button = $("#btn-save-event");
    button.disabled = true;
    try {
      let saved;
      if (orgState.editingId) {
        saved = await API.updateEvent(orgState.editingId, payload);
      } else {
        saved = await API.createEvent(payload);
      }
      closeModal("event-modal");
      toast(orgState.editingId ? "Event berhasil diperbarui." : "Event berhasil dibuat.");
      await loadEvents(saved.data.id);
      orgState.editingId = null;
    } catch (error) {
      toast(error.message, "error");
    } finally {
      button.disabled = false;
    }
  });

  $("#btn-delete-event").addEventListener("click", async () => {
    if (!orgState.activeEvent) return;
    const ok = window.confirm(`Hapus event "${orgState.activeEvent.title}" beserta seluruh pendaftarannya?`);
    if (!ok) return;
    try {
      await API.deleteEvent(orgState.activeEvent.id);
      toast("Event berhasil dihapus.");
      await loadEvents();
    } catch (error) {
      toast(error.message, "error");
    }
  });

  $("#btn-export").addEventListener("click", () => {
    const rows = activeRegistrations();
    const header = ["Nama", "NIM", "Fakultas", "Kode Tiket", "Status", "Waktu Daftar"];
    const csv = [header, ...rows.map((reg) => [
      reg.attendee?.name || "",
      reg.attendee?.nim || "",
      reg.attendee?.faculty || "",
      reg.ticket_code,
      reg.status,
      reg.registered_at,
    ])].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `peserta-${orgState.activeEvent?.id || "event"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast("Data peserta berhasil diexport.");
  });
});
