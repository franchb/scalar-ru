import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ScalarSearchInput from './ScalarSearchInput.vue'

describe('ScalarSearchInput', () => {
  it('renders properly', () => {
    const wrapper = mount(ScalarSearchInput)
    expect(wrapper.find('input')).toBeDefined()
  })

  it('renders with default placeholder', () => {
    const wrapper = mount(ScalarSearchInput)
    expect(wrapper.find('input').attributes('placeholder')).toBe('Search...')
  })

  it('renders with custom placeholder', () => {
    const wrapper = mount(ScalarSearchInput, {
      props: { placeholder: 'Поиск...' },
    })
    expect(wrapper.find('input').attributes('placeholder')).toBe('Поиск...')
  })
})
