import { describe, expect, it } from 'vitest'

import { baseConfigurationSchema } from './base-configuration'

describe('locale (type schema)', () => {
  it('parses an explicit locale', () => {
    expect(baseConfigurationSchema.parse({ locale: 'ru' }).locale).toBe('ru')
  })

  it('defaults to en when absent', () => {
    expect(baseConfigurationSchema.parse({}).locale).toBe('en')
  })
})
