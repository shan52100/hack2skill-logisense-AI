import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Package, BrainCircuit, Route,
  Bell, Bot, TrendingUp,
} from 'lucide-react'

const NAV = [
  { to: '/',            icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/shipments',   icon: Package,         label: 'Shipments' },
  { to: '/predictions', icon: BrainCircuit,    label: 'ML Predictions' },
  { to: '/routes',      icon: Route,           label: 'Route Optimizer' },
  { to: '/alerts',      icon: Bell,            label: 'Alerts' },
  { to: '/assistant',   icon: Bot,             label: 'AI Assistant' },
]

export default function Navbar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 flex flex-col z-50"
      style={{ background: 'linear-gradient(180deg, #020817 0%, #0a0f1e 100%)', borderRight: '1px solid #1e293b' }}>

      {/* Logo */}
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
            🚚
          </div>
          <div>
            <div className="font-bold text-white text-lg leading-none">LogiSense</div>
            <div className="text-xs font-medium" style={{ color: '#10b981' }}>AI Supply Chain</div>
          </div>
        </div>
      </div>

      {/* Live status */}
      <div className="mx-4 mt-4 px-3 py-2 rounded-lg flex items-center gap-2"
        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
        <span className="live-dot" />
        <span className="text-xs text-emerald-400 font-medium">System Live</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 mt-2">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`
            }
            style={({ isActive }) => isActive ? {
              background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(6,182,212,0.15))',
              border: '1px solid rgba(16,185,129,0.3)',
              color: '#10b981',
            } : {}}>
            {({ isActive }) => (
              <>
                <Icon size={18} style={{ color: isActive ? '#10b981' : undefined }} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom info */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <div className="flex items-center gap-2 px-2">
          <TrendingUp size={14} className="text-cyan-400" />
          <span className="text-xs text-slate-500">Powered by Groq + RandomForest + XGBoost</span>
        </div>
        <div className="text-xs text-slate-600 px-2">
          © 2026 LogiSense AI — Hackathon Build
        </div>
      </div>
    </aside>
  )
}
