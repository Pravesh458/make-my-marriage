export function getEmailError(email) {
  const address = email.trim()

  if (!address) return 'Enter your email address.'
  if ([...address].length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return 'Enter a valid email address.'
  }
}
