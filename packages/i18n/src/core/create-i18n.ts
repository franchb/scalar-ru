import type { CreateI18nOptions, I18n, Message, TranslateParams } from './types'

/** Replace `{name}` placeholders; leave unknown placeholders untouched. */
const interpolate = (template: string, params?: TranslateParams): string => {
  if (!params) {
    return template
  }
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    params[key] !== undefined ? String(params[key]) : match,
  )
}

/** Keys we have already warned about, so each missing key warns at most once. */
const warned = new Set<string>()

const warnOnce = (key: string): void => {
  if (!warned.has(key)) {
    warned.add(key)
    console.warn(`[@scalar/i18n] Missing message for key "${key}"`)
  }
}

/**
 * Create a translation handle.
 *
 * Lookup order: active locale, then `fallbackLocale`. A missing key returns the
 * key itself (a visible bug indicator) and warns once.
 */
export const createI18n = ({ locale, messages, fallbackLocale = 'en' }: CreateI18nOptions): I18n => {
  const getLocale = typeof locale === 'function' ? locale : () => locale

  const resolve = (key: string): Message | undefined => messages[getLocale()]?.[key] ?? messages[fallbackLocale]?.[key]

  const t: I18n['t'] = (key, params) => {
    const message = resolve(key)

    if (message === undefined) {
      warnOnce(key)
      return key
    }

    if (typeof message === 'string') {
      return interpolate(message, params)
    }

    // Plural message: select a category from `params.count`.
    const count = typeof params?.count === 'number' ? params.count : 0
    const category = new Intl.PluralRules(getLocale()).select(count)
    const form = message[category] ?? message.other ?? Object.values(message)[0] ?? key
    return interpolate(form, params)
  }

  return { t, getLocale }
}
