from pathlib import Path

import pytest

from config import ConfigError, load_config

ROOT = Path(__file__).resolve().parents[1]


def test_defaults_are_development():
    cfg = load_config({}, base_dir=str(ROOT))
    assert cfg.app_env == "development"
    assert cfg.port == 5000
    assert cfg.api_base == "/api"
    assert cfg.is_development and not cfg.is_production
    assert cfg.data_file.endswith("eventkita-development.json")
    assert cfg.public_dir == str(ROOT / "public")


def test_environment_overrides():
    cfg = load_config(
        {
            "APP_ENV": "production",
            "PORT": "8080",
            "EVENTKITA_DATA_FILE": "/var/lib/eventkita/data.json",
            "EVENTKITA_API_BASE": "/v1",
            "EVENTKITA_LOG_LEVEL": "warning",
            "EVENTKITA_TOKEN_TTL_SECONDS": "600",
            "EVENTKITA_MAX_CONTENT_LENGTH": "2048",
        },
        base_dir=str(ROOT),
    )
    assert cfg.app_env == "production" and cfg.is_production
    assert cfg.port == 8080
    assert cfg.data_file == "/var/lib/eventkita/data.json"
    assert cfg.api_base == "/v1"
    assert cfg.log_level == "WARNING"
    assert cfg.token_ttl_seconds == 600
    assert cfg.max_content_length == 2048


@pytest.mark.parametrize(
    ("key", "value"),
    [
        ("APP_ENV", "staging"),
        ("PORT", "0"),
        ("PORT", "70000"),
        ("PORT", "abc"),
        ("EVENTKITA_API_BASE", "api"),
        ("EVENTKITA_API_BASE", "/api/"),
        ("EVENTKITA_LOG_LEVEL", "verbose"),
        ("EVENTKITA_TOKEN_TTL_SECONDS", "10"),
        ("EVENTKITA_MAX_CONTENT_LENGTH", "10"),
    ],
)
def test_invalid_configuration_fails_fast(key, value):
    with pytest.raises(ConfigError):
        load_config({key: value}, base_dir=str(ROOT))
