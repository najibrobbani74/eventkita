// Konfigurasi runtime front-end.
//
// Nilai berasal dari environment variable yang disajikan oleh route
// /js/runtime-config.js (Flask) atau dihasilkan `npm run config` untuk
// preview statis. Tidak ada alamat API atau nama environment yang ditulis
// di source, sehingga build yang sama dapat dipakai di dev, test, dan prod.
(function () {
  const runtime = window.EVENTKITA_CONFIG || {};
  window.APP_ENV = runtime.appEnv || "development";
  window.API_BASE = runtime.apiBase || "/api";
})();
