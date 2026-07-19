from app.routers.health import router as health_router
from app.routers.chat import router as chat_router
from app.routers.voice import router as voice_router
from app.routers.memory import router as memory_router
from app.routers.tasks import router as tasks_router
from app.routers.reminders import router as reminders_router
from app.routers.websocket import router as websocket_router

# Export them explicitly if needed, or import directly.
# In main.py, we imported: from app.routers import health, chat...
# Let's align main.py imports or export them nicely.
# If we export them as variables, in main.py we can do:
# app.include_router(health_router)
# Let's make sure the namespaces are clean.
