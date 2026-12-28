import { products } from './app/data/catalogProducts'
import { contactPageEnabled, productDetailPageEnabled } from './app/config/pageVisibility'

type RuntimeProcess = {
  process?: {
    env?: Record<string, string | undefined>
  }
}

const appBaseURL =
  (globalThis as RuntimeProcess).process?.env?.NUXT_APP_BASE_URL || '/'
const siteUrl = 'https://rhymejoy.github.io/deing-sheng/'
const i18nBaseUrl = new URL(siteUrl).origin
const localizedContactRoutes = ['/contact', '/zh-CN/contact', '/en/contact']
const siteRoutes = [
  '/',
  '/about',
  '/goods',
  ...(contactPageEnabled ? ['/contact'] : []),
  ...(productDetailPageEnabled ? products.map(product => `/goods/${product.id}`) : []),
]
const localeCodes = ['zh-TW', 'zh-CN', 'en'] as const
const localizedSiteRoutes = localeCodes.flatMap((locale) => {
  const prefix = locale === 'zh-TW' ? '' : '/' + locale
  return siteRoutes.map(route => route === '/' ? (prefix || '/') : prefix + route)
})

function getBuildDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )

  return values.year + '/' + values.month + '/' + values.day
}

const defaultDeployDate = getBuildDate()

function withBase(path: string) {
  const base = appBaseURL.endsWith('/')
    ? appBaseURL
    : `${appBaseURL}/`

  return `${base}${path.replace(/^\/+/, '')}`
}

export default defineNuxtConfig({
  compatibilityDate: '2026-06-25',

  devtools: {
    enabled: true,
  },

  ssr: true,

  runtimeConfig: {
    public: {
      deployDate: defaultDeployDate,
    },
  },

  app: {
    baseURL: appBaseURL,
    head: {
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1.0',
      link: [
        {
          rel: 'icon',
          href: withBase('/favicon.ico'),
        },
      ],
    },
  },

  site: {
    url: siteUrl,
    name: 'Deing Sheng',
    trailingSlash: false,
  },

  modules: ['@nuxtjs/i18n', '@nuxtjs/sitemap'],

  hooks: {
    'vite:extendConfig'(config) {
      const viteConfig = config as unknown as {
        css?: { devSourcemap?: boolean }
        dev?: {
          sourcemap?: boolean | { js?: boolean; css?: boolean }
        }
      }
      const cssConfig = viteConfig.css

      if (cssConfig?.devSourcemap === undefined) return

      const currentSourcemap = viteConfig.dev?.sourcemap
      const sourcemap =
        currentSourcemap && typeof currentSourcemap === 'object'
          ? currentSourcemap
          : { js: currentSourcemap === true }

      viteConfig.dev = {
        ...viteConfig.dev,
        sourcemap: {
          ...sourcemap,
          css: cssConfig.devSourcemap,
        },
      }
      delete cssConfig.devSourcemap
    },
  },

  nitro: {
    prerender: {
      routes: localizedSiteRoutes,
      ignore: contactPageEnabled ? [] : localizedContactRoutes,
      autoSubfolderIndex: false,
    },
  },

  sitemap: {
    urls: localizedSiteRoutes,
    zeroRuntime: true,
  },

  i18n: {
    baseUrl: i18nBaseUrl,
    vueI18n: '../i18n.config.ts',
    locales: [
      {
        code: 'zh-TW',
        name: 'Traditional Chinese',
        file: 'zh-tw.json',
      },
      {
        code: 'zh-CN',
        name: 'Simplified Chinese',
        file: 'zh-cn.json',
      },
      {
        code: 'en',
        name: 'English',
        file: 'en.json',
      },
    ],
    defaultLocale: 'zh-TW',
    langDir: 'locales/',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false,
    compilation: {
      strictMessage: false,
      escapeHtml: false,
    },
  },
})
