// Hasilkan public/js/runtime-config.js dari environment variable.
// Dipakai untuk preview front-end statis tanpa Flask. Untuk deployment
// normal, Flask menyajikan nilai yang sama dari environment proses.
import { writeFile } from "node:fs/promises";

const config = {
  appEnv: process.env.APP_ENV || "development",
  apiBase: process.env.EVENTKITA_API_BASE || "/api",
};

const target = new URL("../public/js/runtime-config.js", import.meta.url);
await writeFile(
  target,
  `window.EVENTKITA_CONFIG = ${JSON.stringify(config)};\n`,
  "utf8",
);
console.log(`runtime-config.js ditulis untuk APP_ENV=${config.appEnv}`);
