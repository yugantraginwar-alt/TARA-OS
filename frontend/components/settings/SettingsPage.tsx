'use client';

import React, { useState } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Palette, 
  Keyboard, 
  Volume2, 
  Info,
  Check,
  Bot,
  Mic
} from 'lucide-react';


import WakeWordSettingsPage from './WakeWordSettingsPage';
import AdvancedSettingsTab from './AdvancedSettingsTab';


interface ProfileFormInputs {
  name: string;
  email: string;
  bio: string;
}

export default function SettingsPage() {
  const { 
    profile, 
    theme, 
    accentColor, 
    updateProfile, 
    setTheme, 
    setAccentColor 
  } = useTaraStore();

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'appearance' | 'voice' | 'wakeword' | 'advanced_ai' | 'shortcuts' | 'about'>('profile');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Initialize React Hook Form with current profile values
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileFormInputs>({
    defaultValues: {
      name: profile.name,
      email: profile.email,
      bio: profile.bio
    }
  });

  const onSubmit = (data: ProfileFormInputs) => {
    // Generate avatar initials from name
    const initials = data.name
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

    updateProfile({
      name: data.name,
      email: data.email,
      bio: data.bio,
      avatar: initials || 'US'
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const navTabs = [
    { id: 'profile', label: 'User Profile', icon: User },
    { id: 'appearance', label: 'Theme & Accent', icon: Palette },
    { id: 'voice', label: 'Speech Synthesis', icon: Volume2 },
    { id: 'wakeword', label: 'Wake Word Engine', icon: Mic },
    { id: 'advanced_ai', label: 'Advanced AI Config', icon: Bot },
    { id: 'shortcuts', label: 'Hotkeys', icon: Keyboard },
    { id: 'about', label: 'About OS', icon: Info },
  ] as const;


  // Custom sliders/voice mock state
  const [pitch, setPitch] = useState(1.0);
  const [rate, setRate] = useState(1.0);
  const [voiceModel, setVoiceModel] = useState('piper-crystal-high');

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden text-text-primary p-6 md:p-8 gap-8">
      
      {/* Settings Navigation Column */}
      <div className="w-full md:w-60 shrink-0 flex flex-col space-y-4 select-none">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent">
            Configuration
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Fine-tune TARA&apos;s parameters, user info cards, and layout aesthetics.
          </p>
        </div>

        <div className="flex md:flex-col bg-bg-surface/30 md:bg-transparent border border-border-color md:border-0 p-1 md:p-0 rounded-xl overflow-x-auto md:overflow-visible gap-1 pt-4">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all whitespace-nowrap md:w-full ${
                  isActive 
                    ? 'bg-accent/15 border-l-2 border-accent text-white font-bold' 
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-accent' : ''}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Settings Settings Panel Details */}
      <div className="flex-1 glass-panel rounded-2xl p-6 overflow-y-auto min-h-[300px]">

        <AnimatePresence mode="wait">
          {activeSubTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="border-b border-border-color pb-3 select-none">
                <h2 className="font-bold text-sm tracking-wide">User Profile Details</h2>
                <p className="text-[10px] text-text-muted mt-0.5">Customize your identity cards for TARA&apos;s greeting modules.</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs font-semibold">
                {/* Form fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Full Name</label>
                    <input
                      type="text"
                      placeholder="Enter full name..."
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                      {...register("name", { required: "Name is required" })}
                    />
                    {errors.name && <span className="text-[10px] text-red-500 font-bold mt-1 block">{errors.name.message}</span>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Email Address</label>
                    <input
                      type="email"
                      placeholder="E.g. user@tara.ai"
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                      {...register("email", { 
                        required: "Email is required",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Invalid email address"
                        }
                      })}
                    />
                    {errors.email && <span className="text-[10px] text-red-500 font-bold mt-1 block">{errors.email.message}</span>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-text-secondary">Bio / Context Note</label>
                  <textarea
                    rows={4}
                    placeholder="Short description of your role or goals..."
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent resize-none"
                    {...register("bio")}
                  />
                </div>

                {/* Save button and Notification alert */}
                <div className="flex justify-between items-center pt-4 select-none">
                  {saveSuccess ? (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-xs text-green-500 font-bold flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      Profile details saved successfully!
                    </motion.div>
                  ) : <div />}
                  
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-semibold cursor-pointer border border-white/10 shadow-lg shadow-accent/15 transition-all"
                  >
                    Commit Profile
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {activeSubTab === 'appearance' && (
            <motion.div
              key="appearance"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 select-none"
            >
              <div className="border-b border-border-color pb-3">
                <h2 className="font-bold text-sm tracking-wide">Theme & Layout Appearance</h2>
                <p className="text-[10px] text-text-muted mt-0.5">Toggle system-wide styling modes and neon color accents.</p>
              </div>

              {/* Theme toggle */}
              <div className="space-y-3.5">
                <span className="text-xs font-bold text-text-secondary block">Select Base Theme</span>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setTheme('dark')}
                    className={`p-5 rounded-2xl border text-center font-bold text-sm cursor-pointer transition-all ${
                      theme === 'dark' 
                        ? 'border-accent bg-accent/15 text-accent shadow shadow-accent/5' 
                        : 'border-border-color text-text-secondary hover:border-accent hover:bg-white/5'
                    }`}
                  >
                    Dark Theme
                  </button>
                  <button
                    onClick={() => setTheme('light')}
                    className={`p-5 rounded-2xl border text-center font-bold text-sm cursor-pointer transition-all ${
                      theme === 'light' 
                        ? 'border-accent bg-accent/15 text-accent shadow shadow-accent/5' 
                        : 'border-border-color text-text-secondary hover:border-accent hover:bg-white/5'
                    }`}
                  >
                    Light Theme
                  </button>
                </div>
              </div>

              {/* Accent Color picker */}
              <div className="space-y-3.5 pt-4">
                <span className="text-xs font-bold text-text-secondary block">Select Accent Hue</span>
                <div className="grid grid-cols-3 gap-4 text-xs font-bold">
                  {/* Blue */}
                  <button
                    onClick={() => setAccentColor('blue')}
                    className={`p-4 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      accentColor === 'blue' 
                        ? 'border-blue-500 bg-blue-500/10 text-blue-500 font-extrabold' 
                        : 'border-border-color text-text-secondary hover:border-blue-500/50 hover:bg-blue-500/5'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    Electric Blue
                  </button>

                  {/* Purple */}
                  <button
                    onClick={() => setAccentColor('purple')}
                    className={`p-4 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      accentColor === 'purple' 
                        ? 'border-purple-500 bg-purple-500/10 text-purple-500 font-extrabold' 
                        : 'border-border-color text-text-secondary hover:border-purple-500/50 hover:bg-purple-500/5'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                    Neon Purple
                  </button>

                  {/* Cyan */}
                  <button
                    onClick={() => setAccentColor('cyan')}
                    className={`p-4 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      accentColor === 'cyan' 
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500 font-extrabold' 
                        : 'border-border-color text-text-secondary hover:border-cyan-500/50 hover:bg-cyan-500/5'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                    Neon Cyan
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'voice' && (
            <motion.div
              key="voice"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 select-none"
            >
              <div className="border-b border-border-color pb-3">
                <h2 className="font-bold text-sm tracking-wide">Speech Synthesis (TTS) Settings</h2>
                <p className="text-[10px] text-text-muted mt-0.5">Adjust vocal tones and local audio-buffer weights for future Piper TTS modules.</p>
              </div>

              <div className="space-y-5 text-xs font-semibold text-text-secondary">
                {/* Voice model selector */}
                <div className="space-y-2">
                  <label className="text-text-secondary">Synthesis Vocal Model</label>
                  <select
                    value={voiceModel}
                    onChange={(e) => setVoiceModel(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base text-text-primary"
                  >
                    <option value="piper-crystal-high">Piper Crystal Voice (English-US, High Fidelity)</option>
                    <option value="piper-alloy-medium">Piper Alloy Voice (English-US, Medium Fidelity)</option>
                    <option value="piper-echo-soft">Piper Echo Voice (English-UK, Whispering Soft)</option>
                  </select>
                </div>

                {/* Pitch Slider */}
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between">
                    <label>Voice Pitch Modifier</label>
                    <span className="text-accent font-bold">{pitch.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.1"
                    value={pitch}
                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full accent-accent bg-white/10 rounded-lg cursor-pointer h-1.5 appearance-none"
                  />
                </div>

                {/* Rate Slider */}
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between">
                    <label>Speech Output Rate</label>
                    <span className="text-accent font-bold">{rate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={rate}
                    onChange={(e) => setRate(parseFloat(e.target.value))}
                    className="w-full accent-accent bg-white/10 rounded-lg cursor-pointer h-1.5 appearance-none"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'wakeword' && (
            <motion.div
              key="wakeword"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <WakeWordSettingsPage />
            </motion.div>
          )}

          {activeSubTab === 'advanced_ai' && (
            <motion.div
              key="advanced_ai"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <AdvancedSettingsTab />
            </motion.div>
          )}



          {activeSubTab === 'shortcuts' && (
            <motion.div
              key="shortcuts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 select-none"
            >
              <div className="border-b border-border-color pb-3">
                <h2 className="font-bold text-sm tracking-wide">System Keyboard Shortcuts</h2>
                <p className="text-[10px] text-text-muted mt-0.5">Control global TARA states using keyboard layout hotkeys.</p>
              </div>

              {/* Table of shortcuts */}
              <div className="border border-border-color rounded-2xl overflow-hidden text-xs">
                <div className="grid grid-cols-2 bg-white/5 border-b border-border-color p-3 font-bold text-text-secondary">
                  <span>Action Objective</span>
                  <span>Keyboard Bind</span>
                </div>
                
                <div className="divide-y divide-border-color">
                  <div className="grid grid-cols-2 p-3 text-text-secondary hover:text-text-primary hover:bg-white/2 transition-colors">
                    <span className="font-medium">Toggle Collapsible Sidebar</span>
                    <span className="font-mono text-accent font-bold">Ctrl + B</span>
                  </div>
                  <div className="grid grid-cols-2 p-3 text-text-secondary hover:text-text-primary hover:bg-white/2 transition-colors">
                    <span className="font-medium">Open Voice Command Portal</span>
                    <span className="font-mono text-accent font-bold">Ctrl + Shift + V</span>
                  </div>
                  <div className="grid grid-cols-2 p-3 text-text-secondary hover:text-text-primary hover:bg-white/2 transition-colors">
                    <span className="font-medium">Initiate New Conversation Thread</span>
                    <span className="font-mono text-accent font-bold">Ctrl + N</span>
                  </div>
                  <div className="grid grid-cols-2 p-3 text-text-secondary hover:text-text-primary hover:bg-white/2 transition-colors">
                    <span className="font-medium">Force Stop Answer Streams</span>
                    <span className="font-mono text-accent font-bold">Escape</span>
                  </div>
                  <div className="grid grid-cols-2 p-3 text-text-secondary hover:text-text-primary hover:bg-white/2 transition-colors">
                    <span className="font-medium">Navigate back to Dashboard</span>
                    <span className="font-mono text-accent font-bold">Ctrl + Shift + D</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6 flex flex-col items-center justify-center py-6 select-none"
            >
              <div className="w-16 h-16 rounded-2xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center animate-glow mb-2 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-white/20 animate-pulse" />
                <Bot className="w-8 h-8" />
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="font-display font-bold text-lg">TARA Assistant</h3>
                <span className="text-[10px] text-accent uppercase tracking-widest font-bold">Version 1.0.0-Beta (Phase 1)</span>
                <p className="text-xs text-text-muted max-w-sm leading-relaxed mx-auto pt-2">
                  Total Autonomous Responsive Assistant is designed to manage calendars, tasks, memory indexing, and speech telemetry client interfaces.
                </p>
              </div>

              <div className="border border-border-color bg-white/2 dark:bg-black/5 rounded-2xl p-4 w-full max-w-md text-xs font-semibold text-text-secondary space-y-2 pt-3">
                <div className="flex justify-between">
                  <span>Architecture Model</span>
                  <span className="text-text-primary">Next.js 15 (App Router)</span>
                </div>
                <div className="flex justify-between border-t border-border-color/60 pt-2">
                  <span>Logic Renderer</span>
                  <span className="text-text-primary">React 19, TypeScript</span>
                </div>
                <div className="flex justify-between border-t border-border-color/60 pt-2">
                  <span>Appearance System</span>
                  <span className="text-text-primary">Tailwind v4 (Glassmorphic Fluent)</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
