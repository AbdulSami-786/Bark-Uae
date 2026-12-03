import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Phone, MessageCircle, Mail, MapPin, Clock, Zap, ShieldCheck, BadgePercent, Smartphone, CheckCircle2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { Field, Spinner } from '../components/ui'
import { call } from '../lib/api'
import { digits, telLink, waLink } from '../lib/format'

export function About() {
  const { settings } = useStore()
  const values = [
    [Smartphone, 'Latest to oldest', 'From the newest flagship to budget-friendly classics, we stock iPhones for every need.'],
    [BadgePercent, 'Competitive prices', 'Fair, transparent pricing – whether you are buying, selling or trading in.'],
    [Zap, 'Super fast service', 'Quick quotes, quick delivery, quick answers. That is what برق (Barq) means – lightning.'],
    [ShieldCheck, 'Trusted & reliable', 'Devices are tested and described honestly, so you always know what you are getting.'],
  ]
  return (
    <div>
      <section className="bg-ink-900 py-12 sm:py-20">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-300">About us</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">{settings.storeName} <span className="text-bolt">·</span> {settings.storeNameAr}</h1>
            <p className="mt-2 text-lg font-semibold text-brand-200">{settings.tagline}</p>
            <p className="mt-5 max-w-xl leading-relaxed text-ink-300">
              BARQ is a UAE mobile store built around one idea: switching phones should be fast, fair and stress-free.
              We help customers buy, sell and upgrade iPhones and smart devices – from the latest models to the oldest – at competitive prices, with service you can trust.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-bolt">Shop now</Link>
              <Link to="/sell" className="btn bg-white/10 text-white hover:bg-white/20">Sell / Trade-in</Link>
            </div>
          </div>
          <img src="/images/hero-blue-square.jpg" alt="BARQ – Smart electronics, super fast services" className="w-full rounded-3xl shadow-2xl" />
        </div>
      </section>
      <section className="container-x py-12 sm:py-16">
        <h2 className="section-title mb-8 text-center">Why customers choose BARQ</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(([I, t, d]) => (
            <div key={t} className="card p-6">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-brand-300"><I className="h-6 w-6" /></span>
              <h3 className="font-extrabold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function Contact() {
  const { settings } = useStore()
  const [f, setF] = useState({ name: '', phone: '', message: '', website: '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [fail, setFail] = useState('')
  const up = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }))
    setErr((er) => (er[k] ? { ...er, [k]: undefined } : er))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return
    const er = {}
    if (f.name.trim().length < 2) er.name = 'Please enter your name'
    if (digits(f.phone).length < 9) er.phone = 'Enter a valid phone number'
    if (f.message.trim().length < 5) er.message = 'Please write a short message'
    setErr(er)
    if (Object.keys(er).length) return
    setBusy(true)
    setFail('')
    try {
      await call('createRequest', { request: { type: 'Enquiry', name: f.name.trim(), phone: f.phone.trim(), message: f.message.trim() } })
      setDone(true)
    } catch (x) {
      setFail(x.message)
    } finally {
      setBusy(false)
    }
  }

  const cards = [
    [Phone, 'Call us', settings.phone, telLink(settings)],
    [MessageCircle, 'WhatsApp', 'Chat with us now', waLink(settings, 'Hi BARQ!')],
    [Mail, 'Email', settings.email, `mailto:${settings.email}`],
  ]

  return (
    <div className="container-x py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Contact us</h1>
      <p className="mt-2 text-ink-500">Questions about a device, an order or a trade-in? We reply fast.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {cards.map(([I, t, v, href]) => (
          <a key={t} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="card flex items-center gap-4 p-5 transition hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-900 text-brand-300"><I className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-wider text-ink-400">{t}</span><span className="block truncate font-extrabold">{v}</span></span>
          </a>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5 sm:p-8">
          <h2 className="text-xl font-extrabold">Send a message</h2>
          {done ? (
            <div className="fade-up py-10 text-center"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><p className="mt-3 font-bold">Message sent – we’ll get back to you soon.</p></div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
              <Field label="Name *" error={err.name}><input className="input" value={f.name} onChange={up('name')} autoComplete="name" /></Field>
              <Field label="Phone / WhatsApp *" error={err.phone}><input className="input" type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} autoComplete="tel" /></Field>
              <Field label="Message *" error={err.message}><textarea className="input min-h-28" value={f.message} onChange={up('message')} /></Field>
              <input tabIndex={-1} autoComplete="off" value={f.website} onChange={up('website')} className="hidden" aria-hidden="true" />
              {fail && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
              <button disabled={busy} className="btn-bolt w-full">{busy ? <><Spinner /> Sending…</> : 'Send message'}</button>
            </form>
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="space-y-3 p-5 text-sm sm:p-6">
            <p className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{settings.address}</p>
            <p className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{settings.hours}</p>
          </div>
          <iframe title="Map" src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`} className="h-72 w-full border-0 lg:h-80" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="container-x grid place-items-center py-24 text-center">
      <p className="text-7xl font-extrabold text-brand-300">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <p className="mt-1 text-ink-500">The page you’re looking for doesn’t exist.</p>
      <Link to="/" className="btn-bolt mt-6">Back to home</Link>
    </div>
  )
}
