import { describe, expectTypeOf, it } from 'vitest'

import type { ApiClientOptions } from './options'

describe('ApiClientOptions', () => {
  it('includes an optional locale', () => {
    expectTypeOf<ApiClientOptions['locale']>().toEqualTypeOf<string | undefined>()
  })
})
