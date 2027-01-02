import { Link } from 'react-router'

export default function AccountBrandLink({ className = 'gap-3 lg:gap-4', markClass = 'size-6 lg:size-8', wordmarkClass = '' }) {
  return (
    <Link to="/" className={`relative inline-flex min-h-7 items-center rounded-control focus-visible:outline-blush ${className}`}>
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={`shrink-0 ${markClass}`}>
        <path d="M16 3C11.5 7.5 8 12.2 8 18.5C8 23.7467 11.5817 28 16 28C20.4183 28 24 23.7467 24 18.5C24 12.2 20.5 7.5 16 3Z" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="13.5" cy="18.5" r="4" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="18.5" cy="18.5" r="4" stroke="var(--color-blush)" strokeWidth="1.6" />
      </svg>
      <span className={`font-display text-title-md lg:text-title-lg ${wordmarkClass}`}>Make My Marriage</span>
    </Link>
  )
}
