import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { useStore } from './context/StoreContext'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Checkout from './pages/Checkout'
import Sell from './pages/Sell'
import Login from './pages/Login'
import Account from './pages/Account'
import Track from './pages/Track'
import { About, Contact, NotFound } from './pages/Info'

// Admin is code-split so shoppers never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'))

const TITLES = {
  '/shop': 'Shop phones, tablets & accessories',
  '/checkout': 'Checkout',
  '/sell': 'Sell or trade-in your phone',
  '/login': 'Log in or create an account',
  '/account': 'My account',
  '/track': 'Track your order',
  '/about': 'About us',
  '/contact': 'Contact us',
}

export default function App() {
  const { pathname } = useLocation()
  const { settings } = useStore()
  const known = pathname === '/' || TITLES[pathname.replace(/\/$/, '')]
  useEffect(() => {
    if (pathname.startsWith('/admin') || pathname.startsWith('/product/')) return // those set their own title
    const name = settings.storeName || 'BARQ'
    const t = pathname === '/' ? `${name} | Buy, Sell & Upgrade iPhones in UAE` : known ? `${TITLES[pathname.replace(/\/$/, '')]} | ${name}` : `Page not found | ${name}`
    document.title = t
  }, [pathname, settings.storeName, known])
  if (pathname.startsWith('/admin')) {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-ink-500">Loading admin…</div>}>
        <AdminApp />
      </Suspense>
    )
  }
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/login" element={<Login />} />
        <Route path="/account" element={<Account />} />
        <Route path="/track" element={<Track />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  )
}
