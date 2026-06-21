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
