'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import Sidebar from '@/components/sidebar/Sidebar';
import DashboardPage from '@/components/dashboard/DashboardPage';
import ChatPage from '@/components/chat/ChatPage';
import VoicePage from '@/components/voice/VoicePage';
import MemoryPage from '@/components/memory/MemoryPage';
import TasksPage from '@/components/tasks/TasksPage';
import RemindersPage from '@/components/reminders/RemindersPage';
import AutomationPage from '@/components/automation/AutomationPage';
import PluginsPage from '@/components/plugins/PluginsPage';
import SettingsPage from '@/components/settings/SettingsPage';
import ProfilePage from '@/components/profile/ProfilePage';
import HistoryPage from '@/components/history/HistoryPage';
import ChatInput from '@/components/common/ChatInput';
import { Bell, Clock, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export default function MainPage() {
  const { 
    activeView, 
    notifications, 
    aiState,
    markNotificationAsRead, 
    clearNotifications,
    hydrateStore,
    initializeWebSocket
  } = useTaraStore();

  useEffect(() => {
    hydrateStore();
    initializeWebSocket();
  }, [hydrateStore, initializeWebSocket]);


  const [time, setTime] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  // Sync clock time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      setDateStr(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const renderActivePage = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardPage />;
      case 'chat':
        return <ChatPage />;
      case 'voice':
        return <VoicePage />;
      case 'memory':
        return <MemoryPage />;
      case 'tasks':
        return <TasksPage />;
      case 'reminders':
        return <RemindersPage />;
      case 'automation':
        return <AutomationPage />;
      case 'plugins':
        return <PluginsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'history':
        return <HistoryPage />;
      default:
        return <DashboardPage />;
    }
  };

  const getPageTitle = () => {
    switch (activeView) {
      case 'dashboard':
        return 'System Core';
      case 'chat':
        return 'Cognitive Chat Portal';
      case 'voice':
        return 'Speech Telemetry Link';
      case 'memory':
        return 'Long-Term Memory Grid';
      case 'tasks':
        return 'Kanban Pipeline';
      case 'reminders':
        return 'Alarm Scheduler';
      case 'automation':
        return 'Automation Engine';
      case 'plugins':
        return 'OS Plugins';
      case 'settings':
        return 'OS Calibration';
      default:
        return 'TARA OS';
    }
  };

  // State configurations for Top Bar Glow Badge
  const stateColorPill = {
    idle: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
    listening: 'bg-green-500/10 text-green-400 border-green-500/25 animate-pulse',
    understanding: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 animate-pulse',
    thinking: 'bg-orange-500/10 text-orange-400 border-orange-500/25 animate-pulse',
    generating: 'bg-purple-500/10 text-purple-400 border-purple-500/25 animate-pulse',
    speaking: 'bg-blue-500/10 text-blue-400 border-blue-500/25 animate-pulse',
    completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    error: 'bg-red-500/10 text-red-400 border-red-500/25 animate-bounce'
  };

  const currentPill = stateColorPill[aiState] || stateColorPill.idle;

  return (
    <div className="flex w-full h-screen overflow-hidden bg-bg-base text-text-primary relative">
      
      {/* Scanner line overlay */}
      <div className="hud-scanner" />

      {/* Collapsible Sidebar */}
      <Sidebar />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative min-w-0 z-10">
        
        {/* Top Header Bar */}
        <header className="h-16 px-6 border-b border-border-color shrink-0 flex items-center justify-between bg-bg-surface/20 backdrop-blur-md relative z-20 select-none">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-accent tracking-widest uppercase">System</span>
              <span className="text-[10px] text-text-muted">/</span>
              <span className="text-[10px] font-bold text-text-secondary tracking-widest uppercase">{getPageTitle()}</span>
            </div>

            {/* Glowing State Badge in Header */}
            <span className={`text-[8px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border tracking-widest select-none transition-colors duration-500 ${currentPill}`}>
              State: {aiState}
            </span>
          </div>

          <div className="flex items-center gap-4">            {/* Clock Widget */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-text-secondary border-r border-border-color pr-4">
              <Clock className="w-3.5 h-3.5 text-accent animate-pulse" />
              <span className="font-mono">{time}</span>
              <span className="text-text-muted">•</span>
              <span>{dateStr}</span>
            </div>

            {/* Notification Bell Widget */}
            <div className="relative">
              <button 
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer relative ${
                  notifDropdownOpen 
                    ? 'border-accent bg-accent/15 text-accent shadow-sm' 
                    : 'border-border-color text-text-secondary hover:text-text-primary hover:border-accent hover:bg-white/2'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent text-white text-[8px] font-bold rounded-full flex items-center justify-center border-2 border-bg-base animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Portal */}
              <AnimatePresence>
                {notifDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setNotifDropdownOpen(false)}
                    />
                    
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 mt-2.5 w-80 glass-panel border border-border-color rounded-2xl p-4 shadow-2xl z-40 space-y-3.5"
                    >
                      <div className="flex justify-between items-center pb-2 border-b border-border-color">
                        <span className="font-bold text-xs">System Logs</span>
                        {notifications.length > 0 && (
                          <button 
                            onClick={clearNotifications}
                            className="text-[10px] text-text-muted hover:text-red-500 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Clear logs
                          </button>
                        )}
                      </div>

                      <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                        {notifications.map((n) => (
                          <div 
                            key={n.id}
                            onClick={() => markNotificationAsRead(n.id)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                              n.read 
                                ? 'bg-white/1 dark:bg-black/5 border-transparent opacity-60' 
                                : 'bg-accent/5 border-accent/10 hover:border-accent/30'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <span className={`font-bold text-[10px] ${n.read ? 'text-text-muted' : 'text-accent'}`}>{n.title}</span>
                              {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5" />}
                            </div>
                            <p className="text-[10px] text-text-secondary mt-1">{n.description}</p>
                            <span className="text-[8px] text-text-muted mt-1.5 block">{n.timestamp}</span>
                          </div>
                        ))}

                        {notifications.length === 0 && (
                          <div className="py-6 text-center text-xs text-text-muted italic">
                            No notifications in buffer.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Viewport content */}
        <main className="flex-1 overflow-hidden relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full flex flex-col"
            >
              {renderActivePage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
