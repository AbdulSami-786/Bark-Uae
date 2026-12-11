import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, ImagePlus, Lock, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useAdmin } from './adminContext'
import { Toggle } from './Modal'
import { Spinner } from '../components/ui'
import { compressImage } from '../lib/api'
import { arOf } from '../lib/i18n'
import { DEFAULT_CONFIG, DEFAULT_SELL_CATEGORIES, FIELD_TYPES, FORM_DEFAULTS, NEW_CATEGORY_FORM, mergeConfig, TEXT_DEFAULTS, THEMES } from '../lib/siteConfig'

const SECTIONS = [
  ['banners', 'Banners & images'],
  ['texts', 'Website texts'],
  ['faqs', 'FAQ'],
  ['forms', 'Forms (order · sell categories · contact)'],
  ['cities', 'Home visits'],
  ['look', 'Colour theme'],
]
const move = (list, i, d) => {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const c = [...list]
  ;[c[i], c[j]] = [c[j], c[i]]
  return c
}
// Only what differs from the built-in defaults is saved, which keeps the stored settings small.
const slimField = (f) => {
  const o = { id: f.id, label: f.label, required: !!f.required, visible: f.visible !== false }
  if (!f.builtin) o.type = f.type
  if ((f.type === 'select' || f.type === 'choice') && f.options) o.options = f.options
  if (f.type === 'photos') o.max = f.max || 4
  return o
}
const LINKS = ['/', '/shop', '/shop?category=iPhones', '/shop?category=Android Phones', '/shop?sort=discount', '/sell', '/about', '/contact']

export default function WebsiteAdmin() {
  const { data, api, setData } = useAdmin()
  const [cfg, setCfg] = useState(() => mergeConfig(data.config))
  const [section, setSection] = useState('banners')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [dirty, setDirty] = useState(false)
  const patch = (p) => { setCfg((c) => ({ ...c, ...p })); setDirty(true); setMsg('') }

  const save = async () => {
    setErr('')
    setMsg('')
    const lists = [...Object.entries(cfg.forms), ...cfg.sellCategories.map((c) => [`${c.name.en || 'sell'} category`, c.form])]
    const bad = lists.flatMap(([form, list]) => list.filter((f) => !(f.label.en || '').trim() && !(f.label.ar || '').trim()).map(() => form))
    if (bad.length) return setErr(`A field in the ${bad[0]} form has no label.`)
    const names = cfg.sellCategories.map((c) => (c.name.en || '').trim().toLowerCase())
    if (names.some((n) => !n)) return setErr('Every sell category needs an English name.')
    if (new Set(names).size !== names.length) return setErr('Two sell categories have the same name.')
    setBusy(true)
    try {
      const out = {
        ...cfg,
        forms: Object.fromEntries(Object.entries(cfg.forms).map(([k, l]) => [k, l.map(slimField)])),
        sellCategories: cfg.sellCategories.map((c) => ({ id: c.id, name: { en: c.name.en.trim(), ar: c.name.ar.trim() }, form: c.form.map(slimField) })),
      }
      const res = await api('saveSiteConfig', { config: out })
      setData((d) => ({ ...d, config: res.config }))
      setDirty(false)
      setMsg('Saved. The website shows your changes within a minute.')
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-700">
        Change what visitors see: banners, texts (English and Arabic), the FAQ, the fields of the <b>order</b>, <b>sell</b> and <b>contact</b> forms, and the colour theme. Leave a text empty to use the built-in wording.
      </p>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b border-ink-200" role="tablist">
        {SECTIONS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={section === k} onClick={() => setSection(k)} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold transition ${section === k ? 'border-ink-900 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-900'}`}>{l}</button>
        ))}
      </nav>

      {section === 'banners' && (
        <div className="space-y-8">
          <BannerList title="Home page slider" hint="Big banners at the top of the home page. Best size: 1600 × 600 px (wide) and 1000 × 667 px for phones." list={cfg.banners} onChange={(banners) => patch({ banners })} max={8} api={api} />
          <BannerList title="Two promo tiles" hint="The two pictures under the products (Buy / Sell). Best size: 1200 × 675 px." list={cfg.promos} onChange={(promos) => patch({ promos })} max={2} api={api} noMobile />
        </div>
      )}
      {section === 'texts' && <TextsEditor texts={cfg.texts} onChange={(texts) => patch({ texts })} />}
      {section === 'faqs' && <FaqEditor list={cfg.faqs} onChange={(faqs) => patch({ faqs })} />}
      {section === 'cities' && (
        <div className="space-y-6">
          <ListEditor
            title="Cities for home visits"
            intro="When a customer accepts an estimate and wants your team to come to their door, they choose their city from this list. Add the cities you serve and delete the ones you do not. If the list is empty, the home-visit option is hidden and customers can only visit your shop."
            noun="city" list={cfg.cities} onChange={(cities) => patch({ cities })} phEn="e.g. Dubai" phAr="مثال: دبي"
            emptyNote="No cities – the home-visit option is hidden on the website. Add at least one city to turn it on."
          />
          <ListEditor
            title="Available time slots"
            intro="The customer picks one of these time slots for the visit. Add or delete slots to match when your team is free. If the list is empty, customers only choose a day."
            noun="time slot" list={cfg.slots} onChange={(slots) => patch({ slots })} phEn="e.g. 2:00 PM – 4:00 PM" phAr="مثال: 2:00 م – 4:00 م"
            emptyNote="No time slots – customers will only choose a day."
          />
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Days customers can book</h2>
            <p className="mt-1 text-sm text-ink-500">How many days ahead (starting today) a customer can choose for the home visit.</p>
            <label className="mt-4 flex items-center gap-3"><input type="number" min={1} max={30} className="input !w-28" value={cfg.visitDays} onChange={(e) => patch({ visitDays: Math.min(30, Math.max(1, Math.floor(Number(e.target.value)) || 1)) })} /><span className="text-sm font-semibold text-ink-600">days (1–30)</span></label>
          </section>
        </div>
      )}
      {section === 'forms' && <FormsEditor forms={cfg.forms} categories={cfg.sellCategories} onChange={(forms) => patch({ forms })} onCategories={(sellCategories) => patch({ sellCategories })} />}
      {section === 'look' && (
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-extrabold">Colour theme</h2>
          <p className="mt-1 text-sm text-ink-500">Pick the accent colours used for buttons, highlights and badges across the website.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(THEMES).map(([k, t]) => (
              <button key={k} type="button" onClick={() => patch({ theme: k })} aria-pressed={cfg.theme === k} className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${cfg.theme === k ? 'border-ink-900 bg-ink-50' : 'border-ink-200 hover:border-ink-400'}`}>
                <span className="flex -space-x-2">{t.swatch.map((c) => <span key={c} className="h-9 w-9 rounded-full border-2 border-white shadow" style={{ background: c }} />)}</span>
                <span className="font-bold">{t.label}</span>
                {cfg.theme === k && <Check className="ml-auto h-5 w-5" />}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <button onClick={save} disabled={busy || !dirty} className="btn-bolt min-w-44">{busy ? <><Spinner /> Saving…</> : 'Save website changes'}</button>
        {dirty && !busy && <span className="text-xs font-bold text-orange-600">Unsaved changes</span>}
        {err && <span role="alert" className="text-sm font-semibold text-red-600">{err}</span>}
        {msg && <span role="status" className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> {msg}</span>}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- banners */

function BannerList({ title, hint, list, onChange, max, api, noMobile }) {
  const set = (i, p) => onChange(list.map((b, k) => (k === i ? { ...b, ...p } : b)))
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-extrabold">{title}</h2><p className="mt-1 text-sm text-ink-500">{hint}</p></div>
        <button type="button" disabled={list.length >= max} onClick={() => onChange([...list, { image: '', mobile: '', link: '/shop', alt: { en: '', ar: '' } }])} className="btn-dark btn-sm"><Plus className="h-4 w-4" /> Add</button>
      </div>
      {list.length === 0 && <p className="rounded-xl bg-ink-50 p-4 text-sm text-ink-500">Nothing here – the section is hidden on the website.</p>}
      <div className="space-y-4">
        {list.map((b, i) => (
          <div key={i} className="rounded-2xl border border-ink-200 p-4">
            <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
              <ImageSlot label="Desktop image" url={b.image} onChange={(image) => set(i, { image })} api={api} />
              {!noMobile && <ImageSlot label="Phone image (optional)" url={b.mobile} onChange={(mobile) => set(i, { mobile })} api={api} />}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="block"><span className="label">Opens page</span>
                <input className="input" list="site-links" value={b.link} onChange={(e) => set(i, { link: e.target.value })} placeholder="/shop" />
              </label>
              <label className="block"><span className="label">Description (English)</span><input className="input" value={b.alt.en} onChange={(e) => set(i, { alt: { ...b.alt, en: e.target.value } })} /></label>
              <label className="block"><span className="label">Description (Arabic)</span><input className="input" dir="rtl" value={b.alt.ar} onChange={(e) => set(i, { alt: { ...b.alt, ar: e.target.value } })} /></label>
            </div>
            <div className="mt-3 flex gap-1">
              <button type="button" onClick={() => onChange(move(list, i, -1))} disabled={i === 0} className="btn-outline btn-sm" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(move(list, i, 1))} disabled={i === list.length - 1} className="btn-outline btn-sm" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} className="btn-outline btn-sm ml-auto text-red-600"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          </div>
        ))}
      </div>
      <datalist id="site-links">{LINKS.map((l) => <option key={l} value={l} />)}</datalist>
    </section>
  )
}

function ImageSlot({ label, url, onChange, api }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef(null)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setErr('')
    try {
      const dataUrl = await compressImage(file, 1800, 0.85)
      const { url: u } = await api('uploadImage', { name: 'banner', dataUrl })
      onChange(u)
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-col gap-3 min-[420px]:flex-row">
        <div className="grid h-24 w-full shrink-0 min-[420px]:w-40 place-items-center overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
          {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-ink-300" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input ref={input} type="file" accept="image/*" className="sr-only" onChange={pick} />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="btn-outline btn-sm">{busy ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />} Upload</button>
          <input className="input !py-2 text-xs" value={url} onChange={(e) => onChange(e.target.value)} placeholder="…or paste an image link" />
        </div>
      </div>
      {err && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{err}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ texts */

function TextsEditor({ texts, onChange }) {
  const groups = useMemo(() => {
    const g = {}
    Object.entries(TEXT_DEFAULTS).forEach(([k, v]) => { (g[v.g] ||= []).push([k, v]) })
    return Object.entries(g)
  }, [])
  const set = (k, lang, v) => onChange({ ...texts, [k]: { ...(texts[k] || {}), [lang]: v } })
  return (
    <div className="space-y-5">
      {groups.map(([name, items]) => (
        <section key={name} className="card p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-extrabold">{name}</h2>
          <div className="space-y-5">
            {items.map(([k, d]) => {
              const Tag = d.multi ? 'textarea' : 'input'
              return (
                <div key={k}>
                  <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-ink-600">{d.label}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    <Tag className={`input ${d.multi ? 'min-h-24' : ''}`} value={texts[k]?.en || ''} onChange={(e) => set(k, 'en', e.target.value)} placeholder={d.en} aria-label={`${d.label} (English)`} />
                    <Tag className={`input ${d.multi ? 'min-h-24' : ''}`} dir="rtl" value={texts[k]?.ar || ''} onChange={(e) => set(k, 'ar', e.target.value)} placeholder={arOf(d.en) || d.en} aria-label={`${d.label} (Arabic)`} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function FaqEditor({ list, onChange }) {
  const set = (i, p) => onChange(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Frequently asked questions</h2>
        <button type="button" onClick={() => onChange([...list, { q: { en: '', ar: '' }, a: { en: '', ar: '' } }])} className="btn-dark btn-sm"><Plus className="h-4 w-4" /> Add question</button>
      </div>
      <div className="space-y-4">
        {list.map((x, i) => (
          <div key={i} className="rounded-2xl border border-ink-200 p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block"><span className="label">Question (English)</span><input className="input" value={x.q.en} onChange={(e) => set(i, { q: { ...x.q, en: e.target.value } })} /></label>
              <label className="block"><span className="label">Question (Arabic)</span><input className="input" dir="rtl" value={x.q.ar} onChange={(e) => set(i, { q: { ...x.q, ar: e.target.value } })} /></label>
              <label className="block"><span className="label">Answer (English)</span><textarea className="input min-h-20" value={x.a.en} onChange={(e) => set(i, { a: { ...x.a, en: e.target.value } })} /></label>
              <label className="block"><span className="label">Answer (Arabic)</span><textarea className="input min-h-20" dir="rtl" value={x.a.ar} onChange={(e) => set(i, { a: { ...x.a, ar: e.target.value } })} /></label>
            </div>
            <div className="mt-3 flex gap-1">
              <button type="button" onClick={() => onChange(move(list, i, -1))} disabled={i === 0} className="btn-outline btn-sm" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(move(list, i, 1))} disabled={i === list.length - 1} className="btn-outline btn-sm" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} className="btn-outline btn-sm ml-auto text-red-600"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="rounded-xl bg-ink-50 p-4 text-sm text-ink-500">No questions – the FAQ will fall back to the built-in ones after saving.</p>}
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- cities */

function ListEditor({ title, intro, noun, list, onChange, phEn, phAr, emptyNote }) {
  const [en, setEn] = useState('')
  const [ar, setAr] = useState('')
  const [err, setErr] = useState('')
  const add = (e) => {
    e.preventDefault()
    const name = en.trim() || ar.trim()
    if (!name) return setErr(`Type the ${noun} first.`)
    if (list.some((c) => (c.en || c.ar).toLowerCase() === name.toLowerCase())) return setErr(`This ${noun} is already in the list.`)
    onChange([...list, { en: en.trim(), ar: ar.trim() }])
    setEn('')
    setAr('')
    setErr('')
  }
  const set = (i, p) => onChange(list.map((c, k) => (k === i ? { ...c, ...p } : c)))
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="mt-1 text-sm text-ink-500">{intro}</p>
      <form onSubmit={add} className="mt-5 grid gap-3 rounded-2xl border border-ink-200 bg-ink-50/60 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block"><span className="label">Name (English)</span><input className="input" value={en} onChange={(e) => setEn(e.target.value)} placeholder={phEn} maxLength={40} /></label>
        <label className="block"><span className="label">Name (Arabic)</span><input className="input" dir="rtl" value={ar} onChange={(e) => setAr(e.target.value)} placeholder={phAr} maxLength={40} /></label>
        <button className="btn-dark"><Plus className="h-4 w-4" /> Add {noun}</button>
        {err && <p role="alert" className="text-sm font-semibold text-red-600 sm:col-span-3">{err}</p>}
      </form>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {list.map((c, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl border border-ink-200 p-2.5">
            <input className="input !py-2" value={c.en} onChange={(e) => set(i, { en: e.target.value })} placeholder="English" aria-label={`${noun} in English`} maxLength={40} />
            <input className="input !py-2" dir="rtl" value={c.ar} onChange={(e) => set(i, { ar: e.target.value })} placeholder="العربية" aria-label={`${noun} in Arabic`} maxLength={40} />
            <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-red-600 hover:bg-red-50" aria-label={`Delete ${c.en || c.ar}`}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">{emptyNote}</p>}
      <p className="mt-4 text-xs text-ink-500">Press <b>Save website changes</b> below after adding or deleting. Requests that are already booked are not affected.</p>
    </section>
  )
}

/* ------------------------------------------------------------------ forms */

const FORM_TABS = [['order', 'Order form (checkout)'], ['sell', 'Sell / trade-in forms'], ['contact', 'Contact form']]
const FORM_NOTE = {
  order: 'Customers fill this in at checkout. Name and phone are always needed so you can reach them.',
  sell: 'Customers first choose what they are selling, then fill in that category\'s own form to get an estimated price. Selling itself is done at the door or in your shop.',
  contact: 'The "Send a message" form on the Contact page.',
}

function FormsEditor({ forms, categories, onChange, onCategories }) {
  const [tab, setTab] = useState('order')
  return (
    <section className="card p-5 sm:p-6">
      <nav className="no-scrollbar mb-4 flex gap-2 overflow-x-auto" role="tablist">
        {FORM_TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold ${tab === k ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'}`}>{l}</button>
        ))}
      </nav>
      <p className="mb-5 text-sm text-ink-500">{FORM_NOTE[tab]} Use the arrows to reorder, switch fields off, make them required, or add your own questions.</p>
      {tab === 'sell'
        ? <CategoriesEditor categories={categories} onChange={onCategories} />
        : <FieldsEditor list={forms[tab]} setList={(l) => onChange({ ...forms, [tab]: l })} defaults={FORM_DEFAULTS[tab]} what="form" />}
    </section>
  )
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)

function CategoriesEditor({ categories, onChange }) {
  const [sel, setSel] = useState(categories[0]?.id)
  const [newName, setNewName] = useState('')
  const [from, setFrom] = useState('')
  const idx = Math.max(0, categories.findIndex((c) => c.id === sel))
  const cat = categories[idx]
  const setCat = (p) => onChange(categories.map((c, k) => (k === idx ? { ...c, ...p } : c)))

  const add = () => {
    const name = newName.trim().slice(0, 40)
    if (!name) return
    if (categories.some((c) => c.name.en.toLowerCase() === name.toLowerCase())) return alert(`There is already a category called "${name}".`)
    let id = 'c' + (slug(name) || 'item')
    while (categories.some((c) => c.id === id)) id += Math.floor(Math.random() * 10)
    const base = categories.find((c) => c.id === from)
    const form = base ? structuredClone(base.form) : NEW_CATEGORY_FORM()
    onChange([...categories, { id, builtin: false, name: { en: name, ar: '' }, form }])
    setSel(id)
    setNewName('')
  }
  const remove = () => {
    if (categories.length < 2) return
    if (!confirm(`Delete the category "${cat.name.en}" and its form? Requests already received keep their details.`)) return
    const rest = categories.filter((_, k) => k !== idx)
    onChange(rest)
    setSel(rest[Math.max(0, idx - 1)].id)
  }
  const defaultForm = DEFAULT_SELL_CATEGORIES.find((d) => d.id === cat.id)?.form || NEW_CATEGORY_FORM()

  return (
    <div>
      <p className="mb-2 text-sm font-extrabold">Categories <span className="font-semibold text-ink-500">({categories.length})</span></p>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Sell categories">
        {categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat.id === c.id} onClick={() => setSel(c.id)} className={`rounded-xl border-2 px-4 py-2 text-sm font-bold ${cat.id === c.id ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-400'}`}>{c.name.en}</button>
        ))}
      </div>

      <div className="mb-5 rounded-2xl bg-ink-50 p-4">
        <p className="mb-3 text-sm font-extrabold">Add a category</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_14rem_auto]">
          <input className="input" value={newName} maxLength={40} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} placeholder="Name, e.g. Camera, Drone, TV" aria-label="New category name" />
          <select className="input" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Start the new form from">
            <option value="">Start from a basic form</option>
            {categories.map((c) => <option key={c.id} value={c.id}>Copy "{c.name.en}" form</option>)}
          </select>
          <button type="button" onClick={add} disabled={!newName.trim()} className="btn-dark"><Plus className="h-4 w-4" /> Add category</button>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-brand-200 p-4 sm:p-5" key={cat.id}>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-extrabold">Form for: {cat.name.en}</p>
          {cat.builtin && <span className="chip bg-brand-50 text-brand-700">Built-in</span>}
          <div className="ml-auto flex gap-1">
            <button type="button" onClick={() => onChange(move(categories, idx, -1))} disabled={idx === 0} className="btn-outline btn-sm" aria-label="Move category earlier"><ArrowUp className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => onChange(move(categories, idx, 1))} disabled={idx === categories.length - 1} className="btn-outline btn-sm" aria-label="Move category later"><ArrowDown className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={remove} disabled={categories.length < 2} className="btn-outline btn-sm text-red-600" aria-label="Delete category"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block"><span className="label">Category name (English)</span><input className="input" maxLength={40} value={cat.name.en} onChange={(e) => setCat({ name: { ...cat.name, en: e.target.value } })} /></label>
          <label className="block"><span className="label">Category name (Arabic)</span><input className="input" dir="rtl" maxLength={60} value={cat.name.ar} placeholder={arOf(cat.name.en) || ''} onChange={(e) => setCat({ name: { ...cat.name, ar: e.target.value } })} /></label>
        </div>
        <div className="mt-5">
          <FieldsEditor list={cat.form} setList={(form) => setCat({ form })} defaults={defaultForm} what="category form" />
        </div>
      </div>
      <button type="button" onClick={() => { if (confirm('Reset ALL sell categories and their forms to the defaults? Categories you added will be removed.')) { onChange(DEFAULT_SELL_CATEGORIES.map((c) => ({ id: c.id, builtin: true, name: { ...c.name }, form: structuredClone(c.form) }))); setSel(DEFAULT_SELL_CATEGORIES[0].id) } }} className="btn-outline btn-sm mt-4"><RotateCcw className="h-3.5 w-3.5" /> Reset all categories to the defaults</button>
    </div>
  )
}

function FieldsEditor({ list, setList, defaults, what }) {
  const set = (i, p) => setList(list.map((f, k) => (k === i ? { ...f, ...p } : f)))
  const [newType, setNewType] = useState('text')
  const [newLabel, setNewLabel] = useState('')

  const add = () => {
    const label = newLabel.trim()
    if (!label) return
    let id = 'x' + slug(label)
    if (id === 'x') id = 'xfield'
    while (list.some((f) => f.id === id)) id += Math.floor(Math.random() * 10)
    const needsOptions = newType === 'select' || newType === 'choice'
    setList([...list, { id, builtin: false, type: newType, label: { en: label, ar: '' }, required: false, visible: true, options: needsOptions ? [{ en: 'Option 1', ar: '' }, { en: 'Option 2', ar: '' }] : undefined }])
    setNewLabel('')
  }

  return (
    <div>
      <div className="space-y-3">
        {list.map((f, i) => (
          <div key={f.id} className={`rounded-2xl border p-4 ${f.visible ? 'border-ink-200' : 'border-dashed border-ink-300 bg-ink-50/60'}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip">{FIELD_TYPES.find(([k]) => k === f.type)?.[1] || (f.type === 'photos' ? 'Photo upload' : f.type)}</span>
              {f.builtin ? <span className="chip bg-brand-50 text-brand-700">Built-in</span> : <span className="chip bg-bolt/30 text-amber-800">Your field</span>}
              {f.locked && <span className="chip"><Lock className="mr-1 h-3 w-3" /> Always shown</span>}
              {f.delivery && <span className="chip">Home delivery only</span>}
              <div className="ml-auto flex gap-1">
                <button type="button" onClick={() => setList(move(list, i, -1))} disabled={i === 0} className="btn-outline btn-sm" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => setList(move(list, i, 1))} disabled={i === list.length - 1} className="btn-outline btn-sm" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                {!f.builtin && <button type="button" onClick={() => setList(list.filter((_, k) => k !== i))} className="btn-outline btn-sm text-red-600" aria-label="Delete field"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="block"><span className="label">Label (English)</span><input className="input" value={f.label.en} onChange={(e) => set(i, { label: { ...f.label, en: e.target.value } })} /></label>
              <label className="block"><span className="label">Label (Arabic)</span><input className="input" dir="rtl" value={f.label.ar} placeholder={arOf(f.label.en) || ''} onChange={(e) => set(i, { label: { ...f.label, ar: e.target.value } })} /></label>
            </div>
            {(f.type === 'select' || f.type === 'choice') && <OptionsBox options={f.options || []} onChange={(options) => set(i, { options })} />}
            {f.type === 'photos' && (
              <label className="mt-3 block max-w-[10rem]"><span className="label">Max photos</span>
                <input className="input" type="number" min="1" max="4" value={f.max || 4} onChange={(e) => set(i, { max: Math.min(4, Math.max(1, Number(e.target.value) || 1)) })} />
              </label>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-6 text-sm font-semibold">
              <label className="flex items-center gap-2.5"><Toggle checked={f.visible} disabled={f.locked} onChange={(v) => set(i, { visible: v })} label="Show this field" /> Show</label>
              {f.type !== 'checkbox' && <label className="flex items-center gap-2.5"><Toggle checked={f.required} disabled={f.locked || !f.visible} onChange={(v) => set(i, { required: v })} label="Required" /> Required</label>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl bg-ink-50 p-4">
        <p className="mb-3 text-sm font-extrabold">Add your own field</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
          <input className="input" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} placeholder="Label, e.g. Preferred delivery time" aria-label="New field label" />
          <select className="input" value={newType} onChange={(e) => setNewType(e.target.value)} aria-label="New field type">{FIELD_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <button type="button" onClick={add} disabled={!newLabel.trim()} className="btn-dark"><Plus className="h-4 w-4" /> Add field</button>
        </div>
        <p className="mt-2 text-xs text-ink-500">Answers to your own fields appear in the order / request details in this admin panel.</p>
      </div>

      <button type="button" onClick={() => setList(structuredClone(defaults))} className="btn-outline btn-sm mt-4"><RotateCcw className="h-3.5 w-3.5" /> Reset this {what} to the default fields</button>
    </div>
  )
}

function OptionsBox({ options, onChange }) {
  const toText = (o) => o.map((x) => (x.ar ? `${x.en} | ${x.ar}` : x.en)).join('\n')
  const [text, setText] = useState(() => toText(options))
  const change = (v) => {
    setText(v)
    onChange(v.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [en, ...ar] = l.split('|'); return { en: en.trim(), ar: ar.join('|').trim() } }).filter((x) => x.en))
  }
  return (
    <label className="mt-3 block">
      <span className="label">Options – one per line (optional Arabic after a | sign)</span>
      <textarea className="input min-h-24 font-mono text-xs" value={text} onChange={(e) => change(e.target.value)} placeholder={'Cash\nCard | بطاقة'} />
    </label>
  )
}

export { DEFAULT_CONFIG }
