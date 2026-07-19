import pytest
from app.llm import provider_factory

def test_full_agent_integration_flow(client, db_session):
    # 1. Start the wake word engine settings
    config_res = client.patch("/wakeword/config", json={"enabled": True, "sensitivity": 0.7})
    assert config_res.status_code == 200

    # 2. Simulate wake word trigger event
    trigger_res = client.post("/wakeword/trigger")
    assert trigger_res.status_code == 200
    trigger_data = trigger_res.json()
    assert trigger_data["status"] == "detected"
    session_id = trigger_data["session_id"]
    assert session_id is not None


    # 3. Verify Ollama LLM provider instance is registered
    llm_provider = provider_factory.get_provider()
    assert llm_provider is not None

    # 4. Perform mock live audio transcription interaction
    # Send a small mock WAV audio byte stream representing microphone capture
    mock_wav = b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x40\x1f\x00\x00\x40\x1f\x00\x00\x01\x00\x08\x00data\x00\x00\x00\x00"
    files = {"file": ("mic.wav", mock_wav, "audio/wav")}
    
    live_res = client.post(
        "/voice/live",
        data={"session_id": session_id},
        files=files
    )
    # The endpoint returns successfully (falls back cleanly or completes transcription)
    assert live_res.status_code == 200
    res_data = live_res.json()
    assert "transcription" in res_data
    assert "response" in res_data
    assert "audio_url" in res_data
