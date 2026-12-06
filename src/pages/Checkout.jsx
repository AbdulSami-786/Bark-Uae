import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, MessageCircle, ShoppingBag, Truck, Store, Lock } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'
import { Empty, Field, ProductImage, Spinner } from '../components/ui'
import LoginRequired from '../components/LoginRequired'
import { call } from '../lib/api'
import { deliveryFor, money, waLink } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'
import DynamicForm, { collect, initialValues, validate } from '../components/DynamicForm'

const CORE = ['name', 'phone', 'email', 'emirate', 'address', 'notes']

export default function Checkout() {
  const { items, subtotal, clear } = useCart()
  const { settings, refresh } = useStore()
  const { user, token, ready } = useAuth()
  const { t } = useT()
  const { config, lang, P } = useSite()
  const fields = config.forms.order
  const [f, setF] = useState(() => ({ ...initialValues(config.forms.order), emirate: 'Dubai', method: 'delivery', website: '' }))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState(null)

  // Fill in saved details for logged-in customers (only into empty fields).
  useEffect(() => {
    if (!user) return
    setF((s) => ({ ...s, name: s.name || user.name, phone: s.phone || user.phone, email: s.email || user.email, emirate: user.emirate || s.emirate, address: s.address || user.address || '' }))
  }, [user])

  const pickup = f.method === 'pickup'
  const delivery = pickup ? 0 : deliveryFor(settings, subtotal)
  const total = subtotal + delivery
  const up = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const change = (id, v) => {
    setF((s) => ({ ...s, [id]: v }))
    setErrors((er) => (er[id] ? { ...er, [id]: undefined } : er))
  }

  const message = (id, list, tot, cust) =>
    `${t('Hello BARQ! I just placed order {id}.', { id })}\n\n${list.map((l) => `• ${l.qty} × ${l.name}${l.storage ? ` ${l.storage}` : ''}${l.color ? ` (${l.color})` : ''} – ${money(l.price * l.qty)}`).join('\n')}\n\n${t('Total')}: ${money(tot)} (${cust.method === 'pickup' ? t('Store pickup') : `${t('Delivery to')} ${cust.emirate}`})\n${t('Name')}: ${cust.name}\n${t('Phone')}: ${cust.phone}`

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return // honeypot
    const er = validate(fields, f, t, { pickup })
    setErrors(er)
    if (Object.keys(er).length) return
    const { core, extra } = collect(fields, f, CORE, { pickup })

    const lines = items.map(({ product: p, qty }) => ({ id: p.id, name: p.name, storage: p.storage, color: p.color, price: p.price, qty }))
    const order = {
      customer: { name: core.name || '', phone: core.phone || '', email: core.email || '' },
      method: f.method,
      emirate: pickup ? '' : core.emirate || '',
      address: pickup ? 'Store pickup' : core.address || '',
      notes: core.notes || '',
      extra,
      items: lines,
      subtotal,
      delivery,
      total,
      payment: pickup ? 'Pay in store' : 'Cash on delivery',
    }
    setBusy(true)
    setFail('')
    try {
      const { id } = await call('createOrder', { order: flatten(order), userToken: token })
      setDone({ id, lines, total, cust: { name: f.name, phone: f.phone, method: f.method, emirate: f.emirate } })
      clear()
      refresh()
    } catch (err) {
      setFail(err.message || t('Something went wrong. Please try again or order on WhatsApp.'))
    } finally {
      setBusy(false)
    }
  }

  if (!ready) return <div className="grid min-h-[40vh] place-items-center"><Spinner className="h-8 w-8" /></div>
  if (!user) return <LoginRequired title={t('Please log in to place your order')} text={t('You need an account to order. It takes a minute, and you can track your order in your account.')} next="/checkout" />

  if (done) {
    return (
      <div className="container-x py-12 sm:py-20">
        <div className="card fade-up mx-auto max-w-xl p-8 text-center sm:p-12">
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{t('Thank you, order received!')}</h1>
          <p className="mt-2 text-ink-500">{t('Your order number is')}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-wider text-brand-600">{done.id}</p>
          <p className="mt-4 text-sm text-ink-600">{t('Our team will contact you shortly to confirm your order. For the fastest confirmation, send your order details on WhatsApp.')}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a href={waLink(settings, message(done.id, done.lines, done.total, done.cust))} target="_blank" rel="noreferrer" className="btn-wa"><MessageCircle className="h-4 w-4" /> {t('Confirm on WhatsApp')}</a>
            <Link to="/account" className="btn-outline">{t('Track my order')}</Link>
          </div>
          <Link to="/shop" className="mt-4 inline-block py-2 text-sm font-bold text-brand-600 hover:underline">{t('Continue shopping')} <span className="inline-block rtl:rotate-180">→</span></Link>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <Empty as="h1" icon={ShoppingBag} title={t('Your cart is empty')}>{t('Add a few items to get started.')}<div><Link to="/shop" className="btn-bolt btn-sm mt-4">{t('Browse products')}</Link></div></Empty>
      </div>
    )
  }

  return (
    <div className="container-x py-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">{t('Checkout')}</h1>
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-10">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-extrabold">{t('1. How would you like to receive it?')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice active={!pickup} onClick={() => setF((s) => ({ ...s, method: 'delivery' }))} icon={Truck} title={t('Home delivery')} sub={deliveryFor(settings, subtotal) === 0 ? t('Free') : money(settings.deliveryFee)} />
              <Choice active={pickup} onClick={() => setF((s) => ({ ...s, method: 'pickup' }))} icon={Store} title={t('Pick up in store')} sub={t('Free')} />
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-extrabold">{t('2. Your details')}</h2>
            <DynamicForm fields={fields} values={f} errors={errors} onChange={change} lang={lang} t={t} ctx={{ pickup }} />
            {/* honeypot */}
            <input tabIndex={-1} autoComplete="off" value={f.website} onChange={up('website')} className="hidden" aria-hidden="true" />
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-lg font-extrabold">{t('3. Payment')}</h2>
            <div className="flex items-start gap-3 rounded-xl border-2 border-brand-400 bg-brand-50 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div>
                <p className="font-bold">{pickup ? t('Pay in store') : t('Cash on delivery')}</p>
                <p className="text-sm text-ink-600">{pickup ? t('Pay when you collect your order.') : t('Pay in cash to our courier when you receive your order.')}</p>
              </div>
            </div>
          </section>
        </div>

        <aside>
          <div className="card sticky top-36 p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-extrabold">{t('Order summary')}</h2>
            <ul className="divide-y divide-ink-100">
              {items.map(({ product: p, qty }) => (
                <li key={p.id} className="flex gap-3 py-3">
                  <ProductImage product={p} className="h-16 w-16 shrink-0 rounded-xl border border-ink-100 p-1" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-bold leading-snug">{P(p, 'name')}</p>
                    <p className="text-xs text-ink-500">{[p.storage, p.color].filter(Boolean).join(' · ')} · {t('Qty')} {qty}</p>
                  </div>
                  <span className="text-sm font-extrabold">{money(p.price * qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-2 border-t border-ink-100 pt-4 text-sm">
              <div className="flex justify-between text-ink-600"><span>{t('Subtotal')}</span><span className="font-semibold text-ink-900">{money(subtotal)}</span></div>
              <div className="flex justify-between text-ink-600"><span>{pickup ? t('Pickup') : t('Delivery')}</span><span className="font-semibold text-ink-900">{delivery === 0 ? t('FREE') : money(delivery)}</span></div>
              <div className="flex justify-between border-t border-ink-100 pt-3 text-lg font-extrabold"><span>{t('Total')}</span><span>{money(total)}</span></div>
              <p className="text-[11px] text-ink-400">{t('Inclusive of 5% VAT')}</p>
            </div>
            {fail && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
            <button type="submit" disabled={busy} className="btn-bolt mt-5 w-full py-3.5 text-base">
              {busy ? <><Spinner /> {t('Placing order…')}</> : <><Lock className="h-4 w-4" /> {t('Place order')}</>}
            </button>
            <p className="mt-3 text-center text-xs text-ink-400">{t('By placing this order you agree to be contacted to confirm it.')}</p>
          </div>
        </aside>
      </form>
    </div>
  )
}

// Flat shape stored in the Orders sheet.
function flatten(o) {
  return {
    name: o.customer.name, phone: o.customer.phone, email: o.customer.email,
    method: o.method, emirate: o.emirate, address: o.address, notes: o.notes, extra: o.extra,
    items: o.items, subtotal: o.subtotal, delivery: o.delivery, total: o.total, payment: o.payment,
  }
}

function Choice({ active, onClick, icon: I, title, sub }) { // eslint-disable-line react-refresh/only-export-components
  return (
    <button type="button" onClick={onClick} className={`flex items-center gap-3 rounded-xl border-2 p-4 text-start transition ${active ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`} aria-pressed={active}>
      <span className={`grid h-11 w-11 place-items-center rounded-xl ${active ? 'bg-ink-900 text-brand-300' : 'bg-ink-100 text-ink-500'}`}><I className="h-5 w-5" /></span>
      <span><span className="block font-bold">{title}</span><span className="text-sm text-ink-500">{sub}</span></span>
    </button>
  )
}
