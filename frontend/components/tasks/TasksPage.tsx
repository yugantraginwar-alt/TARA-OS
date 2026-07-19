'use client';

import React, { useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Calendar, 
  Tag, 
  X
} from 'lucide-react';
import { Task } from '@/mock/data';

export default function TasksPage() {
  const { tasks, addTask, editTask, deleteTask, updateTaskStatus } = useTaraStore();

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [tagInput, setTagInput] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('General');
  const [recurring, setRecurring] = useState(false);
  const [recurrencePattern, setRecurrencePattern] = useState('daily');

  // Native HTML5 Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Required to allow dropping
  };

  const handleDrop = (e: React.DragEvent, status: 'todo' | 'in_progress' | 'completed') => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (id) {
      updateTaskStatus(id, status);
    }
  };

  // Modal triggers
  const openAddModal = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setTagInput('');
    setDueDate(new Date().toISOString().split('T')[0]);
    setCategory('General');
    setRecurring(false);
    setRecurrencePattern('daily');
    setIsEditMode(false);
    setSelectedTaskId(null);
    setIsOpen(true);
  };

  const openEditModal = (task: Task) => {
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setTagInput(task.tags.join(', '));
    setDueDate(task.dueDate);
    setCategory(task.category || 'General');
    setRecurring(task.recurring || false);
    setRecurrencePattern(task.recurrence_pattern || 'daily');
    setIsEditMode(true);
    setSelectedTaskId(task.id);
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagInput.split(',').map(t => t.trim()).filter(Boolean);

    const taskData = {
      title,
      description,
      priority,
      tags,
      dueDate,
      category,
      recurring,
      recurrence_pattern: recurring ? recurrencePattern : undefined
    };

    if (isEditMode && selectedTaskId) {
      editTask(selectedTaskId, taskData);
    } else {
      addTask(taskData);
    }
    setIsOpen(false);
  };

  // Group columns
  const columns = [
    { id: 'todo', label: 'Todo', color: 'border-t-sky-500' },
    { id: 'in_progress', label: 'In Progress', color: 'border-t-purple-500' },
    { id: 'completed', label: 'Completed', color: 'border-t-green-500' }
  ] as const;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-text-primary p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 select-none">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent">
            Task Planner
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Organize development goals using drag-and-drop kanban boards.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
        >
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>

      {/* Kanban Board Container */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden select-none">
        {columns.map((col) => {
          const colTasks = tasks.filter(t => t.status === col.id);
          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="flex flex-col h-full bg-bg-surface/20 border border-border-color rounded-2xl p-4 overflow-hidden"
            >
              {/* Column Header */}
              <div className={`border-t-2 ${col.color} pt-2.5 pb-4 flex justify-between items-center shrink-0`}>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm tracking-wide">{col.label}</span>
                  <span className="text-[10px] bg-accent/15 border border-accent/20 text-accent font-semibold px-2 py-0.5 rounded-full">
                    {colTasks.length}
                  </span>
                </div>
              </div>

              {/* Tasks List */}
              <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
                <AnimatePresence mode="popLayout">
                  {colTasks.map((t) => (
                    <motion.div
                      key={t.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div
                        draggable
                        onDragStart={(e) => handleDragStart(e, t.id)}
                        className="glass-panel p-4 rounded-xl space-y-3 hover:border-accent/40 active:scale-95 cursor-grab active:cursor-grabbing relative group border border-border-color bg-white/2 dark:bg-black/5"
                      >
                        <div className="space-y-1">
                          <div className="flex justify-between items-start gap-4">
                            <h3 className="font-bold text-xs leading-snug tracking-wide text-text-primary max-w-[80%] break-words">
                              {t.title}
                            </h3>
                            <span className={`text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full select-none shrink-0 ${
                              t.priority === 'high' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                              t.priority === 'medium' ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20' :
                              'bg-green-500/10 text-green-500 border border-green-500/20'
                            }`}>
                              {t.priority}
                            </span>
                          </div>
                          <p className="text-[11px] text-text-secondary leading-relaxed break-words">
                            {t.description}
                          </p>
                        </div>

                        {/* Tags, Category & Recurrence */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                          {t.category && (
                            <span className="text-[9px] font-bold bg-purple-500/10 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded-md">
                              {t.category}
                            </span>
                          )}
                          {t.recurring && (
                            <span className="text-[9px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-md">
                              ↻ {t.recurrence_pattern || 'daily'}
                            </span>
                          )}
                          {t.tags.map((tag) => (
                            <span 
                              key={tag} 
                              className="text-[9px] font-semibold bg-accent/5 border border-accent/10 text-text-secondary px-2 py-0.5 rounded-md flex items-center gap-1"
                            >
                              <Tag className="w-2.5 h-2.5 text-accent" />
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-3.5 border-t border-border-color/60 select-none">
                          <span className="text-[10px] text-text-muted flex items-center gap-1 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-accent" />
                            {t.dueDate}
                          </span>
                          
                          {/* Hover Tools */}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(t)}
                              className="p-1 rounded hover:bg-white/10 text-text-secondary hover:text-accent cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteTask(t.id)}
                              className="p-1 rounded hover:bg-white/10 text-text-secondary hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {colTasks.length === 0 && (
                  <div className="border border-dashed border-border-color rounded-2xl h-[120px] flex flex-col items-center justify-center text-center p-4">
                    <span className="text-xs text-text-muted italic">Drop tasks here</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dialog Modal for Task Creation / Modification */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="glass-panel w-full max-w-lg rounded-2xl p-6 relative border border-border-color shadow-2xl z-10 flex flex-col"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute right-4 top-4 text-text-secondary hover:text-text-primary p-1 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-5 select-none">
                <h3 className="font-display font-bold text-lg">
                  {isEditMode ? 'Modify Task Details' : 'Create New Task'}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Establish timelines and tag details for autonomous execution schedules.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Task Title</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Setup API endpoints"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                  />
                </div>

                {/* Grid for parameters */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Due Date</label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    />
                  </div>
                </div>

                {/* Grid for Category & Recurrence */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    >
                      <option value="General">General</option>
                      <option value="Feature">Feature</option>
                      <option value="Bug">Bug</option>
                      <option value="DevOps">DevOps</option>
                      <option value="Research">Research</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Recurrence</label>
                    <div className="flex gap-2 items-center">
                      <input
                        type="checkbox"
                        checked={recurring}
                        onChange={(e) => setRecurring(e.target.checked)}
                        className="accent-accent w-4 h-4 cursor-pointer"
                      />
                      <select
                        disabled={!recurring}
                        value={recurrencePattern}
                        onChange={(e) => setRecurrencePattern(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs glass-input focus:border-accent bg-bg-base disabled:opacity-50"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Tags (Comma-separated)</label>
                  <input
                    type="text"
                    placeholder="E.g. Backend, DB, UI"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Write a summary description of the task objective..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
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
                    {isEditMode ? 'Save Changes' : 'Launch Task'}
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

