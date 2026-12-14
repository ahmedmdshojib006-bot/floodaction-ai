import { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../utils/soundEffects';
import {
  parseSosClientSide,
  FALLBACK_SEED_REPORTS,
  FALLBACK_FLOOD_ZONES,
  computeStatsFromReports,
} from '../utils/clientSosParser';

const RAW_API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
export const API_BASE = RAW_API;
const WS_BASE =
  import.meta.env.VITE_WS_URL ||
  `${RAW_API.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:')}/ws/live-feed`;

const IS_LOCAL_HOST =
  typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
const HAS_REMOTE_API = Boolean(import.meta.env.VITE_API_URL);
export const AUTO_EDGE_ONLY = !IS_LOCAL_HOST && !HAS_REMOTE_API;

export function useLiveUpdates() {
  const [sosReports, setSosReports] = useState(() => (AUTO_EDGE_ONLY ? FALLBACK_SEED_REPORTS : []));
  const [floodZones, setFloodZones] = useState(() => (AUTO_EDGE_ONLY ? FALLBACK_FLOOD_ZONES : []));
  const [stats, setStats] = useState(() =>
    AUTO_EDGE_ONLY
      ? computeStatsFromReports(FALLBACK_SEED_REPORTS)
      : {
          total_reports: 0,
          pending: 0,
          dispatched: 0,
          resolved: 0,
          critical_severity: 0,
          high_severity: 0,
          total_people_at_risk: 0,
        }
  );
  const [connectionStatus, setConnectionStatus] = useState(() => (AUTO_EDGE_ONLY ? 'edge-offline' : 'connecting'));
  const [activeToast, setActiveToast] = useState(null);
  const [isLoading, setIsLoading] = useState(() => !AUTO_EDGE_ONLY);

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const backendReachableRef = useRef(false);

  const triggerToast = useCallback((msg, type = 'info') => {
    setActiveToast({ msg, type, id: Date.now() });
    setTimeout(() => {
      setActiveToast((current) => (current?.msg === msg ? null : current));
    }, 5500);
  }, []);

  const activateEdgeFallback = useCallback(() => {
    backendReachableRef.current = false;
    setConnectionStatus('edge-offline');
    setSosReports((prev) => {
      const next = prev.length > 0 ? prev : FALLBACK_SEED_REPORTS;
      setStats(computeStatsFromReports(next));
      return next;
    });
    setFloodZones((prev) => (prev.length > 0 ? prev : FALLBACK_FLOOD_ZONES));
  }, []);

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/sos/list?limit=100`);
      if (res.ok) {
        const data = await res.json();
        backendReachableRef.current = true;
        setSosReports(data);
        setConnectionStatus((prev) => (prev === 'edge-offline' ? 'connected' : prev));
        return true;
      }
    } catch {
      activateEdgeFallback();
    }
    return false;
  }, [activateEdgeFallback]);

  const fetchZones = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/risk/zones`);
      if (res.ok) {
        const data = await res.json();
        setFloodZones(data);
      }
    } catch {
      // Handled by fallback activation
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/sos/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch {
      // Handled locally in edge fallback mode
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const connectWS = () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
      if (AUTO_EDGE_ONLY) {
        return;
      }

      try {
        const ws = new WebSocket(WS_BASE);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) return;
          backendReachableRef.current = true;
          setConnectionStatus('connected');
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const data = JSON.parse(event.data);
            if (data.event === 'NEW_SOS_REPORT') {
              const newReport = data.data;
              setSosReports((prev) => {
                const filtered = prev.filter((r) => r.id !== newReport.id);
                return [newReport, ...filtered];
              });
              sounds.playWarning();
              triggerToast(
                `🚨 [NEW SOS] ${newReport.location}: ${newReport.people_count} people trapped (${newReport.priority_level})`,
                'warning'
              );
              fetchStats();
            } else if (data.event === 'SOS_STATUS_UPDATED') {
              const updatedReport = data.data;
              setSosReports((prev) =>
                prev.map((r) => (r.id === updatedReport.id ? updatedReport : r))
              );
              triggerToast(
                `Status Updated: Report #${updatedReport.id} is now ${updatedReport.status}`,
                'info'
              );
              fetchStats();
            } else if (data.event === 'FLOOD_RISK_UPDATED') {
              setFloodZones(data.data);
              triggerToast('Hydrological Risk Levels Updated by ML Engine', 'info');
            }
          } catch (e) {
            console.error('Error handling websocket message:', e);
          }
        };

        ws.onerror = () => {
          // Treated cleanly in onclose fallback
        };

        ws.onclose = () => {
          if (!isMounted) return;
          if (!backendReachableRef.current) {
            activateEdgeFallback();
            reconnectTimeoutRef.current = setTimeout(connectWS, 8000);
          } else {
            setConnectionStatus('reconnecting');
            reconnectTimeoutRef.current = setTimeout(connectWS, 3500);
          }
        };
      } catch {
        activateEdgeFallback();
      }
    };

    if (AUTO_EDGE_ONLY) {
      return () => {
        isMounted = false;
      };
    }

    connectWS();

    Promise.all([fetchReports(), fetchZones(), fetchStats()]).finally(() => {
      if (isMounted) setIsLoading(false);
    });

    const pollInterval = setInterval(() => {
      fetchReports();
      fetchZones();
      fetchStats();
    }, 6000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [fetchReports, fetchZones, fetchStats, triggerToast, activateEdgeFallback]);

  const submitLocalFallback = useCallback((message, source, senderInfo) => {
    const parsed = parseSosClientSide(message);
    const localReport = {
      id: Date.now(),
      raw_message: message,
      source,
      sender_info: senderInfo,
      ...parsed,
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };
    setSosReports((prev) => {
      const next = [localReport, ...prev];
      setStats(computeStatsFromReports(next));
      return next;
    });
    sounds.playDispatch();
    triggerToast(`[EDGE MODE] SOS Parsed Locally: ${localReport.location} (${localReport.priority_level})`, 'success');
    return { success: true, data: localReport };
  }, [triggerToast]);

  // Submit Public SOS (Backend API with automatic Edge Offline Fallback)
  const submitSOS = async (message, senderInfo = 'Public Web User') => {
    if (AUTO_EDGE_ONLY || !backendReachableRef.current) {
      return submitLocalFallback(message, 'WEB', senderInfo);
    }
    try {
      const res = await fetch(`${API_BASE}/api/sos/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, source: 'WEB', sender_info: senderInfo }),
      });
      if (res.ok) {
        const data = await res.json();
        triggerToast(`SOS Submitted successfully for ${data.location}!`, 'success');
        sounds.playDispatch();
        fetchReports();
        fetchStats();
        return { success: true, data };
      }
      const err = await res.json();
      triggerToast(`Error submitting SOS: ${err.detail || 'Failed'}`, 'error');
      return { success: false, error: err };
    } catch {
      activateEdgeFallback();
      return submitLocalFallback(message, 'WEB', senderInfo);
    }
  };

  // Update Status (Backend PATCH with local Edge Offline Fallback)
  const updateStatus = async (reportId, newStatus) => {
    if (AUTO_EDGE_ONLY || !backendReachableRef.current) {
      setSosReports((prev) => {
        const next = prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r));
        setStats(computeStatsFromReports(next));
        return next;
      });
      sounds.playPickup();
      triggerToast(`[EDGE MODE] Report #${reportId} marked ${newStatus}`, 'info');
      return { success: true };
    }
    try {
      const res = await fetch(`${API_BASE}/api/sos/${reportId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setSosReports((prev) => prev.map((r) => (r.id === reportId ? data : r)));
        sounds.playPickup();
        fetchStats();
        return { success: true, data };
      }
    } catch {
      setSosReports((prev) => {
        const next = prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r));
        setStats(computeStatsFromReports(next));
        return next;
      });
      sounds.playPickup();
      return { success: true };
    }
    return { success: false };
  };

  // Simulate Telegram SOS (Backend webhook or local fallback)
  const simulateTelegramSOS = async (text, username = 'vol_telegram_bot') => {
    if (AUTO_EDGE_ONLY || !backendReachableRef.current) {
      return submitLocalFallback(text, 'TELEGRAM', `@${username}`);
    }
    try {
      const payload = {
        update_id: Math.floor(Math.random() * 100000),
        message: {
          message_id: Math.floor(Math.random() * 1000),
          from: { id: 887766, first_name: 'Volunteer', username },
          chat: { id: 887766, type: 'private' },
          text,
        },
      };
      const res = await fetch(`${API_BASE}/api/webhook/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        triggerToast(`Telegram Webhook simulated: ${data.reply}`, 'success');
        return data;
      }
    } catch {
      return submitLocalFallback(text, 'TELEGRAM', `@${username}`);
    }
  };

  return {
    sosReports,
    floodZones,
    stats,
    connectionStatus,
    activeToast,
    isLoading,
    submitSOS,
    updateStatus,
    simulateTelegramSOS,
    refreshAll: () => {
      if (AUTO_EDGE_ONLY) {
        activateEdgeFallback();
      } else {
        fetchReports();
        fetchZones();
        fetchStats();
      }
    },
  };
}
