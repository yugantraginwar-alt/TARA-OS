'use client';

import React, { useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  X,
  Clock
} from 'lucide-react';
import { Reminder } from '@/mock/data';

export default function RemindersPage() {
  const { reminders, addReminder, toggleReminder, editReminder, deleteReminder } = useTaraStore();

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date(2026, 6, 17)); // Locked to match additional metadata context
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedReminderId, setSelectedReminderId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [recurrence, setRecurrence] = useState<'one-time' | 'daily' | 'weekly' | 'monthly'>('one-time');
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');

  // Months name array
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Days in month calculations
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  // Previous and next month handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Helper to extract reminders for a specific date (YYYY-MM-DD)
  const getRemindersForDate = (dateKey: string) => {
    return reminders.filter(r => {
      const rDate = new Date(r.dueDate).toISOString().split('T')[0];
      return rDate === dateKey;
    });
  };

  // Modal triggers
  const openAddModal = (dateStrDefault?: string) => {
    setTitle('');
    const todayStr = dateStrDefault || new Date().toISOString().split('T')[0];
    setDateStr(todayStr);
    setTimeStr('09:00');
    setRecurrence('one-time');
    setCategory('General');
    setMessage('');
    setIsEditMode(false);
    setSelectedReminderId(null);
    setIsOpen(true);
  };

  const openEditModal = (rem: Reminder) => {
    setTitle(rem.title);
    const dateObj = new Date(rem.dueDate);
    setDateStr(dateObj.toISOString().split('T')[0]);
    setTimeStr(dateObj.toTimeString().split(' ')[0].substring(0, 5));
    setRecurrence(rem.recurrence || 'one-time');
    setCategory(rem.category || 'General');
    setMessage(rem.message || '');
    setIsEditMode(true);
    setSelectedReminderId(rem.id);
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateStr || !timeStr) return;

    const fullIsoString = new Date(`${dateStr}T${timeStr}:00`).toISOString();

    const dataPayload = {
      title: title.trim(),
      dueDate: fullIsoString,
      recurrence,
      category,
      message: message.trim()
    };

    if (isEditMode && selectedReminderId) {
      editReminder(selectedReminderId, title.trim(), fullIsoString); // Fallback to store standard signature
      // To save custom fields we can perform store updates or edit
      useTaraStore.setState((state) => ({
        reminders: state.reminders.map(r => r.id === selectedReminderId ? { ...r, ...dataPayload } : r)
      }));
    } else {
      addReminder(dataPayload);
    }
    setIsOpen(false);
  };

  // Build grid arrays
  const days = [];
  // Filler days for the start of the week
  for (let i = 0; i < firstDayIndex; i++) {
    days.push(null);
  }
  // Days of the month
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(d);
  }

  // Filter reminders shown on lists
  const filteredList = selectedDate 
    ? reminders.filter(r => new Date(r.dueDate).toISOString().split('T')[0] === selectedDate)
    : reminders;

  const upcomingReminders = filteredList.filter(r => !r.completed);
  const completedReminders = filteredList.filter(r => r.completed);

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden text-text-primary p-6 md:p-8 gap-8">
      
      {/* Left side: Calendar Grid */}
      <div className="flex-1 flex flex-col space-y-6 select-none">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent">
              Reminders & Alarms
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Configure system alerts and monitor chronographic automation tables.
            </p>
          </div>
          <button
            onClick={() => openAddModal(selectedDate || undefined)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
          >
            <Plus className="w-4 h-4" />
            Add Reminder
          </button>
        </div>

        {/* Calendar Box */}
        <div className="glass-panel p-5 rounded-2xl flex-1 flex flex-col justify-between min-h-[350px]">
          {/* Calendar Header */}
          <div className="flex justify-between items-center pb-4 border-b border-border-color">
            <span className="font-bold text-sm tracking-wide font-display text-text-primary">
              {months[month]} {year}
            </span>
            <div className="flex items-center gap-1">
              <button 
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-white/5 border border-border-color text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <button 
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-white/5 border border-border-color text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider text-text-muted py-3">
            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
          </div>

          {/* Grid Cells */}
          <div className="grid grid-cols-7 flex-1 gap-2.5 text-xs text-center py-2">
            {days.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="w-full h-full opacity-0" />;
              }

              const formattedDay = day.toString().padStart(2, '0');
              const formattedMonth = (month + 1).toString().padStart(2, '0');
              const cellDateKey = `${year}-${formattedMonth}-${formattedDay}`;
              
              const dayReminders = getRemindersForDate(cellDateKey);
              const isSelected = selectedDate === cellDateKey;
              
              // Hardcoded today date check to match 2026-07-17 context
              const isToday = year === 2026 && month === 6 && day === 17;

              return (
                <div
                  key={`day-${day}`}
                  onClick={() => setSelectedDate(isSelected ? null : cellDateKey)}
                  className={`w-full aspect-square flex flex-col items-center justify-center rounded-xl border relative cursor-pointer group transition-all ${
                    isSelected 
                      ? 'border-accent bg-accent/15 text-white scale-105 font-bold shadow-md shadow-accent/5' 
                      : isToday 
                      ? 'border-accent bg-accent text-white font-bold' 
                      : 'border-border-color hover:border-accent hover:bg-white/2 text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <span className="font-semibold text-xs leading-none">{day}</span>
                  
                  {/* Indicators for reminders */}
                  {dayReminders.length > 0 && (
                    <div className="absolute bottom-2 flex gap-0.5 justify-center w-full">
                      {dayReminders.slice(0, 3).map((r) => (
                        <span 
                          key={r.id} 
                          className={`w-1 h-1 rounded-full ${
                            isToday ? 'bg-white' : r.completed ? 'bg-green-500' : 'bg-accent'
                          }`} 
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right side: Detailed Reminders List Panel */}
      <div className="w-full md:w-80 shrink-0 flex flex-col space-y-6">
        <div className="flex justify-between items-center select-none shrink-0">
          <span className="font-bold text-sm tracking-wide">
            {selectedDate ? `Reminders on ${selectedDate}` : 'Agenda Schedule'}
          </span>
          {selectedDate && (
            <button 
              onClick={() => setSelectedDate(null)}
              className="text-[10px] text-accent hover:underline font-semibold cursor-pointer"
            >
              Clear Filter
            </button>
          )}
        </div>

        {/* Scroll Box */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {/* Upcoming Section */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block select-none">
              Upcoming ({upcomingReminders.length})
            </span>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {upcomingReminders.map((r) => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="p-4 bg-white/2 dark:bg-black/10 border border-border-color hover:border-accent/30 rounded-2xl flex justify-between items-center group transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <button
                        onClick={() => toggleReminder(r.id)}
                        className="w-4.5 h-4.5 rounded-lg border border-border-color flex items-center justify-center hover:border-accent hover:bg-accent/5 text-accent cursor-pointer transition-colors shrink-0"
                      >
                        <Check className="w-3.5 h-3.5 opacity-0 hover:opacity-100 transition-opacity" />
                      </button>
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-xs text-text-primary truncate">{r.title}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {r.category && (
                            <span className="text-[8px] bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold px-1.5 py-0.2 rounded">
                              {r.category}
                            </span>
                          )}
                          {r.recurrence && r.recurrence !== 'one-time' && (
                            <span className="text-[8px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.2 rounded">
                              ↻ {r.recurrence}
                            </span>
                          )}
                        </div>
                        {r.message && (
                          <p className="text-[10px] text-text-secondary mt-1 italic truncate max-w-[150px]">
                            {r.message}
                          </p>
                        )}
                        <span className="text-[9px] text-text-muted mt-1 flex items-center gap-1 select-none">
                          <Clock className="w-3 h-3 text-accent" />
                          {new Date(r.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(r.dueDate).toLocaleDateString([], {month: 'short', day: 'numeric'})}
                        </span>
                      </div>
                    </div>
                    {/* Hover actions */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 select-none shrink-0">
                      <button
                        onClick={() => openEditModal(r)}
                        className="p-1 rounded hover:bg-white/10 text-text-secondary hover:text-accent cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteReminder(r.id)}
                        className="p-1 rounded hover:bg-white/10 text-text-secondary hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {upcomingReminders.length === 0 && (
                <span className="text-xs text-text-muted italic block py-4 text-center select-none">
                  No upcoming alarms.
                </span>
              )}
            </div>
          </div>

          {/* Completed Section */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block select-none">
              Completed ({completedReminders.length})
            </span>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {completedReminders.map((r) => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-4 bg-white/1 dark:bg-black/5 border border-border-color rounded-2xl flex justify-between items-center group opacity-60 hover:opacity-100 transition-opacity"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <button
                        onClick={() => toggleReminder(r.id)}
                        className="w-4.5 h-4.5 rounded-lg border border-accent bg-accent/15 flex items-center justify-center text-accent cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-xs text-text-muted line-through truncate">{r.title}</span>
                      </div>
                    </div>
                    {/* Hover delete */}
                    <button
                      onClick={() => deleteReminder(r.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-white/10 text-text-secondary hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {completedReminders.length === 0 && (
                <span className="text-xs text-text-muted italic block py-4 text-center select-none">
                  No completed alarms.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal Dialog */}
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
              className="glass-panel w-full max-w-lg rounded-2xl p-6 relative border border-border-color shadow-2xl z-10 flex flex-col animate-in"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute right-4 top-4 text-text-secondary hover:text-text-primary p-1 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-5 select-none">
                <h3 className="font-display font-bold text-lg">
                  {isEditMode ? 'Modify Alarm Details' : 'Configure New Alarm'}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Set timing tables and triggers for TARA&apos;s notification scheduler.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Reminder Title</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Meet with lead developer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                  />
                </div>

                {/* Grid for date and time */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Date</label>
                    <input
                      type="date"
                      required
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Time</label>
                    <input
                      type="time"
                      required
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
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
                      <option value="Project">Project</option>
                      <option value="Health">Health</option>
                      <option value="Routine">Routine</option>
                      <option value="Meeting">Meeting</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Recurrence</label>
                    <select
                      value={recurrence}
                      onChange={(e) => setRecurrence(e.target.value as any)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base"
                    >
                      <option value="one-time">One-time</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                {/* Message / Description */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Custom Message / Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Enter context notes or description for this alarm..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent resize-none"
                  />
                </div>

                {/* Buttons */}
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
                    {isEditMode ? 'Update Alarm' : 'Activate Alarm'}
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

