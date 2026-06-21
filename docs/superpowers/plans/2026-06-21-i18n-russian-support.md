# Scalar i18n (Russian) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a lightweight, dependency-free i18n system to Scalar and render the full UI chrome of `api-reference` and `api-client` in Russian, shipped as one structured branch/PR.

**Architecture:** A new pure-TypeScript `@scalar/i18n` package exposes a tiny translation core (`/core`, zero-dep) and a thin Vue layer (`/vue`, provide/inject + `useI18n()`). The two apps create one i18n instance at their root from a new `locale` config option and provide it down the tree; deeply-nested components call `useI18n().t('key')`. The shared `@scalar/components` library stays decoupled — its few strings become an optional `labels` prop with English defaults. English is the canonical catalog and runtime fallback; Russian is layered on top and may be partial.

**Tech Stack:** Vue 3 (Composition API, `<script setup>`), TypeScript, `@scalar/validation` (runtime config schema), Zod (type-side config schema), Vitest + `@vue/test-utils`, `Intl.PluralRules` for plurals.

## Global Constraints

- **Config is defined twice; a new option must be added to BOTH or it is stripped at runtime.** Runtime: `packages/schemas/src/api-reference/base-configuration.ts` (`@scalar/validation`, executed via `coerce` in `normalizeConfigurations`). Type: `packages/types/src/api-reference/base-configuration.ts` (Zod, source of `ApiReferenceConfigurationRaw`).
- **Default locale is `'en'`.** Applied in `packages/schemas/src/api-reference/api-reference-configuration.ts` next to `input.modelsSectionLabel ??= …` (line ~316) as `input.locale ??= 'en'`.
- **Do NOT translate proper nouns / technical tokens:** programming-language names (`LANGUAGE_LABELS`), HTTP method names, header names, MIME types.
- **Translations are display-only and MUST NOT affect routing.** Anchors/slugs/IDs (e.g. `#models`) derive from keys/IDs, never from `t()` output.
- **`@scalar/components` MUST NOT depend on `@scalar/i18n`.** Only `api-reference` and `api-client` use `provideI18n()` / `useI18n()`.
- **TypeScript house rules:** `type` over `interface`; explicit return types; no `any` (use `unknown`); string-literal unions over enums; `const`; arrow functions; `import type` for type-only imports; single quotes, semicolons as needed.
- **Testing rules:** import `describe`/`it`/`expect` from `vitest`; test files `name.test.ts` next to source; top-level `describe()` matches file name; do not start test names with "should".
- **Per-package commands only.** Test: `pnpm vitest packages/<name> --run`. Types: `pnpm --filter @scalar/<name> types:check`. Lint/format changed files with Biome (TS) and Prettier (Vue) per CLAUDE.md.
- **Commit after every task** on branch `claude/feat-i18n-russian`. Each commit message ends with the trailer:
  `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`

---

## File Structure

**New package `packages/i18n/`:**
- `package.json` — pure-TS package (mirrors `@scalar/helpers`), subpath exports, `vue` dep via catalog.
- `tsconfig.json`, `tsconfig.build.json` — mirror `@scalar/helpers`.
- `src/core/create-i18n.ts` — `createI18n`, `t`, interpolation, plurals. Zero Vue, zero deps.
- `src/core/types.ts` — shared types (`I18n`, `Message`, `PluralForms`, etc.).
- `src/core/index.ts` — re-export of `core/create-i18n` + `core/types` (the `/core` entry).
- `src/vue/use-i18n.ts` — `I18N_SYMBOL`, `provideI18n`, `useI18n`.
- `src/vue/index.ts` — the `/vue` entry.
- `src/catalogs/en.ts` — canonical messages (source of truth, defines key type).
- `src/catalogs/ru.ts` — Russian messages, typed `Partial<Record<MessageKey, Message>>`.
- `src/catalogs/keys.ts` — `MessageKey` type derived from `en`.
- `*.test.ts` alongside each source file.

**Modified config files (the `locale` option):**
- `packages/schemas/src/api-reference/base-configuration.ts` (runtime)
- `packages/schemas/src/api-reference/api-reference-configuration.ts` (runtime default)
- `packages/types/src/api-reference/base-configuration.ts` (Zod type)
- `packages/types/src/api-reference/types.ts` (interface mirror, if present)
- `packages/api-client/src/v2/types/options.ts` (`ApiClientOptions` Pick)

**App-root wiring:**
- `packages/api-reference/src/components/ApiReference.vue` (provideI18n)
- `packages/api-client/src/v2/features/modal/helpers/create-api-client-modal.ts` (app.provide) + any other `createApp(` roots in `packages/api-client`.

**Converted UI (per-area tasks):** enumerated in Phase 4.

---

## Conversion Recipe (shared — referenced by every Phase 4 task)

Every UI-string conversion follows these exact mechanics. Where a Phase 4 task says "apply the Conversion Recipe," do this:

1. **Inventory the file.** In each listed file, find user-facing English: template text, `placeholder`, `title`, `aria-label`, and string literals returned from `computed`/helpers. The task lists the known strings; if grep surfaces more in the same file, convert those too (do not silently skip — note any you add).
2. **Add a key** to `packages/i18n/src/catalogs/en.ts` for each string, namespaced by area (e.g. `'search.placeholder'`). Reuse an existing key if the exact same English string already has one.
3. **Add the Russian** value for the same key to `packages/i18n/src/catalogs/ru.ts`.
4. **Wire the component** (`api-reference` / `api-client` only):
   - Add `import { useI18n } from '@scalar/i18n/vue'` and `const { t } = useI18n()` in `<script setup>`.
   - Template text → `{{ t('key') }}`; attribute → `:attr="t('key')"`; with variables → `t('key', { name })`.
   - For `@scalar/components`: do NOT import i18n. Replace the literal with a prop that defaults to the English string (see Task 23), and have the parent pass `t('key')`.
5. **Test** (see each task; typically a `shallowMount` with a provided Russian instance asserting the Russian text renders).
6. **Lint/format** the changed files; **run the package tests**; **commit**.

---

# Phase 1 — Foundation: the `@scalar/i18n` package

### Task 1: Scaffold the `@scalar/i18n` package

**Files:**
- Create: `packages/i18n/package.json`
- Create: `packages/i18n/tsconfig.json`
- Create: `packages/i18n/tsconfig.build.json`
- Create: `packages/i18n/vitest.config.ts`
- Create: `packages/i18n/src/core/index.ts` (temporary placeholder export)

**Interfaces:**
- Produces: the `@scalar/i18n` workspace package with `/core`, `/vue`, `/catalogs/en`, `/catalogs/ru` subpath exports.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "@scalar/i18n",
  "description": "Lightweight, dependency-free i18n for Scalar packages",
  "license": "MIT",
  "author": "Scalar (https://github.com/scalar)",
  "homepage": "https://github.com/scalar/scalar",
  "bugs": "https://github.com/scalar/scalar/issues/new/choose",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/scalar/scalar.git",
    "directory": "packages/i18n"
  },
  "keywords": ["i18n", "localization", "scalar"],
  "version": "0.1.0",
  "engines": { "node": ">=22" },
  "scripts": {
    "build": "tsc -p tsconfig.build.json && tsc-alias -p tsconfig.build.json",
    "test": "vitest --run",
    "test:watch": "vitest",
    "types:check": "tsgo --noEmit"
  },
  "type": "module",
  "exports": {
    "./core": {
      "import": "./dist/core/index.js",
      "types": "./dist/core/index.d.ts",
      "default": "./dist/core/index.js"
    },
    "./vue": {
      "import": "./dist/vue/index.js",
      "types": "./dist/vue/index.d.ts",
      "default": "./dist/vue/index.js"
    },
    "./catalogs/en": {
      "import": "./dist/catalogs/en.js",
      "types": "./dist/catalogs/en.d.ts",
      "default": "./dist/catalogs/en.js"
    },
    "./catalogs/ru": {
      "import": "./dist/catalogs/ru.js",
      "types": "./dist/catalogs/ru.d.ts",
      "default": "./dist/catalogs/ru.js"
    }
  },
  "files": ["dist", "CHANGELOG.md"],
  "sideEffects": false,
  "dependencies": {
    "vue": "catalog:*"
  },
  "devDependencies": {
    "@vue/test-utils": "catalog:*",
    "jsdom": "catalog:*",
    "vitest": "catalog:*"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`** (mirrors `@scalar/helpers`)

```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

- [ ] **Step 3: Create `tsconfig.build.json`** (mirrors `@scalar/helpers`)

```json
{
  "extends": "./tsconfig.json",
  "include": ["src"],
  "exclude": ["**/*.test.ts", "**/*.bench.ts"],
  "compilerOptions": {
    "declaration": true,
    "declarationMap": true,
    "noEmit": false,
    "outDir": "dist/"
  }
}
```

- [ ] **Step 4: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
  },
})
```

- [ ] **Step 5: Create a temporary placeholder `src/core/index.ts`** (replaced in Task 2)

```ts
export const PLACEHOLDER = true
```

- [ ] **Step 6: Install and verify the workspace picks up the package**

Run: `pnpm install`
Expected: completes without error; `@scalar/i18n` resolves in the workspace.

- [ ] **Step 7: Commit**

```bash
git add packages/i18n
git commit -m "feat(i18n): scaffold @scalar/i18n package"
```

---

### Task 2: i18n core — `createI18n` with lookup + English fallback

**Files:**
- Create: `packages/i18n/src/core/types.ts`
- Create: `packages/i18n/src/core/create-i18n.ts`
- Create: `packages/i18n/src/core/create-i18n.test.ts`
- Modify: `packages/i18n/src/core/index.ts` (replace placeholder)

**Interfaces:**
- Produces:
  - `type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>>`
  - `type Message = string | PluralForms`
  - `type Messages = Record<string, Message>`
  - `type LocaleMessages = Record<string, Messages>`
  - `type TranslateParams = Record<string, string | number>`
  - `type I18n = { t: (key: string, params?: TranslateParams) => string; getLocale: () => string }`
  - `type CreateI18nOptions = { locale: string | (() => string); messages: LocaleMessages; fallbackLocale?: string }`
  - `createI18n(options: CreateI18nOptions): I18n`

- [ ] **Step 1: Write the failing test** — `packages/i18n/src/core/create-i18n.test.ts`

```ts
import { describe, expect, it } from 'vitest'

import { createI18n } from './create-i18n'

const messages = {
  en: { 'a.greeting': 'Hello', 'a.only-en': 'English only' },
  ru: { 'a.greeting': 'Привет' },
}

describe('create-i18n', () => {
  it('returns the message for the active locale', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.greeting')).toBe('Привет')
  })

  it('falls back to English when the key is missing in the active locale', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.only-en')).toBe('English only')
  })

  it('reads the active locale from a getter on every call', () => {
    let locale = 'en'
    const { t } = createI18n({ locale: () => locale, messages })
    expect(t('a.greeting')).toBe('Hello')
    locale = 'ru'
    expect(t('a.greeting')).toBe('Привет')
  })

  it('returns the key as a last resort when missing everywhere', () => {
    const { t } = createI18n({ locale: 'ru', messages })
    expect(t('a.missing')).toBe('a.missing')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/i18n --run`
Expected: FAIL ("Cannot find module './create-i18n'" / `createI18n` not defined).

- [ ] **Step 3: Create `src/core/types.ts`**

```ts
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
```

- [ ] **Step 4: Create `src/core/create-i18n.ts`**

```ts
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

  const resolve = (key: string): Message | undefined =>
    messages[getLocale()]?.[key] ?? messages[fallbackLocale]?.[key]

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
```

- [ ] **Step 5: Replace `src/core/index.ts`**

```ts
export { createI18n } from './create-i18n'
export type {
  CreateI18nOptions,
  I18n,
  LocaleMessages,
  Message,
  Messages,
  PluralForms,
  TranslateParams,
} from './types'
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `pnpm vitest packages/i18n --run`
Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
git add packages/i18n/src/core
git commit -m "feat(i18n): add createI18n core with English fallback"
```

---

### Task 3: i18n core — interpolation

**Files:**
- Modify: `packages/i18n/src/core/create-i18n.test.ts`

**Interfaces:**
- Consumes: `createI18n` (Task 2). No signature change.

- [ ] **Step 1: Add failing tests** to `create-i18n.test.ts` inside the `describe`

```ts
  it('interpolates named placeholders', () => {
    const { t } = createI18n({
      locale: 'en',
      messages: { en: { 'a.hello': 'Hello, {name}!' } },
    })
    expect(t('a.hello', { name: 'Ada' })).toBe('Hello, Ada!')
  })

  it('stringifies numeric params and leaves unknown placeholders intact', () => {
    const { t } = createI18n({
      locale: 'en',
      messages: { en: { 'a.min': 'At least {min}, {unknown}' } },
    })
    expect(t('a.min', { min: 42 })).toBe('At least 42, {unknown}')
  })
```

- [ ] **Step 2: Run tests**

Run: `pnpm vitest packages/i18n --run`
Expected: PASS (interpolation already implemented in Task 2; these lock the behavior).

- [ ] **Step 3: Commit**

```bash
git add packages/i18n/src/core/create-i18n.test.ts
git commit -m "test(i18n): cover interpolation behavior"
```

---

### Task 4: i18n core — pluralization via `Intl.PluralRules`

**Files:**
- Modify: `packages/i18n/src/core/create-i18n.test.ts`

**Interfaces:**
- Consumes: `createI18n` (Task 2). Plural messages use `Message = PluralForms` and `params.count`.

- [ ] **Step 1: Add failing tests** to `create-i18n.test.ts`

```ts
  const plural = {
    en: { 'a.results': { one: '{count} result', other: '{count} results' } },
    ru: {
      'a.results': {
        one: '{count} результат',
        few: '{count} результата',
        many: '{count} результатов',
      },
    },
  }

  it('selects English plural forms by count', () => {
    const { t } = createI18n({ locale: 'en', messages: plural })
    expect(t('a.results', { count: 1 })).toBe('1 result')
    expect(t('a.results', { count: 5 })).toBe('5 results')
  })

  it('selects Russian plural forms (one/few/many) by count', () => {
    const { t } = createI18n({ locale: 'ru', messages: plural })
    expect(t('a.results', { count: 1 })).toBe('1 результат')
    expect(t('a.results', { count: 3 })).toBe('3 результата')
    expect(t('a.results', { count: 5 })).toBe('5 результатов')
  })
```

- [ ] **Step 2: Run tests**

Run: `pnpm vitest packages/i18n --run`
Expected: PASS (plural logic implemented in Task 2; these lock en + ru selection).

- [ ] **Step 3: Commit**

```bash
git add packages/i18n/src/core/create-i18n.test.ts
git commit -m "test(i18n): cover Intl.PluralRules selection for en and ru"
```

---

### Task 5: Catalogs — `en`, `ru`, and the `MessageKey` type

**Files:**
- Create: `packages/i18n/src/catalogs/en.ts`
- Create: `packages/i18n/src/catalogs/keys.ts`
- Create: `packages/i18n/src/catalogs/ru.ts`
- Create: `packages/i18n/src/catalogs/ru.test.ts`

**Interfaces:**
- Produces:
  - `en` — canonical catalog (typed `Messages`), seeded with the Operation keys used in Task 12.
  - `type MessageKey = keyof typeof en`
  - `ru` — typed `Partial<Record<MessageKey, Message>>`.

- [ ] **Step 1: Create `src/catalogs/en.ts`** (seed; later tasks append keys)

```ts
import type { Messages } from '@/core/types'

/**
 * Canonical English catalog. This is the source of truth: every key must exist
 * here, and `MessageKey` is derived from it. Keys are namespaced by area.
 */
export const en = {
  'operation.pathParameters': 'Path Parameters',
  'operation.queryParameters': 'Query Parameters',
  'operation.headers': 'Headers',
  'operation.cookies': 'Cookies',
  'operation.body': 'Body',
  'operation.responses': 'Responses',
  'operation.headers.show': 'Show Headers',
  'operation.headers.hide': 'Hide Headers',
} satisfies Messages
```

- [ ] **Step 2: Create `src/catalogs/keys.ts`**

```ts
import type { Message } from '@/core/types'

import { en } from './en'

/** Every translatable key, derived from the canonical English catalog. */
export type MessageKey = keyof typeof en

/** A locale catalog that may translate any subset of the canonical keys. */
export type LocaleCatalog = Partial<Record<MessageKey, Message>>
```

- [ ] **Step 3: Create `src/catalogs/ru.ts`**

```ts
import type { LocaleCatalog } from './keys'

/** Russian catalog. Typed against `MessageKey`, so a renamed key is a compile error. */
export const ru: LocaleCatalog = {
  'operation.pathParameters': 'Параметры пути',
  'operation.queryParameters': 'Параметры запроса',
  'operation.headers': 'Заголовки',
  'operation.cookies': 'Cookie',
  'operation.body': 'Тело запроса',
  'operation.responses': 'Ответы',
  'operation.headers.show': 'Показать заголовки',
  'operation.headers.hide': 'Скрыть заголовки',
}
```

- [ ] **Step 4: Write the test** — `src/catalogs/ru.test.ts`

```ts
import { describe, expect, it } from 'vitest'

import { en } from './en'
import { ru } from './ru'

describe('ru', () => {
  it('only uses keys that exist in the English catalog', () => {
    const enKeys = new Set(Object.keys(en))
    const unknown = Object.keys(ru).filter((key) => !enKeys.has(key))
    expect(unknown).toEqual([])
  })

  it('translates the seeded Operation keys', () => {
    expect(ru['operation.responses']).toBe('Ответы')
  })
})
```

- [ ] **Step 5: Run tests**

Run: `pnpm vitest packages/i18n --run`
Expected: PASS.

- [ ] **Step 6: Type-check** (proves `Partial<Record<MessageKey, …>>` typing holds)

Run: `pnpm --filter @scalar/i18n types:check`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add packages/i18n/src/catalogs
git commit -m "feat(i18n): add en/ru catalogs and MessageKey type"
```

---

### Task 6: Vue layer — `provideI18n` / `useI18n`

**Files:**
- Create: `packages/i18n/src/vue/use-i18n.ts`
- Create: `packages/i18n/src/vue/index.ts`
- Create: `packages/i18n/src/vue/use-i18n.test.ts`

**Interfaces:**
- Produces:
  - `I18N_SYMBOL: InjectionKey<I18n>`
  - `provideI18n(i18n: I18n): void`
  - `useI18n(): I18n` — returns the injected instance, or a shared English-only fallback so components work with no provider.

- [ ] **Step 1: Write the failing test** — `src/vue/use-i18n.test.ts`

```ts
import { createI18n } from '@/core/create-i18n'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/i18n --run`
Expected: FAIL ("Cannot find module './use-i18n'").

- [ ] **Step 3: Create `src/vue/use-i18n.ts`**

```ts
import { inject, type InjectionKey, provide } from 'vue'

import { createI18n } from '@/core/create-i18n'
import type { I18n } from '@/core/types'

import { en } from '@/catalogs/en'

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
```

- [ ] **Step 4: Create `src/vue/index.ts`**

```ts
export { I18N_SYMBOL, provideI18n, useI18n } from './use-i18n'
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm vitest packages/i18n --run`
Expected: PASS.

- [ ] **Step 6: Build the package** (later tasks import it from other packages)

Run: `pnpm --filter @scalar/i18n build`
Expected: emits `dist/core`, `dist/vue`, `dist/catalogs`.

- [ ] **Step 7: Commit**

```bash
git add packages/i18n/src/vue
git commit -m "feat(i18n): add provideI18n/useI18n Vue layer"
```

---

# Phase 2 — Config option and app-root wiring

### Task 7: Add `locale` to the runtime schema (`@scalar/schemas`)

**Files:**
- Modify: `packages/schemas/src/api-reference/base-configuration.ts` (add field in `baseConfigurationSchema`)
- Modify: `packages/schemas/src/api-reference/api-reference-configuration.ts:~316` (apply default)
- Modify: `packages/schemas/src/api-reference/api-referece-configuration.test.ts` (note the existing filename typo)

**Interfaces:**
- Produces: `locale: string` survives `apiReferenceConfigurationWithSourceSchema(...)`, defaulting to `'en'`.

- [ ] **Step 1: Write the failing test** — append to `api-referece-configuration.test.ts`

```ts
import { describe, expect, it } from 'vitest'

import { apiReferenceConfigurationWithSourceSchema } from './api-reference-configuration'

describe('locale option', () => {
  it('defaults locale to en', () => {
    expect(apiReferenceConfigurationWithSourceSchema({ url: 'https://x' }).locale).toBe('en')
  })

  it('preserves an explicit locale through coercion', () => {
    expect(apiReferenceConfigurationWithSourceSchema({ url: 'https://x', locale: 'ru' }).locale).toBe('ru')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/schemas --run`
Expected: FAIL (`locale` is `undefined` — stripped by coercion).

- [ ] **Step 3: Add the field** in `base-configuration.ts` inside `baseConfigurationSchema` (next to `theme` / `searchHotKey`)

```ts
  locale: optional(string(), {
    typeComment: 'UI language for Scalar chrome (e.g. "ru"). Defaults to English.',
  }),
```

(`optional` and `string` are already imported at the top of this file.)

- [ ] **Step 4: Apply the default** in `api-reference-configuration.ts`, directly below the `input.modelsSectionLabel ??= DEFAULT_MODELS_SECTION_LABEL` line (~316)

```ts
  input.locale ??= 'en'
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm vitest packages/schemas --run`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/schemas/src/api-reference
git commit -m "feat(schemas): add locale option to api-reference configuration"
```

---

### Task 8: Add `locale` to the type-side schema (`@scalar/types`)

**Files:**
- Modify: `packages/types/src/api-reference/base-configuration.ts` (Zod)
- Modify: `packages/types/src/api-reference/types.ts` (interface mirror, if `locale`'s sibling options appear there — follow how `modelsSectionLabel` is mirrored)
- Create: `packages/types/src/api-reference/locale.test.ts`

**Interfaces:**
- Produces: `ApiReferenceConfigurationRaw['locale']?: string` (the type the rest of the codebase Picks from).

- [ ] **Step 1: Write the failing test** — `locale.test.ts`

```ts
import { describe, expect, it } from 'vitest'

import { baseConfigurationSchema } from './base-configuration'

describe('locale (type schema)', () => {
  it('parses an explicit locale', () => {
    expect(baseConfigurationSchema.parse({ locale: 'ru' }).locale).toBe('ru')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/types --run`
Expected: FAIL (`locale` absent from the Zod object → stripped).

- [ ] **Step 3: Add the field** to `baseConfigurationSchema` in the types-side `base-configuration.ts` (Zod, matching the `modelsSectionLabel` style)

```ts
  /**
   * UI language for Scalar chrome (e.g. `ru`).
   * @default 'en'
   */
  locale: z.string().optional().default('en').catch('en'),
```

(If `base-configuration.ts` does not import `z`, add `import { z } from 'zod'` consistent with the file; the api-reference-configuration.ts in this package already uses `z`.)

- [ ] **Step 4: Mirror in `types.ts` if needed.** Grep `types.ts` for `modelsSectionLabel`; if there is a hand-written interface that lists config options, add `locale?: string` there too. If no such mirror exists for base options, skip.

Run: `grep -n "modelsSectionLabel\|searchHotKey" packages/types/src/api-reference/types.ts`

- [ ] **Step 5: Run tests + types**

Run: `pnpm vitest packages/types --run`
Expected: PASS.
Run: `pnpm --filter @scalar/types types:check`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add packages/types/src/api-reference
git commit -m "feat(types): add locale to api-reference configuration type"
```

---

### Task 9: Expose `locale` through `ApiClientOptions`

**Files:**
- Modify: `packages/api-client/src/v2/types/options.ts:9-20`
- Create: `packages/api-client/src/v2/types/options.test.ts`

**Interfaces:**
- Consumes: `ApiReferenceConfigurationRaw['locale']` (Task 8).
- Produces: `ApiClientOptions['locale']?: string`.

- [ ] **Step 1: Write the failing test** — `options.test.ts`

```ts
import { describe, expectTypeOf, it } from 'vitest'

import type { ApiClientOptions } from './options'

describe('ApiClientOptions', () => {
  it('includes an optional locale', () => {
    expectTypeOf<ApiClientOptions['locale']>().toEqualTypeOf<string | undefined>()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/api-client --run options.test`
Expected: FAIL (type error: `locale` not on `ApiClientOptions`).

- [ ] **Step 3: Add `'locale'`** to the `Pick` in `options.ts`

```ts
export type ApiClientOptions = Partial<
  Pick<
    ApiReferenceConfigurationRaw,
    | 'authentication'
    | 'baseServerURL'
    | 'hideClientButton'
    | 'hiddenClients'
    | 'locale'
    | 'oauth2RedirectUri'
    | 'proxyUrl'
    | 'servers'
  >
> & {
  /**
   * Custom fetch implementation used for all outgoing API requests.
   * When provided, replaces the global fetch in the request execution engine (sendRequest).
   */
  customFetch?: CustomFetch
}
```

- [ ] **Step 4: Run test + types**

Run: `pnpm vitest packages/api-client --run options.test`
Expected: PASS.
Run: `pnpm --filter @scalar/api-client types:check`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add packages/api-client/src/v2/types/options.ts packages/api-client/src/v2/types/options.test.ts
git commit -m "feat(api-client): expose locale through ApiClientOptions"
```

---

### Task 10: Provide i18n at the `api-reference` root

**Files:**
- Modify: `packages/api-reference/src/components/ApiReference.vue` (add import + provide near the existing `provide(PLUGIN_MANAGER_SYMBOL, …)`)
- Modify: `packages/api-reference/package.json` (add `@scalar/i18n` dependency)

**Interfaces:**
- Consumes: `createI18n` (`@scalar/i18n/core`), `provideI18n` (`@scalar/i18n/vue`), `en`/`ru` catalogs, `config.locale` (Task 7/8).
- Produces: an i18n instance available to every `api-reference` component via `useI18n()`.

- [ ] **Step 1: Add the dependency** to `packages/api-reference/package.json` `dependencies`

```json
    "@scalar/i18n": "workspace:*",
```

- [ ] **Step 2: Add imports** to `ApiReference.vue` `<script setup>` (with the other `@scalar/*` imports)

```ts
import { createI18n } from '@scalar/i18n/core'
import { provideI18n } from '@scalar/i18n/vue'
import { en } from '@scalar/i18n/catalogs/en'
import { ru } from '@scalar/i18n/catalogs/ru'
```

- [ ] **Step 3: Create and provide the instance.** Locate where the active/first normalized configuration is available (the same value that surfaces `modelsSectionLabel`), then add near the existing `provide(PLUGIN_MANAGER_SYMBOL, pluginManager)`:

```ts
// UI language for Scalar chrome. Reactive: the getter re-reads the active config
// so switching locale re-renders translated strings.
const i18n = createI18n({
  locale: () => activeConfiguration.value?.locale ?? 'en',
  messages: { en, ru },
})
provideI18n(i18n)
```

Replace `activeConfiguration.value?.locale` with the actual accessor used in this component for the resolved configuration object (the one carrying `modelsSectionLabel`). If only `props.configuration` is available, derive it via the existing `coerce(apiReferenceConfigurationSchema, …)` already imported in this file.

- [ ] **Step 4: Install + type-check**

Run: `pnpm install`
Run: `pnpm --filter @scalar/api-reference types:check`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add packages/api-reference/package.json packages/api-reference/src/components/ApiReference.vue
git commit -m "feat(api-reference): provide i18n instance from config.locale"
```

---

### Task 11: Provide i18n at the `api-client` root(s)

**Files:**
- Modify: `packages/api-client/src/v2/features/modal/helpers/create-api-client-modal.ts` (add `app.provide` after `createApp`)
- Modify: `packages/api-client/package.json` (add `@scalar/i18n` dependency)
- Inventory: other `createApp(` roots in `packages/api-client/src` (full app/web/standalone entries) — provide i18n there too.

**Interfaces:**
- Consumes: `createI18n`, `I18N_SYMBOL`, `en`/`ru`, `options.locale` (Task 9).
- Produces: i18n available to every api-client component via `useI18n()`.

- [ ] **Step 1: Add the dependency** to `packages/api-client/package.json` `dependencies`

```json
    "@scalar/i18n": "workspace:*",
```

- [ ] **Step 2: Add imports** to `create-api-client-modal.ts`

```ts
import { createI18n } from '@scalar/i18n/core'
import { I18N_SYMBOL } from '@scalar/i18n/vue'
import { en } from '@scalar/i18n/catalogs/en'
import { ru } from '@scalar/i18n/catalogs/ru'
```

- [ ] **Step 3: Provide on the app**, immediately after `const app = createApp(Modal, { … })` (line ~127)

```ts
// Reactive locale: re-reads optionsRef so updateOptions({ locale }) re-renders translations.
app.provide(
  I18N_SYMBOL,
  createI18n({
    locale: () => toValue(optionsRef).locale ?? 'en',
    messages: { en, ru },
  }),
)
```

(`toValue` is already imported in this file.)

- [ ] **Step 4: Inventory other roots**

Run: `grep -rn "createApp(" packages/api-client/src`
For each additional app root (e.g. the standalone/web client), add the same `app.provide(I18N_SYMBOL, createI18n({ locale: () => <localeSource> ?? 'en', messages: { en, ru } }))`, sourcing the locale from that entry's options/config.

- [ ] **Step 5: Install + type-check**

Run: `pnpm install`
Run: `pnpm --filter @scalar/api-client types:check`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add packages/api-client/package.json packages/api-client/src
git commit -m "feat(api-client): provide i18n instance from options.locale"
```

---

# Phase 3 — Reference conversion (the pattern)

### Task 12: Convert the Operation parameters / responses area

**Files:**
- Modify: `packages/api-reference/src/features/Operation/components/OperationParameters.vue`
- Modify: `packages/api-reference/src/features/Operation/components/OperationResponses.vue`
- Modify: `packages/api-reference/src/features/Operation/components/Headers.vue`
- Create: `packages/api-reference/src/features/Operation/components/OperationResponses.test.ts`

**Interfaces:**
- Consumes: `useI18n` (`@scalar/i18n/vue`), `I18N_SYMBOL`, the `operation.*` keys seeded in Task 5.

- [ ] **Step 1: Write the failing test** — `OperationResponses.test.ts`

```ts
import { createI18n } from '@scalar/i18n/core'
import { I18N_SYMBOL } from '@scalar/i18n/vue'
import { ru } from '@scalar/i18n/catalogs/ru'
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest packages/api-reference --run OperationResponses`
Expected: FAIL (renders "Responses", not "Ответы").

- [ ] **Step 3: Convert `OperationResponses.vue`.** Add to `<script setup>`:

```ts
import { useI18n } from '@scalar/i18n/vue'

const { t } = useI18n()
```

Replace the heading and aria-label in the template:

```vue
    <div class="text-c-1 mt-3 mb-3 leading-[1.45] font-medium">{{ t('operation.responses') }}</div>
    <ul
      :aria-label="t('operation.responses')"
      class="mb-3 list-none p-0 text-sm">
```

- [ ] **Step 4: Convert `OperationParameters.vue`.** Add the same import + `const { t } = useI18n()`, then replace the five slot titles:

```vue
    <template #title>{{ t('operation.pathParameters') }}</template>
```
```vue
    <template #title>{{ t('operation.queryParameters') }}</template>
```
```vue
    <template #title>{{ t('operation.headers') }}</template>
```
```vue
    <template #title>{{ t('operation.cookies') }}</template>
```
```vue
    <template #title>{{ t('operation.body') }}</template>
```

- [ ] **Step 5: Convert `Headers.vue`.** Add the same import + `const { t } = useI18n()`, then replace the toggle text:

```vue
          <template v-if="open">{{ t('operation.headers.hide') }}</template>
          <template v-else>{{ t('operation.headers.show') }}</template>
```

- [ ] **Step 6: Run test to verify it passes**

Run: `pnpm vitest packages/api-reference --run OperationResponses`
Expected: PASS.

- [ ] **Step 7: Format + type-check the changed files**

Run: `pnpm prettier --write packages/api-reference/src/features/Operation/components/Operation*.vue packages/api-reference/src/features/Operation/components/Headers.vue`
Run: `pnpm --filter @scalar/api-reference types:check`
Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add packages/api-reference/src/features/Operation/components
git commit -m "feat(api-reference): localize Operation parameters and responses"
```

---

# Phase 4 — Remaining conversions

Each task **applies the Conversion Recipe**. For each: add the listed keys to `en.ts` and `ru.ts`, convert the listed files, add a `shallowMount` test (provided Russian instance, assert the Russian text) for at least one representative component in the task, format, run the package tests, and commit. The string tables below are the known baseline; grep each file for any additional user-facing strings and convert those too.

### Task 13: api-reference — Search

**Files:**
- Modify: `packages/api-reference/src/features/Search/components/SearchButton.vue`
- Modify: `packages/api-reference/src/features/Search/components/SearchModal.vue`
- Modify: `packages/api-reference/src/features/Search/components/SearchResult.vue`
- Test: `packages/api-reference/src/features/Search/components/SearchResult.test.ts`

**Keys (en → ru):**
- `search.label` `Search` → `Поиск`
- `search.placeholder` `Search...` → `Поиск...`
- `search.noResults` `No results` → `Нет результатов`
- `search.entry.heading` `Heading` → `Заголовок`
- `search.entry.operation` `Operation` → `Операция`
- `search.entry.tag` `Tag` → `Тег`
- `search.entry.webhook` `Webhook` → `Веб-хук`

Note: the `model` entry label keeps `modelsSectionLabel` (do not route through i18n). Apply the Conversion Recipe; verify search slugs/anchors are unchanged.

### Task 14: api-reference — Authentication

**Files:**
- Modify: `packages/api-reference/src/components/Content/Auth/Auth.vue` (and sibling Auth components with copy)
- Test: `packages/api-reference/src/components/Content/Auth/Auth.test.ts`

**Keys (en → ru):**
- `auth.title` `Authentication` → `Аутентификация`

Grep the Auth directory for additional labels (flow names, button text) and add keys as found.

### Task 15: api-reference — Download links / info block

**Files:**
- Modify: `packages/api-reference/src/blocks/scalar-info-block/components/DownloadLink.vue`
- Test: `packages/api-reference/src/blocks/scalar-info-block/components/DownloadLink.test.ts`

**Keys (en → ru):**
- `download.openapi` `Download OpenAPI Document` → `Скачать документ OpenAPI`
- `download.asyncapi` `Download AsyncAPI Document` → `Скачать документ AsyncAPI`

The computed `label` becomes `documentType === 'asyncapi' ? t('download.asyncapi') : t('download.openapi')`.

### Task 16: api-reference — Show More / misc buttons

**Files:**
- Modify: `packages/api-reference/src/components/ShowMoreButton.vue`
- Modify: `packages/api-reference/src/components/Content/Schema/SchemaEnums.vue`
- Test: `packages/api-reference/src/components/ShowMoreButton.test.ts`

**Keys (en → ru):**
- `common.showMore` `Show More` → `Показать ещё`
- `schema.showAllValues` `Show all values` → `Показать все значения`
- `schema.hideValues` `Hide values` → `Скрыть значения`

### Task 17: api-reference — AsyncAPI Message / channels

**Files:**
- Modify: `packages/api-reference/src/components/Content/AsyncApi/Message.vue`
- Modify: any sibling AsyncAPI components with copy (grep the `AsyncApi` directory)
- Test: `packages/api-reference/src/components/Content/AsyncApi/Message.test.ts`

**Keys (en → ru):**
- `asyncapi.payload` `Payload` → `Полезная нагрузка`
- (reuse `operation.headers` for the `Headers` label)

### Task 18: api-reference — sidebar / navigation / GettingStarted

**Files:**
- Modify: `packages/api-reference/src/components/GettingStarted.vue`
- Modify: sidebar/navigation components with copy (grep `src/components` and `src/features` for remaining literals)
- Test: one representative component test

**Keys (en → ru):** derive from grep. Known examples:
- `gettingStarted.integrations` `INTEGRATIONS` → `ИНТЕГРАЦИИ`
- `gettingStarted.theming` `THEMING` → `ОФОРМЛЕНИЕ`
- `nav.copyLink` (aria) `Copy link` → `Скопировать ссылку`

Do NOT translate brand/proper nouns ("Swagger Editor", product names).

### Task 19: api-reference — sweep remaining literals

**Files:** the rest of `packages/api-reference/src`.

- [ ] **Step 1:** Run a sweep for remaining hardcoded English:

```bash
grep -rnE ">[A-Z][a-z]+ [A-Za-z ]+<|aria-label=\"[A-Z]|placeholder=\"[A-Z]|title=\"[A-Z]" packages/api-reference/src --include=*.vue
```

- [ ] **Step 2:** For each genuine UI string found (excluding proper nouns, slugs, and dev-only text), apply the Conversion Recipe.
- [ ] **Step 3:** Add a short `log`/PR note listing files converted in this sweep (no silent caps).
- [ ] **Step 4:** Format, test, commit.

### Task 20: api-client — address bar

**Files:**
- Modify: `packages/api-client/src/v2/blocks/scalar-address-bar-block/components/AddressBar.vue`
- Test: `packages/api-client/src/v2/blocks/scalar-address-bar-block/components/AddressBar.test.ts`

**Keys (en → ru):**
- `client.addressBar.placeholder` `Enter a URL` → `Введите URL`

### Task 21: api-client — request/response blocks and controls

**Files:**
- Modify: `packages/api-client/src/v2/blocks/request-block/components/Header.vue` (and operation-block `Header.vue`)
- Modify: response-block components with copy (grep `packages/api-client/src/v2/blocks/response-block`)
- Test: one representative component test

**Keys (en → ru):**
- `client.closeClient` (aria) `Close Client` → `Закрыть клиент`
- additional request/response labels from grep.

### Task 22: api-client — parameter validation messages

**Files:**
- Modify: `packages/api-client/src/v2/blocks/request-block/helpers/validate-parameter.ts`
- Test: `packages/api-client/src/v2/blocks/request-block/helpers/validate-parameter.test.ts`

This helper is plain TS, not a component, so it cannot call `useI18n()` from a setup context. Add a `t` parameter to the validation function signature and pass `useI18n().t` from the calling component; OR return a key + params object and translate at the call site. Choose the smaller diff for the existing callers (grep the callers first).

**Keys (en → ru):**
- `client.validation.number` `Value must be a number (e.g., 42.5)` → `Значение должно быть числом (например, 42.5)`
- `client.validation.integer` `Value must be a whole number (e.g., 42)` → `Значение должно быть целым числом (например, 42)`
- `client.validation.min` `Value must be {min} or greater` → `Значение должно быть не меньше {min}`
- `client.validation.max` `Value must be {max} or less` → `Значение должно быть не больше {max}`
- `client.validation.date` `Please enter a valid date in YYYY-MM-DD format (e.g., 2024-03-20)` → `Введите корректную дату в формате ГГГГ-ММ-ДД (например, 2024-03-20)`
- `client.validation.dateTime` `Please enter a valid date and time in RFC 3339 format (e.g., 2024-03-20T13:45:30Z)` → `Введите корректные дату и время в формате RFC 3339 (например, 2024-03-20T13:45:30Z)`
- `client.validation.email` `Please enter a valid email address (e.g., user@example.com)` → `Введите корректный адрес электронной почты (например, user@example.com)`
- `client.validation.uri` `Please enter a valid URI (e.g., https://example.com)` → `Введите корректный URI (например, https://example.com)`

Convert the `${schema.minimum}` template literals to `t('client.validation.min', { min: schema.minimum })`.

### Task 23: components — `ScalarVirtualTextSearch` labels prop (decoupled)

**Files:**
- Modify: `packages/components/src/components/ScalarVirtualText/ScalarVirtualTextSearch.vue`
- Modify: the api-reference/api-client call sites that render it (pass localized `labels`)
- Test: `packages/components/src/components/ScalarVirtualText/ScalarVirtualTextSearch.test.ts`

**`@scalar/components` MUST NOT import `@scalar/i18n`.** Instead add a `labels` prop with English defaults:

- [ ] **Step 1:** Add to `<script setup>`:

```ts
type SearchLabels = {
  search: string
  find: string
  noResults: string
  previousMatch: string
  nextMatch: string
  closeSearch: string
}

const { labels = {
  search: 'Search in text',
  find: 'Find...',
  noResults: 'No results',
  previousMatch: 'Previous match',
  nextMatch: 'Next match',
  closeSearch: 'Close search',
} } = defineProps<{ labels?: SearchLabels }>()
```

- [ ] **Step 2:** Replace the hardcoded strings in the template with `labels.*` (keep keyboard-shortcut suffixes like `(Shift+Enter)` appended in the template, or fold them into the label values).
- [ ] **Step 3:** Add keys to `en.ts`/`ru.ts`:
  - `components.search.search` `Search in text` → `Поиск по тексту`
  - `components.search.find` `Find...` → `Найти...`
  - `components.search.noResults` `No results` → `Нет результатов`
  - `components.search.previousMatch` `Previous match` → `Предыдущее совпадение`
  - `components.search.nextMatch` `Next match` → `Следующее совпадение`
  - `components.search.closeSearch` `Close search` → `Закрыть поиск`
- [ ] **Step 4:** At each api-reference/api-client call site, pass `:labels="{ search: t('components.search.search'), … }"`.
- [ ] **Step 5:** Test that the component renders provided `labels` and falls back to English defaults with none. Format, run `pnpm vitest packages/components --run`, commit.

### Task 24: components — sweep remaining copy

**Files:** the rest of `packages/components/src` (excluding `ScalarCodeBlock/constants.ts` `LANGUAGE_LABELS`, which stays untranslated).

Apply the same decoupled `labels`-prop approach to any other component with user-facing copy found via:

```bash
grep -rnE "aria-label=\"[A-Z]|placeholder=\"[A-Z]|title=\"[A-Z]" packages/components/src --include=*.vue
```

Format, test, commit.

---

# Phase 5 — Spec-content localization track

### Task 25: Document serving a Russian OpenAPI document

**Files:**
- Create: `documentation/guides/localization.md` (or the repo's docs location — grep for an existing guides directory)
- Optional: `packages/api-reference/src/helpers/select-source-by-locale.ts` + test

**Interfaces:**
- Consumes: existing multi-source support (`sources` array on the configuration) and `config.locale`.

- [ ] **Step 1:** Write the guide: how to pass multiple `sources` (one English, one Russian OpenAPI document) and how `locale` selects the UI language. Explain that document *content* (descriptions/summaries) is the user's data — translate the OpenAPI file itself.
- [ ] **Step 2 (optional helper):** If a default-source-by-locale convenience is wanted, add a pure helper that, given the normalized sources and `locale`, returns the source whose slug matches the locale code (e.g. `ru`), else the default. TDD it (`select-source-by-locale.test.ts`), then wire it where the default source is chosen.
- [ ] **Step 3:** Commit.

```bash
git add documentation packages/api-reference/src/helpers
git commit -m "docs(i18n): document serving a localized OpenAPI document"
```

---

# Phase 6 — Finalization

### Task 26: Catalog completeness, changesets, and full verification

**Files:**
- Modify: `packages/i18n/src/catalogs/en.ts`, `ru.ts` (final pass)
- Create: changesets under `.changeset/`

- [ ] **Step 1: Catalog completeness check.** Confirm every key referenced via `t('…')` exists in `en.ts`:

```bash
grep -rhoE "t\('([^']+)'" packages --include=*.vue --include=*.ts | sed -E "s/t\('//;s/'//" | sort -u > /tmp/used-keys.txt
grep -oE "'[a-z][a-zA-Z.]+':" packages/i18n/src/catalogs/en.ts | tr -d "':" | sort -u > /tmp/en-keys.txt
comm -23 /tmp/used-keys.txt /tmp/en-keys.txt
```

Expected: empty output (no used key missing from `en`). Add any missing keys + Russian.

- [ ] **Step 2: Russian completeness.** List `en` keys absent from `ru` and translate them:

```bash
pnpm vitest packages/i18n --run
```

(The `ru.test.ts` subset check passes; for full coverage add an assertion that `Object.keys(ru).length === Object.keys(en).length` once translation is complete, or `log` the remaining count.)

- [ ] **Step 3: Add changesets** (`patch`/`minor`, never `major`) for every changed package:

Run: `pnpm changeset` — select `@scalar/i18n` (minor), and `patch` for `@scalar/schemas`, `@scalar/types`, `@scalar/api-reference`, `@scalar/api-client`, `@scalar/components`.

Run: `pnpm changeset status`
Expected: shows the intended version bumps.

- [ ] **Step 4: Lint + format all changed files**

```bash
CHANGED=$(git diff --name-only main...HEAD)
pnpm biome check --write --diagnostic-level=error --no-errors-on-unmatched --files-ignore-unknown=true $CHANGED
pnpm prettier --write $CHANGED
```

- [ ] **Step 5: Tests + types for every touched package**

```bash
pnpm vitest packages/i18n --run
pnpm vitest packages/schemas --run
pnpm vitest packages/types --run
pnpm vitest packages/api-reference --run
pnpm vitest packages/api-client --run
pnpm vitest packages/components --run
pnpm --filter @scalar/i18n types:check
pnpm --filter @scalar/api-reference types:check
pnpm --filter @scalar/api-client types:check
pnpm --filter @scalar/components types:check
```

Expected: all green.

- [ ] **Step 6: Knip**

Run: `pnpm knip`
Expected: no new unused exports/files/deps from this work.

- [ ] **Step 7: Visual artifacts.** Run the `api-reference` and `api-client` playgrounds with `locale: 'ru'` and capture en-vs-ru screenshots of the Operation section and one api-client surface for the PR's `## Visual` section.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore(i18n): complete catalogs, changesets, and verification"
```

---

## Self-Review

**Spec coverage:**
- Lightweight custom core (no vue-i18n) → Tasks 2–4. ✓
- `/core` + `/vue` split, `en` source-of-truth, `ru` Partial → Tasks 2, 5, 6. ✓
- `t` fallback / interpolation / `Intl.PluralRules` → Tasks 2–4. ✓
- Reactive locale via getter; SSR-safe (no browser globals at import) → Task 2 (getter), Tasks 10–11 (getter over reactive source). ✓
- `locale` in BOTH config schemas + default → Tasks 7, 8. ✓
- `locale` in `ApiClientOptions` → Task 9. ✓
- provideI18n at both app roots → Tasks 10, 11. ✓
- components decoupled (labels prop, no i18n dep) → Tasks 23, 24. ✓
- Full UI sweep (api-reference + api-client) → Tasks 12–22. ✓
- Spec-content track → Task 25. ✓
- Hard constraints (no proper nouns; routing unaffected) → Recipe step + Tasks 13, 18, 24; Global Constraints. ✓
- Testing + visual + changesets + knip → Task 26. ✓

**Placeholder scan:** Phase 4 tasks intentionally include a grep-inventory step (legitimate discovery, not deferred work); known strings are tabulated with translations. The api-client root inventory (Task 11) and components sweep (Task 24) are explicit, bounded discovery steps. No "TBD/implement later" steps.

**Type consistency:** `createI18n`, `I18n`, `Message`, `PluralForms`, `TranslateParams`, `LocaleMessages` defined in Task 2 and used identically in Tasks 5, 6, 10, 11. `I18N_SYMBOL` / `provideI18n` / `useI18n` defined in Task 6 and consumed in Tasks 10–12. `MessageKey` / `LocaleCatalog` defined in Task 5 and used by `ru.ts`. Catalog keys (`operation.*`) seeded in Task 5 match those used in Task 12.

**Known open item for execution:** Task 10 Step 3 — the exact accessor for the active configuration object carrying `locale` must be located in `ApiReference.vue` at execution time (the component is large); the task specifies the fallback (`coerce` the prop config) if no resolved accessor exists.
