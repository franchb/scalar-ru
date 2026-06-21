import { describe, expect, it } from 'vitest'

import { en } from './en'
import { ru } from './ru'

describe('ru', () => {
  it('only uses keys that exist in the English catalog', () => {
    const enKeys = new Set(Object.keys(en))
    const unknown = Object.keys(ru).filter((key) => !enKeys.has(key))
    expect(unknown).toEqual([])
  })

  it('translates the seeded Operation keys', () => {
    expect(ru['operation.responses']).toBe('Ответы')
  })
})
