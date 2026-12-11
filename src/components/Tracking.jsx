import { useState } from 'react'
import {
  Check, Clock, Truck, PackageCheck, Store, XCircle, ChevronDown, MessageCircle, MapPin, Home, BadgeDollarSign, ThumbsUp, ThumbsDown, Hourglass, FileText,
} from 'lucide-react'
import { ProductImage, Spinner } from './ui'
import { useStore } from '../context/StoreContext'
import { fmtDate, money, waLink } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'
import ShopVisit from './ShopVisit'
import HandoverChoice, { fmtVisitDay } from './HomeVisitForm'

/* ---------------- order tracking ---------------- */

const STEPS = {
  delivery: [
    ['New', 'Order placed', Clock],
    ['Confirmed', 'Confirmed', Check],
    ['Out for delivery', 'Out for delivery', Truck],
    ['Delivered', 'Delivered', PackageCheck],
  ],
  pickup: [
    ['New', 'Order placed', Clock],
    ['Confirmed', 'Confirmed', Check],
    ['Ready for pickup', 'Ready for pickup', Store],
    ['Delivered', 'Collected', PackageCheck],
  ],
}

export function OrderTimeline({ order }) {
  const { t } = useT()
  const steps = STEPS[order.method === 'pickup' ? 'pickup' : 'delivery']
  const hist = order.history || []
  const at = (s) => hist.find((h) => h.status === s)?.at || (s === 'New' ? order.createdAt : '')
  const cancelled = order.status === 'Cancelled'
  // furthest step reached (by history, falling back to current status)
  let reached = steps.findIndex(([s]) => s === order.status)
  hist.forEach((h) => { reached = Math.max(reached, steps.findIndex(([s]) => s === h.status)) })
  if (cancelled) reached = Math.max(0, reached)

  return (
    <div>
      <ol className="relative grid grid-cols-4 gap-1" aria-label={t('Order progress')}>
        {steps.map(([s, label, Icon], i) => {
          const done = i <= reached && !cancelled
          const current = i === reached && !cancelled
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && <span className={`absolute end-1/2 top-5 -z-0 h-1 w-full -translate-y-1/2 rounded ${i <= reached && !cancelled ? 'bg-emerald-500' : 'bg-ink-200'}`} />}
              <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 transition ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-200 bg-white text-ink-400'} ${current ? 'ring-4 ring-emerald-500/20' : ''}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className={`mt-2 text-[11px] font-bold leading-tight sm:text-xs ${done ? 'text-ink-900' : 'text-ink-400'}`}>{t(label)}</span>
              <span className="mt-0.5 min-h-[1.1rem] text-[10px] text-ink-400">{at(s) ? fmtDate(at(s)).replace(/, \d{4}/, '') : ''}</span>
            </li>
          )
        })}
      </ol>
      {cancelled && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700"><XCircle className="h-4 w-4 shrink-0" /> {t('This order was cancelled')}{at('Cancelled') ? ` ${t('on')} ${fmtDate(at('Cancelled'))}` : ''}.</p>
      )}
      {order.trackingNote && !cancelled && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-700"><Truck className="mt-0.5 h-4 w-4 shrink-0" /> {order.trackingNote}</p>
      )}
    </div>
  )
}

const ORDER_TONE = {
  New: 'bg-bolt/25 text-amber-800', Confirmed: 'bg-sky-50 text-sky-700', 'Out for delivery': 'bg-violet-50 text-violet-700',
  'Ready for pickup': 'bg-violet-50 text-violet-700', Delivered: 'bg-emerald-50 text-emerald-700', Cancelled: 'bg-red-50 text-red-600',
  Contacted: 'bg-sky-50 text-sky-700', Quoted: 'bg-violet-50 text-violet-700', Accepted: 'bg-emerald-50 text-emerald-700',
  Declined: 'bg-ink-100 text-ink-600', Completed: 'bg-emerald-50 text-emerald-700', Rejected: 'bg-red-50 text-red-600',
}
const PILL_LABEL = { New: 'Received', Quoted: 'Estimate ready', Accepted: 'Visit planned', Completed: 'Completed' }
export function Pill({ value }) {
  const { t } = useT()
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${ORDER_TONE[value] || 'bg-ink-100 text-ink-600'}`}>{t(PILL_LABEL[value] || value)}</span>
}

export function OrderCard({ order, defaultOpen = false }) {
  const { settings } = useStore()
  const { t } = useT()
  const { P } = useSite()
  const [open, setOpen] = useState(defaultOpen)
  const n = order.items?.reduce((s, i) => s + i.qty, 0) || 0
  return (
    <article className="card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-start hover:bg-ink-50 sm:p-5" aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-extrabold">{order.id} <Pill value={order.status} /></p>
          <p className="mt-0.5 truncate text-xs text-ink-500">{fmtDate(order.createdAt)} · {n} {n === 1 ? t('item') : t('items')} · {order.items?.[0]?.name}{order.items?.length > 1 ? ` +${order.items.length - 1} ${t('more')}` : ''}</p>
        </div>
        <span className="shrink-0 text-base font-extrabold">{money(order.total)}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-ink-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="fade-up space-y-6 border-t border-ink-100 p-4 sm:p-5">
          <OrderTimeline order={order} />
          <div className="grid gap-5 md:grid-cols-2">
            <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100 text-sm">
              {(order.items || []).map((it, i) => (
                <li key={i} className="flex items-center gap-3 p-3">
                  <ProductImage product={{ category: 'iPhones', color: it.color }} className="h-12 w-12 shrink-0 rounded-lg border border-ink-100" />
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{it.name}</p><p className="text-xs text-ink-500">{[it.storage, it.color].filter(Boolean).join(' · ')} · {t('Qty')} {it.qty}</p></div>
                  <span className="font-bold">{money(it.price * it.qty)}</span>
                </li>
              ))}
              <li className="space-y-1 p-3 text-xs text-ink-500">
                <p className="flex justify-between"><span>{t('Subtotal')}</span><span>{money(order.subtotal)}</span></p>
                <p className="flex justify-between"><span>{t('Delivery')}</span><span>{Number(order.delivery) ? money(order.delivery) : t('Free')}</span></p>
                <p className="flex justify-between pt-1 text-sm font-extrabold text-ink-900"><span>{t('Total')} · {t(order.payment)}</span><span>{money(order.total)}</span></p>
              </li>
            </ul>
            <div className="space-y-3 text-sm">
              <p className="flex gap-2 text-ink-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{order.method === 'pickup' ? t('Pick up in store') : [order.emirate && t(order.emirate), order.address].filter(Boolean).join(' – ')}</span></p>
              <a href={waLink(settings, t('Hi BARQ, I have a question about my order {id}.', { id: order.id }))} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-4 w-4" /> {t('Ask about this order')}</a>
              {(order.extra || []).length > 0 && (
                <dl className="space-y-1 border-t border-ink-100 pt-3 text-xs">{order.extra.map((x, i) => <div key={i} className="flex justify-between gap-3"><dt className="text-ink-500">{x.k}</dt><dd className="font-bold">{x.v}</dd></div>)}</dl>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

/* ---------------- sell / trade-in quotes ---------------- */

/** One-line address from the saved home-visit location. */
export function LocationText({ loc }) {
  const { t } = useT()
  const { config, L, lang } = useSite()
  const city = config.cities.find((c) => c.en === loc.city || c.ar === loc.city)
  const parts = [
    loc.plot && `${t('Plot / building no.')} ${loc.plot}`, loc.floor && `${t('Floor')} ${loc.floor}`, loc.street, loc.address, city ? L(city) : loc.city,
  ].filter(Boolean)
  return parts.join(', ')
}

/** "Tuesday 9 Dec · 2:00 PM – 4:00 PM" for the booked home visit. */
export function VisitWhen({ loc }) {
  const { config, L, lang } = useSite()
  const slot = config.slots.find((x) => x.en === loc.slot || x.ar === loc.slot)
  return [fmtVisitDay(loc.date, lang), slot ? L(slot) : loc.slot].filter(Boolean).join(' · ')
}


export function RequestCard({ request: r, onRespond, defaultOpen = false }) {
  const { settings } = useStore()
  const { t } = useT()
  const [open, setOpen] = useState(defaultOpen || r.status === 'Quoted')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const expired = r.status === 'Quoted' && r.quoteExpires && new Date(r.quoteExpires) < new Date()
  const hasQuote = Number(r.quoteAmount) > 0
  const isEnquiry = r.type === 'Enquiry'

  const respond = async (resp, extra) => {
    setBusy(resp)
    setErr('')
    try {
      await onRespond(r, resp, extra)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <article className={`card overflow-hidden ${r.status === 'Quoted' && !expired ? 'border-bolt ring-2 ring-bolt/30' : ''}`}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-start hover:bg-ink-50 sm:p-5" aria-expanded={open}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-900 text-brand-300">{isEnquiry ? <FileText className="h-5 w-5" /> : <BadgeDollarSign className="h-5 w-5" />}</span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-extrabold">{isEnquiry ? t('Enquiry') : r.device || t(r.type)} <Pill value={expired ? 'Estimate expired' : r.status} /></p>
          <p className="mt-0.5 truncate text-xs text-ink-500">{r.id} · {t(r.type)} · {fmtDate(r.createdAt)}</p>
        </div>
        {hasQuote && !isEnquiry && <span className="shrink-0 text-end"><span className="block text-[10px] font-bold uppercase text-ink-400">{t('Our estimate')}</span><span className="text-base font-extrabold text-emerald-600">{money(r.quoteAmount)}</span></span>}
        <ChevronDown className={`h-5 w-5 shrink-0 text-ink-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="fade-up space-y-5 border-t border-ink-100 p-4 sm:p-5">
          {r.status === 'Quoted' && hasQuote && (
            <div className={`rounded-2xl p-5 ${expired ? 'bg-ink-100' : 'bg-gradient-to-br from-ink-900 to-ink-800 text-white'}`}>
              <p className={`text-xs font-extrabold uppercase tracking-widest ${expired ? 'text-ink-500' : 'text-brand-300'}`}>{t('Your estimated price')}</p>
              <p className="mt-1 text-4xl font-extrabold">{money(r.quoteAmount)}</p>
              {r.quoteNote && <p className={`mt-2 text-sm ${expired ? 'text-ink-600' : 'text-ink-300'}`}>{r.quoteNote}</p>}
              <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${expired ? 'text-red-600' : 'text-bolt'}`}><Hourglass className="h-3.5 w-3.5" /> {expired ? t('This estimate has expired – contact us for a new one.') : `${t('Valid until')} ${fmtDate(r.quoteExpires)}`}</p>
              {!expired && onRespond && (
                <HandoverChoice onChoose={respond} busy={busy} />
              )}
              {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm font-semibold text-red-700">{err}</p>}
            </div>
          )}
          {r.status === 'Quoted' && hasQuote && !expired && <ShopVisit />}
          {r.status === 'Accepted' && r.handover === 'home' && r.location && (
            <>
              <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{t('Great! Our estimate was {amount}. Our team will visit you at home, inspect the device and pay you the final price according to its physical condition. We will call you to arrange the time.', { amount: money(r.quoteAmount) })}</p>
              <div className="rounded-2xl border border-bolt/50 bg-amber-50/60 p-5">
                <h3 className="flex items-center gap-2 font-extrabold"><Home className="h-4 w-4 text-brand-600" /> {t('Your visit address')}</h3>
                {r.location.date && <p className="mt-2 flex items-center gap-2 text-sm font-extrabold text-ink-900"><Clock className="h-4 w-4 text-brand-600" /> <VisitWhen loc={r.location} /></p>}
                <p className="mt-2 text-sm leading-relaxed text-ink-700"><LocationText loc={r.location} /></p>
              </div>
            </>
          )}
          {r.status === 'Accepted' && !(r.handover === 'home' && r.location) && (
            <>
              <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{t('Great! Our estimate was {amount}. Bring your device to our shop – we inspect it and confirm the final price on the spot.', { amount: money(r.quoteAmount) })}</p>
              <ShopVisit note={false} />
            </>
          )}
          {r.status === 'Declined' && <p className="rounded-xl bg-ink-100 p-4 text-sm font-semibold text-ink-700">{t('You are not interested in this estimate. Contact us anytime if you change your mind.')}</p>}
          {r.status === 'Rejected' && <p className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{t('Sorry, we couldn’t make an estimate for this device. Message us for details.')}</p>}
          {['New', 'Contacted'].includes(r.status) && (
            <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-700"><Clock className="mt-0.5 h-4 w-4 shrink-0" /> {r.status === 'New' ? t('We received your request and are preparing your estimate.') : t('Our team has contacted you – your estimate is on its way.')}</p>
          )}

          <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {[[t('Item type'), r.category && t(r.category)], [t('Device'), r.device && `${r.device} ${r.storage || ''}`], [t('Condition'), r.condition && t(r.condition)], [t('Battery health'), r.battery && `${r.battery}%`], [t('Your expected price'), r.expected && money(r.expected)], [t('Notes'), r.message], ...(r.extra || []).map((x) => [x.k, x.v])].filter(([, v]) => v).map(([k, v], i) => (
              <div key={k + i} className="flex justify-between gap-3 border-b border-ink-100 py-1.5"><dt className="text-ink-500">{k}</dt><dd className="text-end font-bold">{v}</dd></div>
            ))}
          </dl>
          {(r.images || []).length > 0 && (
            <div className="flex flex-wrap gap-2">{r.images.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" className="h-20 w-20 rounded-xl border border-ink-200 object-cover" /></a>)}</div>
          )}

          <div className="flex flex-wrap gap-3">
            <a href={waLink(settings, t('Hi BARQ, about my request {id}.', { id: r.id }))} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-4 w-4" /> {t('Message us')}</a>
          </div>
        </div>
      )}
    </article>
  )
}
