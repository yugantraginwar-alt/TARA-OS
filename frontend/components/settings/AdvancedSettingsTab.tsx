'use client';

import React from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { Bot, Sliders, ToggleLeft, ToggleRight } from 'lucide-react';

export default function AdvancedSettingsTab() {
  const {
    advancedPluginsEnabled,
    advancedVisionEnabled,
    advancedRagEnabled,
    advancedSearchEnabled,
    advancedGraphEnabled,
    advancedAgentsEnabled,
    updateAdvancedAISettings
  } = useTaraStore();

  const toggleSetting = (key: 'plugins' | 'vision' | 'rag' | 'search' | 'graph' | 'agents', currentVal: boolean) => {
    updateAdvancedAISettings({ [key]: !currentVal });
  };

  const layers = [
    { key: 'plugins', label: 'Plugin Execution System', desc: 'Allows registered plugins to parse parameters and run scripts.', val: advancedPluginsEnabled },
    { key: 'vision', label: 'Vision & OCR Pipeline', desc: 'Abstracts screenshot, region, and object-character recognition queries.', val: advancedVisionEnabled },
    { key: 'rag', label: 'RAG Document Chunker', desc: 'Enables semantic knowledge context compilation across indexes.', val: advancedRagEnabled },
    { key: 'search', label: 'Unified Web Search Layer', desc: 'Allows agents to retrieve Ducks, Wikipedia, and GitHub repository contexts.', val: advancedSearchEnabled },
    { key: 'graph', label: 'Semantic Knowledge Graph', desc: 'Maps nodes and relationships to index associative memories.', val: advancedGraphEnabled },
    { key: 'agents', label: 'Multi-Agent Orchestration', desc: 'Coordinates tasks using autonomous Planner, Research, and Critic agents.', val: advancedAgentsEnabled },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="border-b border-border-color pb-3 select-none">
        <h2 className="font-bold text-sm tracking-wide">Advanced AI Architecture Configurations</h2>
        <p className="text-[10px] text-text-muted mt-0.5">Toggle calibration weights and modular runtime layers of TARA&apos;s reasoning block.</p>
      </div>

      <div className="space-y-4">
        {layers.map((layer) => (
          <div 
            key={layer.key} 
            className="flex items-center justify-between gap-6 p-4 bg-white/2 dark:bg-black/15 border border-border-color/60 rounded-2xl"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold text-text-primary block">{layer.label}</span>
              <p className="text-[10px] text-text-muted leading-relaxed max-w-md">{layer.desc}</p>
            </div>

            <button
              onClick={() => toggleSetting(layer.key, layer.val)}
              className="text-accent cursor-pointer transition-transform hover:scale-105"
            >
              {layer.val ? (
                <ToggleRight className="w-8 h-8 text-accent" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-text-muted" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
