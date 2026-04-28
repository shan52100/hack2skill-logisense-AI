import { useEffect, useRef } from 'react'
import L from 'leaflet'

const RISK_CONFIG = {
  LOW:      { color: '#10b981', shadow: 'rgba(16,185,129,0.6)',  size: 12 },
  MEDIUM:   { color: '#f59e0b', shadow: 'rgba(245,158,11,0.6)',  size: 13 },
  HIGH:     { color: '#f97316', shadow: 'rgba(249,115,22,0.7)',  size: 14 },
  CRITICAL: { color: '#f43f5e', shadow: 'rgba(244,63,94,0.8)',   size: 16 },
}

function makeIcon(riskLevel) {
  const { color, shadow, size } = RISK_CONFIG[riskLevel] || RISK_CONFIG.LOW
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:2px solid white;
      box-shadow:0 0 10px ${shadow}, 0 0 20px ${shadow};
      cursor:pointer;
    "></div>`,
  })
}

export default function ShipmentMap({ shipments = [], height = '100%' }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef({})

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    mapRef.current = L.map(containerRef.current, { zoomControl: true }).setView([20.5937, 78.9629], 5)

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org">OSM</a> &copy; <a href="https://carto.com">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(mapRef.current)

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
      markersRef.current = {}
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current) return

    const existing = new Set(shipments.map((s) => s.shipment_id))

    // Remove stale markers
    Object.entries(markersRef.current).forEach(([id, m]) => {
      if (!existing.has(id)) { m.remove(); delete markersRef.current[id] }
    })

    // Add/update markers
    shipments.forEach((s) => {
      if (!s.lat || !s.lng) return
      const icon = makeIcon(s.risk_level)
      const popupHtml = `
        <div style="min-width:180px;font-family:system-ui;font-size:13px;line-height:1.6">
          <div style="font-weight:700;color:#10b981;margin-bottom:4px">${s.shipment_id}</div>
          <div style="color:#94a3b8">${s.origin} → ${s.destination}</div>
          <hr style="border-color:#1e293b;margin:6px 0"/>
          <div>Status: <span style="color:#f1f5f9">${s.status}</span></div>
          <div>Risk: <span style="color:${RISK_CONFIG[s.risk_level]?.color}">${s.risk_level}</span></div>
          <div>Delay Prob: <span style="color:#f59e0b">${(s.delay_probability * 100).toFixed(1)}%</span></div>
          <div>Speed: <span style="color:#06b6d4">${s.vehicle_speed?.toFixed(0) ?? '—'} km/h</span></div>
          <div>Cargo: <span style="color:#f1f5f9">${s.cargo_type ?? '—'}</span></div>
        </div>`

      if (markersRef.current[s.shipment_id]) {
        markersRef.current[s.shipment_id].setLatLng([s.lat, s.lng]).setIcon(icon)
        markersRef.current[s.shipment_id].getPopup()?.setContent(popupHtml)
      } else {
        const marker = L.marker([s.lat, s.lng], { icon })
          .addTo(mapRef.current)
          .bindPopup(popupHtml, { maxWidth: 240 })
        markersRef.current[s.shipment_id] = marker
      }
    })
  }, [shipments])

  return (
    <div ref={containerRef}
      style={{ height, width: '100%', borderRadius: '0.75rem', overflow: 'hidden' }} />
  )
}
