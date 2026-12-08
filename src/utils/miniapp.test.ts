import { describe, expect, it } from 'vitest'
import { greetingName } from './miniapp'

describe('greetingName', () => {
  it('prefers the first name', () => {
    expect(greetingName({ id: 1, first_name: 'Даша', username: 'narangi' })).toBe('Даша')
  })

  it('falls back to the nick', () => {
    expect(greetingName({ id: 1, username: 'narangi' })).toBe('@narangi')
    expect(greetingName({ id: 1, first_name: '  ', username: 'narangi' })).toBe('@narangi')
  })

  it('is null with neither', () => {
    expect(greetingName({ id: 1 })).toBeNull()
    expect(greetingName(undefined)).toBeNull()
  })
})
