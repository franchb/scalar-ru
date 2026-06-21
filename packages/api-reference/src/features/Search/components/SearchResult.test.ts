import { ru } from '@scalar/i18n/catalogs/ru'
import { createI18n } from '@scalar/i18n/core'
import { I18N_SYMBOL } from '@scalar/i18n/vue'
import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import SearchResult from './SearchResult.vue'

/** Minimal FuseResult stub for a heading entry. */
const headingResult = {
  item: {
    type: 'heading' as const,
    id: 'intro',
    title: 'Introduction',
    description: '',
    entry: { type: 'heading' as const, id: 'intro', title: 'Introduction' },
  },
  refIndex: 0,
  score: 0,
}

/** Minimal FuseResult stub for an operation entry. */
const operationResult = {
  item: {
    type: 'operation' as const,
    id: 'get-pets',
    title: 'List Pets',
    description: '',
    method: 'get',
    path: '/pets',
    entry: {
      type: 'operation' as const,
      id: 'get-pets',
      title: 'List Pets',
      isDeprecated: false,
    },
  },
  refIndex: 1,
  score: 0,
}

describe('SearchResult', () => {
  it('renders the entry-type label in the active locale (heading → Заголовок)', () => {
    const wrapper = shallowMount(SearchResult, {
      global: {
        provide: { [I18N_SYMBOL as symbol]: createI18n({ locale: 'ru', messages: { ru } }) },
      },
      props: {
        id: 'search-result-intro',
        isSelected: false,
        result: headingResult as any,
      },
    })
    expect(wrapper.text()).toContain('Заголовок')
  })

  it('renders the entry-type label in the active locale (operation → Операция)', () => {
    const wrapper = shallowMount(SearchResult, {
      global: {
        provide: { [I18N_SYMBOL as symbol]: createI18n({ locale: 'ru', messages: { ru } }) },
      },
      props: {
        id: 'search-result-get-pets',
        isSelected: false,
        result: operationResult as any,
      },
    })
    expect(wrapper.text()).toContain('Операция')
  })
})
