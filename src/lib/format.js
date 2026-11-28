const EMOJI = { Cakes: '🍰', Cupcakes: '🧁', Cookies: '🍪', Donuts: '🍩', Brownies: '🍫', Pastries: '🥐' }

export const formatPrice = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`

/** Today's date in the user's local timezone as YYYY-MM-DD (toISOString alone would use UTC). */
export function todayISO() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

/** Placeholder image (an emoji on a pink tile) shown when a pastry photo fails to load. */
export const imageFallback = (category) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="100%" height="100%" fill="#FDA2AC"/><text x="50%" y="52%" font-size="200" text-anchor="middle" dominant-baseline="middle">${EMOJI[category] || '🧁'}</text></svg>`,
  )
