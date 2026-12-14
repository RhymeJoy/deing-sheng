<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { navigateTo, useCookie, useNuxtApp, useRoute, useState } from '#imports'

import { usePageSeo } from '~/composables/usePageSeo'

const { locale } = useI18n()
const route = useRoute()
const { $i18n } = useNuxtApp()
const localeCookie = useCookie<string | null>('site-language', {
  maxAge: 60 * 60 * 24 * 365,
  sameSite: 'lax',
})
const hydrationComplete = useState('locale-hydration-complete', () => false)

usePageSeo()

function scrollToTopBeforeEnter() {
  if (!import.meta.client) return

  window.scrollTo(0, 0)
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}

function isLocaleCode(value: unknown): value is 'zh-TW' | 'zh-CN' | 'en' {
  return value === 'zh-TW' || value === 'zh-CN' || value === 'en'
}

function getPreferredLocale() {
  const rawLang = route.query.lang
  const queryLocale = Array.isArray(rawLang) ? rawLang[0] : rawLang
  if (isLocaleCode(queryLocale)) return queryLocale

  const storedLocale = window.localStorage.getItem('site-language')
  if (isLocaleCode(storedLocale)) return storedLocale
  if (isLocaleCode(localeCookie.value)) return localeCookie.value

  const browserLanguages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]

  for (const language of browserLanguages) {
    const browserLanguage = language.toLowerCase()
    if (browserLanguage.startsWith('zh-tw') || browserLanguage.includes('hant') || browserLanguage.startsWith('zh-hk') || browserLanguage.startsWith('zh-mo')) return 'zh-TW'
    if (browserLanguage.startsWith('zh-cn') || browserLanguage.includes('hans') || browserLanguage.startsWith('zh-sg') || browserLanguage.startsWith('zh-my')) return 'zh-CN'
    if (browserLanguage.startsWith('en')) return 'en'
  }

  return 'en'
}

async function ensureLocaleQuery() {
  if (!import.meta.client) return

  const preferredLocale = getPreferredLocale()
  localeCookie.value = preferredLocale
  await $i18n.setLocale(preferredLocale)

  const rawLang = route.query.lang
  if (rawLang === preferredLocale) return

  await navigateTo({
    path: route.path,
    query: {
      ...route.query,
      lang: preferredLocale,
    },
  }, { replace: true })
}

onMounted(() => {
  hydrationComplete.value = true
  document.documentElement.lang = locale.value
  void ensureLocaleQuery()
})

watch(
  () => route.query.lang,
  (lang) => {
    if (lang === undefined) {
      ensureLocaleQuery()
    }
  },
)

watch(locale, (value) => {
  if (!import.meta.client) return

  document.documentElement.lang = value
})


</script>

<template>
  <div id="page-wrapper">
    <Navbar />

    <NuxtPage v-slot="{ Component, route: pageRoute }">
      <Transition
        name="page"
        mode="out-in"
        @before-enter="scrollToTopBeforeEnter"
      >
        <component
          :is="Component"
          :key="pageRoute.path"
        />
      </Transition>
    </NuxtPage>

    <Footer />
  </div>
</template>

<style src="~/assets/css/global.css"></style>
<style src="~/assets/css/leaflet.css"></style>

<style>
.page-enter-active,
.page-leave-active {
  transition:
    opacity .25s ease-out,
    transform .25s ease-out;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(18px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-18px);
}
</style>
