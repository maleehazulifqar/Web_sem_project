import { CAKE_FLAVORS, CAKE_SIZES, CATEGORIES, MAX_FROSTING_LENGTH, PAYMENT_METHODS } from '../config/constants'
import { isClosedDate } from './shopHours'
import { todayISO } from './format'
import { SCREENSHOT_METHODS } from '../config/payment'

const PAYMENT_KEYS = PAYMENT_METHODS.map((m) => m.key)

export const isPhone = (value) => /^\d{11}$/.test(value)
export const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/* ---------- Email ---------- */
// Local part: letters, digits, . _ % + - (no leading or trailing dot). Domain: labels of letters and digits, TLD of 2 to 24 letters.
const EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i
const COMMON_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'live.com', 'ymail.com', 'protonmail.com']

function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]
}

/** "ali@gmial.com" -> "ali@gmail.com" when the domain is one or two letters away from a common one. */
export function emailSuggestion(value) {
  const s = value.trim().toLowerCase()
  const at = s.lastIndexOf('@')
  if (at < 1) return null
  const local = s.slice(0, at)
  const domain = s.slice(at + 1)
  if (!domain || COMMON_DOMAINS.includes(domain)) return null
  let best = null
  let bestDist = 3
  for (const d of COMMON_DOMAINS) {
    const dist = levenshtein(domain, d)
    if (dist < bestDist) {
      bestDist = dist
      best = d
    }
  }
  return best ? `${local}@${best}` : null
}

export const isEmail = (value) => {
  const s = value.trim().toLowerCase()
  return s.length <= 254 && !s.includes('..') && EMAIL_RE.test(s)
}

/** Empty string when the email is fine, otherwise a message the user can act on. */
export function emailError(value) {
  // A typo of a common provider (gmial.com) is blocked even though its format is valid.
  const suggestion = emailSuggestion(value)
  if (suggestion) return `Did you mean ${suggestion}?`
  if (isEmail(value)) return ''
  return 'Enter a valid email address, for example name@gmail.com.'
}

/* ---------- Password ---------- */
export const passwordHint = 'At least 8 characters, with a letter and a number. Example: Sugar2026'

/** The rules a password must meet. Returns the missing parts (empty array = strong enough). */
export function passwordProblems(p) {
  const issues = []
  if (p.length < 8) issues.push('at least 8 characters')
  if (!/[A-Za-z]/.test(p)) issues.push('a letter')
  if (!/\d/.test(p)) issues.push('a number')
  return issues
}

/* ---------- Forms ---------- */

/** Each validator returns { fieldName: message }. An empty object means valid. */
export function validatePastry(f) {
  const e = {}
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
  if (!CATEGORIES.includes(f.category)) e.category = 'Pick a category.'
  if (!(Number(f.price) > 0)) e.price = 'Price must be greater than 0.'
  if (f.stockQty === '' || !Number.isInteger(Number(f.stockQty)) || Number(f.stockQty) < 0) {
    e.stockQty = 'Stock must be a whole number, 0 or more.'
  }
  // Either a photo file or a https URL is required (an existing URL is kept when editing).
  if (!f.imageFile && !isHttpsUrl(f.image.trim())) e.image = 'Upload a photo or enter a valid https image URL.'
  return e
}

export function validateCheckoutStep(step, f, closedDays = []) {
  const e = {}
  if (step === 1) {
    if (f.name.trim().length < 3) e.name = 'Enter your name (min 3 characters).'
    if (!isPhone(f.phone)) e.phone = 'Phone must be exactly 11 digits.'
  }
  if (step === 2) {
    if (!f.date) e.date = f.fulfilment === 'delivery' ? 'Pick a delivery date.' : 'Pick a pickup date.'
    else if (f.date < todayISO()) e.date = 'Pickup date cannot be in the past.'
    else if (isClosedDate(f.date, closedDays)) e.date = 'We are closed on that day. Please choose another date.'
    if (!f.time) e.time = 'Choose a time slot.'
    if (f.fulfilment === 'delivery') {
      if (f.address.trim().length < 10) e.address = 'Enter the full address: house, street and a landmark (min 10 characters).'
      if (f.area.trim().length < 3) e.area = 'Enter your area or locality.'
      if (!f.location) e.location = 'Pin your delivery location on the map.'
    }
  }
  if (step === 3) {
    if (!PAYMENT_KEYS.includes(f.payment)) e.payment = 'Choose a payment method.'
    if (SCREENSHOT_METHODS.includes(f.payment) && !f.proof) e.proof = 'Upload your payment screenshot to continue.'
  }
  return e
}

export function validateCustomOrder(f, closedDays = []) {
  const e = {}
  if (f.customerName.trim().length < 3) e.customerName = 'Name must be at least 3 characters.'
  if (!isPhone(f.phone)) e.phone = 'Phone must be exactly 11 digits (e.g. 03001234567).'
  if (!CAKE_FLAVORS.includes(f.flavor)) e.flavor = 'Choose a cake flavor.'
  if (!CAKE_SIZES.includes(f.size)) e.size = 'Choose a cake size.'
  if (f.fulfilment === 'delivery') {
    if (f.address.trim().length < 10) e.address = 'Enter the full address: house, street and a landmark (min 10 characters).'
    if (f.area.trim().length < 3) e.area = 'Enter your area or locality.'
  }
  if (f.message.length > MAX_FROSTING_LENGTH) e.message = `Message can be at most ${MAX_FROSTING_LENGTH} characters.`
  if (!f.pickupDate) e.pickupDate = 'Pick a pickup date.'
  else if (f.pickupDate <= todayISO()) e.pickupDate = 'Pickup date must be in the future.'
  else if (isClosedDate(f.pickupDate, closedDays)) e.pickupDate = 'We are closed on that day. Please choose another date.'
  if (!PAYMENT_KEYS.includes(f.payment)) e.payment = 'Choose a payment method.'
  if (f.payment === 'easypaisa' && !f.proof) e.proof = 'Upload your payment screenshot to continue.'
  if ((f.references ?? []).length > 3) e.references = 'Upload at most 3 reference pictures.'
  return e
}

export function validateAuth(mode, f) {
  const e = {}
  if (mode === 'signup' && f.name.trim().length < 3) e.name = 'Name must be at least 3 characters.'
  const emailErr = emailError(f.email.trim())
  if (emailErr) e.email = emailErr
  if (mode === 'signup') {
    const problems = passwordProblems(f.password)
    if (problems.length) e.password = `Password needs ${problems.join(', ')}. ${passwordHint}`
  } else if (!f.password) {
    e.password = 'Enter your password.'
  }
  return e
}
