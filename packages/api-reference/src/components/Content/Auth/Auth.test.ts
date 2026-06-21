import { ru } from '@scalar/i18n/catalogs/ru'
import { createI18n } from '@scalar/i18n/core'
import { I18N_SYMBOL } from '@scalar/i18n/vue'
import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Auth from './Auth.vue'

/** Minimal props required by Auth.
 * securitySchemes must be non-empty so the v-if passes and AuthSelector renders. */
const baseProps = {
  options: {},
  authStore: {
    getAuthSelectedSchemas: () => [],
  },
  document: undefined,
  eventBus: {} as any,
  securitySchemes: { apiKey: {} },
  selectedServer: null,
  environment: {},
}

describe('Auth', () => {
  it('renders the Russian authentication title when locale is ru', () => {
    const i18n = createI18n({ locale: 'ru', messages: { ru } })

    const wrapper = shallowMount(Auth, {
      props: baseProps as any,
      global: {
        provide: {
          [I18N_SYMBOL as unknown as string]: i18n,
        },
      },
    })

    expect(wrapper.html()).toContain('Аутентификация')
  })
})
