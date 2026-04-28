import { useEffect, useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { getRiskTrend } from '../services/api'

const RISK_COLORS = {
  LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#f43f5e',
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg px-3 py-2 text-xs" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
      <div className="font-semibold text-slate-300 mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}%
        </div>
      ))}
    </div>
  )
}

export function RiskTrendChart() {
  const [data, setData] = useState([])

  useEffect(() => {
    getRiskTrend().then((r) => setData(r.data.trend)).catch(() => {})
  }, [])

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} domain={[0, 100]} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone" dataKey="delay_probability" name="Delay Risk"
          stroke="#f59e0b" strokeWidth={2} dot={false}
          activeDot={{ r: 4, fill: '#f59e0b' }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function RiskDistributionChart({ distribution }) {
  if (!distribution) return null
  const data = Object.entries(distribution).map(([name, value]) => ({ name, value }))

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%"
          outerRadius={70} innerRadius={35} paddingAngle={3} label={({ name, value }) => `${name}: ${value}`}
          labelLine={false}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={RISK_COLORS[entry.name] || '#64748b'} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function FeatureImportanceChart({ features = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={features} layout="vertical" margin={{ left: 60, right: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} domain={[0, 'auto']} />
        <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} width={60} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="importance" name="Importance" fill="#10b981" radius={[0, 3, 3, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
