import React from 'react';
import {
  X,
  MapPin,
  Bot,
  Navigation,
  Sliders,
  Ship,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export default function QuickGuideModal({
  isOpen,
  onClose,
  onSelectPage,
  onRunDemo
}) {
  if (!isOpen) return null;

  const steps = [
    {
      num: '1',
      title: 'Receive Citizen SOS',
      bn: 'SOS বার্তা গ্রহণ (ম্যাপ ও টেলিগ্রাম)',
      desc: 'Type an emergency message in বাংলা, Banglish, or English—or send it via Telegram (@flood_action_test_bot). AI extracts location, headcount & urgency automatically.',
      pageId: 'crisis-triage',
      btnLabel: 'Open SOS Map',
      color: 'text-red-400 border-red-800/60 bg-red-950/20',
      icon: MapPin
    },
    {
      num: '2',
      title: 'Optimize Rescue Boats',
      bn: 'বোট রুট অপটিমাইজ ও ব্রিজ হ্যাজার্ড',
      desc: 'In Dispatch Room, click "Find Best Routes" to calculate multi-trip boat schedules. Toggle any river channel blocked (or send a bridge collapse SOS) to see sub-500ms rerouting.',
      pageId: 'war-room',
      btnLabel: 'Open Dispatch Room',
      color: 'text-cyan-400 border-cyan-800/60 bg-cyan-950/20',
      icon: Navigation
    },
    {
      num: '3',
      title: 'Verify Math & Benchmarks',
      bn: 'অগ্রাধিকার স্কোর ও সিমুলেশন প্রমাণ',
      desc: 'Adjust urgency factor sliders (Water Rise, Vulnerability, Food, Medical) and run live Side-by-Side Simulation Benchmarks (CVRP vs Greedy vs FCFS).',
      pageId: 'ai-lab',
      btnLabel: 'Open AI Lab',
      color: 'text-purple-400 border-purple-800/60 bg-purple-950/20',
      icon: Sliders
    },
    {
      num: '4',
      title: 'Shelters & Audit Export',
      bn: 'জ্বালানি, বেড সংখ্যা ও সরকারি রিপোর্ট',
      desc: 'Refuel boats or expand shelter bed capacity (+10 beds), then export or print ISO-22301-aligned dispatch orders from the Audit Report tab.',
      pageId: 'logistics',
      btnLabel: 'Open Boats & Shelters',
      color: 'text-emerald-400 border-emerald-800/60 bg-emerald-950/20',
      icon: Ship
    }
  ];

  return (
    <div className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-slate-950 border border-slate-700 rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3.5">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-cyan-400" />
              <span>How to Use FloodAction AI (Quick Guide)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              সহজ ৪টি ধাপে জানুন কীভাবে সিস্টেমটি ব্যবহার করবেন • Rescue Dispatch &amp; Fleet Optimization Workflow
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
            aria-label="Close guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${step.color}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
                      <Icon className="w-4 h-4" />
                      Step {step.num}: {step.title}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-200">{step.bn}</div>
                  <p className="text-xs text-slate-300/90 leading-relaxed">{step.desc}</p>
                </div>

                <button
                  onClick={() => {
                    onSelectPage(step.pageId);
                    onClose();
                  }}
                  className="self-start text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 flex items-center gap-1.5 cursor-pointer transition"
                >
                  <span>{step.btnLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Telegram Bot: <strong className="text-cyan-300 font-mono">@flood_action_test_bot</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onRunDemo();
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5" /> Run Automated 1-Click Demo
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
