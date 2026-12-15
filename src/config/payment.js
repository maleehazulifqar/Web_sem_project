/* Manual payment accounts. Customers pay here, then upload the screenshot. The team verifies it. */
export const EASYPAISA = { name: 'Maleeha', number: '03405420043' }
// NayaPay (Fatima Qureshi). The option appears at checkout once the number is filled in.
export const NAYAPAY = { name: 'Fatima Qureshi', number: '' }

export const SCREENSHOT_METHODS = ['easypaisa', 'nayapay']
export const accountFor = (method) => (method === 'nayapay' ? NAYAPAY : EASYPAISA)
