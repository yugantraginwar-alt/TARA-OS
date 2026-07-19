def test_task_pipeline_crud(client):
    # 1. Create task
    task_payload = {
        "title": "Build database migrations",
        "description": "Write alembic scripts",
        "priority": "high",
        "tags": ["DB", "Backend"],
        "dueDate": "2026-07-20"
    }
    response = client.post("/tasks", json=task_payload)
    assert response.status_code == 201
    task_data = response.json()
    assert "id" in task_data
    assert task_data["title"] == "Build database migrations"
    assert task_data["status"] == "todo"
    task_id = task_data["id"]

    # 2. Update status to 'in_progress'
    update_response = client.put(f"/tasks/{task_id}", json={"status": "in_progress"})
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "in_progress"

    # 3. Read tasks list
    list_response = client.get("/tasks")
    assert list_response.status_code == 200
    assert len(list_response.json()) >= 1
