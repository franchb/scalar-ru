# Localization

Scalar ships with built-in internationalization support. You can translate the UI chrome — buttons, labels, section headings, search, authentication panels, and so on — by passing a `locale` option to the configuration object.

The default locale is English (`'en'`). Russian (`'ru'`) is fully supported as a second locale.

## Setting the UI locale

Pass `locale` anywhere you pass the standard configuration object.

### HTML / JS API

```javascript
Scalar.createApiReference('#app', {
  url: '/openapi.json',
  locale: 'ru',
})
```

### Framework integrations

The same configuration object works across every Scalar integration (Express, Fastify, Hono, NestJS, Next.js, Nuxt, and others):

```javascript
// Example: Hono
app.get(
  '/doc',
  Scalar({
    url: '/openapi.json',
    locale: 'ru',
  }),
)
```

### API Client

The `locale` option is also accepted by the API Client (app and modal modes):

```javascript
import { createApiClient } from '@scalar/api-client'

createApiClient({
  locale: 'ru',
})
```

## What the locale option translates

The `locale` option translates Scalar's **own UI chrome**: navigation labels, button text, section headings, search labels and placeholders, authentication panel titles, response section headings, and similar shell text.

It does **not** translate the content of your OpenAPI document. Operation summaries, parameter descriptions, tag names, and other content come directly from your OpenAPI document and are rendered exactly as written. To present Russian content to your users, translate the OpenAPI document itself.

Scalar intentionally leaves certain tokens untranslated regardless of locale: programming-language names, HTTP method names (`GET`, `POST`, `PUT`, etc.), HTTP header names, and MIME types. These are technical identifiers that developers expect to see in their canonical English form.

## English fallback

English is the canonical catalog and the runtime fallback. Any key not yet translated in the Russian catalog falls back to its English equivalent automatically — the UI never shows a missing or broken label.

## Serving Russian document content

If you want both the UI chrome and the API document content in Russian, the recommended approach is to maintain a translated OpenAPI document and serve it alongside the original. Scalar's `sources` array lets users switch between documents without reloading the page.

```javascript
Scalar.createApiReference('#app', {
  locale: 'ru',
  sources: [
    {
      title: 'English',
      url: '/openapi.en.json',
    },
    {
      title: 'Русский',
      url: '/openapi.ru.json',
      default: true,
    },
  ],
})
```

In this setup:

- `locale: 'ru'` translates all Scalar UI chrome to Russian.
- `sources` provides two OpenAPI documents. The user can switch between them using the document picker in the sidebar.
- `default: true` makes the Russian document the one loaded on first visit.

The first entry in the `sources` array is the default when no entry has `default: true`. You can omit `default: true` and simply put the Russian document first if that suits your setup better.

## Contributing translations

The Russian catalog lives in `packages/i18n/src/catalogs/ru.ts`. The canonical English catalog — the source of truth for all message keys — is in `packages/i18n/src/catalogs/en.ts`.

To add or improve a Russian translation:

1. Open `packages/i18n/src/catalogs/en.ts` and find the key you want to translate.
2. Open `packages/i18n/src/catalogs/ru.ts` and add or update the corresponding key with the Russian text.
3. Run the tests to verify coverage:

   ```bash
   pnpm vitest packages/i18n --run
   ```

Any key present in the English catalog but missing from the Russian catalog will automatically fall back to English at runtime, so partial contributions are welcome.
