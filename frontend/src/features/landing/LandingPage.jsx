import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import DashboardPreview from './DashboardPreview.jsx'
import InvitationPreview from './InvitationPreview.jsx'
import LandingHeader from './LandingHeader.jsx'
import TaskBoardPreview from './TaskBoardPreview.jsx'

const features = [
  ['calendar_month', 'Wedding events', 'Schedule Haldi, Mehendi, Sangeet, and the ceremony with dates, times, and venues.', 'Schedule Haldi, Mehendi, Sangeet, and the reception with clear dates, timings, and venues.'],
  ['task_alt', 'Task management', 'Assign tasks to family members with clear deadlines and live status tracking.', 'Delegate responsibilities across family members with clear assignees, deadlines, and completion status.'],
  ['account_balance_wallet', 'Expense tracker', 'Record vendor expenses and track what is paid or unpaid across every function.', 'Record vendor expenses and track paid and unpaid amounts together in one shared ledger.'],
  ['groups', 'Guest management', 'Organize guests by family, manage headcounts, and choose which events each family is invited to.', 'Organize guests by family, track invited member counts, and choose which functions each family is invited to.'],
  ['mark_email_read', 'Digital invitations and RSVP', 'Share selected event invitations and collect event-wise RSVPs without guest sign-up.', 'Send tailored event invitations and collect event-wise RSVPs — no guest account required.'],
  ['photo_library', 'Photo gallery', 'Share curated wedding photo albums organized by function with family and friends.'],
]

const steps = [
  ['border-primary', 'Create your wedding.', 'Register, verify your email, and set up your wedding dates, venues, and functions in minutes.'],
  ['border-blush', 'Bring your family together.', 'Invite parents, siblings, and relatives to share responsibilities, coordinate wedding tasks, and stay updated on wedding plans.'],
  ['border-sage', 'Plan, track and celebrate.', 'Send digital invitations, collect event-wise RSVPs, and share photo albums.', 'Send digital invitations, collect event-wise RSVPs, and share wedding photo albums effortlessly.'],
]

const container = 'mx-auto max-w-6xl px-page-margin md:px-8'
const heading = 'font-display text-headline-mobile text-balance lg:text-headline'

function CreateWeddingLink({ arrow = false }) {
  return (
    <Link to="/register" className="inline-flex w-full items-center justify-center gap-2 rounded-control bg-primary px-6 py-3.5 text-label-lg text-white shadow-xs transition-colors duration-150 hover:bg-primary-hover motion-reduce:transition-none md:w-auto">
      Create your wedding
      {arrow && <span aria-hidden="true" className="material-symbols-outlined text-title-md">arrow_forward</span>}
    </Link>
  )
}

export default function LandingPage() {
  const main = useRef(null)

  useEffect(() => {
    document.title = 'Make My Marriage — Big celebrations. Little stress.'
    const sectionId = window.location.hash.slice(1)
    if (['top', 'features', 'how-it-works'].includes(sectionId)) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'instant' })
    }

    if (!window.matchMedia('(min-width: 48rem) and (prefers-reduced-motion: no-preference)').matches
        || !('IntersectionObserver' in window)) return

    const sections = main.current.querySelectorAll('.reveal-section')
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-pending')
          observer.unobserve(entry.target)
        }
      }
    }, { threshold: 0.08 })

    for (const section of sections) {
      if (section.getBoundingClientRect().top > window.innerHeight) {
        section.classList.add('is-pending')
        observer.observe(section)
      }
    }

    return () => {
      observer.disconnect()
      for (const section of sections) section.classList.remove('is-pending')
    }
  }, [])

  return (
    <div id="top">
      <a href="#landing-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-40 focus:rounded-control focus:bg-white focus:p-3">
        Skip to content
      </a>
      <LandingHeader />

      <main id="landing-content" ref={main} tabIndex={-1} className="scroll-mt-20">
        <section className={`${container} grid items-center gap-8 pt-8 pb-section-sm md:gap-10 md:pt-20 md:pb-section-md lg:grid-cols-12 lg:gap-12`}>
          <div className="flex flex-col items-start gap-4 md:gap-6 lg:col-span-5">
            <h1 className="font-display text-display-mobile text-balance lg:text-display">
              Big celebrations. <em className="text-primary">Little stress.</em>
            </h1>
            <p className="max-w-prose text-body-md text-pretty text-muted lg:text-body-lg">
              Plan your Indian wedding with calm clarity. From Haldi and Mehendi to the reception, organize every function, delegate family tasks, manage guest families and track vendor expenses — all in one place.
            </p>
            <div className="w-full md:pt-2"><CreateWeddingLink arrow /></div>
          </div>
          <div className="min-w-0 lg:col-span-7"><DashboardPreview /></div>
        </section>

        <section id="features" tabIndex={-1} className="reveal-section scroll-mt-20 border-t border-outline-subtle bg-surface-warm py-section-sm md:py-section-lg">
          <div className={container}>
            <h2 className={`${heading} mb-6 max-w-2xl md:mb-14`}>Everything your wedding needs, in one place.</h2>
            <div className="grid gap-4 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-3">
              {features.map(([icon, title, mobileCopy, desktopCopy]) => (
                <article key={title} className="rounded-card bg-white p-5 shadow-xs transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none md:p-6">
                  <div className="mb-2 flex items-center gap-3 md:flex-col md:items-start md:gap-4">
                    <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-container text-primary md:size-10">
                      <span className="material-symbols-outlined text-title-md md:text-title-lg">{icon}</span>
                    </span>
                    <h3 className="text-title-md">{title}</h3>
                  </div>
                  <p className="text-body-md text-pretty text-muted">
                    <span className={desktopCopy ? 'md:hidden' : undefined}>{mobileCopy}</span>
                    {desktopCopy && <span className="hidden md:inline">{desktopCopy}</span>}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Product previews" className={`reveal-section ${container} flex flex-col gap-12 py-section-sm md:gap-24 md:py-section-lg`}>
          <div className="grid items-center gap-5 md:gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-2 md:gap-4 lg:col-span-5">
              <h2 className={heading}>One workspace. Every wedding detail.</h2>
              <p className="text-body-md text-pretty text-muted lg:text-body-lg">
                <span className="md:hidden">Assign tasks by function, set clear deadlines, and keep both families aligned.</span>
                <span className="hidden md:inline">Keep both families in sync without endless spreadsheets or group chat threads. Assign tasks by function, set clear deadlines, and watch progress come together calmly.</span>
              </p>
            </div>
            <div className="min-w-0 lg:col-span-7"><TaskBoardPreview /></div>
          </div>
          <div className="grid items-center gap-5 md:gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-2 md:gap-4 lg:col-span-5 lg:col-start-8 lg:row-start-1">
              <h2 className={heading}>Beautiful invitations. Effortless RSVP.</h2>
              <p className="text-body-md text-pretty text-muted lg:text-body-lg">
                <span className="md:hidden">Share one elegant digital invitation and collect event-wise attendance automatically.</span>
                <span className="hidden md:inline">Share one elegant digital invitation with each guest family for their selected functions. Guests confirm event-wise attendance right from the link—no sign-up or app download required.</span>
              </p>
            </div>
            <div className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-1"><InvitationPreview /></div>
          </div>
        </section>

        <section id="how-it-works" tabIndex={-1} className="reveal-section scroll-mt-20 border-t border-outline-subtle bg-surface-warm py-section-sm md:py-section-lg">
          <div className={container}>
            <h2 className={`${heading} mb-6 md:mb-12`}>How it works</h2>
            <ol className="grid gap-6 md:grid-cols-3 md:gap-10">
              {steps.map(([border, title, mobileCopy, desktopCopy], index) => (
                <li key={title} className={`flex flex-col gap-1 border-t-2 pt-3 md:gap-3 md:pt-6 ${border}`}>
                  <span className="text-label-sm text-primary md:text-label-md">Step {index + 1}</span>
                  <h3 className="font-display text-title-lg">{title}</h3>
                  <p className="text-body-md text-pretty text-muted">
                    <span className={desktopCopy ? 'md:hidden' : undefined}>{mobileCopy}</span>
                    {desktopCopy && <span className="hidden md:inline">{desktopCopy}</span>}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="reveal-section border-t border-outline-subtle bg-blush-container py-section-sm md:py-section-lg">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-page-margin text-center md:gap-6 md:px-8">
            <h2 className={`${heading} text-on-blush-container`}>Your happily ever after starts with a plan.</h2>
            <CreateWeddingLink />
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-subtle">
        <div className={`${container} flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between md:py-8`}>
          <span className="font-display text-title-md">Make My Marriage</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-label-md text-muted md:gap-x-8">
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#how-it-works" className="hover:text-ink">How it works</a>
            <Link to="/login" className="hover:text-ink">Log in</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
