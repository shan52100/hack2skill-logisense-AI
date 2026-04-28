import { useState, useEffect, useCallback } from 'react'
import ShipmentTable from '../components/ShipmentTable'
import { getShipments } from '../services/api'
import { Package, Filter, RefreshCw } from 'lucide-react'
import { useWebSocket } from '../hooks/useWebSocket'

const RISK_LEVELS = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const STATUSES = ['ALL', 'IN_TRANSIT', 'AT_RISK', 'DELAYED', 'REROUTED', 'DELIVERED']

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (riskFilter !== 'ALL') params.risk_level = riskFilter
      if (statusFilter !== 'ALL') params.status = statusFilter
      const r = await getShipments(params)
      setShipments(r.data)
    } catch (_) {}
    setLoading(false)
  }, [riskFilter, statusFilter])

  useEffect(() => { load() }, [load])

  useWebSocket(useCallback((msg) => {
    if (msg.type === 'SHIPMENT_UPDATE') {
      setShipments((prev) => prev.map((s) => {
        const u = msg.data.find((x) => x.shipment_id === s.shipment_id)
        return u ? { ...s, ...u } : s
      }))
    }
  }, []))

  const FilterBtn = ({ value, current, setter }) => (
    <button onClick={() => setter(value)}
      className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
      style={current === value
        ? { background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
        : { background: '#0f172a', color: '#64748b', border: '1px solid #1e293b' }}>
      {value}
    </button>
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Package size={20} className="text-cyan-400" /> All Shipments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{shipments.length} shipments loaded</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-emerald-400 transition-colors"
          style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
        <div className="flex items-center gap-2 mb-3">
          <Filter size={13} className="text-slate-500" />
          <span className="text-xs text-slate-500 font-medium">Filter by Risk Level</span>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {RISK_LEVELS.map((l) => <FilterBtn key={l} value={l} current={riskFilter} setter={setRiskFilter} />)}
        </div>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-slate-500 font-medium">Filter by Status</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => <FilterBtn key={s} value={s} current={statusFilter} setter={setStatusFilter} />)}
        </div>
      </div>

      <ShipmentTable shipments={shipments} loading={loading} />
    </div>
  )
}
