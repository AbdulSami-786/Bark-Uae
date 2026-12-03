import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchStore, readCache } from '../lib/api'
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../lib/config'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const cached = useMemo(() => readCache(), [])
  const [products, setProducts] = useState(cached?.products || [])
  const [settings, setSettings] = useState(cached?.settings || DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const data = await fetchStore()
      setProducts(data.products)
      setSettings(data.settings)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(() => {
    const live = products.filter((p) => p.active !== false)
    const usedCats = [...new Set(live.map((p) => p.category).filter(Boolean))]
    const defaults = DEFAULT_CATEGORIES.filter((c) => usedCats.includes(c.id))
    const extra = usedCats.filter((c) => !DEFAULT_CATEGORIES.some((d) => d.id === c)).map((id) => ({ id, icon: 'package', blurb: '' }))
    const categories = [...defaults, ...extra]
    const brands = [...new Set(live.map((p) => p.brand).filter(Boolean))].sort()
    return { products: live, settings, categories, brands, loading, error, refresh }
  }, [products, settings, loading, error, refresh])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
