import { describe, expect, it } from 'vitest'
import { chatName, formatDayMonth, formatMeetingTime, greetingName } from './miniapp'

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

describe('formatMeetingTime', () => {
  it('reads like the bot, on Moscow time', () => {
    expect(formatMeetingTime('2026-12-13T16:00:00+00:00')).toBe('воскресенье, 13 декабря, 19:00 (мск)')
  })

  it('takes the Moscow date past midnight UTC', () => {
    expect(formatMeetingTime('2026-12-13T22:30:00Z')).toBe('понедельник, 14 декабря, 01:30 (мск)')
  })
})

describe('formatDayMonth', () => {
  it('drops the year, on Moscow time', () => {
    expect(formatDayMonth('2027-01-08T20:59:00Z')).toBe('8 января')
    expect(formatDayMonth('2027-01-08T21:30:00Z')).toBe('9 января')
  })
})

describe('chatName', () => {
  it('is the @nick, else the first name, as the bot posts it', () => {
    expect(chatName({ id: 1, first_name: 'Даша', username: 'narangi' })).toBe('@narangi')
    expect(chatName({ id: 1, first_name: 'Даша' })).toBe('Даша')
    expect(chatName(undefined)).toBeNull()
  })
})
