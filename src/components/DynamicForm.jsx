import { useState } from 'react'
import { Camera, X } from 'lucide-react'
import { Field } from './ui'
import { compressImage } from '../lib/api'
import { digits } from '../lib/format'

/** A field is shown unless it is hidden by the admin or is delivery-only on a pick-up order. */
export const isShown = (f, ctx = {}) => f.visible !== false && !(f.delivery && ctx.pickup)

export function initialValues(fields) {
  const v = {}
  fields.forEach((f) => { v[f.id] = f.type === 'checkbox' ? false : f.type === 'photos' ? [] : f.def ?? '' })
  return v
}

/** Returns { fieldId: message } for every invalid visible field. */
export function validate(fields, values, t, ctx = {}) {
  const er = {}
  fields.filter((f) => isShown(f, ctx)).forEach((f) => {
    const v = values[f.id]
    const txt = typeof v === 'string' ? v.trim() : v
    const empty = f.type === 'photos' ? !txt?.length : f.type === 'checkbox' ? !txt : !txt
    if (f.required && empty) {
      er[f.id] = f.type === 'photos' ? t('Please add at least one photo') : f.id === 'name' ? t('Please enter your name') : f.id === 'phone' ? t('Enter a valid phone number') : t('This field is required')
      return
    }
    if (empty) return
    if (f.id === 'name' && txt.length < 2) er[f.id] = t('Please enter your name')
    else if (f.type === 'tel' && (digits(txt).length < 9 || digits(txt).length > 15)) er[f.id] = t('Enter a valid phone number')
    else if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(txt)) er[f.id] = t('Enter a valid email')
    else if (f.type === 'number' && !(Number(txt) >= 0)) er[f.id] = t('Enter a valid number')
    else if (f.id === 'address' && txt.length < 6) er[f.id] = t('Please enter your delivery address')
    else if (f.id === 'message' && txt.length < 5) er[f.id] = t('Please write a short message')
  })
  return er
}

/** Splits answers into the columns the sheet knows about and "extra" label/value pairs for admin-made fields. */
export function collect(fields, values, coreIds, ctx = {}) {
  const core = {}
  const extra = []
  fields.filter((f) => isShown(f, ctx)).forEach((f) => {
    const v = values[f.id]
    if (f.type === 'photos') return
    const out = f.type === 'checkbox' ? (v ? 'Yes' : '') : typeof v === 'string' ? v.trim() : v
    if (coreIds.includes(f.id)) core[f.id] = out
    else if (out) extra.push({ k: (f.label.en || f.label.ar).slice(0, 80), v: String(out).slice(0, 500) })
  })
  return { core, extra }
}

export default function DynamicForm({ fields, values, errors, onChange, lang, t, ctx = {} }) {
  const label = (f) => (lang === 'ar' ? f.label.ar || t(f.label.en) : f.label.en) + (f.required && f.type !== 'checkbox' ? ' *' : '')
  const optLabel = (o) => (lang === 'ar' ? o.ar || t(o.en) : o.en)
  const ph = (f) => (f.ph ? t(f.ph) : undefined)
  const shown = fields.filter((f) => isShown(f, ctx))
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {shown.map((f) => {
        const v = values[f.id] ?? (f.type === 'checkbox' ? false : f.type === 'photos' ? [] : f.def ?? '')
        const err = errors[f.id]
        const set = (x) => onChange(f.id, x)
        const span = f.type === 'textarea' || f.type === 'choice' || f.type === 'photos' || f.wide ? 'sm:col-span-2' : ''
        let body
        if (f.type === 'textarea') body = <Field label={label(f)} error={err}><textarea className="input min-h-20" value={v} onChange={(e) => set(e.target.value)} placeholder={ph(f)} /></Field>
        else if (f.type === 'select') body = <Field label={label(f)} error={err}><select className="input" value={v} onChange={(e) => set(e.target.value)}>{!f.def && !f.required && <option value="" />}{(f.options || []).map((o) => <option key={o.en} value={o.en}>{optLabel(o)}</option>)}</select></Field>
        else if (f.type === 'choice') {
          body = (
            <div>
              <span className="label">{label(f)}</span>
              <div className="flex flex-wrap gap-2">
                {(f.options || []).map((o) => (
                  <button type="button" key={o.en} onClick={() => set(v === o.en && !f.required ? '' : o.en)} aria-pressed={v === o.en} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition ${v === o.en ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>{optLabel(o)}</button>
                ))}
              </div>
              {err && <span role="alert" className="mt-1 block text-xs font-semibold text-red-600">{err}</span>}
            </div>
          )
        } else if (f.type === 'checkbox') body = <label className="flex h-full cursor-pointer items-center gap-2.5 py-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-brand-600" checked={!!v} onChange={(e) => set(e.target.checked)} /> {label(f)}</label>
        else if (f.type === 'photos') body = <Photos label={label(f)} max={f.max || 4} value={v} onChange={set} error={err} t={t} />
        else {
          const type = f.type === 'number' ? 'number' : f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : 'text'
          body = <Field label={label(f)} error={err}><input className="input" type={type} inputMode={f.type === 'number' ? 'numeric' : f.type === 'tel' ? 'tel' : undefined} min={f.type === 'number' ? 0 : undefined} autoComplete={{ name: 'name', phone: 'tel', email: 'email' }[f.id]} value={v} onChange={(e) => set(e.target.value)} placeholder={ph(f)} dir={f.type === 'tel' || f.type === 'email' ? 'ltr' : undefined} /></Field>
        }
        return <div key={f.id} className={span}>{body}</div>
      })}
    </div>
  )
}

function Photos({ label, max, value, onChange, error, t }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const add = async (e) => {
    const files = [...(e.target.files || [])].slice(0, max - value.length)
    e.target.value = ''
    if (!files.length) return
    setBusy(true)
    setMsg('')
    try {
      const imgs = []
      for (const f of files) {
        if (!/^image\//.test(f.type)) { setMsg(t('Only image files can be added.')); continue }
        imgs.push(await compressImage(f, 1000, 0.7))
      }
      onChange([...value, ...imgs].slice(0, max))
    } catch (x) {
      setMsg(x.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={i} className="relative h-24 w-24 overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
            <img src={src} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink-900/80 text-white" aria-label={t('Remove photo')}><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {value.length < max && (
          <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink-300 text-center text-xs font-bold text-ink-500 transition hover:border-brand-400 hover:text-brand-600">
            <span><Camera className="mx-auto mb-1 h-5 w-5" />{busy ? t('Adding…') : t('Add photo')}</span>
            <input type="file" accept="image/*" multiple className="sr-only" onChange={add} disabled={busy} />
          </label>
        )}
      </div>
      <p className="mt-1.5 text-xs text-ink-400">{t('Up to {n} photos.', { n: max })}</p>
      {(error || msg) && <span role="alert" className="mt-1 block text-xs font-semibold text-red-600">{error || msg}</span>}
    </div>
  )
}
