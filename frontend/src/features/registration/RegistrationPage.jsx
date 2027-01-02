import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import PasswordField from './PasswordField.jsx'
import { getRegistrationErrors, passwordHint } from './registrationValidation.js'

const initialValues = { fullName: '', email: '', password: '', confirmPassword: '' }
const identityFields = [
  { id: 'fullName', label: 'Full name', type: 'text', autoComplete: 'name', placeholder: 'Priya Sharma' },
  { id: 'email', label: 'Email address', type: 'email', autoComplete: 'email', placeholder: 'priya@example.com' },
]
const inputClass = 'block min-h-12 w-full rounded-control border border-outline-subtle bg-white px-4 py-3 text-base leading-6 text-ink placeholder:text-muted aria-invalid:border-primary'

function RegistrationBrand() {
  return (
    <aside className="relative overflow-hidden bg-primary px-page-margin py-4 text-white lg:min-h-full lg:px-12 lg:py-12">
      <svg
        viewBox="0 0 720 1024"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-full text-blush lg:block"
      >
        <path d="M83 1010V440C83 315 156 244 248 192C304 160 336 121 360 71C384 121 416 160 472 192C564 244 637 315 637 440V1010" stroke="currentColor" strokeOpacity=".17" strokeWidth="1.6" />
        <path d="M133 1010V457C133 352 186 296 267 247C310 221 338 186 360 144C382 186 410 221 453 247C534 296 587 352 587 457V1010" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.2" strokeDasharray="5 9" />
        <path d="M360 73C347 65 348 53 360 38C372 53 373 65 360 73ZM338 63Q349 51 360 73Q371 51 382 63" stroke="currentColor" strokeOpacity=".2" strokeWidth="1.4" />
        <path d="M304 858H349M371 858H416" stroke="currentColor" strokeOpacity=".19" />
        <circle cx="360" cy="858" r="4" stroke="currentColor" strokeOpacity=".19" />
      </svg>
      <Link to="/" className="relative inline-flex min-h-7 items-center gap-3 rounded-control focus-visible:outline-blush lg:gap-4">
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="size-6 shrink-0 lg:size-8">
          <path d="M16 3C11.5 7.5 8 12.2 8 18.5C8 23.7467 11.5817 28 16 28C20.4183 28 24 23.7467 24 18.5C24 12.2 20.5 7.5 16 3Z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="13.5" cy="18.5" r="4" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="18.5" cy="18.5" r="4" stroke="var(--color-blush)" strokeWidth="1.6" />
        </svg>
        <span className="font-display text-title-md lg:text-title-lg">Make My Marriage</span>
      </Link>
      <div className="hidden lg:absolute lg:inset-x-12 lg:top-[46%] lg:block">
        <p className="font-display text-headline">Big celebrations.<em className="block text-blush">Little stress.</em></p>
        <p className="mt-5 text-body-lg">Every little detail, beautifully organized.</p>
      </div>
    </aside>
  )
}

export default function RegistrationPage() {
  const [values, setValues] = useState(initialValues)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submissionNotice, setSubmissionNotice] = useState(false)
  const [focusRequest, setFocusRequest] = useState(null)
  const form = useRef(null)
  const heading = useRef(null)
  const errors = getRegistrationErrors(values)

  useEffect(() => {
    document.title = 'Create your account — Make My Marriage'
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (focusRequest) {
      form.current?.elements.namedItem(focusRequest.field)?.focus()
    }
  }, [focusRequest])

  function fieldProps(id) {
    return {
      id,
      value: values[id],
      error: submitted || touched[id] ? errors[id] : undefined,
      onChange: event => {
        const value = event.target.value
        setValues(previous => ({ ...previous, [id]: value }))
        setSubmissionNotice(false)
      },
      onBlur: () => setTouched(previous => ({ ...previous, [id]: true })),
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalidField = Object.keys(errors)[0]
    setSubmissionNotice(!firstInvalidField)
    if (firstInvalidField) setFocusRequest({ field: firstInvalidField })
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <RegistrationBrand />
      <main className="flex min-w-0 items-center justify-center px-page-margin pt-8 pb-section-sm lg:px-12 lg:py-section-sm">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 inline-flex min-h-8 items-center gap-2 rounded-control text-label-md text-muted hover:text-primary lg:mb-8">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            Back to home
          </Link>

          <h1 ref={heading} tabIndex={-1} className="font-display text-headline-mobile focus:outline-none lg:text-headline">
            Create your account
          </h1>
          <p className="mt-2 text-body-md text-muted">Start planning your big day, one little step at a time.</p>

          <form ref={form} onSubmit={handleSubmit} method="post" noValidate className="mt-7 flex flex-col gap-4 lg:mt-8 lg:gap-5">
            {identityFields.map(({ id, label, type, autoComplete, placeholder }) => {
              const { error, ...inputProps } = fieldProps(id)
              return (
                <div key={id} className="flex flex-col gap-1.5">
                  <label htmlFor={id} className="text-label-md">{label}</label>
                  <input
                    {...inputProps}
                    name={id}
                    type={type}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={inputClass}
                  />
                  {error && <p id={`${id}-error`} className="text-body-sm text-primary">{error}</p>}
                </div>
              )
            })}

            <PasswordField
              {...fieldProps('password')}
              label="Password"
              placeholder="Create a password"
              hint={passwordHint}
              inputClass={inputClass}
            />
            <PasswordField
              {...fieldProps('confirmPassword')}
              label="Confirm password"
              placeholder="Re-enter your password"
              inputClass={inputClass}
            />

            <button
              type="submit"
              className="mt-2 min-h-12 w-full cursor-pointer rounded-control bg-primary px-4 py-3 text-body-md font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-primary-hover motion-reduce:transition-none"
            >
              Create account
            </button>
            <div role="status" className={submissionNotice ? 'text-center text-body-sm text-muted' : 'sr-only'}>
              {submissionNotice ? 'Account creation isn’t available yet.' : ''}
            </div>
          </form>

          <p className="mt-6 text-center text-body-md text-muted lg:mt-7">
            Already have an account?{' '}
            <Link to="/login" className="ml-1 rounded-sm font-medium text-primary underline decoration-outline underline-offset-4 hover:decoration-primary">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
