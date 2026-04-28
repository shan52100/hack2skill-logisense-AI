import { useState, useEffect, useCallback } from 'react'
import { Cloud, Wind, Thermometer, Droplets, Car, RefreshCw, Wifi } from 'lucide-react'
import { getLiveCombined } from '../services/api'

const TRAFFIC_STYLE = {
  FREE:     { color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  LIGHT:    { color: '#06b6d4', bg: 'rgba(6,182,212,0.1)'  },
  MODERATE: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  HEAVY:    { color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
  GRIDLOCK: { color: '#f43f5e', bg: 'rgba(244,63,94,0.1)'  },
}

const SEV_COLOR = (s) => {
  if (s >= 0.7) return '#f43f5e'
  if (s >= 0.4) return '#f97316'
  if (s >= 0.2) return '#f59e0b'
  return '#10b981'
}

function WeatherIcon({ iconCode, condition, size = 32 }) {
  if (iconCode) {
    return (
      <img
        src={`https://openweathermap.org/img/wn/${iconCode}@2x.png`}
        alt={condition}
        style={{ width: size, height: size, filter: 'brightness(1.2)' }}
      />
    )
  }
  return <Cloud size={size} className="text-slate-400" />
}

function CityCard({ item }) {
  const { city, weather: w, traffic: t } = item
  const ts = TRAFFIC_STYLE[t?.level] || TRAFFIC_STYLE.LIGHT
  const sev = w?.severity ?? 0

  return (
    <div className="rounded-xl p-3 transition-all hover:scale-[1.02]"
      style={{ background: '#0f172a', border: '1px solid #1e293b' }}>

      {/* City name + weather icon */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-sm font-semibold text-slate-200">{city}</div>
          {w?.description && (
            <div className="text-xs text-slate-500">{w.description}</div>
          )}
        </div>
        {w?.icon ? (
          <WeatherIcon iconCode={w.icon} condition={w.condition} size={36} />
        ) : (
          <Cloud size={20} className="text-slate-600" />
        )}
      </div>

      {/* Weather stats */}
      {w?.temp_c !== undefined ? (
        <div className="grid grid-cols-3 gap-1 mb-2 text-xs">
          <div className="flex items-center gap-1 text-slate-400">
            <Thermometer size={10} style={{ color: sev > 0.5 ? '#f97316' : '#06b6d4' }} />
            <span>{w.temp_c}°C</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <Wind size={10} className="text-slate-500" />
            <span>{w.wind_speed} m/s</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <Droplets size={10} className="text-cyan-500" />
            <span>{w.humidity}%</span>
          </div>
        </div>
      ) : (
        <div className="text-xs text-slate-600 mb-2 italic">Weather loading…</div>
      )}

      {/* Weather severity bar */}
      {w?.severity !== undefined && (
        <div className="mb-2">
          <div className="flex justify-between text-xs mb-0.5">
            <span className="text-slate-500">Weather risk</span>
            <span style={{ color: SEV_COLOR(sev) }}>{(sev * 100).toFixed(0)}%</span>
          </div>
          <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${sev * 100}%`, background: SEV_COLOR(sev) }} />
          </div>
        </div>
      )}

      {/* Traffic badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Car size={11} style={{ color: ts.color }} />
          <span className="text-xs font-medium" style={{ color: ts.color }}>{t?.level ?? '—'}</span>
        </div>
        <div className="text-xs text-slate-500">
          {t?.avg_speed_kmh ? `${t.avg_speed_kmh} km/h` : ''}
        </div>
        <div className="text-xs px-1.5 py-0.5 rounded-full"
          style={{ background: ts.bg, color: ts.color }}>
          {t ? `${(t.density * 100).toFixed(0)}%` : '—'}
        </div>
      </div>
    </div>
  )
}

export default function LiveDataPanel() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [tab, setTab] = useState('weather')

  const load = useCallback(async () => {
    try {
      const r = await getLiveCombined()
      setData(r.data.data)
      setLastUpdated(new Date())
    } catch (_) {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Auto-refresh traffic every 60s (traffic changes fast; weather uses backend cache)
  useEffect(() => {
    const id = setInterval(load, 60000)
    return () => clearInterval(id)
  }, [load])

  const weatherCities = data.filter((d) => d.weather?.condition)
  const trafficCities = [...data].sort((a, b) => (b.traffic?.density ?? 0) - (a.traffic?.density ?? 0))

  const topWeatherRisk = weatherCities.reduce((a, b) =>
    (b.weather?.severity ?? 0) > (a.weather?.severity ?? 0) ? b : a, weatherCities[0] ?? {})

  const topTrafficCity = trafficCities[0]

  return (
    <div className="rounded-xl overflow-hidden flex flex-col"
      style={{ background: '#0a0f1e', border: '1px solid #1e293b' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Wifi size={14} className="text-cyan-400" />
          <span className="text-sm font-semibold text-slate-200">Live Weather & Traffic</span>
          <span className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
            OpenWeather API
          </span>
        </div>
        <button onClick={load}
          className="text-slate-500 hover:text-emerald-400 transition-colors p-1 rounded">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Summary strip */}
      {!loading && data.length > 0 && (
        <div className="grid grid-cols-2 gap-3 px-4 py-3 border-b border-slate-800">
          <div className="rounded-lg p-2" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <div className="text-xs text-slate-500 mb-1">Worst Weather</div>
            <div className="flex items-center gap-2">
              {topWeatherRisk?.weather?.icon && (
                <WeatherIcon iconCode={topWeatherRisk.weather.icon} condition="" size={24} />
              )}
              <div>
                <div className="text-xs font-semibold text-slate-200">{topWeatherRisk?.city ?? '—'}</div>
                <div className="text-xs" style={{ color: SEV_COLOR(topWeatherRisk?.weather?.severity ?? 0) }}>
                  Sev {((topWeatherRisk?.weather?.severity ?? 0) * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-lg p-2" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <div className="text-xs text-slate-500 mb-1">Most Congested</div>
            <div>
              <div className="text-xs font-semibold text-slate-200">{topTrafficCity?.city ?? '—'}</div>
              <div className="text-xs" style={{ color: TRAFFIC_STYLE[topTrafficCity?.traffic?.level]?.color ?? '#94a3b8' }}>
                {topTrafficCity?.traffic?.level} · {topTrafficCity?.traffic?.avg_speed_kmh} km/h
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex px-4 py-2 gap-2 border-b border-slate-800">
        {['weather', 'traffic'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className="px-3 py-1 rounded-lg text-xs font-medium transition-all capitalize"
            style={tab === t
              ? { background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
              : { background: '#0f172a', color: '#64748b', border: '1px solid #1e293b' }}>
            {t === 'weather' ? '🌤 Weather' : '🚗 Traffic'}
          </button>
        ))}
        {lastUpdated && (
          <span className="ml-auto text-xs text-slate-600 self-center">
            {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* City grid */}
      <div className="overflow-y-auto p-3" style={{ maxHeight: '380px' }}>
        {loading ? (
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl animate-pulse bg-slate-800/40" />
            ))}
          </div>
        ) : tab === 'weather' ? (
          <div className="grid grid-cols-2 gap-2">
            {(weatherCities.length ? weatherCities : data).map((item) => (
              <CityCard key={item.city} item={item} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {trafficCities.map((item) => (
              <CityCard key={item.city} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
