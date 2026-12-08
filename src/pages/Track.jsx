import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PackageSearch } from 'lucide-react'
import { Field, Spinner } from '../components/ui'
import { OrderCard, RequestCard } from '../components/Tracking'
import { useAuth } from '../context/AuthContext'
import { call } from '../lib/api'
import { digits } from '../lib/format'
import { useT } from '../lib/i18n'

/** Guest tracking: reference number (BQ-… or RQ-…) + phone used on the order. */
export default function Track() {
  const [sp] = useSearchParams()
  const { user } = useAuth()
  const { t } = useT()
  const [id, setId] = useState(sp.get('id') || '')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState(null)

  useEffect(() => {
    if (user?.phone && !phone) setPhone(user.phone)
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  const lookup = async (e) => {
    e?.preventDefault()
    setErr('')
    if (!/^(BQ|RQ)-\d{6}$/i.test(id.trim())) return setErr(t('Enter your reference, e.g. BQ-123456 (order) or RQ-123456 (sell request).'))
    if (digits(phone).length < 9) return setErr(t('Enter the phone number you used when ordering.'))
    setBusy(true)
    try {
      setRes(await call('trackLookup', { id: id.trim().toUpperCase(), phone: phone.trim() }))
    } catch (x) {
      setRes(null)
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  const respond = async (r, response, extra = {}) => {
    await call('respondQuote', { id: r.id, response, phone, ...extra })
    await lookup()
  }

  return (
    <div className="container-x py-8 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-brand-300"><PackageSearch className="h-7 w-7" /></span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{t('Track your order')}</h1>
          <p className="mt-2 text-ink-500">{t('Enter your order or sell-request reference and phone number.')} {!user && <>{t('Or')} <Link to="/login" className="font-bold text-brand-600 hover:underline">{t('log in')}</Link> {t('to see everything.')}</>}</p>
        </div>

        <form onSubmit={lookup} noValidate className="card mt-8 grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <Field label={t('Reference')}><input className="input uppercase" value={id} onChange={(e) => setId(e.target.value)} placeholder="BQ-123456" autoCapitalize="characters" /></Field>
          <Field label={t('Phone number')}><input className="input" dir="ltr" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+971 50 123 4567" /></Field>
          {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700 sm:col-span-2">{err}</p>}
          <button disabled={busy} className="btn-bolt sm:col-span-2">{busy ? <><Spinner /> {t('Searching…')}</> : t('Track')}</button>
        </form>

        {res && (
          <div className="mt-6">
            {res.kind === 'order' ? <OrderCard order={res.item} defaultOpen /> : <RequestCard request={res.item} onRespond={respond} defaultOpen />}
          </div>
        )}
      </div>
    </div>
  )
}
