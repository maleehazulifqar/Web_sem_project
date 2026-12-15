import { toSteps } from '../lib/navigation'

/*
 * Map services, free and key-less:
 *  - Nominatim (OpenStreetMap): address search and "what is at this pin" (reverse lookup).
 *  - OSRM: driving route, distance, time, and turn-by-turn steps.
 * Both are public servers. Keep traffic low (the picker waits before searching, and only searches 3+ letters).
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org'
const OSRM = 'https://router.project-osrm.org'

export async function searchPlaces(query, signal) {
  const url = `${NOMINATIM}/search?format=jsonv2&countrycodes=pk&limit=5&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal, headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error('Address search is unavailable right now. Tap the map instead.')
  const rows = await res.json()
  return rows.map((r) => ({ label: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }))
}

export async function reverseLabel(lat, lng, signal) {
  const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`, { signal, headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error('lookup failed')
  const d = await res.json()
  return d.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

/**
 * Driving route from one point to another, with turn-by-turn steps.
 * Returns { km, min, coords, steps } or null when the service is unavailable.
 */
export async function routeBetween(from, to, signal) {
  try {
    const url = `${OSRM}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`
    const res = await fetch(url, { signal })
    if (!res.ok) return null
    const data = await res.json()
    const r = data.routes?.[0]
    if (!r) return null
    return {
      km: Math.round((r.distance / 1000) * 10) / 10,
      min: Math.max(1, Math.round(r.duration / 60)),
      coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      steps: toSteps(r.legs?.[0]?.steps ?? []),
    }
  } catch (err) {
    if (err.name === 'AbortError') throw err
    return null
  }
}
