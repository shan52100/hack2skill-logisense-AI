import { useState, useEffect, useRef } from 'react'
import L from 'leaflet'
import { getAlternateRoutes, getCities } from '../services/api'
import { Route, Zap, Shield, Clock, Navigation } from 'lucide-react'

const ROUTE_COLORS = { OPTIMAL: '#10b981', FASTEST: '#f59e0b', SAFEST: '#06b6d4' }
const RISK_COLORS  = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#f43f5e' }

export default function RouteOptimizer() {
  const [cities, setCities] = useState([])
  const [origin, setOrigin] = useState('Mumbai')
  const [destination, setDestination] = useState('Delhi')
  const [routes, setRoutes] = useState([])
  const [selected, setSelected] = useState(0)
  const [loading, setLoading] = useState(false)

  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const linesRef = useRef([])

  useEffect(() => {
    getCities().then((r) => setCities(r.data.cities)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    mapRef.current = L.map(containerRef.current).setView([20.5937, 78.9629], 5)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OSM &copy; CARTO', subdomains: 'abcd', maxZoom: 19,
    }).addTo(mapRef.current)
    return () => { mapRef.current?.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !routes.length) return
    linesRef.current.forEach((l) => l.remove())
    linesRef.current = []

    const route = routes[selected]
    if (!route) return

    const latlngs = route.waypoints.map((w) => [w.lat, w.lng])
    const color = ROUTE_COLORS[route.route_type] || '#10b981'
    const line = L.polyline(latlngs, { color, weight: 3, opacity: 0.9 }).addTo(mapRef.current)
    linesRef.current.push(line)

    route.waypoints.forEach((w, i) => {
      const isEnd = i === 0 || i === route.waypoints.length - 1
      const icon = L.divIcon({
        className: '',
        iconSize: [isEnd ? 14 : 10, isEnd ? 14 : 10],
        iconAnchor: [isEnd ? 7 : 5, isEnd ? 7 : 5],
        html: `<div style="width:${isEnd ? 14 : 10}px;height:${isEnd ? 14 : 10}px;border-radius:50%;
          background:${isEnd ? color : '#334155'};border:2px solid ${isEnd ? 'white' : color};
          box-shadow:0 0 6px ${color}40;"></div>`,
      })
      const m = L.marker([w.lat, w.lng], { icon })
        .addTo(mapRef.current)
        .bindTooltip(w.city, { permanent: false, direction: 'top', className: 'bg-slate-900 text-slate-200 text-xs border-0 px-2 py-1 rounded' })
      linesRef.current.push(m)
    })

    mapRef.current.fitBounds(L.latLngBounds(latlngs).pad(0.2))
  }, [routes, selected])

  const handleOptimize = async () => {
    if (origin === destination) return
    setLoading(true)
    try {
      const r = await getAlternateRoutes(origin, destination)
      setRoutes(r.data.routes)
      setSelected(0)
    } catch (_) {
      setRoutes([])
    }
    setLoading(false)
  }

  const iconFor = (type) => type === 'FASTEST' ? Zap : type === 'SAFEST' ? Shield : Navigation

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 h-full">
      {/* Controls */}
      <div className="space-y-4">
        <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <Route size={16} className="text-emerald-400" /> Route Optimizer
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Origin</label>
              <select value={origin} onChange={(e) => setOrigin(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                style={{ background: '#0f172a', border: '1px solid #334155' }}>
                {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Destination</label>
              <select value={destination} onChange={(e) => setDestination(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                style={{ background: '#0f172a', border: '1px solid #334155' }}>
                {cities.filter((c) => c.name !== origin).map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <button onClick={handleOptimize} disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
              {loading ? 'Optimizing…' : 'Find Optimal Routes'}
            </button>
          </div>
        </div>

        {/* Route cards */}
        {routes.map((r, i) => {
          const color = ROUTE_COLORS[r.route_type] || '#10b981'
          const riskColor = RISK_COLORS[r.risk_level] || '#10b981'
          const Icon = iconFor(r.route_type)
          return (
            <button key={i} onClick={() => setSelected(i)}
              className="w-full text-left rounded-xl p-4 transition-all"
              style={{
                background: selected === i ? `rgba(${color === '#10b981' ? '16,185,129' : color === '#f59e0b' ? '245,158,11' : '6,182,212'},0.1)` : '#0a0f1e',
                border: `1px solid ${selected === i ? color : '#1e293b'}`,
              }}>
              <div className="flex items-center gap-2 mb-2">
                <Icon size={15} style={{ color }} />
                <span className="text-sm font-semibold" style={{ color }}>{r.route_type}</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
                  style={{ color: riskColor, background: `${riskColor}20`, border: `1px solid ${riskColor}40` }}>
                  {r.risk_level}
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-2">{r.description}</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="text-slate-400">Distance: <span className="text-slate-200">{r.total_distance} km</span></div>
                <div className="text-slate-400">ETA: <span className="text-slate-200">{r.estimated_hours}h</span></div>
              </div>
              <div className="text-xs text-slate-600 mt-2 truncate">
                {r.path?.join(' → ')}
              </div>
            </button>
          )
        })}
      </div>

      {/* Map */}
      <div className="xl:col-span-2 rounded-xl overflow-hidden" style={{ minHeight: '400px', border: '1px solid #1e293b' }}>
        <div ref={containerRef} style={{ height: '100%', minHeight: '400px', width: '100%' }} />
      </div>
    </div>
  )
}
