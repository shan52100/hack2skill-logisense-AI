import { useState, useEffect, useCallback } from 'react'
import { Bell, CheckCheck, RefreshCw, X } from 'lucide-react'
import { getAlerts, markAlertRead, markAllRead, generateAlerts } from '../services/api'

const SEV_STYLE = {
  LOW:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.2)'  },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.2)'  },
  HIGH:     { color: '#f97316', bg: 'rgba(249,115,22,0.1)',  border: 'rgba(249,115,22,0.2)'  },
  CRITICAL: { color: '#f43f5e', bg: 'rgba(244,63,94,0.1)',   border: 'rgba(244,63,94,0.2)'   },
}

const TYPE_EMOJI = {
  DELAY_RISK:        '⏱',
  WEATHER:           '🌩',
  PORT_CONGESTION:   '⚓',
  WAREHOUSE_OVERLOAD:'🏭',
  VEHICLE_BREAKDOWN: '🔧',
}

export default function AlertPanel({ maxHeight = '420px' }) {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const r = await getAlerts()
      setAlerts(r.data)
    } catch (_) {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const handleRead = async (id) => {
    await markAlertRead(id)
    setAlerts((prev) => prev.map((a) => a.alert_id === id ? { ...a, is_read: true } : a))
  }

  const handleReadAll = async () => {
    await markAllRead()
    setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })))
  }

  const handleGenerate = async () => {
    await generateAlerts()
    load()
  }

  const unread = alerts.filter((a) => !a.is_read).length

  return (
    <div className="flex flex-col h-full rounded-xl overflow-hidden"
      style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-rose-400" />
          <span className="text-sm font-semibold text-slate-200">Live Alerts</span>
          {unread > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(244,63,94,0.2)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)' }}>
              {unread}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={handleGenerate}
            className="text-xs px-2 py-1 rounded text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors">
            <RefreshCw size={13} />
          </button>
          <button onClick={handleReadAll}
            className="text-xs px-2 py-1 rounded text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors flex items-center gap-1">
            <CheckCheck size={13} /> All read
          </button>
        </div>
      </div>

      {/* List */}
      <div className="overflow-y-auto flex-1" style={{ maxHeight }}>
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-lg animate-pulse bg-slate-800/50" />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-slate-500 gap-2">
            <Bell size={24} />
            <span className="text-sm">No alerts</span>
          </div>
        ) : (
          <div className="p-3 space-y-2">
            {alerts.map((a) => {
              const sty = SEV_STYLE[a.severity] || SEV_STYLE.LOW
              return (
                <div key={a.alert_id}
                  className={`rounded-lg p-3 transition-all ${a.is_read ? 'opacity-50' : ''}`}
                  style={{ background: sty.bg, border: `1px solid ${sty.border}` }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span>{TYPE_EMOJI[a.alert_type] || '⚠'}</span>
                        <span className="text-xs font-semibold" style={{ color: sty.color }}>
                          {a.alert_type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs px-1.5 rounded-full"
                          style={{ background: sty.bg, color: sty.color, border: `1px solid ${sty.border}` }}>
                          {a.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{a.message}</p>
                      {a.recommendation && (
                        <p className="text-xs text-slate-500 mt-1 italic line-clamp-1">{a.recommendation}</p>
                      )}
                      <div className="text-xs text-slate-600 mt-1">{a.shipment_id}</div>
                    </div>
                    {!a.is_read && (
                      <button onClick={() => handleRead(a.alert_id)}
                        className="shrink-0 p-1 rounded hover:bg-slate-700 text-slate-500 hover:text-slate-300 transition-colors">
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
