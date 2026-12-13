"""Konfigurasi EventKita dari environment variable (Twelve-Factor: Config).

Tidak ada kredensial, alamat host, atau path data yang ditulis di kode.
Semua nilai yang berbeda antar-environment dibaca dari environment variable,
sehingga satu codebase dan satu artefak build dapat dijalankan sebagai
development, test, maupun production hanya dengan mengganti environment.
"""
from __future__ import annotations

import os
import tempfile
from dataclasses import dataclass

APP_ENVS = ("development", "test", "production")
LOG_LEVELS = ("debug", "info", "warning", "error", "critical")


class ConfigError(ValueError):
    """Nilai environment variable tidak valid."""


@dataclass(frozen=True)
class Config:
    app_env: str
    host: str
    port: int
    data_file: str
    seed_file: str
    public_dir: str
    log_level: str
    token_ttl_seconds: int
    max_content_length: int
    api_base: str

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"


def _text(env, key: str, default: str) -> str:
    value = env.get(key)
    if value is None or not value.strip():
        return default
    return value.strip()


def _integer(env, key: str, default: int, *, minimum: int, maximum: int) -> int:
    raw = env.get(key)
    if raw is None or not raw.strip():
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise ConfigError(f"{key} harus berupa bilangan bulat, bukan {raw!r}") from exc
    if not minimum <= value <= maximum:
        raise ConfigError(f"{key} harus di antara {minimum} dan {maximum}, bukan {value}")
    return value


def _choice(env, key: str, default: str, allowed: tuple[str, ...]) -> str:
    value = _text(env, key, default).lower()
    if value not in allowed:
        raise ConfigError(f"{key} harus salah satu dari {allowed}, bukan {value!r}")
    return value


def load_config(environ: dict[str, str] | None = None, base_dir: str | None = None) -> Config:
    """Bangun konfigurasi dari environment.

    ``environ`` dan ``base_dir`` dapat diisi pada unit test agar tidak
    bergantung pada environment proses atau lokasi file.
    """
    env = os.environ if environ is None else environ
    root = base_dir or os.path.dirname(os.path.abspath(__file__))

    app_env = _choice(env, "APP_ENV", "development", APP_ENVS)
    port = _integer(env, "PORT", 5000, minimum=1, maximum=65535)
    token_ttl = _integer(
        env, "EVENTKITA_TOKEN_TTL_SECONDS", 3600, minimum=60, maximum=86400
    )
    max_body = _integer(
        env, "EVENTKITA_MAX_CONTENT_LENGTH", 1_000_000, minimum=1024,
        maximum=20_000_000,
    )

    api_base = _text(env, "EVENTKITA_API_BASE", "/api")
    if not api_base.startswith("/") or api_base.endswith("/"):
        raise ConfigError(
            "EVENTKITA_API_BASE harus berupa path yang diawali '/' dan tanpa '/' "
            f"di akhir, bukan {api_base!r}"
        )

    data_file = _text(
        env,
        "EVENTKITA_DATA_FILE",
        os.path.join(tempfile.gettempdir(), f"eventkita-{app_env}.json"),
    )

    return Config(
        app_env=app_env,
        host=_text(env, "EVENTKITA_HOST", "0.0.0.0"),
        port=port,
        data_file=data_file,
        seed_file=_text(env, "EVENTKITA_SEED_FILE", os.path.join(root, "data.json")),
        public_dir=_text(env, "EVENTKITA_PUBLIC_DIR", os.path.join(root, "public")),
        log_level=_choice(env, "EVENTKITA_LOG_LEVEL", "info", LOG_LEVELS).upper(),
        token_ttl_seconds=token_ttl,
        max_content_length=max_body,
        api_base=api_base,
    )
