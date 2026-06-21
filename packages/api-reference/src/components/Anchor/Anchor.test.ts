import { createI18n } from '@scalar/i18n/core'
import { provideI18n } from '@scalar/i18n/vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import Anchor from './Anchor.vue'

describe('Anchor', () => {
  it('renders Russian copy-link text when a ru i18n instance is provided', () => {
    const i18n = createI18n({
      locale: 'ru',
      messages: {
        ru: { 'nav.copyLink': 'Скопировать ссылку' },
      },
    })

    const Parent = defineComponent({
      setup() {
        provideI18n(i18n)
        return () => h(Anchor)
      },
    })

    const wrapper = mount(Parent)
    expect(wrapper.text()).toContain('Скопировать ссылку')
  })

  it('renders English copy-link text when no i18n instance is provided', () => {
    const wrapper = mount(Anchor)
    expect(wrapper.text()).toContain('Copy link')
  })
})
