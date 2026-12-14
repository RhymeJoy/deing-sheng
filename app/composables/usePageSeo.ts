import { computed } from 'vue'
import { useHead, useRoute, useSeoMeta } from '#imports'
import { useI18n } from 'vue-i18n'

import { products } from '~/data/catalogProducts'
import type { LocaleCode } from '~/data/softServeCatalog'
import { localizedText as resolveLocalizedText } from '~/utils/localization'

const DEFAULT_IMAGE = '/img/banner.jpg'
const SITE_URL = 'https://rhymejoy.github.io/deing-sheng/'
const SEO_LOCALES: LocaleCode[] = ['zh-TW', 'zh-CN', 'en']

export function usePageSeo() {
  const route = useRoute()
  const { t, locale } = useI18n()
  const localizedRoutePath = computed(() => route.path.replace(/^\/(?:en|zh-CN)(?=\/|$)/, '') || '/')

  const currentLocale = computed<LocaleCode>(() => (
    locale.value === 'en' || locale.value === 'zh-CN'
      ? locale.value
      : 'zh-TW'
  ))
  const product = computed(() => {
    const productId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
    return products.find(item => item.id === productId)
  })
  const isProductPage = computed(() => localizedRoutePath.value.startsWith('/goods/') && Boolean(product.value))

  const pageTitle = computed(() => {
    if (isProductPage.value) return resolveLocalizedText(product.value?.name || product.value?.model, currentLocale.value)
    if (localizedRoutePath.value.startsWith('/about')) return t('title.about')
    if (localizedRoutePath.value.startsWith('/goods')) return t('title.goods')
    if (localizedRoutePath.value.startsWith('/contact')) return t('title.contact')
    return t('title.home')
  })

  const siteName = computed(() => t('company.name'))
  const title = computed(() => pageTitle.value.includes(siteName.value) ? pageTitle.value : `${pageTitle.value} | ${siteName.value}`)
  const description = computed(() => isProductPage.value ? resolveLocalizedText(product.value?.desc, currentLocale.value) : t('home.banner'))

  function localizedPageUrl(targetLocale: LocaleCode) {
    const localePath = localizedRoutePath.value.replace(/^\/+/, '')
    const path = [targetLocale === 'zh-TW' ? '' : targetLocale, localePath]
      .filter(Boolean)
      .join('/')
    return new URL(path || '.', SITE_URL).toString()
  }

  const pageUrl = computed(() => localizedPageUrl(currentLocale.value))
  const imageUrl = computed(() => new URL((product.value?.image || DEFAULT_IMAGE).replace(/^\/+/, ''), SITE_URL).toString())

  useHead({
    htmlAttrs: { lang: () => currentLocale.value },
    link: [
      { rel: 'canonical', href: () => pageUrl.value },
      ...SEO_LOCALES.map(targetLocale => ({
        rel: 'alternate',
        hreflang: targetLocale,
        href: () => localizedPageUrl(targetLocale),
      })),
      {
        rel: 'alternate',
        hreflang: 'x-default',
        href: () => localizedPageUrl('zh-TW'),
      },
    ],
  })

  useSeoMeta({
    title: () => title.value,
    description: () => description.value,
    author: () => siteName.value,
    ogType: 'website',
    ogSiteName: () => siteName.value,
    ogTitle: () => title.value,
    ogDescription: () => description.value,
    ogUrl: () => pageUrl.value,
    ogImage: () => imageUrl.value,
    ogLocale: () => currentLocale.value === 'zh-TW'
      ? 'zh_TW'
      : currentLocale.value === 'zh-CN'
        ? 'zh_CN'
        : 'en_US',
    twitterCard: 'summary_large_image',
    twitterTitle: () => title.value,
    twitterDescription: () => description.value,
    twitterImage: () => imageUrl.value,
  })
}
