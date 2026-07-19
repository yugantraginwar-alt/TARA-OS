from datetime import datetime, timedelta
import pytest
from app.models.task import Task
from app.models.reminder import Reminder
from app.models.automation_rule import AutomationRule
from app.models.scheduled_job import ScheduledJob
from app.models.execution_log import ExecutionLog

def test_task_crud_extended(client):
    # 1. Create a task with recurrence and category
    new_task = {
        "title": "Clean codebase refactoring",
        "description": "Refactor automation logic structure",
        "priority": "medium",
        "tags": ["Refactor", "Phase6"],
        "dueDate": "2026-07-20",
        "category": "Maintenance",
        "recurring": True,
        "recurrence_pattern": "weekly"
    }
    res = client.post("/tasks", json=new_task)
    assert res.status_code == 201
    data = res.json()
    task_id = data["id"]
    assert data["category"] == "Maintenance"
    assert data["recurring"] is True
    assert data["recurrence_pattern"] == "weekly"

    # 2. Patch update task fields
    patch_payload = {
        "category": "DevOps",
        "status": "in_progress"
    }
    patch_res = client.patch(f"/tasks/{task_id}", json=patch_payload)
    assert patch_res.status_code == 200
    patched_data = patch_res.json()
    assert patched_data["category"] == "DevOps"
    assert patched_data["status"] == "in_progress"

    # 3. Clean up
    del_res = client.delete(f"/tasks/{task_id}")
    assert del_res.status_code == 200

def test_reminder_scheduling_and_crud(client):
    # 1. Create a recurring reminder
    new_reminder = {
        "title": "Drink water",
        "dueDate": (datetime.utcnow() + timedelta(minutes=5)).isoformat() + "Z",
        "recurrence": "daily",
        "category": "Health",
        "status": "pending",
        "message": "Stay hydrated during engineering tasks"
    }
    res = client.post("/reminders", json=new_reminder)
    assert res.status_code in [200, 201]

    data = res.json()
    rem_id = data["id"]
    assert data["recurrence"] == "daily"
    assert data["category"] == "Health"
    assert data["status"] == "pending"

    # Clean up
    client.delete(f"/reminders/{rem_id}")

def test_automation_rules_crud_and_logs(client):
    # 1. Get initial rules list
    res = client.get("/automation/rules")
    assert res.status_code == 200
    initial_count = len(res.json())

    # 2. Create rule
    new_rule = {
        "title": "Greet user on bootup",
        "trigger_type": "system_start",
        "action_type": "greet_user",
        "action_value": "TARA Automation Engine online, boss.",
        "active": True
    }
    post_res = client.post("/automation/rules", json=new_rule)
    assert post_res.status_code == 201
    rule_data = post_res.json()
    rule_id = rule_data["id"]
    assert rule_data["title"] == "Greet user on bootup"

    # 3. Toggle/Update rule
    put_res = client.put(f"/automation/rules/{rule_id}", json={"active": False})
    assert put_res.status_code == 200
    assert put_res.json()["active"] is False

    # 4. Get logs
    logs_res = client.get("/automation/logs")
    assert logs_res.status_code == 200
    assert isinstance(logs_res.json(), list)

    # 5. Delete rule
    del_res = client.delete(f"/automation/rules/{rule_id}")
    assert del_res.status_code == 200
