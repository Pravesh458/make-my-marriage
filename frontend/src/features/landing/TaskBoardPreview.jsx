const tasks = [
  { title: 'Confirm Mehendi floral mandap', detail: 'Ananya • Due Feb 2', status: 'Completed' },
  { title: 'Finalize Sangeet DJ & sound check', shortTitle: 'Finalize Sangeet DJ & sound', detail: 'Rohan • Due Feb 6', status: 'In progress' },
  { title: 'Send Haldi digital invitations', detail: 'Vikram Uncle • Due Feb 8', status: 'To do', desktopOnly: true },
  { title: 'Record caterer final payment (₹1,25,000)', shortTitle: 'Record caterer final payment', detail: 'Meera Auntie • Due Feb 11', status: 'To do' },
]

const statusStyles = {
  Completed: { badge: 'bg-sage-container text-on-sage-container', icon: 'check_circle', iconStyle: 'icon-filled text-sage' },
  'In progress': { badge: 'bg-primary-container text-on-primary-container', icon: 'pending', iconStyle: 'text-primary' },
  'To do': { badge: 'bg-surface-subtle text-muted', icon: 'radio_button_unchecked', iconStyle: 'text-muted' },
}

export default function TaskBoardPreview() {
  return (
    <section aria-label="Sample family task board" className="rounded-preview border border-outline-subtle bg-white p-4 shadow-xs md:p-6 md:shadow-md">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-outline-subtle pb-2.5 md:mb-4 md:pb-4">
        <div>
          <h3 className="text-title-md">Family Task Board</h3>
          <p className="text-body-sm text-muted"><span className="hidden md:inline">Rahul &amp; Priya • </span>Feb 2027 checklist</p>
        </div>
        <span className="rounded-full bg-sage-container px-2.5 py-0.5 text-label-sm whitespace-nowrap text-on-sage-container tabular-nums md:px-3 md:py-1">
          28 of 36 <span className="md:hidden">done</span><span className="hidden md:inline">completed</span>
        </span>
      </div>
      <ul className="flex flex-col gap-2.5 md:gap-3">
        {tasks.map(({ title, shortTitle, detail, status, desktopOnly }) => {
          const { badge, icon, iconStyle } = statusStyles[status]
          return (
            <li key={title} className={`items-center justify-between gap-2 rounded-control border border-outline-subtle bg-ivory p-3 md:gap-3 md:p-3.5 ${desktopOnly ? 'hidden md:flex' : 'flex'}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="hidden shrink-0 md:inline-flex">
                  <span className={`material-symbols-outlined text-title-lg ${iconStyle}`}>{icon}</span>
                </span>
                <div>
                  <p className="text-label-md">
                    {shortTitle && <span className="md:hidden">{shortTitle}</span>}
                    <span className={shortTitle ? 'hidden md:inline' : undefined}>{title}</span>
                  </p>
                  <p className="text-body-sm text-muted">{detail}</p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-label-sm md:py-1 ${badge}`}>{status}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
