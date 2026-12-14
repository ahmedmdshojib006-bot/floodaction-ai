import React, { useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Calendar,
  Users,
  FileEdit,
  History,
  Save,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { resizeAvatarFile, formatWindowDate } from '../../utils/docsAccess';

export default function DocsAdminModal({
  isOpen,
  initialTab = 'access',
  onClose,
  isAuthenticated,
  adminPin,
  onAuthenticate,
  draftState,
  onUpdateDraft,
  onSaveDraft,
  onPublishLive,
  onResetDefault,
  versions = [],
  onRestoreVersion,
  hasUnsavedDraft
}) {
  const [pinInput, setPinInput] = useState(adminPin || '');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [statusNotice, setStatusNotice] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [editTargetType, setEditTargetType] = useState('pitch'); // 'pitch' | 'section'
  const [selectedItemIdx, setSelectedItemIdx] = useState(0);

  if (!isOpen) return null;

  const showToast = (msg) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 3000);
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    const ok = await onAuthenticate(pinInput.trim());
    if (!ok) {
      setAuthError('Invalid passcode. Default admin PIN is ERROR403 (or server DOCS_ADMIN_PIN).');
    } else {
      setAuthError('');
    }
  };

  const updateAccess = (patch) => {
    onUpdateDraft({
      ...draftState,
      accessControl: {
        ...draftState.accessControl,
        ...patch
      }
    });
  };

  const applyDurationHours = (hours, label) => {
    const start = new Date();
    const end = new Date(start.getTime() + hours * 3600 * 1000);
    const toLocalInput = (d) => {
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    updateAccess({
      visibilityMode: 'scheduled',
      startAt: toLocalInput(start),
      endAt: toLocalInput(end),
      scheduleLabel: label
    });
    showToast(`Applied schedule window: ${label}`);
  };

  const updateMember = (id, patch) => {
    onUpdateDraft({
      ...draftState,
      team: {
        ...draftState.team,
        members: draftState.team.members.map((m) => (m.id === id ? { ...m, ...patch } : m))
      }
    });
  };

  const addMember = () => {
    const idx = (draftState.team?.members?.length || 0) + 1;
    onUpdateDraft({
      ...draftState,
      team: {
        ...draftState.team,
        members: [
          ...(draftState.team?.members || []),
          {
            id: `member-${Date.now()}`,
            name: `Team Member ${idx}`,
            role: 'Engineering & Product',
            email: `member${idx}@error403-team.dev`,
            avatarUrl: '',
            bio: 'Contributor on FloodAction AI.'
          }
        ]
      }
    });
  };

  const removeMember = (id) => {
    onUpdateDraft({
      ...draftState,
      team: {
        ...draftState.team,
        members: draftState.team.members.filter((m) => m.id !== id)
      }
    });
  };

  const handlePhotoUpload = async (id, file) => {
    if (!file) return;
    try {
      const resizedDataUrl = await resizeAvatarFile(file, 240);
      updateMember(id, { avatarUrl: resizedDataUrl });
      showToast('Image auto-resized to uniform 240x240 frame.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const itemsList = editTargetType === 'pitch' ? draftState.pitchDeck || [] : draftState.sections || [];
  const safeIdx = Math.min(selectedItemIdx, Math.max(0, itemsList.length - 1));
  const currentItem = itemsList[safeIdx];

  const updateCurrentContentItem = (patch) => {
    const key = editTargetType === 'pitch' ? 'pitchDeck' : 'sections';
    const nextList = itemsList.map((item, idx) => (idx === safeIdx ? { ...item, ...patch } : item));
    onUpdateDraft({ ...draftState, [key]: nextList });
  };

  const moveItem = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= itemsList.length) return;
    const key = editTargetType === 'pitch' ? 'pitchDeck' : 'sections';
    const nextList = [...itemsList];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    onUpdateDraft({ ...draftState, [key]: nextList });
    setSelectedItemIdx(toIdx);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none">
      <div className="w-full max-w-4xl max-h-[90vh] bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Unlock className="w-4 h-4 text-emerald-400" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400" />
            )}
            <h3 className="text-sm font-bold text-white">
              /docs Admin Governance, Schedule &amp; Content Editor
            </h3>
            {hasUnsavedDraft && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-700 font-semibold">
                Draft Modified
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAuthenticated ? (
          <form onSubmit={handlePinSubmit} className="p-6 max-w-md mx-auto w-full space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-700 text-cyan-400 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">Super Admin Authentication</h4>
              <p className="text-xs text-slate-400">
                Enter your team admin passcode to control ON/OFF visibility, judging windows, team roster, and live edits.
              </p>
            </div>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter admin passcode (Default: ERROR403)"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
              autoFocus
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              Unlock /docs Admin Controls
            </button>
            <p className="text-[11px] text-center text-slate-500">
              Hackathon Team Demo Passcode: <code className="text-cyan-300">ERROR403</code>
            </p>
          </form>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-5 pt-3 border-b border-slate-800 flex items-center gap-2 overflow-x-auto bg-slate-900/40 shrink-0">
              {[
                { id: 'access', label: 'Visibility & Schedule', icon: Calendar },
                { id: 'team', label: 'Team ERROR 403', icon: Users },
                { id: 'content', label: 'Edit & Reorder Sections', icon: FileEdit },
                { id: 'versions', label: `Versions (${versions.length})`, icon: History }
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-cyan-400 text-cyan-300'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {statusNotice && (
              <div className="mx-5 mt-3 px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-700 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{statusNotice}</span>
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {activeTab === 'access' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
                      Public Access Mode
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => updateAccess({ visibilityMode: 'on' })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          draftState.accessControl.visibilityMode === 'on'
                            ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-xs">
                          <Eye className="w-4 h-4 text-emerald-400" /> ON — Always Public
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Anyone with /docs URL can view immediately.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateAccess({ visibilityMode: 'off' })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          draftState.accessControl.visibilityMode === 'off'
                            ? 'bg-red-950/70 border-red-500 text-red-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-xs">
                          <EyeOff className="w-4 h-4 text-red-400" /> OFF — Restricted (403)
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Public visitors see 403 / Not Available page.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateAccess({ visibilityMode: 'scheduled' })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          draftState.accessControl.visibilityMode === 'scheduled'
                            ? 'bg-cyan-950/70 border-cyan-500 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-xs">
                          <Calendar className="w-4 h-4 text-cyan-400" /> Scheduled Window
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Visible only inside selected Start -&gt; End window.
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900/70 p-4 rounded-xl border border-slate-800">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Start Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={draftState.accessControl.startAt || ''}
                        onChange={(e) => updateAccess({ visibilityMode: 'scheduled', startAt: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        End Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={draftState.accessControl.endAt || ''}
                        onChange={(e) => updateAccess({ visibilityMode: 'scheduled', endAt: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400">
                      Quick Window &amp; Duration Presets:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateAccess({
                            visibilityMode: 'scheduled',
                            startAt: '2026-12-14T00:00',
                            endAt: '2026-12-31T23:59',
                            scheduleLabel: 'AI Builders Congress 2026 Grand Finale Window'
                          })
                        }
                        className="text-xs px-3 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700 text-cyan-200 cursor-pointer"
                      >
                        Grand Finale Window (Dec 14–31)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateAccess({
                            visibilityMode: 'scheduled',
                            startAt: '2026-06-10T00:00',
                            endAt: '2026-06-14T23:59',
                            scheduleLabel: 'Spec Default Window (June 10–14)'
                          })
                        }
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        Spec Default (June 10–14)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDurationHours(24, 'Next 24 Hours')}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        +24h Duration
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDurationHours(168, 'Next 7 Days')}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        +7 Days Duration
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'team' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Team Name</label>
                      <input
                        type="text"
                        value={draftState.team?.teamName || ''}
                        onChange={(e) =>
                          onUpdateDraft({
                            ...draftState,
                            team: { ...draftState.team, teamName: e.target.value }
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Competition / Track Label</label>
                      <input
                        type="text"
                        value={draftState.team?.track || ''}
                        onChange={(e) =>
                          onUpdateDraft({
                            ...draftState,
                            team: { ...draftState.team, track: e.target.value }
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(draftState.team?.members || []).map((member) => (
                      <div key={member.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-cyan-300">{member.name || 'Team Member'}</span>
                          <div className="flex items-center gap-2">
                            <label className="text-[11px] px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700 text-cyan-200 cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>Upload Photo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handlePhotoUpload(member.id, e.target.files?.[0])}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => removeMember(member.id)}
                              className="p-1 rounded-lg bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 cursor-pointer"
                              title="Remove Member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={member.name}
                            onChange={(e) => updateMember(member.id, { name: e.target.value })}
                            placeholder="Full Name"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={member.role}
                            onChange={(e) => updateMember(member.id, { role: e.target.value })}
                            placeholder="Role in App"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                          />
                          <input
                            type="email"
                            value={member.email}
                            onChange={(e) => updateMember(member.id, { email: e.target.value })}
                            placeholder="Email"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={member.avatarUrl || ''}
                            onChange={(e) => updateMember(member.id, { avatarUrl: e.target.value })}
                            placeholder="Optional Photo URL (or use Upload Photo above)"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                          />
                          <input
                            type="text"
                            value={member.bio || ''}
                            onChange={(e) => updateMember(member.id, { bio: e.target.value })}
                            placeholder="Short contribution note"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addMember}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Team Member
                  </button>
                </div>
              )}

              {activeTab === 'content' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-5 space-y-2">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditTargetType('pitch');
                          setSelectedItemIdx(0);
                        }}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          editTargetType === 'pitch'
                            ? 'bg-cyan-950 border-cyan-500 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Pitch Deck ({draftState.pitchDeck?.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditTargetType('section');
                          setSelectedItemIdx(0);
                        }}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          editTargetType === 'section'
                            ? 'bg-cyan-950 border-cyan-500 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Tech Docs ({draftState.sections?.length || 0})
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-400">Drag rows or use arrows to reorder:</div>
                    <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
                      {itemsList.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== idx) moveItem(dragIndex, idx);
                            setDragIndex(null);
                          }}
                          onClick={() => setSelectedItemIdx(idx)}
                          className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                            idx === safeIdx
                              ? 'bg-cyan-950/80 border-cyan-500 text-white font-semibold'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="truncate">
                            {item.badge ? `${item.badge}. ` : `${idx + 1}. `}
                            {item.title}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                moveItem(idx, idx - 1);
                              }}
                              className="p-0.5 hover:text-cyan-300 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                moveItem(idx, idx + 1);
                              }}
                              className="p-0.5 hover:text-cyan-300 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-7 space-y-3 bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
                    {currentItem ? (
                      <>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Section Title</label>
                          <input
                            type="text"
                            value={currentItem.title || ''}
                            onChange={(e) => updateCurrentContentItem({ title: e.target.value })}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        {editTargetType === 'pitch' && (
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Pitch Headline</label>
                            <input
                              type="text"
                              value={currentItem.headline || ''}
                              onChange={(e) => updateCurrentContentItem({ headline: e.target.value })}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            {editTargetType === 'pitch' ? 'Body Explanation' : 'Summary'}
                          </label>
                          <textarea
                            rows={3}
                            value={(editTargetType === 'pitch' ? currentItem.body : currentItem.summary) || ''}
                            onChange={(e) =>
                              updateCurrentContentItem(
                                editTargetType === 'pitch'
                                  ? { body: e.target.value }
                                  : { summary: e.target.value }
                              )
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Key Points (one bullet per line)
                          </label>
                          <textarea
                            rows={4}
                            value={(currentItem.bullets || []).join('\n')}
                            onChange={(e) =>
                              updateCurrentContentItem({
                                bullets: e.target.value
                                  .split('\n')
                                  .map((line) => line.trim())
                                  .filter(Boolean)
                              })
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              )}

              {activeTab === 'versions' && (
                <div className="space-y-3">
                  {versions.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No published snapshots recorded yet. Click &ldquo;Publish Live&rdquo; below to create a snapshot.
                    </p>
                  ) : (
                    versions.map((ver, idx) => (
                      <div
                        key={ver.versionId || idx}
                        className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{ver.label || `Snapshot #${versions.length - idx}`}</div>
                          <div className="text-[11px] text-slate-400">{formatWindowDate(ver.savedAt)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreVersion(ver);
                            showToast('Restored draft from snapshot — click Publish Live to make public.');
                          }}
                          className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 cursor-pointer"
                        >
                          Load into Draft
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  showToast('Reset draft to factory default documentation.');
                }}
                className="text-xs px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveDraft();
                    showToast('Draft saved locally & synced.');
                  }}
                  className="text-xs px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-700/60 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onPublishLive();
                    showToast('Published live to /docs!');
                  }}
                  className="text-xs px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Publish Live
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
