'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { Send, Mic, Paperclip, Smile, Square } from 'lucide-react';

interface ChatInputProps {
  onSend: (text: string) => void;
}

export default function ChatInput({ onSend }: ChatInputProps) {
  const { generating, stopGeneration, setActiveView } = useTaraStore();
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const maxCharacters = 1000;

  // Auto resize textarea height
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, [text]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || generating) return;
    onSend(text.trim());
    setText('');
    
    // Focus back on text area
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleVoiceTrigger = () => {
    setActiveView('voice');
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className="p-4 bg-bg-surface/50 border-t border-border-color shrink-0 flex flex-col gap-2 backdrop-blur-md relative z-10"
    >
      <div className="relative glass-panel rounded-2xl p-2.5 flex items-end gap-2.5 shadow-lg shadow-black/5 hover:border-accent/40 focus-within:border-accent transition-colors">
        {/* Attachment Button */}
        <button 
          type="button"
          title="Attach files"
          className="p-2.5 rounded-xl hover:bg-white/5 text-text-secondary hover:text-text-primary cursor-pointer shrink-0 transition-colors"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Text Area Input */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, maxCharacters))}
          onKeyDown={handleKeyDown}
          placeholder={generating ? "TARA is thinking..." : "Message TARA or type /help..."}
          disabled={generating}
          rows={1}
          className="flex-1 max-h-[200px] py-2 px-1 text-sm bg-transparent outline-none resize-none overflow-y-auto text-text-primary placeholder-text-muted"
        />

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0 select-none">
          {/* Emoji Trigger */}
          <button 
            type="button"
            title="Insert emoji"
            className="p-2 rounded-xl hover:bg-white/5 text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
          >
            <Smile className="w-5 h-5" />
          </button>
          
          {/* Voice Mode */}
          <button 
            type="button"
            onClick={handleVoiceTrigger}
            title="Start voice interaction"
            className="p-2 rounded-xl hover:bg-white/5 text-text-secondary hover:text-accent cursor-pointer transition-colors"
          >
            <Mic className="w-5 h-5" />
          </button>

          {/* Send / Stop Action */}
          {generating ? (
            <button
              type="button"
              onClick={stopGeneration}
              className="p-2.5 bg-red-500 hover:bg-red-600 rounded-xl text-white shadow-md shadow-red-500/10 cursor-pointer flex items-center justify-center shrink-0 transition-colors animate-pulse"
            >
              <Square className="w-4.5 h-4.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!text.trim()}
              className={`p-2.5 rounded-xl text-white shadow-md cursor-pointer flex items-center justify-center shrink-0 transition-all ${
                text.trim() 
                  ? 'bg-accent hover:bg-accent-hover shadow-accent/25 hover:scale-105' 
                  : 'bg-accent/30 text-white/50 cursor-not-allowed'
              }`}
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          )}
        </div>
      </div>
      
      {/* Footer Info */}
      <div className="flex justify-between items-center px-2 text-[10px] text-text-muted font-medium select-none">
        <span>Enter to send, Shift+Enter for new line</span>
        <span>{text.length}/{maxCharacters} chars</span>
      </div>
    </form>
  );
}
