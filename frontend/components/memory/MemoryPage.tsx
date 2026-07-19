'use client';

import React, { useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, 
  Search, 
  Plus, 
  Trash2, 
  Pin, 
  Edit3, 
  X
} from 'lucide-react';
import { Memory } from '@/mock/data';

export default function MemoryPage() {
  const { memories, addMemory, editMemory, deleteMemory } = useTaraStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'All' | 'Project' | 'Preference' | 'Note' | 'Pinned'>('All');

  // Modal Dialog states
  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string>('Preference');

  const [pinned, setPinned] = useState(false);

  // Filter memories
  const filteredMemories = memories.filter((m) => {
    const matchesSearch = 
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      m.text.toLowerCase().includes(searchQuery.toLowerCase());
      
    if (!matchesSearch) return false;
    
    if (activeTab === 'All') return true;
    if (activeTab === 'Pinned') return m.pinned;
    return m.category === activeTab;
  });

  const openAddModal = () => {
    setTitle('');
    setText('');
    setCategory('Preference');
    setPinned(false);
    setIsEditMode(false);
    setSelectedMemoryId(null);
    setIsOpen(true);
  };

  const openEditModal = (memory: Memory) => {
    setTitle(memory.title);
    setText(memory.text);
    setCategory(memory.category);
    setPinned(memory.pinned);
    setIsEditMode(true);
    setSelectedMemoryId(memory.id);
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) return;

    if (isEditMode && selectedMemoryId) {
      editMemory(selectedMemoryId, { title, text, category: category as any, pinned });
    } else {
      addMemory({ title, text, category: category as any, pinned });
    }
    setIsOpen(false);

  };

  const handleTogglePin = (m: Memory) => {
    editMemory(m.id, { pinned: !m.pinned });
  };

  const categoryTags = ['All', 'Project', 'Preference', 'Note', 'Pinned'] as const;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-text-primary p-6 md:p-8 space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 select-none">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent">
            Memory Bank
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Browse, search, and manage long-term preferences and context notes TARA relies on.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
        >
          <Plus className="w-4 h-4" />
          Ingest Memory
        </button>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 shrink-0 select-none">
        {/* Category tabs */}
        <div className="flex items-center bg-bg-surface/50 border border-border-color p-1 rounded-xl w-fit overflow-x-auto">
          {categoryTags.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === tab 
                  ? 'bg-accent text-white shadow shadow-accent/15' 
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="relative md:w-80">
          <Search className="w-4.5 h-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search memory records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs glass-input focus:border-accent"
          />
        </div>
      </div>

      {/* Memory Cards Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredMemories.map((m) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="glass-panel p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-accent/40 relative group"
              >
                {/* Pin Badge Trigger */}
                <button
                  onClick={() => handleTogglePin(m)}
                  className={`absolute right-4 top-4 p-1.5 rounded-lg border transition-all cursor-pointer ${
                    m.pinned 
                      ? 'bg-accent/10 border-accent/25 text-accent' 
                      : 'border-transparent text-text-muted hover:border-border-color hover:text-text-primary'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      m.category === 'Project' ? 'bg-purple-500/10 text-purple-400' :
                      m.category === 'Preference' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-emerald-500/10 text-emerald-400'
                    }`}>
                      {m.category}
                    </span>
                    <span className="text-[10px] text-text-muted font-medium">{m.date}</span>
                  </div>
                  
                  <h3 className="font-bold text-sm tracking-wide text-text-primary group-hover:text-accent transition-colors">
                    {m.title}
                  </h3>
                  
                  <p className="text-xs text-text-secondary leading-relaxed line-clamp-4">
                    {m.text}
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-border-color opacity-0 group-hover:opacity-100 transition-opacity select-none">
                  <button
                    onClick={() => openEditModal(m)}
                    className="p-1.5 rounded-lg border border-border-color hover:border-accent text-text-secondary hover:text-accent cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteMemory(m.id)}
                    className="p-1.5 rounded-lg border border-border-color hover:border-red-500/30 text-text-secondary hover:text-red-500 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredMemories.length === 0 && (
          <div className="h-[250px] flex flex-col items-center justify-center text-center space-y-4 select-none">
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-border-color flex items-center justify-center text-text-muted">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-sm">No memories found</p>
              <p className="text-xs text-text-muted mt-1">Try resetting the filter tabs or type a different search query.</p>
            </div>
          </div>
        )}
      </div>

      {/* Modal Sheet for Add/Edit Memory */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Dialog Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="glass-panel w-full max-w-lg rounded-2xl p-6 relative border border-border-color shadow-2xl z-10 flex flex-col"
            >
              {/* Close Button */}
              <button
                onClick={() => setIsOpen(false)}
                className="absolute right-4 top-4 text-text-secondary hover:text-text-primary p-1 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-5 select-none">
                <h3 className="font-display font-bold text-lg">
                  {isEditMode ? 'Modify Memory Node' : 'Ingest New Memory'}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Update default facts or contexts that structure TARA&apos;s processing weights.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Memory Title</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Code formatting rule"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                  />
                </div>

                {/* Grid Inputs for category and pins */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as 'Project' | 'Preference' | 'Note')}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    >
                      <option value="Preference">Preference</option>
                      <option value="Project">Project</option>
                      <option value="Note">Personal Note</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center gap-2.5 mt-6 border border-border-color px-3 rounded-xl bg-white/2 dark:bg-black/10 select-none">
                    <input
                      type="checkbox"
                      id="pinned"
                      checked={pinned}
                      onChange={(e) => setPinned(e.target.checked)}
                      className="accent-accent w-4 h-4 cursor-pointer"
                    />
                    <label htmlFor="pinned" className="text-text-secondary font-medium cursor-pointer">
                      Pin memory
                    </label>
                  </div>
                </div>

                {/* Text Content */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Facts / Context Details</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Enter precise text description of this memory context..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent resize-none"
                  />
                </div>

                {/* Form Buttons */}
                <div className="flex justify-end gap-3.5 pt-4 select-none">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-border-color text-text-secondary hover:text-text-primary hover:bg-white/5 font-semibold text-xs cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-accent text-white hover:bg-accent-hover font-semibold text-xs cursor-pointer transition-colors border border-white/10 shadow-lg shadow-accent/15"
                  >
                    {isEditMode ? 'Update Record' : 'Commit Memory'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
