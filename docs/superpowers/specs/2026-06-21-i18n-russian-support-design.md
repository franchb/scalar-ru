# Design: Lightweight i18n for Scalar (UI chrome + spec-content track)

- **Date:** 2026-06-21
- **Status:** Approved (design); implementation plan to follow
- **Fork:** `scalar-ru`
- **Upstream goal:** Contribute the i18n system to `scalar/scalar`

## Problem

Scalar has zero internationalization infrastructure. Every user-facing string is
hardcoded in English across roughly 320 `.vue` files (125 in `api-reference`, 90
in `api-client`, 105 in `components`), plus scattered TypeScript constants and
error messages. There is no central place to collect strings, no locale system,
and no public configuration option for language beyond a single recently added
label override (`modelsSectionLabel`, merged upstream in PR #9309).

This fork needs a Russian UI. Hardcoding Russian into the components would create
permanent merge conflicts against upstream in exactly the files upstream edits
most. The sustainable path is a real i18n system: extract strings to keyed
catalogs, render through a translation function, and ship Russian as a locale.

## Goals

- Add a lightweight, dependency-free i18n system usable across Scalar packages.
- Render the full UI chrome of `api-reference` and `api-client` in Russian.
- Keep the system mergeable upstream (small footprint, follows existing patterns).
- Collapse the fork's upstream-merge surface for translated strings to a single
  catalog file instead of every touched template.
- Document a spec-content localization track (serving a translated OpenAPI doc).

## Non-goals

- Adopting a heavyweight i18n dependency (e.g. `vue-i18n`).
- RTL support (Russian is LTR; the `locale` option may inform `dir` later — YAGNI now).
- Translating the user's OpenAPI document automatically (that is the user's data;
  we only document how to serve a translated copy).
- Lazy-loading / code-splitting locale catalogs (deferred; only `en` + `ru` ship).

## Decisions (resolved during brainstorming)

1. **Foundation:** lightweight custom i18n core (not `vue-i18n`, not a pure
   label-override config). Smallest bundle, SSR-safe, most mergeable.
2. **Delivery:** one comprehensive PR (no upstream RFC gate first), structured as
   clean per-area commits so reviewers have a sane path. The fork becomes fully
   Russian the moment it lands.
3. **Pattern-validation target:** convert the Operation parameters/responses
   area first, then sweep the rest in the fixed order below.
4. **`@scalar/components` stays decoupled:** no dependency on `@scalar/i18n`. Its
   few user-facing strings become an optional `labels` prop object with English
   defaults; the app passes the localized object down. Only the two apps
   (`api-reference`, `api-client`) use `provideI18n()` / `useI18n()`.

## Architecture

A new pure-TypeScript `@scalar/i18n` package provides a tiny translation core
plus a thin Vue layer. The two apps get one i18n instance provided at their root
component and consumed anywhere via a `useI18n()` composable — mirroring the
existing root-level `provide`/`inject` pattern in `ApiReference.vue`
(`PLUGIN_MANAGER_SYMBOL`, `AGENT_CONTEXT_SYMBOL`). The shared `components`
library stays prop-driven. English is the canonical catalog and the runtime
fallback; Russian is layered on top and may be partial.

```
@scalar/i18n
  /core   (pure TS, zero-dep)   createI18n({ locale, messages, fallbackLocale }) -> { t, locale }
  /vue    (vue peer dep)        I18N_SYMBOL, provideI18n(instance), useI18n()
  catalogs:
    en.ts   source of truth, defines the key type
    ru.ts   Partial<typeof en>, runtime falls back to en

api-reference (app):
  config.locale  -> createI18n -> provideI18n() at root -> useI18n().t('key') in any component
api-client (standalone):
  options.locale -> createI18n -> provideI18n() at root -> useI18n().t('key') in any component

components (shared lib):
  stays props + English defaults; app passes localized strings down as a `labels` object
```

### Package shape and conventions

Follows the pure-TS convention used by `@scalar/helpers`:

- Build: `tsc -p tsconfig.build.json && tsc-alias -p tsconfig.build.json`.
- `exports` map with subpaths: `.` / `./core` / `./vue`.
- `vue` declared as a peer dependency, pulled only by the `/vue` entry.
- Tests with Vitest (`*.test.ts` alongside source); `describe`/`it`/`expect`
  imported explicitly.
- Internal workspace deps as `workspace:*`; shared third-party via `catalog:*`.

### The translation function `t(key, params?)`

1. Look up the dotted key in the active locale's catalog.
2. If missing, fall back to the `en` catalog; in dev, `console.warn` once per key.
   Never render a raw key or an empty string.
3. Interpolate `{param}` placeholders from `params`.
4. For plural keys, select the form via `Intl.PluralRules(locale)`. This is the
   key reason the lightweight approach is sufficient for Russian:
   `Intl.PluralRules('ru')` returns correct `one` / `few` / `many` / `other`
   forms natively, with no hand-written rule tables.

### Reactivity and SSR

- `locale` is a ref; `t` dereferences it so switching locale at runtime
  re-renders templates that call `t`.
- No browser globals at import time. `Intl` is available in Node. `provide` /
  `inject` work under `createSSRApp`, so the system is SSR-safe (relevant to the
  Next.js / Nuxt / Astro integrations).

### Catalog typing

- `en.ts` defines the canonical message shape; `MessageKey` derives from it.
- `ru.ts` is typed `Partial<typeof en>` so partial Russian compiles and falls
  back to English at runtime.
- Renaming or removing an `en` key surfaces as a compile error at every call
  site, preventing silent drift.

## Public API and configuration plumbing

A new base-level `locale` option, exposed on both the API Reference and the
standalone API Client. Configuration in Scalar is defined **twice** and a new
option must be added to **both** definitions or it will be dropped at runtime —
this is the single most important implementation constraint, and the
`modelsSectionLabel` precedent (PR #9309) touches exactly these same files.

### Where `locale` must be declared

1. **`@scalar/schemas/src/api-reference/base-configuration.ts`** (runtime,
   `@scalar/validation`). This is the schema that actually executes:
   `normalizeConfigurations()` (`packages/api-reference/src/helpers/normalize-configurations.ts:3,68`)
   runs every source through `apiReferenceConfigurationWithSourceSchema`, which
   does `coerce(apiReferenceConfigurationSchema, …)`. The schema is a structured
   `object({…})`, so **unknown keys do not survive coercion**. If `locale` is
   missing here, `config.locale` is gone before it ever reaches `createI18n` and
   the Russian UI silently fails. Add it as a sibling of `theme` / `searchHotKey`:

   ```ts
   locale: optional(string(), { typeComment: 'UI language for Scalar chrome, e.g. "ru". Defaults to English.' }),
   ```

   The English default is applied where the other defaults are, in
   `apiReferenceConfigurationWithSourceSchema` (alongside
   `input.modelsSectionLabel ??= …` at `api-reference-configuration.ts:316`):
   `input.locale ??= 'en'`.

2. **`@scalar/types/src/api-reference/base-configuration.ts`** (type source, Zod).
   This is where `ApiReferenceConfigurationRaw` is derived from and what the rest
   of the codebase types against. Mirror the option here (Zod), matching the
   `modelsSectionLabel` style:

   ```ts
   locale: z.string().optional().default('en').catch('en') // 'en' | 'ru' | (string & {})
   ```

   Keep any hand-written interface mirror in `types.ts` in sync, the same way
   `modelsSectionLabel` appears in `types.ts` as well.

### Exposing `locale` to the standalone API Client

`ApiClientOptions` (`packages/api-client/src/v2/types/options.ts:9-20`) is a
`Partial<Pick<ApiReferenceConfigurationRaw, …>>` over an explicit field subset,
plus `customFetch`. `createApiClientModal` and the standalone client are
configured through this type, so **`'locale'` must be added to the `Pick`** or
api-client surfaces stay on the default English locale regardless of what the
embedding reference passes. The api-client root then reads `options.locale`,
calls `createI18n`, and `provideI18n()` — the same wiring as the reference root.

### Scope note

The above is the entire public surface for this work. A consumer-supplied
`messages` override map (so any consumer can localize to any language by passing
their own strings) is a documented fast-follow, not part of this work — it keeps
the public surface and the review small. The fork does not need it; it ships
`ru.ts` directly.

## Conversion inventory (full sweep, ordered)

1. **Foundation** — `@scalar/i18n` (`/core` + `/vue`), `en` scaffold, `ru`, core
   tests; the `locale` option added to **both** config definitions
   (`@scalar/schemas` base config for runtime survival + default, and
   `@scalar/types` base config for the type) and to the `ApiClientOptions` `Pick`;
   `provideI18n()` at both app roots (`ApiReference.vue`, reading `config.locale`,
   and the api-client modal/app root, reading `options.locale`).
2. **api-reference** (in order): Operation (parameters/responses/headers — the
   pattern-validation target) → Search → Auth → sidebar / navigation →
   GettingStarted / info blocks / download links → Models/Schema → AsyncAPI
   (Message headers/payload, channels) → misc (ShowMore, copy-link, stray
   aria-labels).
3. **api-client** (in order): address bar → request block → response block →
   `validate-parameter.ts` error messages → header / close-client controls.
4. **components** — `ScalarVirtualTextSearch` (search aria-labels, `Find...`,
   `No results`, match navigation) and any other copy, refactored to a `labels`
   prop object with English defaults. No `@scalar/i18n` dependency added.
5. **Spec-content track** — documentation for serving a Russian OpenAPI document
   as an additional "source," plus an optional `locale` → default-source helper.
   Core already supports multiple sources, so this is mostly docs.
6. **Catalogs + tests + visual** — finalize full `en.ts` / `ru.ts`; confirm `ru`
   type-checks as `Partial<typeof en>`; capture en-vs-ru screenshots.

## Hard constraints

- **Do not translate proper nouns / technical tokens.** Programming-language
  names (`LANGUAGE_LABELS`), HTTP method names, header names, and MIME types stay
  as-is.
- **Translations must never affect routing.** Anchors, slugs, and IDs (for
  example the `#models` hash) derive from keys/IDs, not from display strings —
  the same invariant the `modelsSectionLabel` PR preserved. `t()` output is
  display-only and must never feed slug/anchor generation.

## Testing

- **Core (Vitest):** key lookup; `en` fallback for a missing `ru` key;
  `{param}` interpolation; `Intl.PluralRules` selection for English and Russian
  forms; unknown-key behavior (warn in dev, return `en`, never a raw key).
- **Type safety:** `ru` typed as `Partial<typeof en>`; a renamed `en` key
  produces a compile error at call sites.
- **Component:** a converted component renders the injected locale and falls back
  to English when no instance is provided.
- **Visual:** en-vs-ru screenshots of the converted Operation section and at
  least one api-client surface (repo requires visual artifacts on UI PRs).

## Rollout and fork strategy

- Land everything in one PR against the fork; the same commits are
  cherry-pickable into an upstream PR.
- Once a string is keyed, upstream edits to English wording change `en.ts`, not
  the component template. The fork's merge-conflict surface for translated
  strings collapses from "every template upstream touched" to a single catalog
  file — the property that makes a tracking Russian fork maintainable, and the
  reason the i18n route is chosen over hardcoding Russian.

## Risks and mitigations

- **Upstream may decline a large PR.** Mitigated by clean per-area commits and by
  following the accepted `modelsSectionLabel` precedent. If declined, the same
  commits still serve the fork.
- **Bundle size.** Only `en` + `ru` ship; catalogs kept lean; lazy-loading
  deferred. The standalone CDN build gains a small catalog object only.
- **`components` coupling debate.** Sidestepped by keeping `components`
  prop-driven with English defaults.

## After-change checklist (per CLAUDE.md)

Scoped to touched files/packages only:

- Biome check + Prettier on changed files.
- `pnpm vitest packages/i18n --run`, plus the converted packages
  (`packages/api-reference`, `packages/api-client`, `packages/components`).
- `pnpm --filter @scalar/i18n types:check` and per touched package.
- `pnpm changeset status`; add `patch`/`minor` changesets for changed packages.
- `pnpm knip` before opening the PR.
