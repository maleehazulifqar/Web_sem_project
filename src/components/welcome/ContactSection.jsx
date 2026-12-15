import { MapPin, Mail } from 'lucide-react'
import { CONTACT, waLink } from '../../config/contact'
import WhatsAppIcon from '../common/WhatsAppIcon'
import CityMap from './CityMap'

/** Address, email and WhatsApp on the front page, with the map beside them. */
export default function ContactSection() {
  return (
    <section className="mt-16 grid gap-8 md:grid-cols-2">
      <div className="rounded-[2rem] bg-white p-8 shadow-soft">
        <p className="text-xs font-extrabold tracking-[0.3em] text-crimson">CONTACT</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold">Get in touch</h2>

        <p className="mt-4 flex gap-2 text-espresso/80"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-crimson" /> {CONTACT.address}</p>

        <a
          href={waLink('Assalam o alaikum, I want to ask about Sugar Cloud.')}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with ${CONTACT.whatsapp.name} on WhatsApp`}
          title="Chat on WhatsApp"
          className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-soft transition hover:scale-110"
        >
          <WhatsAppIcon className="h-8 w-8" />
        </a>
        <p className="mt-2 text-sm text-espresso/70">Message us on WhatsApp for orders and questions.</p>

        {CONTACT.emails.filter((e) => e.email).length > 0 && (
          <div className="mt-6 space-y-2">
            {CONTACT.emails.filter((e) => e.email).map((e) => (
              <a key={e.email} href={`mailto:${e.email}`} className="flex items-center gap-2 text-espresso/80 hover:text-crimson">
                <Mail className="h-4 w-4 text-crimson" /> {e.email} <span className="text-xs text-espresso/50">({e.name})</span>
              </a>
            ))}
          </div>
        )}
      </div>
      <CityMap />
    </section>
  )
}
