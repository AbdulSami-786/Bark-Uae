import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, User, Phone, PackageSearch, BadgeDollarSign, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Field, Spinner } from '../components/ui'
import { digits, waLink } from '../lib/format'
import { DEMO } from '../lib/config'
import { DEMO_ADMIN } from '../lib/demoBackend'
import { useT } from '../lib/i18n'

export default function Login() {
  const { user, login, signup } = useAuth()
  const { settings } = useStore()
  const { t } = useT()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const mode = sp.get('mode') === 'signup' ? 'signup' : 'login'
  const rawNext = sp.get('next') || ''
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\') ? rawNext : '/account' // same-site paths only (no //host)

  const [f, setF] = useState({ name: '', email: '', phone: '', identifier: '', password: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [fail, setFail] = useState('')
  const [busy, setBusy] = useState(false)
  const up = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }))
    setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er))
  }

  useEffect(() => {
    if (user) nav(user.role === 'admin' ? '/admin' : next, { replace: true })
  }, [user, next, nav])

  const setMode = (m) => {
    const n = new URLSearchParams(sp)
    n.set('mode', m)
    setSp(n, { replace: true })
    setErrors({})
    setFail('')
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (mode === 'signup') {
      if (f.name.trim().length < 2) er.name = t('Please enter your full name')
      if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = t('Enter a valid email address')
      if (digits(f.phone).length < 9 || digits(f.phone).length > 15) er.phone = t('Enter a valid phone number')
      if (f.password.length < 8) er.password = t('Use at least 8 characters')
      if (f.confirm !== f.password) er.confirm = t('Passwords do not match')
    } else {
      if (!f.identifier.trim()) er.identifier = t('Enter your email or phone number')
      if (!f.password) er.password = t('Enter your password')
    }
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    setFail('')
    try {
      if (mode === 'signup') await signup({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), password: f.password })
      else await login(f.identifier.trim(), f.password)
    } catch (x) {
      setFail(x.message)
      setBusy(false)
    }
  }

  return (
    <div className="container-x py-8 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-ink-900/5 ring-1 ring-ink-200 lg:grid-cols-[1fr_1.1fr]">
        <aside className="hidden flex-col justify-between bg-gradient-to-br from-ink-900 via-ink-800 to-ink-900 p-10 text-white lg:flex">
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-bolt px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-ink-900"><Zap className="h-3 w-3 fill-current" /> {t('BARQ account')}</p>
            <h2 className="text-3xl font-extrabold leading-tight">{t('Everything about your orders, in one place')}</h2>
          </div>
          <ul className="space-y-5 text-sm">
            {[[PackageSearch, 'Track your orders', 'See every step from confirmation to delivery.'], [BadgeDollarSign, 'Get sell estimates', 'See the estimated price for your old device online.'], [User, 'Faster checkout', 'Your details are saved for next time.']].map(([I, title, d]) => (
              <li key={title} className="flex gap-3.5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-300"><I className="h-5 w-5" /></span><span><b className="block">{t(title)}</b><span className="text-ink-300">{t(d)}</span></span></li>
            ))}
          </ul>
        </aside>

        <div className="p-6 sm:p-10">
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-ink-100 p-1" role="tablist">
            {[['login', 'Log in'], ['signup', 'Create account']].map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-lg py-2.5 text-sm font-bold transition ${mode === m ? 'bg-white shadow-sm' : 'text-ink-500 hover:text-ink-900'}`}>{t(l)}</button>
            ))}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{mode === 'login' ? t('Welcome back') : t('Join BARQ')}</h1>
          <p className="mt-1 text-sm text-ink-500">{mode === 'login' ? t('Log in to track orders and view your estimates.') : t('Create a free account in under a minute.')}</p>

          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            {mode === 'signup' ? (
              <>
                <Field label={t('Full name')} error={errors.name}><Icon I={User}><input className="input !ps-10" value={f.name} onChange={up('name')} autoComplete="name" placeholder="Ahmed Al Mansoori" /></Icon></Field>
                <Field label={t('Email')} error={errors.email}><Icon I={Mail}><input className="input !ps-10" dir="ltr" type="email" value={f.email} onChange={up('email')} autoComplete="email" placeholder="you@example.com" /></Icon></Field>
                <Field label={t('Phone / WhatsApp')} error={errors.phone} hint={t('Used to confirm your orders')}><Icon I={Phone}><input className="input !ps-10" type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} autoComplete="tel" placeholder="+971 50 123 4567" /></Icon></Field>
              </>
            ) : (
              <Field label={t('Email or phone')} error={errors.identifier}><Icon I={Mail}><input className="input !ps-10" value={f.identifier} onChange={up('identifier')} autoComplete="username" placeholder="you@example.com or +971…" /></Icon></Field>
            )}
            <Field label={t('Password')} error={errors.password} hint={mode === 'signup' ? t('At least 8 characters') : undefined}>
              <Icon I={Lock}>
                <input className="input !px-10" type={show ? 'text' : 'password'} value={f.password} onChange={up('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                <button type="button" onClick={() => setShow(!show)} className="absolute end-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-ink-400 hover:text-ink-900" aria-label={show ? t('Hide password') : t('Show password')}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </Icon>
            </Field>
            {mode === 'signup' && <Field label={t('Confirm password')} error={errors.confirm}><Icon I={Lock}><input className="input !ps-10" type={show ? 'text' : 'password'} value={f.confirm} onChange={up('confirm')} autoComplete="new-password" /></Icon></Field>}

            {fail && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
            {DEMO && fail && <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">Demo mode: this site is NOT connected to your Google Sheet, so real accounts will not work. Set API_URL in src/lib/config.js and restart.</p>}
            <button disabled={busy} className="btn-bolt w-full py-3.5 text-base">{busy ? <><Spinner /> {t('Please wait…')}</> : mode === 'login' ? t('Log in') : t('Create account')}</button>
          </form>

          {DEMO && mode === 'login' && (
            <button type="button" onClick={() => setF((s) => ({ ...s, identifier: DEMO_ADMIN.email, password: DEMO_ADMIN.password }))} className="mt-4 w-full rounded-xl bg-bolt/15 p-3 text-center text-xs font-semibold text-ink-700 hover:bg-bolt/25">
              Demo mode · tap to fill the demo admin login ({DEMO_ADMIN.email})
            </button>
          )}
          {mode === 'login' && (
            <p className="mt-4 text-center text-xs text-ink-500">{t('Forgot your password?')} <a href={waLink(settings, t('Hi BARQ, I forgot my account password. Please help me reset it.'))} target="_blank" rel="noreferrer" className="font-bold text-brand-600 underline">{t('Message us on WhatsApp')}</a> {t('and we’ll reset it.')}</p>
          )}
          <div className="mt-6 border-t border-ink-100 pt-5 text-center text-sm text-ink-500">
            {t('Not ready to sign up?')} <Link to="/track" className="font-bold text-brand-600 hover:underline">{t('Track an order as a guest')}</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

const Icon = ({ I, children }) => (
  <div className="relative">
    <I className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    {children}
  </div>
)
