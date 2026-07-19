def test_profile_endpoints(client):
    # 1. Fetch default profile (it should have been seeded)
    res = client.get("/profile")
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Alexander Mercer"
    assert data["email"] == "alex.mercer@tara-assistant.ai"

    # 2. Update profile
    update_payload = {
        "name": "Alex M.",
        "bio": "Senior AI Developer"
    }
    put_res = client.put("/profile", json=update_payload)
    assert put_res.status_code == 200
    put_data = put_res.json()
    assert put_data["name"] == "Alex M."
    assert put_data["bio"] == "Senior AI Developer"
    assert put_data["email"] == "alex.mercer@tara-assistant.ai"  # should remain unchanged

    # 3. Fetch again to verify persistence
    get_again = client.get("/profile")
    assert get_again.status_code == 200
    get_again_data = get_again.json()
    assert get_again_data["name"] == "Alex M."
