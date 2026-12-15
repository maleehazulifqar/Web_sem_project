import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowRight, Locate, Navigation, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { CONTACT, waLink } from '../../config/contact'
import { addEnglishBaseMap } from '../../lib/mapBase'
import { currentStepIndex, formatDistance } from '../../lib/navigation'
import { CATEGORIES, buildPlacesQuery, toPlaces } from '../../lib/places'
import { routeBetween } from '../../services/geoService'

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
const CACHE_KEY = 'sugar-cloud-places' // not "sc_" so the legacy cleanup keeps it
const DAY_MS = 24 * 60 * 60 * 1000

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return c && Date.now() - c.at < DAY_MS && c.data?.length ? c.data : null
  } catch { return null }
}

async function askServer(url, signal) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 8000)
  const stop = () => ctl.abort()
  signal?.addEventListener('abort', stop)
  try {
    const { lat, lng } = CONTACT.location
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(buildPlacesQuery(lat, lng))}`,
      signal: ctl.signal,
    })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return toPlaces((await res.json()).elements ?? [])
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}
const REROUTE_M = 30
const LABEL_ZOOM = 14
const REFRESH_MS = 60000

const googleDirections = (from, to) =>
  `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from.lat},${from.lng}` : ''}&destination=${to.lat},${to.lng}`

export function metresBetween(a, b) {
  const R = 6371000
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function el(tag, text, style = {}) {
  const node = document.createElement(tag)
  node.textContent = text
  Object.assign(node.style, style)
  return node
}

function link(text, href, style = {}) {
  const a = document.createElement('a')
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.textContent = text
  Object.assign(a.style, { display: 'block', ...style })
  return a
}

function bakeryPopup() {
  const { lat, lng } = CONTACT.location
  const root = document.createElement('div')
  root.append(el('p', CONTACT.businessName, { fontWeight: '700', margin: '0 0 2px' }), el('p', CONTACT.address, { margin: '0 0 6px' }))
  root.append(link(`WhatsApp ${CONTACT.whatsapp.name}: ${CONTACT.whatsapp.number}`, waLink('Assalam o alaikum, I want to ask about Sugar Cloud.'), { color: '#CB0E31', fontWeight: '700', marginBottom: '4px' }))
  root.append(link('Directions in Google Maps', googleDirections(null, { lat, lng }), { marginBottom: '4px' }))
  CONTACT.emails.filter((e) => e.email).forEach((e) => root.append(link(e.email, `mailto:${e.email}`)))
  return root
}

function placePopup(p, catLabel) {
  const root = document.createElement('div')
  root.append(el('p', p.name, { fontWeight: '700', margin: '0 0 2px' }), el('p', catLabel, { margin: '0 0 6px', fontSize: '12px' }))
  root.append(link('Directions in Google Maps', googleDirections(null, p)))
  return root
}

function tapPopup(lat, lng, onRoute) {
  const root = document.createElement('div')
  root.append(el('p', 'Selected point', { fontWeight: '700', margin: '0 0 6px' }))
  const btn = document.createElement('button')
  btn.textContent = 'Directions from here to the bakery'
  Object.assign(btn.style, { background: '#CB0E31', color: '#fff', border: 'none', borderRadius: '999px', padding: '6px 12px', fontWeight: '700', cursor: 'pointer' })
  btn.addEventListener('click', () => onRoute({ lat, lng, source: 'tap' }))
  root.append(btn)
  return root
}

/** Cached for a day. Tries each server in turn, and once more after a short wait. */
async function fetchPlaces(signal) {
  const cached = readCache()
  if (cached) return cached
  let lastErr = new Error('unavailable')
  for (let round = 0; round < 1; round++) {
    for (const url of OVERPASS) {
      try {
        const data = await askServer(url, signal)
        if (data.length) localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }))
        return data
      } catch (err) {
        if (signal?.aborted) throw err
        lastErr = err
      }
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
  throw lastErr
}

function speak(text) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'
  u.rate = 1
  window.speechSynthesis.speak(u)
}

/**
 * Real-time map with free turn-by-turn navigation (OpenStreetMap routing, no key).
 * - Live location on/off: your dot moves, the route updates, and the next turn is shown.
 * - Voice on/off: reads each turn aloud (uses the browser's built-in voice, free).
 * - Nearby places as coloured dots with names; the bakery is the cupcake pin.
 */
export default function CityMap() {
  const ref = useRef(null)
  const mapRef = useRef(null)
  const placesLayer = useRef(null)
  const youLayer = useRef(null)
  const routeLayer = useRef(null)
  const placeMarkers = useRef([])
  const watchId = useRef(null)
  const refreshTimer = useRef(null)
  const fittedRef = useRef(false)
  const liveRef = useRef(false)
  const voiceRef = useRef(false)

  const [places, setPlaces] = useState([])
  const [placesStatus, setPlacesStatus] = useState('loading')
  const [origin, setOrigin] = useState(null) // where the route starts { lat, lng, source }
  const [me, setMe] = useState(null) // your live position (or the tapped point)
  const [route, setRoute] = useState(null) // { km, min, coords, steps }
  const [stepIndex, setStepIndex] = useState(0)
  const [live, setLive] = useState(false)
  const [voice, setVoice] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [msg, setMsg] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    liveRef.current = live
  }, [live])
  useEffect(() => {
    voiceRef.current = voice
    if (!voice && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [voice])

  // Map (created once)
  useEffect(() => {
    const { lat, lng } = CONTACT.location
    const map = L.map(ref.current, { center: [lat, lng], zoom: 14, zoomControl: false, scrollWheelZoom: true })
    addEnglishBaseMap(map)

    L.marker([lat, lng], { icon: L.divIcon({ className: 'sc-pin', html: '🧁', iconSize: [36, 36], iconAnchor: [18, 36] }) })
      .bindPopup(bakeryPopup(), { maxWidth: 280 })
      .addTo(map)
      .bindTooltip(CONTACT.businessName, { permanent: true, direction: 'top', offset: [0, -36], className: 'sc-label' })

    placesLayer.current = L.layerGroup().addTo(map)
    routeLayer.current = L.layerGroup().addTo(map)
    youLayer.current = L.layerGroup().addTo(map)

    map.on('zoomend', () => {
      const show = map.getZoom() >= LABEL_ZOOM
      placeMarkers.current.forEach((m) => (show ? m.openTooltip() : m.closeTooltip()))
    })
    map.on('click', (e) => {
      L.popup({ maxWidth: 240 }).setLatLng(e.latlng).setContent(tapPopup(e.latlng.lat, e.latlng.lng, (o) => { setOrigin(o); setMe(o) })).openOn(map)
    })

    mapRef.current = map
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
      clearInterval(refreshTimer.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Nearby places (with a fallback server, a cache, and a retry button)
  useEffect(() => {
    const ac = new AbortController()
    setPlacesStatus('loading')
    fetchPlaces(ac.signal)
      .then((list) => {
        setPlaces(list)
        setPlacesStatus('ready')
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setPlacesStatus('error')
      })
    return () => ac.abort()
  }, [retry])

  // Draw places as coloured dots with names
  useEffect(() => {
    const layer = placesLayer.current
    const map = mapRef.current
    if (!layer || !map) return
    layer.clearLayers()
    placeMarkers.current = []
    places.forEach((p) => {
      const label = CATEGORIES.find((c) => c.key === p.cat)?.label ?? ''
      const dot = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#FFFFFF', weight: 2, fillColor: p.color, fillOpacity: 1 })
        .bindPopup(placePopup(p, label), { maxWidth: 240 })
        .bindTooltip(p.name, { direction: 'top', offset: [0, -8], className: 'sc-label' })
      dot.placeId = p.id
      dot.addTo(layer)
      placeMarkers.current.push(dot)
    })
    if (map.getZoom() >= LABEL_ZOOM) placeMarkers.current.forEach((m) => m.openTooltip())
  }, [places])

  // Route from the origin to the bakery
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    routeLayer.current.clearLayers()
    if (!origin) {
      setRoute(null)
      setStepIndex(0)
      fittedRef.current = false
      return
    }
    const ac = new AbortController()
    routeBetween(origin, CONTACT.location, ac.signal).then((r) => {
      routeLayer.current.clearLayers()
      if (!r) {
        setRoute(null)
        setMsg('Route is not available right now. Use Google Maps below.')
        return
      }
      const line = L.polyline(r.coords, { color: '#CB0E31', weight: 6, opacity: 0.85 }).addTo(routeLayer.current)
      setRoute(r)
      setStepIndex(0)
      setUpdatedAt(new Date())
      setMsg('')
      if (!fittedRef.current) {
        map.fitBounds(line.getBounds().extend([CONTACT.location.lat, CONTACT.location.lng]).pad(0.15), { maxZoom: 16 })
        fittedRef.current = true
      }
    }).catch(() => {})
    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin?.lat, origin?.lng, origin?.source])

  // Your dot, and which turn is next, every time your position changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    youLayer.current.clearLayers()
    if (!me) return
    L.marker([me.lat, me.lng], {
      icon: L.divIcon({ className: 'sc-you-wrap', html: '<span class="sc-you"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      interactive: false,
    }).addTo(youLayer.current)
    if (liveRef.current) map.panTo([me.lat, me.lng], { animate: true })
    if (route?.steps?.length) {
      setStepIndex((prev) => {
        const next = currentStepIndex(route.steps, me, prev, metresBetween)
        if (next !== prev && voiceRef.current) speak(route.steps[next].instruction)
        return next
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, route])

  const showMyLocation = () => {
    setMsg('')
    if (!navigator.geolocation) return setMsg('Your browser cannot share location.')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'gps' }
        setMe(p)
        setOrigin(p)
        mapRef.current?.setView([p.lat, p.lng], 16)
      },
      () => setMsg('Location permission was not allowed. Allow it in the browser and try again.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const turnLiveOn = () => {
    setMsg('')
    if (!navigator.geolocation) return setMsg('Your browser cannot share location.')
    if (watchId.current !== null) return
    setLive(true)
    fittedRef.current = false
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'gps' }
        setMe(next)
        setUpdatedAt(new Date())
        // Recalculate the route only after a real move, so the map does not flicker
        setOrigin((prev) => (prev && prev.source === 'gps' && metresBetween(prev, next) < REROUTE_M ? prev : next))
      },
      () => {
        setMsg('Live location stopped. Allow location permission and turn it on again.')
        turnLiveOff()
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
    refreshTimer.current = setInterval(() => setOrigin((prev) => (prev ? { ...prev } : prev)), REFRESH_MS)
  }

  const turnLiveOff = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
    clearInterval(refreshTimer.current)
    setLive(false)
  }

  const clearAll = () => {
    turnLiveOff()
    setOrigin(null)
    setMe(null)
    setVoice(false)
    setMsg('')
  }

  const resetView = () => {
    const { lat, lng } = CONTACT.location
    mapRef.current?.setView([lat, lng], 14)
  }

  const focusPlace = (p) => {
    const m = mapRef.current
    if (!m) return
    m.setView([p.lat, p.lng], 17)
    placeMarkers.current.find((d) => d.placeId === p.id)?.openPopup()
  }

  const steps = route?.steps ?? []
  const current = steps[stepIndex]
  const next = steps[stepIndex + 1]
  const toCurrent = me && current ? metresBetween(me, current.location) : null
  const arrived = current?.type === 'arrive' && toCurrent !== null && toCurrent < 40
  const secondsAgo = updatedAt ? Math.round((Date.now() - updatedAt.getTime()) / 1000) : null

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={live ? turnLiveOff : turnLiveOn}
          aria-pressed={live}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-soft transition ${live ? 'bg-espresso text-white' : 'bg-white text-espresso'}`}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-lime' : 'bg-espresso/30'}`} />
          Live location: {live ? 'On' : 'Off'}
        </button>
        <button
          onClick={() => setVoice((v) => !v)}
          disabled={!route}
          aria-pressed={voice}
          className="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-bold text-espresso shadow-soft disabled:opacity-40"
        >
          {voice ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Voice {voice ? 'on' : 'off'}
        </button>
        <button onClick={showMyLocation} className="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-bold text-espresso shadow-soft"><Locate className="h-3.5 w-3.5" /> My location</button>
        <button onClick={resetView} className="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-bold text-espresso shadow-soft"><RotateCcw className="h-3.5 w-3.5" /> Bakery</button>
        {(origin || live) && <button onClick={clearAll} className="rounded-full bg-white px-3 py-2 text-xs font-bold text-espresso shadow-soft">Clear</button>}
      </div>

      {route && current && (
        <div className="overflow-hidden rounded-3xl bg-espresso text-cream shadow-soft" aria-live="polite">
          <div className="flex items-center gap-4 p-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-crimson">
              <ArrowRight className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight">{arrived ? 'You have arrived' : current.instruction}</p>
              {!arrived && toCurrent !== null && <p className="text-sm text-cream/70">in {formatDistance(toCurrent)}</p>}
            </div>
          </div>
          {next && !arrived && (
            <p className="border-t border-cream/10 px-5 py-3 text-sm text-cream/80">Then: {next.instruction}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cream/10 px-5 py-3 text-xs text-cream/70">
            <span>
              {route.km} km · about {route.min} min to Sugar Cloud Bakery
              {live && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 font-bold text-limeink">Live</span>}
              {secondsAgo !== null && <span className="ml-2">updated {secondsAgo < 5 ? 'just now' : `${secondsAgo}s ago`}</span>}
            </span>
            <a href={googleDirections(origin, CONTACT.location)} target="_blank" rel="noopener noreferrer" className="font-bold text-strawberry hover:underline">Google Maps</a>
          </div>
          <details className="border-t border-cream/10 px-5 py-3 text-sm">
            <summary className="cursor-pointer font-bold">All turns ({steps.length - 1})</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-cream/85">
              {steps.slice(0, -1).map((s, i) => (
                <li key={i} className={i < stepIndex ? 'opacity-40' : i === stepIndex ? 'font-bold text-strawberry' : ''}>
                  {s.instruction} <span className="text-cream/50">({formatDistance(s.distance)})</span>
                </li>
              ))}
            </ol>
          </details>
        </div>
      )}

      <div ref={ref} className="h-[28rem] w-full overflow-hidden rounded-3xl shadow-soft md:h-[36rem]" role="region" aria-label="Map of Sugar Cloud Bakery in Kamra" />

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-espresso/75">
        {CATEGORIES.map((c) => (
          <span key={c.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
            {c.label}
          </span>
        ))}
      </div>

      <p className="text-xs text-espresso/60">
        {placesStatus === 'loading' && 'Loading nearby places…'}
        {placesStatus === 'ready' && `${places.length} places within 3 km. Zoom in to see names. Tap a dot for details.`}
        {placesStatus === 'error' && 'Nearby places could not load right now. The bakery pin still works.'}
        {msg && <span className="ml-2 font-bold text-crimson">{msg}</span>}
      </p>
    </div>
  )
}
