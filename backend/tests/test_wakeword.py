import pytest
from app.models.wakeword import WakeWordSettings, WakeWordSession, ListenerStatus

def test_wakeword_status_default(client):
    # 1. Fetch default wake word configs
    res = client.get("/wakeword/status")
    assert res.status_code == 200
    data = res.json()
    assert "enabled" in data
    assert data["wake_phrase"] == "Hey TARA"
    assert data["sensitivity"] == 0.5

def test_wakeword_lifecycle_and_toggles(client):
    # 1. Toggle engine configs to enabled
    res = client.patch("/wakeword/config", json={"enabled": True, "sensitivity": 0.8, "wake_phrase": "Listen TARA"})
    assert res.status_code == 200
    data = res.json()
    assert data["enabled"] is True
    assert data["sensitivity"] == 0.8
    assert data["wake_phrase"] == "Listen TARA"

    # 2. Check engine status reflects active listening
    status_res = client.get("/wakeword/status")
    assert status_res.status_code == 200
    status_data = status_res.json()
    assert status_data["status"] == "listening"

    # 3. Stop listener
    stop_res = client.post("/wakeword/stop")
    assert stop_res.status_code == 200
    assert stop_res.json()["status"] == "stopped"

    # 4. Turn config back to disabled default
    client.patch("/wakeword/config", json={"enabled": False, "wake_phrase": "Hey TARA", "sensitivity": 0.5})

def test_wakeword_session_trigger_simulation(client):
    # 1. First enable engine config so it is active
    client.patch("/wakeword/config", json={"enabled": True})

    # 2. Post trigger simulated detection event
    trigger_res = client.post("/wakeword/trigger")
    assert trigger_res.status_code == 200
    trigger_data = trigger_res.json()
    assert trigger_data["status"] in ["detected", "ignored"]
    assert trigger_data["wake_phrase"] == "Hey TARA"

    # 3. Clean up config
    client.patch("/wakeword/config", json={"enabled": False})
