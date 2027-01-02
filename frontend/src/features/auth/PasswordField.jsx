import { useState } from 'react'

export default function PasswordField({
  id, label, placeholder, value, onChange, onBlur, error, hint, inputClass,
  autoComplete = 'new-password', labelAction,
}) {
  const [visible, setVisible] = useState(false)
  const visibleHint = hint !== error ? hint : undefined
  const descriptionIds = [visibleHint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  const fieldLabel = <label htmlFor={id} className="text-label-md">{label}</label>

  return (
    <div className="flex flex-col gap-1.5">
      {labelAction ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {fieldLabel}
          {labelAction}
        </div>
      ) : fieldLabel}
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionIds || undefined}
          className={`${inputClass} pr-12`}
        />
        <button
          type="button"
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-controls={id}
          onClick={() => setVisible(previous => !previous)}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-control text-muted hover:text-primary"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {visible ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
      {visibleHint && <p id={`${id}-hint`} className="mt-0.5 text-body-sm text-muted">{visibleHint}</p>}
      {error && <p id={`${id}-error`} className="text-body-sm text-primary">{error}</p>}
    </div>
  )
}
