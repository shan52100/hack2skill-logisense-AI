import { useState } from 'react'
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'

const RISK_STYLE = {
  LOW:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.2)'  },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.2)'  },
  HIGH:     { color: '#f97316', bg: 'rgba(249,115,22,0.1)',  border: 'rgba(249,115,22,0.2)'  },
  CRITICAL: { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',  border: 'rgba(244,63,94,0.3)'   },
}

const STATUS_STYLE = {
  IN_TRANSIT:  { color: '#06b6d4' },
  AT_RISK:     { color: '#f97316' },
  DELIVERED:   { color: '#10b981' },
  REROUTED:    { color: '#a78bfa' },
  DELAYED:     { color: '#f43f5e' },
}

function DelayBar({ value }) {
  const pct = Math.round(value * 100)
  const color = pct > 75 ? '#f43f5e' : pct > 50 ? '#f97316' : pct > 25 ? '#f59e0b' : '#10b981'
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs font-medium" style={{ color }}>{pct}%</span>
    </div>
  )
}

export default function ShipmentTable({ shipments = [], loading = false }) {
  const [sortKey, setSortKey] = useState('delay_probability')
  const [sortDir, setSortDir] = useState('desc')

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('desc') }
  }

  const sorted = [...shipments].sort((a, b) => {
    const va = a[sortKey], vb = b[sortKey]
    if (va == null) return 1
    if (vb == null) return -1
    return sortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1)
  })

  const SortIcon = ({ col }) => sortKey === col
    ? (sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)
    : null

  const TH = ({ children, col }) => (
    <th onClick={() => col && handleSort(col)}
      className={`px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap ${col ? 'cursor-pointer hover:text-slate-300 select-none' : ''}`}>
      <span className="flex items-center gap-1">{children}<SortIcon col={col} /></span>
    </th>
  )

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1e293b' }}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead style={{ background: '#0a0f1e' }}>
            <tr>
              <TH col="shipment_id">ID</TH>
              <TH>Route</TH>
              <TH col="status">Status</TH>
              <TH col="risk_level">Risk</TH>
              <TH col="delay_probability">Delay Prob</TH>
              <TH col="vehicle_speed">Speed</TH>
              <TH>Cargo</TH>
              <TH col="weight">Weight</TH>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #1e293b' }}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="px-3 py-3">
                        <div className="h-4 rounded animate-pulse bg-slate-800" />
                      </td>
                    ))}
                  </tr>
                ))
              : sorted.map((s) => {
                  const rs = RISK_STYLE[s.risk_level] || RISK_STYLE.LOW
                  const ss = STATUS_STYLE[s.status] || { color: '#94a3b8' }
                  return (
                    <tr key={s.shipment_id}
                      style={{ borderTop: '1px solid #1e293b', background: s.risk_level === 'CRITICAL' ? 'rgba(244,63,94,0.03)' : undefined }}
                      className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-3 py-3">
                        <span className="font-mono text-xs font-semibold text-cyan-400">{s.shipment_id}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-slate-300 text-xs">{s.origin}</div>
                        <div className="text-slate-500 text-xs">→ {s.destination}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs font-medium" style={{ color: ss.color }}>
                          {s.status?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ color: rs.color, background: rs.bg, border: `1px solid ${rs.border}` }}>
                          {s.risk_level}
                        </span>
                      </td>
                      <td className="px-3 py-3"><DelayBar value={s.delay_probability} /></td>
                      <td className="px-3 py-3">
                        <span className="text-xs text-slate-300">{s.vehicle_speed?.toFixed(0) ?? '—'} km/h</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs text-slate-400">{s.cargo_type}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs text-slate-400">{s.weight?.toFixed(0) ?? '—'} kg</span>
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
