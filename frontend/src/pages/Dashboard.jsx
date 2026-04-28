import { useState, useEffect, useCallback } from 'react'
import MetricsCards from '../components/MetricsCards'
import ShipmentMap from '../components/ShipmentMap'
import AlertPanel from '../components/AlertPanel'
import LiveDataPanel from '../components/LiveDataPanel'
import { RiskTrendChart, RiskDistributionChart } from '../components/RiskChart'
import { getDashboardStats, getShipments } from '../services/api'
import { useWebSocket } from '../hooks/useWebSocket'
import { Activity, MapPin, BarChart3 } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [liveWeather, setLiveWeather] = useState({})  // city → weather from WS

  const loadData = useCallback(async () => {
    try {
      const [s, sh] = await Promise.all([getDashboardStats(), getShipments({ limit: 50 })])
      setStats(s.data)
      setShipments(sh.data)
    } catch (_) {}
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const { connected } = useWebSocket(
    useCallback((msg) => {
      if (msg.type === 'SHIPMENT_UPDATE') {
        setShipments((prev) => prev.map((s) => {
          const update = msg.data.find((u) => u.shipment_id === s.shipment_id)
          return update ? { ...s, ...update } : s
        }))
      }
      if (msg.type === 'WEATHER_UPDATE') {
        const map = {}
        msg.data.forEach((w) => { map[w.city] = w })
        setLiveWeather(map)
      }
    }, [])
  )

  // Compute most severe weather city from live data for the header badge
  const worstWeather = Object.values(liveWeather).reduce(
    (a, b) => (b.severity > (a.severity ?? 0) ? b : a), {}
  )

  return (
    <div className="space-y-6">
      {/* Title row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Supply Chain Intelligence</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time logistics · Live weather · Traffic-aware risk scoring
          </p>
        </div>
        <div className="flex items-center gap-3">
          {worstWeather.condition && (
            <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
              style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', color: '#f59e0b' }}>
              {worstWeather.icon && (
                <img src={`https://openweathermap.org/img/wn/${worstWeather.icon}.png`}
                  style={{ width: 18, height: 18 }} alt="" />
              )}
              {worstWeather.city}: {worstWeather.condition} {worstWeather.temp_c}°C
            </div>
          )}
          <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
            style={{
              background: connected ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
              border: connected ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(244,63,94,0.3)',
              color: connected ? '#10b981' : '#f43f5e',
            }}>
            <span className={connected ? 'live-dot' : 'w-2 h-2 rounded-full bg-rose-500 inline-block'}
              style={{ marginRight: 4 }} />
            {connected ? 'Live Updates Active' : 'Reconnecting…'}
          </div>
        </div>
      </div>

      {/* Metrics */}
      <MetricsCards stats={stats} loading={loading} />

      {/* Map + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-xl overflow-hidden"
          style={{ height: '460px', border: '1px solid #1e293b', background: '#0a0f1e' }}>
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
            <MapPin size={15} className="text-cyan-400" />
            <span className="text-sm font-semibold text-slate-200">Live Shipment Tracking</span>
            <span className="ml-2 text-xs text-slate-500">{shipments.length} active</span>
            <span className="ml-auto text-xs text-slate-600">
              Risk = weather + traffic + ML model
            </span>
          </div>
          <div style={{ height: 'calc(100% - 49px)' }}>
            <ShipmentMap shipments={shipments} height="100%" />
          </div>
        </div>

        <div style={{ height: '460px' }}>
          <AlertPanel maxHeight="390px" />
        </div>
      </div>

      {/* Live Weather + Traffic Panel */}
      <LiveDataPanel />

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
          <div className="flex items-center gap-2 mb-4">
            <Activity size={15} className="text-amber-400" />
            <span className="text-sm font-semibold text-slate-200">Delay Risk — Last 24 Hours</span>
          </div>
          <RiskTrendChart />
        </div>

        <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={15} className="text-purple-400" />
            <span className="text-sm font-semibold text-slate-200">Risk Distribution</span>
          </div>
          {stats?.risk_distribution ? (
            <RiskDistributionChart distribution={stats.risk_distribution} />
          ) : (
            <div className="h-44 flex items-center justify-center text-slate-600 text-sm">Loading…</div>
          )}
        </div>
      </div>
    </div>
  )
}
