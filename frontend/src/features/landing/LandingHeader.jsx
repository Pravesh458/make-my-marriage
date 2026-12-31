import { useRef, useState } from 'react'
import { Link } from 'react-router'

const pageLinks = [
  ['#features', 'Features'],
  ['#how-it-works', 'How it works'],
]

const navLink = 'rounded-control text-label-md transition-colors duration-150 motion-reduce:transition-none'
const primaryLink = 'inline-flex items-center justify-center rounded-control bg-primary text-label-md text-white shadow-xs hover:bg-primary-hover'

export default function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)

  function closeMenuOnEscape(event) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      menuButton.current?.focus()
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-outline-subtle bg-ivory" onKeyDown={closeMenuOnEscape}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-page-margin py-3 md:px-8 md:py-4">
        <a href="#top" onClick={() => setMenuOpen(false)} className="flex min-w-0 items-center gap-2.5 rounded-control md:gap-3">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="size-[26px] shrink-0 md:size-8">
            <path d="M16 3C11.5 7.5 8 12.2 8 18.5C8 23.7467 11.5817 28 16 28C20.4183 28 24 23.7467 24 18.5C24 12.2 20.5 7.5 16 3Z" stroke="var(--color-primary)" strokeWidth="1.5" />
            <circle cx="13.5" cy="18.5" r="4" stroke="var(--color-primary)" strokeWidth="1.4" />
            <circle cx="18.5" cy="18.5" r="4" stroke="var(--color-blush)" strokeWidth="1.6" />
          </svg>
          <span className="font-display text-title-md whitespace-nowrap md:text-title-lg md:tracking-tight">Make My Marriage</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {pageLinks.map(([href, label]) => (
            <a key={href} href={href} className={`${navLink} px-1 py-1 text-muted hover:text-ink`}>{label}</a>
          ))}
          <Link to="/login" className={`${navLink} px-2 py-1.5 hover:text-primary`}>Log in</Link>
          <Link to="/register" className={`${primaryLink} px-5 py-2.5`}>Create your wedding</Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <Link to="/login" className={`${navLink} inline-flex min-h-10 items-center px-3 hover:text-primary`}>Log in</Link>
          <button
            ref={menuButton}
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-control border border-outline-subtle bg-white"
            onClick={() => setMenuOpen(open => !open)}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-title-md">{menuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
        className={`${menuOpen ? 'flex' : 'hidden'} flex-col gap-3 border-t border-outline-subtle bg-white px-page-margin py-4 md:hidden`}
      >
        {pageLinks.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-control py-1.5 text-label-lg">{label}</a>
        ))}
        <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-control py-1.5 text-label-lg">Log in</Link>
        <Link to="/register" onClick={() => setMenuOpen(false)} className={`${primaryLink} mt-1 px-5 py-3`}>Create your wedding</Link>
      </nav>
    </header>
  )
}
