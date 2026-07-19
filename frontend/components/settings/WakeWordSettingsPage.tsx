'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion } from 'framer-motion';
import { Mic, Eye, Play, Square, Settings, Save, AlertCircle } from 'lucide-react';

export default function WakeWordSettingsPage() {
  const {
    wakewordEnabled,
    wakePhrase,
    wakewordSensitivity,
    wakewordTimeout,
    listenerStatus,
    fetchWakewordStatus,
    updateWakewordConfig,
    triggerWakewordSimulation
  } = useTaraStore();

  useEffect(() => {
    fetchWakewordStatus();
  }, [fetchWakewordStatus]);

  const [phraseInput, setPhraseInput] = useState(wakePhrase);
  const [sensitivityVal, setSensitivityVal] = useState(wakewordSensitivity);
  const [timeoutVal, setTimeoutVal] = useState(wakewordTimeout);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setPhraseInput(wakePhrase);
    setSensitivityVal(wakewordSensitivity);
    setTimeoutVal(wakewordTimeout);
  }, [wakePhrase, wakewordSensitivity, wakewordTimeout]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateWakewordConfig({
      wake_phrase: phraseInput,
      sensitivity: sensitivityVal,
      timeout: timeoutVal
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const toggleEngine = async () => {
    await updateWakewordConfig({ enabled: !wakewordEnabled });
  };

  const triggerSimulation = async () => {
    await triggerWakewordSimulation();
  };

  // Status mapping
  const getStatusConfig = () => {
    switch (listenerStatus) {
      case 'listening':
        return { color: 'text-green-400 bg-green-500/10 border-green-500/20', dot: 'bg-green-500 shadow-green-500/50 animate-pulse', label: 'ACTIVE / LISTENING' };
      case 'paused':
        return { color: 'text-orange-400 bg-orange-500/10 border-orange-500/20', dot: 'bg-orange-500 shadow-orange-500/50', label: 'PAUSED' };
      case 'stopped':
        return { color: 'text-text-muted bg-white/5 border-white/10', dot: 'bg-text-muted', label: 'STOPPED' };
      default:
        return { color: 'text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500 shadow-red-500/50 animate-bounce', label: 'DAEMON ERROR' };
    }
  };

  const statusConfig = getStatusConfig();


  return (
    <div className="space-y-6">
      <div className="border-b border-border-color pb-3 select-none">
        <h2 className="font-bold text-sm tracking-wide">Wake Word Engine</h2>
        <p className="text-[10px] text-text-muted mt-0.5">Configure TARA&apos;s background acoustic hook and session listeners.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Controls */}
        <div className="lg:col-span-2 space-y-6">

          <form onSubmit={handleSave} className="glass-panel p-6 rounded-2xl border border-border-color space-y-5 bg-white/1 dark:bg-black/10">
            <h2 className="text-base font-bold flex items-center gap-2 mb-2 select-none">
              <Settings className="w-4 h-4 text-accent" /> Engine Parameters
            </h2>

            {/* Phrase Editor */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary">Primary Wake Phrase</label>
              <input
                type="text"
                required
                placeholder="E.g. Hey TARA"
                value={phraseInput}
                onChange={(e) => setPhraseInput(e.target.value)}
                className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
              />
              <p className="text-[10px] text-text-muted">Currently active voice identifier (case-insensitive).</p>
            </div>

            {/* Sensitivity Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <label className="text-text-secondary">Sensitivity Threshold</label>
                <span className="text-accent">{Math.round(sensitivityVal * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sensitivityVal}
                onChange={(e) => setSensitivityVal(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-border-color rounded-lg appearance-none cursor-pointer accent-accent"
              />
              <p className="text-[10px] text-text-muted">Higher values yield instant responsiveness but increase false positives.</p>
            </div>

            {/* Session Timeout Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <label className="text-text-secondary">Session Idle Timeout</label>
                <span className="text-accent">{timeoutVal} seconds</span>
              </div>
              <input
                type="range"
                min="5"
                max="180"
                step="5"
                value={timeoutVal}
                onChange={(e) => setTimeoutVal(parseInt(e.target.value))}
                className="w-full h-1.5 bg-border-color rounded-lg appearance-none cursor-pointer accent-accent"
              />
              <p className="text-[10px] text-text-muted">Interval before conversation suspends back into wake word listening.</p>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-border-color select-none">
              {saveSuccess ? (
                <span className="text-xs text-green-400 font-semibold animate-pulse">
                  Configurations saved & applied!
                </span>
              ) : (
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Re-evaluates daemon automatically.
                </span>
              )}
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white font-medium text-xs hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
              >
                <Save className="w-3.5 h-3.5" /> Save Configuration
              </button>
            </div>
          </form>

          {/* Test & Simulation Module */}
          <div className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2 select-none">
              <Play className="w-4 h-4 text-accent" /> Simulation & Tests
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Verify WebSocket triggers and active speech transitions instantly. Triggers a mock detection event to launch the live vocal interface automatically.
            </p>

            <button
              onClick={triggerSimulation}
              disabled={!wakewordEnabled}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-accent/15 border border-accent/20 hover:bg-accent/25 text-accent font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Mic className="w-4 h-4 animate-pulse" /> Trigger Simulated Wake Detection
            </button>
          </div>
        </div>

        {/* Right column: Status Display */}
        <div className="space-y-6 select-none">
          <div className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 flex flex-col items-center text-center space-y-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-full border border-border-color flex items-center justify-center bg-white/2 dark:bg-black/20">
                <Mic className={`w-8 h-8 ${wakewordEnabled ? 'text-accent' : 'text-text-muted'}`} />
              </div>
              <div className={`absolute top-0 right-0 w-5 h-5 rounded-full border-2 border-bg-base flex items-center justify-center`}>
                <span className={`w-2.5 h-2.5 rounded-full ${statusConfig.dot}`} />
              </div>
            </div>

            <div className="space-y-2">
              <span className={`text-[10px] font-extrabold uppercase px-3 py-1 rounded-full border ${statusConfig.color}`}>
                {statusConfig.label}
              </span>
              <h3 className="font-bold text-sm text-text-primary mt-3">Acoustic Listener Daemon</h3>
              <p className="text-xs text-text-muted max-w-[200px] leading-relaxed mx-auto">
                TARA listens for the wake keyword with extremely low background thread usage.
              </p>
            </div>

            <button
              onClick={toggleEngine}
              className={`w-full py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                wakewordEnabled 
                  ? 'bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20' 
                  : 'bg-green-500/10 border-green-500/20 text-green-500 hover:bg-green-500/20'
              }`}
            >
              {wakewordEnabled ? 'Disable Listener Daemon' : 'Enable Listener Daemon'}
            </button>
          </div>

          {/* Quick Specifications */}
          <div className="glass-panel p-5 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 space-y-3.5 text-xs font-semibold">
            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Specs Architecture</span>
            <div className="flex justify-between items-center py-2 border-b border-border-color/60">
              <span className="text-text-muted font-normal">Active Speaker recognition</span>
              <span className="text-text-primary text-xs">Simulated / Stubs</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border-color/60">
              <span className="text-text-muted font-normal">Biometric Ownership check</span>
              <span className="text-text-primary text-xs">Inactive</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-text-muted font-normal">CPU Allocation</span>
              <span className="text-green-400 text-xs font-bold">&lt; 0.2%</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
