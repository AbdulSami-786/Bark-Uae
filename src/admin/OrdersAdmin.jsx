import { useMemo, useState } from 'react'
import { Phone, MessageCircle, Trash2, MapPin, ClipboardList, Repeat, ChevronDown, BadgeDollarSign, UserRound, Check, Home, Store, ExternalLink } from 'lucide-react'
import { useAdmin } from './adminContext'
import { Confirm, Modal } from './Modal'
import { Empty, Field, Spinner } from '../components/ui'
import { ORDER_STATUSES, REQUEST_STATUSES } from '../lib/config'
import { digits, fmtDate, money } from '../lib/format'
import { useEffect } from 'react'

const TONE = {
  New: 'bg-bolt/25 text-amber-800',
  Confirmed: 'bg-sky-50 text-sky-700',
  Contacted: 'bg-sky-50 text-sky-700',
  Quoted: 'bg-violet-50 text-violet-700',
  'Out for delivery': 'bg-violet-50 text-violet-700',
  'Ready for pickup': 'bg-violet-50 text-violet-700',
  Accepted: 'bg-emerald-50 text-emerald-700',
  Declined: 'bg-ink-100 text-ink-600',
  Delivered: 'bg-emerald-50 text-emerald-700',
  Completed: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-red-50 text-red-600',
  Rejected: 'bg-red-50 text-red-600',
}

export const StatusPill = ({ value }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${TONE[value] || 'bg-ink-100 text-ink-600'}`}>{value}</span>

function Contact({ phone, text }) {
  const n = digits(phone)
  return (
    <div className="flex gap-2">
      <a href={`tel:+${n}`} className="btn-outline btn-sm"><Phone className="h-3.5 w-3.5" /> Call</a>
      <a href={`https://wa.me/${n}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="btn-wa btn-sm"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
    </div>
  )
}

function useList(kind) {
  const { data, setData, api } = useAdmin()
  const key = kind === 'order' ? 'orders' : 'requests'
  const [filter, setFilter] = useState('')
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const list = useMemo(() => data[key].filter((x) => !filter || x.status === filter), [data, key, filter])

  const setStatus = async (item, status) => {
    const prev = item.status
    setData((d) => ({ ...d, [key]: d[key].map((x) => (x.id === item.id ? { ...x, status } : x)) }))
    try {
      await api(kind === 'order' ? 'setOrderStatus' : 'setRequestStatus', { id: item.id, status })
      // cancelling an order puts the stock back, so refresh product numbers
      if (kind === 'order' && (status === 'Cancelled' || prev === 'Cancelled')) setData(await api('adminData'))
    } catch (e) {
      setErr(e.message)
      setData((d) => ({ ...d, [key]: d[key].map((x) => (x.id === item.id ? { ...x, status: prev } : x)) }))
    }
  }
  const saveNote = async (item, note) => {
    await api('setOrderNote', { id: item.id, note })
    setData((d) => ({ ...d, orders: d.orders.map((x) => (x.id === item.id ? { ...x, trackingNote: note } : x)) }))
  }
  const remove = async () => {
    setBusy(true)
    try {
      await api(kind === 'order' ? 'deleteOrder' : 'deleteRequest', { id: del.id })
      setData((d) => ({ ...d, [key]: d[key].filter((x) => x.id !== del.id) }))
      setDel(null)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return { list, all: data[key], filter, setFilter, del, setDel, busy, remove, setStatus, saveNote, err }
}

function Filters({ statuses, filter, setFilter, all }) {
  return (
    <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
      {['', ...statuses].map((s) => {
        const n = s ? all.filter((x) => x.status === s).length : all.length
        return (
          <button key={s || 'all'} onClick={() => setFilter(s)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${filter === s ? 'bg-ink-900 text-white' : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:ring-ink-400'}`}>
            {s || 'All'} <span className="opacity-60">{n}</span>
          </button>
        )
      })}
    </div>
  )
}

function StatusSelect({ value, options, onChange }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input !w-auto appearance-none !py-2 !pr-9 text-xs font-bold" aria-label="Change status">
        {options.map((s) => <option key={s}>{s}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    </div>
  )
}

export function OrdersAdmin() {
  const L = useList('order')
  return (
    <div>
      <Filters statuses={ORDER_STATUSES} filter={L.filter} setFilter={L.setFilter} all={L.all} />
      {L.err && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{L.err}</p>}
      {L.list.length === 0 ? <Empty icon={ClipboardList} title="No orders here">New orders from the website will appear here and in your Google Sheet.</Empty> : (
        <ul className="space-y-4">
          {L.list.map((o) => (
            <li key={o.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 bg-ink-50 px-4 py-3">
                <div><p className="font-extrabold">{o.id} <StatusPill value={o.status} /></p><p className="text-xs text-ink-500">{fmtDate(o.createdAt)}</p></div>
                <StatusSelect value={o.status} options={ORDER_STATUSES.filter((s) => (o.method === 'pickup' ? s !== 'Out for delivery' : s !== 'Ready for pickup'))} onChange={(s) => L.setStatus(o, s)} />
              </div>
              <div className="grid gap-5 p-4 md:grid-cols-[1fr_1fr]">
                <div className="space-y-2 text-sm">
                  <p className="flex flex-wrap items-center gap-2 text-base font-extrabold">{o.name}{o.userId && <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700"><UserRound className="h-3 w-3" /> Account</span>}{o.method === 'pickup' && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">Store pickup</span>}</p>
                  <p className="text-ink-600">{o.phone}{o.email ? ` · ${o.email}` : ''}</p>
                  <p className="flex gap-2 text-ink-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />{[o.emirate, o.address].filter(Boolean).join(' – ')}</p>
                  {o.notes && <p className="rounded-lg bg-bolt/15 p-2.5 text-xs font-semibold">Note: {o.notes}</p>}
                  {(o.extra || []).map((x, i) => <Line key={i} k={x.k} v={x.v} />)}
                  <Contact phone={o.phone} text={`Hello ${o.name}, this is BARQ regarding your order ${o.id}.`} />
                  <NoteEditor key={o.id + o.trackingNote} value={o.trackingNote || ''} onSave={(n) => L.saveNote(o, n)} />
                </div>
                <div className="text-sm">
                  <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100">
                    {(o.items || []).map((it, i) => (
                      <li key={i} className="flex justify-between gap-3 px-3 py-2"><span className="min-w-0">{it.qty} × <b>{it.name}</b> <span className="text-ink-500">{[it.storage, it.color].filter(Boolean).join(' · ')}</span></span><span className="shrink-0 font-bold">{money(it.price * it.qty)}</span></li>
                    ))}
                  </ul>
                  <div className="mt-2 space-y-0.5 px-1 text-xs text-ink-500">
                    <p className="flex justify-between"><span>Subtotal</span><span>{money(o.subtotal)}</span></p>
                    <p className="flex justify-between"><span>Delivery</span><span>{Number(o.delivery) ? money(o.delivery) : 'Free'}</span></p>
                    <p className="flex justify-between border-t border-ink-100 pt-1.5 text-sm font-extrabold text-ink-900"><span>Total · {o.payment}</span><span>{money(o.total)}</span></p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end border-t border-ink-100 px-4 py-2">
                <button onClick={() => L.setDel(o)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-ink-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {L.del && <Confirm title="Delete order?" busy={L.busy} onClose={() => L.setDel(null)} onConfirm={L.remove}>Order {L.del.id} from {L.del.name} will be permanently deleted from your sheet.</Confirm>}
    </div>
  )
}

export function RequestsAdmin() {
  const L = useList('request')
  const { reload } = useAdmin()
  const [quoting, setQuoting] = useState(null)
  return (
    <div>
      <Filters statuses={REQUEST_STATUSES} filter={L.filter} setFilter={L.setFilter} all={L.all} />
      {L.err && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{L.err}</p>}
      {L.list.length === 0 ? <Empty icon={Repeat} title="Nothing here yet">Sell, trade-in requests and contact-form enquiries will appear here.</Empty> : (
        <ul className="space-y-4">
          {L.list.map((r) => (
            <li key={r.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 bg-ink-50 px-4 py-3">
                <div><p className="font-extrabold"><span className="mr-2 rounded-md bg-ink-900 px-2 py-0.5 text-[11px] text-bolt">{r.type}</span>{r.id} <StatusPill value={r.status} /></p><p className="text-xs text-ink-500">{fmtDate(r.createdAt)}</p></div>
                <StatusSelect value={r.status} options={REQUEST_STATUSES} onChange={(s) => L.setStatus(r, s)} />
              </div>
              <div className="grid gap-4 p-4 text-sm md:grid-cols-2">
                <div className="space-y-2"><p className="text-base font-extrabold">{r.name}</p><p className="text-ink-600">{r.phone}</p><Contact phone={r.phone} text={`Hello ${r.name}, this is BARQ regarding your ${String(r.type).toLowerCase()} request ${r.id}.`} /></div>
                <div className="space-y-1.5">
                  {r.category && <Line k="Item type" v={r.category} />}
                  {r.device && <Line k="Device" v={`${r.device} ${r.storage || ''}`} />}
                  {r.condition && <Line k="Condition" v={r.condition} />}
                  {r.battery && <Line k="Battery" v={`${r.battery}%`} />}
                  {r.expected && <Line k="Expected price" v={money(r.expected)} />}
                  {r.message && <p className="rounded-lg bg-ink-50 p-2.5 text-xs text-ink-700">{r.message}</p>}
                  {(r.extra || []).map((x, i) => <Line key={i} k={x.k} v={x.v} />)}
                  {(r.images || []).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">{r.images.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer" title="Open photo"><img src={u} alt="Device photo" className="h-16 w-16 rounded-lg border border-ink-200 object-cover" /></a>)}</div>
                  )}
                  {r.quoteAmount > 0 && (
                    <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs">
                      <p className="flex justify-between text-sm font-extrabold text-violet-800"><span>Estimate sent</span><span>{money(r.quoteAmount)}</span></p>
                      <p className="mt-1 text-violet-700">Valid until {fmtDate(r.quoteExpires)}{r.response ? ` · Customer ${r.response.toLowerCase()}` : ' · awaiting reply'}</p>
                      {r.quoteNote && <p className="mt-1 text-violet-700">“{r.quoteNote}”</p>}
                    </div>
                  )}
                  {r.status === 'Accepted' || r.handover ? <Handover r={r} /> : null}
                  {r.type !== 'Enquiry' && !['Completed', 'Rejected'].includes(r.status) && (
                    <button onClick={() => setQuoting(r)} className="btn-dark btn-sm mt-1"><BadgeDollarSign className="h-4 w-4" /> {r.quoteAmount > 0 ? 'Send new quote' : 'Send quote'}</button>
                  )}
                  {r.userId && <p className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700"><UserRound className="h-3 w-3" /> Customer has an account – the estimate appears in their profile</p>}
                </div>
              </div>
              <div className="flex justify-end border-t border-ink-100 px-4 py-2">
                <button onClick={() => L.setDel(r)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-ink-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {quoting && <QuoteModal request={quoting} onClose={() => setQuoting(null)} onSent={() => { setQuoting(null); reload() }} />}
      {L.del && <Confirm title="Delete request?" busy={L.busy} onClose={() => L.setDel(null)} onConfirm={L.remove}>Request {L.del.id} from {L.del.name} will be permanently deleted.</Confirm>}
    </div>
  )
}

const fmtDay = (v) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${v}T12:00:00+04:00`))

function Handover({ r }) {
  if (r.handover === 'home' && r.location) {
    const l = r.location
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-800"><Home className="h-4 w-4" /> Home visit – inspect and pay at the customer's door</p>
        <dl className="mt-2 space-y-0.5 text-emerald-900">
          {l.date ? <Line k="Visit day" v={fmtDay(l.date)} /> : null}{l.slot ? <Line k="Time slot" v={l.slot} /> : null}
          <Line k="City" v={l.city} /><Line k="Street" v={l.street} /><Line k="Address" v={l.address} /><Line k="Plot / building no." v={l.plot} />{l.floor ? <Line k="Floor" v={l.floor} /> : null}
        </dl>
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.street, l.address, l.city, 'UAE'].filter(Boolean).join(', '))}`} target="_blank" rel="noreferrer" className="btn-dark btn-sm mt-2"><ExternalLink className="h-3.5 w-3.5" /> Open in Google Maps</a>
      </div>
    )
  }
  if (r.status === 'Accepted') {
    return <p className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-extrabold text-emerald-800"><Store className="h-4 w-4" /> Customer will visit the shop</p>
  }
  return null
}

const Line = ({ k, v }) => <p className="flex justify-between gap-3"><span className="text-ink-500">{k}</span><span className="text-right font-bold">{v}</span></p>

function NoteEditor({ value, onSave }) {
  const [v, setV] = useState(value)
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      await onSave(v.trim())
      setOk(true)
      setTimeout(() => setOk(false), 1800)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="pt-1">
      <label className="label !mb-1 !text-[10px]">Tracking note (customer sees this)</label>
      <div className="flex gap-2">
        <input className="input !py-2 text-xs" value={v} onChange={(e) => setV(e.target.value)} maxLength={300} placeholder="e.g. Courier Ali – arriving between 4–6 PM" />
        <button onClick={save} disabled={busy || v.trim() === value} className="btn-outline btn-sm shrink-0">{busy ? <Spinner className="h-3.5 w-3.5" /> : ok ? <Check className="h-4 w-4 text-emerald-600" /> : 'Save'}</button>
      </div>
    </div>
  )
}

function QuoteModal({ request: r, onClose, onSent }) {
  const { api } = useAdmin()
  const [amount, setAmount] = useState(r.quoteAmount || r.expected || '')
  const [days, setDays] = useState('3')
  const [note, setNote] = useState(r.quoteNote || 'Final price subject to device inspection.')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => setErr(''), [amount])

  const send = async () => {
    if (!(Number(amount) > 0)) return setErr('Enter a quote amount above 0.')
    setBusy(true)
    try {
      await api('sendQuote', { id: r.id, amount: Number(amount), validDays: Number(days), note })
      onSent()
    } catch (e) {
      setErr(e.message)
      setBusy(false)
    }
  }
  return (
    <Modal
      title="Send quotation"
      onClose={onClose}
      footer={<><button onClick={onClose} className="btn-outline">Cancel</button><button onClick={send} disabled={busy} className="btn-bolt">{busy ? <><Spinner /> Sending…</> : 'Send quote'}</button></>}
    >
      <div className="mb-4 rounded-xl bg-ink-50 p-3 text-sm"><p className="font-bold">{r.name} · {r.device} {r.storage}</p><p className="text-xs text-ink-500">{r.condition}{r.battery ? ` · battery ${r.battery}%` : ''}{r.expected ? ` · expects ${money(r.expected)}` : ''}</p></div>
      <div className="space-y-4">
        <Field label="Offer amount (AED) *"><input className="input" type="number" min="0" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
        <Field label="Quote valid for"><select className="input" value={days} onChange={(e) => setDays(e.target.value)}>{[['1', '1 day'], ['3', '3 days'], ['7', '7 days'], ['14', '14 days']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Message to customer" hint="Shown with the quote in their account / tracking page"><textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} /></Field>
      </div>
      {err && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
    </Modal>
  )
}
