import React, { useState } from 'react';
import { Layers, ArrowRight, ArrowDown, Code2, Copy, Check } from 'lucide-react';

export function ArchitectureDiagram({ nodes = [], title = 'System Architecture', liveStats, lightMode = false }) {
  const [showMermaid, setShowMermaid] = useState(false);
  const [copied, setCopied] = useState(false);

  const mermaidText = `flowchart LR
  UI["React 19 + Leaflet UI\\n(/, /docs) on Netlify"] -->|HTTPS + WSS| API["FastAPI + WebSocket\\n+ Telegram Poller (Render)"]
  API --> AI["Gemini 2.5 Flash Parser\\n+ RF Hydrology + CVRP/Dijkstra"]
  AI --> DB[("SQLite Async\\n(sos_reports, flood_zones, docs_states)")]
  UI -.->|Offline Resilience| EDGE[("Browser Edge Cache\\nlocalStorage")]`;

  const handleCopy = () => {
    navigator.clipboard.writeText(mermaidText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const boxBase = lightMode
    ? 'bg-white border-slate-200 text-slate-800 shadow-sm'
    : 'bg-slate-900/90 border-slate-700/80 text-slate-100 shadow-lg';

  const layerColors = [
    lightMode ? 'text-cyan-700 bg-cyan-50 border-cyan-200' : 'text-cyan-300 bg-cyan-950/70 border-cyan-700/60',
    lightMode ? 'text-indigo-700 bg-indigo-50 border-indigo-200' : 'text-indigo-300 bg-indigo-950/70 border-indigo-700/60',
    lightMode ? 'text-purple-700 bg-purple-50 border-purple-200' : 'text-purple-300 bg-purple-950/70 border-purple-700/60',
    lightMode ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-emerald-300 bg-emerald-950/70 border-emerald-700/60'
  ];

  return (
    <div className={`rounded-2xl border p-4 space-y-4 ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/80 border-slate-800'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-500" />
          <h4 className={`text-sm font-bold ${lightMode ? 'text-slate-900' : 'text-white'}`}>{title}</h4>
        </div>
        <div className="flex items-center gap-2">
          {liveStats && (
            <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
              liveStats.wsConnected
                ? lightMode
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                : lightMode
                ? 'bg-amber-50 text-amber-700 border-amber-300'
                : 'bg-amber-950/70 text-amber-300 border-amber-700'
            }`}>
              Live Link: {liveStats.wsConnected ? 'WS Active' : 'Edge Fallback'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowMermaid((prev) => !prev)}
            className={`text-xs px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer transition ${
              lightMode
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showMermaid ? 'Visual Diagram' : 'Mermaid Source'}</span>
          </button>
        </div>
      </div>

      {showMermaid ? (
        <div className="relative">
          <button
            type="button"
            onClick={handleCopy}
            className="absolute top-2.5 right-2.5 text-xs px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <pre className="p-4 rounded-xl bg-slate-900 text-cyan-200 text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed">
            {mermaidText}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          {nodes.map((node, index) => (
            <div key={node.id || index} className="flex flex-col md:flex-row items-center gap-2">
              <div className={`w-full h-full rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${boxBase}`}>
                <span className={`inline-block self-start text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${layerColors[index % layerColors.length]}`}>
                  {node.layer}
                </span>
                <div className="text-xs font-bold leading-snug">{node.title}</div>
                <p className={`text-[11px] leading-relaxed ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  {node.detail}
                </p>
              </div>
              {index < nodes.length - 1 && (
                <div className="shrink-0 text-cyan-500 flex items-center justify-center">
                  <ArrowRight className="hidden md:block w-4 h-4" />
                  <ArrowDown className="md:hidden w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DataFlowDiagram({ steps = [], lightMode = false }) {
  return (
    <div className={`rounded-2xl border p-4 space-y-4 ${lightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/80 border-slate-800'}`}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h4 className={`text-sm font-bold ${lightMode ? 'text-slate-900' : 'text-white'}`}>
          End-to-End Signal &amp; Dispatch Data Flow (Input -&gt; AI -&gt; Action -&gt; Audit)
        </h4>
        <span className={`text-[11px] font-mono ${lightMode ? 'text-slate-500' : 'text-slate-400'}`}>
          Interactive Pipeline SVG
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {steps.map((item, idx) => (
          <div
            key={item.step || idx}
            className={`rounded-xl border p-3 flex flex-col gap-1.5 relative ${
              lightMode ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-900/90 border-slate-700/80'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                lightMode ? 'bg-blue-50 text-blue-700' : 'bg-cyan-950 text-cyan-300 border border-cyan-800/70'
              }`}>
                {item.step}
              </span>
              {idx < steps.length - 1 && (
                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-cyan-500" />
              )}
            </div>
            <div className={`text-xs font-bold mt-1 ${lightMode ? 'text-slate-900' : 'text-white'}`}>
              {item.title}
            </div>
            <p className={`text-[11px] leading-relaxed ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
