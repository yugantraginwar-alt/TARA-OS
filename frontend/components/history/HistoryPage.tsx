'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { History, MessageCircle, ChevronDown, ChevronUp, Trash2, Search, User, Bot, Clock } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface HistoryMessage {
  id: string;
  sender: 'user' | 'tara';
  text: string;
  timestamp: string;
}

interface ConversationSummary {
  id: string;
  title: string;
  category?: string;
  created_at?: string;
  updated_at?: string;
  messages?: HistoryMessage[];
}

export default function HistoryPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loadingMsgs, setLoadingMsgs] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/conversation/history?limit=100`);
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error('Failed to load conversation history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const loadMessages = async (convId: string) => {
    if (expandedId === convId) {
      setExpandedId(null);
      return;
    }
    setLoadingMsgs(convId);
    try {
      const res = await fetch(`${API_BASE}/conversation/history/${convId}`);
      if (res.ok) {
        const data = await res.json();
        setConversations(prev =>
          prev.map(c => c.id === convId ? { ...c, messages: data.messages || [] } : c)
        );
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoadingMsgs(null);
      setExpandedId(convId);
    }
  };

  const deleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleting(convId);
    try {
      const res = await fetch(`${API_BASE}/conversation/history/${convId}`, { method: 'DELETE' });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== convId));
        if (expandedId === convId) setExpandedId(null);
      }
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setDeleting(null);
    }
  };

  const filtered = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Unknown';
    try {
      return new Date(dateStr).toLocaleString([], {
        month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit'
      });
    } catch { return dateStr; }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-6 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Conversation History
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              {conversations.length} conversations stored in memory
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={fetchHistory}
            className="px-4 py-2 rounded-xl text-sm font-semibold"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            Refresh
          </motion.button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm focus:outline-none"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <History size={40} className="mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {searchQuery ? 'No matching conversations.' : 'No conversations yet. Start chatting with TARA!'}
            </p>
          </div>
        ) : (
          filtered.map((conv, idx) => (
            <motion.div
              key={conv.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="rounded-2xl overflow-hidden"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}
            >
              {/* Conversation header row */}
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => loadMessages(conv.id)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, var(--accent-primary)30, var(--accent-secondary)30)' }}
                  >
                    <MessageCircle size={16} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {conv.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {conv.category && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                        >
                          {conv.category}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <Clock size={10} />
                        {formatDate(conv.updated_at)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => deleteConversation(conv.id, e)}
                    disabled={deleting === conv.id}
                    className="p-1.5 rounded-lg transition-colors"
                    style={{
                      background: 'var(--bg-secondary)',
                      color: deleting === conv.id ? 'var(--text-muted)' : '#ef4444',
                    }}
                  >
                    <Trash2 size={14} />
                  </motion.button>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {loadingMsgs === conv.id ? (
                      <div className="w-4 h-4 border border-t-transparent rounded-full animate-spin"
                        style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }} />
                    ) : expandedId === conv.id ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </span>
                </div>
              </div>

              {/* Expanded messages */}
              <AnimatePresence>
                {expandedId === conv.id && conv.messages && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div
                      className="px-4 pb-4 space-y-2 max-h-80 overflow-y-auto"
                      style={{ borderTop: '1px solid var(--border-color)' }}
                    >
                      {conv.messages.length === 0 ? (
                        <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>
                          No messages in this conversation
                        </p>
                      ) : (
                        conv.messages.map(msg => (
                          <div
                            key={msg.id}
                            className={`flex gap-2 items-start pt-2 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
                          >
                            <div
                              className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center"
                              style={{
                                background: msg.sender === 'user'
                                  ? 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))'
                                  : 'var(--bg-secondary)',
                              }}
                            >
                              {msg.sender === 'user'
                                ? <User size={10} color="#000" />
                                : <Bot size={10} style={{ color: 'var(--accent-primary)' }} />
                              }
                            </div>
                            <div
                              className={`text-xs rounded-xl px-3 py-2 max-w-[80%] ${msg.sender === 'user' ? 'text-right' : ''}`}
                              style={{
                                background: msg.sender === 'user'
                                  ? 'linear-gradient(135deg, var(--accent-primary)25, var(--accent-secondary)25)'
                                  : 'var(--bg-secondary)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              <p className="leading-relaxed line-clamp-3">{msg.text}</p>
                              <p className="mt-1 opacity-50 text-[10px]">{msg.timestamp}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
