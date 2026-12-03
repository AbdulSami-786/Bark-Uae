import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { LayoutDashboard, Package, ClipboardList, Repeat, Settings, Users, LogOut, ExternalLink, AlertTriangle, RefreshCw, Info, ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { DEMO } from '../lib/config'
import { DEMO_ADMIN } from '../lib/demoBackend'
import { Spinner } from '../components/ui'
import { AdminCtx } from './adminContext'
import Dashboard from './Dashboard'
import ProductsAdmin from './ProductsAdmin'
import { OrdersAdmin, RequestsAdmin } from './OrdersAdmin'
import SettingsAdmin from './SettingsAdmin'
import CustomersAdmin from './CustomersAdmin'

const TABS = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['products', 'Products', Package],
  ['orders', 'Orders', ClipboardList],
  ['requests', 'Sell / Enquiries', Repeat],
  ['customers', 'Customers', Users],
  ['settings', 'Settings', Settings],
]

function NoAccess({ user, onLogout }) {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-900 px-4">
      <div className="fade-up w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600"><ShieldAlert className="h-7 w-7" /></span>
        <h1 className="mt-4 text-xl font-extrabold">No admin access</h1>
        <p className="mt-2 text-sm text-ink-600">You are logged in as <b>{user.email}</b>, but this account is not an admin. Ask the store owner to make your account an admin.</p>
        {DEMO && <p className="mt-4 rounded-xl bg-bolt/15 p-3 text-xs font-semibold text-ink-700">Demo mode: log in as <b>{DEMO_ADMIN.email}</b> / <b>{DEMO_ADMIN.password}</b>, or promote any account in Customers.</p>}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/" className="btn-outline">Back to store</Link>
          <button onClick={onLogout} className="btn-dark">Log in as someone else</button>
        </div>
      </div>
    </div>
  )
}

export default function AdminApp() {
  const { user, ready, authed, logout } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [tab, setTab] = useState('dashboard')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Every admin request goes through the customer login; the server re-checks the admin role each time.
  const api = useCallback((action, payload = {}) => authed(action, payload), [authed])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await api('adminData'))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.title = 'Admin | BARQ'
  }, [])

  const ctx = useMemo(() => ({ api, data, setData, reload: load, tab, setTab }), [api, data, load, tab])

  if (!ready) return <div className="grid min-h-screen place-items-center bg-ink-900 text-brand-300"><Spinner className="h-8 w-8" /></div>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (!isAdmin) return <NoAccess user={user} onLogout={logout} />

  const newOrders = data?.orders.filter((o) => o.status === 'New').length || 0
  const newReqs = data?.requests.filter((o) => o.status === 'New').length || 0
  const accepted = data?.requests.filter((o) => o.status === 'Accepted').length || 0
  const badge = { orders: newOrders, requests: newReqs + accepted }

  return (
    <AdminCtx.Provider value={ctx}>
      <div className="min-h-screen bg-ink-50 lg:flex">
        {/* sidebar (desktop) */}
        <aside className="hidden w-64 shrink-0 flex-col bg-ink-900 lg:flex">
          <div className="sticky top-0 flex h-screen flex-col">
            <div className="px-5 py-6"><img src="/images/logo.png" alt="BARQ" className="h-9" /><p className="mt-2 text-[11px] font-bold uppercase tracking-widest text-ink-400">Admin panel</p></div>
            <nav className="flex-1 space-y-1 px-3">
              {TABS.map(([k, l, I]) => (
                <button key={k} onClick={() => setTab(k)} className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition ${tab === k ? 'bg-bolt text-ink-900' : 'text-ink-300 hover:bg-white/10 hover:text-white'}`}>
                  <I className="h-4 w-4" /> {l}
                  {badge[k] > 0 && <span className={`ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-extrabold ${tab === k ? 'bg-ink-900 text-bolt' : 'bg-bolt text-ink-900'}`}>{badge[k]}</span>}
                </button>
              ))}
            </nav>
            <div className="space-y-1 border-t border-white/10 p-3">
              <p className="truncate px-3.5 pb-1 text-xs text-ink-400">{user.name} · admin</p>
              <Link to="/" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink-300 hover:bg-white/10 hover:text-white"><ExternalLink className="h-4 w-4" /> View store</Link>
              <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink-300 hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /> Log out</button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* top bar (mobile) */}
          <header className="sticky top-0 z-30 bg-ink-900 lg:hidden">
            <div className="flex items-center justify-between px-4 py-3">
              <img src="/images/logo.png" alt="BARQ" className="h-8" />
              <div className="flex items-center gap-1 text-white">
                <Link to="/" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10" aria-label="View store"><ExternalLink className="h-5 w-5" /></Link>
                <button onClick={logout} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10" aria-label="Log out"><LogOut className="h-5 w-5" /></button>
              </div>
            </div>
            <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3">
              {TABS.map(([k, l, I]) => (
                <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold ${tab === k ? 'bg-bolt text-ink-900' : 'bg-white/10 text-white'}`}>
                  <I className="h-3.5 w-3.5" /> {l}
                  {badge[k] > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-ink-900 px-1 text-[10px] text-bolt">{badge[k]}</span>}
                </button>
              ))}
            </nav>
          </header>

          <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
            {DEMO && (
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-bolt/60 bg-bolt/15 p-4 text-sm">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-ink-700" />
                <p><b>Demo mode.</b> Changes are saved in this browser only. Connect your Google Sheet (see <code className="rounded bg-white/70 px-1">SETUP.md</code>) to save products for everyone.</p>
              </div>
            )}
            {error && (
              <div className="mb-5 flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700"><AlertTriangle className="h-5 w-5 shrink-0" /> {error}
                <button onClick={load} className="btn-outline btn-sm ml-auto">Retry</button></div>
            )}
            {!data && loading ? (
              <div className="grid h-64 place-items-center text-ink-400"><Spinner className="h-8 w-8" /></div>
            ) : data ? (
              <>
                <div className="mb-5 flex items-center justify-between">
                  <h1 className="text-2xl font-extrabold tracking-tight">{TABS.find((t) => t[0] === tab)[1]}</h1>
                  <button onClick={load} disabled={loading} className="btn-outline btn-sm"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
                </div>
                {tab === 'dashboard' && <Dashboard />}
                {tab === 'products' && <ProductsAdmin />}
                {tab === 'orders' && <OrdersAdmin />}
                {tab === 'requests' && <RequestsAdmin />}
                {tab === 'customers' && <CustomersAdmin />}
                {tab === 'settings' && <SettingsAdmin />}
              </>
            ) : null}
          </main>
        </div>
      </div>
    </AdminCtx.Provider>
  )
}
