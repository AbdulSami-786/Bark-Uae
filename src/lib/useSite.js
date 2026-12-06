import { useMemo } from 'react'
import { useStore } from '../context/StoreContext'
import { useT } from './i18n'
import { TEXT_DEFAULTS } from './siteConfig'

/** Localised access to admin-editable texts, settings and form labels. */
export function useSite() {
  const { config, settings } = useStore()
  const { lang, t } = useT()
  return useMemo(() => {
    const isAr = lang === 'ar'
    return {
      config,
      lang,
      /** admin-editable website text */
      txt: (key) => {
        const o = config.texts[key] || {}
        const en = (o.en || '').trim()
        const ar = (o.ar || '').trim()
        if (isAr) return ar || en || t(TEXT_DEFAULTS[key]?.en || '')
        return en || TEXT_DEFAULTS[key]?.en || ''
      },
      /** {en, ar} pair stored by the admin */
      L: (o) => (isAr ? (o?.ar || '').trim() || t(o?.en || '') : o?.en || ''),
      /** setting with an optional Arabic twin (address ➜ addressAr) */
      S: (k) => (isAr ? (settings[`${k}Ar`] || '').trim() || t(settings[k] || '') : settings[k]),
      /** product text with Arabic twin */
      P: (p, k) => (isAr && p?.[`${k}Ar`] ? p[`${k}Ar`] : p?.[k]),
    }
  }, [config, settings, lang, t])
}
