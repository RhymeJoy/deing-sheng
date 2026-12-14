type LocaleCode = 'zh-TW' | 'zh-CN' | 'en'

function isLocaleCode(value: unknown): value is LocaleCode {
  return value === 'zh-TW' || value === 'zh-CN' || value === 'en'
}

function getPathLocale(path: string): LocaleCode {
  if (/^\/en(?:\/|$)/.test(path)) return 'en'
  if (/^\/zh-CN(?:\/|$)/.test(path)) return 'zh-CN'
  return 'zh-TW'
}

function getLocalizedPath(path: string, locale: LocaleCode) {
  const basePath = path.replace(/^\/(?:en|zh-CN)(?=\/|$)/, '') || '/'
  if (locale === 'zh-TW') return basePath
  return `/${locale}${basePath === '/' ? '' : basePath}`
}

export default defineNuxtRouteMiddleware((to) => {
  if (!Object.prototype.hasOwnProperty.call(to.query, 'lang')) return

  const rawLang = to.query.lang
  const queryLocale = Array.isArray(rawLang) ? rawLang[0] : rawLang
  const locale = isLocaleCode(queryLocale) ? queryLocale : getPathLocale(to.path)
  const path = getLocalizedPath(to.path, locale)
  const query = { ...to.query }
  delete query.lang

  return navigateTo({ path, query, hash: to.hash }, {
    replace: true,
    redirectCode: 301,
  })
})
