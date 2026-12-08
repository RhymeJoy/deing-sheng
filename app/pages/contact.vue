<script setup lang="ts">
import { reactive } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const companyEmail = t('common.contactEmail')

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

function cleanInput(value: unknown) {
  return String(value)
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .replace(/data:/gi, '')
    .trim()
}

function submitForm() {
  if (form.website) {
    return
  }

  const cleaned = {} as Record<ContactFormKey, string>

  (Object.keys(form) as ContactFormKey[]).forEach((key) => {
    cleaned[key] = cleanInput(form[key])
  })

  const subject =
    cleaned.subject ||
    t('contact.defaultMailSubject')

  const body = [
    `${t('contact.company')}: ${cleaned.company}`,
    `${t('contact.name')}: ${cleaned.name}`,
    `${t('contact.country')}: ${cleaned.country}`,
    `${t('contact.email')}: ${cleaned.email}`,
    `${t('contact.address')}: ${cleaned.address}`,
    `${t('contact.tel')}: ${cleaned.tel}`,
    `${t('contact.fax')}: ${cleaned.fax}`,
    `${t('contact.category')}: ${cleaned.category}`,
    '',
    `${t('contact.message')}:`,
    cleaned.message,
  ].join('\n')

  window.location.href =
    `mailto:${companyEmail}` +
    `?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`
}
</script>

<template>
  <div class="contact-atmosphere" aria-hidden="true">
    <span class="contact-atmosphere__orb contact-atmosphere__orb--one"></span>
    <span class="contact-atmosphere__orb contact-atmosphere__orb--two"></span>
  </div>
  <main class="contact-page">
    <section class="contact-hero">
      <h1>{{ t('contact.title') }}</h1>
      <p>{{ t('contact.desc') }}</p>
    </section>

    <section class="contact-layout">
      <aside class="contact-info" aria-labelledby="contact-info-title">
        <div class="contact-info-intro">
          <span class="contact-kicker">{{ t('home.aboutSub') }}</span>
          <h2 id="contact-info-title">{{ t('contact.infoTitle') }}</h2>
          <p>{{ t('home.aboutDesc') }}</p>
        </div>

        <div class="contact-info-cards">
          <article class="info-card">
            <span class="info-card-icon" aria-hidden="true">↗</span>
            <div>
              <h3>{{ t('contact.infoEmail') }}</h3>
              <p>{{ companyEmail }}</p>
            </div>
          </article>

          <article class="info-card">
            <span class="info-card-icon" aria-hidden="true">☎</span>
            <div>
              <h3>{{ t('contact.infoTel') }}</h3>
              <a :href="`tel:${t('contact.info.tel')}`">{{ t('contact.info.tel') }}</a>
            </div>
          </article>

          <article class="info-card">
            <span class="info-card-icon" aria-hidden="true">＋</span>
            <div>
              <h3>{{ t('contact.infoFax') }}</h3>
              <p>{{ t('contact.info.fax') }}</p>
            </div>
          </article>

          <article class="info-card info-card-address">
            <span class="info-card-icon" aria-hidden="true">⌖</span>
            <div>
              <h3>{{ t('contact.infoAddress') }}</h3>
              <p>{{ t('contact.info.address') }}</p>
            </div>
          </article>
        </div>

        <p class="contact-info-note">{{ t('contact.securityNote') }}</p>
      </aside>

      <form class="contact-form" @submit.prevent="submitForm">
        <h2>{{ t('contact.formTitle') }}</h2>

        <input
          v-model="form.website"
          class="contact-honeypot"
          type="text"
          name="website"
          tabindex="-1"
          autocomplete="off"
        />

        <div class="form-grid">
          <label>
            {{ t('contact.company') }}
            <input v-model="form.company" type="text" name="company" maxlength="80" />
          </label>

          <label>
            {{ t('contact.name') }}
            <input v-model="form.name" type="text" name="name" maxlength="60" required />
          </label>

          <label>
            {{ t('contact.country') }}
            <input v-model="form.country" type="text" name="country" maxlength="30" />
          </label>

          <label>
            {{ t('contact.email') }}
            <input v-model="form.email" type="email" name="email" maxlength="50" required />
          </label>

          <label>
            {{ t('contact.address') }}
            <input v-model="form.address" type="text" name="address" maxlength="200" />
          </label>

          <label>
            <span>
              {{ t('contact.tel') }} <span class="required-mark" aria-hidden="true">*</span>
            </span>
            <input v-model="form.tel" type="tel" name="tel" maxlength="40" inputmode="tel" autocomplete="tel" pattern="[0-9+()\s-]{7,40}" required />
          </label>

          <label>
            {{ t('contact.fax') }}
            <input v-model="form.fax" type="text" name="fax" maxlength="40" />
          </label>

          <label>
            {{ t('contact.category') }}
            <select v-model="form.category" name="category" required>
              <option value="">{{ t('contact.categoryPlaceholder') }}</option>
              <option value="product">{{ t('contact.categoryProduct') }}</option>
              <option value="cooperation">{{ t('contact.categoryCooperation') }}</option>
              <option value="technical">{{ t('contact.categoryTechnical') }}</option>
              <option value="security">{{ t('contact.categorySecurity') }}</option>
              <option value="other">{{ t('contact.categoryOther') }}</option>
            </select>
          </label>

          <label class="full">
            {{ t('contact.subject') }}
            <input v-model="form.subject" type="text" name="subject" maxlength="120" required />
          </label>
        </div>

        <label class="full">
          {{ t('contact.message') }}
          <textarea
            v-model="form.message"
            name="message"
            rows="7"
            maxlength="1000"
            required
          ></textarea>
        </label>

        <p class="form-note">
          {{ t('contact.securityNote') }}
        </p>

        <button type="submit">
          {{ t('contact.submit') }}
        </button>
      </form>


    </section>
  </main>
</template>

<style>
/* Contact page final override: intentionally high-contrast and unmistakable. */
.contact-page {
  background: #110d12 !important;
  color: #fff8ee !important;
}

.contact-page::before {
  width: 52rem !important;
  height: 52rem !important;
  top: -34rem !important;
  right: -22rem !important;
  border-color: rgba(224, 155, 73, 0.22) !important;
}

.contact-page::after {
  width: 30rem !important;
  height: 30rem !important;
  bottom: -21rem !important;
  left: -16rem !important;
  border-color: rgba(158, 42, 46, 0.25) !important;
}

.contact-page .contact-container,
.contact-page .contact-inner,
.contact-page .contact-content,
.contact-page .container {
  width: min(1180px, calc(100% - 4rem)) !important;
}

.contact-page .contact-header,
.contact-page .contact-heading,
.contact-page .page-header {
  max-width: 900px !important;
  margin: 0 0 4.5rem !important;
  text-align: left !important;
}

.contact-page h1,
.contact-page .contact-title,
.contact-page .contact-heading h1 {
  max-width: 850px !important;
  margin: 0 !important;
  color: #e0a05a !important;
  font-size: clamp(3rem, 7vw, 6.6rem) !important;
  line-height: 0.98 !important;
  letter-spacing: -0.07em !important;
}

.contact-page .contact-header p,
.contact-page .contact-subtitle,
.contact-page .contact-intro,
.contact-page .contact-lead {
  max-width: 560px !important;
  margin: 1.5rem 0 0 !important;
  color: rgba(255, 248, 238, 0.62) !important;
  font-size: 1rem !important;
  line-height: 1.8 !important;
}

.contact-page .contact-layout,
.contact-page .contact-grid,
.contact-page .contact-content-grid,
.contact-page .contact-main {
  grid-template-columns: minmax(260px, 0.72fr) minmax(440px, 1.28fr) !important;
  gap: clamp(3rem, 10vw, 10rem) !important;
  align-items: start !important;
}

.contact-page .contact-info,
.contact-page .contact-story,
.contact-page .contact-description {
  max-width: 390px !important;
  padding-top: 0.5rem !important;
}

.contact-page .contact-info::before,
.contact-page .contact-story::before {
  width: 142px !important;
  height: 142px !important;
  margin-bottom: 2.2rem !important;
  border: 1px solid rgba(224, 160, 90, 0.8) !important;
  background:
    linear-gradient(90deg, transparent 49.5%, rgba(224, 160, 90, 0.5) 50%, transparent 50.5%),
    linear-gradient(transparent 49.5%, rgba(224, 160, 90, 0.5) 50%, transparent 50.5%),
    radial-gradient(circle at center, transparent 29%, rgba(224, 160, 90, 0.45) 29.5%, transparent 30.5%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  box-shadow: none !important;
  color: #e0a05a !important;
  font-size: 3rem !important;
  line-height: 142px !important;
}

.contact-page .contact-story h2,
.contact-page .contact-info h2,
.contact-page .contact-description h2 {
  max-width: 320px !important;
  margin: 0 0 1rem !important;
  color: #fff8ee !important;
  font-size: 1.7rem !important;
  line-height: 1.25 !important;
}

.contact-page .contact-story > p + p,
.contact-page .contact-info > p + p,
.contact-page .contact-description > p + p {
  display: none !important;
}

.contact-page .contact-form,
.contact-page .contact-form-card,
.contact-page .form-wrapper,
.contact-page .contact-form-wrapper {
  padding: clamp(2rem, 5vw, 4rem) !important;
  border: 1px solid rgba(255, 248, 238, 0.16) !important;
  border-radius: 0 !important;
  background: rgba(53, 37, 56, 0.62) !important;
  box-shadow: 18px 18px 0 rgba(224, 160, 90, 0.12) !important;
  backdrop-filter: blur(10px) !important;
}

.contact-page .contact-form form,
.contact-page form.contact-form,
.contact-page .contact-form-wrapper form {
  gap: 1.25rem !important;
}

.contact-page label {
  color: rgba(255, 248, 238, 0.78) !important;
  font-size: 0.76rem !important;
  letter-spacing: 0.04em !important;
}

.contact-page input,
.contact-page textarea,
.contact-page select {
  border: 0 !important;
  border-bottom: 1px solid rgba(255, 248, 238, 0.23) !important;
  border-radius: 0 !important;
  color: #fff8ee !important;
  background: rgba(255, 248, 238, 0.08) !important;
  box-shadow: none !important;
}

.contact-page input:focus,
.contact-page textarea:focus,
.contact-page select:focus {
  border-bottom-color: #e0a05a !important;
  background: rgba(255, 248, 238, 0.13) !important;
  box-shadow: none !important;
}

.contact-page button,
.contact-page input[type='submit'] {
  min-width: 8.5rem !important;
  border: 1px solid #e0a05a !important;
  border-radius: 0 !important;
  color: #e0a05a !important;
  background: transparent !important;
}

.contact-page button:hover,
.contact-page input[type='submit']:hover {
  color: #110d12 !important;
  background: #e0a05a !important;
}

@media (max-width: 800px) {
  .contact-page .contact-container,
  .contact-page .contact-inner,
  .contact-page .contact-content,
  .contact-page .container { width: min(620px, calc(100% - 2.2rem)) !important; }
  .contact-page .contact-header,
  .contact-page .contact-heading,
  .contact-page .page-header { margin-bottom: 3rem !important; }
  .contact-page .contact-layout,
  .contact-page .contact-grid,
  .contact-page .contact-content-grid,
  .contact-page .contact-main { grid-template-columns: 1fr !important; gap: 3rem !important; }
  .contact-page .contact-form,
  .contact-page .contact-form-card,
  .contact-page .form-wrapper,
  .contact-page .contact-form-wrapper { box-shadow: 9px 9px 0 rgba(224, 160, 90, 0.12) !important; }
}

@media (max-width: 520px) {
  .contact-page .contact-container,
  .contact-page .contact-inner,
  .contact-page .contact-content,
  .contact-page .container { width: calc(100% - 2rem) !important; }
  .contact-page h1,
  .contact-page .contact-title,
  .contact-page .contact-heading h1 { font-size: clamp(2.75rem, 14vw, 4rem) !important; }
  .contact-page .contact-form,
  .contact-page .contact-form-card,
  .contact-page .form-wrapper,
  .contact-page .contact-form-wrapper { padding: 1.5rem !important; }
}
</style>

<style src="~/assets/css/contact.css"></style>
