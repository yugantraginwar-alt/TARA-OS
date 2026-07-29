import { create } from 'zustand';
import { 
  mockProfile, 
  mockChats, 
  mockTasks, 
  mockReminders, 
  mockMemories, 
  mockNotifications,
  ChatSession, 
  Message, 
  Task, 
  Reminder, 
  Memory, 
  UserProfile, 
  type Notification,
  AutoRule,
  ExecutionLog
} from '../mock/data';


type AIState = 'idle' | 'listening' | 'understanding' | 'thinking' | 'generating' | 'speaking' | 'completed' | 'error';

interface TaraState {
  // Sidebar & Navigation
  activeView: 'dashboard' | 'chat' | 'voice' | 'memory' | 'tasks' | 'reminders' | 'automation' | 'plugins' | 'settings' | 'profile' | 'history';
  sidebarOpen: boolean;
  
  // Theme & Appearance
  theme: 'dark' | 'light';
  accentColor: 'blue' | 'purple' | 'cyan';
  
  // AI Telemetry State
  aiState: AIState;
  setAiState: (state: AIState) => void;

  // App Data
  profile: UserProfile;
  chats: ChatSession[];
  activeChatId: string | null;
  tasks: Task[];
  reminders: Reminder[];
  memories: Memory[];
  notifications: Notification[];
  generating: boolean;
  
  automationRules: AutoRule[];
  executionLogs: ExecutionLog[];

  // Wake Word State
  wakewordEnabled: boolean;
  wakePhrase: string;
  wakewordSensitivity: number;
  wakewordTimeout: number;
  listenerStatus: string;

  // Advanced AI State
  advancedPluginsEnabled: boolean;
  advancedVisionEnabled: boolean;
  advancedRagEnabled: boolean;
  advancedSearchEnabled: boolean;
  advancedGraphEnabled: boolean;
  advancedAgentsEnabled: boolean;
  pluginsList: any[];
  documentsList: any[];
  agentLogs: any[];
  knowledgeGraphData: { nodes: any[]; edges: any[] };

  // Models State
  activeModel: string | null;
  availableModels: string[];

  // Live Info / Weather State
  weatherSummary: {
    time: string;
    date: string;
    day: string;
    weather: {
      city?: string;
      temperature_c?: number;
      feels_like_c?: number;
      condition?: string;
      humidity_pct?: number;
      wind_kph?: number;
      error?: string;
    } | null;
    weather_text: string;
    loaded: boolean;
  };

  // Actions
  hydrateStore: () => Promise<void>;
  setActiveView: (view: 'dashboard' | 'chat' | 'voice' | 'memory' | 'tasks' | 'reminders' | 'automation' | 'plugins' | 'settings' | 'profile' | 'history') => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setAccentColor: (color: 'blue' | 'purple' | 'cyan') => void;
  
  // Profile Actions
  updateProfile: (profile: Partial<UserProfile>) => void;
  
  // Chat Actions
  addChatSession: (title: string, category?: string) => Promise<string>;
  deleteChatSession: (id: string) => void;
  selectChatSession: (id: string) => void;
  sendMessage: (text: string) => void;
  stopGeneration: () => void;
  regenerateLastMessage: () => void;
  editMessage: (messageId: string, newText: string) => void;

  // Task Actions
  addTask: (task: Omit<Task, 'id' | 'status'>) => void;
  updateTaskStatus: (id: string, status: 'todo' | 'in_progress' | 'completed') => void;
  editTask: (id: string, updatedTask: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  // Reminder Actions
  addReminder: (reminder: Omit<Reminder, 'id' | 'completed'>) => void;
  toggleReminder: (id: string) => void;
  editReminder: (id: string, title: string, dueDate: string) => void;
  deleteReminder: (id: string) => void;

  // Memory Actions
  addMemory: (memory: Omit<Memory, 'id' | 'date'>) => void;
  editMemory: (id: string, updatedMemory: Partial<Memory>) => void;
  deleteMemory: (id: string) => void;
  searchMemories: (query: string) => Promise<Memory[]>;

  // Automation Actions
  fetchAutomationRules: () => Promise<void>;
  addAutomationRule: (rule: Omit<AutoRule, 'id' | 'active'>) => Promise<void>;
  toggleAutomationRule: (id: string) => Promise<void>;
  deleteAutomationRule: (id: string) => Promise<void>;
  fetchExecutionLogs: () => Promise<void>;
  initializeWebSocket: () => void;

  // Wake Word Actions
  fetchWakewordStatus: () => Promise<void>;
  updateWakewordConfig: (config: { enabled?: boolean; wake_phrase?: string; sensitivity?: number; timeout?: number }) => Promise<void>;
  triggerWakewordSimulation: () => Promise<void>;

  // Advanced AI Actions
  fetchPlugins: () => Promise<void>;
  togglePlugin: (id: string) => Promise<void>;
  fetchDocuments: () => Promise<void>;
  indexDocument: (name: string, fileType: string, content: string) => Promise<void>;
  fetchKnowledgeGraph: () => Promise<void>;
  fetchAgentLogs: () => Promise<void>;
  executeAgentOrchestration: (query: string) => Promise<void>;
  updateAdvancedAISettings: (settings: { plugins?: boolean; vision?: boolean; rag?: boolean; search?: boolean; graph?: boolean; agents?: boolean }) => void;

  // Notification Actions
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;

  // Live Info Actions
  fetchWeatherSummary: () => Promise<void>;

}





const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

let streamIntervalId: NodeJS.Timeout | null = null;
let stateTimeout1: NodeJS.Timeout | null = null;
let stateTimeout2: NodeJS.Timeout | null = null;
let stateTimeout3: NodeJS.Timeout | null = null;

export const useTaraStore = create<TaraState>((set, get) => ({
  // Defaults
  activeView: 'dashboard',
  sidebarOpen: true,
  theme: 'dark',
  accentColor: 'cyan', // Cinematic Cyan default
  aiState: 'idle',
  profile: mockProfile,
  chats: mockChats,
  activeChatId: 'chat-1',
  tasks: mockTasks,
  reminders: mockReminders,
  memories: mockMemories,
  notifications: mockNotifications,
  generating: false,
  
  automationRules: [],
  executionLogs: [],

  wakewordEnabled: false,
  wakePhrase: 'Hey TARA',
  wakewordSensitivity: 0.5,
  wakewordTimeout: 30,
  listenerStatus: 'stopped',

  advancedPluginsEnabled: true,
  advancedVisionEnabled: true,
  advancedRagEnabled: true,
  advancedSearchEnabled: true,
  advancedGraphEnabled: true,
  advancedAgentsEnabled: true,
  pluginsList: [],
  documentsList: [],
  agentLogs: [],
  knowledgeGraphData: { nodes: [], edges: [] },

  weatherSummary: {
    time: '',
    date: '',
    day: '',
    weather: null,
    weather_text: 'Loading...',
    loaded: false,
  },

  setAiState: (aiState) => set({ aiState }),


  // Sidebar & Navigation
  setActiveView: (view) => set({ activeView: view }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  
  // Appearance
  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  },
  setAccentColor: (color) => {
    set({ accentColor: color });
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      root.classList.remove('accent-blue', 'accent-purple', 'accent-cyan');
      root.classList.add(`accent-${color}`);
    }
  },

  // Hydrate Store from SQLite Database
  hydrateStore: async () => {
    try {
      // 1. Profile
      const profRes = await fetch(`${API_BASE}/profile`);
      const profile = profRes.ok ? await profRes.json() : get().profile;

      // 2. Tasks
      const tasksRes = await fetch(`${API_BASE}/tasks`);
      const rawTasks = tasksRes.ok ? await tasksRes.json() : [];
      const tasks = tasksRes.ok 
        ? rawTasks.map((t: any) => ({
            ...t,
            tags: Array.isArray(t.tags) ? t.tags : (typeof t.tags === 'string' ? t.tags.split(',') : [])
          }))
        : get().tasks;

      // 3. Reminders
      const remindersRes = await fetch(`${API_BASE}/reminders`);
      const reminders = remindersRes.ok ? await remindersRes.json() : get().reminders;

      // 4. Memories
      const memoriesRes = await fetch(`${API_BASE}/memory`);
      const memories = memoriesRes.ok ? await memoriesRes.json() : get().memories;

      // 5. Chats list
      const chatsRes = await fetch(`${API_BASE}/chat/sessions`);
      const chats = chatsRes.ok ? await chatsRes.json() : get().chats;

      // 6. Automation Rules
      const rulesRes = await fetch(`${API_BASE}/automation/rules`);
      const automationRules = rulesRes.ok ? await rulesRes.json() : [];

      // 7. Execution Logs
      const logsRes = await fetch(`${API_BASE}/automation/logs`);
      const executionLogs = logsRes.ok ? await logsRes.json() : [];

      // 8. Wake Word Status
      const wwRes = await fetch(`${API_BASE}/wakeword/status`);
      const wwData = wwRes.ok ? await wwRes.json() : null;

      let activeChatId = get().activeChatId;
      if (chats.length > 0) {
        if (!activeChatId || !chats.some((c: any) => c.id === activeChatId)) {
          activeChatId = chats[0].id;
        }
      }

      set({
        profile,
        tasks,
        reminders,
        memories,
        chats,
        activeChatId,
        automationRules,
        executionLogs,
        wakewordEnabled: wwData ? wwData.enabled : false,
        wakePhrase: wwData ? wwData.wake_phrase : 'Hey TARA',
        wakewordSensitivity: wwData ? wwData.sensitivity : 0.5,
        wakewordTimeout: wwData ? wwData.timeout : 30,
        listenerStatus: wwData ? wwData.status : 'stopped',
      });


    } catch (err) {
      console.error("FastAPI SQLite backend offline or connection failed. Using mock sandbox values.", err);
    }
  },


  // Live Info: Fetch real-time weather summary from backend
  fetchWeatherSummary: async () => {
    try {
      const res = await fetch(`${API_BASE}/live-info/summary`, {
        headers: { 'X-TARA-TOKEN': process.env.NEXT_PUBLIC_API_TOKEN || 'tara-local-dev-token' }
      });
      if (res.ok) {
        const data = await res.json();
        set({
          weatherSummary: {
            time: data.time || '',
            date: data.date || '',
            day: data.day || '',
            weather: data.weather || null,
            weather_text: data.weather_text || '',
            loaded: true,
          }
        });
      }
    } catch (err) {
      console.error('[LIVE INFO] Weather fetch failed:', err);
      set((state) => ({
        weatherSummary: { ...state.weatherSummary, loaded: true }
      }));
    }
  },


  // Profile Actions
  updateProfile: async (updatedProfile) => {
    try {
      const res = await fetch(`${API_BASE}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProfile)
      });
      if (res.ok) {
        const data = await res.json();
        set({ profile: data });
      }
    } catch (err) {
      console.error("Failed to update profile on backend. Fallback to local state update:", err);
      set((state) => ({
        profile: { ...state.profile, ...updatedProfile }
      }));
    }
  },

  // Chat Actions
  addChatSession: async (title, category = "General") => {
    try {
      const res = await fetch(`${API_BASE}/chat/sessions?title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          chats: [data, ...state.chats],
          activeChatId: data.id,
          activeView: 'chat'
        }));
        return data.id;
      }
    } catch (err) {
      console.error("Failed to create chat session on backend. Fallback to local sandbox:", err);
    }

    // Fallback to local sandbox
    const newId = `chat-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title,
      category,
      timestamp: "Just now",
      pinned: false,
      messages: []
    };
    set((state) => ({
      chats: [newSession, ...state.chats],
      activeChatId: newId,
      activeView: 'chat'
    }));
    return newId;
  },

  deleteChatSession: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/chat/sessions/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        set((state) => {
          const newChats = state.chats.filter(c => c.id !== id);
          let nextActive = state.activeChatId;
          if (state.activeChatId === id) {
            nextActive = newChats.length > 0 ? newChats[0].id : null;
          }
          return {
            chats: newChats,
            activeChatId: nextActive
          };
        });
      }
    } catch (err) {
      console.error("Failed to delete chat session on backend:", err);
      // Fallback local delete
      set((state) => {
        const newChats = state.chats.filter(c => c.id !== id);
        let nextActive = state.activeChatId;
        if (state.activeChatId === id) {
          nextActive = newChats.length > 0 ? newChats[0].id : null;
        }
        return {
          chats: newChats,
          activeChatId: nextActive
        };
      });
    }
  },

  selectChatSession: (id) => set({ activeChatId: id, activeView: 'chat' }),

  sendMessage: async (text) => {
    const { activeChatId, generating } = get();
    if (!activeChatId || !text.trim() || generating) return;

    // Create user message locally
    const userMsg: Message = {
      id: `msg-user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Add user message immediately to the UI
    set((state) => ({
      chats: state.chats.map(chat => {
        if (chat.id === activeChatId) {
          return {
            ...chat,
            timestamp: "Just now",
            messages: [...chat.messages, userMsg]
          };
        }
        return chat;
      }),
      generating: true,
      aiState: 'understanding' // Decode message input state
    }));

    if (streamIntervalId) clearInterval(streamIntervalId);
    if (stateTimeout1) clearTimeout(stateTimeout1);
    if (stateTimeout2) clearTimeout(stateTimeout2);
    if (stateTimeout3) clearTimeout(stateTimeout3);

    // Step-by-step state machine transition
    // 1. Understanding (Active) -> 2. Thinking
    stateTimeout1 = setTimeout(() => {
      set({ aiState: 'thinking' });

      // 3. Thinking -> Generating (Query backend message API and stream word-by-word)
      stateTimeout2 = setTimeout(async () => {
        set({ aiState: 'generating' });

        try {
          const res = await fetch(`${API_BASE}/chat/sessions/${activeChatId}/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
          });

          if (!res.ok) {
            throw new Error("FastAPI server message registration failure.");
          }

          if (!res.body) {
            throw new Error("Response body is empty.");
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let currentText = '';
          let isFirstMessage = true;
          let activeTaraMsgId = '';
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            let boundary = buffer.indexOf('\n\n');
            
            while (boundary !== -1) {
              const event = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);

              if (event.startsWith('data: ')) {
                try {
                  const data = JSON.parse(event.slice(6));
                  
                  if (data.error) {
                    throw new Error(data.error);
                  }

                  if (isFirstMessage && data.id) {
                    activeTaraMsgId = data.id;
                    const taraMsg: Message = {
                      id: activeTaraMsgId,
                      sender: 'tara',
                      text: '',
                      timestamp: data.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };

                    set((state) => ({
                      chats: state.chats.map(chat => {
                        if (chat.id === activeChatId) {
                          return { ...chat, messages: [...chat.messages, taraMsg] };
                        }
                        return chat;
                      })
                    }));
                    isFirstMessage = false;
                  }

                  if (data.token) {
                    currentText += data.token;

                    set((state) => ({
                      chats: state.chats.map(chat => {
                        if (chat.id === activeChatId) {
                          return {
                            ...chat,
                            messages: chat.messages.map(msg => 
                              msg.id === activeTaraMsgId ? { ...msg, text: currentText } : msg
                            )
                          };
                        }
                        return chat;
                      })
                    }));
                  }

                } catch (e) {
                  // Ignore JSON parse errors for incomplete chunks
                  console.warn("Skipped broken stream chunk", e);
                }
              }
              
              boundary = buffer.indexOf('\n\n');
            }
          }

          // 4. Generating completed -> Speaking (Simulated speech playback)
          set({ aiState: 'speaking', generating: false });

          // 5. Speaking -> Completed -> Idle
          stateTimeout3 = setTimeout(() => {
            set({ aiState: 'completed' });
            setTimeout(() => {
              set({ aiState: 'idle' });
            }, 1200);
          }, 3000); // Speak for 3 seconds

        } catch (err) {
          console.error("Chat backend communication failure:", err);
          
          if (streamIntervalId) clearInterval(streamIntervalId);
          if (stateTimeout1) clearTimeout(stateTimeout1);
          if (stateTimeout2) clearTimeout(stateTimeout2);
          if (stateTimeout3) clearTimeout(stateTimeout3);

          set({ aiState: 'idle', generating: false });
          throw err;
        }

      }, 1000); // 1s thinking time

    }, 800); // 800ms understanding time
  },

  stopGeneration: () => {
    if (streamIntervalId) {
      clearInterval(streamIntervalId);
      streamIntervalId = null;
    }
    if (stateTimeout1) clearTimeout(stateTimeout1);
    if (stateTimeout2) clearTimeout(stateTimeout2);
    if (stateTimeout3) clearTimeout(stateTimeout3);
    set({ generating: false, aiState: 'idle' });
  },

  regenerateLastMessage: () => {
    const { activeChatId, chats, generating } = get();
    if (!activeChatId || generating) return;

    const chat = chats.find(c => c.id === activeChatId);
    if (!chat || chat.messages.length < 2) return;

    const lastUserMsgIndex = [...chat.messages].reverse().findIndex(m => m.sender === 'user');
    if (lastUserMsgIndex === -1) return;
    
    const actualIndex = chat.messages.length - 1 - lastUserMsgIndex;
    const userText = chat.messages[actualIndex].text;

    set((state) => ({
      chats: state.chats.map(c => {
        if (c.id === activeChatId) {
          return {
            ...c,
            messages: c.messages.slice(0, actualIndex + 1)
          };
        }
        return c;
      })
    }));

    get().sendMessage(userText);
  },

  editMessage: (messageId, newText) => {
    const { activeChatId } = get();
    if (!activeChatId) return;

    set((state) => ({
      chats: state.chats.map(c => {
        if (c.id === activeChatId) {
          const index = c.messages.findIndex(m => m.id === messageId);
          if (index !== -1) {
            const newMessages = [...c.messages];
            newMessages[index] = { ...newMessages[index], text: newText };
            return { ...c, messages: newMessages };
          }
        }
        return c;
      })
    }));
  },

  // Task Actions
  addTask: async (newTask) => {
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTask)
      });
      if (res.ok) {
        const data = await res.json();
        const task = {
          ...data,
          tags: Array.isArray(data.tags) ? data.tags : (typeof data.tags === 'string' ? data.tags.split(',') : [])
        };
        set((state) => ({
          tasks: [...state.tasks, task],
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "New Task Created",
              description: `Task "${task.title}" added under Todo column.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to add task on backend. Fallback to local sandbox:", err);
      // Fallback
      const task: Task = {
        ...newTask,
        id: `task-${Date.now()}`,
        status: 'todo'
      };
      set((state) => ({
        tasks: [...state.tasks, task],
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "New Task Created (Local)",
            description: `Task "${task.title}" added to local store.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  updateTaskStatus: async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        const taskToUpdate = get().tasks.find(t => t.id === id);
        if (!taskToUpdate) return;
        
        const oldStatus = taskToUpdate.status;
        const formattedOld = oldStatus.replace('_', ' ').toUpperCase();
        const formattedNew = status.replace('_', ' ').toUpperCase();

        set((state) => ({
          tasks: state.tasks.map(t => t.id === id ? { ...t, status } : t),
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Task Status Updated",
              description: `"${taskToUpdate.title}" moved from ${formattedOld} to ${formattedNew}.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to update task status on backend. Fallback to local:", err);
      const taskToUpdate = get().tasks.find(t => t.id === id);
      if (!taskToUpdate) return;
      const oldStatus = taskToUpdate.status;
      const formattedOld = oldStatus.replace('_', ' ').toUpperCase();
      const formattedNew = status.replace('_', ' ').toUpperCase();
      set((state) => ({
        tasks: state.tasks.map(t => t.id === id ? { ...t, status } : t),
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Task Status Updated (Local)",
            description: `"${taskToUpdate.title}" moved from ${formattedOld} to ${formattedNew}.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  editTask: async (id, updatedTask) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTask)
      });
      if (res.ok) {
        const data = await res.json();
        const formatted = {
          ...data,
          tags: Array.isArray(data.tags) ? data.tags : (typeof data.tags === 'string' ? data.tags.split(',') : [])
        };
        set((state) => ({
          tasks: state.tasks.map(t => t.id === id ? formatted : t)
        }));
      }
    } catch (err) {
      console.error("Failed to update task on backend. Fallback to local:", err);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === id ? { ...t, ...updatedTask } : t)
      }));
    }
  },

  deleteTask: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const task = get().tasks.find(t => t.id === id);
        set((state) => ({
          tasks: state.tasks.filter(t => t.id !== id),
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Task Deleted",
              description: `Task "${task?.title || id}" was deleted successfully.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to delete task on backend. Fallback to local:", err);
      const task = get().tasks.find(t => t.id === id);
      set((state) => ({
        tasks: state.tasks.filter(t => t.id !== id),
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Task Deleted (Local)",
            description: `Task "${task?.title || id}" was deleted locally.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  // Reminder Actions
  addReminder: async (newReminder) => {
    try {
      const res = await fetch(`${API_BASE}/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReminder)
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          reminders: [...state.reminders, data],
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Reminder Set",
              description: `Added "${data.title}" for ${new Date(data.dueDate).toLocaleString()}.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to set reminder on backend. Fallback to local:", err);
      const rem: Reminder = {
        ...newReminder,
        id: `rem-${Date.now()}`,
        completed: false
      };
      set((state) => ({
        reminders: [...state.reminders, rem],
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Reminder Set (Local)",
            description: `Added "${rem.title}" to local store.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  toggleReminder: async (id) => {
    const reminder = get().reminders.find(r => r.id === id);
    if (!reminder) return;
    const completedState = !reminder.completed;
    try {
      const res = await fetch(`${API_BASE}/reminders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: completedState })
      });
      if (res.ok) {
        set((state) => ({
          reminders: state.reminders.map(r => r.id === id ? { ...r, completed: completedState } : r),
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: completedState ? "Reminder Completed" : "Reminder Re-opened",
              description: `"${reminder?.title}" marked as ${completedState ? 'done' : 'active'}.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to toggle reminder on backend. Fallback to local:", err);
      set((state) => ({
        reminders: state.reminders.map(r => r.id === id ? { ...r, completed: completedState } : r),
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: completedState ? "Reminder Completed (Local)" : "Reminder Re-opened (Local)",
            description: `"${reminder?.title}" marked as ${completedState ? 'done' : 'active'} locally.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  editReminder: async (id, title, dueDate) => {
    try {
      const res = await fetch(`${API_BASE}/reminders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, dueDate })
      });
      if (res.ok) {
        set((state) => ({
          reminders: state.reminders.map(r => r.id === id ? { ...r, title, dueDate } : r)
        }));
      }
    } catch (err) {
      console.error("Failed to edit reminder on backend. Fallback to local:", err);
      set((state) => ({
        reminders: state.reminders.map(r => r.id === id ? { ...r, title, dueDate } : r)
      }));
    }
  },

  deleteReminder: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/reminders/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const rem = get().reminders.find(r => r.id === id);
        set((state) => ({
          reminders: state.reminders.filter(r => r.id !== id),
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Reminder Deleted",
              description: `"${rem?.title || id}" has been deleted.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to delete reminder on backend. Fallback to local:", err);
      const rem = get().reminders.find(r => r.id === id);
      set((state) => ({
        reminders: state.reminders.filter(r => r.id !== id),
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Reminder Deleted (Local)",
            description: `"${rem?.title || id}" has been deleted locally.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  // Memory Actions
  addMemory: async (newMemory) => {
    try {
      const res = await fetch(`${API_BASE}/memory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMemory)
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          memories: [...state.memories, data],
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Memory Ingested",
              description: `Stored preference: "${data.title}" in TARA's memory bank.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to add memory to backend. Fallback to local:", err);
      const mem: Memory = {
        ...newMemory,
        id: `mem-${Date.now()}`,
        date: "Just now"
      };
      set((state) => ({
        memories: [...state.memories, mem],
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Memory Ingested (Local)",
            description: `Stored preference: "${mem.title}" in local memory bank.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  editMemory: async (id, updatedMemory) => {
    try {
      const res = await fetch(`${API_BASE}/memory/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedMemory)
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          memories: state.memories.map(m => m.id === id ? data : m)
        }));
      }
    } catch (err) {
      console.error("Failed to edit memory on backend. Fallback to local:", err);
      set((state) => ({
        memories: state.memories.map(m => m.id === id ? { ...m, ...updatedMemory } : m)
      }));
    }
  },

  deleteMemory: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/memory/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const mem = get().memories.find(m => m.id === id);
        set((state) => ({
          memories: state.memories.filter(m => m.id !== id),
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Memory Forgotten",
              description: `"${mem?.title || id}" was deleted from memory databases.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to delete memory on backend. Fallback to local:", err);
      const mem = get().memories.find(m => m.id === id);
      set((state) => ({
        memories: state.memories.filter(m => m.id !== id),
        notifications: [
          {
            id: `not-${Date.now()}`,
            title: "Memory Forgotten (Local)",
            description: `"${mem?.title || id}" was deleted locally.`,
            timestamp: "Just now",
            read: false
          },
          ...state.notifications
        ]
      }));
    }
  },

  // Memory Actions continued
  searchMemories: async (query) => {
    try {
      const res = await fetch(`${API_BASE}/memory/search?q=${encodeURIComponent(query)}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        const data = await res.json();
        return data as Memory[];
      } else {
        console.error('Memory search failed:', res.statusText);
        return [];
      }
    } catch (err) {
      console.error('Failed to search memories:', err);
      return [];
    }
  },

  // Automation Actions
  fetchAutomationRules: async () => {
    try {
      const res = await fetch(`${API_BASE}/automation/rules`);
      if (res.ok) {
        const automationRules = await res.json();
        set({ automationRules });
      }
    } catch (err) {
      console.error("Failed to fetch automation rules:", err);
    }
  },

  addAutomationRule: async (newRule) => {
    try {
      const res = await fetch(`${API_BASE}/automation/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRule)
      });
      if (res.ok) {
        const rule = await res.json();
        set((state) => ({
          automationRules: [...state.automationRules, rule],
          notifications: [
            {
              id: `not-${Date.now()}`,
              title: "Automation Rule Active",
              description: `Hooked rule: "${rule.title}" successfully.`,
              timestamp: "Just now",
              read: false
            },
            ...state.notifications
          ]
        }));
      }
    } catch (err) {
      console.error("Failed to add automation rule:", err);
    }
  },

  toggleAutomationRule: async (id) => {
    const rule = get().automationRules.find(r => r.id === id);
    if (!rule) return;
    const activeState = !rule.active;
    try {
      const res = await fetch(`${API_BASE}/automation/rules/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: activeState })
      });
      if (res.ok) {
        set((state) => ({
          automationRules: state.automationRules.map(r => r.id === id ? { ...r, active: activeState } : r)
        }));
      }
    } catch (err) {
      console.error("Failed to toggle automation rule:", err);
    }
  },

  deleteAutomationRule: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/automation/rules/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        set((state) => ({
          automationRules: state.automationRules.filter(r => r.id !== id)
        }));
      }
    } catch (err) {
      console.error("Failed to delete rule:", err);
    }
  },

  fetchExecutionLogs: async () => {
    try {
      const res = await fetch(`${API_BASE}/automation/logs`);
      if (res.ok) {
        const executionLogs = await res.json();
        set({ executionLogs });
      }
    } catch (err) {
      console.error("Failed to fetch execution logs:", err);
    }
  },

  // Wake Word Actions
  fetchWakewordStatus: async () => {
    try {
      const res = await fetch(`${API_BASE}/wakeword/status`);
      if (res.ok) {
        const data = await res.json();
        set({
          wakewordEnabled: data.enabled,
          wakePhrase: data.wake_phrase,
          wakewordSensitivity: data.sensitivity,
          wakewordTimeout: data.timeout,
          listenerStatus: data.status
        });
      }
    } catch (err) {
      console.error("Failed to fetch wake word status:", err);
    }
  },

  updateWakewordConfig: async (config) => {
    try {
      const res = await fetch(`${API_BASE}/wakeword/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (res.ok) {
        const data = await res.json();
        set({
          wakewordEnabled: data.enabled,
          wakePhrase: data.wake_phrase,
          wakewordSensitivity: data.sensitivity,
          wakewordTimeout: data.timeout
        });
        if (config.enabled !== undefined) {
          set({ listenerStatus: config.enabled ? 'listening' : 'stopped' });
        }
      }
    } catch (err) {
      console.error("Failed to update wake word config:", err);
    }
  },

  triggerWakewordSimulation: async () => {
    try {
      await fetch(`${API_BASE}/wakeword/trigger`, {
        method: 'POST'
      });
    } catch (err) {
      console.error("Failed to trigger simulated wake word detection:", err);
    }
  },

  initializeWebSocket: () => {
    // Avoid double instantiation in dev
    if ((globalThis as any)._taraWS) {
      return;
    }
    const wsUrl = `ws://${window.location.hostname}:8000/ws`;

    
    const socket = new WebSocket(wsUrl);
    (globalThis as any)._taraWS = socket;

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        
        if (data.type === "wakeword_detected") {
          // FIX RC-3 (Priority 3): Do NOT set aiState:'listening' here.
          // The backend wake-word source is a simulated stub — it does NOT start
          // MediaRecorder or getUserMedia.  Setting 'listening' here creates a
          // phantom state where the UI shows "listening" but no audio is captured.
          // VoicePage.tsx is the sole authority for starting real recording.
          const newNotif = {
            id: `not-${Date.now()}`,
            title: "Wake Word Detected",
            description: data.message || "Conversation active.",
            timestamp: "Just now",
            read: false
          };
          set((state) => ({
            notifications: [newNotif, ...state.notifications],
            activeView: 'voice',
            // aiState intentionally NOT set here — VoicePage handles this
          }));
          if ('Notification' in window) {
            if (Notification.permission === 'granted') {
              new Notification("Hey TARA!", { body: data.message });
            }
          }
        } else if (data.type === "reminder_trigger" || data.type === "notification_trigger") {
          const newNotif = {
            id: `not-${Date.now()}`,
            title: data.title || "TARA Alert",
            description: data.message || data.description || "Automation Triggered",
            timestamp: "Just now",
            read: false
          };
          
          set((state) => ({
            notifications: [newNotif, ...state.notifications]
          }));

          // Trigger HTML5 Desktop Notification
          if ('Notification' in window) {
            if (Notification.permission === 'granted') {
              new Notification(newNotif.title, { body: newNotif.description });
            } else if (Notification.permission !== 'denied') {
              Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                  new Notification(newNotif.title, { body: newNotif.description });
                }
              });
            }
          }
        }
      } catch (err) {
        console.error("WebSocket message parsing error:", err);
      }
    };

    socket.onclose = () => {
      console.warn("WebSocket disconnected. Reconnecting in 5s...");
      (globalThis as any)._taraWS = null;
      setTimeout(() => {
        get().initializeWebSocket();
      }, 5000);

    };

    socket.onerror = (err) => {
      console.error("WebSocket error:", err);
    };
  },

  // Advanced AI Actions
  fetchPlugins: async () => {
    try {
      const res = await fetch(`${API_BASE}/advanced/plugins`);
      if (res.ok) {
        const data = await res.json();
        set({ pluginsList: data });
      }
    } catch (err) {
      console.error("Failed to fetch plugins list:", err);
    }
  },

  togglePlugin: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/advanced/plugins/${id}/toggle`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          pluginsList: state.pluginsList.map(p => p.id === id ? data : p)
        }));
      }
    } catch (err) {
      console.error("Failed to toggle plugin status:", err);
    }
  },

  fetchDocuments: async () => {
    try {
      const res = await fetch(`${API_BASE}/advanced/documents`);
      if (res.ok) {
        const data = await res.json();
        set({ documentsList: data });
      }
    } catch (err) {
      console.error("Failed to fetch indexed documents list:", err);
    }
  },

  indexDocument: async (name, fileType, content) => {
    try {
      const url = `${API_BASE}/advanced/documents?name=${encodeURIComponent(name)}&file_type=${encodeURIComponent(fileType)}&content=${encodeURIComponent(content)}`;
      const res = await fetch(url, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        set((state) => ({
          documentsList: [...state.documentsList, data]
        }));
      }
    } catch (err) {
      console.error("Failed to index document:", err);
    }
  },

  fetchKnowledgeGraph: async () => {
    try {
      const res = await fetch(`${API_BASE}/advanced/knowledge`);
      if (res.ok) {
        const data = await res.json();
        set({ knowledgeGraphData: data });
      }
    } catch (err) {
      console.error("Failed to fetch knowledge graph representation:", err);
    }
  },

  fetchAgentLogs: async () => {
    try {
      const res = await fetch(`${API_BASE}/advanced/agents`);
      if (res.ok) {
        const data = await res.json();
        set({ agentLogs: data });
      }
    } catch (err) {
      console.error("Failed to fetch agent logs list:", err);
    }
  },

  executeAgentOrchestration: async (query) => {
    try {
      const res = await fetch(`${API_BASE}/advanced/agents/execute?query=${encodeURIComponent(query)}`, {
        method: 'POST'
      });
      if (res.ok) {
        await get().fetchAgentLogs();
      }
    } catch (err) {
      console.error("Failed to execute coordinator agent runs:", err);
    }
  },

  updateAdvancedAISettings: (settings) => {
    set((state) => ({
      advancedPluginsEnabled: settings.plugins !== undefined ? settings.plugins : state.advancedPluginsEnabled,
      advancedVisionEnabled: settings.vision !== undefined ? settings.vision : state.advancedVisionEnabled,
      advancedRagEnabled: settings.rag !== undefined ? settings.rag : state.advancedRagEnabled,
      advancedSearchEnabled: settings.search !== undefined ? settings.search : state.advancedSearchEnabled,
      advancedGraphEnabled: settings.graph !== undefined ? settings.graph : state.advancedGraphEnabled,
      advancedAgentsEnabled: settings.agents !== undefined ? settings.agents : state.advancedAgentsEnabled,
    }));
  },

  // Notification Actions
  markNotificationAsRead: (id) => set((state) => ({
    notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
  })),

  clearNotifications: () => set({ notifications: [] })
}));
