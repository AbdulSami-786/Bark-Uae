import { useMemo, useState } from 'react'
import { Search, Trash2, KeyRound, UserRound, Phone, MessageCircle, Copy, Check, ShieldCheck, ShieldOff } from 'lucide-react'
import { useAdmin } from './adminContext'
import { useAuth } from '../context/AuthContext'
import { Confirm, Modal } from './Modal'
import { Empty } from '../components/ui'
import { digits, fmtDate, money } from '../lib/format'

export default function CustomersAdmin() {
  const { data, setData, api } = useAdmin()
  const { user: me } = useAuth()
  const [roleFor, setRoleFor] = useState(null) // customer being promoted / demoted
  const [q, setQ] = useState('')
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [reset, setReset] = useState(null) // { user, password }
  const [askReset, setAskReset] = useState(null) // customer whose password is about to be reset
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const users = data.users || []

  const stats = useMemo(() => {
    const m = {}
    users.forEach((u) => (m[u.id] = { orders: 0, spent: 0, requests: 0 }))
    data.orders.forEach((o) => { if (m[o.userId]) { m[o.userId].orders++; if (o.status !== 'Cancelled') m[o.userId].spent += Number(o.total) || 0 } })
    data.requests.forEach((r) => { if (m[r.userId]) m[r.userId].requests++ })
    return m
  }, [users, data.orders, data.requests])

  const list = users.filter((u) => !q.trim() || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q.trim().toLowerCase()))

  const doReset = async () => {
    const u = askReset
    setBusy(true)
    setErr('')
    try {
      const { password } = await api('resetUserPassword', { id: u.id })
      setReset({ user: u, password })
    } catch (e) {
      setErr(e.message)
    } finally {
      setAskReset(null)
      setBusy(false)
    }
  }
  const changeRole = async () => {
    setBusy(true)
    setErr('')
    const next = roleFor.role === 'admin' ? 'user' : 'admin'
    try {
      await api('setUserRole', { id: roleFor.id, role: next })
      setData((d) => ({ ...d, users: d.users.map((x) => (x.id === roleFor.id ? { ...x, role: next } : x)) }))
      setRoleFor(null)
    } catch (e) {
      setErr(e.message)
      setRoleFor(null)
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setBusy(true)
    try {
      await api('deleteUser', { id: del.id })
      setData((d) => ({ ...d, users: d.users.filter((x) => x.id !== del.id) }))
      setDel(null)
    } catch (e) {
      setErr(e.message)
      setDel(null)
    } finally {
      setBusy(false)
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reset.password)
    } catch {
      return // clipboard blocked – the password is shown on screen and selectable
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers by name, email or phone…" className="input !pl-10" aria-label="Search customers" />
      </div>
      {err && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
      <p className="mb-3 text-xs font-semibold text-ink-500">{list.length} of {users.length} customers</p>

      {list.length === 0 ? (
        <Empty icon={UserRound} title="No customers yet">Customers who create an account on the website will appear here.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.map((u) => (
            <li key={u.id} className="card flex flex-wrap items-center gap-4 p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink-900 text-lg font-extrabold text-bolt">{u.name.trim()[0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1 basis-56">
                <p className="flex items-center gap-2 truncate font-extrabold">{u.name}{u.role === 'admin' && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold text-bolt"><ShieldCheck className="h-3 w-3" /> Admin</span>}{u.id === me?.id && <span className="text-[10px] font-bold text-ink-400">(you)</span>}</p>
                <p className="truncate text-xs text-ink-500">{u.email} · {u.phone}</p>
                <p className="text-xs text-ink-400">Joined {fmtDate(u.createdAt)}</p>
              </div>
              <div className="flex gap-6 text-center text-xs">
                <div><p className="text-lg font-extrabold">{stats[u.id]?.orders || 0}</p><p className="text-ink-500">Orders</p></div>
                <div><p className="text-lg font-extrabold">{stats[u.id]?.requests || 0}</p><p className="text-ink-500">Requests</p></div>
                <div><p className="text-lg font-extrabold">{money(stats[u.id]?.spent || 0)}</p><p className="text-ink-500">Spent</p></div>
              </div>
              <div className="flex gap-1">
                <a href={`tel:+${digits(u.phone)}`} aria-label="Call" title="Call" className="grid h-9 w-9 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"><Phone className="h-4 w-4" /></a>
                <a href={`https://wa.me/${digits(u.phone)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp" className="grid h-9 w-9 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"><MessageCircle className="h-4 w-4" /></a>
                <button onClick={() => setRoleFor(u)} disabled={u.id === me?.id} aria-label={u.role === 'admin' ? 'Remove admin access' : 'Make admin'} title={u.id === me?.id ? 'This is you' : u.role === 'admin' ? 'Remove admin access' : 'Make admin'} className={`grid h-9 w-9 place-items-center rounded-lg transition disabled:opacity-30 ${u.role === 'admin' ? 'text-emerald-600 hover:bg-red-50 hover:text-red-600' : 'text-ink-600 hover:bg-ink-100'}`}>{u.role === 'admin' ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}</button>
                <button onClick={() => setAskReset(u)} aria-label="Reset password" title="Reset password" className="grid h-9 w-9 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"><KeyRound className="h-4 w-4" /></button>
                <button onClick={() => setDel(u)} aria-label="Delete" title="Delete" className="grid h-9 w-9 place-items-center rounded-lg text-ink-600 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {reset && (
        <Modal title="Temporary password" onClose={() => setReset(null)} footer={<button onClick={() => setReset(null)} className="btn-dark">Done</button>}>
          <p className="text-sm text-ink-600">New password for <b>{reset.user.name}</b>. Send it to the customer – they can change it in their profile.</p>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-ink-900 p-4">
            <code className="flex-1 select-all text-xl font-bold tracking-wider text-bolt">{reset.password}</code>
            <button onClick={copy} className="btn bg-white/10 px-3 py-2 text-white hover:bg-white/20" aria-label="Copy password">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
          </div>
          <a href={`https://wa.me/${digits(reset.user.phone)}?text=${encodeURIComponent(`Hello ${reset.user.name}, your BARQ temporary password is: ${reset.password} – please change it after logging in.`)}`} target="_blank" rel="noreferrer" className="btn-wa mt-4 w-full"><MessageCircle className="h-4 w-4" /> Send via WhatsApp</a>
          <p className="mt-3 text-xs text-ink-400">This is shown only once.</p>
        </Modal>
      )}
      {askReset && (
        <Confirm title="Reset this password?" confirmLabel="Reset password" busy={busy} onClose={() => setAskReset(null)} onConfirm={doReset}>
          {askReset.name}’s current password will stop working immediately. A new temporary password will be shown to you – send it to them, and they can change it in their profile.
        </Confirm>
      )}
      {roleFor && (
        <Confirm
          title={roleFor.role === 'admin' ? 'Remove admin access?' : 'Make this customer an admin?'}
          confirmLabel={roleFor.role === 'admin' ? 'Remove admin' : 'Make admin'}
          busy={busy}
          onClose={() => setRoleFor(null)}
          onConfirm={changeRole}
        >
          {roleFor.role === 'admin'
            ? `${roleFor.name} will no longer be able to open the admin panel.`
            : `${roleFor.name} (${roleFor.email}) will be able to manage products, orders, customers and settings. Only do this for people you trust.`}
        </Confirm>
      )}
      {del && <Confirm title="Delete customer account?" busy={busy} onClose={() => setDel(null)} onConfirm={remove}>{del.name}’s account will be removed. Their past orders stay in your Orders sheet.</Confirm>}
    </div>
  )
}
