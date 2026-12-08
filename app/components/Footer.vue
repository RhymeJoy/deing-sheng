<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { navigateTo, useLocalePath, useRoute } from '#imports'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

defineOptions({
  name: 'SiteFooter',
})

const startYear = 2026
const currentYear = new Date().getFullYear()
const companyEmail = 'ds0978088119@gmail.com'
const copyFeedback = ref('')
const copiedField = ref<'fax' | 'address' | 'phone' | 'email' | null>(null)
const footerElement = ref<HTMLElement | null>(null)
const footerGlowRadius = ref(0)
let copyFeedbackTimer: ReturnType<typeof setTimeout> | undefined
let contactFallbackTimer: ReturnType<typeof setTimeout> | undefined
let contactFallbackCleanup: (() => void) | undefined
let footerResizeObserver: ResizeObserver | undefined

const copyrightYear = computed(() => {
  return currentYear > startYear
    ? `${startYear} - ${currentYear}`
    : `${startYear}`
})

function withLanguage(path: string) {
  const rawLang = route.query.lang
  const lang = Array.isArray(rawLang) ? rawLang[0] : rawLang

  return lang ? { path: localePath(path), query: { lang } } : localePath(path)
}

const phoneHref = computed(() => {
  return `tel:${t('footer.phone').replace(/[^0-9+]/g, '')}`
})

async function copyText(text: string, field: 'fax' | 'address' | 'phone' | 'email') {
  if (!import.meta.client) {
    return
  }

  let copied = false

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      copied = true
    }
  } catch {
    copied = false
  }

  if (!copied) {
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.setAttribute('readonly', '')
    textArea.style.position = 'fixed'
    textArea.style.opacity = '0'
    document.body.appendChild(textArea)
    textArea.select()

    try {
      copied = document.execCommand('copy')
    } catch {
      copied = false
    }

    document.body.removeChild(textArea)
  }

  copyFeedback.value = copied ? t('footer.copySuccess') : t('footer.copyFailed')
  copiedField.value = copied ? field : null

  if (copyFeedbackTimer) {
    clearTimeout(copyFeedbackTimer)
  }

  copyFeedbackTimer = setTimeout(() => {
    copyFeedback.value = ''
    copiedField.value = null
  }, 2200)
}

function handleContactLink(event: MouseEvent, text: string, field: 'phone' | 'email') {
  if (!import.meta.client) {
    return
  }

  contactFallbackCleanup?.()

  let settled = false
  const cleanup = () => {
    window.removeEventListener('blur', settleFromExternalApp)
    document.removeEventListener('visibilitychange', settleFromExternalApp)

    if (contactFallbackTimer) {
      clearTimeout(contactFallbackTimer)
      contactFallbackTimer = undefined
    }

    contactFallbackCleanup = undefined
  }
  const settleFromExternalApp = () => {
    if (settled) {
      return
    }

    settled = true
    cleanup()
  }

  window.addEventListener('blur', settleFromExternalApp)
  document.addEventListener('visibilitychange', settleFromExternalApp)
  contactFallbackCleanup = cleanup
  contactFallbackTimer = setTimeout(() => {
    if (settled) {
      return
    }

    settled = true
    cleanup()
    void copyText(text, field)
  }, 500)
}

function updateFooterGlowRadius() {
  const footer = footerElement.value

  if (!footer) {
    return
  }

  const { width, height } = footer.getBoundingClientRect()
  footerGlowRadius.value = (width + height) / 2
}

onMounted(() => {
  updateFooterGlowRadius()

  if (typeof ResizeObserver !== 'undefined' && footerElement.value) {
    footerResizeObserver = new ResizeObserver(updateFooterGlowRadius)
    footerResizeObserver.observe(footerElement.value)
  }
})

onBeforeUnmount(() => {
  if (copyFeedbackTimer) {
    clearTimeout(copyFeedbackTimer)
  }

  contactFallbackCleanup?.()
  footerResizeObserver?.disconnect()
})

const languageOptions = [
  { code: 'zh-TW', labelKey: 'footer.traditional' },
  { code: 'zh-CN', labelKey: 'footer.simplified' },
  { code: 'en', labelKey: 'footer.english' },
] as const

async function switchLanguage(code: typeof languageOptions[number]['code']) {
  if (import.meta.client) {
    localStorage.setItem('site-language', code)
  }

  await navigateTo({
    path: route.path,
    query: {
      ...route.query,
      lang: code,
    },
  }, { replace: true })
}
</script>

<template>
  <footer
    ref="footerElement"
    class="site-footer"
    :style="{ '--footer-glow-radius': `${footerGlowRadius}px` }"
  >
    <div class="footer-glow"></div>

    <div class="footer-inner">
      <section class="footer-brand">
        <p class="footer-kicker">
          {{ t('footer.kicker') }}
        </p>

        <h2>
          {{ t('footer.companyname') }}
        </h2>

        <p class="footer-desc">
          {{ t('footer.desc') }}
        </p>
      </section>

      <nav class="footer-nav">
        <h3>
          {{ t('footer.navigation') }}
        </h3>

        <NuxtLink :to="withLanguage('/')">
          {{ t('nav.home') }}
        </NuxtLink>

        <NuxtLink :to="withLanguage('/about')">
          {{ t('nav.about') }}
        </NuxtLink>

        <NuxtLink :to="withLanguage('/goods')">
          {{ t('nav.goods') }}
        </NuxtLink>

        <NuxtLink :to="withLanguage('/contact')">
          {{ t('nav.contact') }}
        </NuxtLink>
      </nav>

      <section class="footer-contact">
        <h3>
          {{ t('footer.contact') }}
        </h3>

        <a
          :href="phoneHref"
          :class="{ copied: copiedField === 'phone' }"
          @click="handleContactLink($event, t('footer.phone'), 'phone')"
        >
          {{ t('footer.phoneLabel') }}：{{ t('footer.phone') }}
        </a>

        <button
          class="footer-copy-button"
          type="button"
          :class="{ copied: copiedField === 'fax' }"
          :aria-label="`${t('footer.copyFax')}：${t('footer.fax')}`"
          @click="copyText(t('footer.fax'), 'fax')"
        >
          {{ t('footer.faxLabel') }}：{{ t('footer.fax') }}
        </button>

        <a
          :href="`mailto:${companyEmail}`"
          :class="{ copied: copiedField === 'email' }"
          @click="handleContactLink($event, companyEmail, 'email')"
        >
          {{ t('footer.emailLabel') }}：{{ companyEmail }}
        </a>

        <button
          class="footer-copy-button"
          type="button"
          :class="{ copied: copiedField === 'address' }"
          :aria-label="`${t('footer.copyAddress')}：${t('footer.address')}`"
          @click="copyText(t('footer.address'), 'address')"
        >
          {{ t('footer.address') }}
        </button>

        <section class="footer-language" aria-labelledby="footer-language-title">
          <h3 id="footer-language-title">
            {{ t('footer.language') }}
          </h3>

          <div class="footer-language-buttons" role="group" :aria-label="t('footer.language')">
            <button
              v-for="language in languageOptions"
              :key="language.code"
              class="footer-language-button"
              :class="{ active: locale === language.code }"
              type="button"
              :aria-pressed="locale === language.code"
              @click="switchLanguage(language.code)"
            >
              {{ t(language.labelKey) }}
            </button>
          </div>
        </section>
      </section>
    </div>

    <div class="footer-bottom">
      <p>
        &copy; {{ copyrightYear }} {{ t('company.name') }} · {{ t('footer.rights') }}
      </p>
    </div>
  </footer>

  <Teleport to="body">
    <Transition name="footer-copy-toast">
      <div
        v-if="copyFeedback"
        class="footer-copy-toast"
        role="status"
        aria-live="polite"
      >
        {{ copyFeedback }}
      </div>
    </Transition>
  </Teleport>
</template>

<style src="~/assets/css/footer.css"></style>
