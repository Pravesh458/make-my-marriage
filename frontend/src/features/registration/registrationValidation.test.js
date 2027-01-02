import assert from 'node:assert/strict'
import test from 'node:test'
import { getRegistrationErrors, passwordHint } from './registrationValidation.js'

const valid = {
  fullName: 'Test Person',
  email: 'test@example.invalid',
  password: 'Sample12',
  confirmPassword: 'Sample12',
}

test('requires all four fields in form order', () => {
  const errors = getRegistrationErrors({ fullName: ' ', email: '', password: '', confirmPassword: '' })
  assert.deepEqual(Object.keys(errors), ['fullName', 'email', 'password', 'confirmPassword'])
})

test('checks name length and email format and length', () => {
  const errors = getRegistrationErrors({ ...valid, fullName: 'a'.repeat(101), email: 'test@example' })
  assert.deepEqual(Object.keys(errors), ['fullName', 'email'])
  assert.ok(getRegistrationErrors({ ...valid, email: `${'a'.repeat(250)}@example.invalid` }).email)
})

for (const [rule, password] of [
  ['at least eight characters', 'Test123'],
  ['a number', 'Onlyletters'],
  ['a letter', '12345678'],
]) {
  test(`requires ${rule} in the password`, () => {
    assert.equal(getRegistrationErrors({ ...valid, password, confirmPassword: password }).password, passwordHint)
  })
}

test('compares the original passwords exactly, including case and spaces', () => {
  for (const confirmPassword of ['sample12', 'Sample12 ']) {
    assert.deepEqual(Object.keys(getRegistrationErrors({ ...valid, confirmPassword })), ['confirmPassword'])
  }
})

test('accepts matching valid fields and trims padding for name and email validation', () => {
  assert.deepEqual(getRegistrationErrors({ ...valid, fullName: ' Test Person ', email: ' test@example.invalid ' }), {})
})
