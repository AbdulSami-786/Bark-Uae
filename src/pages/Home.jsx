import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, Smartphone, BadgePercent, Zap, ShieldCheck, ArrowRight, ClipboardList,
  ScanSearch, Banknote, Plus, MapPin, Clock, Phone, MessageCircle,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard, { ProductSkeleton } from '../components/ProductCard'
import { CategoryIcon, SectionHead } from '../components/ui'
import { discountPct, telLink, waLink } from '../lib/format'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

function Hero() {
  const { t } = useT()
  const { config, L, lang } = useSite()
  const SLIDES = config.banners.map((b) => ({ desktop: b.image, mobile: b.mobile || b.image, to: b.link || '/shop', alt: L(b.alt) }))
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const start = useRef(null)
  const n = SLIDES.length
  const cur = Math.min(i, Math.max(n - 1, 0))
  const go = (k) => setI((k + n) % n)

  useEffect(() => {
    if (paused || n < 2) return
    const timer = setInterval(() => setI((x) => (x + 1) % n), 5500)
    return () => clearInterval(timer)
  }, [paused, n])

  if (!n) return null
  return (
    <section className="container-x pt-4 sm:pt-6" aria-roledescription="carousel" aria-label={t('Featured offers')}>
      <h1 className="sr-only">{t('BARQ – buy, sell and upgrade iPhones and electronics in the UAE')}</h1>
      <div
        className="group relative overflow-hidden rounded-2xl bg-ink-900 shadow-lg shadow-ink-900/10 sm:rounded-3xl"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (start.current == null) return
          const dx = e.changedTouches[0].clientX - start.current
          if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1))
          start.current = null
        }}
      >
        <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(${(lang === 'ar' ? 1 : -1) * cur * 100}%)` }}>
          {SLIDES.map((s, idx) => (
            <Link key={idx} to={s.to} className="block aspect-[3/2] w-full shrink-0 sm:aspect-[8/3]" tabIndex={idx === cur ? 0 : -1} aria-hidden={idx !== cur}>
              <picture>
                <source media="(min-width: 640px)" srcSet={s.desktop} />
                <img src={s.mobile} alt={s.alt} className="h-full w-full object-cover" loading={idx === 0 ? 'eager' : 'lazy'} fetchPriority={idx === 0 ? 'high' : 'auto'} />
              </picture>
            </Link>
          ))}
        </div>
        <button onClick={() => go(cur - 1)} className="absolute start-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow transition hover:bg-white group-hover:opacity-100 sm:grid" aria-label={t('Previous slide')}><ChevronLeft className="h-5 w-5 rtl:rotate-180" /></button>
        <button onClick={() => go(cur + 1)} className="absolute end-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow transition hover:bg-white group-hover:opacity-100 sm:grid" aria-label={t('Next slide')}><ChevronRight className="h-5 w-5 rtl:rotate-180" /></button>
        <div className="absolute bottom-2 left-1/2 hidden -translate-x-1/2 sm:flex rtl:translate-x-1/2">
          {SLIDES.map((_, idx) => (
            <button key={idx} onClick={() => setI(idx)} aria-label={t('Go to slide {n}', { n: idx + 1 })} className="grid h-6 w-4 place-items-center"><span className={`block h-1.5 rounded-full transition-all ${idx === cur ? 'w-6 bg-bolt' : 'w-1.5 bg-white/60'}`} /></button>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-center sm:hidden">
        {SLIDES.map((_, idx) => (
          <button key={idx} onClick={() => setI(idx)} aria-label={t('Go to slide {n}', { n: idx + 1 })} className="grid h-8 w-5 place-items-center"><span className={`block h-2 rounded-full transition-all ${idx === cur ? 'w-6 bg-ink-900' : 'w-2 bg-ink-300'}`} /></button>
        ))}
      </div>
    </section>
  )
}

const USP_ICONS = [Smartphone, BadgePercent, Zap, ShieldCheck]

function Usps() {
  const { txt } = useSite()
  const USPS = USP_ICONS.map((icon, k) => ({ icon, t: txt(`usp${k + 1}t`), d: txt(`usp${k + 1}d`) }))
  return (
    <section className="container-x mt-5 sm:mt-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {USPS.map(({ icon: I, t, d }) => (
          <div key={t} className="card flex items-center gap-3 p-3.5 max-[380px]:flex-col max-[380px]:items-start max-[380px]:gap-2 sm:p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><I className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="break-words text-[13px] font-extrabold leading-tight sm:text-sm">{t}</p>
              <p className="mt-0.5 hidden text-xs text-ink-500 sm:block">{d}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Categories() {
  const { categories, products } = useStore()
  const { t } = useT()
  const { txt } = useSite()
  if (!categories.length) return null
  return (
    <section className="container-x mt-12 sm:mt-16">
      <SectionHead title={txt('catTitle')} sub={txt('catSub')} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {categories.map((c) => (
          <Link key={c.id} to={`/shop?category=${encodeURIComponent(c.id)}`} className="group card flex flex-col items-center px-3 py-6 text-center transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10">
            <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-brand-300 transition group-hover:bg-bolt group-hover:text-ink-900">
              <CategoryIcon name={c.icon} className="h-6 w-6" />
            </span>
            <span className="text-sm font-extrabold">{t(c.id)}</span>
            <span className="mt-0.5 text-xs text-ink-500">{(() => { const n = products.filter((p) => p.category === c.id).length; return `${n} ${n === 1 ? t('item') : t('items')}` })()}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Grid({ items, loading, count = 4 }) {
  if (loading) return <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{Array.from({ length: count }, (_, k) => <ProductSkeleton key={k} />)}</div>
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
}

function ProductRows() {
  const { products, loading } = useStore()
  const { t } = useT()
  const { txt } = useSite()
  const featured = useMemo(() => {
    const f = products.filter((p) => p.featured && Number(p.stock) > 0)
    return (f.length >= 4 ? f : products).slice(0, 8)
  }, [products])
  const newest = useMemo(() => [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4), [products])
  const deals = useMemo(() => products.filter((p) => discountPct(p) > 0 && Number(p.stock) > 0).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4), [products])

  return (
    <>
      <section className="container-x mt-12 sm:mt-16">
        <SectionHead title={txt('featTitle')} sub={txt('featSub')} to="/shop" />
        <Grid items={featured} loading={loading} count={8} />
      </section>
      {deals.length > 0 && (
        <section className="container-x mt-12 sm:mt-16">
          <div className="rounded-3xl bg-ink-900 p-4 sm:p-8">
            <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
              <div>
                <p className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-bolt px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-ink-900"><Zap className="h-3 w-3 fill-current" /> {t('Hot deals')}</p>
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{txt('dealsTitle')}</h2>
              </div>
              <Link to="/shop?sort=discount" className="group inline-flex shrink-0 items-center gap-1 text-sm font-bold text-bolt">{t('View all')} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:rotate-180" /></Link>
            </div>
            <Grid items={deals} loading={loading} />
          </div>
        </section>
      )}
      <section className="container-x mt-12 sm:mt-16">
        <SectionHead title={txt('newTitle')} sub={txt('newSub')} to="/shop?sort=newest" />
        <Grid items={newest} loading={loading} />
      </section>
    </>
  )
}

function BuySellUpgrade() {
  const { config, L } = useSite()
  if (!config.promos.length) return null
  return (
    <section className="container-x mt-12 sm:mt-16">
      <div className="grid gap-4 md:grid-cols-2">
        {config.promos.map((b, k) => (
          <Link key={k} to={b.link || '/shop'} className="group relative overflow-hidden rounded-3xl">
            <img src={b.image} alt={L(b.alt)} loading="lazy" className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
          </Link>
        ))}
      </div>
    </section>
  )
}

function Brands() {
  const { brands } = useStore()
  const { t } = useT()
  if (brands.length < 2) return null
  return (
    <section className="container-x mt-12 sm:mt-16">
      <SectionHead title={t('Shop by brand')} />
      <div className="flex flex-wrap gap-2.5">
        {brands.map((b) => (
          <Link key={b} to={`/shop?brand=${encodeURIComponent(b)}`} className="rounded-xl border border-ink-200 bg-white px-5 py-3 text-sm font-extrabold transition hover:border-ink-900 hover:bg-ink-900 hover:text-white">{b}</Link>
        ))}
      </div>
    </section>
  )
}

function SellSteps() {
  const { t } = useT()
  const { txt } = useSite()
  const steps = [ClipboardList, ScanSearch, Banknote].map((icon, k) => ({ icon, t: txt(`step${k + 1}t`), d: txt(`step${k + 1}d`) }))
  return (
    <section className="container-x mt-12 sm:mt-16">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-900 p-6 text-white sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-300">{t('Buy · Sell · Upgrade')}</p>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{txt('sellBandTitle')}</h2>
            <p className="mt-3 max-w-md text-ink-300">{txt('sellBandSub')}</p>
            <Link to="/sell" className="btn-bolt mt-6">{t('Get an estimate')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3">
            {steps.map(({ icon: I, t, d }, k) => (
              <li key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-300/15 text-brand-300"><I className="h-5 w-5" /></span>
                  <span className="text-2xl font-extrabold text-white/20">0{k + 1}</span>
                </div>
                <h3 className="text-sm font-extrabold">{t}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-300">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState(0)
  const { config, txt, L } = useSite()
  const FAQS = config.faqs.map((x) => [L(x.q), L(x.a)])
  return (
    <section className="container-x mt-12 sm:mt-16">
      <SectionHead title={txt('faqTitle')} />
      <div className="card divide-y divide-ink-100 overflow-hidden">
        {FAQS.map(([q, a], k) => (
          <div key={q}>
            <button onClick={() => setOpen(open === k ? -1 : k)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start text-sm font-bold hover:bg-ink-50 sm:text-base" aria-expanded={open === k}>
              {q}
              <Plus className={`h-5 w-5 shrink-0 text-brand-600 transition-transform ${open === k ? 'rotate-45' : ''}`} />
            </button>
            {open === k && <p className="fade-up px-5 pb-5 text-sm leading-relaxed text-ink-600">{a}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}

function VisitUs() {
  const { settings } = useStore()
  const { t } = useT()
  const { S, txt } = useSite()
  return (
    <section className="container-x mt-12 sm:mt-16">
      <div className="card grid overflow-hidden lg:grid-cols-2">
        <div className="p-6 sm:p-10">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-600">{t('Visit the store')}</p>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{txt('visitTitle')}</h2>
          <ul className="mt-6 space-y-4 text-sm">
            <li className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{S('address')}</li>
            <li className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{S('hours')}</li>
            <li className="flex gap-3"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span dir="ltr">{settings.phone}</span></li>
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={waLink(settings, t('Hi BARQ!'))} target="_blank" rel="noreferrer" className="btn-wa"><MessageCircle className="h-4 w-4" /> {t('WhatsApp us')}</a>
            <a href={telLink(settings)} className="btn-outline"><Phone className="h-4 w-4" /> {t('Call now')}</a>
          </div>
        </div>
        <iframe
          title={t('Store location')}
          src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`}
          className="h-72 w-full border-0 lg:h-full lg:min-h-[22rem]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <div className="pb-4">
      <Hero />
      <Usps />
      <Categories />
      <ProductRows />
      <BuySellUpgrade />
      <Brands />
      <SellSteps />
      <Faq />
      <VisitUs />
    </div>
  )
}
