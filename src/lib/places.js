/* Nearby places: categories, colours, the free OpenStreetMap query, and parsing. No icons, only coloured dots. */
export const CATEGORIES = [
  { key: 'worship', label: 'Mosques', color: '#15803d' },
  { key: 'health', label: 'Hospitals & clinics', color: '#dc2626' },
  { key: 'school', label: 'Schools & colleges', color: '#2563eb' },
  { key: 'hotel', label: 'Hotels', color: '#7c3aed' },
  { key: 'market', label: 'Markets & shops', color: '#ea580c' },
  { key: 'bank', label: 'Banks & ATMs', color: '#0f766e' },
  { key: 'fuel', label: 'Fuel', color: '#ca8a04' },
]
const COLOR = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.color]))

export function categoryOf(tags = {}) {
  const a = tags.amenity
  if (a === 'place_of_worship') return 'worship'
  if (['hospital', 'clinic', 'doctors', 'pharmacy'].includes(a)) return 'health'
  if (['school', 'college', 'university'].includes(a)) return 'school'
  if (['bank', 'atm'].includes(a)) return 'bank'
  if (a === 'fuel') return 'fuel'
  if (a === 'marketplace' || ['supermarket', 'convenience', 'mall'].includes(tags.shop)) return 'market'
  if (['hotel', 'guest_house', 'motel'].includes(tags.tourism)) return 'hotel'
  return null
}

export function buildPlacesQuery(lat, lng, radius = 3000) {
  const q = [
    `nwr(around:${radius},${lat},${lng})["amenity"="place_of_worship"];`,
    `nwr(around:${radius},${lat},${lng})["amenity"~"^(hospital|clinic|doctors|pharmacy)$"];`,
    `nwr(around:${radius},${lat},${lng})["amenity"~"^(school|college|university)$"];`,
    `nwr(around:${radius},${lat},${lng})["tourism"~"^(hotel|guest_house|motel)$"];`,
    `nwr(around:${radius},${lat},${lng})["amenity"="marketplace"];`,
    `nwr(around:${radius},${lat},${lng})["shop"~"^(supermarket|convenience|mall)$"];`,
    `nwr(around:${radius},${lat},${lng})["amenity"~"^(bank|atm)$"];`,
    `nwr(around:${radius},${lat},${lng})["amenity"="fuel"];`,
  ].join('\n  ')
  return `[out:json][timeout:25];\n(\n  ${q}\n);\nout center 300;`
}

/** Keeps named places with a position, and tags each with its category and colour. */
export function toPlaces(elements) {
  const out = []
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat
    const lng = e.lon ?? e.center?.lon
    const cat = categoryOf(e.tags)
    if (!e.tags?.name || !cat || typeof lat !== 'number' || typeof lng !== 'number') continue
    out.push({ id: `${e.type}-${e.id}`, name: e.tags.name, lat, lng, cat, color: COLOR[cat] })
  }
  return out
}
