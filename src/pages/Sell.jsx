import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, MessageCircle, Banknote, Repeat, Zap, ShieldCheck, BadgePercent } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'
import { Field, Spinner } from '../components/ui'
import { call } from '../lib/api'
import { digits, waLink } from '../lib/format'

const CONDS = [
  ['Like New', 'No scratches, perfect working order'],
  ['Good', 'Light signs of use, fully working'],
  ['Fair', 'Visible scratches or dents, fully working'],
  ['Damaged', 'Cracked screen/back or faults'],
]
const STORAGES = ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB']

export default function Sell() {
  const { settings } = useStore()
  const { user, token } = useAuth()
  const [f, setF] = useState({ type: 'Sell', name: '', phone: '', device: '', storage: '128GB', condition: 'Good', battery: '', expected: '', box: false, charger: false, message: '', website: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState(null)
  const up = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er))
  }

  useEffect(() => {
    if (user) setF((s) => ({ ...s, name: s.name || user.name, phone: s.phone || user.phone }))
  }, [user])

  const summary = (id) =>
    `Hello BARQ! I want to ${f.type === 'Sell' ? 'sell' : 'trade in'} my phone (ref ${id}).\n\nDevice: ${f.device} ${f.storage}\nCondition: ${f.condition}${f.battery ? `\nBattery health: ${f.battery}%` : ''}${f.expected ? `\nExpected price: AED ${f.expected}` : ''}\nName: ${f.name}\nPhone: ${f.phone}`

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return
    const er = {}
    if (f.name.trim().length < 2) er.name = 'Please enter your name'
    if (digits(f.phone).length < 9) er.phone = 'Enter a valid phone number'
    if (f.device.trim().length < 3) er.device = 'Tell us the device model'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    setFail('')
    try {
      const { id } = await call('createRequest', {
        request: {
          type: f.type === 'Sell' ? 'Sell' : 'Trade-in',
          name: f.name.trim(), phone: f.phone.trim(), device: f.device.trim(), storage: f.storage, condition: f.condition,
          battery: f.battery, expected: f.expected,
          message: [f.box && 'Has original box', f.charger && 'Has charger/cable', f.message.trim()].filter(Boolean).join(' · '),
        },
        userToken: token,
      })
      setDone(id)
    } catch (err) {
      setFail(err.message || 'Something went wrong. Please try again or message us on WhatsApp.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <section className="bg-ink-900">
        <div className="container-x grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-300">Buy · Sell · Upgrade</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">Sell or trade-in your phone <span className="text-bolt">fast</span></h1>
            <p className="mt-4 max-w-lg text-ink-300">Fill in the form and get a competitive quote from the BARQ team. Take cash, or use the value towards your next upgrade.</p>
            <ul className="mt-6 grid max-w-md gap-3 text-sm font-semibold text-white sm:grid-cols-2">
              {[[BadgePercent, 'Best prices'], [Zap, 'Fast transactions'], [ShieldCheck, 'Trusted & secure'], [Repeat, 'Trade-in options']].map(([I, t]) => (
                <li key={t} className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-brand-300"><I className="h-4 w-4" /></span>{t}</li>
              ))}
            </ul>
          </div>
          <img src="/images/sell-dark-wide.jpg" alt="Sell your iPhone to BARQ" className="hidden w-full rounded-3xl object-cover shadow-2xl lg:block" />
        </div>
      </section>

      <div className="container-x py-8 sm:py-12">
        {done ? (
          <div className="card fade-up mx-auto max-w-xl p-8 text-center sm:p-12">
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
            <h2 className="mt-4 text-2xl font-extrabold">Request received!</h2>
            <p className="mt-2 text-sm text-ink-600">Reference <b className="text-brand-600">{done}</b>. We’ll review your device details and contact you shortly with a quote.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a href={waLink(settings, summary(done))} target="_blank" rel="noreferrer" className="btn-wa"><MessageCircle className="h-4 w-4" /> Send photos on WhatsApp</a>
              <Link to={user ? '/account?tab=quotes' : `/track?id=${done}`} className="btn-outline">{user ? 'View my quotation' : 'Track my quotation'}</Link>
            </div>
            {!user && <p className="mt-5 text-xs text-ink-500">We’ll contact you with an offer. <Link to="/login?mode=signup&next=/account%3Ftab%3Dquotes" className="font-bold text-brand-600 underline">Create an account</Link> to accept your quotation online.</p>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="card mx-auto max-w-3xl p-5 sm:p-8">
            {!user && <p className="mb-5 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm font-semibold text-brand-700"><Link to="/login?next=/sell" className="underline">Log in</Link> to receive and accept your quotation online and track it in your account.</p>}
            <div className="mb-6 grid grid-cols-2 gap-3">
              {[['Sell', Banknote, 'Sell for cash'], ['Trade-in', Repeat, 'Trade-in & upgrade']].map(([v, I, l]) => (
                <button type="button" key={v} onClick={() => setF((s) => ({ ...s, type: v }))} aria-pressed={f.type === v} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3.5 text-sm font-bold transition ${f.type === v ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>
                  <I className="h-4 w-4" /> {l}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Device model *" error={errors.device}><input className="input" value={f.device} onChange={up('device')} placeholder="e.g. iPhone 14 Pro Max" /></Field></div>
              <Field label="Storage"><select className="input" value={f.storage} onChange={up('storage')}>{STORAGES.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Battery health % (optional)"><input className="input" type="number" min="1" max="100" inputMode="numeric" value={f.battery} onChange={up('battery')} placeholder="e.g. 89" /></Field>
              <div className="sm:col-span-2">
                <span className="label">Condition</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CONDS.map(([c, d]) => (
                    <button type="button" key={c} onClick={() => setF((s) => ({ ...s, condition: c }))} aria-pressed={f.condition === c} className={`rounded-xl border-2 p-3 text-left transition ${f.condition === c ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>
                      <span className="block text-sm font-bold">{c}</span><span className="text-xs text-ink-500">{d}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Expected price (AED, optional)"><input className="input" type="number" min="0" inputMode="numeric" value={f.expected} onChange={up('expected')} placeholder="e.g. 2000" /></Field>
              <div className="flex items-end gap-5 pb-2.5 text-sm font-semibold">
                <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.box} onChange={up('box')} /> Original box</label>
                <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.charger} onChange={up('charger')} /> Charger</label>
              </div>
              <div className="sm:col-span-2 mt-2 border-t border-ink-100 pt-5" />
              <Field label="Your name *" error={errors.name}><input className="input" value={f.name} onChange={up('name')} autoComplete="name" /></Field>
              <Field label="Phone / WhatsApp *" error={errors.phone}><input className="input" type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} autoComplete="tel" placeholder="+971 50 123 4567" /></Field>
              <div className="sm:col-span-2"><Field label="Anything else? (optional)"><textarea className="input min-h-20" value={f.message} onChange={up('message')} placeholder="Faults, repairs, iCloud status, upgrade device you want…" /></Field></div>
              <input tabIndex={-1} autoComplete="off" value={f.website} onChange={up('website')} className="hidden" aria-hidden="true" />
            </div>

            {fail && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
            <button type="submit" disabled={busy} className="btn-bolt mt-6 w-full py-3.5 text-base">{busy ? <><Spinner /> Sending…</> : 'Get my quote'}</button>
            <p className="mt-3 text-center text-xs text-ink-400">Prefer chat? <a className="font-bold text-brand-600 underline" href={waLink(settings, 'Hi BARQ, I want to sell/trade-in my phone.')} target="_blank" rel="noreferrer">Message us on WhatsApp</a></p>
          </form>
        )}
      </div>
    </div>
  )
}
