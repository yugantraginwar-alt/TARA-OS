import asyncio
import uuid
from datetime import datetime, timedelta
from loguru import logger
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.websocket_manager import manager as ws_manager
from app.models.task import Task
from app.models.reminder import Reminder
from app.models.automation_rule import AutomationRule
from app.models.scheduled_job import ScheduledJob
from app.models.execution_log import ExecutionLog

class SchedulerService:
    """
    Background Cron & Alarm Scheduler Service.
    Monitors alarms, updates database states, evaluates IF-THEN rules,
    and broadcasts events dynamically to connected client pools.
    """
    def __init__(self):
        self._running = False
        self._task = None

    def start(self):
        if not self._running:
            self._running = True
            self._task = asyncio.create_task(self._loop())
            logger.info("Background Scheduler Service has started.")

    def stop(self):
        self._running = False
        if self._task:
            self._task.cancel()
            logger.info("Background Scheduler Service has stopped.")

    async def _loop(self):
        # Allow server to startup fully before executing first check
        await asyncio.sleep(5)
        while self._running:
            try:
                db: Session = SessionLocal()
                try:
                    await self._check_pending_jobs(db)
                    await self._evaluate_automation_rules(db)
                finally:
                    db.close()
            except Exception as e:
                logger.error(f"Error inside scheduler run loop: {e}")
            await asyncio.sleep(10)  # Check every 10 seconds

    async def _check_pending_jobs(self, db: Session):
        now = datetime.utcnow()
        # Find all pending scheduled jobs that are due
        jobs = db.query(ScheduledJob).filter(
            ScheduledJob.status == "pending",
            ScheduledJob.run_at <= now
        ).all()

        for job in jobs:
            logger.info(f"Executing scheduled job: {job.name} (Type: {job.job_type})")
            job.status = "executing"
            db.commit()

            success = False
            message = ""

            try:
                if job.job_type == "reminder":
                    success, message = await self._execute_reminder(db, job.target_id)
                else:
                    success, message = True, f"Executed custom job '{job.name}'"

                # Handle recurrence rescheduling
                if success and job.recurrence and job.recurrence != "one-time":
                    next_run = self._calculate_next_run(job.run_at, job.recurrence)
                    new_job = ScheduledJob(
                        id=str(uuid.uuid4()),
                        name=job.name,
                        job_type=job.job_type,
                        run_at=next_run,
                        recurrence=job.recurrence,
                        target_id=job.target_id,
                        status="pending"
                    )
                    db.add(new_job)
                    logger.info(f"Rescheduled recurring job '{job.name}' for {next_run}")

                job.status = "finished" if success else "failed"
                db.commit()

            except Exception as ex:
                success = False
                message = f"Execution crash: {str(ex)}"
                job.status = "failed"
                db.commit()

            # Log execution details
            log = ExecutionLog(
                id=str(uuid.uuid4()),
                job_id=job.id,
                event_name=f"job_run_{job.job_type}",
                status="success" if success else "failure",
                message=message,
                timestamp=datetime.utcnow()
            )
            db.add(log)
            db.commit()

    async def _execute_reminder(self, db: Session, reminder_id: str) -> tuple[bool, str]:
        reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
        if not reminder:
            return False, f"Reminder '{reminder_id}' not found in database."

        # Mark reminder status
        reminder.completed = True
        reminder.status = "completed"
        db.commit()

        # Broadcast event via websocket
        payload = {
            "type": "reminder_trigger",
            "id": reminder.id,
            "title": reminder.title,
            "message": reminder.message or f"Reminder time reached: {reminder.title}",
            "category": reminder.category
        }
        await ws_manager.broadcast(payload)
        logger.info(f"Broadcasted trigger event for reminder: {reminder.title}")

        # Trigger Automation Rules that watch for "IF reminder time reached"
        await self._trigger_rules_by_type(db, "reminder_time", reminder.title)

        return True, f"Reminder '{reminder.title}' triggered successfully."

    async def _evaluate_automation_rules(self, db: Session):
        # Periodically run general rule checks, e.g., task overdue
        now_date_str = datetime.utcnow().strftime("%Y-%m-%d")
        
        # Look for overdue tasks
        overdue_tasks = db.query(Task).filter(
            Task.status != "completed",
            Task.dueDate < now_date_str,
            Task.priority != "high"  # only low/medium to mark urgent
        ).all()

        for task in overdue_tasks:
            # Trigger rules for overdue task
            logger.info(f"Found overdue task: {task.title} (Due: {task.dueDate})")
            # If the rules action modifies it, we execute that action
            await self._trigger_rules_by_type(db, "task_overdue", task.id)

    async def _trigger_rules_by_type(self, db: Session, trigger_type: str, context_value: str):
        rules = db.query(AutomationRule).filter(
            AutomationRule.trigger_type == trigger_type,
            AutomationRule.active == True
        ).all()

        for rule in rules:
            logger.info(f"Evaluating Active Rule: '{rule.title}'")
            success = False
            msg = ""
            
            try:
                if rule.action_type == "notification":
                    payload = {
                        "type": "notification_trigger",
                        "title": rule.title,
                        "message": rule.action_value or "Automation rule triggered alert."
                    }
                    await ws_manager.broadcast(payload)
                    success = True
                    msg = f"Broadcasted notification alert: {rule.action_value}"
                
                elif rule.action_type == "mark_urgent":
                    # context_value is the task_id
                    task = db.query(Task).filter(Task.id == context_value).first()
                    if task:
                        task.priority = "high"
                        db.commit()
                        success = True
                        msg = f"Marked task '{task.title}' as High Priority / Urgent."
                    else:
                        success = False
                        msg = f"Task ID {context_value} not found."
                
                elif rule.action_type == "greet_user":
                    payload = {
                        "type": "notification_trigger",
                        "title": "Welcome Back!",
                        "message": rule.action_value or "TARA Automation Engine Online."
                    }
                    await ws_manager.broadcast(payload)
                    success = True
                    msg = "User greeting broadcast sent."
                
                elif rule.action_type == "desktop_action":
                    # Architectural simulation or launch
                    msg = f"Desktop simulation run: {rule.action_value}"
                    success = True
                
                else:
                    success = True
                    msg = f"Custom action evaluated: {rule.action_type}"

            except Exception as e:
                success = False
                msg = f"Rule action evaluation failure: {e}"

            # Log rule execution
            log = ExecutionLog(
                id=str(uuid.uuid4()),
                rule_id=rule.id,
                event_name=f"rule_trigger_{trigger_type}",
                status="success" if success else "failure",
                message=f"Rule: {rule.title}. {msg}",
                timestamp=datetime.utcnow()
            )
            db.add(log)
            db.commit()

    def _calculate_next_run(self, base_time: datetime, recurrence: str) -> datetime:
        if recurrence == "daily":
            return base_time + timedelta(days=1)
        elif recurrence == "weekly":
            return base_time + timedelta(weeks=1)
        elif recurrence == "monthly":
            return base_time + timedelta(days=30)
        return base_time + timedelta(days=1)  # Default fallback

    # Helper method to queue new scheduler jobs dynamically
    def schedule_reminder_job(self, db: Session, reminder: Reminder):
        # Parse ISO datetime
        try:
            # support ISO format
            run_dt = datetime.fromisoformat(reminder.dueDate.replace("Z", "+00:00")).replace(tzinfo=None)
        except Exception:
            # fallback to naive or current time if unparseable
            run_dt = datetime.utcnow() + timedelta(minutes=1)

        # Check if job already exists
        existing = db.query(ScheduledJob).filter(
            ScheduledJob.target_id == reminder.id,
            ScheduledJob.job_type == "reminder"
        ).first()

        if existing:
            existing.run_at = run_dt
            existing.recurrence = reminder.recurrence
            existing.status = "pending"
        else:
            job = ScheduledJob(
                id=str(uuid.uuid4()),
                name=f"Alarm: {reminder.title}",
                job_type="reminder",
                run_at=run_dt,
                recurrence=reminder.recurrence,
                target_id=reminder.id,
                status="pending"
            )
            db.add(job)
        db.commit()

scheduler_service = SchedulerService()
