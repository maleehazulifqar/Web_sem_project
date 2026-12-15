/* Contact details shown on the front page and on the map. Edit here, nowhere else. */
export const CONTACT = {
  businessName: 'Sugar Cloud Bakery',
  address: 'Kamra, Qutba Mor, Street 1A, Qureshi House',
  whatsapp: { name: 'Fatima Qureshi', number: '03258866602', intl: '923258866602' },
  // Empty email entries are hidden automatically.
  emails: [
    { name: 'Fatima Qureshi', email: 'fema.qureshi@gmail.com' },
    { name: 'Maleeha', email: 'maleehazulifqar777786@gmail.com' },
  ],
  // Map centre is Kamra. The pin marks Qureshi House. Confirm the exact point and update these two numbers.
  location: { lat: 33.855, lng: 72.3942 },
}

/** WhatsApp link with a pre-filled message. Opens a chat with the number above. */
export const waLink = (text) => `https://wa.me/${CONTACT.whatsapp.intl}?text=${encodeURIComponent(text)}`
