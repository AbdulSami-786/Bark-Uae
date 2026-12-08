// Browser-only stand-in for the Google Apps Script API. Used when API_URL in src/lib/config.js is empty.
// NOTE: passwords here are only lightly obscured – this is demo data in your own browser.
import { SEED_PRODUCTS, SEED_SETTINGS } from '../data/seed'
import { DEFAULT_SETTINGS } from './config'
import { DEFAULT_CITIES, DEFAULT_SLOTS } from './siteConfig'

const KEY = 'barq_demo_db_v2'
export const DEMO_ADMIN = { email: 'admin@barq.ae', password: 'admin123' }

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  const db = { products: SEED_PRODUCTS, orders: [], requests: [], users: [demoAdminUser()], settings: { ...DEFAULT_SETTINGS, ...SEED_SETTINGS } }
  save(db)
  return db
}

function save(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    throw new Error('Demo storage is full. Remove some images or connect the Google Sheet backend.')
  }
}

const obscure = (pw) => btoa(unescape(encodeURIComponent(`barq:${pw}`)))
const demoAdminUser = () => ({ id: 'UDEMOADMIN', createdAt: new Date().toISOString(), name: 'Demo Admin', email: DEMO_ADMIN.email, phone: '+971 50 000 0001', address: '', emirate: '', role: 'admin', passHash: obscure(DEMO_ADMIN.password) })
const uid = (p) => `${p}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`
const code = (p) => `${p}-${Math.floor(100000 + Math.random() * 900000)}`
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const last9 = (v) => String(v || '').replace(/\D/g, '').slice(-9)
const nowIso = () => new Date().toISOString()
const pushHist = (item, status, note) => {
  item.history = [...(item.history || []), { status, at: nowIso(), ...(note ? { note } : {}) }]
}
const publicUser = ({ passHash, ...u }) => u // eslint-disable-line no-unused-vars

function fail(msg, code) {
  const e = new Error(msg)
  if (code) e.code = code
  return e
}
function userFrom(db, token) {
  const u = token && String(token).startsWith('u:') ? db.users.find((x) => x.id === token.slice(2)) : null
  if (!u) throw fail('Please log in again.', 'AUTH')
  return u
}
// Admin = a normal account with role "admin".
function adminOnly(p) {
  const db = load()
  const u = userFrom(db, p.userToken)
  if (u.role !== 'admin') throw fail('Your account does not have admin access.', 'FORBIDDEN')
  return u
}
function requireCustomer(db, token) {
  const u = userFrom(db, token) // throws AUTH when missing / invalid
  if (u.role === 'admin') throw fail('Admin accounts cannot place orders or requests. Please use a customer account.')
  return u
}
function rejectAdmin(db, token) {
  try {
    if (token && userFrom(db, token).role === 'admin') throw fail('Admin accounts cannot place orders or requests. Please use a customer account.')
  } catch (e) {
    if (e.code !== 'AUTH') throw e
  }
}
const optionalUserId = (db, token) => {
  try {
    return userFrom(db, token).id
  } catch {
    return ''
  }
}

export async function demoCall(action, p = {}) {
  await wait()
  const db = load()
  db.users ||= []
  if (!db.users.some((u) => u.role === 'admin')) db.users.unshift(demoAdminUser())
  switch (action) {
    case 'bootstrap':
      return { products: db.products.filter((x) => x.active), settings: db.settings, config: db.config || null }

    case 'createOrder': {
      requireCustomer(db, p.userToken)
      const order = { id: code('BQ'), createdAt: nowIso(), status: 'New', trackingNote: '', userId: optionalUserId(db, p.userToken), ...p.order }
      pushHist(order, 'New')
      for (const it of order.items) {
        const prod = db.products.find((x) => x.id === it.id)
        if (prod) prod.stock = Math.max(0, Number(prod.stock) - it.qty)
      }
      db.orders.unshift(order)
      save(db)
      return { id: order.id }
    }

    case 'createRequest': {
      if (p.request && p.request.type === 'Enquiry') rejectAdmin(db, p.userToken)
      else requireCustomer(db, p.userToken)
      const { images, ...rest } = p.request
      const r = { id: code('RQ'), createdAt: nowIso(), status: 'New', userId: optionalUserId(db, p.userToken), ...rest, images: (images || []).slice(0, 4) }
      pushHist(r, 'New')
      db.requests.unshift(r)
      save(db)
      return { id: r.id }
    }

    // ---------- customer accounts ----------
    case 'userSignup': {
      const email = String(p.email || '').trim().toLowerCase()
      if (db.users.some((u) => u.email === email)) throw fail('An account with this email already exists. Please log in.')
      if (db.users.some((u) => last9(u.phone) === last9(p.phone))) throw fail('An account with this phone number already exists. Please log in.')
      if (String(p.password || '').length < 8) throw fail('Password must be at least 8 characters.')
      const u = { id: uid('U'), createdAt: nowIso(), name: p.name.trim(), email, phone: p.phone.trim(), address: '', emirate: '', role: 'user', passHash: obscure(p.password) }
      db.users.unshift(u)
      save(db)
      return { token: `u:${u.id}`, user: publicUser(u) }
    }

    case 'userLogin': {
      const ident = String(p.identifier || '').trim().toLowerCase()
      const u = db.users.find((x) => x.email === ident || (last9(ident).length === 9 && last9(x.phone) === last9(ident)))
      if (!u || u.passHash !== obscure(p.password)) throw fail('Incorrect email/phone or password.')
      return { token: `u:${u.id}`, user: publicUser(u) }
    }

    case 'userMe': {
      const u = userFrom(db, p.userToken)
      return { user: publicUser(u), orders: db.orders.filter((o) => o.userId === u.id), requests: db.requests.filter((r) => r.userId === u.id) }
    }

    case 'userUpdate': {
      const u = userFrom(db, p.userToken)
      if (db.users.some((x) => x.id !== u.id && last9(x.phone) === last9(p.profile.phone))) throw fail('That phone number is used by another account.')
      Object.assign(u, { name: p.profile.name.trim(), phone: p.profile.phone.trim(), address: p.profile.address || '', emirate: p.profile.emirate || '' })
      save(db)
      return { user: publicUser(u) }
    }

    case 'userChangePassword': {
      const u = userFrom(db, p.userToken)
      if (u.passHash !== obscure(p.current)) throw fail('Your current password is incorrect.')
      if (String(p.next || '').length < 8) throw fail('New password must be at least 8 characters.')
      u.passHash = obscure(p.next)
      save(db)
      return { token: 'u:' + u.id }
    }

    case 'trackLookup': {
      const ref = String(p.id || '').trim().toUpperCase()
      const list = ref.startsWith('BQ-') ? db.orders : ref.startsWith('RQ-') ? db.requests : []
      const item = list.find((x) => x.id.toUpperCase() === ref)
      if (!item || last9(item.phone).length < 9 || last9(item.phone) !== last9(p.phone)) throw fail('We could not find a match. Check the reference number and the phone number you used.')
      return { kind: ref.startsWith('BQ-') ? 'order' : 'request', item }
    }

    case 'respondQuote': {
      const r = db.requests.find((x) => x.id === p.id)
      if (!r) throw fail('Request not found.')
      const allowed = p.userToken ? r.userId && r.userId === userFrom(db, p.userToken).id : last9(r.phone) === last9(p.phone)
      if (!allowed) throw fail('You are not allowed to respond to this quote.')
      if (r.status !== 'Quoted') throw fail('This quote is no longer open.')
      if (r.quoteExpires && new Date(r.quoteExpires) < new Date()) throw fail('This quote has expired. Please contact us for a new one.')
      const resp = p.response === 'Accepted' ? 'Accepted' : 'Declined'
      let note = `Customer ${resp.toLowerCase()} the quote`
      if (resp === 'Accepted') {
        const handover = p.handover === 'home' ? 'home' : 'shop'
        r.handover = handover
        r.location = null
        if (handover === 'home') {
          const cities = Array.isArray(db.config?.cities) ? db.config.cities : DEFAULT_CITIES
          const L = p.location || {}
          const c = String(L.city || '').trim()
          if (!cities.some((x) => x.en === c || x.ar === c)) throw fail('Please choose your city from the list.')
          const slots = Array.isArray(db.config?.slots) ? db.config.slots : DEFAULT_SLOTS
          const maxDays = Math.min(30, Math.max(1, Math.floor(Number(db.config?.visitDays)) || 7))
          const today = new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 10)
          const last = new Date(Date.now() + 4 * 3600000 + maxDays * 86400000).toISOString().slice(0, 10)
          const date = String(L.date || '')
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > last) throw fail('Please choose a visit day from the list.')
          const slot = String(L.slot || '').trim()
          if (slots.length && !slots.some((x) => x.en === slot || x.ar === slot)) throw fail('Please choose a time slot from the list.')
          const loc = { city: c, street: String(L.street || '').trim().slice(0, 80), address: String(L.address || '').trim().slice(0, 160), plot: String(L.plot || '').trim().slice(0, 30), floor: String(L.floor || '').trim().slice(0, 20), date, slot }
          if (loc.street.length < 2 || loc.address.length < 4 || !loc.plot) throw fail('Please fill in your street, address and plot number.')
          r.location = loc
          note += ' – home visit'
        } else note += ' – will visit the shop'
      }
      r.status = resp
      r.response = resp
      pushHist(r, resp, note)
      save(db)
      return {}
    }

    // ---------- admin (requires a logged-in account with role admin) ----------
    case 'adminData':
      adminOnly(p)
      return { products: db.products, orders: db.orders, requests: db.requests, users: db.users.map(publicUser), settings: db.settings, config: db.config || null }

    case 'saveProduct': {
      adminOnly(p)
      const prod = { ...p.product }
      if (String(prod.name || '').trim().length < 2) throw fail('Product name is required.')
      if (!(Number(prod.price) > 0)) throw fail('Price must be above 0.')
      if (!(Number(prod.oldPrice) > Number(prod.price))) prod.oldPrice = 0 // a "was" price only makes sense when it is higher
      prod.stock = Math.max(0, Math.floor(Number(prod.stock) || 0))
      const t = nowIso()
      if (prod.id) {
        const i = db.products.findIndex((x) => x.id === prod.id)
        if (i < 0) throw fail('Product not found.')
        db.products[i] = { ...db.products[i], ...prod, updatedAt: t }
      } else {
        prod.id = uid('P')
        prod.createdAt = t
        prod.updatedAt = t
        db.products.unshift(prod)
      }
      save(db)
      return { product: db.products.find((x) => x.id === prod.id) }
    }

    case 'deleteProduct':
      adminOnly(p)
      db.products = db.products.filter((x) => x.id !== p.id)
      save(db)
      return {}

    case 'setOrderStatus': {
      adminOnly(p)
      const o = db.orders.find((x) => x.id === p.id)
      if (!o) throw fail('Order not found.')
      if (p.status === o.status) return {}
      if (p.status === 'Cancelled' || o.status === 'Cancelled') {
        const sign = p.status === 'Cancelled' ? 1 : -1 // cancel returns stock, reviving takes it again
        o.items.forEach((it) => {
          const pr = db.products.find((x) => x.id === it.id)
          if (pr) pr.stock = Math.max(0, Number(pr.stock) + sign * it.qty)
        })
      }
      o.status = p.status
      pushHist(o, p.status, p.note)
      save(db)
      return {}
    }

    case 'setOrderNote': {
      adminOnly(p)
      const o = db.orders.find((x) => x.id === p.id)
      if (!o) throw fail('Order not found.')
      o.trackingNote = String(p.note || '').slice(0, 300)
      save(db)
      return {}
    }

    case 'deleteOrder':
      adminOnly(p)
      db.orders = db.orders.filter((x) => x.id !== p.id)
      save(db)
      return {}

    case 'setRequestStatus': {
      adminOnly(p)
      const r = db.requests.find((x) => x.id === p.id)
      if (r && r.status !== p.status) {
        r.status = p.status
        pushHist(r, p.status)
      }
      save(db)
      return {}
    }

    case 'sendQuote': {
      adminOnly(p)
      const r = db.requests.find((x) => x.id === p.id)
      if (!r) throw fail('Request not found.')
      const amt = Math.round(Number(p.amount))
      if (!(amt > 0)) throw fail('Enter a quote amount above 0.')
      const days = Math.min(30, Math.max(1, Math.floor(Number(p.validDays) || 3)))
      Object.assign(r, { status: 'Quoted', response: '', quoteAmount: amt, quoteNote: String(p.note || '').slice(0, 400), quotedAt: nowIso(), quoteExpires: new Date(Date.now() + days * 86400000).toISOString() })
      pushHist(r, 'Quoted', `Quote: AED ${amt}`)
      save(db)
      return {}
    }

    case 'deleteRequest':
      adminOnly(p)
      db.requests = db.requests.filter((x) => x.id !== p.id)
      save(db)
      return {}

    case 'resetUserPassword': {
      adminOnly(p)
      const u = db.users.find((x) => x.id === p.id)
      if (!u) throw fail('Customer not found.')
      const temp = Math.random().toString(36).slice(2, 12)
      u.passHash = obscure(temp)
      save(db)
      return { password: temp }
    }

    case 'setUserRole': {
      const me = adminOnly(p)
      const u = db.users.find((x) => x.id === p.id)
      if (!u) throw fail('Customer not found.')
      if (p.role === 'user') {
        if (u.id === me.id) throw fail('You cannot remove your own admin access.')
        if (u.role === 'admin' && db.users.filter((x) => x.role === 'admin').length < 2) throw fail('At least one admin is required.')
      }
      u.role = p.role === 'admin' ? 'admin' : 'user'
      save(db)
      return {}
    }

    case 'deleteUser': {
      const me = adminOnly(p)
      const u = db.users.find((x) => x.id === p.id)
      if (!u) throw fail('Customer not found.')
      if (u.id === me.id) throw fail('You cannot delete your own account.')
      if (u.role === 'admin') throw fail('Remove admin access first, then delete this account.')
      db.users = db.users.filter((x) => x.id !== p.id)
      save(db)
      return {}
    }

    case 'saveSettings':
      adminOnly(p)
      db.settings = { ...db.settings, ...p.settings }
      save(db)
      return { settings: db.settings }

    case 'saveSiteConfig':
      adminOnly(p)
      db.config = p.config
      save(db)
      return { config: db.config }

    case 'uploadImage':
      adminOnly(p)
      return { url: p.dataUrl }

    case 'resetDemo':
      localStorage.removeItem(KEY)
      return {}

    default:
      throw fail(`Unknown action: ${action}`)
  }
}
