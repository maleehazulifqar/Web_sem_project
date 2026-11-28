/* Shop hours are in Pakistan time, the same as the database check in place_order. */
const TZ = 'Asia/Karachi'
const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Current Pakistan time: { date: 'YYYY-MM-DD', day: 0-6, minutes: since midnight } */
export function karachiNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    day: DAY_INDEX[parts.weekday],
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/** Pakistan-time calendar date ('YYYY-MM-DD') of an ISO timestamp. */
export const karachiDateOf = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))

export const addDays = (dateStr, n) => {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const toMinutes = (t) => {
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

export const formatTime = (t) => {
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

/** Whether customers can order right now, and why not. */
export function shopStatus(settings, now = new Date()) {
  if (!settings.acceptingOrders) return { open: false, reason: 'We are not taking orders right now.' }
  const current = karachiNow(now)
  if (settings.closedDays.includes(current.day)) return { open: false, reason: 'We are closed today.' }
  if (current.minutes < toMinutes(settings.openTime) || current.minutes >= toMinutes(settings.closeTime)) {
    return {
      open: false,
      reason: `We take orders from ${formatTime(settings.openTime)} to ${formatTime(settings.closeTime)}.`,
    }
  }
  return { open: true, reason: '' }
}

/** True when a pickup date falls on a weekday the shop is closed. */
export const isClosedDate = (dateStr, closedDays) => closedDays.includes(new Date(`${dateStr}T00:00:00`).getDay())
