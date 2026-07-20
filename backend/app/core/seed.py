from sqlalchemy.orm import Session
from app.models.profile import UserProfile
from app.models.task import Task
from app.models.reminder import Reminder
from app.models.memory import Memory
from app.models.conversation import Conversation, Message
from loguru import logger
from datetime import datetime

def seed_db(db: Session):
    """
    Populates SQLite database tables with initial system configurations and demo logs
    if they are empty on startup.
    """
    try:
        # Check if profile already exists
        profile = db.query(UserProfile).first()
        if profile:
            if profile.name != "Yugant" or not profile.coding_languages:
                logger.info("Migrating existing profile to Yugant's profile.")
                profile.name = "Yugant"
                profile.email = "yugant@tara-assistant.ai"
                profile.avatar = "Y"
                profile.bio = (
                    "My name is Yugant. I enjoy building real AI systems and software from scratch. "
                    "I like solving difficult technical problems and creating products that have real-world impact.\n\n"
                    "When I become stressed, frustrated, or confused, don't only answer technically. "
                    "Understand the situation first, encourage me naturally, then help me solve the problem step by step.\n\n"
                    "Celebrate genuine achievements, keep me accountable to my long-term goals, and help me stay disciplined.\n\n"
                    "Treat me like a trusted teammate—not like a generic chatbot."
                )
                profile.preferred_language = "Hinglish"
                profile.coding_languages = "Python, TypeScript, JavaScript, C, C++, SQL, HTML, CSS"
                profile.current_projects = "TARA AI Assistant, AI Operating System, SaaS Development"
                profile.location = "Nagpur, Maharashtra, India"
                profile.interests = "Artificial Intelligence, Cyber Security, Software Development, Entrepreneurship, Cinematography, Video Editing"
                profile.goals = "Build a production-ready AI operating system, launch a successful SaaS business, become an AI engineer, create impactful products."
                profile.frequently_used_apps = "VS Code, Chrome, GitHub, Ollama, Docker, Postman, Figma"
                db.commit()
            logger.info("Database tables already populated. Skipping initialization seeding.")
            return

        logger.info("Database empty. Commencing telemetry auto-seeding...")

        # 1. Create Default Profile
        default_profile = UserProfile(
            id=1,
            name="Yugant",
            email="yugant@tara-assistant.ai",
            bio=(
                "My name is Yugant. I enjoy building real AI systems and software from scratch. "
                "I like solving difficult technical problems and creating products that have real-world impact.\n\n"
                "When I become stressed, frustrated, or confused, don't only answer technically. "
                "Understand the situation first, encourage me naturally, then help me solve the problem step by step.\n\n"
                "Celebrate genuine achievements, keep me accountable to my long-term goals, and help me stay disciplined.\n\n"
                "Treat me like a trusted teammate—not like a generic chatbot."
            ),
            avatar="Y",
            preferred_language="Hinglish",
            coding_languages="Python, TypeScript, JavaScript, C, C++, SQL, HTML, CSS",
            current_projects="TARA AI Assistant, AI Operating System, SaaS Development",
            location="Nagpur, Maharashtra, India",
            interests="Artificial Intelligence, Cyber Security, Software Development, Entrepreneurship, Cinematography, Video Editing",
            goals="Build a production-ready AI operating system, launch a successful SaaS business, become an AI engineer, create impactful products.",
            frequently_used_apps="VS Code, Chrome, GitHub, Ollama, Docker, Postman, Figma"
        )
        db.add(default_profile)

        # 2. Seed Tasks
        tasks = [
            Task(
                id="task-1",
                title="Integrate SQLite DB Layer",
                description="Write Prisma schemas and set up migrations for core entities: chats, settings, tasks, and memories.",
                priority="high",
                tags="Backend,Database",
                dueDate="2026-07-25",
                status="todo"
            ),
            Task(
                id="task-2",
                title="Set up Whisper STT Service",
                description="Configure local Whisper API client in backend and create file buffer handler for real-time audio streams.",
                priority="high",
                tags="Backend,AI,Audio",
                dueDate="2026-07-28",
                status="todo"
            ),
            Task(
                id="task-3",
                title="Develop Glassmorphic Layout",
                description="Build premium responsive layout with collapsible sidebar and blur panels for futuristic visual design.",
                priority="medium",
                tags="Frontend,Design",
                dueDate="2026-07-19",
                status="in_progress"
            ),
            Task(
                id="task-4",
                title="Set up Zustand Store",
                description="Initialize client-side global state management to handle theme switches, active views, and mock data bindings.",
                priority="high",
                tags="Frontend,State",
                dueDate="2026-07-18",
                status="in_progress"
            ),
            Task(
                id="task-5",
                title="Setup Project Repository",
                description="Initialize empty folders, set up tsconfig, tailwind postcss plugin, and initial folder architecture.",
                priority="low",
                tags="DevOps",
                dueDate="2026-07-17",
                status="completed"
            )
        ]
        for t in tasks:
            db.add(t)

        # 3. Seed Reminders
        reminders = [
            Reminder(
                id="rem-1",
                title="Sync with Design Team on TARA Logo",
                dueDate="2026-07-18T10:00:00",
                completed=False
            ),
            Reminder(
                id="rem-2",
                title="Review Ollama Local Model Benchmarks",
                dueDate="2026-07-18T14:30:00",
                completed=False
            ),
            Reminder(
                id="rem-3",
                title="Check Kokoro TTS Pronunciation Dictionaries",
                dueDate="2026-07-19T09:00:00",
                completed=False
            ),
            Reminder(
                id="rem-4",
                title="Submit Phase 1 Frontend Artifacts",
                dueDate="2026-07-17T23:59:00",
                completed=True
            )
        ]
        for r in reminders:
            db.add(r)

        # 4. Seed Memories
        memories = [
            Memory(
                id="mem-1",
                title="Default Coding Preference",
                text="Prefers TypeScript, React, and modular architecture. Avoids messy helper scripts. Always enforces strict typing.",
                category="Preference",
                pinned=True,
                date="2 hours ago"
            ),
            Memory(
                id="mem-2",
                title="Project Apollo Details",
                text="Apollo is a client workflow tool being developed internally. Connects Ollama agents with local files via custom plugins.",
                category="Project",
                pinned=True,
                date="Yesterday"
            ),
            Memory(
                id="mem-3",
                title="Daily Office Coffee Routine",
                text="Takes filter coffee with double milk, no sugar, strictly before 9:30 AM. TARA auto-drafts coffee orders.",
                category="Preference",
                pinned=False,
                date="3 days ago"
            ),
            Memory(
                id="mem-4",
                title="Whisper Server Port Address",
                text="Local speech-to-text container running on port 8090. Need to update default API URL constants later.",
                category="Note",
                pinned=False,
                date="4 days ago"
            )
        ]
        for m in memories:
            db.add(m)

        # 5. Seed Conversations & Messages
        chat_session = Conversation(
            id="chat-1",
            title="Quantum Physics Explanation",
            category="Research",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(chat_session)

        msg_1 = Message(
            id="msg-1-1",
            conversation_id="chat-1",
            sender="user",
            text="Can you explain quantum entanglement in simple terms, with a code analogy?",
            timestamp="10 mins ago"
        )
        msg_2 = Message(
            id="msg-1-2",
            conversation_id="chat-1",
            sender="tara",
            text="Quantum entanglement is a phenomenon where two or more particles become connected in such a way that the state of one instantly influences the state of the other, no matter how far apart they are. \n\nThink of it as two instances of a synchronized state store (like **Zustand** or **Redux**) running on two completely separate servers, yet updating instantly in absolute unison without any API latency:\n\n```typescript\n// A conceptual representation of Entangled State\ninterface EntangledParticle {\n  id: string;\n  spin: 'up' | 'down';\n}\n\nclass QuantumChannel {\n  private particles: EntangledParticle[] = [];\n\n  entangle(p1: EntangledParticle, p2: EntangledParticle) {\n    // Bound together by cosmic event listener\n    this.particles = [p1, p2];\n  }\n\n  measure(particleId: string, newSpin: 'up' | 'down') {\n    this.particles.forEach(p => {\n      // The instant measurement of one dictates the state of the other\n      p.spin = p.id === particleId ? newSpin : (newSpin === 'up' ? 'down' : 'up');\n    });\n    console.log('Wavefunction collapsed. Entangled states updated instantly.');\n  }\n}\n```\nIt's as if Einstein's 'spooky action at a distance' is just a direct, hardware-level shared pointer in the fabric of space-time!",
            timestamp="9 mins ago"
        )
        db.add(msg_1)
        db.add(msg_2)

        db.commit()
        logger.info("Telemetry seeding completed successfully. SQLite tables initialized.")
    except Exception as err:
        db.rollback()
        logger.error(f"Critical error during database seeding: {err}")
