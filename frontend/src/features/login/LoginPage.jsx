import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import AccountBrandLink from '../auth/AccountBrandLink.jsx'
import PasswordField from '../auth/PasswordField.jsx'
import { getLoginErrors } from './loginValidation.js'

const inputClass = 'block min-h-12 w-full rounded-control border border-outline-subtle bg-white py-3 pl-3.5 text-base leading-6 text-ink placeholder:text-muted aria-invalid:border-primary lg:pl-4'

function LoginBrand() {
  return (
    <aside className="relative flex flex-col justify-between overflow-hidden bg-primary px-page-margin py-4 text-ivory lg:min-h-full lg:p-12">
      <svg viewBox="0 0 520 720" fill="none" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden size-full opacity-15 lg:block">
        <path d="M60 720V310C60 225 110 165 170 130C210 106 242 74 260 40C278 74 310 106 350 130C410 165 460 225 460 310V720" stroke="var(--color-blush)" strokeWidth="1.25" />
        <path d="M96 720V322C96 250 138 198 188 168C222 148 246 122 260 94C274 122 298 148 332 168C382 198 424 250 424 322V720" stroke="var(--color-ivory)" strokeWidth="0.9" strokeDasharray="4 6" />
        <path d="M260 18C252 28 250 38 260 44C270 38 268 28 260 18Z" stroke="var(--color-blush)" strokeWidth="1.1" />
        <path d="M244 36C249 30 255 32 260 40C265 32 271 30 276 36" stroke="var(--color-blush)" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="260" cy="610" r="3" stroke="var(--color-blush)" />
        <path d="M220 610H252M268 610H300" stroke="var(--color-blush)" strokeWidth="0.9" strokeLinecap="round" />
      </svg>
      <div className="relative flex items-center">
        <AccountBrandLink className="gap-2.5 lg:gap-3" markClass="size-7 lg:size-8" wordmarkClass="tracking-tight whitespace-nowrap" />
      </div>
      <div className="relative hidden max-w-md flex-col gap-4 lg:flex">
        <p className="font-display text-headline text-balance">
          Big celebrations. <em className="text-blush">Little stress.</em>
        </p>
        <p className="text-body-lg text-pretty text-blush-container">Every little detail, beautifully organized.</p>
      </div>
      <div className="hidden lg:block" aria-hidden="true" />
    </aside>
  )
}

export default function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '' })
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [notice, setNotice] = useState('')
  const [focusRequest, setFocusRequest] = useState(null)
  const form = useRef(null)
  const heading = useRef(null)
  const errors = getLoginErrors(values)

  useEffect(() => {
    document.title = 'Log in — Make My Marriage'
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (focusRequest) form.current?.elements.namedItem(focusRequest.field)?.focus()
  }, [focusRequest])

  function fieldProps(id) {
    return {
      id,
      value: values[id],
      error: submitted || touched[id] ? errors[id] : undefined,
      onChange: event => {
        const value = event.target.value
        setValues(previous => ({ ...previous, [id]: value }))
        setNotice('')
      },
      onBlur: () => setTouched(previous => ({ ...previous, [id]: true })),
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalidField = Object.keys(errors)[0]
    if (firstInvalidField) {
      setNotice('')
      setFocusRequest({ field: firstInvalidField })
    } else {
      setNotice('Logging in isn’t available yet.')
    }
  }

  const { error: emailError, ...emailProps } = fieldProps('email')

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <LoginBrand />
      <main className="flex min-w-0 flex-col justify-center px-page-margin py-6 sm:px-8 md:px-12 lg:py-10">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="-ml-1.5 inline-flex min-h-8 items-center gap-2 rounded-control px-1.5 py-2 text-label-md text-muted hover:text-primary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            Back to home
          </Link>

          <div className="mt-4 mb-6 flex flex-col gap-1.5 lg:mt-6 lg:mb-7 lg:gap-2">
            <h1 ref={heading} tabIndex={-1} className="font-display text-headline-mobile focus:outline-none lg:text-headline">Welcome back.</h1>
            <p className="text-body-md text-muted">Let’s continue planning your special day.</p>
          </div>

          <p role="status" className={notice ? 'mb-5 rounded-control border border-outline-subtle bg-surface-warm p-3 text-body-sm text-ink' : 'sr-only'}>
            {notice}
          </p>

          <form ref={form} onSubmit={handleSubmit} method="post" noValidate className="flex flex-col gap-4 lg:gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-label-md">Email address</label>
              <input
                {...emailProps}
                name="email"
                type="email"
                autoComplete="username"
                placeholder="priya@example.com"
                required
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? 'email-error' : undefined}
                className={`${inputClass} pr-4`}
              />
              {emailError && <p id="email-error" className="text-body-sm text-primary">{emailError}</p>}
            </div>
            <PasswordField
              {...fieldProps('password')}
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              inputClass={inputClass}
              labelAction={(
                <button
                  type="button"
                  onClick={() => setNotice('Password recovery isn’t available yet.')}
                  className="cursor-pointer rounded-control px-1.5 py-1 text-label-sm font-semibold text-primary underline decoration-outline underline-offset-4 hover:decoration-primary"
                >
                  Forgot password?
                </button>
              )}
            />
            <button type="submit" className="mt-2 min-h-12 w-full cursor-pointer rounded-control bg-primary px-6 py-3.5 text-label-lg text-white shadow-xs transition-colors duration-150 hover:bg-primary-hover motion-reduce:transition-none lg:mt-1">
              Log in
            </button>
          </form>

          <p className="mt-6 text-center text-body-md text-muted lg:mt-7">
            Don’t have an account?{' '}
            <Link to="/register" className="rounded-control px-1.5 py-1 text-label-md font-semibold text-primary underline decoration-outline underline-offset-4 hover:decoration-primary">
              Sign up
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
