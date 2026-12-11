// Everything the admin can change from  Admin ▸ Website  lives in one JSON "siteConfig".
// This file holds the defaults and merges whatever the admin saved on top of them.
import { EMIRATES } from './config'

export const THEMES = {
  barq: { label: 'BARQ teal & yellow', swatch: ['#3a9ca4', '#ffc21a'], vars: {} },
  ocean: {
    label: 'Ocean blue', swatch: ['#2563eb', '#fbbf24'],
    vars: { '--color-brand-50': '#eff6ff', '--color-brand-100': '#dbeafe', '--color-brand-200': '#bfdbfe', '--color-brand-300': '#93c5fd', '--color-brand-400': '#60a5fa', '--color-brand-500': '#3b82f6', '--color-brand-600': '#2563eb', '--color-brand-700': '#1d4ed8', '--color-bolt': '#fbbf24', '--color-bolt-dark': '#f59e0b' },
  },
  emerald: {
    label: 'Fresh green', swatch: ['#059669', '#fcd34d'],
    vars: { '--color-brand-50': '#ecfdf5', '--color-brand-100': '#d1fae5', '--color-brand-200': '#a7f3d0', '--color-brand-300': '#6ee7b7', '--color-brand-400': '#34d399', '--color-brand-500': '#10b981', '--color-brand-600': '#059669', '--color-brand-700': '#047857', '--color-bolt': '#fcd34d', '--color-bolt-dark': '#fbbf24' },
  },
  royal: {
    label: 'Royal purple', swatch: ['#7c3aed', '#f9a8d4'],
    vars: { '--color-brand-50': '#f5f3ff', '--color-brand-100': '#ede9fe', '--color-brand-200': '#ddd6fe', '--color-brand-300': '#c4b5fd', '--color-brand-400': '#a78bfa', '--color-brand-500': '#8b5cf6', '--color-brand-600': '#7c3aed', '--color-brand-700': '#6d28d9', '--color-bolt': '#f9a8d4', '--color-bolt-dark': '#f472b6' },
  },
  crimson: {
    label: 'Crimson red', swatch: ['#dc2626', '#fde047'],
    vars: { '--color-brand-50': '#fef2f2', '--color-brand-100': '#fee2e2', '--color-brand-200': '#fecaca', '--color-brand-300': '#fca5a5', '--color-brand-400': '#f87171', '--color-brand-500': '#ef4444', '--color-brand-600': '#dc2626', '--color-brand-700': '#b91c1c', '--color-bolt': '#fde047', '--color-bolt-dark': '#facc15' },
  },
  mono: {
    label: 'Clean black & white', swatch: ['#374151', '#e5e7eb'],
    vars: { '--color-brand-50': '#f9fafb', '--color-brand-100': '#f3f4f6', '--color-brand-200': '#e5e7eb', '--color-brand-300': '#d1d5db', '--color-brand-400': '#9ca3af', '--color-brand-500': '#4b5563', '--color-brand-600': '#374151', '--color-brand-700': '#1f2937', '--color-bolt': '#e5e7eb', '--color-bolt-dark': '#d1d5db' },
  },
}

export const DEFAULT_BANNERS = [
  { image: '/images/hero-blue-wide.jpg', mobile: '/images/hero-blue-square.jpg', link: '/shop?category=iPhones', alt: { en: 'Switch Fast – get your iPhone at the best price', ar: '' } },
  { image: '/images/hero-blue-store.jpg', mobile: '/images/promo-dark-1.jpg', link: '/shop', alt: { en: 'Latest to oldest iPhones, always competitive', ar: '' } },
  { image: '/images/sell-dark-wide.jpg', mobile: '/images/promo-light-1.jpg', link: '/sell', alt: { en: 'Buy and sell iPhones – get the best deals', ar: '' } },
]
export const DEFAULT_PROMOS = [
  { image: '/images/promo-dark-2.jpg', mobile: '', link: '/shop', alt: { en: 'Buy iPhones – best deals anytime, anywhere', ar: '' } },
  { image: '/images/promo-light-2.jpg', mobile: '', link: '/sell', alt: { en: 'Sell your iPhone – smart deals for a smarter you', ar: '' } },
]

export const DEFAULT_FAQS = [
  { q: { en: 'Are your devices tested?' }, a: { en: 'Yes. Every pre-owned device is inspected and tested before it is listed, and the condition grade shown on the product page reflects what you will receive.' } },
  { q: { en: 'Do you offer a warranty?' }, a: { en: 'Warranty details are listed on each product page. New devices carry the manufacturer warranty and pre-owned devices come with Barq store warranty.' } },
  { q: { en: 'How fast is delivery?' }, a: { en: 'We offer super fast delivery across the UAE – same-day in Dubai and Sharjah where possible and 1–2 working days for other emirates.' } },
  { q: { en: 'Can I sell or trade in my old device?' }, a: { en: 'Yes! Use the Sell / Trade-in page to get an estimated price online for a phone, iPad, laptop, PlayStation and more, then choose a home visit or bring the device to our shop – we inspect it and pay or upgrade you right there.' } },
  { q: { en: 'What payment methods do you accept?' }, a: { en: 'You can pay by cash on delivery or pay in store when you collect your order.' } },
]

/** Editable website texts. key → English default (Arabic default comes from the translation table). */
export const TEXT_DEFAULTS = {
  usp1t: { g: 'Home – highlights', label: 'Highlight 1 – title', en: 'Latest to oldest iPhones' },
  usp1d: { g: 'Home – highlights', label: 'Highlight 1 – text', en: 'Every model, every budget' },
  usp2t: { g: 'Home – highlights', label: 'Highlight 2 – title', en: 'Competitive prices' },
  usp2d: { g: 'Home – highlights', label: 'Highlight 2 – text', en: 'Best deals in the UAE' },
  usp3t: { g: 'Home – highlights', label: 'Highlight 3 – title', en: 'Super fast service' },
  usp3d: { g: 'Home – highlights', label: 'Highlight 3 – text', en: 'Same-day delivery available' },
  usp4t: { g: 'Home – highlights', label: 'Highlight 4 – title', en: 'Trusted & reliable' },
  usp4d: { g: 'Home – highlights', label: 'Highlight 4 – text', en: 'Tested devices + warranty' },
  catTitle: { g: 'Home – sections', label: 'Categories heading', en: 'Shop by category' },
  catSub: { g: 'Home – sections', label: 'Categories sub-heading', en: 'Phones, tablets, watches, accessories & more' },
  featTitle: { g: 'Home – sections', label: 'Featured heading', en: 'Featured picks' },
  featSub: { g: 'Home – sections', label: 'Featured sub-heading', en: 'Hand-picked devices our customers love' },
  dealsTitle: { g: 'Home – sections', label: 'Deals heading', en: 'Biggest price drops' },
  newTitle: { g: 'Home – sections', label: 'New arrivals heading', en: 'New arrivals' },
  newSub: { g: 'Home – sections', label: 'New arrivals sub-heading', en: 'Fresh stock, just landed' },
  sellBandTitle: { g: 'Home – sell band', label: 'Sell band heading', en: 'Sell or trade-in your device in minutes' },
  sellBandSub: { g: 'Home – sell band', label: 'Sell band text', en: 'Got an old phone, iPad, laptop or PlayStation? Get an instant estimate online, then we visit you or you visit our shop.' },
  step1t: { g: 'Home – sell band', label: 'Step 1 – title', en: 'Tell us about your device' },
  step1d: { g: 'Home – sell band', label: 'Step 1 – text', en: 'Share the model, storage and condition and add a few photos.' },
  step2t: { g: 'Home – sell band', label: 'Step 2 – title', en: 'Get an estimated price' },
  step2d: { g: 'Home – sell band', label: 'Step 2 – text', en: 'We review your details and send you an estimated offer – quickly.' },
  step3t: { g: 'Home – sell band', label: 'Step 3 – title', en: 'Visit our shop' },
  step3d: { g: 'Home – sell band', label: 'Step 3 – text', en: 'Bring your device in. We inspect it, confirm the final price and pay you on the spot.' },
  visitTitle: { g: 'Home – visit us', label: 'Visit-us heading', en: 'Come see us, or message us anytime' },
  faqTitle: { g: 'Home – FAQ', label: 'FAQ heading', en: 'Frequently asked questions' },
  sellHeroTitle: { g: 'Sell page', label: 'Heading', en: 'Sell or trade-in your device' },
  sellHeroSub: { g: 'Sell page', label: 'Intro text', en: 'Fill in the form and get an estimated price from the BARQ team. Then choose: our team visits you at home to inspect the device, or you bring it to our shop.', multi: true },
  sellVisitNote: { g: 'Sell page', label: 'Shop-visit notice', en: 'The estimate is based on the details you give – the final price is confirmed after we inspect your device, at your door or in our shop.', multi: true },
  sellHomeNote: { g: 'Sell page', label: 'Home-visit notice', en: 'A BARQ team member comes to your door, inspects the device and pays you the final price according to its physical condition.', multi: true },
  aboutIntro: { g: 'About page', label: 'About text', en: 'BARQ is a UAE mobile store built around one idea: switching phones should be fast, fair and stress-free. We help customers buy, sell and upgrade iPhones and smart devices – from the latest models to the oldest – at competitive prices, with service you can trust.', multi: true },
  footerAbout: { g: 'Footer', label: 'Footer text', en: 'Buy, sell and upgrade iPhones and smart devices at the best prices in the UAE.', multi: true },
  contactIntro: { g: 'Contact page', label: 'Intro text', en: 'Questions about a device, an order or a trade-in? We reply fast.' },
}

const f = (id, type, en, extra = {}) => ({ id, builtin: true, type, label: { en, ar: '' }, required: false, visible: true, ...extra })
const opts = (arr) => arr.map((en) => ({ en, ar: '' }))

export const FORM_DEFAULTS = {
  order: [
    f('name', 'text', 'Full name', { required: true, locked: true, ph: 'e.g. Ahmed Al Mansoori' }),
    f('phone', 'tel', 'Phone / WhatsApp', { required: true, locked: true, ph: '+971 50 123 4567' }),
    f('email', 'email', 'Email', { wide: true, ph: 'you@example.com' }),
    f('emirate', 'select', 'Emirate', { required: true, delivery: true, options: opts(EMIRATES) }),
    f('address', 'textarea', 'Delivery address', { required: true, delivery: true, ph: 'Building, street, area, landmark' }),
    f('notes', 'textarea', 'Order notes', { ph: 'Anything we should know?' }),
  ],
  contact: [
    f('name', 'text', 'Name', { required: true, locked: true }),
    f('phone', 'tel', 'Phone / WhatsApp', { required: true, locked: true }),
    f('message', 'textarea', 'Message', { required: true }),
  ],
}

/* ---- Sell / trade-in: one form per item category ---- */
const sName = () => f('name', 'text', 'Your name', { required: true, locked: true })
const sPhone = () => f('phone', 'tel', 'Phone / WhatsApp', { required: true, locked: true, ph: '+971 50 123 4567' })
const sMsg = () => f('message', 'textarea', 'Anything else? (optional)', { ph: 'Faults, repairs, iCloud status, upgrade device you want…' })
const sDevice = (ph, label = 'Brand & model') => f('device', 'text', label, { required: true, wide: true, ph })
const sStorage = () => f('storage', 'select', 'Storage (optional)', { options: opts(['16GB', '32GB', '64GB', '128GB', '256GB', '512GB', '1TB', '2TB']) })
const sBattery = (label = 'Battery health % (optional)') => f('battery', 'number', label, { ph: 'e.g. 89' })
const sCond = () => f('condition', 'choice', 'Condition', { required: true, def: 'Good', options: opts(['Like New', 'Good', 'Fair', 'Damaged']) })
const sPrice = () => f('expected', 'number', 'Expected price (AED, optional)', { ph: 'e.g. 2000' })
const sPhotos = () => f('photos', 'photos', 'Photos of your device (front, back, screen)', { max: 4 })
const sBox = () => f('box', 'checkbox', 'Original box')

export const DEFAULT_SELL_CATEGORIES = [
  { id: 'phone', name: { en: 'Mobile phone', ar: '' }, form: [
    sDevice('e.g. iPhone 14 Pro Max, Samsung Galaxy S23'), sStorage(), sBattery('Battery health % (optional)'), sCond(), sPrice(), sPhotos(), sBox(),
    f('charger', 'checkbox', 'Charger / cable'), sName(), sPhone(), sMsg()] },
  { id: 'tablet', name: { en: 'Tablet / iPad', ar: '' }, form: [
    sDevice('e.g. iPad Pro 11, iPad Air, Galaxy Tab S9'), sStorage(),
    f('connectivity', 'choice', 'Connectivity', { def: 'Wi-Fi only', options: opts(['Wi-Fi only', 'Wi-Fi + Cellular']) }),
    sBattery(), sCond(), sPrice(), sPhotos(), sBox(), f('charger', 'checkbox', 'Charger / cable'), sName(), sPhone(), sMsg()] },
  { id: 'laptop', name: { en: 'Laptop', ar: '' }, form: [
    sDevice('e.g. MacBook Air M2, Dell XPS 13, HP Pavilion'),
    f('cpu', 'text', 'Processor (optional)', { ph: 'e.g. Apple M2, Core i7' }),
    f('ram', 'select', 'RAM (optional)', { options: opts(['4GB', '8GB', '16GB', '32GB', '64GB']) }),
    sStorage(), sBattery(), sCond(), sPrice(), sPhotos(), sBox(), f('charger', 'checkbox', 'Original charger'), sName(), sPhone(), sMsg()] },
  { id: 'console', name: { en: 'Gaming console (PS / Xbox)', ar: '' }, form: [
    sDevice('e.g. PlayStation 5, Xbox Series X, Nintendo Switch'),
    f('edition', 'choice', 'Edition', { options: opts(['Disc', 'Digital']) }),
    sStorage(),
    f('controllers', 'number', 'Number of controllers', { ph: 'e.g. 2' }),
    sCond(), sPrice(), sPhotos(), sBox(), f('charger', 'checkbox', 'Cables & power adapter'), sName(), sPhone(), sMsg()] },
  { id: 'watch', name: { en: 'Smart watch', ar: '' }, form: [
    sDevice('e.g. Apple Watch Series 9, Galaxy Watch 6'),
    f('size', 'text', 'Size / strap (optional)', { ph: 'e.g. 45mm, sport band' }),
    sBattery(), sCond(), sPrice(), sPhotos(), sBox(), f('charger', 'checkbox', 'Charger / cable'), sName(), sPhone(), sMsg()] },
  { id: 'other', name: { en: 'Other', ar: '' }, form: [
    sDevice('e.g. camera, drone, headphones, TV', 'Item name & model'), sCond(), sPrice(), sPhotos(), sBox(), sName(), sPhone(), sMsg()] },
]
/** Starting form for a category the admin adds. */
export const NEW_CATEGORY_FORM = () => [
  sDevice('e.g. brand and model', 'Item name & model'), sStorage(), sCond(), sPrice(), sPhotos(), sBox(), sName(), sPhone(), sMsg(),
]

export const FIELD_TYPES = [
  ['text', 'Short text'], ['textarea', 'Long text'], ['number', 'Number'], ['tel', 'Phone'], ['email', 'Email'],
  ['select', 'Dropdown'], ['choice', 'Choice buttons'], ['checkbox', 'Yes / No tick box'],
]

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const str = (v) => (typeof v === 'string' ? v : '')
const safeLink = (v) => (/^(\/(?!\/)|https:\/\/)/.test(str(v)) ? str(v) : '')
const safeImg = (v) => (/^(\/(?!\/)|https?:\/\/)/.test(str(v)) ? str(v) : '')

function mergeBanners(list, defaults) {
  if (!Array.isArray(list)) return defaults
  return list
    .map((b) => ({ image: safeImg(obj(b).image), mobile: safeImg(obj(b).mobile), link: safeLink(obj(b).link), alt: { en: str(obj(obj(b).alt).en), ar: str(obj(obj(b).alt).ar) } }))
    .filter((b) => b.image)
}

function mergeFields(saved, defaults) {
  if (!Array.isArray(saved)) return defaults
  const byId = Object.fromEntries(defaults.map((d) => [d.id, d]))
  const seen = new Set()
  const out = []
  saved.forEach((s) => {
    s = obj(s)
    const id = str(s.id).slice(0, 40)
    if (!id || seen.has(id)) return
    seen.add(id)
    const d = byId[id]
    const label = { en: str(obj(s.label).en) || d?.label.en || '', ar: str(obj(s.label).ar) }
    if (!label.en && !label.ar) return
    const options = Array.isArray(s.options) ? s.options.map((o) => ({ en: str(obj(o).en), ar: str(obj(o).ar) })).filter((o) => o.en || o.ar) : d?.options
    out.push({
      ...(d || {}),
      id, builtin: !!d, label, options,
      type: d ? d.type : FIELD_TYPES.some(([k]) => k === s.type) ? s.type : 'text',
      locked: !!d?.locked,
      required: d?.locked ? true : !!s.required,
      visible: d?.locked ? true : s.visible !== false,
      ph: d?.ph,
    })
  })
  defaults.forEach((d) => { if (!seen.has(d.id)) { if (d.auto) out.unshift({ ...d }); else out.push({ ...d, visible: false }) } }) // new built-ins added later start hidden (except ones marked auto)
  return out
}

export const DEFAULT_CITIES = [
  { en: 'Dubai', ar: 'دبي' }, { en: 'Abu Dhabi', ar: 'أبوظبي' }, { en: 'Sharjah', ar: 'الشارقة' }, { en: 'Ajman', ar: 'عجمان' },
  { en: 'Umm Al Quwain', ar: 'أم القيوين' }, { en: 'Ras Al Khaimah', ar: 'رأس الخيمة' }, { en: 'Fujairah', ar: 'الفجيرة' }, { en: 'Al Ain', ar: 'العين' },
]

export const DEFAULT_SLOTS = [
  { en: '10:00 AM – 12:00 PM', ar: '10:00 ص – 12:00 م' }, { en: '12:00 PM – 2:00 PM', ar: '12:00 م – 2:00 م' }, { en: '2:00 PM – 4:00 PM', ar: '2:00 م – 4:00 م' },
  { en: '4:00 PM – 6:00 PM', ar: '4:00 م – 6:00 م' }, { en: '6:00 PM – 8:00 PM', ar: '6:00 م – 8:00 م' },
]

function mergeCities(list, fallback = DEFAULT_CITIES) {
  if (!Array.isArray(list)) return fallback
  const seen = new Set()
  return list
    .map((c) => ({ en: str(obj(c).en).trim(), ar: str(obj(c).ar).trim() }))
    .filter((c) => (c.en || c.ar) && !seen.has((c.en || c.ar).toLowerCase()) && seen.add((c.en || c.ar).toLowerCase()))
}

function mergeCategories(saved, legacySell) {
  const defaults = () => DEFAULT_SELL_CATEGORIES.map((c) => ({
    id: c.id, builtin: true, name: { ...c.name },
    form: Array.isArray(legacySell) ? mergeFields(legacySell.filter((x) => obj(x).id !== 'category'), c.form) : structuredClone(c.form),
  }))
  if (!Array.isArray(saved) || !saved.length) return defaults()
  const seen = new Set()
  const out = []
  saved.forEach((raw) => {
    const s = obj(raw)
    const id = str(s.id).replace(/[^\w-]/g, '').slice(0, 30)
    const d = DEFAULT_SELL_CATEGORIES.find((x) => x.id === id)
    const name = { en: str(obj(s.name).en).trim().slice(0, 40) || d?.name.en || '', ar: str(obj(s.name).ar).trim().slice(0, 60) }
    if (!id || seen.has(id) || !name.en) return
    seen.add(id)
    out.push({ id, builtin: !!d, name, form: mergeFields(s.form, d ? d.form : NEW_CATEGORY_FORM()) })
  })
  return out.length ? out : defaults()
}

export function mergeConfig(raw) {
  const c = obj(raw)
  const forms = obj(c.forms)
  return {
    banners: mergeBanners(c.banners, DEFAULT_BANNERS),
    promos: mergeBanners(c.promos, DEFAULT_PROMOS).slice(0, 2),
    texts: obj(c.texts),
    faqs: Array.isArray(c.faqs) && c.faqs.length
      ? c.faqs.map((x) => ({ q: { en: str(obj(obj(x).q).en), ar: str(obj(obj(x).q).ar) }, a: { en: str(obj(obj(x).a).en), ar: str(obj(obj(x).a).ar) } })).filter((x) => x.q.en && x.a.en)
      : DEFAULT_FAQS.map((x) => ({ q: { en: x.q.en, ar: '' }, a: { en: x.a.en, ar: '' } })),
    forms: {
      order: mergeFields(forms.order, FORM_DEFAULTS.order),
      contact: mergeFields(forms.contact, FORM_DEFAULTS.contact),
    },
    sellCategories: mergeCategories(c.sellCategories, forms.sell),
    cities: mergeCities(c.cities),
    slots: mergeCities(c.slots, DEFAULT_SLOTS),
    visitDays: Math.min(30, Math.max(1, Math.floor(Number(c.visitDays)) || 7)),
    theme: THEMES[c.theme] ? c.theme : 'barq',
  }
}

export const DEFAULT_CONFIG = mergeConfig({})
