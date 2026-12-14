type LocaleCode = 'zh-TW' | 'zh-CN' | 'en'

const localeStorageKey = 'site-language'

function isLocaleCode(value: unknown): value is LocaleCode {
  return value === 'zh-TW' || value === 'zh-CN' || value === 'en'
}

function getStoredLocale(): LocaleCode | null {
  if (!import.meta.client) return null

  const storedLocale = window.localStorage.getItem(localeStorageKey)
  return isLocaleCode(storedLocale) ? storedLocale : null
}

function getBrowserLocale(): LocaleCode {
  if (!import.meta.client) return 'zh-TW'

  const browserLanguages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]

  for (const language of browserLanguages) {
    const browserLanguage = language.toLowerCase()

    if (browserLanguage.startsWith('zh-tw') || browserLanguage.includes('hant') || browserLanguage.startsWith('zh-hk') || browserLanguage.startsWith('zh-mo')) {
      return 'zh-TW'
    }

    if (browserLanguage.startsWith('zh-cn') || browserLanguage.includes('hans') || browserLanguage.startsWith('zh-sg') || browserLanguage.startsWith('zh-my')) {
      return 'zh-CN'
    }

    if (browserLanguage.startsWith('en')) {
      return 'en'
    }
  }

  return 'en'
}

export default defineNuxtRouteMiddleware(async (to) => {
  const { $i18n } = useNuxtApp()
  const renderedLocale = useState<LocaleCode>('rendered-locale', () => 'zh-TW')
  const hydrationComplete = useState('locale-hydration-complete', () => false)
  const localeCookie = useCookie<LocaleCode | null>(localeStorageKey, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })
  const rawLang = to.query.lang
  const lang = Array.isArray(rawLang) ? rawLang[0] : rawLang
  let nextLocale: LocaleCode

  if (import.meta.server) {
    nextLocale = isLocaleCode(lang)
      ? lang
      : isLocaleCode(localeCookie.value)
        ? localeCookie.value
        : 'zh-TW'
    renderedLocale.value = nextLocale
  } else if (!hydrationComplete.value) {
    // Hydrate with the locale used by the server-rendered HTML. The saved
    // browser preference is applied after hydration in App.vue.
    nextLocale = renderedLocale.value
  } else {
    nextLocale = isLocaleCode(lang)
      ? lang
      : isLocaleCode(localeCookie.value)
        ? localeCookie.value
        : getStoredLocale() ?? getBrowserLocale()
  }

  await $i18n.setLocale(nextLocale)
  if (import.meta.client && hydrationComplete.value) {
    localeCookie.value = nextLocale
  }

  if (import.meta.client && hydrationComplete.value && (typeof rawLang !== 'string' || rawLang !== nextLocale)) {
    return navigateTo({
      path: to.path,
      query: {
        ...to.query,
        lang: nextLocale,
      },
    }, { replace: true })
  }
})
