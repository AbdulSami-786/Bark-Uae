import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Search, ShoppingBag, Menu, X, Phone, MessageCircle, MapPin, Clock, Mail, Minus, Plus, Trash2,
  Repeat, Check, Zap, UserRound, Languages,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { deliveryFor, money, telLink, waLink } from '../lib/format'
import { CategoryIcon, FacebookIcon, InstagramIcon, ProductImage } from './ui'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function AnnouncementBar() {
  const { S } = useSite()
  const text = S('announcement')
  if (!text) return null
  return (
    <div className="bg-ink-950 text-center text-[11px] font-semibold text-brand-200 sm:text-xs">
      <div className="container-x flex items-center justify-center gap-2 py-2">
        <Zap className="h-3.5 w-3.5 shrink-0 fill-bolt text-bolt" />
        <span className="min-w-0 truncate">{text}</span>
      </div>
    </div>
  )
}

function SearchBox({ onDone, className = '' }) {
  const { products } = useStore()
  const { t } = useT()
  const { P } = useSite()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    const h = (e) => box.current && !box.current.contains(e.target) && setFocus(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return []
    return products.filter((p) => `${p.name} ${p.nameAr || ''} ${p.brand} ${p.storage} ${p.color}`.toLowerCase().includes(s)).slice(0, 6)
  }, [q, products])

  const submit = (e) => {
    e.preventDefault()
    setFocus(false)
    nav(`/shop?q=${encodeURIComponent(q.trim())}`)
    onDone?.()
  }

  return (
    <div ref={box} className={`relative ${className}`}>
      <form onSubmit={submit} role="search">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocus(true)}
          placeholder={t('Search iPhone 15, AirPods, iPad…')}
          className="w-full rounded-xl border border-white/10 bg-white/95 py-2.5 ps-10 pe-24 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-4 focus:ring-brand-300/40"
          aria-label={t('Search products')}
        />
        <button type="submit" className="absolute end-1 top-1/2 h-9 -translate-y-1/2 rounded-lg bg-bolt px-4 text-xs font-bold text-ink-900 hover:bg-bolt-dark">
          {t('Search')}
        </button>
      </form>
      {focus && hits.length > 0 && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white text-ink-900 shadow-2xl">
          {hits.map((p) => (
            <Link
              key={p.id}
              to={`/product/${p.id}`}
              onClick={() => { setFocus(false); setQ(''); onDone?.() }}
              className="flex items-center gap-3 px-3 py-2 hover:bg-ink-50"
            >
              <ProductImage product={p} className="h-11 w-11 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{P(p, 'name')}</p>
                <p className="truncate text-xs text-ink-500">{[p.storage, p.color, p.condition && t(p.condition)].filter(Boolean).join(' · ')}</p>
              </div>
              <span className="text-sm font-bold">{money(p.price)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function Logo({ className = 'h-8 sm:h-9' }) {
  return <img src="/images/logo.png" alt="BARQ – برق" className={`w-auto ${className}`} />
}

/** Slide-over panels: Escape closes, page scroll is locked, focus moves in and returns to the opener. */
function useOverlay(open, close) {
  const panel = useRef(null)
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => panel.current?.focus({ preventScroll: true }), 50)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus({ preventScroll: true })
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return panel
}

function LangSwitch({ className = '' }) {
  const { isAr, setLang, t } = useT()
  return (
    <button onClick={() => setLang(isAr ? 'en' : 'ar')} className={`flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-bold text-white hover:bg-white/10 ${className}`} aria-label={t('Switch language')} lang={isAr ? 'en' : 'ar'}>
      <Languages className="h-4 w-4 text-brand-300" /> <span className="hidden min-[400px]:inline">{isAr ? 'English' : 'العربية'}</span><span className="min-[400px]:hidden">{isAr ? 'EN' : 'ع'}</span>
    </button>
  )
}

function Header() {
  const { categories, settings } = useStore()
  const { count, setOpen } = useCart()
  const { user } = useAuth()
  const { t } = useT()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => { setMenu(false) }, [pathname])
  const menuPanel = useOverlay(menu, () => setMenu(false))

  const link = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'}`

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="bg-ink-900">
        <div className="container-x flex items-center gap-3 py-3 sm:gap-6">
          <button onClick={() => setMenu(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white hover:bg-white/10 lg:hidden" aria-label={t('Open menu')}>
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="inline-flex h-10 shrink-0 items-center" aria-label={t('BARQ home')}><Logo /></Link>
          <SearchBox className="hidden max-w-2xl flex-1 md:block" />
          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <LangSwitch />
            <a href={telLink(settings)} className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/90 hover:bg-white/10 xl:flex">
              <Phone className="h-4 w-4 text-brand-300" /> {settings.phone}
            </a>
            <Link to="/sell" className="hidden items-center gap-1.5 rounded-xl border border-bolt/60 px-3 py-2 text-sm font-bold text-bolt hover:bg-bolt hover:text-ink-900 sm:flex">
              <Repeat className="h-4 w-4" /> {t('Sell / Trade-in')}
            </Link>
            <Link to={user ? '/account' : '/login'} className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/90 hover:bg-white/10 sm:flex" aria-label={user ? t('My account') : t('Log in')}>
              <UserRound className="h-4 w-4 text-brand-300" /> <span className="max-w-24 truncate">{user ? user.name.split(' ')[0] : t('Login')}</span>
            </Link>
            <Link to={user ? '/account' : '/login'} className="relative grid h-10 w-10 place-items-center rounded-xl text-white hover:bg-white/10 sm:hidden" aria-label={user ? t('My account') : t('Log in')}>
              <UserRound className="h-5 w-5" />
              {user && <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-ink-900" />}
            </Link>
            <button onClick={() => setOpen(true)} className="relative grid h-10 w-10 place-items-center rounded-xl text-white hover:bg-white/10" aria-label={t('Cart, {n} items', { n: count })}>
              <ShoppingBag className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-bolt px-1 text-[11px] font-extrabold text-ink-900">{count}</span>
              )}
            </button>
          </div>
        </div>
        <div className="container-x pb-3 md:hidden"><SearchBox /></div>
      </div>

      {/* desktop category strip */}
      <nav className="hidden border-b border-ink-200 bg-white lg:block" aria-label={t('Main menu')}>
        <div className="container-x flex items-center gap-1 py-1.5">
          <NavLink to="/" end className={link}>{t('Home')}</NavLink>
          <NavLink to="/shop" end className={link}>{t('All products')}</NavLink>
          {categories.map((c) => (
            <Link key={c.id} to={`/shop?category=${encodeURIComponent(c.id)}`} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-600 transition hover:bg-ink-50 hover:text-ink-900">
              {t(c.id)}
            </Link>
          ))}
          <div className="ms-auto flex items-center gap-1">
            <NavLink to="/track" className={link}>{t('Track order')}</NavLink>
            <NavLink to="/about" className={link}>{t('About')}</NavLink>
            <NavLink to="/contact" className={link}>{t('Contact')}</NavLink>
          </div>
        </div>
      </nav>

      {/* mobile drawer */}
      <div className={`fixed inset-0 z-50 transition-[visibility] lg:hidden ${menu ? 'visible' : 'pointer-events-none invisible delay-300'}`} aria-hidden={!menu}>
        <div onClick={() => setMenu(false)} className={`absolute inset-0 bg-black/50 transition-opacity ${menu ? 'opacity-100' : 'opacity-0'}`} />
        <aside ref={menuPanel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('Menu')} className={`absolute inset-y-0 start-0 flex w-[84%] max-w-xs flex-col bg-white shadow-2xl outline-none transition-transform duration-300 ${menu ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'}`}>
          <div className="flex items-center justify-between bg-ink-900 px-4 py-3">
            <Logo className="h-8" />
            <button onClick={() => setMenu(false)} className="grid h-9 w-9 place-items-center rounded-lg text-white hover:bg-white/10" aria-label={t('Close menu')}><X className="h-5 w-5" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <MobileLink to="/">{t('Home')}</MobileLink>
            <MobileLink to="/shop">{t('All products')}</MobileLink>
            <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-400">{t('Categories')}</p>
            {categories.map((c) => (
              <MobileLink key={c.id} to={`/shop?category=${encodeURIComponent(c.id)}`} icon={c.icon}>{t(c.id)}</MobileLink>
            ))}
            <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-400">{t('Company')}</p>
            <MobileLink to="/sell">{t('Sell / Trade-in your phone')}</MobileLink>
            <MobileLink to={user ? '/account' : '/login'}>{user ? `${t('My account')} (${user.name.split(' ')[0]})` : t('Log in / Sign up')}</MobileLink>
            <MobileLink to="/track">{t('Track an order')}</MobileLink>
            <MobileLink to="/about">{t('About us')}</MobileLink>
            <MobileLink to="/contact">{t('Contact')}</MobileLink>
          </div>
          <div className="space-y-2 border-t border-ink-200 p-4">
            <a href={waLink(settings, t('Hi BARQ, I have a question.'))} target="_blank" rel="noreferrer" className="btn-wa w-full"><MessageCircle className="h-4 w-4" /> {t('Chat on WhatsApp')}</a>
            <a href={telLink(settings)} className="btn-outline w-full"><Phone className="h-4 w-4" /> <span dir="ltr">{settings.phone}</span></a>
          </div>
        </aside>
      </div>
    </header>
  )
}

function MobileLink({ to, children, icon }) {
  return (
    <NavLink to={to} end className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-800 hover:bg-ink-50'}`}>
      {icon && <CategoryIcon name={icon} className="h-4 w-4 text-ink-400" />}
      {children}
    </NavLink>
  )
}

function CartDrawer() {
  const { open, setOpen, items, subtotal, setQty, remove } = useCart()
  const { settings } = useStore()
  const { t } = useT()
  const { P } = useSite()
  const nav = useNavigate()
  const delivery = deliveryFor(settings, subtotal)
  const freeAt = Number(settings.freeDeliveryThreshold) || 0

  const panel = useOverlay(open, () => setOpen(false))

  return (
    <div className={`fixed inset-0 z-[60] transition-[visibility] ${open ? 'visible' : 'pointer-events-none invisible delay-300'}`} aria-hidden={!open}>
      <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/50 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('Shopping cart')} className={`absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-white shadow-2xl outline-none transition-transform duration-300 ${open ? 'translate-x-0' : 'ltr:translate-x-full rtl:-translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-ink-200 px-5 py-4">
          <h2 className="text-lg font-extrabold">{t('Your cart')} <span className="text-ink-400">({items.length})</span></h2>
          <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-ink-100" aria-label={t('Close cart')}><X className="h-5 w-5" /></button>
        </div>

        {items.length === 0 ? (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-ink-300" />
              <p className="font-bold">{t('Your cart is empty')}</p>
              <p className="mt-1 text-sm text-ink-500">{t('Find your next iPhone at the best price.')}</p>
              <button onClick={() => { setOpen(false); nav('/shop') }} className="btn-bolt mt-5">{t('Start shopping')}</button>
            </div>
          </div>
        ) : (
          <>
            {freeAt > 0 && (
              <div className="border-b border-ink-100 bg-brand-50 px-5 py-3 text-xs font-semibold text-brand-700">
                {subtotal >= freeAt ? (
                  <span className="flex items-center gap-1.5"><Check className="h-4 w-4" /> {t("You've unlocked free delivery!")}</span>
                ) : (
                  <>
                    {t('Add {amount} more for free delivery', { amount: money(freeAt - subtotal) })}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-brand-400 transition-all" style={{ width: `${Math.min(100, (subtotal / freeAt) * 100)}%` }} /></div>
                  </>
                )}
              </div>
            )}
            <ul className="flex-1 divide-y divide-ink-100 overflow-y-auto px-5">
              {items.map(({ product: p, qty }) => (
                <li key={p.id} className="flex gap-3 py-4">
                  <Link to={`/product/${p.id}`} onClick={() => setOpen(false)}>
                    <ProductImage product={p} className="h-20 w-20 shrink-0 rounded-xl border border-ink-100 p-1" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-bold leading-snug hover:text-brand-600">{P(p, 'name')}</Link>
                    <p className="mt-0.5 text-xs text-ink-500">{[p.storage, p.color, p.condition && t(p.condition)].filter(Boolean).join(' · ')}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <div className="flex items-center rounded-lg border border-ink-200">
                        <button onClick={() => setQty(p.id, qty - 1)} className="grid h-8 w-8 place-items-center hover:bg-ink-50" aria-label={t('Decrease quantity of {name}', { name: P(p, 'name') })}><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-7 text-center text-sm font-bold">{qty}</span>
                        <button onClick={() => setQty(p.id, Math.min(Number(p.stock), qty + 1))} disabled={qty >= Number(p.stock)} className="grid h-8 w-8 place-items-center hover:bg-ink-50 disabled:opacity-30" aria-label={t('Increase quantity of {name}', { name: P(p, 'name') })}><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <span className="whitespace-nowrap text-sm font-extrabold">{money(p.price * qty)}</span>
                    </div>
                  </div>
                  <button onClick={() => remove(p.id)} className="self-start rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600" aria-label={t('Remove {name}', { name: P(p, 'name') })}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
            <div className="space-y-2 border-t border-ink-200 bg-ink-50 p-5">
              <Row label={t('Subtotal')} value={money(subtotal)} />
              <Row label={t('Delivery')} value={delivery === 0 ? t('FREE') : money(delivery)} />
              <div className="flex items-center justify-between border-t border-ink-200 pt-3 text-base font-extrabold">
                <span>{t('Total')}</span><span>{money(subtotal + delivery)}</span>
              </div>
              <p className="text-[11px] text-ink-400">{t('All prices include 5% VAT.')}</p>
              <button onClick={() => { setOpen(false); nav('/checkout') }} className="btn-bolt w-full py-3.5 text-base">{t('Checkout')}</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

const Row = ({ label, value }) => (
  <div className="flex items-center justify-between text-sm text-ink-600"><span>{label}</span><span className="font-semibold text-ink-900">{value}</span></div>
)

function Footer() {
  const { settings, categories } = useStore()
  const { t } = useT()
  const { S, txt } = useSite()
  return (
    <footer className="mt-16 bg-ink-900 text-ink-300">
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="h-10" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{S('tagline')}. {txt('footerAbout')}</p>
          <div className="mt-5 flex gap-2">
            {settings.instagram && <Social href={settings.instagram} label="Instagram"><InstagramIcon className="h-4 w-4" /></Social>}
            {settings.facebook && <Social href={settings.facebook} label="Facebook"><FacebookIcon className="h-4 w-4" /></Social>}
            <Social href={waLink(settings)} label="WhatsApp"><MessageCircle className="h-4 w-4" /></Social>
          </div>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">{t('Shop')}</h3>
          <ul className="space-y-2.5 text-sm">
            {categories.map((c) => <li key={c.id}><Link className="inline-block py-1 hover:text-brand-300" to={`/shop?category=${encodeURIComponent(c.id)}`}>{t(c.id)}</Link></li>)}
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/shop">{t('All products')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">{t('Company')}</h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/sell">{t('Sell / Trade-in')}</Link></li>
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/account">{t('My account')}</Link></li>
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/track">{t('Track order')}</Link></li>
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/about">{t('About BARQ')}</Link></li>
            <li><Link className="inline-block py-1 hover:text-brand-300" to="/contact">{t('Contact us')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">{t('Visit & contact')}</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {S('address')}</li>
            <li className="flex gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {S('hours')}</li>
            <li><a href={telLink(settings)} className="flex gap-2.5 hover:text-brand-300"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> <span dir="ltr">{settings.phone}</span></a></li>
            <li><a href={`mailto:${settings.email}`} className="flex gap-2.5 break-all hover:text-brand-300"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {settings.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-400 sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.storeName}. {t('All rights reserved. Prices in AED, inclusive of 5% VAT.')}</p>
        </div>
      </div>
    </footer>
  )
}

const Social = ({ href, label, children }) => (
  <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-brand-400 hover:text-ink-900">{children}</a>
)

function WhatsAppFloat() {
  const { settings } = useStore()
  const { t } = useT()
  const { pathname } = useLocation()
  const lifted = pathname.startsWith('/product/') // keep clear of the sticky buy bar on mobile
  return (
    <a
      href={waLink(settings, t('Hi BARQ, I would like to know more about your products.'))}
      target="_blank"
      rel="noreferrer"
      aria-label={t('Chat on WhatsApp')}
      className={`fixed end-4 z-30 grid h-12 w-12 place-items-center sm:h-14 sm:w-14 rounded-full bg-[#25D366] text-white shadow-xl shadow-green-900/30 transition hover:scale-105 sm:bottom-6 sm:end-6 ${lifted ? 'bottom-24 lg:bottom-6' : 'bottom-4'}`}
    >
      <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />
    </a>
  )
}

function Toast() {
  const { toast } = useCart()
  const { t } = useT()
  if (!toast) return null
  return (
    <div className="fixed inset-x-0 bottom-20 z-[70] flex justify-center px-4">
      <div className="fade-up flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl">
        <Check className="h-4 w-4 text-bolt" /> {t('{name} added to cart', { name: toast.name })}
      </div>
    </div>
  )
}

export default function Layout({ children }) {
  const { error, products, loading } = useStore()
  const { t } = useT()
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <AnnouncementBar />
      <Header />
      {error && !loading && products.length === 0 && (
        <div className="bg-red-50 py-2 text-center text-sm font-semibold text-red-700">{t('Could not load products:')} {error}</div>
      )}
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
      <Toast />
    </div>
  )
}
