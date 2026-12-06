import { useState } from 'react'
import { Check } from 'lucide-react'
import { useAdmin } from './adminContext'
import { Field, Spinner } from '../components/ui'
import { DEFAULT_SETTINGS } from '../lib/config'

const GROUPS = [
  ['Store details', [
    ['storeName', 'Store name'],
    ['tagline', 'Tagline'],
    ['phone', 'Phone number', 'Shown on the website, e.g. +971 50 123 4567'],
    ['whatsapp', 'WhatsApp number', 'Digits only with country code, e.g. 971501234567'],
    ['email', 'Email'],
    ['address', 'Store address', 'Also used for the Google Map on the site'],
    ['hours', 'Opening hours'],
  ]],
  ['Social media', [
    ['instagram', 'Instagram link', 'Full URL, leave empty to hide'],
    ['facebook', 'Facebook link', 'Full URL, leave empty to hide'],
  ]],
  ['Delivery & messages', [
    ['announcement', 'Top announcement bar', 'Leave empty to hide the bar'],
    ['freeDeliveryThreshold', 'Free delivery over (AED)', '0 = never free'],
    ['deliveryFee', 'Delivery fee (AED)'],
    ['deliveryNote', 'Delivery note (product page)'],
    ['warrantyNote', 'Default warranty note'],
  ]],
  ['Arabic versions', [
    ['storeNameAr', 'Store name (Arabic)'],
    ['taglineAr', 'Tagline (Arabic)'],
    ['addressAr', 'Store address (Arabic)'],
    ['hoursAr', 'Opening hours (Arabic)'],
    ['announcementAr', 'Announcement bar (Arabic)'],
    ['deliveryNoteAr', 'Delivery note (Arabic)'],
    ['warrantyNoteAr', 'Default warranty note (Arabic)'],
  ], 'Shown instead of the English text when a visitor switches the website to Arabic. Leave empty to show the English text.'],
]

export default function SettingsAdmin() {
  const { data, api, setData } = useAdmin()
  const [f, setF] = useState({ ...DEFAULT_SETTINGS, ...data.settings })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setErr('')
    setMsg('')
    const wa = String(f.whatsapp || '').replace(/\D/g, '')
    const url = (v) => !v || /^https?:\/\/\S+$/i.test(String(v).trim())
    const problem =
      !String(f.storeName || '').trim() ? 'Store name cannot be empty.'
      : wa.length < 9 || wa.length > 15 ? 'WhatsApp number must be 9–15 digits including the country code, e.g. 971501234567.'
      : !(Number(f.deliveryFee) >= 0) || String(f.deliveryFee).trim() === '' ? 'Delivery fee must be 0 or more.'
      : !(Number(f.freeDeliveryThreshold) >= 0) || String(f.freeDeliveryThreshold).trim() === '' ? 'Free-delivery limit must be 0 or more (0 = never free).'
      : f.email && !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? 'That email address does not look right.'
      : !url(f.instagram) || !url(f.facebook) ? 'Social links must start with https:// (or be left empty).'
      : ''
    if (problem) return setErr(problem)
    setBusy(true)
    try {
      const { settings } = await api('saveSettings', { settings: { ...f, whatsapp: wa } })
      setData((d) => ({ ...d, settings }))
      setMsg('Settings saved. The website updates within a minute.')
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      {GROUPS.map(([title, fields, note]) => (
        <section key={title} className="card p-5 sm:p-6">
          <h2 className="mb-1 text-lg font-extrabold">{title}</h2>
          {note ? <p className="mb-4 text-sm text-ink-500">{note}</p> : <div className="mb-3" />}
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([k, label, hint]) => (
              <div key={k} className={['announcement', 'address', 'hours', 'deliveryNote', 'warrantyNote', 'tagline', 'announcementAr', 'addressAr', 'hoursAr', 'deliveryNoteAr', 'warrantyNoteAr', 'taglineAr'].includes(k) ? 'sm:col-span-2' : ''}>
                <Field label={label} hint={hint}><input className="input" dir={k.endsWith('Ar') ? 'rtl' : undefined} value={f[k] ?? ''} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} /></Field>
              </div>
            ))}
          </div>
        </section>
      ))}
      {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
      {msg && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {msg}</p>}
      <button disabled={busy} className="btn-bolt min-w-40">{busy ? <><Spinner /> Saving…</> : 'Save settings'}</button>
    </form>
  )
}
