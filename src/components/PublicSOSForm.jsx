import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  CheckCircle2,
  Loader2,
  Radio,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

const QUICK_PRESETS = [
  {
    label: 'ফেনী পরশুরাম (১০ জন)',
    text: 'ফেনী পরশুরাম ৩ তলায় ১০ জন আটকা, বোট লাগবে দ্রুত! ২ জন বৃদ্ধ ও ১ জন গর্ভবতী আছেন।'
  },
  {
    label: 'নোয়াখালী কোম্পানীগঞ্জ (১৫ জন)',
    text: 'Noakhali Companiganj Char Elahi te 15 jon pani bondi. 3 tola school chade ashi, shukna khabar ar drinking water nai!'
  },
  {
    label: 'কুমিল্লা বুড়িচং (৮ জন)',
    text: 'বুড়িচং গোমতী বাঁধ ভেঙ্গে পানি ঢুকছে, ৮ জন বাচ্চা ও পরিবার সহ পানিবন্দি, লাইফ জ্যাকেট দরকার!'
  },
  {
    label: 'সিলেট গোয়াইনঘাট (১২ জন)',
    text: 'Sylhet Gowainghat Jaflong road submerged, 12 people trapped on rooftop, need emergency rescue boat.'
  }
];

export default function PublicSOSForm({ onSubmitSOS }) {
  const [message, setMessage] = useState('');
  const [senderName, setSenderName] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmission, setLastSubmission] = useState(null);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    sounds.playSonar();

    const res = await onSubmitSOS(message.trim(), senderName.trim() || 'Public Web User');
    setIsSubmitting(false);

    if (res && res.success) {
      setLastSubmission(res.data);
      setMessage('');
    }
  };

  return (
    <div className="bg-slate-950/95 border border-slate-800 rounded-2xl p-3 shadow-lg font-sans text-slate-200 select-none">
      {/* Compact Single-Line SOS Bar */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-red-500/15 border border-red-500/40 flex items-center justify-center text-red-400">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
          </div>
          <span className="text-xs font-bold text-white whitespace-nowrap">
            Quick SOS
          </span>
        </div>

        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type emergency in বাংলা, Banglish, or English (e.g. 'ফেনী পরশুরাম ১০ জন আটকা, বোট লাগবে')"
          className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setShowOptions((v) => !v);
            }}
            className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-medium flex items-center gap-1 cursor-pointer transition"
            title="Show sample SOS messages & optional contact info"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Examples</span>
            {showOptions ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="submit"
            disabled={!message.trim() || isSubmitting}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-40 text-white font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Parsing...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Send SOS</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Expandable Examples & Optional Sender Contact */}
      {showOptions && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-medium">Try Sample:</span>
            {QUICK_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMessage(preset.text);
                }}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-800/40 hover:border-cyan-500 transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] text-slate-400">Your Name/Phone:</span>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Optional (e.g. Rahim)"
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 outline-none focus:border-slate-600 w-36"
            />
          </div>
        </div>
      )}

      {/* Compact Dismissible Confirmation Banner */}
      {lastSubmission && (
        <div className="mt-2.5 px-3 py-2 bg-emerald-950/30 border border-emerald-500/40 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold text-emerald-300">
              AI Recorded (#{lastSubmission.id}):
            </span>
            <span className="text-white font-semibold">{lastSubmission.location}</span>
            <span className="text-slate-400">•</span>
            <span className="text-cyan-300 font-mono">{lastSubmission.people_count} people</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-950 text-red-300 font-bold border border-red-800">
              {lastSubmission.priority_level} ({lastSubmission.severity_score}/5)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastSubmission(null)}
            className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            aria-label="Dismiss confirmation"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
