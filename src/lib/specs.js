// Pulls numbers out of the free-text "specs" a product has (e.g. "Battery: 4,422 mAh") so shoppers can filter on them.
const find = (p, re) => (p.specs || []).find((s) => re.test(s.k))
const nums = (text, unit) => [...String(text || '').matchAll(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*${unit}`, 'ig'))].map((m) => parseFloat(m[1].replace(/,/g, '')))

export const batteryMah = (p) => {
  const s = find(p, /batter/i)
  const n = s ? nums(s.v, 'mah') : []
  if (n.length) return Math.max(...n)
  const raw = s && parseFloat(String(s.v).replace(/,/g, ''))
  return raw && raw >= 500 ? raw : 0
}
export const cameraMp = (p) => {
  const s = (p.specs || []).filter((x) => /camera|lens|rear|main/i.test(x.k))
  const n = s.flatMap((x) => nums(x.v, '(?:mp|megapixel)'))
  return n.length ? Math.max(...n) : 0
}
/** 0 none · 1 Full HD · 2 4K · 3 8K */
export const videoRank = (p) => {
  const text = (p.specs || []).filter((x) => /video|camera|record/i.test(x.k)).map((x) => x.v).join(' ')
  if (/\b8k\b/i.test(text)) return 3
  if (/\b4k\b|2160p/i.test(text)) return 2
  if (/1080p|full ?hd|\bfhd\b/i.test(text)) return 1
  return 0
}
export const ramGb = (p) => {
  const s = find(p, /^ram\b|memory|^ram$/i)
  const n = s ? nums(s.v, 'gb') : []
  return n.length ? Math.max(...n) : 0
}
export const specText = (p) => (p.specs || []).map((s) => `${s.k} ${s.v}`).join(' ').toLowerCase()

export const hasAny = (products, fn) => products.some((p) => fn(p) > 0)
