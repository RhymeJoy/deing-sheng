<script setup lang="ts">
import {
  onMounted,
  onBeforeUnmount,
  nextTick,
  watch,
  ref,
  computed,
} from 'vue'

import { useI18n } from 'vue-i18n'
import { Languages, Palette } from 'lucide-vue-next'
import { contactPageEnabled } from '~/config/pageVisibility'
import {
  navigateTo,
  useLocalePath,
  useSwitchLocalePath,
  usePublicAsset,
  useRoute,
} from '#imports'

type LocaleCode = 'zh-TW' | 'zh-CN' | 'en'
type ThemeMode = 'light' | 'dark' | 'system'
type RealTheme = 'light' | 'dark'

const { t, locale } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const publicAsset = usePublicAsset()

defineOptions({
  name: 'SiteNavbar',
})

const currentLang = computed(() => locale.value)

const navLinks = computed(() => [
  { path: '/', label: t('nav.home') },
  { path: '/about', label: t('nav.about') },
  { path: '/goods', label: t('nav.goods') },
  ...(contactPageEnabled ? [{ path: '/contact', label: t('nav.contact') }] : []),
])

const mobileMenuOpen = ref(false)
const mobileSettingOpen = ref<'language' | 'theme' | null>(null)
const desktopSettingOpen = ref<'language' | 'theme' | null>(null)

function withLang(path: string) {
  return localePath(path)
}

function closeMobileMenu() {
  mobileMenuOpen.value = false
  mobileSettingOpen.value = null
}

function closeDesktopSettings() {
  desktopSettingOpen.value = null
}

function toggleMobileSetting(setting: 'language' | 'theme') {
  mobileSettingOpen.value = mobileSettingOpen.value === setting ? null : setting
}

async function openDesktopSetting(setting: 'language' | 'theme') {
  desktopSettingOpen.value = desktopSettingOpen.value === setting ? null : setting
  if (!desktopSettingOpen.value) return

  await nextTick()
  const select = document.getElementById(setting === 'language' ? 'desktopLangSelect' : 'desktopThemeSelect')
  select?.focus()
}

watch(mobileMenuOpen, (open) => {
  document.body.classList.toggle('navPanel-visible', open)

  if (!open) {
    mobileSettingOpen.value = null
  }
})

watch(
  () => route.fullPath,
  () => {
    closeMobileMenu()
    closeDesktopSettings()
  }
)

let resizeHandler: (() => void) | null = null
let scrollHandler: (() => void) | null = null
let mediaHandler: (() => void) | null = null
let mediaQuery: MediaQueryList | null = null
let keydownHandler: ((event: KeyboardEvent) => void) | null = null

let lastScrollY = 0
let scrollTicking = false
let headerEl: Element | null = null

function eventTargetValue(event: Event) {
  return (event.target as HTMLSelectElement).value
}

function isLocaleCode(value: string): value is LocaleCode {
  return value === 'zh-TW' || value === 'zh-CN' || value === 'en'
}

function isThemeMode(value: string): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
}

function handleLangChange(event: Event) {
  const lang = eventTargetValue(event)

  if (isLocaleCode(lang)) {
    switchLang(lang)
  }
}

function handleThemeChange(event: Event) {
  const nextTheme = eventTargetValue(event)

  if (isThemeMode(nextTheme)) {
    theme.value = nextTheme
  }
}

function switchLang(lang: LocaleCode) {
  const query = { ...route.query }
  delete query.lang

  void navigateTo({
    path: switchLocalePath(lang),
    query,
    hash: route.hash,
  }, { replace: true })

  closeDesktopSettings()
  closeMobileMenu()
}

const savedTheme = import.meta.client
  ? localStorage.getItem('theme-mode')
  : null

const theme = ref<ThemeMode>(isThemeMode(savedTheme || '') ? savedTheme as ThemeMode : 'system')
const realTheme = ref<RealTheme>('light')

function getSystemTheme(): RealTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function applyTheme(mode: ThemeMode) {
  const finalTheme: RealTheme = mode === 'system'
    ? getSystemTheme()
    : mode

  realTheme.value = finalTheme

  document.documentElement.setAttribute('data-theme', finalTheme)
  localStorage.setItem('theme-mode', mode)

  window.dispatchEvent(new Event('themechange'))
}

watch(theme, (value) => {
  applyTheme(value)
})

function updateHeaderVisibility() {
  if (!headerEl) return

  const mobileTitleEl = document.querySelector('#mobileTitle')

  const currentY = window.scrollY
  const delta = currentY - lastScrollY

  if (currentY < 10) {
    headerEl.classList.remove('nav-hidden')
    mobileTitleEl?.classList.remove('nav-hidden')
    lastScrollY = currentY
    return
  }

  if (delta > 8) {
    headerEl.classList.add('nav-hidden')
    mobileTitleEl?.classList.add('nav-hidden')
  } else if (delta < -8) {
    headerEl.classList.remove('nav-hidden')
    mobileTitleEl?.classList.remove('nav-hidden')
  }

  lastScrollY = currentY
}

onMounted(() => {
  document.documentElement.lang = locale.value
  applyTheme(theme.value)

  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

  mediaHandler = () => {
    if (theme.value === 'system') {
      applyTheme('system')
    }
  }

  mediaQuery.addEventListener('change', mediaHandler)

  resizeHandler = () => {
    updateHeaderVisibility()
  }

  window.addEventListener('resize', resizeHandler)

  keydownHandler = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      closeDesktopSettings()
      closeMobileMenu()
    }
  }

  window.addEventListener('keydown', keydownHandler)

  headerEl = document.querySelector('#header')
  lastScrollY = window.scrollY

  scrollHandler = () => {
    if (scrollTicking) return

    scrollTicking = true

    requestAnimationFrame(() => {
      updateHeaderVisibility()
      scrollTicking = false
    })
  }

  window.addEventListener('scroll', scrollHandler, {
    passive: true,
  })
})

onBeforeUnmount(() => {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
    resizeHandler = null
  }

  if (scrollHandler) {
    window.removeEventListener('scroll', scrollHandler)
    scrollHandler = null
  }

  if (keydownHandler) {
    window.removeEventListener('keydown', keydownHandler)
    keydownHandler = null
  }

  if (mediaQuery && mediaHandler) {
    mediaQuery.removeEventListener('change', mediaHandler)
    mediaQuery = null
    mediaHandler = null
  }

  document.body.classList.remove('navPanel-visible')
  headerEl = null
})
</script>

<template>
  <section id="header">
    <div class="container">
      <div class="row">
        <div class="col-12">
          <h1 id="logo">
            <NuxtLink :to="withLang('/')" :aria-label="t('company.name')">
              <img
                class="brand-logo"
                :src="publicAsset('/favicon.avif')"
                alt=""
              />
              <span>{{ t('company.name') }}</span>
            </NuxtLink>
          </h1>

          <nav id="nav">
            <NuxtLink
              v-for="link in navLinks"
              :key="link.path"
              :to="withLang(link.path)"
            >
              {{ link.label }}
            </NuxtLink>

            <div class="nav-quick-controls" role="group" :aria-label="t('settings.title')">
              <button
                class="nav-quick-control"
                type="button"
                :aria-label="t('settings.theme')"
                :title="t('settings.theme')"
                aria-haspopup="dialog"
                :aria-expanded="desktopSettingOpen === 'theme'"
                aria-controls="desktopSettingsDialog"
                @click="openDesktopSetting('theme')"
              >
                <Palette :size="18" :stroke-width="1.9" aria-hidden="true" />
              </button>
              <button
                class="nav-quick-control"
                type="button"
                :aria-label="t('settings.language')"
                :title="t('settings.language')"
                aria-haspopup="dialog"
                :aria-expanded="desktopSettingOpen === 'language'"
                aria-controls="desktopSettingsDialog"
                @click="openDesktopSetting('language')"
              >
                <Languages :size="18" :stroke-width="1.9" aria-hidden="true" />
              </button>
            </div>
          </nav>
        </div>
      </div>
    </div>
  </section>

  <Transition name="settings-fade">
    <button
      v-if="desktopSettingOpen"
      class="settings-dialog-backdrop"
      type="button"
      :aria-label="t('settings.close')"
      @click="closeDesktopSettings"
    ></button>
  </Transition>

  <Transition name="settings-pop">
    <div
      v-if="desktopSettingOpen"
      id="desktopSettingsDialog"
      class="settings-dialog"
      role="dialog"
      aria-modal="true"
    >
      <div class="settings-dialog-header">
        <h2>
          {{ t(desktopSettingOpen === 'language' ? 'settings.language' : 'settings.theme') }}
        </h2>

        <button
          class="settings-dialog-close"
          type="button"
          :aria-label="t('settings.close')"
          @click="closeDesktopSettings"
        >
          ⨉
        </button>
      </div>

      <div class="settings-dialog-body">
        <div v-if="desktopSettingOpen === 'language'" class="setting-row">
          <select
            id="desktopLangSelect"
            :aria-label="t('settings.language')"
            :value="currentLang"
            @change="handleLangChange"
          >
            <option value="zh-TW">
              繁體中文
            </option>

            <option value="zh-CN">
              简体中文
            </option>

            <option value="en">
              English
            </option>
          </select>
        </div>

        <div v-else class="setting-row">
          <select
            id="desktopThemeSelect"
            :aria-label="t('settings.theme')"
            :value="theme"
            @change="handleThemeChange"
          >
            <option value="light">
              {{ t('settings.light') }}
            </option>

            <option value="dark">
              {{ t('settings.dark') }}
            </option>

            <option value="system">
              {{ t('settings.system') }}
            </option>
          </select>
        </div>
      </div>
    </div>
  </Transition>

  <button
    id="mobileHamburger"
    type="button"
    :class="{ open: mobileMenuOpen }"
    :aria-label="t(mobileMenuOpen ? 'settings.closeMenu' : 'settings.openMenu')"
    :aria-expanded="mobileMenuOpen"
    aria-controls="navPanel"
    @click="mobileMenuOpen = !mobileMenuOpen"
  >
    <span></span>
    <span></span>
    <span></span>
  </button>

  <div id="mobileTitle">
    <img
      class="mobile-brand-logo"
      :src="publicAsset('/favicon.avif')"
      alt=""
    />
    <span>{{ t('company.name') }}</span>
  </div>

  <div id="navPanel">
    <div class="nav-panel-topbar">
      <div class="mobile-quick-controls" role="group" :aria-label="t('settings.title')">
        <button
          class="mobile-quick-control"
          type="button"
          :aria-label="t('settings.theme')"
          :aria-expanded="mobileSettingOpen === 'theme'"
          @click="toggleMobileSetting('theme')"
        >
          <Palette :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span>{{ t('settings.theme') }}</span>
        </button>
        <button
          class="mobile-quick-control"
          type="button"
          :aria-label="t('settings.language')"
          :aria-expanded="mobileSettingOpen === 'language'"
          @click="toggleMobileSetting('language')"
        >
          <Languages :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span>{{ t('settings.language') }}</span>
        </button>
      </div>
    </div>

    <Transition name="mobile-settings" mode="out-in">
      <div
        v-if="mobileSettingOpen"
        :key="mobileSettingOpen"
        class="mobile-settings-shell"
      >
        <div class="mobile-nav-tools">
          <div v-if="mobileSettingOpen === 'language'" class="mobile-setting-group">
            <label>
              {{ t('settings.language') }}
            </label>

            <select
              :value="currentLang"
              @change="handleLangChange"
            >
              <option value="zh-TW">
                繁體中文
              </option>

              <option value="zh-CN">
                简体中文
              </option>

              <option value="en">
                English
              </option>
            </select>
          </div>

          <div v-else class="mobile-setting-group">
            <label>
              {{ t('settings.theme') }}
            </label>

            <select
              :value="theme"
              @change="handleThemeChange"
            >
              <option value="light">
                {{ t('settings.light') }}
              </option>

              <option value="dark">
                {{ t('settings.dark') }}
              </option>

              <option value="system">
                {{ t('settings.system') }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </Transition>

    <div class="mobile-nav-label">導覽列</div>
    <nav>
      <NuxtLink
        v-for="link in navLinks"
        :key="`mobile-${link.path}`"
        class="link"
        :to="withLang(link.path)"
        @click="closeMobileMenu"
      >
        {{ link.label }}
      </NuxtLink>
    </nav>
  </div>

  <button
    v-if="mobileMenuOpen"
    class="nav-panel-backdrop"
    type="button"
    :aria-label="t('settings.closeMenu')"
    @click="closeMobileMenu"
  ></button>
</template>

<style scoped>
@import url('~/assets/css/navbar.css');
</style>
