import { createI18n } from '@scalar/i18n/core'
import { provideI18n } from '@scalar/i18n/vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import ShowMoreButton from './ShowMoreButton.vue'

describe('ShowMoreButton', () => {
  it('renders the Russian translation when a ru i18n instance is provided', () => {
    const i18n = createI18n({
      locale: 'ru',
      messages: {
        ru: { 'common.showMore': 'Показать ещё' },
      },
    })

    const Parent = defineComponent({
      setup() {
        provideI18n(i18n)
        return () => h(ShowMoreButton)
      },
    })

    const wrapper = mount(Parent)
    expect(wrapper.text()).toContain('Показать ещё')
  })

  it('renders English text when no i18n instance is provided', () => {
    const wrapper = mount(ShowMoreButton)
    expect(wrapper.text()).toContain('Show More')
  })
})
