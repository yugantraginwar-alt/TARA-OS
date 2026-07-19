export interface Message {
  id: string;
  sender: 'user' | 'tara';
  text: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  category?: string;
  timestamp: string;
  pinned: boolean;
  messages: Message[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  tags: string[];
  dueDate: string;
  status: 'todo' | 'in_progress' | 'completed';
  category?: string;
  recurring?: boolean;
  recurrence_pattern?: string;
}

export interface Reminder {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  recurrence?: 'one-time' | 'daily' | 'weekly' | 'monthly';
  category?: string;
  status?: 'pending' | 'completed' | 'missed';
  message?: string;
}

export interface AutoRule {
  id: string;
  title: string;
  trigger_type: 'system_start' | 'reminder_time' | 'task_overdue';
  trigger_condition?: string;
  action_type: 'greet_user' | 'notification' | 'mark_urgent' | 'desktop_action';
  action_value?: string;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ExecutionLog {
  id: string;
  rule_id?: string;
  job_id?: string;
  event_name: string;
  status: 'success' | 'failure';
  message?: string;
  timestamp: string;
}


export interface Memory {
  id: string;
  title: string;
  text: string;
  category: 'Project' | 'Preference' | 'Note' | 'Goal' | 'Fact';
  pinned: boolean;
  date: string;
  importance_score?: number;
  source?: string;
  tags?: string;
  expires_at?: string | null;
  created_at?: string | null;
}

export interface UserProfile {
  id?: number;
  name: string;
  avatar: string;
  email: string;
  bio: string;
  preferred_language?: string;
  coding_languages?: string;
  current_projects?: string;
  location?: string;
  interests?: string;
  goals?: string;
  frequently_used_apps?: string;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}

// Initial Mock Data
export const mockProfile: UserProfile = {
  name: "Alexander Mercer",
  avatar: "AM", // Initials or SVG representation
  email: "alex.mercer@tara-assistant.ai",
  bio: "Lead Software Architect & AI Enthusiast. Building the next generation of autonomous workflows.",
};

export const mockChats: ChatSession[] = [
  {
    id: "chat-1",
    title: "Quantum Physics Explanation",
    category: "Research",
    timestamp: "10 mins ago",
    pinned: true,
    messages: [
      {
        id: "msg-1-1",
        sender: "user",
        text: "Can you explain quantum entanglement in simple terms, with a code analogy?",
        timestamp: "10 mins ago"
      },
      {
        id: "msg-1-2",
        sender: "tara",
        text: "Quantum entanglement is a phenomenon where two or more particles become connected in such a way that the state of one instantly influences the state of the other, no matter how far apart they are. \n\nThink of it as two instances of a synchronized state store (like **Zustand** or **Redux**) running on two completely separate servers, yet updating instantly in absolute unison without any API latency:\n\n```typescript\n// A conceptual representation of Entangled State\ninterface EntangledParticle {\n  id: string;\n  spin: 'up' | 'down';\n}\n\nclass QuantumChannel {\n  private particles: EntangledParticle[] = [];\n\n  entangle(p1: EntangledParticle, p2: EntangledParticle) {\n    // Bound together by cosmic event listener\n    this.particles = [p1, p2];\n  }\n\n  measure(particleId: string, newSpin: 'up' | 'down') {\n    this.particles.forEach(p => {\n      // The instant measurement of one dictates the state of the other\n      p.spin = p.id === particleId ? newSpin : (newSpin === 'up' ? 'down' : 'up');\n    });\n    console.log('Wavefunction collapsed. Entangled states updated instantly.');\n  }\n}\n```\nIt's as if Einstein's 'spooky action at a distance' is just a direct, hardware-level shared pointer in the fabric of space-time!",
        timestamp: "9 mins ago"
      }
    ]
  },
  {
    id: "chat-2",
    title: "Rust Memory Management",
    category: "Coding",
    timestamp: "2 hours ago",
    pinned: true,
    messages: [
      {
        id: "msg-2-1",
        sender: "user",
        text: "What makes Rust's borrow checker so unique compared to manual memory management or GC?",
        timestamp: "2 hours ago"
      },
      {
        id: "msg-2-2",
        sender: "tara",
        text: "Rust achieves **fearless concurrency** and automatic memory safety without a garbage collector by enforcing a strict set of compile-time rules:\n\n1. Every value has a single owner (variable).\n2. When the owner goes out of scope, the memory is instantly freed (RAII).\n3. You can have *either* multiple immutable references (`&T`) *or* exactly one mutable reference (`&mut T`) at any given time.\n\nThis prevents data races and double-free errors at compile time, eliminating an entire class of runtime bugs!",
        timestamp: "2 hours ago"
      }
    ]
  },
  {
    id: "chat-3",
    title: "Next.js App Router Prefetching",
    category: "Next.js",
    timestamp: "Yesterday",
    pinned: false,
    messages: [
      {
        id: "msg-3-1",
        sender: "user",
        text: "How does prefetching work in Next.js 15 App Router?",
        timestamp: "Yesterday"
      },
      {
        id: "msg-3-2",
        sender: "tara",
        text: "Next.js prefetches routes that contain the `<Link>` component when they enter the viewport. It loads the route layout and data in the background, making page transitions feel instantaneous. For dynamic routes, it prefetches up to the nearest loading boundary and caches it.",
        timestamp: "Yesterday"
      }
    ]
  },
  {
    id: "chat-4",
    title: "Smart Home Automation Rules",
    category: "Smart Home",
    timestamp: "3 days ago",
    pinned: false,
    messages: [
      {
        id: "msg-4-1",
        sender: "user",
        text: "Let's create rules for TARA's automated smart home engine.",
        timestamp: "3 days ago"
      },
      {
        id: "msg-4-2",
        sender: "tara",
        text: "I can trigger scripts when you leave the house or join meetings. For instance, shutting down lights when your webcam goes active. I will hook this into the SQLite db and cron scheduler once the backend goes live.",
        timestamp: "3 days ago"
      }
    ]
  }
];

export const mockTasks: Task[] = [
  {
    id: "task-1",
    title: "Integrate SQLite DB Layer",
    description: "Write Prisma schemas and set up migrations for core entities: chats, settings, tasks, and memories.",
    priority: "high",
    tags: ["Backend", "Database"],
    dueDate: "2026-07-25",
    status: "todo"
  },
  {
    id: "task-2",
    title: "Set up Whisper STT Service",
    description: "Configure local Whisper API client in backend and create file buffer handler for real-time audio streams.",
    priority: "high",
    tags: ["Backend", "AI", "Audio"],
    dueDate: "2026-07-28",
    status: "todo"
  },
  {
    id: "task-3",
    title: "Develop Glassmorphic Layout",
    description: "Build premium responsive layout with collapsible sidebar and blur panels for futuristic visual design.",
    priority: "medium",
    tags: ["Frontend", "Design"],
    dueDate: "2026-07-19",
    status: "in_progress"
  },
  {
    id: "task-4",
    title: "Set up Zustand Store",
    description: "Initialize client-side global state management to handle theme switches, active views, and mock data bindings.",
    priority: "high",
    tags: ["Frontend", "State"],
    dueDate: "2026-07-18",
    status: "in_progress"
  },
  {
    id: "task-5",
    title: "Setup Project Repository",
    description: "Initialize empty folders, set up tsconfig, tailwind postcss plugin, and initial folder architecture.",
    priority: "low",
    tags: ["DevOps"],
    dueDate: "2026-07-17",
    status: "completed"
  }
];

export const mockReminders: Reminder[] = [
  {
    id: "rem-1",
    title: "Sync with Design Team on TARA Logo",
    dueDate: "2026-07-18T10:00:00",
    completed: false
  },
  {
    id: "rem-2",
    title: "Review Ollama Local Model Benchmarks",
    dueDate: "2026-07-18T14:30:00",
    completed: false
  },
  {
    id: "rem-3",
    title: "Check Piper TTS Pronunciation Dictionaries",
    dueDate: "2026-07-19T09:00:00",
    completed: false
  },
  {
    id: "rem-4",
    title: "Submit Phase 1 Frontend Artifacts",
    dueDate: "2026-07-17T23:59:00",
    completed: true
  }
];

export const mockMemories: Memory[] = [
  {
    id: "mem-1",
    title: "Default Coding Preference",
    text: "Prefers TypeScript, React, and modular architecture. Avoids messy helper scripts. Always enforces strict typing.",
    category: "Preference",
    pinned: true,
    date: "2 hours ago"
  },
  {
    id: "mem-2",
    title: "Project Apollo Details",
    text: "Apollo is a client workflow tool being developed internally. Connects Ollama agents with local files via custom plugins.",
    category: "Project",
    pinned: true,
    date: "Yesterday"
  },
  {
    id: "mem-3",
    title: "Daily Office Coffee Routine",
    text: "Takes filter coffee with double milk, no sugar, strictly before 9:30 AM. TARA auto-drafts coffee orders.",
    category: "Preference",
    pinned: false,
    date: "3 days ago"
  },
  {
    id: "mem-4",
    title: "Whisper Server Port Address",
    text: "Local speech-to-text container running on port 8090. Need to update default API URL constants later.",
    category: "Note",
    pinned: false,
    date: "4 days ago"
  }
];

export const mockNotifications: Notification[] = [
  {
    id: "not-1",
    title: "Task Completed",
    description: "Setup Project Repository is marked as Completed.",
    timestamp: "10 mins ago",
    read: false
  },
  {
    id: "not-2",
    title: "Reminder: Ollama Benchmarks",
    description: "Ollama Local Model Benchmarks starts in 2 hours.",
    timestamp: "1 hour ago",
    read: false
  },
  {
    id: "not-3",
    title: "Welcome to TARA",
    description: "Your Total Autonomous Responsive Assistant frontend is initialized. Set up your preferences in Settings.",
    timestamp: "Yesterday",
    read: true
  }
];
