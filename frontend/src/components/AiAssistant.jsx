import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react'
import { chatWithAI } from '../services/api'

const SUGGESTED = [
  'Which shipments are at highest risk right now?',
  'How can I reduce delays in the Mumbai–Delhi corridor?',
  'What should I do when a port congestion alert fires?',
  'Explain the ML model risk factors',
  'How does the A* route optimizer work?',
]

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
        isUser ? 'bg-cyan-500/20' : 'bg-emerald-500/20'
      }`}>
        {isUser ? <User size={15} className="text-cyan-400" /> : <Bot size={15} className="text-emerald-400" />}
      </div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isUser
          ? 'text-white rounded-tr-sm'
          : 'text-slate-200 rounded-tl-sm chat-prose'
      }`}
        style={{
          background: isUser
            ? 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(16,185,129,0.2))'
            : '#0f172a',
          border: isUser ? '1px solid rgba(6,182,212,0.3)' : '1px solid #1e293b',
          whiteSpace: 'pre-wrap',
        }}
        dangerouslySetInnerHTML={{ __html: isUser ? msg.content : formatMarkdown(msg.content) }}
      />
    </div>
  )
}

function formatMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3}\s(.+)$/gm, '<div class="font-semibold text-emerald-400 mt-2">$1</div>')
    .replace(/^[-*]\s(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n/g, '<br/>')
}

export default function AiAssistant() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm **LogiSense AI**, powered by Groq's llama-3.3-70b-versatile model.\n\nI have real-time context about your supply chain. Ask me anything about:\n- Current shipment risks\n- Route optimization strategies\n- Disruption analysis\n- Operational recommendations",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (text) => {
    const content = text ?? input.trim()
    if (!content || loading) return
    setInput('')

    const userMsg = { role: 'user', content }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setLoading(true)

    try {
      const apiMessages = newMessages.filter((m) => m.role !== 'system').slice(-10)
      const r = await chatWithAI(apiMessages, true)
      setMessages((prev) => [...prev, { role: 'assistant', content: r.data.response }])
    } catch (e) {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: 'Connection error. Please try again.',
      }])
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col h-full rounded-xl overflow-hidden"
      style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
          <Bot size={18} className="text-white" />
        </div>
        <div>
          <div className="font-semibold text-slate-200 text-sm">LogiSense AI Assistant</div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Sparkles size={10} className="text-emerald-400" />
            llama-3.3-70b-versatile · Real-time context
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="live-dot" />
          <span className="text-xs text-emerald-400">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => <MessageBubble key={i} msg={m} />)}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-emerald-500/20">
              <Bot size={15} className="text-emerald-400" />
            </div>
            <div className="rounded-2xl rounded-tl-sm px-4 py-3"
              style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <Loader2 size={16} className="animate-spin text-emerald-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length < 3 && (
        <div className="px-4 pb-3 flex flex-wrap gap-2">
          {SUGGESTED.map((s) => (
            <button key={s} onClick={() => send(s)}
              className="text-xs px-3 py-1.5 rounded-full text-slate-400 hover:text-emerald-400 transition-colors"
              style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-slate-800">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Ask about shipment risks, routes, alerts…"
            className="flex-1 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            style={{ background: '#0f172a', border: '1px solid #334155' }}
          />
          <button onClick={() => send()} disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
            <Send size={16} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  )
}
