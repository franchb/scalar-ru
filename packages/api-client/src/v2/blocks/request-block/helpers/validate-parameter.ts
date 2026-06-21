import type { I18n } from '@scalar/i18n/core'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.1/strict/openapi-document'

/**
 * Checks if the value of a example parameter is the expected type or format
 */
export const validateParameter = (
  schema: SchemaObject | undefined,
  value: string | File | null | undefined,
  t: I18n['t'],
): { ok: true } | { ok: false; message: string } => {
  if (!schema || !('type' in schema) || typeof value !== 'string') {
    return { ok: true }
  }

  // Numbers and integers validation
  if (schema.type === 'integer' || schema.type === 'number') {
    const numberValue = Number(value)

    if (isNaN(numberValue)) {
      return { ok: false, message: t('client.validation.number') }
    }

    if (schema.type === 'integer' && !Number.isInteger(numberValue)) {
      return { ok: false, message: t('client.validation.integer') }
    }

    if (schema.minimum !== undefined && numberValue < schema.minimum) {
      return { ok: false, message: t('client.validation.min', { min: schema.minimum }) }
    }
    if (schema.maximum !== undefined && numberValue > schema.maximum) {
      return { ok: false, message: t('client.validation.max', { max: schema.maximum }) }
    }
  }

  // string validations
  if (schema.type === 'string' && schema.format) {
    if (schema.format === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
      return { ok: false, message: t('client.validation.date') }
    }
    if (
      schema.format === 'date-time' &&
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value ?? '')
    ) {
      return { ok: false, message: t('client.validation.dateTime') }
    }
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value ?? '')) {
      return { ok: false, message: t('client.validation.email') }
    }
    if (schema.format === 'uri' && !/^[a-zA-Z][a-zA-Z0-9+.-]*:.+$/.test(value ?? '')) {
      return { ok: false, message: t('client.validation.uri') }
    }
  }

  return { ok: true }
}
