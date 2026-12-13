import React, { useState, useMemo } from 'react';
import {
  Search,
  AlertTriangle,
  LayoutList,
  LayoutGrid,
  Bot,
  RotateCcw,
  Users,
  MapPin
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import { isTodayLocal, formatReportTime, parseReportDate } from '../utils/clientSosParser';

export default function AdminTriage({
  sosReports = [],
  onUpdateStatus,
  onSimulateTelegram,
  onSelectReport,
  selectedReportId = null,
  compact = false
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [needFilter, setNeedFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [telegramMsg] = useState('Feni Parshuram school chade 12 jon attka, pani barche, nouka lagbe!');

  const filteredReports = useMemo(() => {
    const filtered = sosReports.filter((r) => {
      if (statusFilter === 'TODAY') {
        if (!isTodayLocal(r.created_at)) return false;
      } else if (statusFilter !== 'ALL' && r.status !== statusFilter) {
        return false;
      }
      if (severityFilter !== 'ALL' && r.severity_score !== parseInt(severityFilter, 10)) return false;
      if (needFilter !== 'ALL') {
        const needs = r.critical_needs || [];
        if (!needs.includes(needFilter)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inLoc = r.location?.toLowerCase().includes(q);
        const inMsg = r.raw_message?.toLowerCase().includes(q);
        const inDist = r.district?.toLowerCase().includes(q);
        if (!inLoc && !inMsg && !inDist) return false;
      }
      return true;
    });

    // Sort newest first (using parsed timestamps, falling back to id)
    return [...filtered].sort((a, b) => {
      const ta = parseReportDate(a.created_at)?.getTime() || 0;
      const tb = parseReportDate(b.created_at)?.getTime() || 0;
      if (tb !== ta) return tb - ta;
      return (b.id || 0) - (a.id || 0);
    });
  }, [sosReports, statusFilter, severityFilter, needFilter, searchQuery]);

  const hasActiveFilters = statusFilter !== 'ALL' || severityFilter !== 'ALL' || needFilter !== 'ALL' || searchQuery.trim() !== '';

  return (
    <div className="flex-1 flex flex-col h-full space-y-2.5 font-sans text-slate-200 select-none overflow-hidden">
      {/* Clean Single-Row Filter & Action Bar */}
      <div className="p-2.5 bg-slate-950/95 rounded-2xl border border-slate-800 shadow-lg space-y-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search area or message (e.g. Parshuram, বোট)..."
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500"
            />
          </div>

          {/* Telegram Bot Test Trigger */}
          <button
            onClick={() => {
              sounds.playWarning();
              onSimulateTelegram(telegramMsg);
            }}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
            title="Test an incoming Telegram volunteer SOS message"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Test Bot SOS</span>
          </button>

          {/* Cards / Table Switcher */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-0.5 flex items-center shrink-0">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                viewMode === 'cards' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400 hover:text-white'
              }`}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                viewMode === 'table' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400 hover:text-white'
              }`}
              title="Table View"
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sleek Dropdown Filters Row */}
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1 border-t border-slate-800/80">
          <select
            value={statusFilter}
            onChange={(e) => {
              sounds.playClick();
              setStatusFilter(e.target.value);
            }}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 outline-none cursor-pointer"
          >
            <option value="ALL">Status: All</option>
            <option value="TODAY">Today (Latest)</option>
            <option value="PENDING">Pending Rescue</option>
            <option value="DISPATCHED">Boat Sent</option>
            <option value="RESOLVED">Marked Safe</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => {
              sounds.playClick();
              setSeverityFilter(e.target.value);
            }}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 outline-none cursor-pointer"
          >
            <option value="ALL">Urgency: All</option>
            <option value="5">Level 5 (Critical)</option>
            <option value="4">Level 4 (High)</option>
            <option value="3">Level 3 (Medium)</option>
            <option value="2">Level 1-2 (Low)</option>
          </select>

          <select
            value={needFilter}
            onChange={(e) => {
              sounds.playClick();
              setNeedFilter(e.target.value);
            }}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 outline-none cursor-pointer"
          >
            <option value="ALL">Need: All</option>
            <option value="rescue_boat">Rescue Boat</option>
            <option value="medical">Medical Help</option>
            <option value="drinking_water">Drinking Water</option>
            <option value="food">Dry Food</option>
            <option value="bridge_collapse">Bridge Collapse</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setSeverityFilter('ALL');
                setNeedFilter('ALL');
              }}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}

          <span className="text-slate-400 text-[11px] ml-auto font-mono">
            {filteredReports.length}/{sosReports.length}
          </span>
        </div>
      </div>

      {/* Reports Container */}
      <div className="flex-1 overflow-y-auto pr-1 min-h-0">
        {filteredReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
            <AlertTriangle className="w-9 h-9 text-slate-600 mb-2" />
            <h4 className="text-sm font-semibold text-slate-300">
              {statusFilter === 'TODAY' ? 'No New SOS Requests Today Yet' : 'No Matching SOS Requests'}
            </h4>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              {statusFilter === 'TODAY'
                ? 'Send a new emergency message using Quick SOS above or Telegram (@flood_action_test_bot on localhost:5173) to see live requests for today.'
                : 'Reset filters or send a new message from Quick SOS above.'}
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          /* Clean Spacious Cards View */
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {filteredReports.map((report) => {
              const isCritical = report.severity_score === 5;
              const isHigh = report.severity_score === 4;
              const isSelected = selectedReportId === report.id;

              return (
                <div
                  key={report.id}
                  onClick={() => {
                    sounds.playClick();
                    onSelectReport?.(report);
                  }}
                  title="Click to locate and zoom to this SOS on the map"
                  className={`p-3.5 rounded-2xl border space-y-2.5 shadow-md transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-400/50'
                      : 'bg-slate-950/95 border-slate-800/90 hover:border-cyan-600/70'
                  }`}
                >
                  {/* Top Row: Location + Severity */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-cyan-300' : 'text-cyan-400'}`} />
                      <span className="font-bold text-white text-sm truncate">{report.location}</span>
                      <span className="text-[10px] font-mono text-slate-500">#{report.id}</span>
                      <span className="text-[10px] text-cyan-400/80 hidden sm:inline">• Show on map</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        isCritical
                          ? 'bg-red-950 text-red-300 border-red-700'
                          : isHigh
                          ? 'bg-orange-950 text-orange-300 border-orange-700'
                          : 'bg-yellow-950 text-yellow-300 border-yellow-700'
                      }`}
                    >
                      {report.priority_level} • {report.severity_score}/5
                    </span>
                  </div>

                  {/* Readable Message Quote */}
                  <p className="text-xs text-slate-300 bg-slate-900/70 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                    "{report.raw_message}"
                  </p>

                  {/* People Count, Source & Needs Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 text-cyan-300 border border-slate-800 font-semibold">
                      <Users className="w-3 h-3" /> {report.people_count} people
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-slate-400 border border-slate-800 text-[10px] font-mono">
                      {report.source}
                    </span>
                    {report.created_at && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-900/90 text-slate-400 border border-slate-800/80 text-[10px]">
                        {formatReportTime(report.created_at)}
                      </span>
                    )}
                    {report.critical_needs?.map((need, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md text-[10px] bg-cyan-950/50 text-cyan-200 border border-cyan-800/40 capitalize">
                        {need.replace('_', ' ')}
                      </span>
                    ))}
                  </div>

                  {/* Status & Clear Action Buttons */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                    <span className={`font-semibold text-[11px] px-2 py-0.5 rounded-md ${
                      report.status === 'PENDING'
                        ? 'bg-red-950/60 text-red-300'
                        : report.status === 'DISPATCHED'
                        ? 'bg-cyan-950/60 text-cyan-300'
                        : 'bg-emerald-950/60 text-emerald-300'
                    }`}>
                      {report.status === 'PENDING' ? 'Needs Rescue' : report.status === 'DISPATCHED' ? 'Boat Dispatched' : 'Safe / Resolved'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {report.status === 'PENDING' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playDispatch();
                            onUpdateStatus(report.id, 'DISPATCHED');
                          }}
                          className="px-3 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-600/60 text-[11px] font-semibold transition cursor-pointer"
                        >
                          Send Boat
                        </button>
                      )}
                      {report.status !== 'RESOLVED' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPickup();
                            onUpdateStatus(report.id, 'RESOLVED');
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-600/60 text-[11px] font-semibold transition cursor-pointer"
                        >
                          Mark Safe
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playClick();
                            onUpdateStatus(report.id, 'PENDING');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition cursor-pointer"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View with Horizontal Scroll Protection */
          <div className="border border-slate-800 rounded-2xl overflow-x-auto bg-slate-950/90 shadow-xl">
            <table className="w-full text-left text-xs font-sans">
              <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3">Urgency</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">People</th>
                  <th className="p-3">Needs</th>
                  <th className="p-3">SOS Message</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredReports.map((report) => {
                  const isCritical = report.severity_score === 5;
                  const isHigh = report.severity_score === 4;
                  const isSelected = selectedReportId === report.id;
                  return (
                    <tr
                      key={report.id}
                      onClick={() => {
                        sounds.playClick();
                        onSelectReport?.(report);
                      }}
                      title="Click to locate on map"
                      className={`transition cursor-pointer ${
                        isSelected ? 'bg-cyan-950/35' : 'hover:bg-slate-900/40'
                      }`}
                    >
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isCritical
                              ? 'bg-red-950 text-red-300 border-red-700'
                              : isHigh
                              ? 'bg-orange-950 text-orange-300 border-orange-700'
                              : 'bg-yellow-950 text-yellow-300 border-yellow-700'
                          }`}
                        >
                          {report.priority_level} ({report.severity_score}/5)
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-white">{report.location}</div>
                        <div className="text-[10px] text-slate-400">{report.district} • #{report.id}</div>
                      </td>
                      <td className="p-3 font-mono font-bold text-cyan-300 whitespace-nowrap">
                        {report.people_count}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1 max-w-[150px]">
                          {report.critical_needs?.map((need, idx) => (
                            <span key={idx} className="px-1.5 py-0.5 rounded text-[10px] bg-slate-900 text-cyan-300 border border-cyan-800/40 capitalize">
                              {need.replace('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 max-w-[200px]">
                        <p className="text-xs text-slate-300 truncate" title={report.raw_message}>
                          {report.raw_message}
                        </p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          report.status === 'PENDING'
                            ? 'bg-red-950/70 text-red-300'
                            : report.status === 'DISPATCHED'
                            ? 'bg-cyan-950/70 text-cyan-300'
                            : 'bg-emerald-950/70 text-emerald-300'
                        }`}>
                          {report.status}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {report.status === 'PENDING' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                sounds.playDispatch();
                                onUpdateStatus(report.id, 'DISPATCHED');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-700 text-[10px] font-semibold cursor-pointer"
                            >
                              Send Boat
                            </button>
                          )}
                          {report.status !== 'RESOLVED' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                sounds.playPickup();
                                onUpdateStatus(report.id, 'RESOLVED');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-700 text-[10px] font-semibold cursor-pointer"
                            >
                              Mark Safe
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
