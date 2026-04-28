import RouteOptimizer from '../components/RouteOptimizer'
import { Route } from 'lucide-react'

export default function RoutesPage() {
  return (
    <div className="space-y-5 h-full">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Route size={20} className="text-emerald-400" /> Route Optimizer
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">A* pathfinding across India's logistics network — Optimal, Fastest, and Safest routes</p>
      </div>
      <div style={{ minHeight: '600px' }}>
        <RouteOptimizer />
      </div>
    </div>
  )
}
