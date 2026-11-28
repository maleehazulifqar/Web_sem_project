/* Sound and browser notifications for new orders. Browsers block sound until the user clicks once. */
let audio = null

export const isSoundOn = () => audio !== null && audio.state === 'running'

/** Call from a click handler. Unlocks audio for the rest of the session. */
export function enableSound() {
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return false
  audio = audio ?? new Ctor()
  if (audio.state === 'suspended') audio.resume()
  return true
}

/** Three rising tones. Returns false when sound is not unlocked yet. */
export function playNewOrderChime() {
  if (!isSoundOn()) return false
  const t = audio.currentTime
  ;[880, 1174, 1568].forEach((freq, i) => {
    const start = t + i * 0.18
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 0.18)
  })
  return true
}

export async function requestNotifications() {
  if (!('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'default') return Notification.requestPermission()
  return Notification.permission
}

export function showOrderNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, tag: 'sugar-cloud-order', icon: '/icons/icon-192.png' })
  } catch {
    /* some browsers only allow notifications through a service worker: ignore */
  }
}
