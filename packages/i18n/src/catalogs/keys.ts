import type { Message } from '@/core/types'

import type { en } from './en'

/** Every translatable key, derived from the canonical English catalog. */
export type MessageKey = keyof typeof en

/** A locale catalog that may translate any subset of the canonical keys. */
export type LocaleCatalog = Partial<Record<MessageKey, Message>>
