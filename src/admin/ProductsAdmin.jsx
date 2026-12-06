import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Search, Pencil, Trash2, Copy, Star, ImagePlus, X, Link2, ArrowLeft, Package } from 'lucide-react'
import { useAdmin } from './adminContext'
import { Confirm, Modal, Toggle } from './Modal'
import { ConditionBadge, Empty, Field, ProductImage, Spinner } from '../components/ui'
import { compressImage } from '../lib/api'
import { CONDITIONS, DEFAULT_CATEGORIES } from '../lib/config'
import { money } from '../lib/format'

const BLANK = { id: '', name: '', brand: 'Apple', category: 'iPhones', condition: 'Brand New', storage: '', color: '', price: '', oldPrice: '', stock: 1, badge: '', warranty: '', description: '', nameAr: '', descriptionAr: '', images: [], specs: [], featured: false, active: true }

export default function ProductsAdmin() {
  const { data, api, setData } = useAdmin()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const h = () => setEditing({ ...BLANK })
    window.addEventListener('admin:new-product', h)
    return () => window.removeEventListener('admin:new-product', h)
  }, [])

  const categories = useMemo(() => [...new Set([...DEFAULT_CATEGORIES.map((c) => c.id), ...data.products.map((p) => p.category).filter(Boolean)])], [data.products])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return data.products.filter((p) => {
      if (cat && p.category !== cat) return false
      if (status === 'live' && !p.active) return false
      if (status === 'hidden' && p.active) return false
      if (status === 'out' && Number(p.stock) > 0) return false
      if (s && !`${p.name} ${p.brand} ${p.storage} ${p.color} ${p.id}`.toLowerCase().includes(s)) return false
      return true
    })
  }, [data.products, q, cat, status])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }
  const patchLocal = (prod) => setData((d) => ({ ...d, products: d.products.some((x) => x.id === prod.id) ? d.products.map((x) => (x.id === prod.id ? prod : x)) : [prod, ...d.products] }))

  // Quick toggles update the screen immediately, then confirm with the server.
  const quick = async (p, patch) => {
    const before = p
    patchLocal({ ...p, ...patch })
    try {
      const { product } = await api('saveProduct', { product: { ...p, ...patch } })
      patchLocal(product)
    } catch (e) {
      patchLocal(before)
      flash(e.message)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await api('deleteProduct', { id: del.id })
      setData((d) => ({ ...d, products: d.products.filter((x) => x.id !== del.id) }))
      setDel(null)
      flash('Product deleted')
    } catch (e) {
      flash(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, brand, colour or ID…" className="input !pl-10" aria-label="Search products" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="input sm:!w-44" aria-label="Filter by category"><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:!w-36" aria-label="Filter by status"><option value="">All status</option><option value="live">Live</option><option value="hidden">Hidden</option><option value="out">Sold out</option></select>
        </div>
        <button onClick={() => setEditing({ ...BLANK })} className="btn-bolt"><Plus className="h-4 w-4" /> Add product</button>
      </div>

      {msg && <p role="status" className="fade-up mb-4 rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white">{msg}</p>}
      <p className="mb-3 text-xs font-semibold text-ink-500">{list.length} of {data.products.length} products</p>

      {list.length === 0 ? (
        <Empty icon={Package} title="No products found">{data.products.length === 0 ? 'Add your first product to get started.' : 'Try a different search or filter.'}</Empty>
      ) : (
        <>
          {/* desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-ink-100 bg-ink-50 text-left text-xs font-extrabold uppercase tracking-wider text-ink-500">
                <tr><th className="px-4 py-3">Product</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3 text-center">Featured</th><th className="px-3 py-3 text-center">Live</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {list.map((p) => (
                  <tr key={p.id} className={p.active ? '' : 'bg-ink-50/70 opacity-75'}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductImage product={p} className="h-12 w-12 shrink-0 rounded-lg border border-ink-100" />
                        <div className="min-w-0">
                          <p className="truncate font-bold">{p.name}</p>
                          <p className="truncate text-xs text-ink-500">{[p.brand, p.category, p.storage, p.color].filter(Boolean).join(' · ')}</p>
                        </div>
                        <ConditionBadge value={p.condition} className="hidden xl:inline-flex" />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-bold">{money(p.price)}{p.oldPrice > p.price && <span className="ml-1.5 text-xs font-medium text-ink-400 line-through">{money(p.oldPrice)}</span>}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${Number(p.stock) <= 0 ? 'bg-red-50 text-red-600' : Number(p.stock) <= 3 ? 'bg-orange-50 text-orange-600' : 'bg-emerald-50 text-emerald-700'}`}>{Number(p.stock) <= 0 ? 'Sold out' : p.stock}</span></td>
                    <td className="px-3 py-3 text-center"><button onClick={() => quick(p, { featured: !p.featured })} aria-label="Toggle featured" className="rounded-lg p-1.5 hover:bg-ink-100"><Star className={`h-5 w-5 ${p.featured ? 'fill-bolt text-bolt' : 'text-ink-300'}`} /></button></td>
                    <td className="px-3 py-3 text-center"><div className="flex justify-center"><Toggle checked={p.active} onChange={(v) => quick(p, { active: v })} label={`${p.name} visible on website`} /></div></td>
                    <td className="px-4 py-3"><div className="flex justify-end gap-1"><IconBtn label="Edit" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconBtn><IconBtn label="Duplicate" onClick={() => setEditing({ ...p, id: '', name: `${p.name} (copy)` })}><Copy className="h-4 w-4" /></IconBtn><IconBtn label="Delete" danger onClick={() => setDel(p)}><Trash2 className="h-4 w-4" /></IconBtn></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* mobile cards */}
          <ul className="space-y-3 md:hidden">
            {list.map((p) => (
              <li key={p.id} className={`card p-3.5 ${p.active ? '' : 'opacity-75'}`}>
                <div className="flex gap-3">
                  <ProductImage product={p} className="h-16 w-16 shrink-0 rounded-xl border border-ink-100" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-bold leading-snug">{p.name}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">{[p.storage, p.color].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 text-sm font-extrabold">{money(p.price)} <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${Number(p.stock) <= 0 ? 'bg-red-50 text-red-600' : 'bg-ink-100 text-ink-600'}`}>{Number(p.stock) <= 0 ? 'Sold out' : `Stock ${p.stock}`}</span></p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3">
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <Toggle checked={p.active} onChange={(v) => quick(p, { active: v })} label="Visible" /> {p.active ? 'Live' : 'Hidden'}
                    <button onClick={() => quick(p, { featured: !p.featured })} aria-label="Toggle featured" className="p-1"><Star className={`h-5 w-5 ${p.featured ? 'fill-bolt text-bolt' : 'text-ink-300'}`} /></button>
                  </div>
                  <div className="flex gap-1"><IconBtn label="Edit" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconBtn><IconBtn label="Duplicate" onClick={() => setEditing({ ...p, id: '', name: `${p.name} (copy)` })}><Copy className="h-4 w-4" /></IconBtn><IconBtn label="Delete" danger onClick={() => setDel(p)}><Trash2 className="h-4 w-4" /></IconBtn></div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && <ProductForm initial={editing} categories={categories} onClose={() => setEditing(null)} onSaved={(prod, isNew) => { patchLocal(prod); setEditing(null); flash(isNew ? 'Product added' : 'Product updated') }} />}
      {del && <Confirm title="Delete product?" busy={busy} onClose={() => setDel(null)} onConfirm={remove}>“{del.name}” will be permanently removed from your website and Google Sheet. This cannot be undone. (Tip: switch it to <b>Hidden</b> if you only want to take it offline.)</Confirm>}
    </div>
  )
}

const IconBtn = ({ label, onClick, danger, children }) => (
  <button onClick={onClick} aria-label={label} title={label} className={`grid h-9 w-9 place-items-center rounded-lg text-ink-600 transition ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-ink-100 hover:text-ink-900'}`}>{children}</button>
)

function ProductForm({ initial, categories, onClose, onSaved }) {
  const { api, data } = useAdmin()
  const isNew = !initial.id
  const [f, setF] = useState({ ...initial, price: initial.price ?? '', oldPrice: initial.oldPrice || '', images: [...(initial.images || [])], specs: (initial.specs || []).map((s) => ({ ...s })) })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [fail, setFail] = useState('')
  const [url, setUrl] = useState('')
  const fileRef = useRef(null)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const brands = useMemo(() => [...new Set(['Apple', 'Samsung', 'Google', 'Xiaomi', 'OnePlus', ...data.products.map((p) => p.brand).filter(Boolean)])], [data.products])

  const upload = async (files) => {
    setFail('')
    for (const file of files) {
      if (!file.type.startsWith('image/')) { setFail('Only image files can be uploaded.'); continue }
      setUploading((n) => n + 1)
      try {
        const dataUrl = await compressImage(file)
        const { url: u } = await api('uploadImage', { name: file.name.replace(/\.[^.]+$/, ''), dataUrl })
        setF((s) => ({ ...s, images: [...s.images, u] }))
      } catch (e) {
        setFail(e.message)
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const addUrl = () => {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return setFail('Image link must start with http:// or https://')
    setF((s) => ({ ...s, images: [...s.images, u] }))
    setUrl('')
    setFail('')
  }
  const makeMain = (i) => setF((s) => ({ ...s, images: [s.images[i], ...s.images.filter((_, k) => k !== i)] }))
  const rmImg = (i) => setF((s) => ({ ...s, images: s.images.filter((_, k) => k !== i) }))
  const setSpec = (i, k, v) => setF((s) => ({ ...s, specs: s.specs.map((x, n) => (n === i ? { ...x, [k]: v } : x)) }))

  const save = async () => {
    const er = {}
    if (f.name.trim().length < 2) er.name = 'Name is required'
    if (!f.brand.trim()) er.brand = 'Brand is required'
    if (!f.category.trim()) er.category = 'Category is required'
    if (!(Number(f.price) > 0)) er.price = 'Enter a price above 0'
    else if (Number(f.price) > 1000000) er.price = 'That price looks too high'
    if (f.oldPrice !== '' && Number(f.oldPrice) < 0) er.oldPrice = 'Cannot be negative'
    else if (Number(f.oldPrice) > 0 && Number(f.oldPrice) <= Number(f.price)) er.oldPrice = 'Old price must be higher than the price (or leave it empty)'
    if (Number(f.stock) > 100000) er.stock = 'That stock number looks too high'
    if (!(Number(f.stock) >= 0) || f.stock === '') er.stock = 'Enter stock (0 or more)'
    setErrors(er)
    if (Object.keys(er).length) return setFail('Please fix the highlighted fields.')
    setSaving(true)
    setFail('')
    try {
      const product = {
        ...f,
        name: f.name.trim(), nameAr: (f.nameAr || '').trim(), descriptionAr: (f.descriptionAr || '').trim(), brand: f.brand.trim(), category: f.category.trim(),
        price: Number(f.price), oldPrice: Number(f.oldPrice) || 0, stock: Math.floor(Number(f.stock)),
        specs: f.specs.filter((s) => s.k.trim() && s.v.trim()).map((s) => ({ k: s.k.trim(), v: s.v.trim() })),
      }
      const res = await api('saveProduct', { product })
      onSaved(res.product, isNew)
    } catch (e) {
      setFail(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      wide
      title={isNew ? 'Add product' : 'Edit product'}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-outline"><ArrowLeft className="h-4 w-4" /> Cancel</button>
          <button onClick={save} disabled={saving || uploading > 0} className="btn-bolt min-w-36">{saving ? <><Spinner /> Saving…</> : isNew ? 'Add product' : 'Save changes'}</button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Product name *" error={errors.name}><input className="input" value={f.name} onChange={set('name')} placeholder="e.g. iPhone 15 Pro Max" /></Field></div>
        <div className="sm:col-span-2"><Field label="Product name in Arabic (optional)" hint="Shown instead of the English name when the website is in Arabic"><input className="input" dir="rtl" value={f.nameAr || ''} onChange={set('nameAr')} /></Field></div>
        <Field label="Brand *" error={errors.brand}><input className="input" list="brands" value={f.brand} onChange={set('brand')} /><datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist></Field>
        <Field label="Category *" error={errors.category}><input className="input" list="cats" value={f.category} onChange={set('category')} /><datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></Field>
        <Field label="Condition"><select className="input" value={f.condition} onChange={set('condition')}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Badge (optional)" hint="Small tag on the card, e.g. Hot, New, Deal"><input className="input" value={f.badge} onChange={set('badge')} maxLength={16} /></Field>
        <Field label="Storage"><input className="input" list="storages" value={f.storage} onChange={set('storage')} placeholder="256GB" /><datalist id="storages">{['32GB', '64GB', '128GB', '256GB', '512GB', '1TB'].map((s) => <option key={s} value={s} />)}</datalist></Field>
        <Field label="Colour"><input className="input" value={f.color} onChange={set('color')} placeholder="Natural Titanium" /></Field>
        <Field label="Price (AED) *" error={errors.price}><input className="input" type="number" min="0" inputMode="decimal" value={f.price} onChange={set('price')} /></Field>
        <Field label="Old price (AED)" error={errors.oldPrice} hint="Shows a crossed-out price and discount badge"><input className="input" type="number" min="0" inputMode="decimal" value={f.oldPrice} onChange={set('oldPrice')} /></Field>
        <Field label="Stock quantity *" error={errors.stock}><input className="input" type="number" min="0" inputMode="numeric" value={f.stock} onChange={set('stock')} /></Field>
        <Field label="Warranty" hint="Leave empty to use the store default"><input className="input" value={f.warranty} onChange={set('warranty')} placeholder="6 months Barq warranty" /></Field>
        <div className="sm:col-span-2"><Field label="Description"><textarea className="input min-h-24" value={f.description} onChange={set('description')} placeholder="Condition notes, what's in the box, battery health…" /></Field></div>
        <div className="sm:col-span-2"><Field label="Description in Arabic (optional)"><textarea className="input min-h-20" dir="rtl" value={f.descriptionAr || ''} onChange={set('descriptionAr')} /></Field></div>

        {/* images */}
        <div className="sm:col-span-2">
          <span className="label">Images <span className="font-medium normal-case text-ink-400">(first image is the main photo)</span></span>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {f.images.map((u, i) => (
              <div key={u + i} className="group relative aspect-square overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
                <ProductImage product={f} src={u} className="h-full w-full p-1" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-ink-900 px-1.5 py-0.5 text-[10px] font-bold text-bolt">MAIN</span>}
                <button type="button" onClick={() => rmImg(i)} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-red-600 shadow" aria-label="Remove image"><X className="h-3.5 w-3.5" /></button>
                {i > 0 && <button type="button" onClick={() => makeMain(i)} className="absolute inset-x-1 bottom-1 rounded bg-white/95 py-1 text-[10px] font-bold opacity-0 shadow transition group-hover:opacity-100 max-sm:opacity-100">Make main</button>}
              </div>
            ))}
            {Array.from({ length: uploading }, (_, i) => <div key={`u${i}`} className="skeleton grid aspect-square place-items-center rounded-xl"><Spinner className="h-5 w-5 text-ink-400" /></div>)}
            <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-ink-300 text-ink-500 transition hover:border-brand-500 hover:text-brand-600">
              <span className="text-center text-xs font-bold"><ImagePlus className="mx-auto mb-1 h-6 w-6" />Upload</span>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload([...e.target.files])} />
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1"><Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" /><input className="input !pl-9" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())} placeholder="…or paste an image link (https://…)" /></div>
            <button type="button" onClick={addUrl} className="btn-outline">Add</button>
          </div>
        </div>

        {/* specs */}
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between"><span className="label !mb-0">Specifications</span><button type="button" onClick={() => setF((s) => ({ ...s, specs: [...s.specs, { k: '', v: '' }] }))} className="text-xs font-bold text-brand-600 hover:underline">+ Add row</button></div>
          {f.specs.length === 0 && <p className="rounded-xl bg-ink-50 p-3 text-center text-xs text-ink-400">No specs yet – e.g. Display, Chip, Camera, Battery Health.</p>}
          <div className="space-y-2">
            {f.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input className="input !w-2/5" placeholder="Label" value={s.k} onChange={(e) => setSpec(i, 'k', e.target.value)} aria-label="Spec label" />
                <input className="input" placeholder="Value" value={s.v} onChange={(e) => setSpec(i, 'v', e.target.value)} aria-label="Spec value" />
                <button type="button" onClick={() => setF((x) => ({ ...x, specs: x.specs.filter((_, n) => n !== i) }))} className="grid h-[42px] w-10 shrink-0 place-items-center rounded-xl text-ink-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove spec"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-ink-200 p-3.5"><span><span className="block text-sm font-bold">Visible on website</span><span className="text-xs text-ink-500">Turn off to hide without deleting</span></span><Toggle checked={f.active} onChange={(v) => setF((s) => ({ ...s, active: v }))} label="Visible on website" /></label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-ink-200 p-3.5"><span><span className="block text-sm font-bold">Featured on home page</span><span className="text-xs text-ink-500">Shows in “Featured picks”</span></span><Toggle checked={f.featured} onChange={(v) => setF((s) => ({ ...s, featured: v }))} label="Featured" /></label>
      </div>
      {fail && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{fail}</p>}
    </Modal>
  )
}
