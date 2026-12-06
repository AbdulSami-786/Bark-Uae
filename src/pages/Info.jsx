import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Phone, MessageCircle, Mail, MapPin, Clock, Zap, ShieldCheck, BadgePercent, Smartphone, CheckCircle2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { Spinner } from '../components/ui'
import DynamicForm, { collect, initialValues, validate } from '../components/DynamicForm'
import { call } from '../lib/api'
import { telLink, waLink } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

export function About() {
  const { settings } = useStore()
  const { t, isAr } = useT()
  const { S, txt } = useSite()
  const values = [
    [Smartphone, 'Latest to oldest', 'From the newest flagship to budget-friendly classics, we stock iPhones for every need.'],
    [BadgePercent, 'Competitive prices', 'Fair, transparent pricing – whether you are buying, selling or trading in.'],
    [Zap, 'Super fast service', 'Quick estimates, quick delivery, quick answers. That is what برق (Barq) means – lightning.'],
    [ShieldCheck, 'Trusted & reliable', 'Devices are tested and described honestly, so you always know what you are getting.'],
  ]
  return (
    <div>
      <section className="bg-ink-900 py-12 sm:py-20">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-300">{t('About us')}</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">{isAr ? settings.storeNameAr || settings.storeName : settings.storeName} <span className="text-bolt">·</span> {isAr ? settings.storeName : settings.storeNameAr}</h1>
            <p className="mt-2 text-lg font-semibold text-brand-200">{S('tagline')}</p>
            <p className="mt-5 max-w-xl leading-relaxed text-ink-300">{txt('aboutIntro')}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-bolt">{t('Shop now')}</Link>
              <Link to="/sell" className="btn bg-white/10 text-white hover:bg-white/20">{t('Sell / Trade-in')}</Link>
            </div>
          </div>
          <img src="/images/hero-blue-square.jpg" alt={t('BARQ – Smart electronics, super fast services')} className="w-full rounded-3xl shadow-2xl" />
        </div>
      </section>
      <section className="container-x py-12 sm:py-16">
        <h2 className="section-title mb-8 text-center">{t('Why customers choose BARQ')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(([I, title, d]) => (
            <div key={title} className="card p-6">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-brand-300"><I className="h-6 w-6" /></span>
              <h3 className="font-extrabold">{t(title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{t(d)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function Contact() {
  const { settings } = useStore()
  const { t } = useT()
  const { config, lang, S, txt } = useSite()
  const fields = config.forms.contact
  const [f, setF] = useState(() => ({ ...initialValues(config.forms.contact), website: '' }))
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [fail, setFail] = useState('')
  const change = (id, v) => {
    setF((s) => ({ ...s, [id]: v }))
    setErr((er) => (er[id] ? { ...er, [id]: undefined } : er))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return
    const er = validate(fields, f, t)
    setErr(er)
    if (Object.keys(er).length) return
    const { core, extra } = collect(fields, f, ['name', 'phone', 'message'])
    setBusy(true)
    setFail('')
    try {
      await call('createRequest', { request: { type: 'Enquiry', name: core.name, phone: core.phone, message: core.message || '', extra } })
      setDone(true)
    } catch (x) {
      setFail(x.message)
    } finally {
      setBusy(false)
    }
  }

  const cards = [
    [Phone, 'Call us', settings.phone, telLink(settings), true],
    [MessageCircle, 'WhatsApp', 'Chat with us now', waLink(settings, t('Hi BARQ!'))],
    [Mail, 'Email', settings.email, `mailto:${settings.email}`, true],
  ]

  return (
    <div className="container-x py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('Contact us')}</h1>
      <p className="mt-2 text-ink-500">{txt('contactIntro')}</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {cards.map(([I, title, v, href, ltr]) => (
          <a key={title} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="card flex items-center gap-4 p-5 transition hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-900 text-brand-300"><I className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-wider text-ink-400">{t(title)}</span><span className="block truncate font-extrabold" dir={ltr ? 'ltr' : undefined}>{ltr ? v : t(v)}</span></span>
          </a>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5 sm:p-8">
          <h2 className="text-xl font-extrabold">{t('Send a message')}</h2>
          {done ? (
            <div className="fade-up py-10 text-center"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><p className="mt-3 font-bold">{t('Message sent – we’ll get back to you soon.')}</p></div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
              <DynamicForm fields={fields} values={f} errors={err} onChange={change} lang={lang} t={t} />
              <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => change('website', e.target.value)} className="hidden" aria-hidden="true" />
              {fail && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
              <button disabled={busy} className="btn-bolt w-full">{busy ? <><Spinner /> {t('Sending…')}</> : t('Send message')}</button>
            </form>
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="space-y-3 p-5 text-sm sm:p-6">
            <p className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{S('address')}</p>
            <p className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{S('hours')}</p>
          </div>
          <iframe title={t('Map')} src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`} className="h-72 w-full border-0 lg:h-80" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </div>
    </div>
  )
}

export function NotFound() {
  const { t } = useT()
  return (
    <div className="container-x grid place-items-center py-24 text-center">
      <p className="text-7xl font-extrabold text-brand-300">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">{t('Page not found')}</h1>
      <p className="mt-1 text-ink-500">{t('The page you’re looking for doesn’t exist.')}</p>
      <Link to="/" className="btn-bolt mt-6">{t('Back to home')}</Link>
    </div>
  )
}
