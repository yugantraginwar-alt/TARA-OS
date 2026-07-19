'use client';

import React, { useState, useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Puzzle, 
  X, 
  ToggleLeft, 
  ToggleRight, 
  Sliders, 
  FileText, 
  Search, 
  Plus, 
  Network, 
  Terminal, 
  Play, 
  Loader2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function PluginsPage() {
  const { 
    pluginsList,
    documentsList,
    agentLogs,
    knowledgeGraphData,
    fetchPlugins,
    togglePlugin,
    fetchDocuments,
    indexDocument,
    fetchKnowledgeGraph,
    fetchAgentLogs,
    executeAgentOrchestration
  } = useTaraStore();

  const [activeTab, setActiveTab] = useState<'plugins' | 'documents' | 'knowledge' | 'agents'>('plugins');

  // Trigger data fetches on mount
  useEffect(() => {
    fetchPlugins();
    fetchDocuments();
    fetchKnowledgeGraph();
    fetchAgentLogs();
  }, [fetchPlugins, fetchDocuments, fetchKnowledgeGraph, fetchAgentLogs]);

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPlugin, setSelectedPlugin] = useState<any | null>(null);

  // Document index state
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('txt');
  const [docContent, setDocContent] = useState('');
  const [docSearchQuery, setDocSearchQuery] = useState('');

  // Agent execution state
  const [agentQuery, setAgentQuery] = useState('');
  const [agentOrchestrating, setAgentOrchestrating] = useState(false);

  const handleToggle = (id: string) => {
    togglePlugin(id);
  };

  const openConfigModal = (p: any) => {
    setSelectedPlugin(p);
    setIsOpen(true);
  };

  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !docContent.trim()) return;
    await indexDocument(docName, docType, docContent);
    setDocName('');
    setDocContent('');
  };

  const handleAgentExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentQuery.trim()) return;
    setAgentOrchestrating(true);
    await executeAgentOrchestration(agentQuery);
    setAgentQuery('');
    setAgentOrchestrating(false);
  };

  // Filter documents matching query
  const filteredDocs = documentsList.filter(d => 
    d.name.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
    d.file_type.toLowerCase().includes(docSearchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-text-primary p-6 md:p-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 select-none">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-text-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
            Advanced AI platform
            <span className="text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">Experimental / Preview</span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Fine-tune TARA&apos;s modular plugins, knowledge graphs, and multi-agent coordination runtimes.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-bg-surface/50 border border-border-color p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('plugins')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'plugins' 
                ? 'bg-accent text-white shadow shadow-accent/15' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Plugins
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'documents' 
                ? 'bg-accent text-white shadow shadow-accent/15' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Doc Library
          </button>
          <button
            onClick={() => setActiveTab('knowledge')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'knowledge' 
                ? 'bg-accent text-white shadow shadow-accent/15' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Knowledge Base
          </button>
          <button
            onClick={() => setActiveTab('agents')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'agents' 
                ? 'bg-accent text-white shadow shadow-accent/15' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Agent Monitor
          </button>
        </div>
      </div>

      {/* Content scroll area */}
      <div className="flex-1 overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {activeTab === 'plugins' && (
            <motion.div
              key="plugins"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {pluginsList.map((p) => (
                <div
                  key={p.id}
                  className="glass-panel p-5 rounded-2xl flex flex-col justify-between space-y-4 border border-border-color hover:border-accent/40 relative group bg-white/1 dark:bg-black/10"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-center select-none">
                      <span className="text-[10px] font-bold text-accent uppercase tracking-widest flex items-center gap-1.5">
                        <Puzzle className="w-3.5 h-3.5" /> Extension Hook
                      </span>
                      <button 
                        onClick={() => handleToggle(p.id)}
                        className="cursor-pointer transition-transform hover:scale-105"
                      >
                        {p.enabled ? (
                          <ToggleRight className="w-7 h-7 text-accent" />
                        ) : (
                          <ToggleLeft className="w-7 h-7 text-text-muted" />
                        )}
                      </button>
                    </div>

                    <h3 className="font-bold text-sm text-text-primary tracking-wide">
                      {p.name}
                    </h3>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {p.description}
                    </p>
                  </div>

                  <div className="flex justify-between items-center pt-3.5 border-t border-border-color/60 select-none">
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                      p.enabled ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-text-muted/10 text-text-muted border border-text-muted/20'
                    }`}>
                      {p.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    <button
                      onClick={() => openConfigModal(p)}
                      className="flex items-center gap-1 text-[10px] font-bold text-accent hover:underline cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" /> Configure
                    </button>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'documents' && (
            <motion.div
              key="documents"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Document Index Form */}
              <div className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 h-fit space-y-4">
                <h3 className="font-bold text-sm flex items-center gap-2 select-none">
                  <FileText className="w-4 h-4 text-accent" /> Index New Document
                </h3>
                <form onSubmit={handleDocSubmit} className="space-y-4 text-xs font-semibold">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">File Name</label>
                    <input
                      type="text"
                      required
                      placeholder="E.g. api_specification.md"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Format Type</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent bg-bg-base text-text-primary"
                    >
                      <option value="txt">TXT Document</option>
                      <option value="md">Markdown Document</option>
                      <option value="json">JSON Metadata</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Document Paragraph Context</label>
                    <textarea
                      rows={5}
                      required
                      placeholder="Paste contents of the document here..."
                      value={docContent}
                      onChange={(e) => setDocContent(e.target.value)}
                      className="w-full px-3 py-2 text-xs glass-input focus:border-accent resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full flex justify-center items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-xs hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10"
                  >
                    <Plus className="w-4 h-4" /> Parse & Semantic Index
                  </button>
                </form>
              </div>

              {/* Indexed Files List */}
              <div className="lg:col-span-2 space-y-4">
                <div className="relative select-none">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input 
                    type="text" 
                    placeholder="Search document library indexes..." 
                    value={docSearchQuery}
                    onChange={(e) => setDocSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs glass-input focus:border-accent"
                  />
                </div>

                <div className="space-y-3">
                  {filteredDocs.map((doc) => (
                    <div 
                      key={doc.id}
                      className="flex items-center justify-between p-4 bg-white/2 dark:bg-black/25 border border-border-color/60 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-accent shrink-0" />
                        <div>
                          <span className="font-semibold text-xs text-text-primary block">{doc.name}</span>
                          <span className="text-[10px] text-text-muted block mt-0.5">Format: {doc.file_type.toUpperCase()} • Size: {doc.size} bytes</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-0.5 rounded">
                        indexed
                      </span>
                    </div>
                  ))}

                  {filteredDocs.length === 0 && (
                    <p className="text-xs text-text-muted italic text-center py-8">
                      No matching documents found in library.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'knowledge' && (
            <motion.div
              key="knowledge"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 space-y-6"
            >
              <h2 className="text-base font-bold flex items-center gap-2 select-none">
                <Network className="w-4 h-4 text-accent" /> Relational Entity Nodes Graph
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Nodes list */}
                <div className="space-y-3">
                  <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Registered Nodes ({knowledgeGraphData.nodes?.length || 0})</span>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {knowledgeGraphData.nodes?.map((node: any) => (
                      <div 
                        key={node.id}
                        className="p-3 bg-white/2 dark:bg-black/20 border border-border-color/60 rounded-xl flex justify-between items-center text-xs"
                      >
                        <span className="font-bold text-text-primary">{node.label}</span>
                        <span className="text-[9px] bg-accent/15 border border-accent/20 text-accent font-semibold px-2 py-0.5 rounded-full uppercase">
                          {node.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Edges / Relationships list */}
                <div className="space-y-3">
                  <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Semantic Linking Edges ({knowledgeGraphData.edges?.length || 0})</span>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {knowledgeGraphData.edges?.map((edge: any) => (
                      <div 
                        key={edge.id}
                        className="p-3 bg-white/2 dark:bg-black/20 border border-border-color/60 rounded-xl text-xs flex justify-between items-center"
                      >
                        <span className="font-semibold text-text-secondary">{edge.source}</span>
                        <span className="text-[10px] font-bold text-accent px-2 py-0.5 rounded bg-accent/10 border border-accent/20 uppercase tracking-widest">{edge.relation}</span>
                        <span className="font-semibold text-text-secondary">{edge.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'agents' && (
            <motion.div
              key="agents"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Orchestrator query form */}
              <div className="glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 h-fit space-y-4">
                <h3 className="font-bold text-sm flex items-center gap-2 select-none">
                  <Terminal className="w-4 h-4 text-accent" /> Coordinative Agent Run
                </h3>
                <form onSubmit={handleAgentExecute} className="space-y-4 text-xs font-semibold">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Prompt / Instruction Query</label>
                    <input
                      type="text"
                      required
                      placeholder="E.g. Analyze server logs config files"
                      value={agentQuery}
                      onChange={(e) => setAgentQuery(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs glass-input focus:border-accent"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={agentOrchestrating}
                    className="w-full flex justify-center items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium text-xs hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 cursor-pointer border border-white/10 disabled:opacity-50"
                  >
                    {agentOrchestrating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Orchestrate Agents Flow
                  </button>
                </form>
              </div>

              {/* Timeline Monitor logs */}
              <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-border-color bg-white/1 dark:bg-black/10 space-y-4">
                <h3 className="font-bold text-sm select-none">Execution Log Timeline</h3>
                
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                  {agentLogs.map((log) => (
                    <div 
                      key={log.id}
                      className="flex items-start justify-between gap-4 p-3 bg-white/2 dark:bg-black/25 border border-border-color/60 rounded-xl text-xs"
                    >
                      <div className="flex gap-3">
                        <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-bold text-accent uppercase tracking-wider text-[9px] bg-accent/10 px-1.5 py-0.5 rounded border border-accent/20">
                            {log.agent_name} Agent
                          </span>
                          <p className="text-text-secondary mt-1.5 font-medium">{log.message}</p>
                        </div>
                      </div>
                      <span className="text-[10px] text-text-muted select-none">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  ))}

                  {agentLogs.length === 0 && (
                    <p className="text-xs text-text-muted italic text-center py-8">
                      No agent logs tracked. Trigger an orchestration flow.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Config Dialog Modal */}
      <AnimatePresence>
        {isOpen && selectedPlugin && (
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
                <h3 className="font-display font-bold text-lg">Plugin Integration Setup</h3>
                <span className="text-[10px] text-accent font-bold uppercase tracking-wider mt-0.5 block">{selectedPlugin.name}</span>
              </div>

              <div className="space-y-4 text-xs font-semibold text-text-secondary">
                <p className="text-xs text-text-secondary leading-relaxed">
                  {selectedPlugin.description}
                </p>

                <div className="space-y-3.5 border-t border-border-color/60 pt-4">
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Required Permissions Access</label>
                    <input
                      type="text"
                      disabled
                      value={selectedPlugin.permissions}
                      className="w-full px-3 py-2.5 text-xs glass-input bg-bg-base/50 text-text-muted select-all border-border-color cursor-not-allowed uppercase"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-text-secondary">Host Version Specification</label>
                    <input
                      type="text"
                      disabled
                      value={selectedPlugin.version}
                      className="w-full px-3 py-2.5 text-xs glass-input bg-bg-base/50 text-text-muted border-border-color cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3.5 pt-4 select-none">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-accent text-white hover:bg-accent-hover font-semibold text-xs cursor-pointer transition-colors border border-white/10 shadow-lg shadow-accent/15"
                  >
                    Save configuration
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

