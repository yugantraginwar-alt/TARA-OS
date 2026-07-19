from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.reminder import ReminderCreate, ReminderUpdate, ReminderSchema
from app.services.reminder_service import reminder_service

router = APIRouter(prefix="/reminders", tags=["Alarm Scheduler"])

@router.get("", response_model=List[ReminderSchema])
def get_all_scheduler_alarms(db: Session = Depends(get_db)):
    """
    List all calendar reminder alarms.
    """
    return reminder_service.get_reminders(db)

@router.post("", response_model=ReminderSchema, status_code=status.HTTP_201_CREATED)
def create_scheduler_alarm(request: ReminderCreate, db: Session = Depends(get_db)):
    """
    Configure a new reminder alert threshold.
    """
    return reminder_service.create_reminder(db, request)

@router.put("/{reminder_id}", response_model=ReminderSchema)
def update_scheduler_alarm(reminder_id: str, request: ReminderUpdate, db: Session = Depends(get_db)):
    """
    Update alarm fields (e.g. toggle completion trigger checkboxes).
    """
    rem = reminder_service.update_reminder(db, reminder_id, request)
    if not rem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder '{reminder_id}' not found."
        )
    return rem

@router.delete("/{reminder_id}", status_code=status.HTTP_200_OK)
def delete_scheduler_alarm(reminder_id: str, db: Session = Depends(get_db)):
    """
    Remove an alarm from the scheduler queue.
    """
    rem = reminder_service.delete_reminder(db, reminder_id)
    if not rem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder '{reminder_id}' not found."
        )
    return {"status": "deleted", "id": reminder_id}
