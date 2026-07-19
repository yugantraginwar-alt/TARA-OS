def test_memory_endpoints(client):
    # 1. Fetch default memories (seeded)
    res = client.get("/memory")
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    assert any(m["title"] == "Default Coding Preference" for m in data)

    # 2. Add a new memory fact
    new_memory = {
        "title": "Favorite Framework",
        "text": "User loves Next.js and Tailwind CSS.",
        "category": "Preference",
        "pinned": True
    }
    post_res = client.post("/memory", json=new_memory)
    assert post_res.status_code == 201
    post_data = post_res.json()
    memory_id = post_data["id"]
    assert post_data["title"] == "Favorite Framework"
    assert post_data["pinned"] is True

    # 3. Update/Edit memory fact
    update_payload = {
        "text": "User loves Next.js and custom CSS instead of Tailwind.",
        "pinned": False
    }
    put_res = client.put(f"/memory/{memory_id}", json=update_payload)
    assert put_res.status_code == 200
    put_data = put_res.json()
    assert put_data["text"] == "User loves Next.js and custom CSS instead of Tailwind."
    assert put_data["pinned"] is False
    assert put_data["title"] == "Favorite Framework" # unchanged

    # 4. Delete the memory fact
    del_res = client.delete(f"/memory/{memory_id}")
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "purged"

    # 5. Fetch again to verify deletion
    get_again = client.get("/memory")
    assert get_again.status_code == 200
    assert not any(m["id"] == memory_id for m in get_again.json())
