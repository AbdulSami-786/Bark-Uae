import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext'

const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)
const KEY = 'barq_cart_v1'

export function CartProvider({ children }) {
  const { products } = useStore()
  const [lines, setLines] = useState(() => {
    try {
      // only keep well-formed lines – anything else in storage must never crash the site
      const raw = JSON.parse(localStorage.getItem(KEY))
      return Array.isArray(raw)
        ? raw.filter((l) => l && typeof l.id === 'string' && Number.isFinite(Number(l.qty))).map((l) => ({ id: l.id, qty: Math.max(1, Math.floor(Number(l.qty))) }))
        : []
    } catch {
      return []
    }
  })
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* storage full or blocked (private mode) – the cart still works for this visit */
    }
  }, [lines])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  // Join with live product data so prices/stock are always current.
  const items = useMemo(
    () =>
      lines
        .map((l) => {
          const product = products.find((p) => p.id === l.id)
          return product ? { product, qty: Math.max(1, Math.min(l.qty, Number(product.stock) || 1)) } : null
        })
        .filter((x) => x && Number(x.product.stock) > 0),
    [lines, products],
  )

  /** Adds up to the stock that is really left (counting what is already in the cart). Returns how many were added. */
  const add = useCallback(
    (product, qty = 1, openDrawer = true) => {
      const max = Math.floor(Number(product.stock)) || 0
      const have = lines.find((l) => l.id === product.id)?.qty || 0
      const room = Math.max(0, max - have)
      const n = Math.min(Math.max(1, Math.floor(Number(qty)) || 1), room)
      if (max <= 0) return 0
      if (n > 0) setLines((prev) => (prev.some((l) => l.id === product.id) ? prev.map((l) => (l.id === product.id ? { ...l, qty: l.qty + n } : l)) : [...prev, { id: product.id, qty: n }]))
      const name = product.nameAr && document.documentElement.lang === 'ar' ? product.nameAr : product.name
      if (n < qty) setToast({ name, note: { added: n, max } }) // asked for more than is in stock
      else if (openDrawer) setOpen(true)
      else setToast({ name })
      if (openDrawer && n > 0) setOpen(true)
      return n
    },
    [lines],
  )

  const setQty = useCallback((id, qty) => {
    setLines((prev) => (qty <= 0 ? prev.filter((l) => l.id !== id) : prev.map((l) => (l.id === id ? { ...l, qty: Math.floor(qty) } : l))))
  }, [])
  const remove = useCallback((id) => setLines((prev) => prev.filter((l) => l.id !== id)), [])
  const clear = useCallback(() => setLines([]), [])

  const count = items.reduce((s, i) => s + i.qty, 0)
  const subtotal = items.reduce((s, i) => s + i.qty * Number(i.product.price), 0)

  const value = { items, count, subtotal, add, setQty, remove, clear, open, setOpen, toast, setToast }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
