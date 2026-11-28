/**
 * The earlier prototype stored demo users (with plain-text passwords), the cart and
 * fallback data in localStorage under "sc_*" keys. Remove those leftovers on load.
 * Encrypted keys use the "sc_enc_" prefix and are kept.
 */
export function clearLegacyStorage() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('sc_') && !key.startsWith('sc_enc_'))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    /* storage unavailable */
  }
}
