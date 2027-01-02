import { getEmailError } from '../auth/emailValidation.js'

export const passwordHint = 'Use at least 8 characters with a letter and a number.'

export function getRegistrationErrors({ fullName, email, password, confirmPassword }) {
  const errors = {}
  const name = fullName.trim()

  if (!name) {
    errors.fullName = 'Enter your full name.'
  } else if ([...name].length > 100) {
    errors.fullName = 'Use 100 characters or fewer for your full name.'
  }

  const emailError = getEmailError(email)
  if (emailError) errors.email = emailError

  if (!password) {
    errors.password = 'Create a password.'
  } else if ([...password].length < 8 || !/\p{L}/u.test(password) || !/\p{Nd}/u.test(password)) {
    errors.password = passwordHint
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Re-enter your password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords must match.'
  }

  return errors
}
