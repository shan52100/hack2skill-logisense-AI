import { useState, useEffect } from 'react'
import { analyzeWithAI, getFeatureImportance, getModelStats } from '../services/api'
import { FeatureImportanceChart } from '../components/RiskChart'
import { BrainCircuit, Loader2, Zap, AlertTriangle } from 'lucide-react'

const RISK_CONFIG = {
  LOW:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.2)'  },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.2)'  },
  HIGH:     { color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)'  },
  CRITICAL: { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',  border: 'rgba(244,63,94,0.3)'   },
}

const DEFAULTS = {
  vehicle_speed: 60, weather_severity: 0.2, traffic_density: 0.3,
  route_distance: 800, historical_delay_rate: 0.15, time_of_day: 14,
  cargo_weight: 1500, port_congestion: 0.25,
}

const FIELDS = [
  { key: 'vehicle_speed',        label: 'Vehicle Speed (km/h)',    min: 0,   max: 120,  step: 1   },
  { key: 'weather_severity',     label: 'Weather Severity (0–1)',  min: 0,   max: 1,    step: 0.05 },
  { key: 'traffic_density',      label: 'Traffic Density (0–1)',   min: 0,   max: 1,    step: 0.05 },
  { key: 'route_distance',       label: 'Route Distance (km)',     min: 50,  max: 3000, step: 50  },
  { key: 'historical_delay_rate',label: 'Historical Delay Rate',   min: 0,   max: 1,    step: 0.05 },
  { key: 'time_of_day',          label: 'Hour of Day (0–23)',      min: 0,   max: 23,   step: 1   },
  { key: 'cargo_weight',         label: 'Cargo Weight (kg)',       min: 100, max: 8000, step: 100 },
  { key: 'port_congestion',      label: 'Port Congestion (0–1)',   min: 0,   max: 1,    step: 0.05 },
]

function ProbBar({ label, value, color }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span style={{ color }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value * 100}%`, background: color }} />
      </div>
    </div>
  )
}

export default function PredictionsPage() {
  const [form, setForm] = useState(DEFAULTS)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [features, setFeatures] = useState([])
  const [modelStats, setModelStats] = useState(null)

  useEffect(() => {
    getFeatureImportance().then((r) => setFeatures(r.data.features)).catch(() => {})
    getModelStats().then((r) => setModelStats(r.data)).catch(() => {})
  }, [])

  const handleAnalyze = async () => {
    setLoading(true)
    setResult(null)
    try {
      const r = await analyzeWithAI(form)
      setResult(r.data)
    } catch (_) {}
    setLoading(false)
  }

  const rc = result ? RISK_CONFIG[result.risk_level] || RISK_CONFIG.LOW : null

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <BrainCircuit size={20} className="text-emerald-400" /> ML Prediction Engine
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">RandomForest + XGBoost ensemble with Groq AI analysis</p>
      </div>

      {/* Model stats */}
      {modelStats && (
        <div className="grid grid-cols-3 gap-3">
          {modelStats.models.map((m, i) => (
            <div key={m} className="rounded-xl p-3" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
              <div className="text-xs text-slate-500 mb-1">{m}</div>
              <div className="text-lg font-bold text-emerald-400">
                {modelStats.accuracy?.[m.toLowerCase().replace(' ', '_')]
                  ? `${(modelStats.accuracy[m.toLowerCase().replace(' ', '_')] * 100).toFixed(1)}%`
                  : '—'}
              </div>
              <div className="text-xs text-slate-600">accuracy</div>
            </div>
          ))}
          <div className="rounded-xl p-3" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
            <div className="text-xs text-slate-500 mb-1">Features</div>
            <div className="text-lg font-bold text-cyan-400">{modelStats.features?.length ?? 8}</div>
            <div className="text-xs text-slate-600">input features</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Input form */}
        <div className="rounded-xl p-5" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Feature Inputs</h3>
          <div className="space-y-4">
            {FIELDS.map(({ key, label, min, max, step }) => (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <label className="text-xs text-slate-400">{label}</label>
                  <span className="text-xs font-mono text-emerald-400">{form[key]}</span>
                </div>
                <input type="range" min={min} max={max} step={step} value={form[key]}
                  onChange={(e) => setForm((p) => ({ ...p, [key]: parseFloat(e.target.value) }))}
                  className="w-full accent-emerald-500" />
              </div>
            ))}
          </div>
          <button onClick={handleAnalyze} disabled={loading}
            className="mt-5 w-full py-3 rounded-xl font-semibold text-sm text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
            {loading ? 'Analyzing with AI…' : 'Predict + AI Analysis'}
          </button>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {result && rc ? (
            <>
              {/* Risk level */}
              <div className="rounded-xl p-5" style={{ background: rc.bg, border: `1px solid ${rc.border}` }}>
                <div className="flex items-center gap-3 mb-3">
                  <AlertTriangle size={20} style={{ color: rc.color }} />
                  <div>
                    <div className="text-2xl font-bold" style={{ color: rc.color }}>{result.risk_level}</div>
                    <div className="text-sm text-slate-400">Confidence: {(result.confidence * 100).toFixed(1)}%</div>
                  </div>
                  <div className="ml-auto text-3xl font-bold" style={{ color: rc.color }}>
                    {(result.delay_probability * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="text-xs text-slate-500">Delay Probability</div>
              </div>

              {/* Probability breakdown */}
              <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
                <h4 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wide">Risk Class Probabilities</h4>
                <div className="space-y-3">
                  <ProbBar label="LOW" value={result.probabilities.LOW} color="#10b981" />
                  <ProbBar label="MEDIUM" value={result.probabilities.MEDIUM} color="#f59e0b" />
                  <ProbBar label="HIGH" value={result.probabilities.HIGH} color="#f97316" />
                  <ProbBar label="CRITICAL" value={result.probabilities.CRITICAL} color="#f43f5e" />
                </div>
              </div>

              {/* AI Recommendation */}
              {result.ai_recommendation && (
                <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <BrainCircuit size={14} className="text-emerald-400" />
                    <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">AI Recommendation</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{result.ai_recommendation}</p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl p-8 flex flex-col items-center justify-center text-slate-600 gap-3"
              style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
              <BrainCircuit size={40} />
              <div className="text-sm">Adjust parameters and click Predict</div>
            </div>
          )}

          {/* Feature Importance */}
          {features.length > 0 && (
            <div className="rounded-xl p-4" style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
              <h4 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wide">Feature Importance</h4>
              <FeatureImportanceChart features={features} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
