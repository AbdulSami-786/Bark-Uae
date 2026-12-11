import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { LogOut, PackageSearch, BadgeDollarSign, UserRound, ShoppingBag, Check, Bell, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Empty, Field, Spinner } from '../components/ui'
import { OrderCard, RequestCard } from '../components/Tracking'
import { EMIRATES } from '../lib/config'
import { digits, fmtDate } from '../lib/format'
import { useT } from '../lib/i18n'

const TABS = [
  ['orders', 'My orders', PackageSearch, 'Orders'],
  ['quotes', 'My sell estimates', BadgeDollarSign, 'Estimates'],
  ['profile', 'Profile', UserRound, 'Profile'],
]

export default function Account() {
  const { user, ready, logout, authed } = useAuth()
  const { t } = useT()
  const [sp, setSp] = useSearchParams()
  const tab = TABS.some((x) => x[0] === sp.get('tab')) ? sp.get('tab') : 'orders'
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const r = await authed('userMe')
      setData(r)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [authed])

  useEffect(() => {
    if (user) load()
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="grid h-[50vh] place-items-center text-ink-400"><Spinner className="h-8 w-8" /></div>
  if (!user) return <Navigate to="/login?next=/account" replace />

  const setTab = (k) => setSp({ tab: k }, { replace: true })
  const orders = data?.orders || []
  const sellReqs = (data?.requests || []).filter((r) => r.type !== 'Enquiry')
  const enquiries = (data?.requests || []).filter((r) => r.type === 'Enquiry')
  const openQuotes = sellReqs.filter((r) => r.status === 'Quoted' && new Date(r.quoteExpires || 0) > new Date()).length
  const active = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length
  const badge = { orders: active, quotes: openQuotes }

  const respond = async (r, response, extra = {}) => {
    await authed('respondQuote', { id: r.id, response, ...extra })
    await load()
  }

  return (
    <div className="container-x py-6 sm:py-10">
      <div className="card flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink-900 text-2xl font-extrabold text-bolt">{user.name.trim()[0]?.toUpperCase()}</span>
        <div className="min-w-[10rem] flex-1">
          <h1 className="truncate text-xl font-extrabold sm:text-2xl">{t('Hi,')} {user.name.split(' ')[0]} 👋</h1>
          <p className="truncate text-sm text-ink-500">{user.email} · {t('Member since')} {fmtDate(user.createdAt).replace(/, \d\d:\d\d/, '').replace(/\s\d\d:\d\d/, '')}</p>
        </div>
        <button onClick={logout} className="btn-outline btn-sm"><LogOut className="h-4 w-4" /> {t('Log out')}</button>
      </div>

      {openQuotes > 0 && tab !== 'quotes' && (
        <button onClick={() => setTab('quotes')} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-bolt p-4 text-start text-sm font-bold text-ink-900 shadow-sm hover:bg-bolt-dark">
          <Bell className="h-5 w-5 shrink-0" /> {t('You have {n} estimate(s) ready to view', { n: openQuotes })} <span className="rtl:rotate-180">→</span>
        </button>
      )}

      <div className="no-scrollbar mt-6 flex gap-1 overflow-x-auto border-b border-ink-200 sm:gap-2" role="tablist">
        {TABS.map(([k, l, I, short]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 max-[379px]:px-2.5 sm:px-4 text-sm font-bold transition ${tab === k ? 'border-ink-900 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-900'}`}>
            <I className="h-4 w-4 max-[379px]:hidden" /> <span className="sm:hidden">{t(short)}</span><span className="hidden sm:inline">{t(l)}</span>
            {badge[k] > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-bolt px-1 text-[11px] font-extrabold text-ink-900">{badge[k]}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error} <button onClick={load} className="underline">{t('Retry')}</button></p>}
        {!data && !error ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
        ) : tab === 'orders' ? (
          orders.length === 0 ? (
            <Empty icon={ShoppingBag} title={t('No orders yet')}>{t('When you place an order while logged in, you can track it here.')}<div><Link to="/shop" className="btn-bolt btn-sm mt-4">{t('Start shopping')}</Link></div></Empty>
          ) : (
            <div className="space-y-3">{orders.map((o, i) => <OrderCard key={o.id} order={o} defaultOpen={i === 0 && active > 0} />)}</div>
          )
        ) : tab === 'quotes' ? (
          <div className="space-y-3">
            <div className="flex justify-end"><Link to="/sell" className="btn-bolt btn-sm"><Plus className="h-4 w-4" /> {t('New sell / trade-in request')}</Link></div>
            {sellReqs.length === 0 ? (
              <Empty icon={BadgeDollarSign} title={t('No sell estimates yet')}>{t('Tell us about your old device and we’ll send you an estimated price here.')}<div><Link to="/sell" className="btn-bolt btn-sm mt-4">{t('Get an estimate')}</Link></div></Empty>
            ) : sellReqs.map((r) => <RequestCard key={r.id} request={r} onRespond={respond} />)}
            {enquiries.length > 0 && (
              <>
                <h2 className="pt-4 text-sm font-extrabold uppercase tracking-wider text-ink-500">{t('Enquiries')}</h2>
                {enquiries.map((r) => <RequestCard key={r.id} request={r} />)}
              </>
            )}
          </div>
        ) : (
          <Profile />
        )}
      </div>
    </div>
  )
}

function Profile() {
  const { user, setUser, authed, renewToken } = useAuth()
  const { t } = useT()
  const [f, setF] = useState({ name: user.name, phone: user.phone, emirate: user.emirate || 'Dubai', address: user.address || '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setErr('')
    setMsg('')
    if (f.name.trim().length < 2) return setErr(t('Please enter your name.'))
    if (digits(f.phone).length < 9) return setErr(t('Enter a valid phone number.'))
    setSaving(true)
    try {
      const { user: u } = await authed('userUpdate', { profile: f })
      setUser(u)
      setMsg(t('Profile saved.'))
    } catch (x) {
      setErr(x.message)
    } finally {
      setSaving(false)
    }
  }

  const changePw = async (e) => {
    e.preventDefault()
    setPwErr('')
    setPwMsg('')
    if (pw.next.length < 8) return setPwErr(t('New password must be at least 8 characters.'))
    if (pw.next !== pw.confirm) return setPwErr(t('New passwords do not match.'))
    setPwBusy(true)
    try {
      const res = await authed('userChangePassword', { current: pw.current, next: pw.next })
      renewToken(res?.token) // keep this device signed in; other devices are signed out
      setPw({ current: '', next: '', confirm: '' })
      setPwMsg(t('Password updated.'))
    } catch (x) {
      setPwErr(x.message)
    } finally {
      setPwBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">{t('Personal details')}</h2>
        <Field label={t('Full name')}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
        <Field label={t('Email')} hint={t('Email can’t be changed here – contact us if you need to.')}><input className="input bg-ink-50" dir="ltr" value={user.email} readOnly /></Field>
        <Field label={t('Phone / WhatsApp')}><input className="input" dir="ltr" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('Emirate')}><select className="input" value={f.emirate} onChange={(e) => setF({ ...f, emirate: e.target.value })}>{EMIRATES.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></Field>
        </div>
        <Field label={t('Delivery address')} hint={t('Pre-filled at checkout')}><textarea className="input min-h-20" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoComplete="street-address" placeholder={t('Building, street, area, landmark')} /></Field>
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
        {msg && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {msg}</p>}
        <button disabled={saving} className="btn-bolt">{saving ? <><Spinner /> {t('Saving…')}</> : t('Save changes')}</button>
      </form>

      <form onSubmit={changePw} className="card h-fit space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">{t('Change password')}</h2>
        <Field label={t('Current password')}><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
        <Field label={t('New password')} hint={t('At least 8 characters')}><input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        <Field label={t('Confirm new password')}><input className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
        {pwErr && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{pwErr}</p>}
        {pwMsg && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {pwMsg}</p>}
        <button disabled={pwBusy || !pw.current} className="btn-dark">{pwBusy ? <><Spinner /> {t('Updating…')}</> : t('Update password')}</button>
      </form>
    </div>
  )
}
