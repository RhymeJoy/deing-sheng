<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { useHead } from '#imports'
import { useI18n } from 'vue-i18n'
import { usePageSeo } from '~/composables/usePageSeo'

const { locale } = useI18n()
const fontStylesheet = computed(() => {
  if (locale.value === 'zh-CN') {
    return 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;600;700;900&display=swap'
  }

  if (locale.value === 'en') {
    return 'https://fonts.googleapis.com/css2?family=Comic+Neue:wght@300;400;700&display=swap'
  }

  return 'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC&display=swap'
})

useHead(() => ({
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous' },
    { rel: 'preload', as: 'style', href: fontStylesheet.value },
  ],
}))

watch(fontStylesheet, async (href) => {
  if (!import.meta.client) return

  await nextTick()
  const fontLink = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="style"]'))
    .find(link => link.href === href)

  if (fontLink) fontLink.rel = 'stylesheet'
}, { immediate: true, flush: 'post' })

usePageSeo()

function scrollToTopBeforeEnter() {
  if (!import.meta.client) return

  window.scrollTo(0, 0)
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}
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

<style>
@import url('~/assets/css/global.css');
</style>
<style>
@import url('~/assets/css/leaflet.css');
</style>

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
