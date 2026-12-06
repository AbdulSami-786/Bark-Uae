import { API_URL, DEMO, DEFAULT_SETTINGS } from './config'
import { demoCall } from './demoBackend'

async function remote(action, payload = {}) {
  let res
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000) // Apps Script can be slow on a cold start, but never hang forever
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      // text/plain avoids a CORS pre-flight, which Apps Script cannot answer.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
      signal: ctrl.signal,
    })
  } catch (e) {
    throw new Error(e?.name === 'AbortError' ? 'The server took too long to answer. Please try again.' : 'Cannot reach the server. Check your internet connection.')
  } finally {
    clearTimeout(timer)
  }
  let json
  try {
    json = await res.json()
  } catch {
    throw new Error('Unexpected server response. Make sure the Apps Script is deployed for "Anyone".')
  }
  if (!json.ok) {
    const e = new Error(json.error || 'Request failed')
    e.code = json.code
    throw e
  }
  return json.data
}

export const call = (action, payload) => (DEMO ? demoCall(action, payload) : remote(action, payload))

const CACHE_KEY = 'barq_store_cache_v1'

export function readCache() {
  if (DEMO) return null
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY))
    if (!c || !Array.isArray(c.products) || typeof c.settings !== 'object' || !c.settings) return null
    return { products: c.products.filter((p) => p && typeof p === 'object' && p.id), settings: { ...DEFAULT_SETTINGS, ...c.settings }, config: c.config || null }
  } catch {
    return null
  }
}

export async function fetchStore() {
  const data = await call('bootstrap')
  const out = { products: data.products || [], settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) }, config: data.config || null }
  try {
    if (!DEMO) localStorage.setItem(CACHE_KEY, JSON.stringify(out))
  } catch {
    /* quota */
  }
  return out
}

/** Resize + re-encode in the browser so uploads stay small (important for Apps Script). */
export function compressImage(file, max = 1100, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image file.'))
    }
    img.src = url
  })
}
