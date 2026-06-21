import { ru } from '@scalar/i18n/catalogs/ru'
import { createI18n } from '@scalar/i18n/core'
import { I18N_SYMBOL } from '@scalar/i18n/vue'
import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import OperationResponses from './OperationResponses.vue'

describe('OperationResponses', () => {
  it('renders the Responses heading in the active locale', () => {
    const wrapper = shallowMount(OperationResponses, {
      global: {
        provide: { [I18N_SYMBOL as symbol]: createI18n({ locale: 'ru', messages: { ru } }) },
      },
      props: {
        responses: { '200': { description: 'OK' } },
        eventBus: null,
        options: {
          hideModels: false,
          orderRequiredPropertiesFirst: true,
          orderSchemaPropertiesBy: 'alpha',
          expandAllSchemaProperties: false,
        },
      },
    })
    expect(wrapper.text()).toContain('Ответы')
  })
})
