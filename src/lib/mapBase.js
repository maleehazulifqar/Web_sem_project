import L from 'leaflet'

/*
 * Base map for every Leaflet map on the site: the standard OpenStreetMap tiles,
 * the same map you see on openstreetmap.org. Free, no key.
 */
export function addEnglishBaseMap(map) {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map)
}
