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
