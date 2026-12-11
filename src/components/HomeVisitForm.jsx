import { useState } from 'react'
import { Home, Store, ThumbsDown, ArrowLeft, Check } from 'lucide-react'
import { Field, Spinner } from './ui'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

export const emptyLocation = { city: '', street: '', address: '', plot: '', floor: '', date: '', slot: '' }

/** The next `n` days (starting today, UAE time) as { value: 'YYYY-MM-DD', label }. */
export function visitDays(n, lang) {
  const out = []
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.now() + i * 86400000)
    const value = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
    const label = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', { timeZone: 'Asia/Dubai', weekday: 'long', day: 'numeric', month: 'short' }).format(d)
    out.push({ value, label })
  }
  return out
}

/** Pretty "Tuesday 9 Dec" for a stored YYYY-MM-DD. */
export function fmtVisitDay(value, lang) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return ''
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', { timeZone: 'Asia/Dubai', weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(`${value}T12:00:00+04:00`))
}

/** Stored city value for an {en, ar} entry (English name, or Arabic when no English one). */
export const cityValue = (c) => (c.en || c.ar || '').trim()

export function validateLocation(loc, t, needSlot = true) {
  const er = {}
  if (!loc.date) er.date = t('Please choose a day')
  if (needSlot && !loc.slot) er.slot = t('Please choose a time slot')
  if (!loc.city) er.city = t('Please choose your city')
  if ((loc.street || '').trim().length < 2) er.street = t('Please enter your street')
  if ((loc.address || '').trim().length < 4) er.address = t('Please enter your full address')
  if (!(loc.plot || '').trim()) er.plot = t('Please enter your plot / building number')
  return er
}

/** "How do you want to complete the sale?" – shown after the customer likes the estimate. */
export default function HandoverChoice({ onChoose, busy }) {
  const { t } = useT()
  const { config, L, txt, lang } = useSite()
  const cities = config.cities
  const slots = config.slots
  const days = visitDays(config.visitDays, lang)
  const [step, setStep] = useState('choose') // choose | home
  const [loc, setLoc] = useState(emptyLocation)
  const [er, setEr] = useState({})
  const set = (k, v) => { setLoc((s) => ({ ...s, [k]: v })); setEr((e) => (e[k] ? { ...e, [k]: undefined } : e)) }

  const sendHome = (e) => {
    e.preventDefault()
    const errs = validateLocation(loc, t, slots.length > 0)
    setEr(errs)
    if (Object.keys(errs).length) return
    onChoose('Accepted', { handover: 'home', location: loc })
  }

  if (step === 'home') {
    return (
      <form onSubmit={sendHome} noValidate className="mt-5 rounded-2xl bg-white p-4 text-ink-900 sm:p-5">
        <button type="button" onClick={() => setStep('choose')} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" /> {t('Back')}</button>
        <h4 className="flex items-center gap-2 font-extrabold"><Home className="h-4 w-4 text-brand-600" /> {t('Where should our team come?')}</h4>
        <p className="mt-1 text-xs text-ink-500">{txt('sellHomeNote')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label={t('City')} error={er.city}>
            <select className="input" value={loc.city} onChange={(e) => set('city', e.target.value)}>
              <option value="">{t('Select city')}</option>
              {cities.map((c) => <option key={cityValue(c)} value={cityValue(c)}>{L(c)}</option>)}
            </select>
          </Field>
          <Field label={t('Street')} error={er.street}><input className="input" value={loc.street} onChange={(e) => set('street', e.target.value)} maxLength={80} autoComplete="address-line1" /></Field>
          <div className="sm:col-span-2"><Field label={t('Address (building, area, landmark)')} error={er.address}><input className="input" value={loc.address} onChange={(e) => set('address', e.target.value)} maxLength={160} autoComplete="address-line2" /></Field></div>
          <Field label={t('Visit day')} error={er.date}>
            <select className="input" value={loc.date} onChange={(e) => set('date', e.target.value)}>
              <option value="">{t('Select day')}</option>
              {days.map((d, i) => <option key={d.value} value={d.value}>{i === 0 ? `${t('Today')} · ` : i === 1 ? `${t('Tomorrow')} · ` : ''}{d.label}</option>)}
            </select>
          </Field>
          {slots.length > 0 && (
            <Field label={t('Time slot')} error={er.slot}>
              <select className="input" value={loc.slot} onChange={(e) => set('slot', e.target.value)}>
                <option value="">{t('Select time')}</option>
                {slots.map((x) => <option key={cityValue(x)} value={cityValue(x)}>{L(x)}</option>)}
              </select>
            </Field>
          )}
          <Field label={t('Plot / building no.')} error={er.plot}><input className="input" value={loc.plot} onChange={(e) => set('plot', e.target.value)} maxLength={30} /></Field>
          <Field label={t('Floor')} hint={t('Optional – leave empty for a villa or house')}><input className="input" value={loc.floor} onChange={(e) => set('floor', e.target.value)} maxLength={20} /></Field>
        </div>
        <button disabled={busy} className="btn-bolt mt-5 w-full">{busy === 'Accepted' ? <Spinner /> : <Check className="h-4 w-4" />} {t('Confirm home visit')}</button>
      </form>
    )
  }

  return (
    <div className="mt-5 space-y-3">
      <p className="text-sm font-bold text-white">{t('How would you like to complete the sale?')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {cities.length > 0 && (
          <button type="button" onClick={() => setStep('home')} disabled={!!busy} className="rounded-2xl bg-bolt p-4 text-start text-ink-900 transition hover:brightness-95">
            <span className="flex items-center gap-2 font-extrabold"><Home className="h-5 w-5" /> {t('Visit me at home')}</span>
            <span className="mt-1 block text-xs font-semibold text-ink-800">{t('Our team comes to your door, inspects the device and pays by its physical condition.')}</span>
          </button>
        )}
        <button type="button" onClick={() => onChoose('Accepted', { handover: 'shop' })} disabled={!!busy} className={`rounded-2xl bg-white p-4 text-start text-ink-900 transition hover:bg-ink-100 ${cities.length === 0 ? 'sm:col-span-2' : ''}`}>
          <span className="flex items-center gap-2 font-extrabold">{busy === 'Accepted' ? <Spinner /> : <Store className="h-5 w-5" />} {t('I’ll visit the shop')}</span>
          <span className="mt-1 block text-xs font-semibold text-ink-600">{t('Bring your device to our shop and sell it in person.')}</span>
        </button>
      </div>
      <button type="button" onClick={() => onChoose('Declined')} disabled={!!busy} className="btn w-full bg-white/10 text-white hover:bg-white/20">{busy === 'Declined' ? <Spinner /> : <ThumbsDown className="h-4 w-4" />} {t('Not interested')}</button>
    </div>
  )
}
