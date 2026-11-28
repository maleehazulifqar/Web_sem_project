import { CAKE_FLAVORS, CAKE_SIZES, CATEGORIES, MAX_FROSTING_LENGTH } from '../config/constants'
import { isClosedDate } from './shopHours'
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
    }
  }
  if (step === 3 && !['cod', 'easypaisa', 'jazzcash'].includes(f.payment)) e.payment = 'Choose a payment method.'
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
  return e
}

export function validateAuth(mode, f) {
  const e = {}
  if (mode === 'signup' && f.name.trim().length < 3) e.name = 'Name must be at least 3 characters.'
  if (!isEmail(f.email.trim())) e.email = 'Enter a valid email address.'
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  return e
}
