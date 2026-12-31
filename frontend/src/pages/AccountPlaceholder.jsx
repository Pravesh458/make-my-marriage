import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

export default function AccountPlaceholder({ title }) {
  const heading = useRef(null)

  useEffect(() => {
    document.title = `${title} — Make My Marriage`
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [title])

  return (
    <main className="mx-auto flex max-w-lg flex-col items-start gap-5 px-page-margin py-section-md">
      <Link to="/" className="font-display text-title-lg text-primary">Make My Marriage</Link>
      <h1 ref={heading} tabIndex={-1} className="font-display text-headline-mobile">{title}</h1>
      <p className="text-body-md text-muted">Account access will be available in a later milestone.</p>
      <Link to="/" className="rounded-control bg-primary px-5 py-2.5 text-label-md text-white hover:bg-primary-hover">
        Back to home
      </Link>
    </main>
  )
}
