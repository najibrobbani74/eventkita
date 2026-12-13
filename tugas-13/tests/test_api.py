import importlib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("EVENTKITA_DATA_FILE", str(tmp_path / "data.json"))
    monkeypatch.setenv("EVENTKITA_SEED_FILE", str(ROOT / "data.json"))
    monkeypatch.setenv("EVENTKITA_API_BASE", "/v1")
    import app as app_module

    importlib.reload(app_module)
    return app_module.app.test_client()


def test_health_reports_environment(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["status"] == "ok"
    assert payload["env"] == "test"
    assert payload["events"] > 0


def test_events_endpoint_serves_seed_data(client):
    response = client.get("/api/events")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["total"] > 0
    assert {"id", "title", "quota", "remaining"} <= payload["data"][0].keys()


def test_runtime_config_comes_from_environment(client):
    response = client.get("/js/runtime-config.js")
    assert response.status_code == 200
    assert 'apiBase":"/v1"' in response.get_data(as_text=True)
    assert 'appEnv":"test"' in response.get_data(as_text=True)


def test_frontend_is_served_from_same_origin(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "EventKita" in response.get_data(as_text=True)
