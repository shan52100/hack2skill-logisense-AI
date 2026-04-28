import { useState, useEffect, useCallback } from 'react'
import { Bell, RefreshCw, CheckCheck, Filter } from 'lucide-react'
import { getAlerts, getAlertStats, markAlertRead, markAllRead, generateAlerts } from '../services/api'

const SEV_STYLE = {
  LOW:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.2)'  },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.2)'  },
  HIGH:     { color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)'  },
  CRITICAL: { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',  border: 'rgba(244,63,94,0.3)'   },
}

const TYPE_ICON = {
  DELAY_RISK: '⏱', WEATHER: '🌩', PORT_CONGESTION: '⚓',
  WAREHOUSE_OVERLOAD: '🏭', VEHICLE_BREAKDOWN: '🔧',
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [unreadOnly, setUnreadOnly] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [a, s] = await Promise.all([getAlerts(unreadOnly), getAlertStats()])
      setAlerts(a.data)
      setStats(s.data)
    } catch (_) {}
    setLoading(false)
  }, [unreadOnly])

  useEffect(() => { load() }, [load])

  const handleRead = async (id) => {
    await markAlertRead(id)
    setAlerts((p) => p.map((a) => a.alert_id === id ? { ...a, is_read: true } : a))
  }

  const handleReadAll = async () => { await markAllRead(); load() }
  const handleGenerate = async () => { await generateAlerts(); load() }

  const types = ['ALL', ...new Set(alerts.map((a) => a.alert_type))]
  const filtered = alerts.filter((a) => filter === 'ALL' || a.alert_type === filter)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Bell size={20} className="text-rose-400" /> Alert Center
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {stats?.unread ?? 0} unread · {stats?.total ?? 0} total alerts
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleGenerate}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-emerald-400 transition-colors"
            style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <RefreshCw size={13} /> Generate New
          </button>
          <button onClick={handleReadAll}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-emerald-400 transition-colors"
            style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <CheckCheck size={13} /> Mark All Read
          </button>
        </div>
      </div>

      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {['DELAY_RISK', 'WEATHER', 'PORT_CONGESTION', 'VEHICLE_BREAKDOWN'].map((t) => (
            <div key={t} className="rounded-xl p-3" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
              <div className="text-lg">{TYPE_ICON[t]}</div>
              <div className="text-lg font-bold text-slate-200">{stats.by_type?.[t] ?? 0}</div>
              <div className="text-xs text-slate-500">{t.replace(/_/g, ' ')}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          {types.map((t) => (
            <button key={t} onClick={() => setFilter(t)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={filter === t
                ? { background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
                : { background: '#0f172a', color: '#64748b', border: '1px solid #1e293b' }}>
              {t.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer ml-auto">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)}
            className="accent-emerald-500" />
          Unread only
        </label>
      </div>

      {/* Alert list */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl animate-pulse bg-slate-800/50" />
          ))
        ) : filtered.length === 0 ? (
          <div className="rounded-xl p-12 flex flex-col items-center gap-3 text-slate-600"
            style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
            <Bell size={36} />
            <span>No alerts match your filter</span>
          </div>
        ) : filtered.map((a) => {
          const sty = SEV_STYLE[a.severity] || SEV_STYLE.LOW
          return (
            <div key={a.alert_id}
              className={`rounded-xl p-4 transition-all ${a.is_read ? 'opacity-60' : ''}`}
              style={{ background: sty.bg, border: `1px solid ${sty.border}` }}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{TYPE_ICON[a.alert_type] || '⚠'}</span>
                    <span className="font-semibold text-sm" style={{ color: sty.color }}>
                      {a.alert_type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                      style={{ color: sty.color, background: `${sty.bg}`, border: `1px solid ${sty.border}` }}>
                      {a.severity}
                    </span>
                    {!a.is_read && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 ml-1" />
                    )}
                  </div>
                  <p className="text-sm text-slate-300 mb-1">{a.message}</p>
                  {a.recommendation && (
                    <p className="text-xs text-slate-500 italic">💡 {a.recommendation}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-600">
                    <span>#{a.alert_id}</span>
                    {a.shipment_id && <span>Shipment: {a.shipment_id}</span>}
                    <span>{a.created_at ? new Date(a.created_at).toLocaleString() : ''}</span>
                  </div>
                </div>
                {!a.is_read && (
                  <button onClick={() => handleRead(a.alert_id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{ background: sty.bg, color: sty.color, border: `1px solid ${sty.border}` }}>
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
