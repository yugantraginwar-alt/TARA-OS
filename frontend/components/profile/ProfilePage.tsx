'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion } from 'framer-motion';
import {
  User, Mail, Code, FolderOpen, MapPin,
  Heart, Target, Monitor, Save, CheckCircle2, Edit3, Globe
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface ProfileField {
  key: string;
  label: string;
  placeholder: string;
  icon: React.ReactNode;
  hint?: string;
  type?: 'text' | 'textarea';
}

const PROFILE_FIELDS: ProfileField[] = [
  { key: 'name', label: 'Display Name', placeholder: 'Your name...', icon: <User size={16} /> },
  { key: 'email', label: 'Email', placeholder: 'your@email.com', icon: <Mail size={16} />, type: 'text' },
  { key: 'bio', label: 'Bio', placeholder: 'Tell TARA about yourself...', icon: <Edit3 size={16} />, type: 'textarea' },
  { key: 'preferred_language', label: 'Preferred Language', placeholder: 'e.g. Hinglish, English, Hindi', icon: <Globe size={16} /> },
  { key: 'coding_languages', label: 'Coding Languages', placeholder: 'e.g. Python, TypeScript, Rust', icon: <Code size={16} />, hint: 'Comma-separated' },
  { key: 'current_projects', label: 'Current Projects', placeholder: 'e.g. TARA AI, Portfolio Site', icon: <FolderOpen size={16} />, hint: 'Comma-separated' },
  { key: 'location', label: 'Location', placeholder: 'City, Country...', icon: <MapPin size={16} /> },
  { key: 'interests', label: 'Interests', placeholder: 'e.g. AI, Music, Photography', icon: <Heart size={16} />, hint: 'Comma-separated' },
  { key: 'goals', label: 'Goals', placeholder: 'e.g. Launch AI startup, Learn Rust', icon: <Target size={16} />, hint: 'Comma-separated' },
  { key: 'frequently_used_apps', label: 'Frequently Used Apps', placeholder: 'e.g. VS Code, Chrome, Notion', icon: <Monitor size={16} />, hint: 'Comma-separated' },
];

export default function ProfilePage() {
  const { profile, updateProfile } = useTaraStore();
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({
      name: profile.name || '',
      email: profile.email || '',
      bio: profile.bio || '',
      preferred_language: profile.preferred_language || '',
      coding_languages: profile.coding_languages || '',
      current_projects: profile.current_projects || '',
      location: profile.location || '',
      interests: profile.interests || '',
      goals: profile.goals || '',
      frequently_used_apps: profile.frequently_used_apps || '',
      avatar: profile.avatar || '',
    });
  }, [profile]);

  const handleChange = (key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Profile save error:', err);
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'T';
  };

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: 'transparent' }}>
      {/* Header */}
      <div className="flex-shrink-0 px-6 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              User Profile
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              TARA learns from your profile to personalize responses
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all"
            style={{
              background: saved
                ? 'linear-gradient(135deg, #00c853, #00e676)'
                : 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              color: '#000',
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
            {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Profile'}
          </motion.button>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Avatar Card */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-6 text-center"
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4"
                style={{
                  background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                  color: '#000',
                }}
              >
                {getInitials(form.name || profile.name)}
              </div>
              <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {form.name || profile.name}
              </h2>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                {form.email || profile.email}
              </p>

              <div className="space-y-2 text-left">
                <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <Globe size={12} />
                  <span>{form.preferred_language || 'Hinglish'}</span>
                </div>
                {form.location && (
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <MapPin size={12} />
                    <span>{form.location}</span>
                  </div>
                )}
                {form.coding_languages && (
                  <div className="flex items-start gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Code size={12} className="mt-0.5 flex-shrink-0" />
                    <span>{form.coding_languages}</span>
                  </div>
                )}
              </div>

              {/* Avatar initials field */}
              <div className="mt-5">
                <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>Avatar Initials</label>
                <input
                  maxLength={2}
                  value={form.avatar || ''}
                  onChange={e => handleChange('avatar', e.target.value.toUpperCase())}
                  className="w-full text-center text-lg font-bold rounded-lg px-3 py-2 focus:outline-none"
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </motion.div>

            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl p-4 mt-4"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}
            >
              <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>PROFILE COMPLETENESS</p>
              {PROFILE_FIELDS.map(f => {
                const filled = !!form[f.key]?.trim();
                return (
                  <div key={f.key} className="flex items-center gap-2 mb-1.5">
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: filled ? 'var(--accent-primary)' : 'var(--border-color)' }}
                    />
                    <span className="text-xs" style={{ color: filled ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {f.label}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          </div>

          {/* Form Fields */}
          <div className="lg:col-span-2 space-y-4">
            {PROFILE_FIELDS.map((field, idx) => (
              <motion.div
                key={field.key}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="rounded-2xl p-5"
                style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}
              >
                <label className="flex items-center gap-2 text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  <span style={{ color: 'var(--accent-primary)' }}>{field.icon}</span>
                  {field.label}
                  {field.hint && (
                    <span className="text-xs font-normal ml-1" style={{ color: 'var(--text-muted)' }}>
                      ({field.hint})
                    </span>
                  )}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    value={form[field.key] || ''}
                    onChange={e => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none transition-all"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                ) : (
                  <input
                    type="text"
                    value={form[field.key] || ''}
                    onChange={e => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-all"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
