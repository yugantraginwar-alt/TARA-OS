'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Plus, Trash2, ToggleLeft, ToggleRight, X, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

export default function AutomationPage() {
  const { 
    automationRules, 
    executionLogs, 
    fetchAutomationRules, 
    addAutomationRule, 
    toggleAutomationRule, 
    deleteAutomationRule, 
    fetchExecutionLogs 
  } = useTaraStore();

  const [activeTab, setActiveTab] = useState<'rules' | 'logs'>('rules');

  useEffect(() => {
    fetchAutomationRules();
    fetchExecutionLogs();
    
    // Poll execution logs every 10 seconds to keep sync
    const interval = setInterval(() => {
      fetchExecutionLogs();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchAutomationRules, fetchExecutionLogs]);

  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [triggerType, setTriggerType] = useState('system_start');
  const [triggerCondition, setTriggerCondition] = useState('');
  const [actionType, setActionType] = useState('greet_user');
  const [actionValue, setActionValue] = useState('');

  const handleToggle = (id: string) => {
    toggleAutomationRule(id);
  };

  const handleDelete = (id: string) => {
    deleteAutomationRule(id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addAutomationRule({
      title: title.trim(),
      trigger_type: triggerType as any,
      trigger_condition: triggerCondition.trim() || undefined,
      action_type: actionType as any,
      action_value: actionValue.trim() || undefined,
    });
    setIsOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-text-primary p-6 md:p-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 select-none">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent">
            Automation Engine
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Program trigger event hooks and chronological system automations.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Tab Selector */}
          <div className="flex bg-bg-surface/50 border border-border-color p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('rules')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'rules' 
                  ? 'bg-accent text-white shadow shadow-accent/15' 
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Rules
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'logs' 
                  ? 'bg-accent text-white shadow shadow-accent/15' 
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Execution Logs
            </button>
          </div>

          {activeTab === 'rules' && (
            <button
              onClick={() => {
                setTitle('');
                setTriggerType('system_start');
                setTriggerCondition('');
                setActionType('greet_user');
                setActionValue('');
                setIsOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
            >
              <Plus className="w-4 h-4" />
              Create Rule
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto pr-1">
        {activeTab === 'rules' ? (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {automationRules.map((r) => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="glass-panel p-5 rounded-2xl flex flex-col justify-between space-y-5 border border-border-color hover:border-accent/40 relative group bg-white/1 dark:bg-black/10"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-accent uppercase tracking-widest flex items-center gap-1.5 select-none">
                          <Zap className="w-3.5 h-3.5" /> Event Hook
                        </span>
                        <button 
                          onClick={() => handleToggle(r.id)}
                          className="text-accent cursor-pointer transition-transform hover:scale-105"
                        >
                          {r.active ? (
                            <ToggleRight className="w-7 h-7 text-accent" />
                          ) : (
                            <ToggleLeft className="w-7 h-7 text-text-muted" />
                          )}
                        </button>
                      </div>

                      <h3 className="font-bold text-sm text-text-primary tracking-wide leading-snug">
                        {r.title}
                      </h3>

                      {/* Flow description */}
                      <div className="space-y-2 pt-1 font-semibold text-xs text-text-secondary select-none">
                        <div className="p-2.5 bg-white/2 dark:bg-black/20 border border-border-color/60 rounded-xl flex flex-col gap-0.5">
                          <span className="text-[9px] text-text-muted uppercase tracking-wider">When Trigger Fires:</span>
                          <span className="text-text-primary font-medium">
                            {r.trigger_type.replace('_', ' ').toUpperCase()} 
                            {r.trigger_condition ? ` (${r.trigger_condition})` : ''}
                          </span>
                        </div>
                        <div className="p-2.5 bg-white/2 dark:bg-black/20 border border-border-color/60 rounded-xl flex flex-col gap-0.5">
                          <span className="text-[9px] text-text-muted uppercase tracking-wider">Execute Action:</span>
                          <span className="text-text-primary font-medium">
                            {r.action_type.replace('_', ' ').toUpperCase()} 
                            {r.action_value ? `: ${r.action_value}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-3 border-t border-border-color opacity-0 group-hover:opacity-100 transition-opacity select-none">
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg border border-border-color hover:border-red-500/30 text-text-secondary hover:text-red-500 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {automationRules.length === 0 && (
              <div className="h-[200px] flex flex-col items-center justify-center text-center space-y-4 select-none">
                <div className="w-12 h-12 rounded-xl bg-white/5 border border-border-color flex items-center justify-center text-text-muted">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-sm">No automation rules configured</p>
                  <p className="text-xs text-text-muted mt-1">Tap Create Rule to program event routines.</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Logs View */
          <div className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10">
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-accent" /> Log Timeline
            </h2>
            
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {executionLogs.map((log) => (
                <div 
                  key={log.id} 
                  className="flex items-start justify-between gap-4 p-3 bg-white/2 dark:bg-black/25 border border-border-color/60 rounded-xl text-xs"
                >
                  <div className="flex gap-3 min-w-0">
                    {log.status === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-text-primary uppercase tracking-wide text-[10px] bg-accent/10 text-accent px-1.5 py-0.5 rounded border border-accent/15">
                        {log.event_name}
                      </span>
                      <p className="text-text-secondary mt-1.5 font-medium leading-relaxed">
                        {log.message}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-text-muted shrink-0 select-none">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              ))}

              {executionLogs.length === 0 && (
                <p className="text-xs text-text-muted italic text-center py-8">
                  No execution log telemetry recorded yet.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Rule Dialog Modal */}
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
                <h3 className="font-display font-bold text-lg">Program Automation Rule</h3>
                <p className="text-xs text-text-muted mt-0.5">Define events to execute OS settings and background scripts autonomously.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-text-secondary">Rule Identifier</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Overdue Alert Routine"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                  />
                </div>

                {/* Triggers & Conditions */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">System Event Trigger</label>
                    <select
                      value={triggerType}
                      onChange={(e) => setTriggerType(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base text-text-primary"
                    >
                      <option value="system_start">IF system starts</option>
                      <option value="reminder_time">IF reminder time reached</option>
                      <option value="task_overdue">IF task overdue</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Trigger Parameter / Condition</label>
                    <input
                      type="text"
                      placeholder="E.g. status='overdue'"
                      value={triggerCondition}
                      onChange={(e) => setTriggerCondition(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                    />
                  </div>
                </div>

                {/* Actions & Values */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Action Type</label>
                    <select
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base text-text-primary"
                    >
                      <option value="greet_user">THEN greet user</option>
                      <option value="notification">THEN create notification</option>
                      <option value="mark_urgent">THEN mark urgent</option>
                      <option value="desktop_action">THEN desktop action</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Action Value / Script</label>
                    <input
                      type="text"
                      placeholder="E.g. Launch Notepad / Text alert"
                      value={actionValue}
                      onChange={(e) => setActionValue(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                    />
                  </div>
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
                    Active Automation Rule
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

