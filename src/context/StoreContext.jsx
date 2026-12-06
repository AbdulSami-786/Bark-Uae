import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchStore, readCache } from '../lib/api'
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../lib/config'
import { mergeConfig, THEMES } from '../lib/siteConfig'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const cached = useMemo(() => readCache(), [])
  const [products, setProducts] = useState(cached?.products || [])
  const [settings, setSettings] = useState(cached?.settings || DEFAULT_SETTINGS)
  const [rawConfig, setRawConfig] = useState(cached?.config || null)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const data = await fetchStore()
      setProducts(data.products)
      setSettings(data.settings)
      setRawConfig(data.config || null)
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

  const config = useMemo(() => mergeConfig(rawConfig), [rawConfig])

  // Apply the chosen colour theme (CSS variables override the Tailwind tokens).
  useEffect(() => {
    const root = document.documentElement
    const all = new Set(Object.values(THEMES).flatMap((t) => Object.keys(t.vars)))
    all.forEach((k) => root.style.removeProperty(k))
    Object.entries(THEMES[config.theme]?.vars || {}).forEach(([k, v]) => root.style.setProperty(k, v))
  }, [config.theme])

  const value = useMemo(() => {
    const live = products.filter((p) => p.active !== false)
    const usedCats = [...new Set(live.map((p) => p.category).filter(Boolean))]
    const defaults = DEFAULT_CATEGORIES.filter((c) => usedCats.includes(c.id))
    const extra = usedCats.filter((c) => !DEFAULT_CATEGORIES.some((d) => d.id === c)).map((id) => ({ id, icon: 'package', blurb: '' }))
    const categories = [...defaults, ...extra]
    const brands = [...new Set(live.map((p) => p.brand).filter(Boolean))].sort()
    return { products: live, settings, config, categories, brands, loading, error, refresh }
  }, [products, settings, config, loading, error, refresh])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
