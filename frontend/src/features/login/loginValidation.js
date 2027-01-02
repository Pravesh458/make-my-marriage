import { getEmailError } from '../auth/emailValidation.js'

export function getLoginErrors({ email, password }) {
  const errors = {}
  const emailError = getEmailError(email)

  if (emailError) errors.email = emailError
  if (!password) errors.password = 'Enter your password.'

  return errors
}
