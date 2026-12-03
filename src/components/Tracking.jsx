import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check, Clock, Truck, PackageCheck, Store, XCircle, ChevronDown, MessageCircle, MapPin, BadgeDollarSign, ThumbsUp, ThumbsDown, Hourglass, FileText,
} from 'lucide-react'
import { ProductImage, Spinner } from './ui'
import { useStore } from '../context/StoreContext'
import { fmtDate, money, waLink } from '../lib/format'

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
      <ol className="relative grid grid-cols-4 gap-1" aria-label="Order progress">
        {steps.map(([s, label, Icon], i) => {
          const done = i <= reached && !cancelled
          const current = i === reached && !cancelled
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && <span className={`absolute right-1/2 top-5 -z-0 h-1 w-full -translate-y-1/2 rounded ${i <= reached && !cancelled ? 'bg-emerald-500' : 'bg-ink-200'}`} />}
              <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 transition ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-200 bg-white text-ink-400'} ${current ? 'ring-4 ring-emerald-500/20' : ''}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className={`mt-2 text-[11px] font-bold leading-tight sm:text-xs ${done ? 'text-ink-900' : 'text-ink-400'}`}>{label}</span>
              <span className="mt-0.5 min-h-[1.1rem] text-[10px] text-ink-400">{at(s) ? fmtDate(at(s)).replace(/, \d{4}/, '') : ''}</span>
            </li>
          )
        })}
      </ol>
      {cancelled && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700"><XCircle className="h-4 w-4 shrink-0" /> This order was cancelled{at('Cancelled') ? ` on ${fmtDate(at('Cancelled'))}` : ''}.</p>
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
export const Pill = ({ value }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${ORDER_TONE[value] || 'bg-ink-100 text-ink-600'}`}>{value === 'New' ? 'Received' : value}</span>

export function OrderCard({ order, defaultOpen = false }) {
  const { settings } = useStore()
  const [open, setOpen] = useState(defaultOpen)
  const n = order.items?.reduce((s, i) => s + i.qty, 0) || 0
  return (
    <article className="card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-ink-50 sm:p-5" aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-extrabold">{order.id} <Pill value={order.status} /></p>
          <p className="mt-0.5 truncate text-xs text-ink-500">{fmtDate(order.createdAt)} · {n} item{n === 1 ? '' : 's'} · {order.items?.[0]?.name}{order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}</p>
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
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{it.name}</p><p className="text-xs text-ink-500">{[it.storage, it.color].filter(Boolean).join(' · ')} · Qty {it.qty}</p></div>
                  <span className="font-bold">{money(it.price * it.qty)}</span>
                </li>
              ))}
              <li className="space-y-1 p-3 text-xs text-ink-500">
                <p className="flex justify-between"><span>Subtotal</span><span>{money(order.subtotal)}</span></p>
                <p className="flex justify-between"><span>Delivery</span><span>{Number(order.delivery) ? money(order.delivery) : 'Free'}</span></p>
                <p className="flex justify-between pt-1 text-sm font-extrabold text-ink-900"><span>Total · {order.payment}</span><span>{money(order.total)}</span></p>
              </li>
            </ul>
            <div className="space-y-3 text-sm">
              <p className="flex gap-2 text-ink-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{order.method === 'pickup' ? 'Pick up in store' : [order.emirate, order.address].filter(Boolean).join(' – ')}</span></p>
              <a href={waLink(settings, `Hi BARQ, I have a question about my order ${order.id}.`)} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-4 w-4" /> Ask about this order</a>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

/* ---------------- sell / trade-in quotes ---------------- */

export function RequestCard({ request: r, onRespond, defaultOpen = false }) {
  const { settings } = useStore()
  const [open, setOpen] = useState(defaultOpen || r.status === 'Quoted')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const expired = r.status === 'Quoted' && r.quoteExpires && new Date(r.quoteExpires) < new Date()
  const hasQuote = Number(r.quoteAmount) > 0
  const isEnquiry = r.type === 'Enquiry'

  const respond = async (resp) => {
    setBusy(resp)
    setErr('')
    try {
      await onRespond(r, resp)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <article className={`card overflow-hidden ${r.status === 'Quoted' && !expired ? 'border-bolt ring-2 ring-bolt/30' : ''}`}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-ink-50 sm:p-5" aria-expanded={open}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-900 text-brand-300">{isEnquiry ? <FileText className="h-5 w-5" /> : <BadgeDollarSign className="h-5 w-5" />}</span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-extrabold">{isEnquiry ? 'Enquiry' : r.device || r.type} <Pill value={expired ? 'Quote expired' : r.status} /></p>
          <p className="mt-0.5 truncate text-xs text-ink-500">{r.id} · {r.type} · {fmtDate(r.createdAt)}</p>
        </div>
        {hasQuote && !isEnquiry && <span className="shrink-0 text-right"><span className="block text-[10px] font-bold uppercase text-ink-400">Our offer</span><span className="text-base font-extrabold text-emerald-600">{money(r.quoteAmount)}</span></span>}
        <ChevronDown className={`h-5 w-5 shrink-0 text-ink-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="fade-up space-y-5 border-t border-ink-100 p-4 sm:p-5">
          {r.status === 'Quoted' && hasQuote && (
            <div className={`rounded-2xl p-5 ${expired ? 'bg-ink-100' : 'bg-gradient-to-br from-ink-900 to-ink-800 text-white'}`}>
              <p className={`text-xs font-extrabold uppercase tracking-widest ${expired ? 'text-ink-500' : 'text-brand-300'}`}>Your quotation</p>
              <p className="mt-1 text-4xl font-extrabold">{money(r.quoteAmount)}</p>
              {r.quoteNote && <p className={`mt-2 text-sm ${expired ? 'text-ink-600' : 'text-ink-300'}`}>{r.quoteNote}</p>}
              <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${expired ? 'text-red-600' : 'text-bolt'}`}><Hourglass className="h-3.5 w-3.5" /> {expired ? 'This quote has expired – contact us for a new one.' : `Valid until ${fmtDate(r.quoteExpires)}`}</p>
              {!expired && onRespond && (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button onClick={() => respond('Accepted')} disabled={!!busy} className="btn-bolt flex-1">{busy === 'Accepted' ? <Spinner /> : <ThumbsUp className="h-4 w-4" />} Accept offer</button>
                  <button onClick={() => respond('Declined')} disabled={!!busy} className="btn flex-1 bg-white/10 text-white hover:bg-white/20">{busy === 'Declined' ? <Spinner /> : <ThumbsDown className="h-4 w-4" />} Decline</button>
                </div>
              )}
              {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm font-semibold text-red-700">{err}</p>}
            </div>
          )}
          {r.status === 'Accepted' && (
            <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">You accepted our offer of {money(r.quoteAmount)}. Our team will contact you shortly to arrange inspection and payment.</p>
          )}
          {r.status === 'Declined' && <p className="rounded-xl bg-ink-100 p-4 text-sm font-semibold text-ink-700">You declined this offer. Contact us anytime if you change your mind.</p>}
          {r.status === 'Rejected' && <p className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">Sorry, we couldn’t make an offer for this device. Message us for details.</p>}
          {['New', 'Contacted'].includes(r.status) && (
            <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-700"><Clock className="mt-0.5 h-4 w-4 shrink-0" /> {r.status === 'New' ? 'We received your request and are preparing your quotation.' : 'Our team has contacted you – your quotation is on its way.'}</p>
          )}

          <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {[['Device', r.device && `${r.device} ${r.storage || ''}`], ['Condition', r.condition], ['Battery health', r.battery && `${r.battery}%`], ['Your expected price', r.expected && money(r.expected)], ['Notes', r.message]].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-ink-100 py-1.5"><dt className="text-ink-500">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3">
            <a href={waLink(settings, `Hi BARQ, about my ${r.type.toLowerCase()} request ${r.id}.`)} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-4 w-4" /> Message us</a>
            {r.status === 'Accepted' && <Link to="/contact" className="btn-outline btn-sm">Store location</Link>}
          </div>
        </div>
      )}
    </article>
  )
}
