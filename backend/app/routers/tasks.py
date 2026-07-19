from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.task import TaskCreate, TaskUpdate, TaskSchema
from app.services.task_service import task_service

router = APIRouter(prefix="/tasks", tags=["Task Pipeline"])

@router.get("", response_model=List[TaskSchema])
def get_all_pipeline_tasks(db: Session = Depends(get_db)):
    """
    List all tasks on the Kanban board.
    """
    return task_service.get_tasks(db)

@router.post("", response_model=TaskSchema, status_code=status.HTTP_201_CREATED)
def create_pipeline_task(request: TaskCreate, db: Session = Depends(get_db)):
    """
    Append a new goal to the Kanban todo queue.
    """
    return task_service.create_task(db, request)

@router.put("/{task_id}", response_model=TaskSchema)
def update_pipeline_task(task_id: str, request: TaskUpdate, db: Session = Depends(get_db)):
    """
    Update task details (e.g. priority, status column drop events).
    """
    task = task_service.update_task(db, task_id, request)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found."
        )
    return task

@router.patch("/{task_id}", response_model=TaskSchema)
def patch_pipeline_task(task_id: str, request: TaskUpdate, db: Session = Depends(get_db)):
    """
    Partially update task details.
    """
    task = task_service.update_task(db, task_id, request)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found."
        )
    return task


@router.delete("/{task_id}", status_code=status.HTTP_200_OK)
def delete_pipeline_task(task_id: str, db: Session = Depends(get_db)):
    """
    Remove a task from the board databases.
    """
    task = task_service.delete_task(db, task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found."
        )
    return {"status": "deleted", "id": task_id}
