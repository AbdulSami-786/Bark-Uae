import { COLOR_SWATCHES } from './config'

const nf = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 })

let LANG = 'en'
export const setFormatLang = (l) => { LANG = l }
export const getFormatLang = () => LANG

export const money = (n) => (LANG === 'ar' ? `${nf.format(Number(n) || 0)} د.إ` : `AED ${nf.format(Number(n) || 0)}`)
export const discountPct = (p) => (p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0)
export const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
export const digits = (s) => String(s || '').replace(/\D/g, '')

export function waLink(settings, text) {
  const n = digits(settings?.whatsapp)
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export function telLink(settings) {
  return `tel:+${digits(settings?.phone)}`
}

export function fmtDate(v) {
  if (!v) return ''
  const d = new Date(v)
  if (isNaN(d)) return String(v)
  return d.toLocaleString(LANG === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function productUrl(p) {
  return `/product/${p.id}`
}

export function deliveryFor(settings, subtotal) {
  const free = Number(settings.freeDeliveryThreshold) || 0
  const fee = Number(settings.deliveryFee) || 0
  if (subtotal <= 0) return 0
  return free > 0 && subtotal >= free ? 0 : fee
}

export function colorSwatch(name) {
  return COLOR_SWATCHES[String(name || '').toLowerCase().trim()] || null
}
