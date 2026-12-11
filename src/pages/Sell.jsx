import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, MessageCircle, Banknote, Repeat, Zap, ShieldCheck, BadgePercent, Store } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'
import DynamicForm, { collect, initialValues, validate } from '../components/DynamicForm'
import ShopVisit from '../components/ShopVisit'
import LoginRequired from '../components/LoginRequired'
import { call } from '../lib/api'
import { waLink } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

const CORE = ['name', 'phone', 'device', 'storage', 'condition', 'battery', 'expected', 'message']

export default function Sell() {
  const { settings } = useStore()
  const { user, token, ready } = useAuth()
  const { t } = useT()
  const { config, lang, txt } = useSite()
  const cats = config.sellCategories
  const [catId, setCatId] = useState(cats[0].id)
  const cat = cats.find((c) => c.id === catId) || cats[0]
  const fields = cat.form
  const catName = (c) => (lang === 'ar' ? c.name.ar || t(c.name.en) : c.name.en)
  const [f, setF] = useState(() => ({ ...initialValues(cats[0].form), type: 'Sell', website: '' }))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState(null)
  const change = (id, v) => {
    setF((s) => ({ ...s, [id]: v }))
    setErrors((er) => (er[id] ? { ...er, [id]: undefined } : er))
  }

  // Switching item type swaps the form; answers to questions both forms share (name, phone, photos, …) are kept.
  const pickCat = (id) => {
    const next = cats.find((c) => c.id === id)
    if (!next || next.id === cat.id) return
    setCatId(id)
    setErrors({})
    setF((s) => {
      const fresh = initialValues(next.form)
      next.form.forEach((nf) => {
        const old = cat.form.find((of) => of.id === nf.id)
        if (old && old.type === nf.type && s[nf.id] !== undefined && !(nf.type === 'choice' && !(nf.options || []).some((o) => o.en === s[nf.id]))) fresh[nf.id] = s[nf.id]
      })
      return { ...fresh, type: s.type, website: s.website, name: s.name || fresh.name, phone: s.phone || fresh.phone }
    })
  }

  useEffect(() => {
    if (user) setF((s) => ({ ...s, name: s.name || user.name, phone: s.phone || user.phone }))
  }, [user])

  const summary = (id) =>
    `${t('Hello BARQ! I requested an estimate for my device (ref {id}).', { id })}\n\n${t('Device')}: ${f.device} ${f.storage || ''}\n${t('Condition')}: ${f.condition || ''}\n${t('Name')}: ${f.name}\n${t('Phone')}: ${f.phone}`

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return
    const er = validate(fields, f, t)
    setErrors(er)
    if (Object.keys(er).length) return
    const { core, extra } = collect(fields, f, CORE)
    const showPhotos = fields.some((x) => x.type === 'photos' && x.visible !== false)
    setBusy(true)
    setFail('')
    try {
      const { id } = await call('createRequest', {
        request: {
          type: f.type === 'Sell' ? 'Sell' : 'Trade-in',
          name: core.name, phone: core.phone, category: cat.name.en, device: core.device || '', storage: core.storage || '', condition: core.condition || '',
          battery: core.battery || '', expected: core.expected || '', message: core.message || '',
          extra, images: showPhotos ? f.photos || [] : [],
        },
        userToken: token,
      })
      setDone(id)
    } catch (err) {
      setFail(err.message || t('Something went wrong. Please try again or message us on WhatsApp.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <section className="bg-ink-900">
        <div className="container-x grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-300">{t('Buy · Sell · Upgrade')}</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">{txt('sellHeroTitle')}</h1>
            <p className="mt-4 max-w-lg text-ink-300">{txt('sellHeroSub')}</p>
            <ul className="mt-6 grid max-w-md gap-3 text-sm font-semibold text-white sm:grid-cols-2">
              {[[BadgePercent, 'Best prices'], [Zap, 'Fast transactions'], [ShieldCheck, 'Trusted & secure'], [Store, 'Paid on the spot']].map(([I, x]) => (
                <li key={x} className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-brand-300"><I className="h-4 w-4" /></span>{t(x)}</li>
              ))}
            </ul>
          </div>
          <img src="/images/sell-dark-wide.jpg" alt={t('Sell your device to BARQ')} className="hidden w-full rounded-3xl object-cover shadow-2xl lg:block" />
        </div>
      </section>

      <div className="container-x py-8 sm:py-12">
        {done ? (
          <div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-2">
            <div className="card fade-up p-8 text-center">
              <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
              <h2 className="mt-4 text-2xl font-extrabold">{t('Request received!')}</h2>
              <p className="mt-2 text-sm text-ink-600">{t('Reference')} <b className="text-brand-600">{done}</b>. {t('We’ll review your device details and send you an estimated price shortly.')}</p>
              <div className="mt-6 flex flex-col gap-3">
                <Link to="/account?tab=quotes" className="btn-bolt">{t('View my estimate')}</Link>
                <a href={waLink(settings, summary(done))} target="_blank" rel="noreferrer" className="btn-wa"><MessageCircle className="h-4 w-4" /> {t('Chat on WhatsApp')}</a>
              </div>
            </div>
            <ShopVisit title={t('Next: bring your device to our shop')} />
          </div>
        ) : !ready ? (
          <div className="grid min-h-[30vh] place-items-center"><Spinner className="h-8 w-8" /></div>
        ) : !user ? (
          <LoginRequired inline title={t('Please log in to get your estimate')} text={t('You need an account to send a sell request. Log in or create one, then add your device details and photos.')} next="/sell" />
        ) : (
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
            <form onSubmit={submit} noValidate className="card p-5 sm:p-8">
              <div className="mb-6 grid grid-cols-2 gap-3">
                {[['Sell', Banknote, 'Sell for cash'], ['Trade-in', Repeat, 'Trade-in & upgrade']].map(([v, I, l]) => (
                  <button type="button" key={v} onClick={() => setF((s) => ({ ...s, type: v }))} aria-pressed={f.type === v} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3.5 text-sm font-bold transition ${f.type === v ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>
                    <I className="h-4 w-4" /> {t(l)}
                  </button>
                ))}
              </div>
              <div className="mb-6">
                <span className="label">{t('What are you selling?')} *</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('What are you selling?')}>
                  {cats.map((c) => (
                    <button type="button" key={c.id} onClick={() => pickCat(c.id)} aria-pressed={cat.id === c.id} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition ${cat.id === c.id ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>{catName(c)}</button>
                  ))}
                </div>
              </div>
              <DynamicForm key={cat.id} fields={fields} values={f} errors={errors} onChange={change} lang={lang} t={t} />
              <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => change('website', e.target.value)} className="hidden" aria-hidden="true" />

              {fail && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
              <button type="submit" disabled={busy} className="btn-bolt mt-6 w-full py-3.5 text-base">{busy ? <><Spinner /> {t('Sending…')}</> : t('Get my estimate')}</button>
              <p className="mt-3 text-center text-xs text-ink-400">{t('Prefer chat?')} <a className="font-bold text-brand-600 underline" href={waLink(settings, t('Hi BARQ, I want to sell/trade-in my device.'))} target="_blank" rel="noreferrer">{t('Message us on WhatsApp')}</a></p>
            </form>
            <aside className="lg:sticky lg:top-36 lg:self-start"><ShopVisit /></aside>
          </div>
        )}
      </div>
    </div>
  )
}
