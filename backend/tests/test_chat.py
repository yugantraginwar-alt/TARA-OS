def test_chat_session_lifecycle(client):
    # 1. Create session
    response = client.post("/chat/sessions?title=TestSession&category=Coding")
    assert response.status_code == 201
    session_data = response.json()
    assert "id" in session_data
    assert session_data["title"] == "TestSession"
    session_id = session_data["id"]

    # 2. Send user query
    msg_response = client.post(
        f"/chat/sessions/{session_id}/message",
        json={"text": "Hello, laptop is slow"}
    )
    assert msg_response.status_code == 200
    msg_data = msg_response.json()
    assert msg_data["sender"] == "tara"
    # Verify mock Hinglish response keywords
    assert any(word in msg_data["text"] for word in ["check", "Task", "Manager", "slow", "TARA", "baje"])
