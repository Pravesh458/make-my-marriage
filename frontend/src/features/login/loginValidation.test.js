import assert from 'node:assert/strict'
import test from 'node:test'
import { getLoginErrors } from './loginValidation.js'

test('requires both login fields in form order', () => {
  assert.deepEqual(getLoginErrors({ email: ' ', password: '' }), {
    email: 'Enter your email address.',
    password: 'Enter your password.',
  })
})

test('rejects a malformed or overlong email address', () => {
  for (const email of ['person@example', 'person @example.invalid', `${'a'.repeat(250)}@example.invalid`]) {
    assert.deepEqual(getLoginErrors({ email, password: 'example' }), {
      email: 'Enter a valid email address.',
    })
  }
})

test('requires a password for a valid email address', () => {
  assert.deepEqual(getLoginErrors({ email: 'person@example.invalid', password: '' }), {
    password: 'Enter your password.',
  })
})

test('accepts present passwords without applying registration strength rules', () => {
  for (const password of ['x', ' ', ' example ']) {
    assert.deepEqual(getLoginErrors({ email: ' person@example.invalid ', password }), {})
  }
})
