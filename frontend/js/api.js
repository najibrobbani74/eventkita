// Pembungkus kecil untuk memanggil REST API memakai HTTP (fetch).
async function apiFetch(path, options = {}) {
  const config = {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  };

  let response;
  try {
    response = await fetch(`${window.API_BASE}${path}`, config);
  } catch (error) {
    throw new Error("Tidak dapat terhubung ke server. Pastikan back-end berjalan di port 5000.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Permintaan gagal (HTTP ${response.status})`);
  }
  return payload;
}

const API = {
  events: (params = "") => apiFetch(`/events${params}`),
  event: (id) => apiFetch(`/events/${id}`),
  report: (id) => apiFetch(`/events/${id}/report`),
  registrations: (params = "") => apiFetch(`/registrations${params}`),
  register: (body) => apiFetch("/registrations", { method: "POST", body: JSON.stringify(body) }),
  cancel: (id) => apiFetch(`/registrations/${id}/cancel`, { method: "PATCH" }),
  checkin: (id) => apiFetch(`/registrations/${id}/checkin`, { method: "PATCH" }),
  login: (body) => apiFetch("/login", { method: "POST", body: JSON.stringify(body) }),
  createAttendee: (body) => apiFetch("/attendees", { method: "POST", body: JSON.stringify(body) }),
  createEvent: (body) => apiFetch("/events", { method: "POST", body: JSON.stringify(body) }),
  updateEvent: (id, body) => apiFetch(`/events/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteEvent: (id) => apiFetch(`/events/${id}`, { method: "DELETE" }),
  qrUrl: (code) => `${window.API_BASE}/qr/${code}`,
};
