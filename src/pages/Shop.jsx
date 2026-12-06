import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, Search } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard, { ProductSkeleton } from '../components/ProductCard'
import { Empty } from '../components/ui'
import { CONDITIONS } from '../lib/config'
import { discountPct } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'
import { batteryMah, cameraMp, hasAny, ramGb, specText, videoRank } from '../lib/specs'

const PAGE = 12
const SORTS = [
  ['newest', 'Newest first'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['discount', 'Biggest discount'],
]
const VIDEO = [['', 'Any'], ['1', 'Full HD or better'], ['2', '4K or better'], ['3', '8K']]

export default function Shop() {
  const { products, categories, brands, loading } = useStore()
  const { t } = useT()
  const { P } = useSite()
  const [sp, setSp] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const [shown, setShown] = useState(PAGE)

  const q = sp.get('q') || ''
  const category = sp.get('category') || ''
  const brand = sp.get('brand') || ''
  const conds = sp.getAll('condition')
  const min = sp.get('min') || ''
  const max = sp.get('max') || ''
  const inStock = sp.get('stock') === '1'
  const sort = sp.get('sort') || 'newest'
  const battery = sp.get('battery') || ''
  const camera = sp.get('camera') || ''
  const video = sp.get('video') || ''
  const ram = sp.get('ram') || ''
  const specQ = sp.get('spec') || ''
  const specHave = useMemo(() => ({ battery: hasAny(products, batteryMah), camera: hasAny(products, cameraMp), video: hasAny(products, videoRank), ram: hasAny(products, ramGb) }), [products])

  const set = (patch) => {
    const n = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => {
      n.delete(k)
      if (Array.isArray(v)) v.forEach((x) => n.append(k, x))
      else if (v !== '' && v != null && v !== false) n.set(k, v === true ? '1' : v)
    })
    setSp(n, { replace: true })
  }
  const clearAll = () => setSp({}, { replace: true })

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    let list = products.filter((p) => {
      if (category && p.category !== category) return false
      if (brand && p.brand !== brand) return false
      if (conds.length && !conds.includes(p.condition)) return false
      if (min && p.price < Number(min)) return false
      if (max && p.price > Number(max)) return false
      if (inStock && Number(p.stock) <= 0) return false
      if (battery && batteryMah(p) < Number(battery)) return false
      if (camera && cameraMp(p) < Number(camera)) return false
      if (video && videoRank(p) < Number(video)) return false
      if (ram && ramGb(p) < Number(ram)) return false
      if (specQ) {
        const hay = `${specText(p)} ${p.description || ''} ${p.name}`.toLowerCase()
        if (!specQ.toLowerCase().split(/[\s,]+/).filter(Boolean).every((w) => hay.includes(w))) return false
      }
      if (s && !`${p.name} ${p.nameAr || ''} ${p.brand} ${p.category} ${p.storage} ${p.color} ${p.condition} ${specText(p)}`.toLowerCase().includes(s)) return false
      return true
    })
    const by = {
      newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      discount: (a, b) => discountPct(b) - discountPct(a),
    }[sort]
    list = [...list].sort(by)
    // sold-out items always sink to the bottom
    return [...list.filter((p) => Number(p.stock) > 0), ...list.filter((p) => Number(p.stock) <= 0)]
  }, [products, q, category, brand, conds.join('|'), min, max, inStock, sort, battery, camera, video, ram, specQ])

  useEffect(() => { setShown(PAGE) }, [q, category, brand, conds.join('|'), min, max, inStock, sort, battery, camera, video, ram, specQ])
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawer])

  const activeCount = [category, brand, min, max, inStock && '1', battery, camera, video, ram, specQ, ...conds].filter(Boolean).length
  const title = q ? `${t('Results for')} “${q}”` : category ? t(category) : brand || t('All products')

  const filters = (
    <div className="space-y-7">
      <FilterGroup title={t('Category')}>
        <Radio checked={!category} onChange={() => set({ category: '' })} label={t('All categories')} />
        {categories.map((c) => <Radio key={c.id} checked={category === c.id} onChange={() => set({ category: c.id })} label={t(c.id)} count={products.filter((p) => p.category === c.id).length} />)}
      </FilterGroup>
      {brands.length > 1 && (
        <FilterGroup title={t('Brand')}>
          <Radio checked={!brand} onChange={() => set({ brand: '' })} label={t('All brands')} />
          {brands.map((b) => <Radio key={b} checked={brand === b} onChange={() => set({ brand: b })} label={b} />)}
        </FilterGroup>
      )}
      <FilterGroup title={t('Condition')}>
        {CONDITIONS.map((c) => (
          <label key={c} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={conds.includes(c)} onChange={(e) => set({ condition: e.target.checked ? [...conds, c] : conds.filter((x) => x !== c) })} />
            {t(c)}
          </label>
        ))}
      </FilterGroup>
      <FilterGroup title={t('Price (AED)')}>
        <div className="flex items-center gap-2">
          <input type="number" min="0" inputMode="numeric" placeholder={t('Min')} value={min} onChange={(e) => set({ min: e.target.value })} className="input" aria-label={t('Minimum price')} />
          <span className="text-ink-400">–</span>
          <input type="number" min="0" inputMode="numeric" placeholder={t('Max')} value={max} onChange={(e) => set({ max: e.target.value })} className="input" aria-label={t('Maximum price')} />
        </div>
      </FilterGroup>
      <FilterGroup title={t('Specs & features')}>
        <input type="search" className="input" value={specQ} onChange={(e) => set({ spec: e.target.value })} placeholder={t('e.g. 5G, OLED, 120Hz')} aria-label={t('Search in specifications')} />
        {specHave.battery && (
          <NumFilter label={t('Battery (mAh) at least')} value={battery} onChange={(v) => set({ battery: v })} ph="5000" chips={[3000, 4000, 5000]} />
        )}
        {specHave.camera && (
          <NumFilter label={t('Camera (MP) at least')} value={camera} onChange={(v) => set({ camera: v })} ph="48" chips={[12, 48, 108]} />
        )}
        {specHave.video && (
          <div className="pt-3">
            <span className="mb-1.5 block text-xs font-bold text-ink-600">{t('Video recording')}</span>
            <select className="input !py-2" value={video} onChange={(e) => set({ video: e.target.value })} aria-label={t('Video recording')}>{VIDEO.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
          </div>
        )}
        {specHave.ram && (
          <NumFilter label={t('RAM (GB) at least')} value={ram} onChange={(v) => set({ ram: v })} ph="8" chips={[4, 6, 8, 12]} />
        )}
      </FilterGroup>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={inStock} onChange={(e) => set({ stock: e.target.checked })} />
        {t('In stock only')}
      </label>
    </div>
  )

  return (
    <div className="container-x py-6 sm:py-8">
      <nav className="mb-4 text-xs font-semibold text-ink-400" aria-label={t('Breadcrumb')}>
        <Link to="/" className="inline-block py-2 hover:text-ink-900">{t('Home')}</Link> <span className="mx-1">/</span> <span className="text-ink-700">{t('Shop')}</span>
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-ink-500">{loading ? t('Loading…') : `${filtered.length} ${filtered.length === 1 ? t('product') : t('products')}`}</p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button onClick={() => setDrawer(true)} className="btn-outline btn-sm lg:hidden">
            <SlidersHorizontal className="h-4 w-4" /> {t('Filters')}{activeCount > 0 && <span className="ms-1 grid h-5 w-5 place-items-center rounded-full bg-ink-900 text-[11px] text-white">{activeCount}</span>}
          </button>
          <select value={sort} onChange={(e) => set({ sort: e.target.value === 'newest' ? '' : e.target.value })} className="input min-w-0 flex-1 !py-2 text-xs font-semibold sm:!w-auto sm:flex-none sm:text-sm" aria-label={t('Sort products')}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-36 p-5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-extrabold">{t('Filters')}</h2>
              {activeCount > 0 && <button onClick={clearAll} className="text-xs font-bold text-brand-600 hover:underline">{t('Clear all')}</button>}
            </div>
            {filters}
          </div>
        </aside>

        <section aria-live="polite">
          {activeCount > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {[category && ['category', t(category)], brand && ['brand', brand], min && ['min', `${t('From AED')} ${min}`], max && ['max', `${t('Up to AED')} ${max}`], inStock && ['stock', t('In stock')], battery && ['battery', `${t('Battery')} ≥ ${battery} mAh`], camera && ['camera', `${t('Camera')} ≥ ${camera} MP`], video && ['video', `${t('Video')}: ${t(VIDEO.find((x) => x[0] === video)?.[1] || '')}`], ram && ['ram', `RAM ≥ ${ram} GB`], specQ && ['spec', specQ]].filter(Boolean).map(([k, v]) => (
                <button key={k} onClick={() => set({ [k]: '' })} className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-bold text-white">{v} <X className="h-3 w-3" /></button>
              ))}
              {conds.map((c) => <button key={c} onClick={() => set({ condition: conds.filter((x) => x !== c) })} className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-bold text-white">{t(c)} <X className="h-3 w-3" /></button>)}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">{Array.from({ length: 6 }, (_, k) => <ProductSkeleton key={k} />)}</div>
          ) : filtered.length === 0 ? (
            <Empty icon={Search} title={t('No products found')}>
              {t('Try removing some filters or searching for something else.')}
              <div><button onClick={clearAll} className="btn-dark btn-sm mt-4">{t('Clear filters')}</button></div>
            </Empty>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {filtered.slice(0, shown).map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              {shown < filtered.length && (
                <div className="mt-8 text-center">
                  <button onClick={() => setShown((s) => s + PAGE)} className="btn-outline px-8">{t('Load more ({n} left)', { n: filtered.length - shown })}</button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* mobile filter sheet */}
      <div className={`fixed inset-0 z-[55] transition-[visibility] lg:hidden ${drawer ? 'visible' : 'pointer-events-none invisible delay-300'}`} aria-hidden={!drawer}>
        <div onClick={() => setDrawer(false)} className={`absolute inset-0 bg-black/50 transition-opacity ${drawer ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ${drawer ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <h2 className="text-lg font-extrabold">{t('Filters')}</h2>
            <button onClick={() => setDrawer(false)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-ink-100" aria-label={t('Close filters')}><X className="h-5 w-5" /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{filters}</div>
          <div className="flex gap-3 border-t border-ink-100 p-4">
            <button onClick={clearAll} className="btn-outline flex-1">{t('Clear')}</button>
            <button onClick={() => setDrawer(false)} className="btn-bolt flex-[2]">{t('Show {n} results', { n: filtered.length })}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function FilterGroup({ title, children }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-ink-500">{title}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  )
}

function Radio({ checked, onChange, label, count }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
      <input type="radio" className="h-4 w-4 accent-brand-600" checked={checked} onChange={onChange} />
      <span className={checked ? 'font-bold' : ''}>{label}</span>
      {count != null && <span className="ms-auto text-xs text-ink-400">{count}</span>}
    </label>
  )
}

function NumFilter({ label, value, onChange, ph, chips }) {
  return (
    <div className="pt-3">
      <span className="mb-1.5 block text-xs font-bold text-ink-600">{label}</span>
      <input type="number" min="0" inputMode="numeric" className="input !py-2" value={value} onChange={(e) => onChange(e.target.value)} placeholder={ph} aria-label={label} />
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button type="button" key={c} onClick={() => onChange(String(value) === String(c) ? '' : String(c))} aria-pressed={String(value) === String(c)} className={`rounded-full border px-2.5 py-1 text-xs font-bold transition ${String(value) === String(c) ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-600 hover:border-ink-400'}`}>{c}+</button>
        ))}
      </div>
    </div>
  )
}
