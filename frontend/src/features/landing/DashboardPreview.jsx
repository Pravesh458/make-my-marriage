const events = [
  { name: 'Haldi & Mehendi', when: 'Feb 12 • 11:00 AM', venue: 'Lakeview Lawns', count: 92, icon: 'spa' },
  { name: 'Sangeet Night', when: 'Feb 13 • 7:00 PM', venue: 'Taj Courtyard', count: 148, icon: 'music_note' },
  { name: 'Baraat & Reception', when: 'Feb 14 • 5:30 PM', venue: 'Grand Mandap', count: 210, icon: 'celebration' },
]

const metricCard = 'min-w-0 rounded-control border border-outline-subtle bg-ivory p-3 md:border-0 md:bg-surface-subtle md:p-3.5'

export default function DashboardPreview() {
  return (
    <section className="relative min-w-0" aria-label="Sample wedding dashboard">
      <div aria-hidden="true" className="pointer-events-none absolute -top-4 left-1/2 h-full w-full -translate-x-1/2 md:-top-8 md:w-11/12">
        <svg viewBox="0 0 360 320" fill="none" className="size-full opacity-45 md:hidden">
          <path d="M24 320V140C24 75 95 35 180 12C265 35 336 75 336 140V320" stroke="var(--color-blush)" strokeWidth="1.5" />
        </svg>
        <svg viewBox="0 0 560 440" fill="none" className="hidden size-full opacity-45 md:block">
          <path d="M40 440V210C40 120 150 55 280 20C410 55 520 120 520 210V440" stroke="var(--color-blush)" strokeWidth="1.5" />
          <path d="M68 440V220C68 140 165 82 280 48C395 82 492 140 492 220V440" stroke="var(--color-blush)" strokeWidth="1" strokeDasharray="4 6" />
        </svg>
      </div>

      <div className="relative z-10 rounded-preview border border-outline-subtle bg-white p-4 shadow-md md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-outline-subtle pb-3 md:mb-5 md:gap-3 md:pb-4">
          <div className="flex items-center gap-2.5 md:gap-3">
            <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-container font-display text-title-md text-on-primary-container md:size-10">RP</span>
            <div>
              <h2 className="font-display text-title-md md:text-title-lg">Rahul &amp; Priya</h2>
              <p className="text-body-sm text-muted">Feb 12 – 14, 2027 • Udaipur</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-container px-2.5 py-1 text-label-sm whitespace-nowrap text-on-sage-container md:px-3">
            <span aria-hidden="true" className="hidden size-1.5 rounded-full bg-sage md:block" />
            <span>4 functions<span className="hidden md:inline"> planned</span></span>
          </span>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 md:mb-5 md:grid-cols-3 md:gap-4">
          <div className={metricCard}>
            <p className="mb-1 text-label-sm text-muted">Task progress</p>
            <div className="flex items-center justify-between gap-1 md:mb-2">
              <span className="text-title-md tabular-nums">28 / 36</span>
              <span className="hidden text-label-sm text-on-sage-container tabular-nums md:inline">78%</span>
            </div>
            <div role="progressbar" aria-label="Sample task progress" aria-valuenow={28} aria-valuemax={36} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-subtle md:mt-0 md:bg-white">
              <div className="h-full w-4/5 rounded-full bg-sage" />
            </div>
          </div>
          <div className={metricCard}>
            <p className="mb-1 text-label-sm text-muted">Guest families</p>
            <p className="text-title-md tabular-nums">118 families</p>
            <p className="text-body-sm text-muted tabular-nums md:mt-1">340 guests invited</p>
          </div>
          <div className={`${metricCard} col-span-2 flex flex-wrap items-center justify-between gap-x-2 md:col-span-1 md:block`}>
            <div>
              <p className="text-label-sm text-muted md:mb-1">Vendor expenses</p>
              <p className="text-title-md text-primary tabular-nums">₹3,40,000 unpaid</p>
            </div>
            <p className="text-body-sm text-muted tabular-nums md:mt-1">₹15,10,000 paid</p>
          </div>
        </div>

        <div className="mb-2 flex items-center justify-between md:mb-3">
          <h3 className="text-label-md">Upcoming functions</h3>
          <span className="hidden text-label-sm text-muted md:inline">Event-wise RSVPs</span>
        </div>
        <ul className="flex flex-col gap-2 md:gap-0 md:divide-y md:divide-outline-subtle md:rounded-control md:border md:border-outline-subtle">
          {events.map(({ name, when, venue, count, icon }, index) => (
            <li key={name} className={`items-center justify-between gap-2 rounded-control border border-outline-subtle px-3 py-2.5 md:rounded-none md:border-0 md:px-4 md:py-3 ${index === 2 ? 'hidden md:flex' : 'flex'}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className={`hidden size-8 shrink-0 items-center justify-center rounded-control md:inline-flex ${index === 1 ? 'bg-primary-container text-on-primary-container' : 'bg-blush-container text-on-blush-container'}`}>
                  <span className="material-symbols-outlined text-title-md">{icon}</span>
                </span>
                <div>
                  <p className="text-label-md">{name}</p>
                  <p className="text-body-sm text-muted">{when}<span className="hidden md:inline"> • {venue}</span></p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-sage-container px-2.5 py-0.5 text-label-sm text-on-sage-container tabular-nums md:py-1">
                {count} <span className="md:hidden">RSVP</span><span className="hidden md:inline">attending</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
