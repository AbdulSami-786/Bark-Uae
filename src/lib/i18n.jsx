import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AR } from './ar'
import { setFormatLang } from './format'

const Ctx = createContext(null)
const KEY = 'barq_lang'
const NORM = [[/[‘’]/g, "'"], [/[–—]/g, '-'], [/…/g, '...'], [/[·•]/g, '.']]
const norm = (s) => NORM.reduce((x, [re, to]) => x.replace(re, to), s)

function initialLang() {
  try {
    const s = localStorage.getItem(KEY)
    if (s === 'ar' || s === 'en') return s
  } catch { /* ignore */ }
  return typeof navigator !== 'undefined' && /^ar/i.test(navigator.language || '') ? 'ar' : 'en'
}

export function LangProvider({ children }) {
  const [pref, setPref] = useState(initialLang)
  const { pathname } = useLocation()
  // The admin panel is English / left-to-right only.
  const lang = pathname.startsWith('/admin') ? 'en' : pref
  setFormatLang(lang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const setLang = useCallback((l) => {
    setPref(l)
    try { localStorage.setItem(KEY, l) } catch { /* ignore */ }
  }, [])

  const t = useCallback(
    (s, vars) => {
      let out = lang === 'ar' ? AR[norm(String(s))] ?? s : s
      if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
      return out
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, isAr: lang === 'ar', setLang, t }), [lang, setLang, t])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useT = () => useContext(Ctx)
/** Built-in Arabic for an English string (or undefined). */
export const arOf = (s) => AR[norm(String(s || ''))]

/** Pick the Arabic variant of a stored value when the site is in Arabic and one exists. */
export const pickLang = (lang, en, ar) => (lang === 'ar' && ar ? ar : en)
