import { Package, Truck, AlertTriangle, Bell, Clock, CheckCircle2 } from 'lucide-react'

const CARDS = [
  {
    key: 'total_shipments', label: 'Total Shipments', icon: Package,
    color: '#06b6d4', bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.2)',
    suffix: '',
  },
  {
    key: 'in_transit', label: 'In Transit', icon: Truck,
    color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)',
    suffix: '',
  },
  {
    key: 'at_risk', label: 'At Risk', icon: AlertTriangle,
    color: '#f97316', bg: 'rgba(249,115,22,0.1)', border: 'rgba(249,115,22,0.2)',
    suffix: '',
  },
  {
    key: 'active_alerts', label: 'Active Alerts', icon: Bell,
    color: '#f43f5e', bg: 'rgba(244,63,94,0.1)', border: 'rgba(244,63,94,0.2)',
    suffix: '',
  },
  {
    key: 'avg_delay_probability', label: 'Avg Delay Risk', icon: Clock,
    color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)',
    suffix: '%',
  },
  {
    key: 'on_time_rate', label: 'On-Time Rate', icon: CheckCircle2,
    color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)',
    suffix: '%',
  },
]

export default function MetricsCards({ stats, loading }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {CARDS.map(({ key, label, icon: Icon, color, bg, border, suffix }) => (
        <div key={key} className="rounded-xl p-4 flex flex-col gap-3 transition-transform hover:scale-105"
          style={{ background: bg, border: `1px solid ${border}` }}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">{label}</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: bg, border: `1px solid ${border}` }}>
              <Icon size={16} style={{ color }} />
            </div>
          </div>
          <div className="text-2xl font-bold" style={{ color }}>
            {loading ? (
              <div className="h-6 w-16 rounded animate-pulse bg-slate-700" />
            ) : (
              `${stats?.[key] ?? '—'}${suffix}`
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
