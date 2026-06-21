import { en } from '@scalar/i18n/catalogs/en'
import { ru } from '@scalar/i18n/catalogs/ru'
import { createI18n } from '@scalar/i18n/core'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.1/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { validateParameter } from './validate-parameter'

const { t: enT } = createI18n({ locale: 'en', messages: { en } })
const { t: ruT } = createI18n({ locale: 'ru', messages: { en, ru } })

describe('validateParameter', () => {
  it('returns true when there is no schema', () => {
    expect(validateParameter(undefined, 'some value', enT)).toEqual({ ok: true })
  })

  it('returns true when schema has no type', () => {
    expect(validateParameter({ __scalar_: '' }, 'some value', enT)).toEqual({ ok: true })
  })

  it('correctly validate a number type #1', () => {
    expect(validateParameter({ type: 'number' }, 'some value', enT)).toEqual({
      ok: false,
      message: 'Value must be a number (e.g., 42.5)',
    })
  })

  it('correctly validate a number type #2', () => {
    expect(validateParameter({ type: 'number', minimum: 10, maximum: 100 }, '200', enT)).toEqual({
      ok: false,
      message: 'Value must be 100 or less',
    })
  })

  it('correctly validate a number type #3', () => {
    expect(validateParameter({ type: 'number', minimum: 10, maximum: 100 }, '0', enT)).toEqual({
      ok: false,
      message: 'Value must be 10 or greater',
    })
  })

  it.each([
    [{ schema: { type: 'string', format: 'date' }, value: 'some random value' }],
    [{ schema: { type: 'string', format: 'email' }, value: 'some random value' }],
    [{ schema: { type: 'string', format: 'uri' }, value: 'some random value' }],
  ])('validates different string formats', ({ schema, value }) => {
    expect(validateParameter(schema as SchemaObject, value, enT)).toEqual(
      expect.objectContaining({
        ok: false,
      }),
    )
  })

  it.each([
    [{ schema: { type: 'string', format: 'date' }, value: '2025-05-15' }],
    [{ schema: { type: 'string', format: 'email' }, value: 'someone@gmail.com' }],
    [{ schema: { type: 'string', format: 'uri' }, value: 'http://example.co' }],
  ])('validates different string formats to true', ({ schema, value }) => {
    expect(validateParameter(schema as SchemaObject, value, enT)).toEqual(expect.objectContaining({ ok: true }))
  })

  it('returns Russian message for number validation', () => {
    expect(validateParameter({ type: 'number' }, 'не число', ruT)).toEqual({
      ok: false,
      message: 'Значение должно быть числом (например, 42.5)',
    })
  })

  it('returns Russian message for min validation with interpolation', () => {
    expect(validateParameter({ type: 'number', minimum: 10, maximum: 100 }, '0', ruT)).toEqual({
      ok: false,
      message: 'Значение должно быть не меньше 10',
    })
  })
})
