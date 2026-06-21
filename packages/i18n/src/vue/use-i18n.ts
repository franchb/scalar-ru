import type { InjectionKey } from 'vue'
import { inject, provide } from 'vue'

import { en } from '@/catalogs/en'
import { createI18n } from '@/core/create-i18n'
import type { I18n } from '@/core/types'

/** Injection key for the active i18n instance. */
export const I18N_SYMBOL: InjectionKey<I18n> = Symbol('scalar-i18n')

/** Provide an i18n instance to the component subtree. */
export const provideI18n = (i18n: I18n): void => {
  provide(I18N_SYMBOL, i18n)
}

/** Shared English-only fallback so components render correctly without a provider. */
let fallback: I18n | undefined

/** Access the active i18n instance, or an English-only fallback. */
export const useI18n = (): I18n => {
  const injected = inject(I18N_SYMBOL, null)
  if (injected) {
    return injected
  }
  fallback ??= createI18n({ locale: 'en', messages: { en } })
  return fallback
}
