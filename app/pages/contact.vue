<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Clock3, Mail, MapPin, Phone, Printer } from 'lucide-vue-next'
import { contactPageEnabled } from '~/config/pageVisibility'

const { t, locale } = useI18n()
if (!contactPageEnabled) setResponseStatus(404)

const companyEmail = 'ds0978088119@gmail.com'
const isTaiwanLocation = ref<boolean | null>(null)
const isTaiwanTimeZone = ref<boolean | null>(null)
const localeUsesDomesticPhone = computed(() => {
  const currentLocale = locale.value.toLowerCase()
  return currentLocale === 'zh-tw' || currentLocale === 'zh-hant'
})
const useDomesticPhone = computed(() => isTaiwanLocation.value
  ?? isTaiwanTimeZone.value
  ?? localeUsesDomesticPhone.value)

function normalizeDomesticPhone(value: string) {
  return value.replace(/^\+886-?/, '0')
}

const domesticPhone = computed(() => normalizeDomesticPhone(t('contact.info.tel')))
const domesticFax = computed(() => normalizeDomesticPhone(t('contact.info.fax')))
const displayedPhone = computed(() => {
  if (useDomesticPhone.value) return domesticPhone.value

  return `+886-${domesticPhone.value.replace(/^0/, '')}`
})
const displayedFax = computed(() => {
  if (useDomesticPhone.value) return domesticFax.value

  return `+886-${domesticFax.value.replace(/^0/, '')}`
})
const phoneHref = computed(() => `tel:${displayedPhone.value.replace(/[^0-9+]/g, '')}`)
const formElement = ref<HTMLFormElement | null>(null)

function isLocalOrPrivateHost(hostname: string) {
  return hostname === 'localhost'
    || hostname === '127.0.0.1'
    || hostname === '::1'
    || hostname.startsWith('10.')
    || hostname.startsWith('192.168.')
    || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
}
const isSubmitting = ref(false)
const isSubmitted = ref(false)
const hasAttemptedSubmit = ref(false)
const isEyeOpen = ref(false)
const isCategoryOpen = ref(false)
const isCountryOpen = ref(false)
const countryActiveIndex = ref(-1)
const eyeElement = ref<HTMLElement | null>(null)
const eyeOffsetX = ref(0)
const eyeOffsetY = ref(0)
const focusedFormTarget = ref<HTMLElement | null>(null)
const fallbackBusinessHours = computed(() => [
  t('contact.businessHoursMonday'),
  t('contact.businessHoursTuesday'),
  t('contact.businessHoursWednesday'),
  t('contact.businessHoursThursday'),
  t('contact.businessHoursFriday'),
  t('contact.businessHoursSaturday'),
  t('contact.businessHoursSunday'),
])

const serviceHoursRows = computed(() => fallbackBusinessHours.value.map((hours) => {
  const [day = '', ...timeParts] = hours.trim().split(/\s+/)
  return {
    day,
    time: timeParts.join(' '),
  }
}))

onMounted(async () => {
  isTaiwanTimeZone.value = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Taipei'

  if (isLocalOrPrivateHost(window.location.hostname)) return

  try {
    const response = await fetch('https://ipapi.co/json/', {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return

    const data = await response.json() as { country_code?: string }
    if (data.country_code) {
      isTaiwanLocation.value = data.country_code.toUpperCase() === 'TW'
    }
  } catch {
    // Keep the timezone or locale fallback when GeoIP is unavailable.
  }
})

onMounted(() => {
  const savedDraft = localStorage.getItem(draftStorageKey)
  draftPersistenceReady = true

  if (savedDraft) {
    showDraftDialog.value = true
    nextTick(() => {
      formElement.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      draftDialogElement.value?.showModal()
    })
  }
})

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function updateEyeTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return

  const targetElement = target.matches('input, textarea, select')
    ? target
    : target.closest<HTMLElement>('.info-card')
  if (!targetElement) return

  const eyeRect = eyeElement.value?.getBoundingClientRect()
  if (!eyeRect) return

  const eyeSize = Math.min(165, document.documentElement.clientWidth * 0.42)
  const eyeCenterX = eyeRect.left + eyeRect.width / 2
  const eyeCenterY = eyeRect.top + eyeSize / 2
  const targetRect = targetElement.getBoundingClientRect()
  const targetCenterX = targetRect.left + targetRect.width / 2
  const targetCenterY = targetRect.top + targetRect.height / 2
  const horizontalRange = Math.max(480, document.documentElement.clientWidth * 0.65)
  const verticalRange = Math.max(2400, document.documentElement.clientHeight * 1.8)

  eyeOffsetX.value = clamp((targetCenterX - eyeCenterX) / horizontalRange, -0.85, 0.85)
  eyeOffsetY.value = clamp(((targetCenterY - eyeCenterY) / verticalRange) * 3, -0.65, 3)
}

function handleFormFocusIn(event: FocusEvent) {
  focusedFormTarget.value = event.target instanceof HTMLElement ? event.target : null
  isEyeOpen.value = true
  updateEyeTarget(event.target)
}

function handleFormFocusOut(event: FocusEvent) {
  const target = event.target
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    const field = target.name as DraftFormKey
    if (draftFormKeys.includes(field)) {
      const currentValue = form[field]
      let hadSavedValue: boolean

      try {
        const savedDraft = localStorage.getItem(draftStorageKey)
        const draft = savedDraft ? JSON.parse(savedDraft) as Partial<Record<DraftFormKey, unknown>> : {}
        hadSavedValue = typeof draft[field] === 'string' && draft[field].trim().length > 0
      } catch {
        hadSavedValue = false
      }

      if (currentValue.trim() || hadSavedValue) persistDraft()
    }
  }

  const nextTarget = event.relatedTarget
  if (nextTarget instanceof Node && formElement.value?.contains(nextTarget)) return

  focusedFormTarget.value = null
  isEyeOpen.value = false
  eyeOffsetX.value = 0
  eyeOffsetY.value = 0
}

function handleInfoCardEnter(event: MouseEvent) {
  isEyeOpen.value = true
  updateEyeTarget(event.currentTarget)
}

function handleInfoCardLeave() {
  if (focusedFormTarget.value) {
    isEyeOpen.value = true
    updateEyeTarget(focusedFormTarget.value)
    return
  }

  isEyeOpen.value = false
  eyeOffsetX.value = 0
  eyeOffsetY.value = 0
}

const form = reactive({
  company: '',
  name: '',
  country: '',
  email: '',
  address: '',
  tel: '',
  fax: '',
  category: '',
  subject: '',
  message: '',
  website: '',
})

type ContactForm = typeof form
type ContactFormKey = keyof ContactForm
type DraftFormKey = Exclude<ContactFormKey, 'website'>

const draftStorageKey = 'deing-sheng-contact-form-draft-v1'
const draftFormKeys: DraftFormKey[] = ['company', 'name', 'country', 'email', 'address', 'tel', 'fax', 'category', 'subject', 'message']
const showDraftDialog = ref(false)
const draftDialogElement = ref<HTMLDialogElement | null>(null)
let draftPersistenceReady = false

function getDraftData() {
  return draftFormKeys.reduce((draft, key) => {
    draft[key] = form[key]
    return draft
  }, {} as Record<DraftFormKey, string>)
}

function persistDraft() {
  if (!import.meta.client || !draftPersistenceReady) return

  const draft = getDraftData()
  if (Object.values(draft).some((value) => value.trim())) {
    localStorage.setItem(draftStorageKey, JSON.stringify(draft))
  } else {
    localStorage.removeItem(draftStorageKey)
  }
}

function closeDraftDialog() {
  draftDialogElement.value?.close()
  showDraftDialog.value = false
}

function restoreDraft() {
  try {
    const savedDraft = localStorage.getItem(draftStorageKey)
    const draft = savedDraft ? JSON.parse(savedDraft) as Partial<Record<DraftFormKey, unknown>> : {}

    draftFormKeys.forEach((key) => {
      if (typeof draft[key] === 'string') form[key] = draft[key]
    })
  } catch {
    localStorage.removeItem(draftStorageKey)
  }

  closeDraftDialog()
  persistDraft()
}

function clearDraft() {
  localStorage.removeItem(draftStorageKey)
  closeDraftDialog()
}

const errors = reactive<Partial<Record<ContactFormKey, string>>>({})
const categoryOptions = computed(() => [
  { value: 'product' as const, label: t('contact.inquiryProduct') },
  { value: 'cooperation' as const, label: t('contact.inquiryCooperation') },
  { value: 'quote' as const, label: t('contact.inquiryQuote') },
  { value: 'other' as const, label: t('contact.inquiryOther') },
])

const countryCodes = `
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ
DE DJ DK DM DO DZ
EC EE EG EH ER ES ET
FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY
HK HM HN HR HT HU
ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ
LA LB LC LI LK LR LS LT LU LV LY
MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ
OM
PA PE PF PG PH PK PL PM PN PR PS PT PW PY
QA
RE RO RS RU RW
SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ
UA UG UM US UY UZ
VA VC VE VG VI VN VU
WF WS
YE YT
ZA ZM ZW
`.trim().split(/\s+/)

const countryOptions = computed(() => {
  const searchLocales = ['zh-TW', 'zh-CN', 'en']
  const displayNames = new Intl.DisplayNames([locale.value], { type: 'region' })
  const searchDisplayNames = searchLocales.map((language) => new Intl.DisplayNames([language], { type: 'region' }))
  const collator = new Intl.Collator(locale.value)

  return countryCodes
    .map((code) => ({
      code,
      label: displayNames.of(code) || code,
      aliases: searchDisplayNames
        .map((names) => names.of(code))
        .filter((name): name is string => Boolean(name)),
    }))
    .sort((first, second) => collator.compare(first.label, second.label))
})

const filteredCountryOptions = computed(() => {
  const query = form.country.trim().toLocaleLowerCase(locale.value)
  if (!query) return countryOptions.value

  return countryOptions.value.filter((option) => {
    const searchableText = [option.label, option.code, ...option.aliases]
      .join(' ')
      .toLocaleLowerCase(locale.value)
    return searchableText.includes(query)
  })
})

function cleanInput(value: unknown) {
  const input = String(value)

  return Array.from(input)
    .filter((character) => {
      const code = character.charCodeAt(0)
      return !(code <= 0x08 || (code >= 0x0e && code <= 0x1f) || code === 0x7f)
    })
    .join('')
    .replace(/[<>]/g, '')
    .replace(/(?:javascript|vbscript|data):/gi, '')
    .replace(/\bon\w+\s*=/gi, '')
    .trim()
}

function normalizePhone(value: string) {
  let digitCount = 0

  return value
    .replace(/[^0-9+()\s-]/g, '')
    .slice(0, 40)
    .split('')
    .filter((character) => {
      if (!/\d/.test(character)) return true
      if (digitCount >= 20) return false
      digitCount += 1
      return true
    })
    .join('')
}

function normalizeEmail(value: string) {
  return value.replace(/[^A-Za-z0-9@._+-]/g, '').slice(0, 100)
}

function handlePhoneInput(key: 'tel' | 'fax') {
  form[key] = normalizePhone(form[key])
  clearError(key)
}

function handleEmailInput() {
  form.email = normalizeEmail(form.email)
  clearError('email')
}

function toggleCategoryMenu() {
  isCategoryOpen.value = !isCategoryOpen.value
}

function handleCategoryKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    isCategoryOpen.value = false
    return
  }

  if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
    isCategoryOpen.value = true
  }
}

function handleCategoryBlur() {
  isCategoryOpen.value = false
}

function handleCategoryChange() {
  clearError('category')
  isCategoryOpen.value = false
}

function handleCountryFocus() {
  isCountryOpen.value = true
  countryActiveIndex.value = -1
}

function handleCountryInput() {
  isCountryOpen.value = true
  countryActiveIndex.value = -1
  clearError('country')
}

function scrollActiveCountryOptionIntoView() {
  nextTick(() => {
    const option = filteredCountryOptions.value[countryActiveIndex.value]
    if (!option) return

    document
      .getElementById(`contact-country-option-${option.code}`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}

function handleCountryKeydown(event: KeyboardEvent) {
  const options = filteredCountryOptions.value

  if (event.key === 'Escape') {
    isCountryOpen.value = false
    countryActiveIndex.value = -1
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    isCountryOpen.value = true
    if (options.length) {
      countryActiveIndex.value = Math.min(countryActiveIndex.value + 1, options.length - 1)
      scrollActiveCountryOptionIntoView()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    isCountryOpen.value = true
    if (options.length) {
      countryActiveIndex.value = Math.max(countryActiveIndex.value - 1, 0)
      scrollActiveCountryOptionIntoView()
    }
    return
  }

  if (event.key === 'Enter' && isCountryOpen.value && countryActiveIndex.value >= 0) {
    event.preventDefault()
    const option = options[countryActiveIndex.value]
    if (option) selectCountry(option.label)
  }
}

function handleCountryBlur() {
  window.setTimeout(() => {
    isCountryOpen.value = false
    countryActiveIndex.value = -1
  }, 120)
}

function selectCountry(label: string) {
  form.country = label
  isCountryOpen.value = false
  countryActiveIndex.value = -1
  clearError('country')
}

function clearError(key: ContactFormKey) {
  delete errors[key]
}

function errorId(key: ContactFormKey) {
  return `contact-${key}-error`
}

function validateForm() {
  Object.keys(errors).forEach((key) => delete errors[key as ContactFormKey])

  const requiredFields: ContactFormKey[] = ['name', 'country', 'email', 'tel', 'category', 'subject', 'message']

  requiredFields.forEach((key) => {
    if (!cleanInput(form[key])) {
      errors[key] = t('contact.errorRequired')
    }
  })

  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = t('contact.errorEmail')
  }

  if (form.tel && form.tel.replace(/\D/g, '').length > 20) {
    errors.tel = t('contact.errorTel')
  }

  return Object.keys(errors).length === 0
}

function categoryLabel(value: string) {
  return categoryOptions.value.find((option) => option.value === value)?.label || value
}

function submitForm() {
  if (form.website || isSubmitting.value) {
    return
  }

  hasAttemptedSubmit.value = true

  if (!validateForm()) {
    nextTick(() => formElement.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }

  isSubmitting.value = true

  const cleaned = {} as Record<ContactFormKey, string>

  (Object.keys(form) as ContactFormKey[]).forEach((key) => {
    cleaned[key] = cleanInput(form[key])
  })

  const subject = (cleaned.subject || t('contact.defaultMailSubject'))
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 120)

  const body = [
    `${t('contact.company')}: ${cleaned.company}`,
    `${t('contact.name')}: ${cleaned.name}`,
    `${t('contact.country')}: ${cleaned.country}`,
    `${t('contact.email')}: ${cleaned.email}`,
    `${t('contact.address')}: ${cleaned.address}`,
    `${t('contact.tel')}: ${cleaned.tel}`,
    `${t('contact.fax')}: ${cleaned.fax}`,
    `${t('contact.category')}: ${categoryLabel(cleaned.category)}`,
    `${t('contact.subject')}: ${cleaned.subject}`,
    '',
    `${t('contact.message')}:`,
    cleaned.message,
  ].join('\n')

  window.location.href =
    `mailto:${companyEmail}` +
    `?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`

  window.setTimeout(() => {
    isSubmitting.value = false
    isSubmitted.value = true
    localStorage.removeItem(draftStorageKey)
  }, 450)
}

function resetForm() {
  Object.keys(form).forEach((key) => {
    form[key as ContactFormKey] = ''
  })
  Object.keys(errors).forEach((key) => delete errors[key as ContactFormKey])
  hasAttemptedSubmit.value = false
  isSubmitted.value = false
  nextTick(() => formElement.value?.querySelector<HTMLInputElement>('input[name="name"]')?.focus())
}
</script>

<template>
<main v-if="contactPageEnabled" class="contact-page">
    <div class="contact-atmosphere" aria-hidden="true">
      <span class="contact-atmosphere__orb contact-atmosphere__orb--one"></span>
      <span class="contact-atmosphere__orb contact-atmosphere__orb--two"></span>
    </div>
    <dialog v-if="showDraftDialog" ref="draftDialogElement" class="contact-draft-dialog" @cancel.prevent>
        <h2 id="contact-draft-title">{{ t('contact.draftRestoreTitle') }}</h2>
        <p>{{ t('contact.draftRestoreMessage') }}</p>
        <div class="contact-draft-actions">
          <button type="button" class="contact-draft-button contact-draft-button--secondary" @click="clearDraft">
            {{ t('contact.draftClear') }}
          </button>
          <button type="button" class="contact-draft-button" @click="restoreDraft">
            {{ t('contact.draftRestore') }}
          </button>
        </div>
    </dialog>
    <section class="contact-layout" :aria-label="t('contact.infoTitle')">
      <aside
        ref="eyeElement"
        class="contact-info"
        :class="{ 'contact-info--eye-open': isEyeOpen }"
        :style="{
          '--eye-x': `${eyeOffsetX}rem`,
          '--eye-y': `${eyeOffsetY}rem`,
          '--eye-lid-y': `${eyeOffsetY * 0.75}rem`,
          '--lid-x': `${eyeOffsetX * 0.75}rem`,
          '--pupil-x': `${eyeOffsetX}rem`,
        }"
        aria-labelledby="contact-info-title"
      >
        <span class="contact-eye" aria-hidden="true">
          <span class="contact-eye-lid contact-eye-lid--main">{{ isEyeOpen ? '⌒' : '⌣' }}</span>
          <span class="contact-eye-gaze">
            <span class="contact-eye-lid contact-eye-lid--lower">⌣</span>
            <span class="contact-eye-pupil"></span>
          </span>
        </span>

        <div class="contact-info-intro">
          <span style="margin-top: .9em;" class="contact-kicker">{{ t('contact.infoTitle') }}</span>
          <h2 id="contact-info-title">{{ t('contact.headline') }}</h2>
          <p>{{ t('home.aboutDesc') }}</p>
        </div>

        <div class="contact-info-cards">
          <article class="info-card" @mouseenter="handleInfoCardEnter" @mouseleave="handleInfoCardLeave">
            <span class="info-card-icon"><Mail class="info-card-symbol" :size="18" :stroke-width="1.8" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('contact.infoEmail') }}</h3>
              <a :href="`mailto:${companyEmail}`">{{ companyEmail }}</a>
            </div>
          </article>

          <article class="info-card" @mouseenter="handleInfoCardEnter" @mouseleave="handleInfoCardLeave">
            <span class="info-card-icon"><Phone class="info-card-symbol" :size="18" :stroke-width="1.8" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('contact.infoTel') }}</h3>
              <a :href="phoneHref">{{ displayedPhone }}</a>
            </div>
          </article>

          <article class="info-card" @mouseenter="handleInfoCardEnter" @mouseleave="handleInfoCardLeave">
            <span class="info-card-icon"><Printer class="info-card-symbol" :size="18" :stroke-width="1.8" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('contact.infoFax') }}</h3>
              <p>{{ displayedFax }}</p>
            </div>
          </article>

          <article class="info-card info-card-address" @mouseenter="handleInfoCardEnter" @mouseleave="handleInfoCardLeave">
            <span class="info-card-icon"><MapPin class="info-card-symbol" :size="18" :stroke-width="1.8" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('contact.infoAddress') }}</h3>
              <p>{{ t('contact.info.address') }}</p>
            </div>
          </article>

          <article class="info-card" @mouseenter="handleInfoCardEnter" @mouseleave="handleInfoCardLeave">
            <span class="info-card-icon"><Clock3 class="info-card-symbol" :size="18" :stroke-width="1.8" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('contact.serviceHours') }}</h3>
              <p class="business-hours-list">
                <span v-for="(hours, index) in serviceHoursRows" :key="`${index}-${hours.day}`" class="business-hours-row">
                  <span class="business-hours-day">{{ hours.day }}</span>
                  <span class="business-hours-time">{{ hours.time }}</span>
                </span>
              </p>
            </div>
          </article>
        </div>

      </aside>

      <form
        ref="formElement"
        class="contact-form"
        novalidate
        :aria-busy="isSubmitting"
        @focusin="handleFormFocusIn"
        @focusout="handleFormFocusOut"
        @submit.prevent="submitForm"
      >
        <h2>{{ t('contact.formTitle') }}</h2>
        <p class="form-intro">{{ t('contact.formIntro') }}</p>
        <p class="required-hint">{{ t('contact.requiredHint') }}</p>

        <input
          v-model="form.website"
          class="contact-honeypot"
          type="text"
          name="website"
          tabindex="-1"
          autocomplete="off"
        />

        <div v-if="isSubmitted" class="contact-success" role="status" aria-live="polite">
          <span class="contact-success-mark" aria-hidden="true">✓</span>
          <h3>{{ t('contact.successTitle') }}</h3>
          <p>{{ t('contact.successText') }}</p>
          <button type="button" class="contact-secondary-button" @click="resetForm">
            {{ t('contact.successReset') }}
          </button>
        </div>

        <template v-else>
        <div class="form-grid">
          <label for="contact-company">
            {{ t('contact.company') }}
            <input id="contact-company" v-model="form.company" type="text" name="company" maxlength="80" autocomplete="organization" />
          </label>

          <label for="contact-name">
            <span class="field-label">{{ t('contact.name') }} <span class="required-mark" aria-hidden="true">*</span></span>
            <input id="contact-name" v-model="form.name" type="text" name="name" maxlength="60" autocomplete="name" required aria-required="true" :aria-invalid="Boolean(errors.name)" :aria-describedby="errors.name ? errorId('name') : undefined" @input="clearError('name')" />
            <span v-if="errors.name" :id="errorId('name')" class="field-error" role="alert">{{ errors.name }}</span>
          </label>

          <label class="country-field" for="contact-country">
            <span class="field-label">
              {{ t('contact.country') }}
              <span
                class="select-arrow country-select-arrow"
                :class="{ 'select-arrow--open': isCountryOpen }"
                aria-hidden="true"
              ></span>
              <span class="required-mark" aria-hidden="true">*</span>
            </span>
            <span class="country-combobox">
              <input
                id="contact-country"
                v-model="form.country"
                type="text"
                name="country"
                maxlength="80"
                autocomplete="country-name"
                role="combobox"
                aria-autocomplete="list"
                :aria-expanded="isCountryOpen"
                aria-controls="contact-country-options"
                required
                aria-required="true"
                :aria-invalid="Boolean(errors.country)"
                :aria-describedby="errors.country ? errorId('country') : undefined"
                @focus="handleCountryFocus"
                @input="handleCountryInput"
                @keydown="handleCountryKeydown"
                @blur="handleCountryBlur"
              />
              <span
                v-if="isCountryOpen"
                id="contact-country-options"
                class="country-options"
                role="listbox"
              >
                <button
                  v-for="(option, index) in filteredCountryOptions"
                  :id="`contact-country-option-${option.code}`"
                  :key="option.code"
                  type="button"
                  class="country-option"
                  role="option"
                  :aria-selected="countryActiveIndex === index"
                  @mousedown.prevent
                  @click="selectCountry(option.label)"
                >
                  {{ option.label }}
                </button>
                <span v-if="!filteredCountryOptions.length" class="country-options-empty">
                  {{ form.country }}
                </span>
              </span>
            </span>
            <span v-if="errors.country" :id="errorId('country')" class="field-error" role="alert">{{ errors.country }}</span>
          </label>

          <label for="contact-email">
            <span class="field-label">{{ t('contact.email') }} <span class="required-mark" aria-hidden="true">*</span></span>
            <input id="contact-email" v-model="form.email" type="email" name="email" maxlength="100" inputmode="email" autocomplete="email" pattern="[A-Za-z0-9@._+\-]+" required aria-required="true" :aria-invalid="Boolean(errors.email)" :aria-describedby="errors.email ? errorId('email') : undefined" @input="handleEmailInput" />
            <span v-if="errors.email" :id="errorId('email')" class="field-error" role="alert">{{ errors.email }}</span>
          </label>

          <label for="contact-address">
            {{ t('contact.address') }}
            <input id="contact-address" v-model="form.address" type="text" name="address" maxlength="200" autocomplete="street-address" />
          </label>

          <label for="contact-tel">
            <span>
              {{ t('contact.tel') }} <span class="required-mark" aria-hidden="true">*</span>
            </span>
            <input id="contact-tel" v-model="form.tel" type="tel" name="tel" maxlength="40" inputmode="tel" autocomplete="tel" pattern="[0-9+()\s-]{1,40}" required aria-required="true" :aria-invalid="Boolean(errors.tel)" :aria-describedby="errors.tel ? errorId('tel') : undefined" @input="handlePhoneInput('tel')" />
            <span v-if="errors.tel" :id="errorId('tel')" class="field-error" role="alert">{{ errors.tel }}</span>
          </label>

          <label for="contact-category">
            <span class="field-label">
              {{ t('contact.selectInquiry') }}
              <span class="select-arrow" :class="{ 'select-arrow--open': isCategoryOpen }" aria-hidden="true"></span>
              <span class="required-mark" aria-hidden="true">*</span>
            </span>
            <select
              id="contact-category"
              :class="{ 'select-open': isCategoryOpen }"
              v-model="form.category"
              name="category"
              required
              aria-required="true"
              :aria-invalid="Boolean(errors.category)"
              :aria-describedby="errors.category ? errorId('category') : undefined"
              @mousedown="toggleCategoryMenu"
              @keydown="handleCategoryKeydown"
              @blur="handleCategoryBlur"
              @change="handleCategoryChange"
            >
              <option value="">{{ t('contact.categoryPlaceholder') }}</option>
              <option v-for="option in categoryOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
            <span v-if="errors.category" :id="errorId('category')" class="field-error" role="alert">{{ errors.category }}</span>
          </label>

          <label for="contact-fax">
            {{ t('contact.fax') }}
            <input id="contact-fax" v-model="form.fax" type="text" name="fax" maxlength="40" inputmode="tel" autocomplete="tel" pattern="[0-9+()\s-]{0,40}" @input="handlePhoneInput('fax')" />
          </label>

          <label class="full" for="contact-subject">
            <span class="field-label">{{ t('contact.subject') }} <span class="required-mark" aria-hidden="true">*</span></span>
            <input id="contact-subject" v-model="form.subject" type="text" name="subject" maxlength="120" required aria-required="true" :aria-invalid="Boolean(errors.subject)" :aria-describedby="errors.subject ? errorId('subject') : undefined" @input="clearError('subject')" />
            <span v-if="errors.subject" :id="errorId('subject')" class="field-error" role="alert">{{ errors.subject }}</span>
          </label>
        </div>

        <label class="full" for="contact-message">
          <span class="field-label">{{ t('contact.message') }} <span class="required-mark" aria-hidden="true">*</span></span>
          <textarea
            id="contact-message"
            v-model="form.message"
            name="message"
            rows="7"
            maxlength="1000"
            required
            aria-required="true"
            :aria-invalid="Boolean(errors.message)"
            :aria-describedby="errors.message ? errorId('message') : undefined"
            @input="clearError('message')"
          ></textarea>
          <span v-if="errors.message" :id="errorId('message')" class="field-error" role="alert">{{ errors.message }}</span>
        </label>

        <div class="form-footer">
          <p class="form-note">
            <strong>{{ t('contact.responseTime') }}</strong>
            <br />
            <span>{{ t('contact.privacyNote') }}</span>
          </p>

          <button class="contact-submit-button" type="submit" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="button-spinner" aria-hidden="true"></span>
            {{ isSubmitting ? t('contact.submitSending') : t('contact.submit') }}
          </button>
        </div>
        </template>
      </form>


    </section>
  </main>
</template>

<style>
@import url('~/assets/css/contact.css');
</style>
