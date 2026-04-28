import AiAssistant from '../components/AiAssistant'
import { Bot, Sparkles, Cpu } from 'lucide-react'

export default function AssistantPage() {
  return (
    <div className="space-y-4 h-full flex flex-col" style={{ height: 'calc(100vh - 48px)' }}>
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Bot size={20} className="text-emerald-400" /> AI Assistant
        </h1>
        <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-2">
          <Sparkles size={13} className="text-emerald-400" />
          Powered by Groq llama-3.3-70b-versatile — real-time supply chain intelligence
        </p>
      </div>

      {/* Capability badges */}
      <div className="flex flex-wrap gap-2">
        {[
          '🔍 Risk Analysis', '🗺 Route Suggestions', '⚠ Alert Triage',
          '📊 Trend Insights', '🚚 Fleet Advice', '🌦 Weather Impact',
        ].map((c) => (
          <span key={c} className="text-xs px-3 py-1 rounded-full"
            style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
            {c}
          </span>
        ))}
      </div>

      <div className="flex-1" style={{ minHeight: 0 }}>
        <AiAssistant />
      </div>
    </div>
  )
}
