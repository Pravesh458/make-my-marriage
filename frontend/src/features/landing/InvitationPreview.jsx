import { useState } from 'react'

const events = [
  { name: 'Mehendi', attending: 3, initial: 'Attending' },
  { name: 'Sangeet Night', attending: 4, initial: 'Maybe' },
  { name: 'Wedding & Reception', attending: 4, initial: 'Attending' },
]

const choices = [
  { label: 'Attending', active: 'bg-sage-container text-on-sage-container' },
  { label: 'Maybe', count: 'Awaiting count', active: 'bg-blush-container text-on-blush-container' },
  { label: 'Decline', count: 'Not attending', active: 'bg-primary-container text-on-primary-container' },
]

function DemoRsvpRow({ event }) {
  const [choice, setChoice] = useState(event.initial)
  const count = choices.find(({ label }) => label === choice).count ?? `${event.attending} attending`

  return (
    <div className="flex flex-col gap-2 rounded-control border border-outline-subtle bg-ivory px-3 py-2.5 md:px-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-label-md">{event.name}</p>
        <p role="status" className="text-right text-body-sm text-muted tabular-nums">{count}</p>
      </div>
      <div role="group" aria-label={`${event.name} demo RSVP`} className="grid grid-cols-3 gap-1.5">
        {choices.map(({ label, active }) => (
          <button
            key={label}
            type="button"
            aria-pressed={choice === label}
            onClick={() => setChoice(label)}
            className={`min-h-6 cursor-pointer rounded-full px-1.5 py-1 text-center text-label-sm transition-colors duration-150 motion-reduce:transition-none ${choice === label ? active : 'bg-surface-subtle text-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function InvitationPreview() {
  return (
    <section aria-label="Sample wedding invitation" className="grid min-w-0 grid-cols-1 gap-4 rounded-preview border border-outline-subtle bg-white p-4 shadow-xs md:grid-cols-2 md:gap-6 md:p-6 md:shadow-md">
      <div className="flex flex-col items-center justify-between rounded-card border border-outline bg-ivory p-5 text-center md:p-6">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="mb-1.5 size-7 md:mb-2 md:size-8">
            <path d="M16 4C12.2 8 9 12.2 9 17.5C9 21.9 12.1 25.5 16 25.5C19.9 25.5 23 21.9 23 17.5C23 12.2 19.8 8 16 4Z" stroke="var(--color-primary)" strokeWidth="1.4" />
            <path d="M16 9V25.5M12 16.5C13.8 18.2 18.2 18.2 20 16.5" stroke="var(--color-blush)" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <p className="mb-1 text-label-sm tracking-wider text-primary uppercase md:mb-2">Shubh Vivah</p>
          <h3 className="mb-1 font-display text-headline-mobile md:mb-2 md:leading-9">Rahul &amp; Priya</h3>
          <p className="mb-4 hidden text-body-sm text-pretty text-muted md:block">
            Together with their families, invite you to celebrate three days of love and tradition.
          </p>
        </div>
        <p className="text-body-sm text-muted md:hidden">Feb 12 – 14, 2027 • Udaipur</p>
        <div className="hidden w-full border-t border-outline-subtle pt-3 md:block">
          <p className="text-label-md">Feb 12 – 14, 2027</p>
          <p className="text-body-sm text-muted">Udaipur, Rajasthan</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-2.5 md:gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-1 md:block md:px-0">
          <h3 className="text-label-md md:mb-0.5 md:text-title-md">Event-wise RSVP</h3>
          <p className="text-body-sm text-muted">
            Sharma Family<span className="md:hidden"> (4 guests invited)</span><span className="hidden md:inline"> • 4 guests invited</span>
          </p>
          <p className="w-full text-label-sm text-muted">Interactive demo · selections aren’t saved</p>
        </div>

        <div className="flex flex-col gap-2.5">
          {events.map(event => <DemoRsvpRow key={event.name} event={event} />)}
        </div>

        <p className="flex items-center gap-1.5 pt-1 text-body-sm text-muted">
          <span className="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">check_circle</span>
          Guests do not need an account to RSVP.
        </p>
      </div>
    </section>
  )
}
