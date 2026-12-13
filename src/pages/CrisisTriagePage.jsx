import React, { useState, useRef } from 'react';
import CrisisMap from '../components/CrisisMap';
import PublicSOSForm from '../components/PublicSOSForm';
import AdminTriage from '../components/AdminTriage';
import { 
  Radio, 
  MapPin, 
  ShieldAlert, 
  Users, 
  CheckCircle2, 
  Bot, 
  RefreshCw,
  Layers,
  Sparkles
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

export default function CrisisTriagePage({
  sosReports,
  floodZones,
  stats,
  connectionStatus,
  activeToast,
  onSubmitSOS,
  onUpdateStatus,
  onSimulateTelegram,
  onRefreshAll
}) {
  const [subView, setSubView] = useState('split'); // 'split' | 'map-only' | 'triage-only'
  const [focusedIncident, setFocusedIncident] = useState(null);
  const mapSectionRef = useRef(null);

  const handleSelectReport = (report) => {
    if (!report) return;
    setFocusedIncident({ report, nonce: Date.now() });
    if (subView === 'triage-only') {
      setSubView('split');
    }
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden p-2.5 sm:p-3 space-y-2.5 font-sans select-none">
      {/* Toast Alert Banner if active */}
      {activeToast && (
        <div className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 ${
          activeToast.type === 'warning'
            ? 'bg-red-950/95 border-red-500 text-red-200'
            : activeToast.type === 'success'
            ? 'bg-emerald-950/95 border-emerald-500 text-emerald-200'
            : 'bg-cyan-950/95 border-cyan-500 text-cyan-200'
        }`}>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 animate-ping" />
            <span>{activeToast.msg}</span>
          </div>
          <span className="text-[10px] text-slate-400">Live Alert</span>
        </div>
      )}

      {/* Clean Summary & Layout Strip */}
      <div className="px-3 py-2 bg-slate-950/90 rounded-2xl border border-slate-800 shadow-lg flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold text-white">
            Live Flood SOS Overview
          </span>
          <span
            title={
              connectionStatus === 'edge-offline'
                ? 'Static browser demo mode. For real-time Telegram Bot (@flood_action_test_bot) messages, run start_all.ps1 locally and open http://localhost:5173.'
                : 'Connected to local FastAPI WebSocket & Telegram Bot backend'
            }
            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
              connectionStatus === 'connected'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                : connectionStatus === 'edge-offline'
                ? 'bg-cyan-950 text-cyan-300 border-cyan-700'
                : 'bg-amber-950 text-amber-300 border-amber-700'
            }`}
          >
            {connectionStatus === 'connected'
              ? 'Live Telegram + WS Sync'
              : connectionStatus === 'edge-offline'
              ? 'Edge Demo (Localhost for Telegram)'
              : 'Connecting...'}
          </span>
        </div>

        {/* Plain-Language Live Counters */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <span className="text-slate-400">People Waiting:</span>
            <strong className="font-mono text-red-400">{stats.total_people_at_risk}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <span className="text-slate-400">Pending SOS:</span>
            <strong className="font-mono text-amber-400">{stats.pending}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <span className="text-slate-400">Boats Sent:</span>
            <strong className="font-mono text-cyan-400">{stats.dispatched}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <span className="text-slate-400">Safe:</span>
            <strong className="font-mono text-emerald-400">{stats.resolved}</strong>
          </div>

          <button
            onClick={() => {
              sounds.playClick();
              onRefreshAll();
            }}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer"
            title="Refresh SOS Feed"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Simple View Mode Tabs */}
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-0.5 text-xs">
          <button
            onClick={() => setSubView('split')}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              subView === 'split' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Map + List
          </button>
          <button
            onClick={() => setSubView('map-only')}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              subView === 'map-only' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Full Map
          </button>
          <button
            onClick={() => setSubView('triage-only')}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              subView === 'triage-only' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Requests
          </button>
        </div>
      </div>

      {/* Compact Quick SOS Bar */}
      <div className="shrink-0">
        <PublicSOSForm onSubmitSOS={onSubmitSOS} />
      </div>

      {/* Main Workspace (Map + List / Full Map / Full List) */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {subView === 'split' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-full min-h-0">
            <div ref={mapSectionRef} className="lg:col-span-7 h-full min-h-0">
              <CrisisMap
                sosReports={sosReports}
                floodZones={floodZones}
                onUpdateStatus={onUpdateStatus}
                focusedIncident={focusedIncident}
              />
            </div>

            <div className="lg:col-span-5 h-full min-h-0 flex flex-col">
              <AdminTriage
                sosReports={sosReports}
                onUpdateStatus={onUpdateStatus}
                onSimulateTelegram={onSimulateTelegram}
                onSelectReport={handleSelectReport}
                selectedReportId={focusedIncident?.report?.id ?? null}
                compact={true}
              />
            </div>
          </div>
        )}

        {subView === 'map-only' && (
          <div className="h-full min-h-0">
            <CrisisMap
              sosReports={sosReports}
              floodZones={floodZones}
              onUpdateStatus={onUpdateStatus}
              focusedIncident={focusedIncident}
            />
          </div>
        )}

        {subView === 'triage-only' && (
          <div className="h-full min-h-0 flex flex-col">
            <AdminTriage
              sosReports={sosReports}
              onUpdateStatus={onUpdateStatus}
              onSimulateTelegram={onSimulateTelegram}
              onSelectReport={handleSelectReport}
              selectedReportId={focusedIncident?.report?.id ?? null}
              compact={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}
