import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, MessageCircle, Truck, ShieldCheck, Repeat, Check, ChevronRight, Zap, Share2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { ConditionBadge, Empty, ProductImage, SectionHead } from '../components/ui'
import ProductCard from '../components/ProductCard'
import { colorSwatch, discountPct, money, waLink } from '../lib/format'

export default function Product() {
  const { id } = useParams()
  const { products, settings, loading } = useStore()
  const { add } = useCart()
  const p = products.find((x) => x.id === id)
  const [img, setImg] = useState(0)
  const [qty, setQty] = useState(1)
  const [copied, setCopied] = useState(false)

  useEffect(() => { setImg(0); setQty(1) }, [id])
  useEffect(() => { document.title = p ? `${p.name} ${p.storage || ''} | ${settings.storeName}` : `Product | ${settings.storeName}` }, [p, settings.storeName])

  const related = useMemo(() => {
    if (!p) return []
    return products
      .filter((x) => x.id !== p.id && Number(x.stock) > 0)
      .map((x) => ({ x, s: (x.category === p.category ? 2 : 0) + (x.brand === p.brand ? 1 : 0) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((r) => r.x)
  }, [products, p])

  if (!p) {
    return (
      <div className="container-x py-16">
        {loading ? <div className="skeleton h-96 rounded-2xl" /> : (
          <Empty as="h1" title="Product not found">This item may have been sold or removed.<div><Link to="/shop" className="btn-dark btn-sm mt-4">Back to shop</Link></div></Empty>
        )}
      </div>
    )
  }

  const stock = Number(p.stock) || 0
  const off = discountPct(p)
  const images = p.images?.length ? p.images : [null]
  const sw = colorSwatch(p.color)
  const wa = waLink(settings, `Hi BARQ, I'm interested in:\n${p.name}${p.storage ? ` ${p.storage}` : ''}${p.color ? ` (${p.color})` : ''} – ${money(p.price)}\n${window.location.href}`)

  const share = async () => {
    const data = { title: p.name, url: window.location.href }
    if (navigator.share) { try { await navigator.share(data) } catch { /* cancelled */ } return }
    await navigator.clipboard?.writeText(data.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="container-x py-6 pb-24 sm:py-8 lg:pb-8">
      <nav className="mb-5 flex flex-wrap items-center gap-1 text-xs font-semibold text-ink-400" aria-label="Breadcrumb">
        <Link to="/" className="py-2 hover:text-ink-900">Home</Link><ChevronRight className="h-3 w-3" />
        <Link to="/shop" className="hover:text-ink-900">Shop</Link><ChevronRight className="h-3 w-3" />
        <Link to={`/shop?category=${encodeURIComponent(p.category)}`} className="hover:text-ink-900">{p.category}</Link><ChevronRight className="h-3 w-3" />
        <span className="line-clamp-1 text-ink-700">{p.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        {/* gallery */}
        <div className="lg:sticky lg:top-36 lg:self-start">
          <div className="card relative aspect-square overflow-hidden">
            <ProductImage product={p} src={images[img]} className="h-full w-full p-4 sm:p-8" eager />
            {off > 0 && <span className="absolute left-3 top-3 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-extrabold text-white">-{off}% OFF</span>}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto">
              {images.map((u, k) => (
                <button key={k} onClick={() => setImg(k)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white sm:h-20 sm:w-20 ${k === img ? 'border-ink-900' : 'border-ink-200 hover:border-ink-400'}`} aria-label={`Show image ${k + 1}`}>
                  <ProductImage product={p} src={u} className="h-full w-full p-1" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* info */}
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-brand-600">{p.brand}</span>
            <ConditionBadge value={p.condition} />
            {p.badge && <span className="rounded-md bg-ink-900 px-1.5 py-0.5 text-[11px] font-bold text-bolt">{p.badge}</span>}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{p.name}</h1>

          <div className="mt-3 flex flex-wrap gap-2">
            {p.storage && <span className="chip">{p.storage}</span>}
            {p.color && (
              <span className="chip gap-1.5">
                {sw && <span className="h-3 w-3 rounded-full border border-ink-300" style={{ background: sw }} />}
                {p.color}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold sm:text-4xl">{money(p.price)}</span>
            {p.oldPrice > p.price && <span className="text-lg text-ink-400 line-through">{money(p.oldPrice)}</span>}
            {off > 0 && <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-extrabold text-red-600">Save {money(p.oldPrice - p.price)}</span>}
          </div>
          <p className="mt-1 text-xs text-ink-400">Inclusive of 5% VAT</p>

          <p className={`mt-4 inline-flex items-center gap-1.5 text-sm font-bold ${stock > 3 ? 'text-emerald-600' : stock > 0 ? 'text-orange-600' : 'text-red-600'}`}>
            <span className={`h-2 w-2 rounded-full ${stock > 3 ? 'bg-emerald-500' : stock > 0 ? 'bg-orange-500' : 'bg-red-500'}`} />
            {stock > 3 ? 'In stock' : stock > 0 ? `Only ${stock} left – order soon` : 'Sold out'}
          </p>

          {p.description && <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-ink-600 sm:text-base">{p.description}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-ink-200 bg-white">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center hover:bg-ink-50" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
              <span className="w-8 text-center font-bold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(stock, q + 1))} disabled={qty >= stock} className="grid h-12 w-11 place-items-center hover:bg-ink-50 disabled:opacity-30" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
            </div>
            <button onClick={() => add(p, qty)} disabled={stock <= 0} className="btn-bolt h-12 min-w-[10rem] flex-1 text-base"><ShoppingBag className="h-5 w-5" /> Add to cart</button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
            <a href={wa} target="_blank" rel="noreferrer" className="btn-wa h-12"><MessageCircle className="h-5 w-5" /> Order on WhatsApp</a>
            <button onClick={share} className="btn-outline h-12">{copied ? <><Check className="h-4 w-4" /> Link copied</> : <><Share2 className="h-4 w-4" /> Share</>}</button>
          </div>

          <ul className="mt-6 grid gap-3 rounded-2xl border border-ink-200 bg-white p-4 text-sm sm:grid-cols-1">
            <li className="flex gap-3"><Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span><b>Fast delivery.</b> {settings.deliveryNote}</span></li>
            <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span><b>Warranty:</b> {p.warranty || settings.warrantyNote}</span></li>
            <li className="flex gap-3"><Repeat className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span><b>Upgrading?</b> <Link to="/sell" className="font-bold text-brand-600 underline">Trade in your old phone</Link> and save more.</span></li>
          </ul>

          {p.specs?.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Zap className="h-5 w-5 fill-bolt text-bolt" /> Specifications</h2>
              <dl className="card divide-y divide-ink-100 overflow-hidden text-sm">
                {[
                  p.storage && { k: 'Storage', v: p.storage },
                  p.color && { k: 'Colour', v: p.color },
                  p.condition && { k: 'Condition', v: p.condition },
                  ...p.specs,
                ].filter(Boolean).map((s, k) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-3 odd:bg-ink-50/60 sm:grid-cols-[11rem_1fr]">
                    <dt className="font-semibold text-ink-500">{s.k}</dt>
                    <dd className="font-semibold text-ink-900">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <SectionHead title="You may also like" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}

      {/* sticky mobile buy bar */}
      {stock > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-500">{p.name}</p>
            <p className="text-lg font-extrabold leading-tight">{money(p.price)}</p>
          </div>
          <button onClick={() => add(p, qty)} className="btn-bolt shrink-0 px-6"><ShoppingBag className="h-4 w-4" /> Add to cart</button>
        </div>
      )}
    </div>
  )
}
