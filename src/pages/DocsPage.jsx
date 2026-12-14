import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  Lock,
  ShieldAlert,
  FileDown,
  Printer,
  Share2,
  Check,
  Sun,
  Moon,
  BookOpen,
  Zap,
  ExternalLink,
  Activity,
  Bot,
  Ship,
  Home,
  Users,
  Radio,
  Sparkles
} from 'lucide-react';
import { DEFAULT_DOCS_STATE } from '../constants/docsDefaultData';
import { evaluateDocsAccess, formatWindowDate, generateDocsMarkdown } from '../utils/docsAccess';
import { ArchitectureDiagram, DataFlowDiagram } from '../components/docs/DocsDiagrams';
import DocsTeamSection from '../components/docs/DocsTeamSection';
import DocsAdminModal from '../components/docs/DocsAdminModal';
import { API_BASE, AUTO_EDGE_ONLY } from '../hooks/useLiveUpdates';

const STORAGE_KEY = 'floodaction_docs_state_v1';

function loadLocalDocsBundle() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        published: parsed.published || DEFAULT_DOCS_STATE,
        draft: parsed.draft || parsed.published || DEFAULT_DOCS_STATE,
        versions: Array.isArray(parsed.versions) ? parsed.versions : []
      };
    }
  } catch {
    // Ignore corrupt local cache
  }
  return {
    published: DEFAULT_DOCS_STATE,
    draft: DEFAULT_DOCS_STATE,
    versions: []
  };
}

function saveLocalDocsBundle(bundle) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore quota limits
  }
}

export default function DocsPage({
  onExitDocs,
  sosReports = [],
  floodZones = [],
  stats = {},
  connectionStatus = 'connecting',
  boats = [],
  shelters = [],
  villages = [],
  optimizationResult = null,
  rerouteMetrics = null,
  logs = []
}) {
  const initialBundle = useMemo(() => loadLocalDocsBundle(), []);
  const [publishedState, setPublishedState] = useState(initialBundle.published);
  const [draftState, setDraftState] = useState(initialBundle.draft);
  const [versions, setVersions] = useState(initialBundle.versions);

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState('access');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [previewDraft, setPreviewDraft] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [viewDepth, setViewDepth] = useState('full'); // 'pitch-only' | 'full'
  const [lightMode, setLightMode] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [apiHealthProbe, setApiHealthProbe] = useState(null);
  const [nowTick, setNowTick] = useState(() => new Date());

  // Sync with backend persisted /docs state if reachable
  useEffect(() => {
    document.title = `${publishedState?.meta?.title || 'FloodAction AI'} — Live Pitch Deck & /docs`;
    if (AUTO_EDGE_ONLY) return;

    let cancelled = false;
    fetch(`${API_BASE}/api/docs/state`)
      .then((res) => (res.ok ? res.json() : null))
      .then((remote) => {
        if (cancelled || !remote || !remote.exists || !remote.published) return;
        setPublishedState(remote.published);
        setDraftState(remote.draft || remote.published);
        if (Array.isArray(remote.versions)) setVersions(remote.versions);
        saveLocalDocsBundle({
          published: remote.published,
          draft: remote.draft || remote.published,
          versions: remote.versions || []
        });
      })
      .catch(() => {
        // Silent fallback to local persisted state
      });

    return () => {
      cancelled = true;
      document.title = 'FloodAction AI — Rescue Dispatch & Route AI';
    };
  }, [publishedState?.meta?.title]);

  // Re-evaluate scheduled window periodically
  useEffect(() => {
    const id = setInterval(() => setNowTick(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const activeDoc = previewDraft && isAuthenticated ? draftState : publishedState;
  const accessCheck = useMemo(
    () => evaluateDocsAccess(activeDoc.accessControl, nowTick),
    [activeDoc.accessControl, nowTick]
  );

  // Live telemetry snapshot calculated from live app props
  const liveSnapshot = useMemo(() => {
    const totalShelterBeds = shelters.reduce((acc, s) => acc + (s.maxCap || 0), 0);
    const occupiedBeds = shelters.reduce((acc, s) => acc + (s.currentOccupancy || 0), 0);
    return {
      connectionLabel:
        connectionStatus === 'connected'
          ? 'Live FastAPI + WS Sync'
          : connectionStatus === 'edge-offline'
          ? 'Edge Offline Fallback'
          : 'Connecting / Ready',
      wsConnected: connectionStatus === 'connected',
      totalReports: sosReports.length || stats.total_reports || 0,
      pendingReports: stats.pending ?? sosReports.filter((r) => r.status === 'PENDING').length,
      dispatchedReports: stats.dispatched ?? sosReports.filter((r) => r.status === 'DISPATCHED').length,
      resolvedReports: stats.resolved ?? sosReports.filter((r) => r.status === 'RESOLVED').length,
      peopleAtRisk: stats.total_people_at_risk ?? 0,
      zonesCount: floodZones.length,
      boatsCount: boats.length,
      availableBeds: Math.max(0, totalShelterBeds - occupiedBeds),
      totalShelterBeds,
      villagesCount: villages.length,
      logsCount: logs.length,
      missionsCount: optimizationResult?.summary?.totalMissions ?? 0,
      latestRerouteMs: rerouteMetrics?.computeTimeMs ?? optimizationResult?.metrics?.computeTimeMs ?? null
    };
  }, [
    shelters,
    connectionStatus,
    sosReports,
    stats,
    floodZones.length,
    boats.length,
    villages.length,
    logs.length,
    optimizationResult,
    rerouteMetrics
  ]);

  const hasUnsavedDraft = useMemo(
    () => JSON.stringify(draftState) !== JSON.stringify(publishedState),
    [draftState, publishedState]
  );

  const handleAuthenticate = async (pin) => {
    if (!pin) return false;
    if (!AUTO_EDGE_ONLY) {
      try {
        const res = await fetch(`${API_BASE}/api/docs/verify-admin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: pin })
        });
        if (res.ok) {
          setAdminPin(pin);
          setIsAuthenticated(true);
          return true;
        }
        if (res.status === 403) return false;
      } catch {
        // Fall through to local offline check if backend unreachable
      }
    }
    if (pin === 'ERROR403') {
      setAdminPin(pin);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const syncToStorageAndBackend = async (nextPublished, nextDraft, nextVersions) => {
    saveLocalDocsBundle({
      published: nextPublished,
      draft: nextDraft,
      versions: nextVersions
    });

    if (!AUTO_EDGE_ONLY && adminPin) {
      try {
        await fetch(`${API_BASE}/api/docs/state`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': adminPin
          },
          body: JSON.stringify({
            published: nextPublished,
            draft: nextDraft,
            versions: nextVersions
          })
        });
      } catch {
        // Saved locally; backend sync will retry next save
      }
    }
  };

  const handleSaveDraft = async () => {
    await syncToStorageAndBackend(publishedState, draftState, versions);
  };

  const handlePublishLive = async () => {
    const updatedPublished = {
      ...draftState,
      meta: {
        ...draftState.meta,
        lastPublishedAt: new Date().toISOString()
      }
    };
    const snapshot = {
      versionId: `ver-${Date.now()}`,
      label: `Published v${updatedPublished.meta?.version || '2.0.0'} (${updatedPublished.accessControl?.visibilityMode})`,
      savedAt: new Date().toISOString(),
      data: updatedPublished
    };
    const nextVersions = [snapshot, ...versions].slice(0, 12);
    setPublishedState(updatedPublished);
    setDraftState(updatedPublished);
    setVersions(nextVersions);
    setPreviewDraft(false);
    await syncToStorageAndBackend(updatedPublished, updatedPublished, nextVersions);
  };

  const handleResetDefault = () => {
    setDraftState(DEFAULT_DOCS_STATE);
  };

  const handleRestoreVersion = (ver) => {
    if (ver?.data) {
      setDraftState(ver.data);
      setPreviewDraft(true);
    }
  };

  const handleExportMarkdown = () => {
    const md = generateDocsMarkdown(activeDoc, liveSnapshot);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FloodAction_AI_Docs_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}/docs`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const handlePingBackendHealth = async () => {
    setApiHealthProbe({ loading: true });
    try {
      const target = `${activeDoc.meta?.backendApiUrl || API_BASE}/api/health`;
      const res = await fetch(target);
      const json = await res.json();
      setApiHealthProbe({ loading: false, ok: res.ok, data: json });
    } catch (err) {
      setApiHealthProbe({ loading: false, ok: false, error: err.message });
    }
  };

  // Filtered pitch cards & sections for instant Global Search
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPitch = useMemo(() => {
    const list = activeDoc.pitchDeck || [];
    if (!normalizedQuery) return list;
    return list.filter(
      (s) =>
        s.title?.toLowerCase().includes(normalizedQuery) ||
        s.headline?.toLowerCase().includes(normalizedQuery) ||
        s.body?.toLowerCase().includes(normalizedQuery) ||
        (s.bullets || []).some((b) => b.toLowerCase().includes(normalizedQuery))
    );
  }, [activeDoc.pitchDeck, normalizedQuery]);

  const filteredSections = useMemo(() => {
    const list = activeDoc.sections || [];
    if (!normalizedQuery) return list;
    return list.filter(
      (s) =>
        s.title?.toLowerCase().includes(normalizedQuery) ||
        s.summary?.toLowerCase().includes(normalizedQuery) ||
        (s.bullets || []).some((b) => b.toLowerCase().includes(normalizedQuery))
    );
  }, [activeDoc.sections, normalizedQuery]);

  const shellClass = lightMode
    ? 'h-screen w-screen overflow-y-auto select-text bg-slate-100 text-slate-900 print:h-auto print:overflow-visible'
    : 'h-screen w-screen overflow-y-auto select-text bg-[#060a13] text-slate-100 print:h-auto print:overflow-visible';

  const cardClass = lightMode
    ? 'bg-white border-slate-200 shadow-sm text-slate-800'
    : 'bg-slate-950/90 border-slate-800 shadow-xl text-slate-200';

  return (
    <div className={`${shellClass} flex flex-col font-sans`}>
      {/* Top Documentation Navbar (hidden in print) */}
      <header className={`sticky top-0 z-50 border-b backdrop-blur-md px-4 py-2.5 print:hidden ${
        lightMode ? 'bg-white/95 border-slate-200 text-slate-900' : 'bg-[#070b14]/95 border-slate-800 text-slate-100'
      }`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExitDocs}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                lightMode
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Live App</span>
            </button>

            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-500" />
              <span className="text-sm font-bold">{activeDoc.meta?.title || 'FloodAction AI'}</span>
              <code className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                lightMode ? 'bg-slate-200 text-slate-700' : 'bg-slate-800 text-cyan-300'
              }`}>
                /docs
              </code>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                accessCheck.isPublic
                  ? lightMode
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                  : lightMode
                  ? 'bg-red-50 text-red-700 border-red-300'
                  : 'bg-red-950/80 text-red-300 border-red-700'
              }`}>
                {accessCheck.isPublic ? (accessCheck.mode === 'scheduled' ? 'SCHEDULED LIVE' : 'PUBLIC ON') : '403 LOCKED'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search docs & APIs..."
                className={`pl-8 pr-3 py-1 rounded-xl border text-xs outline-none w-44 sm:w-52 ${
                  lightMode
                    ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-500'
                    : 'bg-slate-900 border-slate-700 text-slate-100 focus:border-cyan-500'
                }`}
              />
            </div>

            {/* 2-min Pitch vs 10-min Tech Docs Toggle */}
            <div className={`rounded-xl border p-0.5 flex text-[11px] ${
              lightMode ? 'bg-slate-100 border-slate-300' : 'bg-slate-900 border-slate-800'
            }`}>
              <button
                type="button"
                onClick={() => setViewDepth('pitch-only')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  viewDepth === 'pitch-only'
                    ? 'bg-cyan-600 text-white font-semibold'
                    : lightMode
                    ? 'text-slate-600'
                    : 'text-slate-400'
                }`}
              >
                2m Pitch
              </button>
              <button
                type="button"
                onClick={() => setViewDepth('full')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  viewDepth === 'full'
                    ? 'bg-cyan-600 text-white font-semibold'
                    : lightMode
                    ? 'text-slate-600'
                    : 'text-slate-400'
                }`}
              >
                Full Docs
              </button>
            </div>

            {/* Exports */}
            <button
              type="button"
              onClick={handleExportMarkdown}
              className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1 cursor-pointer ${
                lightMode ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
              title="Download Markdown"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden md:inline">.md</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1 cursor-pointer ${
                lightMode ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
              title="Print / Export PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden md:inline">PDF</span>
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1 cursor-pointer ${
                lightMode ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{copiedShare ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLightMode((prev) => !prev)}
              className={`p-1.5 rounded-xl border cursor-pointer ${
                lightMode ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
              title="Toggle Light / Dark Reader Mode"
            >
              {lightMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setAdminInitialTab('access');
                setIsAdminOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Draft Preview Banner */}
      {isAuthenticated && hasUnsavedDraft && (
        <div className="bg-amber-950/90 border-b border-amber-700 px-4 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span>
            Admin Preview Mode: You have unpublished edits ({previewDraft ? 'Viewing Draft' : 'Viewing Published'}).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewDraft((prev) => !prev)}
              className="px-2.5 py-1 rounded bg-amber-900 border border-amber-600 text-white font-semibold cursor-pointer"
            >
              {previewDraft ? 'Switch to Published View' : 'Preview Draft Changes'}
            </button>
            <button
              type="button"
              onClick={handlePublishLive}
              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Publish Now
            </button>
          </div>
        </div>
      )}

      {/* 403 / Restricted Screen when OFF or Outside Scheduled Window */}
      {!accessCheck.isPublic && !(previewDraft && isAuthenticated) ? (
        <main className="flex-1 flex items-center justify-center p-6">
          <div className={`max-w-lg w-full rounded-3xl border p-8 text-center space-y-4 ${cardClass}`}>
            <div className="w-14 h-14 rounded-2xl bg-red-950/80 border border-red-600/60 text-red-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-red-400">
              HTTP 403 • /docs Access Restricted
            </div>
            <h1 className="text-2xl font-bold">Documentation Currently Not Available</h1>
            <p className={`text-sm leading-relaxed ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              {accessCheck.reason}
            </p>
            {activeDoc.accessControl?.visibilityMode === 'scheduled' && (
              <div className={`text-xs font-mono p-3 rounded-xl border ${
                lightMode ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}>
                Configured Window: {formatWindowDate(activeDoc.accessControl.startAt)} &rarr;{' '}
                {formatWindowDate(activeDoc.accessControl.endAt)}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onExitDocs}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
              >
                Open Live FloodAction Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminInitialTab('access');
                  setIsAdminOpen(true);
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                  lightMode ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-200'
                }`}
              >
                <Lock className="w-3.5 h-3.5" /> Admin Unlock / Reschedule
              </button>
            </div>
          </div>
        </main>
      ) : (
        /* Public /docs Content */
        <div className="max-w-7xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
          {/* Sticky Sidebar Table of Contents */}
          <aside className="lg:col-span-3 hidden lg:block print:hidden">
            <div className={`sticky top-20 rounded-2xl border p-4 space-y-4 max-h-[82vh] overflow-y-auto ${cardClass}`}>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-500">
                  Navigation Index
                </div>
                <div className={`text-xs mt-0.5 ${lightMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  2-min Pitch &bull; 10-min Deep Eval
                </div>
              </div>

              <nav className="space-y-1 text-xs">
                <a href="#section-live-sync" className="block px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 font-semibold">
                  Live System Telemetry
                </a>
                <a href="#section-pitch-deck" className="block px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 font-semibold">
                  A. YC-Style Pitch Deck
                </a>
                <a href="#section-team" className="block px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 font-semibold">
                  Team ERROR 403 Grid
                </a>
                {viewDepth === 'full' && (
                  <div className="pt-2 border-t border-slate-800/60 space-y-1">
                    {filteredSections.map((sec) => (
                      <a
                        key={sec.id}
                        href={`#sec-${sec.id}`}
                        className={`block px-2.5 py-1 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 truncate ${
                          lightMode ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        {sec.badge}. {sec.title}
                      </a>
                    ))}
                  </div>
                )}
              </nav>

              <div className={`pt-3 border-t text-[11px] space-y-1 ${lightMode ? 'border-slate-200 text-slate-600' : 'border-slate-800 text-slate-400'}`}>
                <div>Window: <strong className="text-cyan-400">{activeDoc.accessControl?.scheduleLabel || 'Public ON'}</strong></div>
                <div>Updated: {formatWindowDate(activeDoc.meta?.lastPublishedAt)}</div>
              </div>
            </div>
          </aside>

          {/* Main Document Body */}
          <main className="lg:col-span-9 space-y-6">
            {/* Hero Banner */}
            <section className={`rounded-3xl border p-6 sm:p-8 space-y-4 ${
              lightMode
                ? 'bg-gradient-to-br from-white via-cyan-50/50 to-blue-50 border-slate-200 shadow-sm'
                : 'bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950/40 border-cyan-500/30 shadow-2xl'
            }`}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/40 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> YC-Style Pitch + Technical Whitepaper
                </span>
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/40 font-semibold">
                  {activeDoc.team?.teamName} • v{activeDoc.meta?.version || '2.0.0'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {activeDoc.meta?.title || 'FloodAction AI'}
              </h1>
              <p className={`text-sm sm:text-base max-w-3xl leading-relaxed ${lightMode ? 'text-slate-600' : 'text-slate-300'}`}>
                {activeDoc.meta?.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onExitDocs}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow"
                >
                  <Zap className="w-3.5 h-3.5" /> Launch Live Command Center
                </button>
                <a
                  href={`${activeDoc.meta?.backendApiUrl || 'https://floodaction-ai-backend.onrender.com'}/docs`}
                  target="_blank"
                  rel="noreferrer"
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                    lightMode ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" /> FastAPI Swagger (/docs)
                </a>
                <a
                  href={activeDoc.meta?.repoUrl || 'https://github.com/ahmedmdshojib006-bot/floodaction-ai'}
                  target="_blank"
                  rel="noreferrer"
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                    lightMode ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" /> GitHub Repository
                </a>
              </div>
            </section>

            {/* Real-Time Auto-Synced Telemetry Grid */}
            <section id="section-live-sync" className={`rounded-2xl border p-5 space-y-3 ${cardClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radio className={`w-4 h-4 ${liveSnapshot.wsConnected ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'}`} />
                  <h2 className="text-sm font-bold uppercase tracking-wider">
                    Live Synchronized System State
                  </h2>
                </div>
                <span className="text-xs font-mono text-cyan-400">{liveSnapshot.connectionLabel}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className={`p-3 rounded-xl border ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center gap-1.5 text-slate-400"><Bot className="w-3.5 h-3.5 text-cyan-400" /> Live SOS Reports</div>
                  <div className="text-xl font-bold font-mono mt-1">{liveSnapshot.totalReports}</div>
                  <div className="text-[11px] text-slate-400">{liveSnapshot.pendingReports} pending • {liveSnapshot.resolvedReports} safe</div>
                </div>
                <div className={`p-3 rounded-xl border ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center gap-1.5 text-slate-400"><Users className="w-3.5 h-3.5 text-red-400" /> People At Risk</div>
                  <div className="text-xl font-bold font-mono text-red-400 mt-1">{liveSnapshot.peopleAtRisk}</div>
                  <div className="text-[11px] text-slate-400">{liveSnapshot.zonesCount} monitored flood zones</div>
                </div>
                <div className={`p-3 rounded-xl border ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center gap-1.5 text-slate-400"><Ship className="w-3.5 h-3.5 text-emerald-400" /> Rescue Fleet</div>
                  <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{liveSnapshot.boatsCount} Boats</div>
                  <div className="text-[11px] text-slate-400">{liveSnapshot.missionsCount} active CVRP trips</div>
                </div>
                <div className={`p-3 rounded-xl border ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center gap-1.5 text-slate-400"><Home className="w-3.5 h-3.5 text-amber-400" /> Shelter Beds</div>
                  <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                    {liveSnapshot.availableBeds}/{liveSnapshot.totalShelterBeds}
                  </div>
                  <div className="text-[11px] text-slate-400">{liveSnapshot.logsCount} audit log entries</div>
                </div>
              </div>
            </section>

            {/* A. YC-STYLE PITCH DECK */}
            <section id="section-pitch-deck" className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-xl font-extrabold">A. Y Combinator–Style Pitch Deck</h2>
                  <p className={`text-xs ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                    Executive narrative covering Problem, Solution, Market, Business Model, Traction, Unique Advantage &amp; Vision.
                  </p>
                </div>
                <span className="text-xs font-mono text-cyan-400">{filteredPitch.length} Slides</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPitch.map((slide, idx) => (
                  <article key={slide.id} className={`rounded-2xl border p-5 space-y-2.5 ${cardClass}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-cyan-500 uppercase">
                        Slide {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        lightMode ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-slate-300'
                      }`}>
                        {slide.title}
                      </span>
                    </div>
                    {slide.headline && <h3 className="text-base font-bold leading-snug">{slide.headline}</h3>}
                    <p className={`text-xs leading-relaxed ${lightMode ? 'text-slate-600' : 'text-slate-300'}`}>
                      {slide.body}
                    </p>
                    {slide.bullets?.length > 0 && (
                      <ul className={`text-xs space-y-1 pt-1 list-disc list-inside ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                        {slide.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </section>

            {/* REQUIRED TEAM SHOWCASE GRID */}
            <DocsTeamSection
              team={activeDoc.team}
              lightMode={lightMode}
              onOpenTeamAdmin={() => {
                setAdminInitialTab('team');
                setIsAdminOpen(true);
              }}
            />

            {/* FULL TECHNICAL DOCUMENTATION SECTIONS B - O */}
            {viewDepth === 'full' && (
              <section className="space-y-5 pt-2">
                <div className="border-b border-slate-800 pb-2 flex items-center justify-between">
                  <h2 className="text-xl font-extrabold">Technical Architecture, APIs &amp; Operations Whitepaper</h2>
                  <span className="text-xs font-mono text-slate-400">{filteredSections.length} Modules</span>
                </div>

                {filteredSections.map((sec) => (
                  <article key={sec.id} id={`sec-${sec.id}`} className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${cardClass}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 font-mono font-bold text-xs flex items-center justify-center">
                          {sec.badge}
                        </span>
                        <h3 className="text-lg font-bold">{sec.title}</h3>
                      </div>
                      <a
                        href={`#sec-${sec.id}`}
                        className="text-xs font-mono text-slate-500 hover:text-cyan-400"
                      >
                        #{sec.id}
                      </a>
                    </div>

                    {sec.summary && (
                      <p className={`text-xs sm:text-sm leading-relaxed ${lightMode ? 'text-slate-700' : 'text-slate-300'}`}>
                        {sec.summary}
                      </p>
                    )}

                    {/* Dynamic Diagrams & Interactive Embeds inside Matching Technical Sections */}
                    {sec.id === 'architecture' && (
                      <ArchitectureDiagram
                        nodes={activeDoc.diagrams?.architectureNodes}
                        title={activeDoc.diagrams?.architectureTitle}
                        liveStats={liveSnapshot}
                        lightMode={lightMode}
                      />
                    )}

                    {sec.id === 'data-flow' && (
                      <DataFlowDiagram
                        steps={activeDoc.diagrams?.dataFlowSteps}
                        lightMode={lightMode}
                      />
                    )}

                    {sec.id === 'api-docs' && (
                      <div className={`p-3.5 rounded-xl border space-y-2 ${
                        lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/80 border-slate-800'
                      }`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold flex items-center gap-1.5">
                            <Activity className="w-4 h-4 text-emerald-400" /> Live Backend Endpoint Probe
                          </span>
                          <button
                            type="button"
                            onClick={handlePingBackendHealth}
                            className="text-xs px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                          >
                            {apiHealthProbe?.loading ? 'Pinging...' : 'Ping GET /api/health'}
                          </button>
                        </div>
                        {apiHealthProbe && !apiHealthProbe.loading && (
                          <pre className="text-[11px] font-mono p-2.5 rounded-lg bg-slate-950 text-emerald-300 overflow-x-auto border border-slate-800">
                            {apiHealthProbe.ok
                              ? JSON.stringify(apiHealthProbe.data, null, 2)
                              : `Error: ${apiHealthProbe.error}`}
                          </pre>
                        )}
                      </div>
                    )}

                    {sec.bullets?.length > 0 && (
                      <ul className={`text-xs sm:text-sm space-y-1.5 list-disc list-inside ${
                        lightMode ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        {sec.bullets.map((b, i) => (
                          <li key={i} className="leading-relaxed">{b}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </section>
            )}
          </main>
        </div>
      )}

      {isAdminOpen && (
        <DocsAdminModal
          isOpen={isAdminOpen}
          initialTab={adminInitialTab}
          onClose={() => setIsAdminOpen(false)}
          isAuthenticated={isAuthenticated}
          adminPin={adminPin}
          onAuthenticate={handleAuthenticate}
          draftState={draftState}
          onUpdateDraft={(next) => {
            setDraftState(next);
            setPreviewDraft(true);
          }}
          onSaveDraft={handleSaveDraft}
          onPublishLive={handlePublishLive}
          onResetDefault={handleResetDefault}
          versions={versions}
          onRestoreVersion={handleRestoreVersion}
          hasUnsavedDraft={hasUnsavedDraft}
        />
      )}
    </div>
  );
}
