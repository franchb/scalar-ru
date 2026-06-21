import { describe, expect, it } from 'vitest'

import { createI18n } from './create-i18n'

const messages = {
  en: { 'a.greeting': 'Hello', 'a.only-en': 'English only' },
  ru: { 'a.greeting': 'Привет' },
}

describe('create-i18n', () => {
  it('returns the message for the active locale', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.greeting')).toBe('Привет')
  })

  it('falls back to English when the key is missing in the active locale', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.only-en')).toBe('English only')
  })

  it('reads the active locale from a getter on every call', () => {
    let locale = 'en'
    const { t } = createI18n({ locale: () => locale, messages })
    expect(t('a.greeting')).toBe('Hello')
    locale = 'ru'
    expect(t('a.greeting')).toBe('Привет')
  })

  it('returns the key as a last resort when missing everywhere', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.missing')).toBe('a.missing')
  })

  it('interpolates named placeholders', () => {
    const { t } = createI18n({
      locale: 'en',
      messages: { en: { 'a.hello': 'Hello, {name}!' } },
    })
    expect(t('a.hello', { name: 'Ada' })).toBe('Hello, Ada!')
  })

  it('stringifies numeric params and leaves unknown placeholders intact', () => {
    const { t } = createI18n({
      locale: 'en',
      messages: { en: { 'a.min': 'At least {min}, {unknown}' } },
    })
    expect(t('a.min', { min: 42 })).toBe('At least 42, {unknown}')
  })

  const plural = {
    en: { 'a.results': { one: '{count} result', other: '{count} results' } },
    ru: {
      'a.results': {
        one: '{count} результат',
        few: '{count} результата',
        many: '{count} результатов',
      },
    },
  }

  it('selects English plural forms by count', () => {
    const { t } = createI18n({ locale: 'en', messages: plural })
    expect(t('a.results', { count: 1 })).toBe('1 result')
    expect(t('a.results', { count: 5 })).toBe('5 results')
  })

  it('selects Russian plural forms (one/few/many) by count', () => {
    const { t } = createI18n({ locale: 'ru', messages: plural })
    expect(t('a.results', { count: 1 })).toBe('1 результат')
    expect(t('a.results', { count: 3 })).toBe('3 результата')
    expect(t('a.results', { count: 5 })).toBe('5 результатов')
  })
})
