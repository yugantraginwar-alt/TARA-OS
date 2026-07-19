import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from loguru import logger
from app.models.reminder import Reminder
from app.repositories.reminder_repository import reminder_repo
from app.schemas.reminder import ReminderCreate, ReminderUpdate
from app.services.scheduler import scheduler_service

class ReminderService:
    def __init__(self):
        pass

    def get_reminders(self, db: Session) -> List[Reminder]:
        logger.info("Listing all scheduled alarms.")
        return reminder_repo.get_multi(db, limit=200)

    def create_reminder(self, db: Session, reminder_in: ReminderCreate) -> Reminder:
        rem_id = f"rem-{uuid.uuid4().hex[:8]}"
        logger.info(f"Setting reminder alarm '{reminder_in.title}' with ID: {rem_id}")
        data = {
            "id": rem_id,
            "title": reminder_in.title,
            "dueDate": reminder_in.dueDate,
            "completed": False,
            "recurrence": reminder_in.recurrence,
            "category": reminder_in.category,
            "status": reminder_in.status,
            "message": reminder_in.message
        }
        reminder = reminder_repo.create(db, obj_in_data=data)
        
        # Schedule background job for this reminder
        try:
            scheduler_service.schedule_reminder_job(db, reminder)
        except Exception as e:
            logger.error(f"Failed to schedule reminder job: {e}")

        return reminder

    def update_reminder(self, db: Session, id: str, reminder_in: ReminderUpdate) -> Optional[Reminder]:
        logger.info(f"Updating alarm fields for ID: {id}")
        reminder = reminder_repo.get(db, id=id)
        if not reminder:
            logger.warning(f"Reminder {id} not found.")
            return None
        
        update_data = reminder_in.model_dump(exclude_unset=True)
        updated_reminder = reminder_repo.update(db, db_obj=reminder, obj_in_data=update_data)
        
        # If dueDate or recurrence changed, reschedule the job
        if "dueDate" in update_data or "recurrence" in update_data:
            try:
                scheduler_service.schedule_reminder_job(db, updated_reminder)
            except Exception as e:
                logger.error(f"Failed to reschedule reminder job: {e}")

        return updated_reminder

    def delete_reminder(self, db: Session, id: str) -> Optional[Reminder]:
        logger.info(f"Clearing alarm ID: {id}")
        return reminder_repo.remove(db, id=id)

reminder_service = ReminderService()

