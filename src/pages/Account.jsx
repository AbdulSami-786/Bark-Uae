import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { LogOut, PackageSearch, BadgeDollarSign, UserRound, ShoppingBag, Check, Bell, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Empty, Field, Spinner } from '../components/ui'
import { OrderCard, RequestCard } from '../components/Tracking'
import { EMIRATES } from '../lib/config'
import { digits, fmtDate } from '../lib/format'

const TABS = [
  ['orders', 'My orders', PackageSearch, 'Orders'],
  ['quotes', 'Sell quotations', BadgeDollarSign, 'Quotes'],
  ['profile', 'Profile', UserRound, 'Profile'],
]

export default function Account() {
  const { user, ready, logout, authed } = useAuth()
  const [sp, setSp] = useSearchParams()
  const tab = TABS.some((t) => t[0] === sp.get('tab')) ? sp.get('tab') : 'orders'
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

  const setTab = (t) => setSp({ tab: t }, { replace: true })
  const orders = data?.orders || []
  const sellReqs = (data?.requests || []).filter((r) => r.type !== 'Enquiry')
  const enquiries = (data?.requests || []).filter((r) => r.type === 'Enquiry')
  const openQuotes = sellReqs.filter((r) => r.status === 'Quoted' && new Date(r.quoteExpires || 0) > new Date()).length
  const active = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length
  const badge = { orders: active, quotes: openQuotes }

  const respond = async (r, response) => {
    await authed('respondQuote', { id: r.id, response })
    await load()
  }

  return (
    <div className="container-x py-6 sm:py-10">
      <div className="card flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink-900 text-2xl font-extrabold text-bolt">{user.name.trim()[0]?.toUpperCase()}</span>
        <div className="min-w-[10rem] flex-1">
          <h1 className="truncate text-xl font-extrabold sm:text-2xl">Hi, {user.name.split(' ')[0]} 👋</h1>
          <p className="truncate text-sm text-ink-500">{user.email} · Member since {fmtDate(user.createdAt).replace(/, \d\d:\d\d/, '')}</p>
        </div>
        {user.role === 'admin' && <Link to="/admin" className="btn-dark btn-sm">Admin panel</Link>}
        <button onClick={logout} className="btn-outline btn-sm"><LogOut className="h-4 w-4" /> Log out</button>
      </div>

      {openQuotes > 0 && tab !== 'quotes' && (
        <button onClick={() => setTab('quotes')} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-bolt p-4 text-left text-sm font-bold text-ink-900 shadow-sm hover:bg-bolt-dark">
          <Bell className="h-5 w-5 shrink-0" /> You have {openQuotes} quotation{openQuotes > 1 ? 's' : ''} waiting for your response →
        </button>
      )}

      <div className="no-scrollbar mt-6 flex gap-1 overflow-x-auto border-b border-ink-200 sm:gap-2" role="tablist">
        {TABS.map(([k, l, I, short]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 max-[379px]:px-2.5 sm:px-4 text-sm font-bold transition ${tab === k ? 'border-ink-900 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-900'}`}>
            <I className="h-4 w-4 max-[379px]:hidden" /> <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{l}</span>
            {badge[k] > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-bolt px-1 text-[11px] font-extrabold text-ink-900">{badge[k]}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error} <button onClick={load} className="underline">Retry</button></p>}
        {!data && !error ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
        ) : tab === 'orders' ? (
          orders.length === 0 ? (
            <Empty icon={ShoppingBag} title="No orders yet">When you place an order while logged in, you can track it here.<div><Link to="/shop" className="btn-bolt btn-sm mt-4">Start shopping</Link></div></Empty>
          ) : (
            <div className="space-y-3">{orders.map((o, i) => <OrderCard key={o.id} order={o} defaultOpen={i === 0 && active > 0} />)}</div>
          )
        ) : tab === 'quotes' ? (
          <div className="space-y-3">
            <div className="flex justify-end"><Link to="/sell" className="btn-bolt btn-sm"><Plus className="h-4 w-4" /> New sell / trade-in request</Link></div>
            {sellReqs.length === 0 ? (
              <Empty icon={BadgeDollarSign} title="No quotation requests">Tell us about your old phone and we’ll send you an offer here.<div><Link to="/sell" className="btn-bolt btn-sm mt-4">Get a quote</Link></div></Empty>
            ) : sellReqs.map((r) => <RequestCard key={r.id} request={r} onRespond={respond} />)}
            {enquiries.length > 0 && (
              <>
                <h2 className="pt-4 text-sm font-extrabold uppercase tracking-wider text-ink-500">Enquiries</h2>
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
    if (f.name.trim().length < 2) return setErr('Please enter your name.')
    if (digits(f.phone).length < 9) return setErr('Enter a valid phone number.')
    setSaving(true)
    try {
      const { user: u } = await authed('userUpdate', { profile: f })
      setUser(u)
      setMsg('Profile saved.')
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
    if (pw.next.length < 8) return setPwErr('New password must be at least 8 characters.')
    if (pw.next !== pw.confirm) return setPwErr('New passwords do not match.')
    setPwBusy(true)
    try {
      const res = await authed('userChangePassword', { current: pw.current, next: pw.next })
      renewToken(res?.token) // keep this device signed in; other devices are signed out
      setPw({ current: '', next: '', confirm: '' })
      setPwMsg('Password updated.')
    } catch (x) {
      setPwErr(x.message)
    } finally {
      setPwBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Personal details</h2>
        <Field label="Full name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
        <Field label="Email" hint="Email can’t be changed here – contact us if you need to."><input className="input bg-ink-50" value={user.email} readOnly /></Field>
        <Field label="Phone / WhatsApp"><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Emirate"><select className="input" value={f.emirate} onChange={(e) => setF({ ...f, emirate: e.target.value })}>{EMIRATES.map((x) => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <Field label="Delivery address" hint="Pre-filled at checkout"><textarea className="input min-h-20" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoComplete="street-address" placeholder="Building, street, area, landmark" /></Field>
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
        {msg && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {msg}</p>}
        <button disabled={saving} className="btn-bolt">{saving ? <><Spinner /> Saving…</> : 'Save changes'}</button>
      </form>

      <form onSubmit={changePw} className="card h-fit space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Change password</h2>
        <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
        <Field label="New password" hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
        {pwErr && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{pwErr}</p>}
        {pwMsg && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {pwMsg}</p>}
        <button disabled={pwBusy || !pw.current} className="btn-dark">{pwBusy ? <><Spinner /> Updating…</> : 'Update password'}</button>
      </form>
    </div>
  )
}
