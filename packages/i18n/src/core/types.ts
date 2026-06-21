/** Plural categories supported via Intl.PluralRules. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>>

/** A single message: a plain (interpolatable) string or a set of plural forms. */
export type Message = string | PluralForms

/** A flat catalog of dotted keys to messages for one locale. */
export type Messages = Record<string, Message>

/** Catalogs keyed by locale code (e.g. `en`, `ru`). */
export type LocaleMessages = Record<string, Messages>

/** Interpolation values; `count` additionally drives plural selection. */
export type TranslateParams = Record<string, string | number>

/** The translation handle returned by `createI18n`. */
export type I18n = {
  /** Translate a key, interpolating `{param}` placeholders and selecting plural forms via `count`. */
  t: (key: string, params?: TranslateParams) => string
  /** Read the currently active locale. */
  getLocale: () => string
}

/** Options for `createI18n`. */
export type CreateI18nOptions = {
  /**
   * Active locale as a value or getter. A getter keeps Vue templates reactive
   * without coupling this package to Vue: `t` reads it on every call, so a
   * reactive source read inside the getter is tracked during render.
   */
  locale: string | (() => string)
  /** Messages keyed by locale code. */
  messages: LocaleMessages
  /** Locale used when a key is missing in the active locale. Defaults to `en`. */
  fallbackLocale?: string
}
