'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, 
  Trash2, 
  Copy, 
  Check, 
  Edit3, 
  Cpu, 
  Sparkles,
  RefreshCw
} from 'lucide-react';
import ChatInput from './ChatInput';

// CodeBlock Helper Component
function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  return (
    <div className="my-3 rounded-xl border border-border-color bg-black/40 overflow-hidden font-mono text-xs shadow-lg">
      <div className="flex justify-between items-center px-4 py-2 bg-white/5 border-b border-border-color text-text-secondary select-none">
        <span className="text-[10px] font-bold uppercase tracking-wider text-accent">{language || 'code'}</span>
        <button 
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-text-primary text-[10px] font-medium cursor-pointer transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto">
        <code className="text-emerald-400 dark:text-emerald-300">{code}</code>
      </pre>
    </div>
  );
}

export default function ChatPage() {
  const { 
    chats, 
    activeChatId, 
    generating, 
    sendMessage, 
    deleteChatSession, 
    regenerateLastMessage, 
    editMessage,
    profile 
  } = useTaraStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  // Find active chat details
  const activeChat = chats.find(c => c.id === activeChatId);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeChat?.messages, generating]);

  // Inline markdown rendering helper
  const parseInlineMarkdown = (text: string) => {
    const boldParts = text.split(/(\*\*.*?\*\*)/g);
    return boldParts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx} className="font-bold text-accent">{part.slice(2, -2)}</strong>;
      }
      // Parse simple inline code tags: `code`
      const codeParts = part.split(/(`.*?`)/g);
      return codeParts.map((cPart, cIdx) => {
        if (cPart.startsWith('`') && cPart.endsWith('`')) {
          return (
            <code key={`${idx}-${cIdx}`} className="bg-accent/10 border border-accent/20 px-1 py-0.5 rounded text-accent font-mono text-xs">
              {cPart.slice(1, -1)}
            </code>
          );
        }
        return cPart;
      });
    });
  };

  // Main markdown rendering function
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('```')) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const lang = match ? match[1] : '';
        const code = match ? match[2] : part.slice(3, -3);
        return <CodeBlock key={idx} language={lang} code={code} />;
      }
      
      return (
        <div key={idx} className="space-y-2 mt-1">
          {part.split('\n').map((line, lIdx) => {
            if (line.trim().startsWith('- ')) {
              return (
                <ul key={lIdx} className="list-disc pl-5 text-sm my-1 space-y-1">
                  <li>{parseInlineMarkdown(line.substring(2))}</li>
                </ul>
              );
            }
            if (/^\d+\.\s/.test(line.trim())) {
              const cleanedLine = line.trim().replace(/^\d+\.\s/, '');
              return (
                <ol key={lIdx} className="list-decimal pl-5 text-sm my-1 space-y-1">
                  <li>{parseInlineMarkdown(cleanedLine)}</li>
                </ol>
              );
            }
            return (
              <p key={lIdx} className="text-sm leading-relaxed">
                {parseInlineMarkdown(line)}
              </p>
            );
          })}
        </div>
      );
    });
  };

  const handleEditSubmit = (msgId: string) => {
    if (!editText.trim()) return;
    editMessage(msgId, editText.trim());
    setEditingMessageId(null);
  };

  const handleDelete = () => {
    if (activeChatId) deleteChatSession(activeChatId);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-text-primary">
      {/* Active Session Header */}
      <div className="h-16 px-6 border-b border-border-color shrink-0 flex items-center justify-between bg-bg-surface/30 backdrop-blur-md relative z-10 select-none">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
            <Cpu className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="font-bold text-sm leading-tight tracking-wide">{activeChat ? activeChat.title : 'New AI Session'}</h2>
            <span className="text-[10px] font-semibold text-accent uppercase tracking-widest mt-0.5 block">
              {activeChat?.category || 'Autonomous Engine'}
            </span>
          </div>
        </div>

        {activeChat && (
          <div className="flex items-center gap-2">
            {/* Delete Chat */}
            <button 
              onClick={handleDelete}
              title="Delete conversation"
              className="p-2.5 rounded-xl border border-border-color hover:border-red-500/30 hover:bg-red-500/10 text-text-secondary hover:text-red-500 cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6"
      >
        <AnimatePresence initial={false}>
          {activeChat && activeChat.messages.length > 0 ? (
            activeChat.messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex gap-4 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div className={`w-9 h-9 rounded-xl border shrink-0 flex items-center justify-center font-bold text-xs select-none shadow-sm ${
                    isUser 
                      ? 'bg-accent/10 border-accent/30 text-accent' 
                      : 'bg-white/5 border-border-color text-text-primary'
                  }`}>
                    {isUser ? profile.avatar : <Bot className="w-4 h-4 text-accent animate-pulse" />}
                  </div>

                  {/* Bubble Container */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 select-none">
                      <span className="text-[10px] font-bold text-text-secondary">
                        {isUser ? profile.name : 'TARA'}
                      </span>
                      <span className="text-[9px] text-text-muted">
                        {msg.timestamp}
                      </span>
                    </div>

                    <div className={`p-4 rounded-2xl glass-panel relative group border ${
                      isUser 
                        ? 'bg-accent/5 border-accent/20 rounded-tr-none' 
                        : 'bg-bg-surface border-border-color rounded-tl-none'
                    }`}>
                      {/* Editing Message Mode */}
                      {editingMessageId === msg.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full text-xs p-3 glass-input focus:border-accent resize-y"
                            rows={3}
                          />
                          <div className="flex justify-end gap-2 text-[10px] font-bold select-none">
                            <button 
                              onClick={() => setEditingMessageId(null)}
                              className="px-2.5 py-1 rounded bg-white/5 border border-border-color text-text-secondary hover:text-text-primary cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={() => handleEditSubmit(msg.id)}
                              className="px-2.5 py-1 rounded bg-accent text-white hover:bg-accent-hover cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="prose dark:prose-invert max-w-none text-text-primary break-words">
                          {renderMarkdown(msg.text)}
                          
                          {/* Streaming Typing Dot Indicator */}
                          {!msg.text && !isUser && (
                            <div className="flex items-center gap-1 py-1 select-none">
                              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Message Actions (Edit for user / Regenerate at last for TARA) */}
                      {!editingMessageId && (
                        <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 select-none">
                          {isUser ? (
                            <button
                              onClick={() => {
                                setEditingMessageId(msg.id);
                                setEditText(msg.text);
                              }}
                              title="Edit message"
                              className="p-1.5 rounded hover:bg-white/10 border border-border-color/30 text-text-secondary hover:text-text-primary bg-bg-base/80 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          ) : (
                            index === activeChat.messages.length - 1 && (
                              <button
                                onClick={regenerateLastMessage}
                                title="Regenerate message"
                                className="p-1.5 rounded hover:bg-white/10 border border-border-color/30 text-text-secondary hover:text-accent bg-bg-base/80 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            /* Empty State Guidance */
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6 select-none"
            >
              <div className="w-16 h-16 rounded-2xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center relative shadow-lg shadow-accent/5">
                <Sparkles className="w-8 h-8 animate-pulse" />
              </div>
              <div className="max-w-md space-y-2">
                <h3 className="text-xl font-bold font-display tracking-wide">Interface Activated</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  How can I help you today? TARA is initialized in client sandbox. Here are some quick examples of questions you can ask:
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
                <button 
                  onClick={() => sendMessage("Explain Quantum Entanglement in terms of Zustand stores.")}
                  className="p-3.5 border border-border-color bg-white/2 dark:bg-black/10 rounded-xl hover:border-accent hover:bg-accent/5 transition-all text-xs font-semibold text-left text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  &ldquo;Explain Quantum Physics with code analogies&rdquo;
                </button>
                <button 
                  onClick={() => sendMessage("Show me Rust borrow checker memory rules.")}
                  className="p-3.5 border border-border-color bg-white/2 dark:bg-black/10 rounded-xl hover:border-accent hover:bg-accent/5 transition-all text-xs font-semibold text-left text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  &ldquo;How does the Rust memory model function?&rdquo;
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Form Box */}
      <ChatInput onSend={sendMessage} />
    </div>
  );
}
