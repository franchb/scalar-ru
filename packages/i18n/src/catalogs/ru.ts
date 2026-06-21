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
  'search.label': 'Поиск',
  'search.placeholder': 'Поиск...',
  'search.noResults': 'Нет результатов',
  'search.entry.heading': 'Заголовок',
  'search.entry.operation': 'Операция',
  'search.entry.tag': 'Тег',
  'search.entry.webhook': 'Веб-хук',
  'search.aria.modal': 'Поиск по справочнику',
  'search.aria.results': 'Результаты поиска по справочнику',
  'search.nav.navigate': 'Навигация',
  'search.nav.select': 'Выбрать',
  'search.nav.instructions':
    'Нажимайте стрелки вверх и вниз для навигации, Enter — для выбора, начните вводить текст для фильтрации результатов',
  'auth.title': 'Аутентификация',
  'download.openapi': 'Скачать документ OpenAPI',
  'download.asyncapi': 'Скачать документ AsyncAPI',
  'common.showMore': 'Показать ещё',
  'schema.showAllValues': 'Показать все значения',
  'schema.hideValues': 'Скрыть значения',
  'schema.propertyNames': 'имена свойств',
  'schema.values': 'значения',
}
