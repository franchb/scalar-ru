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
  'search.label': 'Search',
  'search.placeholder': 'Search...',
  'search.noResults': 'No results',
  'search.entry.heading': 'Heading',
  'search.entry.operation': 'Operation',
  'search.entry.tag': 'Tag',
  'search.entry.webhook': 'Webhook',
  'search.aria.modal': 'Reference Search',
  'search.aria.results': 'Reference Search Results',
  'search.nav.navigate': 'Navigate',
  'search.nav.select': 'Select',
  'search.nav.instructions': 'Press up arrow / down arrow to navigate, enter to select, type to filter results',
  'auth.title': 'Authentication',
  'download.openapi': 'Download OpenAPI Document',
  'download.asyncapi': 'Download AsyncAPI Document',
  'common.showMore': 'Show More',
  'schema.showAllValues': 'Show all values',
  'schema.hideValues': 'Hide values',
  'schema.propertyNames': 'property names',
  'schema.values': 'values',
  'asyncapi.payload': 'Payload',
} satisfies Messages
