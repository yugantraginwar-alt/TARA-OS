import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from loguru import logger
from app.models.task import Task
from app.repositories.task_repository import task_repo
from app.schemas.task import TaskCreate, TaskUpdate

class TaskService:
    def __init__(self):
        pass

    def get_tasks(self, db: Session) -> List[Task]:
        logger.info("Listing all Kanban tasks.")
        return task_repo.get_multi(db, limit=200)

    def create_task(self, db: Session, task_in: TaskCreate) -> Task:
        task_id = f"task-{uuid.uuid4().hex[:8]}"
        logger.info(f"Creating task '{task_in.title}' with ID: {task_id}")
        
        # Convert tags list into comma-separated string for SQLite
        tags_str = ",".join(task_in.tags) if task_in.tags else ""
        
        data = {
            "id": task_id,
            "title": task_in.title,
            "description": task_in.description,
            "priority": task_in.priority,
            "tags": tags_str,
            "dueDate": task_in.dueDate,
            "status": "todo",
            "category": task_in.category,
            "recurring": task_in.recurring,
            "recurrence_pattern": task_in.recurrence_pattern,
        }
        return task_repo.create(db, obj_in_data=data)

    def update_task(self, db: Session, id: str, task_in: TaskUpdate) -> Optional[Task]:
        logger.info(f"Updating task status/fields for ID: {id}")
        task = task_repo.get(db, id=id)
        if not task:
            logger.warning(f"Task {id} not found.")
            return None

        update_data = task_in.model_dump(exclude_unset=True)
        # Parse tags list to string if provided
        if "tags" in update_data and update_data["tags"] is not None:
            update_data["tags"] = ",".join(update_data["tags"])

        return task_repo.update(db, db_obj=task, obj_in_data=update_data)

    def delete_task(self, db: Session, id: str) -> Optional[Task]:
        logger.info(f"Deleting task ID: {id}")
        return task_repo.remove(db, id=id)

task_service = TaskService()

