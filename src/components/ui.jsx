import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Smartphone, Tablet, Watch, Headphones, Laptop, Package, ArrowRight, ImageOff,
} from 'lucide-react'
import { colorSwatch } from '../lib/format'
import { useT } from '../lib/i18n'

export const ICONS = { smartphone: Smartphone, tablet: Tablet, watch: Watch, headphones: Headphones, laptop: Laptop, package: Package }

export function CategoryIcon({ name, className }) {
  const I = ICONS[name] || Package
  return <I className={className} />
}

/** Stylised placeholder used until a real product photo is added. */
function Placeholder({ product }) {
  const gid = 'ph' + useId().replace(/:/g, '')
  const tint = colorSwatch(product?.color) || '#8ecfd3'
  const cat = product?.category || ''
  const isPhone = /phone/i.test(cat)
  const Icon = /tablet/i.test(cat) ? Tablet : /watch/i.test(cat) ? Watch : /laptop/i.test(cat) ? Laptop : /access/i.test(cat) ? Headphones : Package
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-50 to-ink-100">
      {isPhone ? (
        <svg viewBox="0 0 120 200" className="h-[72%] drop-shadow-lg" aria-hidden="true">
          <rect x="14" y="6" width="92" height="188" rx="20" fill={tint} />
          <rect x="14" y="6" width="92" height="188" rx="20" fill={`url(#${gid})`} />
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".35" />
              <stop offset="1" stopColor="#000" stopOpacity=".25" />
            </linearGradient>
          </defs>
          <rect x="24" y="16" width="46" height="46" rx="13" fill="#000" fillOpacity=".28" />
          <circle cx="38" cy="30" r="8" fill="#14161a" /><circle cx="38" cy="30" r="4" fill="#3a3f48" />
          <circle cx="56" cy="30" r="8" fill="#14161a" /><circle cx="56" cy="30" r="4" fill="#3a3f48" />
          <circle cx="47" cy="48" r="8" fill="#14161a" /><circle cx="47" cy="48" r="4" fill="#3a3f48" />
          <circle cx="82" cy="24" r="4" fill="#fff" fillOpacity=".7" />
          <path d="M66 112l-9 14h7l-3 14 11-17h-7l4-11z" fill="#fff" fillOpacity=".55" />
        </svg>
      ) : (
        <Icon className="h-1/2 w-1/2 text-ink-300" strokeWidth={1.2} />
      )}
    </div>
  )
}

export function ProductImage({ product, src, className = '', eager = false }) {
  const [failed, setFailed] = useState(false)
  const url = src ?? product?.images?.[0]
  return (
    <div className={`overflow-hidden bg-ink-50 ${className}`}>
      {url && !failed ? (
        <img
          src={url}
          alt={product?.name || ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <Placeholder product={product} />
      )}
    </div>
  )
}

const CONDITION_STYLE = {
  'Brand New': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Open Box': 'bg-sky-50 text-sky-700 ring-sky-200',
  'Like New': 'bg-brand-50 text-brand-700 ring-brand-200',
  Good: 'bg-amber-50 text-amber-700 ring-amber-200',
  Fair: 'bg-orange-50 text-orange-700 ring-orange-200',
}

export function ConditionBadge({ value, className = '' }) {
  const { t } = useT()
  if (!value) return null
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 sm:px-2.5 ring-inset ${CONDITION_STYLE[value] || 'bg-ink-100 text-ink-700 ring-ink-200'} ${className}`}>
      {t(value)}
    </span>
  )
}

export function SectionHead({ title, sub, to, cta }) {
  const { t } = useT()
  return (
    <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
      <div>
        <h2 className="section-title">{title}</h2>
        {sub && <p className="mt-1 text-sm text-ink-500 sm:text-base">{sub}</p>}
      </div>
      {to && (
        <Link to={to} className="group inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand-600 hover:text-brand-700">
          {cta || t('View all')}
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:rotate-180" />
        </Link>
      )}
    </div>
  )
}

export function Empty({ icon: Icon = ImageOff, title, children, as: Tag = 'h3' }) {
  return (
    <div className="card grid place-items-center px-6 py-14 text-center">
      <Icon className="mb-3 h-10 w-10 text-ink-300" />
      <Tag className="text-lg font-bold">{title}</Tag>
      <div className="mt-1 max-w-sm text-sm text-ink-500">{children}</div>
    </div>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  const { t } = useT()
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-label={t('Loading')} />
}

export function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
    </label>
  )
}

// lucide-react no longer ships brand logos, so these two are inlined.
export const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
)
export const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3z" />
  </svg>
)
