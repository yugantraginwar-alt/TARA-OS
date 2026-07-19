'use client';

import React, { useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion } from 'framer-motion';
import { 
  Bot, 
  LayoutDashboard, 
  MessageSquare, 
  Mic, 
  Brain, 
  Bell, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Search, 
  Zap,
  Puzzle,
  FolderKanban,
  Pin,
  User,
  History
} from 'lucide-react';

export default function Sidebar() {
  const { 
    activeView, 
    setActiveView, 
    sidebarOpen, 
    toggleSidebar, 
    addChatSession, 
    chats, 
    activeChatId, 
    selectChatSession,
    profile 
  } = useTaraStore();
  
  const [searchQuery, setSearchQuery] = useState('');

  const menuItems = [
    { id: 'dashboard', label: 'System Core', icon: LayoutDashboard },
    { id: 'chat', label: 'Chat Portal', icon: MessageSquare },
    { id: 'voice', label: 'Vocal Telemetry', icon: Mic },
    { id: 'tasks', label: 'Task Pipeline', icon: FolderKanban },
    { id: 'reminders', label: 'Reminders', icon: Bell },
    { id: 'memory', label: 'Memory Bank', icon: Brain },
    { id: 'history', label: 'Chat History', icon: History },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'automation', label: 'Automation Rules', icon: Zap },
    { id: 'plugins', label: 'OS Plugins', icon: Puzzle },
    { id: 'settings', label: 'Calibration', icon: Settings },
  ] as const;

  const handleNewChat = () => {
    addChatSession('New Conversation');
  };

  const pinnedChats = chats.filter(c => c.pinned);
  const unpinnedChats = chats.filter(c => !c.pinned);

  const filteredChats = chats.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <motion.div 
      animate={{ width: sidebarOpen ? 280 : 76 }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      className="h-full glass-panel flex flex-col border-r relative z-30 shrink-0 select-none text-text-primary"
    >
      {/* Brand Header */}
      <div className="p-4 flex items-center gap-3 border-b border-border-color h-16 shrink-0 overflow-hidden">
        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white shrink-0 relative overflow-hidden animate-glow">
          <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-white/20 animate-pulse" />
          <Bot className="w-5 h-5 relative z-10" />
        </div>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col font-display"
          >
            <span className="font-bold text-lg leading-tight tracking-wider bg-gradient-to-r from-text-primary via-accent to-text-primary bg-clip-text text-transparent">
              TARA OS
            </span>
            <span className="text-[10px] text-text-muted font-medium uppercase tracking-widest">
              Futuristic OS
            </span>
          </motion.div>
        )}
      </div>

      {/* New Chat Button */}
      <div className="px-3 py-4 shrink-0 overflow-hidden">
        <button 
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer overflow-hidden border border-white/10"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {sidebarOpen && (
            <motion.span 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="whitespace-nowrap"
            >
              New Session
            </motion.span>
          )}
        </button>
      </div>

      {/* Search Input */}
      {sidebarOpen && (
        <div className="px-3 pb-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input 
              type="text" 
              placeholder="Search conversation..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs glass-input focus:border-accent"
            />
          </div>
        </div>
      )}

      {/* Navigation Area */}
      <div className="flex-1 overflow-y-auto px-2 space-y-4">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer relative overflow-hidden group ${
                  isActive 
                    ? 'text-white bg-accent/15 border-l-2 border-accent' 
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="active-nav-glow" 
                    className="absolute inset-0 bg-accent/10 -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`w-4.5 h-4.5 shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-accent' : ''}`} />
                {sidebarOpen && (
                  <motion.span 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>

        {/* Pin/Recent Chats list under Sidebar */}
        {sidebarOpen && (
          <div className="space-y-4 pt-4 border-t border-border-color">
            {pinnedChats.length > 0 && searchQuery === '' && (
              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Pin className="w-3 h-3 text-accent" /> Pinned
                </span>
                {pinnedChats.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => selectChatSession(c.id)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors truncate cursor-pointer block ${
                      activeChatId === c.id 
                        ? 'bg-accent/10 text-accent border border-accent/20' 
                        : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                    }`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <span className="px-3 text-[10px] font-bold text-text-muted uppercase tracking-wider block">
                {searchQuery ? 'Search Results' : 'Recent sessions'}
              </span>
              {(searchQuery ? filteredChats : unpinnedChats).slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectChatSession(c.id)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors truncate cursor-pointer block ${
                    activeChatId === c.id 
                      ? 'bg-accent/10 text-accent border border-accent/20' 
                      : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User Profile Card */}
      <div className="p-3 border-t border-border-color shrink-0 overflow-hidden">
        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
          <div className="w-10 h-10 rounded-xl bg-accent/20 border border-accent/30 text-accent flex items-center justify-center font-bold font-display shadow-md shadow-accent/5 select-none shrink-0 group-hover:scale-105 transition-transform">
            {profile.avatar}
          </div>
          {sidebarOpen && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col min-w-0"
            >
              <span className="font-semibold text-sm text-text-primary truncate">{profile.name}</span>
              <span className="text-[10px] text-text-muted truncate">{profile.email}</span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Collapse Toggle Button */}
      <button 
        onClick={toggleSidebar}
        className="absolute right-[-14px] top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-bg-base border border-border-color hover:border-accent hover:text-accent shadow-md flex items-center justify-center transition-all z-40 cursor-pointer text-text-secondary"
      >
        {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    </motion.div>
  );
}
