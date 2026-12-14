import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Map,
  Cpu,
  Ship,
  FileText,
  Volume2,
  VolumeX,
  Sparkles,
  Radio,
  AlertTriangle,
  HelpCircle,
  BookOpen
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

export default function Navbar({
  activePage,
  onSelectPage,
  totalTrapped,
  pendingSosCount = 0,
  wsConnected = false,
  soundEnabled,
  onToggleSound,
  onRunCongressDemo,
  isDemoRunning,
  onOpenGuide,
  onOpenDocs
}) {
  const [tacticalTime, setTacticalTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTacticalTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 15000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'crisis-triage', label: '1. SOS Map', icon: AlertTriangle, badge: `${pendingSosCount}`, isSos: true },
    { id: 'war-room', label: '2. Dispatch Room', icon: Map, badge: `${totalTrapped}` },
    { id: 'ai-lab', label: '3. AI Lab', icon: Cpu, badge: null },
    { id: 'logistics', label: '4. Boats & Shelters', icon: Ship, badge: null },
    { id: 'audit', label: '5. Audit Report', icon: FileText, badge: null }
  ];

  return (
    <nav className="border-b border-slate-800/90 bg-[#070b14]/95 backdrop-blur-md px-4 py-2.5 sticky top-0 z-50 text-slate-100 select-none shadow-lg font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Logo & Status */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 text-cyan-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-wide text-white">
                FloodAction AI
              </span>
              <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                wsConnected
                  ? 'text-emerald-300 bg-emerald-950/70 border-emerald-700/60'
                  : 'text-cyan-300 bg-cyan-950/70 border-cyan-700/60'
              }`}>
                <Radio className={`w-2.5 h-2.5 ${wsConnected ? 'animate-pulse' : ''}`} />
                {wsConnected ? 'Live Sync' : 'Edge Ready'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>Rescue Dispatch &amp; Route AI</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono text-[10px] text-slate-400">{tacticalTime}</span>
            </div>
          </div>
        </div>

        {/* Guided 5-Step Page Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 scrollbar-none shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  sounds.playClick();
                  onSelectPage(item.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-cyan-950/90 text-cyan-200 border border-cyan-500/60 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${item.isSos ? 'text-red-400' : isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge !== null && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    item.isSos && pendingSosCount > 0
                      ? 'bg-red-500/20 text-red-300 border border-red-500/40 font-bold'
                      : isActive
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              sounds.playClick();
              onOpenDocs?.();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-white border border-cyan-800/70 text-xs font-semibold transition cursor-pointer"
            title="Open Live YC Pitch Deck & Technical /docs"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span>/docs</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              onOpenGuide?.();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-medium transition cursor-pointer"
            title="Open beginner-friendly 4-step workflow guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            onClick={() => {
              sounds.playSonar();
              onRunCongressDemo();
            }}
            disabled={isDemoRunning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold border border-purple-400/40 shadow-md transition cursor-pointer disabled:opacity-50"
            title="Run an automated 1-click walkthrough of the platform"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isDemoRunning ? 'animate-spin' : 'text-purple-200'}`} />
            <span>{isDemoRunning ? 'Demo Running...' : 'Live Demo'}</span>
          </button>

          <button
            onClick={() => {
              const next = onToggleSound();
              if (next) sounds.playClick();
            }}
            className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition cursor-pointer"
            title={soundEnabled ? 'Mute Audio Alerts' : 'Enable Audio Alerts'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        </div>
      </div>
    </nav>
  );
}
