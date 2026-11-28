import { CAKE_FLAVORS, CAKE_SIZES, CATEGORIES, MAX_FROSTING_LENGTH } from '../config/constants'
import { todayISO } from './format'

export const isPhone = (value) => /^\d{11}$/.test(value)
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
export const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/** Each validator returns an object of { fieldName: message }. Empty object means valid. */
export function validatePastry(f) {
  const e = {}
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
  if (!CATEGORIES.includes(f.category)) e.category = 'Pick a category.'
  if (!(Number(f.price) > 0)) e.price = 'Price must be greater than 0.'
  if (!isHttpsUrl(f.image.trim())) e.image = 'Enter a valid https image URL.'
  return e
}

export function validateCheckoutStep(step, f) {
  const e = {}
  if (step === 1) {
    if (f.name.trim().length < 3) e.name = 'Enter your name (min 3 characters).'
    if (!isPhone(f.phone)) e.phone = 'Phone must be exactly 11 digits.'
  }
  if (step === 2) {
    if (!f.date) e.date = 'Pick a pickup date.'
    else if (f.date < todayISO()) e.date = 'Pickup date cannot be in the past.'
    if (!f.time) e.time = 'Choose a time slot.'
  }
  return e
}

export function validateCustomOrder(f) {
  const e = {}
  if (f.customerName.trim().length < 3) e.customerName = 'Name must be at least 3 characters.'
  if (!isPhone(f.phone)) e.phone = 'Phone must be exactly 11 digits (e.g. 03001234567).'
  if (!CAKE_FLAVORS.includes(f.flavor)) e.flavor = 'Choose a cake flavor.'
  if (!CAKE_SIZES.includes(f.size)) e.size = 'Choose a cake size.'
  if (f.message.length > MAX_FROSTING_LENGTH) e.message = `Message can be at most ${MAX_FROSTING_LENGTH} characters.`
  if (!f.pickupDate) e.pickupDate = 'Pick a pickup date.'
  else if (f.pickupDate <= todayISO()) e.pickupDate = 'Pickup date must be in the future.'
  return e
}

export function validateAuth(mode, f) {
  const e = {}
  if (mode === 'signup' && f.name.trim().length < 3) e.name = 'Name must be at least 3 characters.'
  if (!isEmail(f.email.trim())) e.email = 'Enter a valid email address.'
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  return e
}
