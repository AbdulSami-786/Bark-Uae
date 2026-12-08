import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useT } from '../lib/i18n'

const toLatin = (s) => String(s).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))

/**
 * Quantity stepper you can also type into. The value is always kept between 1 and `max`
 * (the stock that is really available); typing more than that snaps back to `max` and shows a hint.
 */
export default function QtyInput({ value, max, onChange, size = 'lg', label = '', hint = true }) {
  const { t } = useT()
  const [text, setText] = useState(String(value))
  const [capped, setCapped] = useState(false)
  const top = Math.max(1, Math.floor(Number(max) || 1))
  const sm = size === 'sm'

  useEffect(() => { setText(String(value)) }, [value])
  useEffect(() => {
    if (!capped) return
    const id = setTimeout(() => setCapped(false), 3500)
    return () => clearTimeout(id)
  }, [capped])

  const commit = (n) => {
    const v = Math.min(top, Math.max(1, n))
    if (n > top) setCapped(true)
    setText(String(v))
    if (v !== value) onChange(v)
  }
  const onType = (raw) => {
    const digits = toLatin(raw).replace(/\D/g, '').slice(0, 4)
    setText(digits)
    if (digits === '') return // let them clear the box while typing
    const n = parseInt(digits, 10)
    if (n > top) commit(n)
    else if (n >= 1 && n !== value) onChange(n)
  }
  const btn = sm ? 'h-8 w-8' : 'h-12 w-11'
  const icon = sm ? 'h-3.5 w-3.5' : 'h-4 w-4'

  return (
    <div>
      <div className={`flex items-center rounded-xl border border-ink-200 bg-white ${sm ? 'rounded-lg' : ''}`}>
        <button type="button" onClick={() => commit(value - 1)} disabled={value <= 1} className={`grid ${btn} place-items-center hover:bg-ink-50 disabled:opacity-30`} aria-label={t('Decrease quantity') + label}><Minus className={icon} /></button>
        <input
          value={text}
          onChange={(e) => onType(e.target.value)}
          onBlur={() => commit(parseInt(text, 10) || 1)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          aria-label={t('Quantity') + label}
          className={`${sm ? 'h-8 w-10 text-sm' : 'h-12 w-14 text-base'} border-0 bg-transparent p-0 text-center font-bold outline-none focus:bg-ink-50`}
        />
        <button type="button" onClick={() => commit(value + 1)} disabled={value >= top} className={`grid ${btn} place-items-center hover:bg-ink-50 disabled:opacity-30`} aria-label={t('Increase quantity') + label}><Plus className={icon} /></button>
      </div>
      {hint && capped && <p role="status" className="mt-1 text-xs font-bold text-orange-600">{t('Only {n} available', { n: top })}</p>}
    </div>
  )
}
