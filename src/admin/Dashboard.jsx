import { Package, Users, PackageX, ClipboardList, Repeat, Banknote, Plus, ThumbsUp } from 'lucide-react'
import { useAdmin } from './adminContext'
import { ProductImage } from '../components/ui'
import { fmtDate, money } from '../lib/format'
import { StatusPill } from './OrdersAdmin'

export default function Dashboard() {
  const { data, setTab } = useAdmin()
  const { products, orders, requests } = data
  const users = data.users || []
  const accepted = requests.filter((r) => r.status === 'Accepted')
  const active = products.filter((p) => p.active)
  const out = products.filter((p) => Number(p.stock) <= 0)
  const low = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= 3)
  const newOrders = orders.filter((o) => o.status === 'New')
  const newReqs = requests.filter((o) => o.status === 'New')
  const revenue = orders.filter((o) => o.status === 'Delivered').reduce((s, o) => s + Number(o.total || 0), 0)

  const stats = [
    { l: 'Live products', v: active.length, icon: Package, to: 'products', c: 'bg-brand-50 text-brand-600' },
    { l: 'Customers', v: users.length, icon: Users, to: 'customers', c: 'bg-ink-100 text-ink-600' },
    { l: 'Out of stock', v: out.length, icon: PackageX, to: 'products', c: 'bg-red-50 text-red-600' },
    { l: 'New orders', v: newOrders.length, icon: ClipboardList, to: 'orders', c: 'bg-bolt/20 text-amber-700' },
    { l: 'New sell / enquiries', v: newReqs.length, icon: Repeat, to: 'requests', c: 'bg-violet-50 text-violet-600' },
    { l: 'Accepted quotes', v: accepted.length, icon: ThumbsUp, to: 'requests', c: 'bg-emerald-50 text-emerald-600' },
    { l: 'Delivered revenue', v: money(revenue), icon: Banknote, to: 'orders', c: 'bg-emerald-50 text-emerald-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(({ l, v, icon: I, to, c }) => (
          <button key={l} onClick={() => setTab(to)} className="card flex items-center gap-3 p-4 text-left transition hover:border-ink-400 sm:gap-4 sm:p-5">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${c}`}><I className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block truncate text-xl font-extrabold sm:text-2xl">{v}</span><span className="block truncate text-xs font-semibold text-ink-500 sm:text-sm">{l}</span></span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card min-w-0 p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold">Recent orders</h2><button onClick={() => setTab('orders')} className="text-xs font-bold text-brand-600">View all</button></div>
          {orders.length === 0 ? <p className="py-6 text-center text-sm text-ink-400">No orders yet.</p> : (
            <ul className="divide-y divide-ink-100">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0"><p className="truncate font-bold">{o.name}</p><p className="text-xs text-ink-500">{o.id} · {fmtDate(o.createdAt)}</p></div>
                  <div className="shrink-0 text-right"><p className="font-extrabold">{money(o.total)}</p><StatusPill value={o.status} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card min-w-0 p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold">Low stock & sold out</h2><button onClick={() => setTab('products')} className="text-xs font-bold text-brand-600">Manage</button></div>
          {[...out, ...low].length === 0 ? <p className="py-6 text-center text-sm text-ink-400">Everything is well stocked.</p> : (
            <ul className="divide-y divide-ink-100">
              {[...out, ...low].slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <ProductImage product={p} className="h-10 w-10 shrink-0 rounded-lg border border-ink-100" />
                  <p className="min-w-0 flex-1 truncate font-bold">{p.name} <span className="font-medium text-ink-400">{p.storage}</span></p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${Number(p.stock) <= 0 ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'}`}>{Number(p.stock) <= 0 ? 'Sold out' : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <button onClick={() => { setTab('products'); setTimeout(() => window.dispatchEvent(new Event('admin:new-product')), 50) }} className="btn-bolt"><Plus className="h-4 w-4" /> Add a new product</button>
    </div>
  )
}
