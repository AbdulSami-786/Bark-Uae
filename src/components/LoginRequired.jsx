import { Link } from 'react-router-dom'
import { LogIn, UserPlus, Lock } from 'lucide-react'
import { useT } from '../lib/i18n'

/** Shown instead of the order / sell form when the visitor is not logged in. */
export default function LoginRequired({ title, text, next, inline = false }) {
  const { t } = useT()
  const n = encodeURIComponent(next)
  return (
    <div className={inline ? '' : 'container-x py-12 sm:py-20'}>
      <div className="card fade-up mx-auto max-w-lg p-8 text-center sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Lock className="h-7 w-7" /></span>
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{title}</h2>
        <p className="mt-2 text-sm text-ink-600">{text}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to={`/login?next=${n}`} className="btn-bolt"><LogIn className="h-4 w-4" /> {t('Log in')}</Link>
          <Link to={`/login?mode=signup&next=${n}`} className="btn-outline"><UserPlus className="h-4 w-4" /> {t('Create account')}</Link>
        </div>
      </div>
    </div>
  )
}
