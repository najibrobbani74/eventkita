const state = { q: "", category: "Semua" };

const bannerClass = {
  Seminar: "seminar",
  Workshop: "workshop",
  Kompetisi: "kompetisi",
  Seni: "seni",
  Olahraga: "olahraga",
};

function eventCard(event) {
  const percent = Math.min(Math.round((event.seats_taken / event.quota) * 100), 100);
  const barClass = percent >= 100 ? "full" : percent >= 80 ? "warn" : "";
  const closed = event.status === "closed";

  return `
    <article class="event-card">
      <div class="event-banner banner--${bannerClass[event.category] || "seminar"}">
        <div class="pattern"></div>
        <div class="watermark">${ICON.ticket}</div>
        <span class="badge">${event.category}</span>
        <div class="date-tile"><strong>${dayNumber(event.date)}</strong><span>${monthShort(event.date)}</span></div>
      </div>
      <div class="event-body">
        <h3>${event.title}</h3>
        <div class="meta">${ICON.calendar}<span>${formatDate(event.date)} · ${formatTime(event.date)} WIB</span></div>
        <div class="meta">${ICON.pin}<span>${event.venue}</span></div>
        <div class="quota">
          <div class="quota-line">
            <span>${event.seats_taken} dari ${event.quota} kursi terisi</span>
            <strong>${closed ? "Event selesai" : event.remaining + " tersisa"}</strong>
          </div>
          <div class="progress"><span class="${barClass}" style="width:${percent}%"></span></div>
        </div>
        <div class="event-foot">
          <div class="price">${formatRupiah(event.price)}<small>${event.price ? "per peserta" : "tanpa biaya"}</small></div>
          <a class="btn ${closed ? "btn--ghost" : "btn--secondary"} btn--sm" href="event.html?id=${event.id}">
            ${closed ? "Lihat Rekap" : "Detail"} ${ICON.arrow}
          </a>
        </div>
      </div>
    </article>`;
}

function renderSkeleton() {
  $("#event-grid").innerHTML = Array.from({ length: 3 }).map(() => `
    <div class="event-card">
      <div class="event-banner skeleton"></div>
      <div class="event-body">
        <div class="skeleton" style="height:18px;width:75%;margin-bottom:12px"></div>
        <div class="skeleton" style="height:12px;width:55%;margin-bottom:8px"></div>
        <div class="skeleton" style="height:12px;width:65%"></div>
      </div>
    </div>`).join("");
}

async function loadEvents() {
  renderSkeleton();
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category && state.category !== "Semua") params.set("category", state.category);

  try {
    const result = await API.events(params.toString() ? `?${params}` : "");
    const grid = $("#event-grid");
    $("#event-count").textContent = `${result.total} event ditemukan`;

    if (!result.data.length) {
      grid.innerHTML = `<div class="empty">${ICON.search}<h3>Event tidak ditemukan</h3>
        <p>Coba kata kunci atau kategori lain.</p></div>`;
      return;
    }
    grid.innerHTML = result.data.map(eventCard).join("");
  } catch (error) {
    $("#event-grid").innerHTML = `<div class="empty">${ICON.info}<h3>Gagal memuat event</h3>
      <p>${error.message}</p></div>`;
    $("#event-count").textContent = "Gagal memuat";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  $("#search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    state.q = $("#search-input").value.trim();
    loadEvents();
  });

  $("#search-input").addEventListener("input", (event) => {
    state.q = event.target.value.trim();
    clearTimeout(window.__searchTimer);
    window.__searchTimer = setTimeout(loadEvents, 350);
  });

  $$("#category-chips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $$("#category-chips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.category = chip.dataset.category;
      loadEvents();
    });
  });

  loadEvents();
});
