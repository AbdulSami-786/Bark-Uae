import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { ConditionBadge, ProductImage } from './ui'
import { discountPct, money, productUrl } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useT } from '../lib/i18n'
import { useSite } from '../lib/useSite'

export default function ProductCard({ product: p }) {
  const { add } = useCart()
  const { t } = useT()
  const { P } = useSite()
  const off = discountPct(p)
  const out = Number(p.stock) <= 0
  const low = !out && Number(p.stock) <= 3

  return (
    <article className="group card relative flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink-900/5">
      <Link to={productUrl(p)} className="relative block aspect-square" aria-label={P(p, 'name')}>
        <ProductImage product={p} className="h-full w-full p-3 transition duration-300 group-hover:scale-[1.03]" />
        <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-md bg-red-600 px-1.5 py-0.5 text-[11px] font-extrabold text-white">-{off}%</span>}
          {p.badge && <span className="rounded-md bg-ink-900 px-1.5 py-0.5 text-[11px] font-bold text-bolt">{p.badge}</span>}
        </div>
        {out && (
          <div className="absolute inset-0 grid place-items-center bg-white/70 backdrop-blur-[1px]">
            <span className="rounded-full bg-ink-900 px-3 py-1 text-xs font-bold text-white">{t('Sold out')}</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[11px] font-bold uppercase tracking-wide text-ink-400">{p.brand}</span>
          <ConditionBadge value={p.condition} />
        </div>
        <Link to={productUrl(p)} className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-ink-900 hover:text-brand-600 sm:text-[15px]">
          {P(p, 'name')}
        </Link>
        <p className="mt-1 truncate text-xs text-ink-500">{[p.storage, p.color].filter(Boolean).join(' · ') || ' '}</p>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-extrabold text-ink-900 sm:text-lg">{money(p.price)}</span>
            {p.oldPrice > p.price && <span className="text-xs text-ink-400 line-through">{money(p.oldPrice)}</span>}
          </div>
          {low && <p className="mt-0.5 text-[11px] font-bold text-orange-600">{t('Only {n} left', { n: p.stock })}</p>}
          <button
            onClick={() => add(p)}
            disabled={out}
            className="btn-dark btn-sm mt-3 w-full whitespace-nowrap"
            aria-label={t('Add {name} to cart', { name: P(p, 'name') })}
          >
            <ShoppingBag className="h-4 w-4 max-[359px]:hidden" />
            {out ? t('Sold out') : t('Add to cart')}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-square" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-4 w-4/5 rounded" />
        <div className="skeleton h-5 w-1/2 rounded" />
        <div className="skeleton h-9 w-full rounded-xl" />
      </div>
    </div>
  )
}
