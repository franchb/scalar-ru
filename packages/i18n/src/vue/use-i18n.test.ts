import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { createI18n } from '@/core/create-i18n'

import { provideI18n, useI18n } from './use-i18n'

const Child = defineComponent({
  setup() {
    const { t } = useI18n()
    return () => h('span', t('greeting'))
  },
})

describe('use-i18n', () => {
  it('resolves the provided instance in descendants', () => {
    const Parent = defineComponent({
      setup() {
        provideI18n(createI18n({ locale: 'ru', messages: { ru: { greeting: 'Привет' } } }))
        return () => h(Child)
      },
    })
    expect(mount(Parent).text()).toBe('Привет')
  })

  it('falls back to an English-only instance with no provider', () => {
    expect(mount(Child).text()).toBe('greeting')
  })
})
