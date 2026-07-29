'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion } from 'framer-motion';
import { 
  Brain, 
  Activity, 
  Cpu, 
  Sparkles,
  FolderKanban,
  CloudSun,
  Wind,
  Droplets,
  Thermometer,
  WifiOff
} from 'lucide-react';

export default function DashboardPage() {
  const { 
    tasks, 
    reminders, 
    memories, 
    aiState,
    weatherSummary,
    fetchWeatherSummary,
    setActiveView, 
    setAiState
  } = useTaraStore();

  const [cpuUsage, setCpuUsage] = useState(14);
  const [ramUsage, setRamUsage] = useState(4.2);

  // Simulating live system telemetry updates
  useEffect(() => {
    const telemetryTimer = setInterval(() => {
      setCpuUsage((prev) => {
        const delta = Math.floor(Math.random() * 7) - 3;
        const next = prev + delta;
        return Math.max(8, Math.min(28, next));
      });
      setRamUsage((prev) => {
        const delta = (Math.random() * 0.2) - 0.1;
        const next = prev + delta;
        return parseFloat(Math.max(4.0, Math.min(4.8, next)).toFixed(2));
      });
    }, 1500);

    return () => clearInterval(telemetryTimer);
  }, []);

  // Fetch live weather on mount, refresh every 10 minutes
  useEffect(() => {
    fetchWeatherSummary();
    const weatherTimer = setInterval(fetchWeatherSummary, 10 * 60 * 1000);
    return () => clearInterval(weatherTimer);
  }, [fetchWeatherSummary]);

  const activeTasks = tasks.filter(t => t.status !== 'completed');
  const pendingReminders = reminders.filter(r => !r.completed);

  // Map AI states to glow animations, titles, and text
  const stateDetails = {
    idle: { title: 'System Idle', color: 'border-cyan-500/30 text-cyan-400', glow: 'orb-glow-idle', desc: 'Awaiting instruction log...' },
    listening: { title: 'Listening', color: 'border-green-500/40 text-green-400', glow: 'orb-glow-listening', desc: 'Audio telemetry capture active...' },
    understanding: { title: 'Understanding', color: 'border-emerald-500/40 text-emerald-400', glow: 'orb-glow-listening', desc: 'Decoding context nodes...' },
    thinking: { title: 'Thinking', color: 'border-orange-500/40 text-orange-400', glow: 'orb-glow-thinking', desc: 'Traversing SQLite data weights...' },
    generating: { title: 'Generating', color: 'border-purple-500/40 text-purple-400', glow: 'orb-glow-generating', desc: 'Compiling reply streams...' },
    speaking: { title: 'Speaking', color: 'border-blue-500/40 text-blue-400', glow: 'orb-glow-speaking', desc: 'Synthesizing Piper vocal frequencies...' },
    completed: { title: 'Completed', color: 'border-emerald-500/40 text-emerald-400', glow: 'orb-glow-completed', desc: 'Command cycle done.' },
    error: { title: 'Error', color: 'border-red-500/40 text-red-500', glow: 'orb-glow-error', desc: 'Telemetry link refused.' },
  };

  const activeState = stateDetails[aiState] || stateDetails.idle;

  // Toggle state mock helper for visual verification
  const cycleState = () => {
    const states: ('idle' | 'listening' | 'thinking' | 'generating' | 'speaking')[] = ['idle', 'listening', 'thinking', 'generating', 'speaking'];
    const nextIdx = (states.indexOf(aiState as 'idle' | 'listening' | 'thinking' | 'generating' | 'speaking') + 1) % states.length;
    setAiState(states[nextIdx]);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 select-none text-text-primary">
      
      {/* Top Telemetry Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary via-accent to-text-primary bg-clip-text text-transparent">
            System Telemetry Core
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Real-time interface monitoring, visual core diagnostics, and workflow queues.
          </p>
        </div>
        <div 
          onClick={cycleState}
          className="flex items-center gap-2.5 bg-bg-surface border border-border-color px-4 py-2 rounded-xl text-xs font-bold text-accent shadow-sm cursor-pointer hover:border-accent transition-colors"
        >
          <Activity className="w-4 h-4 animate-pulse" />
          OS Mode: Hinglish Companion
        </div>
      </div>

      {/* Main Grid: Orb Center + Telemetric stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center pt-2">
        
        {/* Left Side: System Telemetry Stats */}
        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-2xl border border-border-color space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block border-b border-border-color/60 pb-2">Hardware Telemetry</span>
            
            {/* CPU Gauge */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="flex items-center gap-1"><Cpu className="w-3.5 h-3.5 text-accent" /> AI Core CPU Load</span>
                <span className="font-mono text-accent">{cpuUsage}%</span>
              </div>
              <div className="h-2 bg-white/5 border border-border-color/40 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: `${cpuUsage}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-accent to-cyan-400"
                />
              </div>
            </div>

            {/* RAM Gauge */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="flex items-center gap-1"><Activity className="w-3.5 h-3.5 text-accent" /> Memory Buffer allocation</span>
                <span className="font-mono text-accent">{ramUsage} GB / 16.0 GB</span>
              </div>
              <div className="h-2 bg-white/5 border border-border-color/40 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: `${(ramUsage / 16) * 100}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-accent to-cyan-400"
                />
              </div>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-border-color flex justify-between items-center">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-text-secondary uppercase">Memory Context</span>
              <div className="text-xl font-bold font-display text-text-primary">{memories.length} Nodes</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <Brain className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: The HUD AI Core Orb */}
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Radar Scan Radar lines */}
            <div className="absolute inset-0 rounded-full border border-accent/5 -z-10" />
            
            {/* Outer HUD Rings rotating */}
            <div className="absolute w-60 h-60 rounded-full border border-dashed border-accent/20 animate-spin-clockwise" />
            <div className="absolute w-52 h-52 rounded-full border-2 border-dashed border-accent/15 animate-spin-counter" />
            
            {/* Concentric Energy Circles */}
            <div className="absolute w-44 h-44 rounded-full border border-accent/35 flex items-center justify-center">
              <div className="w-40 h-40 rounded-full border border-dashed border-accent/30 animate-spin-clockwise" />
            </div>

            {/* Inner Pulsating Sphere (Core Orb) */}
            <motion.div 
              onClick={cycleState}
              className={`w-32 h-32 rounded-full bg-gradient-to-tr from-accent/30 via-cyan-500/20 to-accent/40 border border-accent/50 flex flex-col items-center justify-center cursor-pointer transition-all duration-700 select-none relative ${activeState.glow}`}
              animate={{ 
                scale: aiState === 'listening' ? [1, 1.1, 1] : aiState === 'thinking' ? [0.98, 1.02, 0.98] : [0.97, 1.03, 0.97]
              }}
              transition={{ repeat: Infinity, duration: aiState === 'listening' ? 1.0 : 2.5, ease: "easeInOut" }}
            >
              {/* Core Telemetric Text inside Orb */}
              <div className="text-center space-y-0.5 relative z-10 px-2">
                <Sparkles className="w-5 h-5 text-white mx-auto animate-pulse mb-1" />
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">{activeState.title}</span>
              </div>
              <div className="absolute inset-0 bg-radial-gradient from-white/10 to-transparent rounded-full pointer-events-none" />
            </motion.div>
          </div>

          {/* AI Core Telemetry readout label */}
          <div className="text-center max-w-xs space-y-1 bg-bg-surface border border-border-color py-2 px-4 rounded-xl">
            <span className="text-[9px] font-bold text-accent uppercase tracking-widest block">Core Telemetry Readout</span>
            <span className="text-[11px] text-text-secondary leading-snug font-medium block h-4">{activeState.desc}</span>
          </div>
        </div>

        {/* Right Side: Live Weather + action buttons */}
        <div className="space-y-4">
          {/* Live Weather Widget */}
          <div className="glass-panel p-5 rounded-2xl border border-border-color space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block border-b border-border-color/60 pb-2 flex items-center gap-1.5">
              <CloudSun className="w-3.5 h-3.5 text-accent" />
              Live Weather Feed
            </span>

            {!weatherSummary.loaded ? (
              <div className="flex items-center gap-2 text-xs text-text-muted animate-pulse py-2">
                <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
                Fetching atmospheric data...
              </div>
            ) : weatherSummary.weather?.error || !weatherSummary.weather ? (
              <div className="flex items-center gap-2 text-xs text-text-muted py-2">
                <WifiOff className="w-4 h-4 text-red-400" />
                <span>No live access. Check network.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* City + Condition */}
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-bold text-text-primary">{weatherSummary.weather.city}</p>
                    <p className="text-[10px] text-text-secondary capitalize">{weatherSummary.weather.condition}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold font-display text-accent">{weatherSummary.weather.temperature_c}°C</p>
                    <p className="text-[10px] text-text-muted">Feels {weatherSummary.weather.feels_like_c}°C</p>
                  </div>
                </div>
                {/* Stats Row */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-text-secondary">
                    <Droplets className="w-3 h-3 text-cyan-400" />
                    <span>{weatherSummary.weather.humidity_pct}% Humidity</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-text-secondary">
                    <Wind className="w-3 h-3 text-accent" />
                    <span>{weatherSummary.weather.wind_kph} km/h Wind</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Task Pipeline Metrics summary */}
          <div className="glass-panel p-5 rounded-2xl border border-border-color flex justify-between items-center">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-text-secondary uppercase">Active Tasks</span>
              <div className="text-xl font-bold font-display text-text-primary">{activeTasks.length} Pipeline</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <FolderKanban className="w-5 h-5" />
            </div>
          </div>
        </div>

      </div>

      {/* Agenda & Queue Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        {/* Today's Tasks */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-border-color pb-3">
            <span className="font-bold text-xs tracking-wider uppercase text-text-secondary">Today&apos;s Agenda</span>
            <span 
              onClick={() => setActiveView('tasks')}
              className="text-[10px] text-accent hover:underline cursor-pointer font-bold uppercase tracking-wide"
            >
              Configure Board
            </span>
          </div>

          <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {activeTasks.slice(0, 3).map((t) => (
              <div 
                key={t.id}
                className="p-3 bg-white/1 dark:bg-black/10 border border-border-color rounded-xl flex justify-between items-center hover:border-accent/30 transition-colors"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="font-semibold text-xs text-text-primary truncate">{t.title}</span>
                  <span className="text-[10px] text-text-muted mt-0.5 truncate">{t.description}</span>
                </div>
                <span className={`text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                  t.priority === 'high' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                  t.priority === 'medium' ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20' :
                  'bg-green-500/10 text-green-500 border border-green-500/20'
                }`}>
                  {t.priority}
                </span>
              </div>
            ))}
            {activeTasks.length === 0 && (
              <span className="text-xs text-text-muted italic block py-4 text-center">
                All clear! No tasks remaining.
              </span>
            )}
          </div>
        </div>

        {/* Reminders list */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-border-color pb-3">
            <span className="font-bold text-xs tracking-wider uppercase text-text-secondary">Alarm Scheduler</span>
            <span 
              onClick={() => setActiveView('reminders')}
              className="text-[10px] text-accent hover:underline cursor-pointer font-bold uppercase tracking-wide"
            >
              Open Calendar
            </span>
          </div>

          <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {pendingReminders.slice(0, 3).map((r) => (
              <div 
                key={r.id}
                className="p-3 bg-white/1 dark:bg-black/10 border border-border-color rounded-xl flex justify-between items-center hover:border-accent/30 transition-colors"
              >
                <span className="font-semibold text-xs text-text-primary truncate">{r.title}</span>
                <span className="text-[9px] text-text-muted shrink-0 font-medium font-mono">
                  {new Date(r.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                </span>
              </div>
            ))}
            {pendingReminders.length === 0 && (
              <span className="text-xs text-text-muted italic block py-4 text-center">
                No active alarms configured.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
