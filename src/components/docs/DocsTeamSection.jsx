import React, { useState } from 'react';
import { Mail, Users, Edit3 } from 'lucide-react';

function MemberAvatar({ name, avatarUrl, lightMode }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = (name || 'TM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (avatarUrl && !imgFailed) {
    return (
      <div className={`w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 shadow-sm ${
        lightMode ? 'border-cyan-500/40 bg-slate-100' : 'border-cyan-500/50 bg-slate-800'
      }`}>
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-20 h-20 rounded-2xl shrink-0 border-2 flex items-center justify-center font-bold text-xl tracking-wide shadow-sm ${
        lightMode
          ? 'bg-gradient-to-br from-cyan-600 to-blue-700 text-white border-cyan-400/50'
          : 'bg-gradient-to-br from-cyan-700/80 to-indigo-800/80 text-cyan-100 border-cyan-500/40'
      }`}
      aria-label={name}
    >
      {initials || 'E4'}
    </div>
  );
}

export default function DocsTeamSection({ team, onOpenTeamAdmin, lightMode = false }) {
  const members = team?.members || [];

  return (
    <section
      id="section-team"
      className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
        lightMode ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-950/90 border-slate-800 shadow-xl'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-500" />
            <h3 className={`text-lg font-bold ${lightMode ? 'text-slate-900' : 'text-white'}`}>
              {team?.teamName || 'Team ERROR 403'}
            </h3>
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
              lightMode
                ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                : 'bg-cyan-950/80 text-cyan-300 border-cyan-700/70'
            }`}>
              Required Showcase
            </span>
          </div>
          <p className={`text-xs mt-1 ${lightMode ? 'text-slate-600' : 'text-slate-400'}`}>
            {team?.track || 'AI Builders Congress 2026 • ClimateSphere AI'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTeamAdmin}
          className={`text-xs font-semibold px-3 py-1.5 rounded-xl border flex items-center gap-1.5 cursor-pointer transition ${
            lightMode
              ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300'
              : 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-700/60'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Team &amp; Photos</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((member) => (
          <div
            key={member.id}
            className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
              lightMode
                ? 'bg-slate-50/70 border-slate-200 hover:border-cyan-400'
                : 'bg-slate-900/80 border-slate-800 hover:border-cyan-700/70'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <MemberAvatar name={member.name} avatarUrl={member.avatarUrl} lightMode={lightMode} />
              <div className="min-w-0 flex-1 space-y-1">
                <h4 className={`text-sm font-bold truncate ${lightMode ? 'text-slate-900' : 'text-white'}`}>
                  {member.name}
                </h4>
                <div className={`text-xs font-semibold leading-snug ${lightMode ? 'text-cyan-700' : 'text-cyan-400'}`}>
                  {member.role}
                </div>
                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className={`inline-flex items-center gap-1 text-[11px] truncate max-w-full hover:underline ${
                      lightMode ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  >
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </a>
                )}
              </div>
            </div>
            {member.bio && (
              <p className={`text-xs leading-relaxed pt-2 border-t ${
                lightMode ? 'text-slate-600 border-slate-200' : 'text-slate-400 border-slate-800'
              }`}>
                {member.bio}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
