import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, Search } from 'lucide-react'
import { CONTACT } from '../../config/contact'
import { reverseLabel, routeBetween, searchPlaces } from '../../services/geoService'
import { fieldClass } from '../common/Field'
import { addEnglishBaseMap } from '../../lib/mapBase'

/*
 * Delivery pin. The customer searches an address, taps the map, uses their location, or drags the pin.
 * Shows the route and distance to the bakery, and a link to navigate in Google Maps.
 * value: { lat, lng, label } | null     onChange: (value) => void
 */
export default function LocationPicker({ value, onChange, error }) {
  const mapEl = useRef(null)
  const map = useRef(null)
  const pinLayer = useRef(null)
  const routeLayer = useRef(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [route, setRoute] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  // Pin the point and look up its label. Used by taps, drags, search and "my location".
  const setPin = async (lat, lng) => {
    setBusy(true)
    const label = await reverseLabel(lat, lng).catch(() => `${lat.toFixed(5)}, ${lng.toFixed(5)}`)
    setBusy(false)
    onChangeRef.current({ lat, lng, label })
  }

  // Map (created once)
  useEffect(() => {
    const start = CONTACT.location
    const m = L.map(mapEl.current, { center: [start.lat, start.lng], zoom: 15, zoomControl: false, scrollWheelZoom: true })
    addEnglishBaseMap(m)
    L.marker([start.lat, start.lng], { icon: L.divIcon({ className: 'sc-pin', html: '🧁', iconSize: [36, 36], iconAnchor: [18, 36] }) })
      .bindPopup('Sugar Cloud Bakery').addTo(m)
    pinLayer.current = L.layerGroup().addTo(m)
    routeLayer.current = L.layerGroup().addTo(m)
    m.on('click', (e) => setPin(e.latlng.lat, e.latlng.lng))
    map.current = m
    setTimeout(() => m.invalidateSize(), 200)
    return () => {
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Draw the pin, the route to the bakery, and keep the map on the pin
  useEffect(() => {
    const m = map.current
    if (!m) return
    pinLayer.current.clearLayers()
    routeLayer.current.clearLayers()
    setRoute(null)
    if (!value) return

    const pin = L.marker([value.lat, value.lng], {
      draggable: true,
      icon: L.divIcon({ className: 'sc-place', html: '📍', iconSize: [30, 30], iconAnchor: [15, 30] }),
    }).addTo(pinLayer.current)
    pin.on('dragend', (e) => {
      const p = e.target.getLatLng()
      setPin(p.lat, p.lng)
    })
    m.setView([value.lat, value.lng], Math.max(m.getZoom(), 16))

    const ac = new AbortController()
    routeBetween(value, CONTACT.location, ac.signal).then((r) => {
      if (!r || !map.current) return
      routeLayer.current.clearLayers()
      L.polyline(r.coords, { color: '#CB0E31', weight: 4, opacity: 0.8 }).addTo(routeLayer.current)
      setRoute(r)
    }).catch(() => {})
    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng])

  // Address search, 600 ms after typing stops (keeps the free service happy)
  useEffect(() => {
    const q = query.trim()
    if (q.length < 3) {
      setResults([])
      return
    }
    const ac = new AbortController()
    const t = setTimeout(() => {
      searchPlaces(q, ac.signal)
        .then(setResults)
        .catch((err) => {
          if (err.name !== 'AbortError') setMsg(err.message)
        })
    }, 600)
    return () => {
      clearTimeout(t)
      ac.abort()
    }
  }, [query])

  const pickResult = (r) => {
    setResults([])
    setQuery('')
    setMsg('')
    onChangeRef.current({ lat: r.lat, lng: r.lng, label: r.label })
  }

  const locateMe = () => {
    setMsg('')
    if (!navigator.geolocation) return setMsg('Your browser cannot share location. Search or tap the map.')
    navigator.geolocation.getCurrentPosition(
      (pos) => setPin(pos.coords.latitude, pos.coords.longitude),
      () => setMsg('Location permission was not allowed. Search or tap the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div className="space-y-3 rounded-2xl bg-cream p-4">
      <p className="text-sm font-bold">Pin your delivery location</p>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your area or street (e.g. Kamra, Qutba Mor)"
          aria-label="Search address"
          className={`${fieldClass(false)} pl-9 text-sm`}
        />
        {results.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl bg-white p-1 shadow-2xl">
            {results.map((r) => (
              <li key={`${r.lat}-${r.lng}`}>
                <button type="button" onClick={() => pickResult(r)} className="w-full rounded-xl px-3 py-2 text-left text-xs hover:bg-strawberry/30">{r.label}</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button type="button" onClick={locateMe} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold shadow-soft">
        <LocateFixed className="h-4 w-4 text-crimson" /> Use my current location
      </button>

      <div ref={mapEl} className="h-64 w-full overflow-hidden rounded-2xl shadow-soft" role="region" aria-label="Delivery location map" />

      {value ? (
        <div className="space-y-1 text-xs">
          <p className="font-bold">📍 {busy ? 'Finding address…' : value.label}</p>
          {route && <p>About {route.km} km and {route.min} min driving from the bakery.</p>}
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${value.lat},${value.lng}`} target="_blank" rel="noopener noreferrer" className="font-bold text-crimson hover:underline">
            Open this pin in Google Maps
          </a>
        </div>
      ) : (
        <p className="text-xs text-espresso/60">Search, tap the map, or use your location. Drag the pin to adjust it.</p>
      )}

      {msg && <p className="text-xs font-bold text-crimson">{msg}</p>}
      {error && <p className="text-sm font-bold text-crimson">{error}</p>}
    </div>
  )
}
