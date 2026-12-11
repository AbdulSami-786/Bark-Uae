import { MapPin, Clock, Phone, MessageCircle, Store, ExternalLink } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'
import { telLink, waLink } from '../lib/format'

/** "Bring your phone to our shop" card – selling is done in person only. */
export default function ShopVisit({ className = '', note = true, title }) {
  const { settings } = useStore()
  const { t } = useT()
  const { S, txt } = useSite()
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S('address'))}`
  return (
    <div className={`rounded-2xl border border-bolt/50 bg-amber-50/60 p-5 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-900 text-bolt"><Store className="h-5 w-5" /></span>
        <h3 className="font-extrabold">{title || t('Complete your sale in our shop')}</h3>
      </div>
      {note && <p className="mt-3 text-sm leading-relaxed text-ink-700">{txt('sellVisitNote')}</p>}
      <ul className="mt-4 space-y-2.5 text-sm">
        <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{S('address')}</span></li>
        <li className="flex gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{S('hours')}</span></li>
        <li className="flex gap-2.5"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><a href={telLink(settings)} className="font-bold" dir="ltr">{settings.phone}</a></li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={maps} target="_blank" rel="noreferrer" className="btn-dark btn-sm"><ExternalLink className="h-3.5 w-3.5" /> {t('Open in Google Maps')}</a>
        <a href={waLink(settings, t('Hi BARQ, I want to visit your shop to sell my device.'))} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-3.5 w-3.5" /> {t('WhatsApp')}</a>
      </div>
    </div>
  )
}
