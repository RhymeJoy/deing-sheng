<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath, usePublicAsset } from '#imports'
import { contactPageEnabled } from '~/config/pageVisibility'

const { t } = useI18n()
const contactEmailParts = computed(() => t('common.contactEmail').split('@', 2))
const localePath = useLocalePath()
const publicAsset = usePublicAsset()

let revealObserver: IntersectionObserver | null = null
let parallaxHandler: (() => void) | null = null
let parallaxTicking = false
let orbAnimationFrame: number | null = null
let orbResizeObserver: ResizeObserver | null = null

type OrbState = {
  element: HTMLElement
  width: number
  height: number
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

function updateHeroParallax() {
  const heroVisual = document.querySelector<HTMLElement>('#banner .container > .row > div:last-child')
  if (!heroVisual) return

  const rect = heroVisual.getBoundingClientRect()
  const distance = window.innerHeight / 2 - (rect.top + rect.height / 2)
  const offset = Math.max(-18, Math.min(18, distance * 0.035))
  heroVisual.style.setProperty('--hero-parallax-y', `${offset}px`)
}

function resolveOrbCollision(first: OrbState, second: OrbState) {
  const dx = second.x + second.radius - (first.x + first.radius)
  const dy = second.y + second.radius - (first.y + first.radius)
  const distance = Math.hypot(dx, dy) || 0.001
  const minimumDistance = first.radius + second.radius

  if (distance >= minimumDistance) return

  const normalX = dx / distance
  const normalY = dy / distance
  const overlap = minimumDistance - distance

  first.x -= normalX * overlap / 2
  first.y -= normalY * overlap / 2
  second.x += normalX * overlap / 2
  second.y += normalY * overlap / 2

  const relativeVelocity = (second.vx - first.vx) * normalX + (second.vy - first.vy) * normalY
  if (relativeVelocity >= 0) return

  const impulse = -relativeVelocity
  first.vx -= impulse * normalX
  first.vy -= impulse * normalY
  second.vx += impulse * normalX
  second.vy += impulse * normalY
}

function startOrbPhysics() {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !('ResizeObserver' in window)
  ) return

  const banner = document.querySelector<HTMLElement>('#banner')
  const orbElements = banner ? Array.from(banner.querySelectorAll<HTMLElement>('.hero-orb')) : []
  if (!banner || orbElements.length === 0) return

  const randomBetween = (minimum: number, maximum: number) => minimum + Math.random() * (maximum - minimum)
  const states: OrbState[] = []
  const orbSizes = new Map<HTMLElement, { width: number; height: number }>()
  let bannerWidth = 0
  let bannerHeight = 0
  let previousTime = 0
  const minimumGap = 8

  const isAvailable = (x: number, y: number, radius: number) => states.every((state) => {
    const distance = Math.hypot(
      x + radius - (state.x + state.radius),
      y + radius - (state.y + state.radius),
    )

    return distance >= radius + state.radius + minimumGap
  })

  const findFallbackPosition = (width: number, height: number, radius: number) => {
    const maxX = Math.max(0, bannerWidth - width)
    const maxY = Math.max(0, bannerHeight - height)

    for (let y = 0; y <= maxY; y += 12) {
      for (let x = 0; x <= maxX; x += 12) {
        if (isAvailable(x, y, radius)) return { x, y }
      }
    }

    return { x: 0, y: 0 }
  }

  const move = (time: number) => {
    const deltaTime = Math.min((time - previousTime) / 1000, 0.032)
    previousTime = time

    states.forEach((state) => {
      const maxX = Math.max(0, bannerWidth - state.width)
      const maxY = Math.max(0, bannerHeight - state.height)

      state.x += state.vx * deltaTime
      state.y += state.vy * deltaTime

      if (state.x <= 0) {
        state.x = 0
        state.vx = Math.abs(state.vx)
      } else if (state.x >= maxX) {
        state.x = maxX
        state.vx = -Math.abs(state.vx)
      }

      if (state.y <= 0) {
        state.y = 0
        state.vy = Math.abs(state.vy)
      } else if (state.y >= maxY) {
        state.y = maxY
        state.vy = -Math.abs(state.vy)
      }
    })

    for (let firstIndex = 0; firstIndex < states.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < states.length; secondIndex += 1) {
        resolveOrbCollision(states[firstIndex], states[secondIndex])
      }
    }

    states.forEach((state) => {
      state.element.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`
    })

    orbAnimationFrame = requestAnimationFrame(move)
  }

  const initialize = () => {
    if (states.length || bannerWidth <= 0 || bannerHeight <= 0 || orbSizes.size < orbElements.length) return

    orbElements.forEach((element) => {
      const size = orbSizes.get(element)
      if (!size) return

      const { width, height } = size
      const radius = width / 2
      const maxX = Math.max(0, bannerWidth - width)
      const maxY = Math.max(0, bannerHeight - height)
      let position: { x: number; y: number } | null = null

      for (let attempt = 0; attempt < 240 && !position; attempt += 1) {
        const x = randomBetween(0, maxX)
        const y = randomBetween(0, maxY)
        if (isAvailable(x, y, radius)) position = { x, y }
      }

      position ??= findFallbackPosition(width, height, radius)

      const angle = randomBetween(0, Math.PI * 2)
      const speed = randomBetween(120, 190)
      states.push({
        element,
        width,
        height,
        radius,
        x: position.x,
        y: position.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      })
    })

    if (states.length === orbElements.length) {
      previousTime = performance.now()
      orbAnimationFrame = requestAnimationFrame(move)
    }
  }

  orbResizeObserver = new ResizeObserver((entries) => {
    entries.forEach((entry) => {
      const box = entry.borderBoxSize?.[0]
      const size = {
        width: box?.inlineSize ?? entry.contentRect.width,
        height: box?.blockSize ?? entry.contentRect.height,
      }

      if (entry.target === banner) {
        bannerWidth = size.width
        bannerHeight = size.height
        return
      }

      if (!(entry.target instanceof HTMLElement)) return

      orbSizes.set(entry.target, size)
      const state = states.find(item => item.element === entry.target)
      if (!state) return

      state.width = size.width
      state.height = size.height
      state.radius = size.width / 2
    })

    initialize()
  })

  orbResizeObserver.observe(banner)
  orbElements.forEach(element => orbResizeObserver?.observe(element))
}

onMounted(() => {
  document.documentElement.classList.add('motion-ready')
  const revealItems = document.querySelectorAll<HTMLElement>('#features section, #content .content-panels > [class*="col-"] > section')

  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        revealObserver?.unobserve(entry.target)
      })
    }, {
      threshold: 0.14,
      rootMargin: '0px 0px -8% 0px',
    })

    revealItems.forEach((item) => revealObserver?.observe(item))
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'))
  }

  updateHeroParallax()
  startOrbPhysics()
  parallaxHandler = () => {
    if (parallaxTicking) return
    parallaxTicking = true

    requestAnimationFrame(() => {
      updateHeroParallax()
      parallaxTicking = false
    })
  }
  window.addEventListener('scroll', parallaxHandler, { passive: true })
})

onBeforeUnmount(() => {
  if (orbAnimationFrame !== null) {
    cancelAnimationFrame(orbAnimationFrame)
    orbAnimationFrame = null
  }

  revealObserver?.disconnect()
  revealObserver = null
  orbResizeObserver?.disconnect()
  orbResizeObserver = null

  if (parallaxHandler) {
    window.removeEventListener('scroll', parallaxHandler)
    parallaxHandler = null
  }
})
</script>

<template>
<main class="home-page">

    <!-- Banner -->
  <section id="banner" class="hero-section">
    <span class="hero-orb hero-orb-one" aria-hidden="true"></span>
    <span class="hero-orb hero-orb-two" aria-hidden="true"></span>
    <span class="hero-orb hero-orb-three" aria-hidden="true"></span>
    <div class="hero-grid-lines" aria-hidden="true"></div>
    <span class="hero-ambient-glow" aria-hidden="true"></span>
      <div class="container">
        <div class="row">

          <div class="col-6 col-12-medium">
            <p>
              {{ t('home.banner') }}
            </p>

            <NuxtLink v-if="contactPageEnabled" :to="localePath('/contact')" class="button-large">
              {{ t('home.contact') }}
            </NuxtLink>
          </div>

          <div class="col-6 col-12-medium imp-medium">
            <div class="bordered-feature-image">
              <img
                :src="publicAsset('/img/banner.avif')"
                :srcset="`${publicAsset('/img/banner-640.avif')} 640w, ${publicAsset('/img/banner-960.avif')} 960w, ${publicAsset('/img/banner.avif')} 1600w`"
                sizes="(max-width: 980px) calc(100vw - 50px), (max-width: 1280px) 50vw, 600px"
                alt="front door"
                width="1600"
                height="901"
                loading="eager"
                fetchpriority="high"
                decoding="async"
              />
            </div>
          </div>

        </div>
      </div>
    </section>

    <!-- Features -->
  <section id="features" class="home-features">
      <div class="container">
        <div class="row">

          <div class="col-3 col-6-medium col-12-small">
            <section>

              <div class="bordered-feature-image">
                <img :src="publicAsset('/img/pic01.jpg')" alt="" loading="lazy" decoding="async" />
              </div>

              <h2>
                {{ t('home.materials') }}
              </h2>

              <p>
                {{ t('home.materialsDesc') }}
              </p>

            </section>
          </div>

          <div class="col-3 col-6-medium col-12-small">
            <section>

              <div class="bordered-feature-image">
                <img :src="publicAsset('/img/pic02.jpg')" alt="" loading="lazy" decoding="async" />
              </div>

              <h2>
                {{ t('home.support') }}
              </h2>

              <p>
                {{ t('home.supportDesc') }}
              </p>

            </section>
          </div>

          <div class="col-3 col-6-medium col-12-small">
            <section>

              <div class="bordered-feature-image">
                <img :src="publicAsset('/img/pic03.jpg')" alt="" loading="lazy" decoding="async" />
              </div>

              <h2>
                {{ t('home.supply') }}
              </h2>

              <p>
                {{ t('home.supplyDesc') }}
              </p>

            </section>
          </div>

          <div class="col-3 col-6-medium col-12-small">
            <section>

              <div class="bordered-feature-image">
                <img :src="publicAsset('/img/pic04.jpg')" alt="" loading="lazy" decoding="async" />
              </div>

              <h2>
                {{ t('home.custom') }}
              </h2>

              <p>
                {{ t('home.customDesc') }}
              </p>

            </section>
          </div>

        </div>
      </div>
    </section>

    <!-- Content -->
    <section id="content">
      <div class="container">
        <div class="row aln-center content-panels">

          <div class="col-4 col-12-medium">
            <section>

              <header>
                <h2>
                  {{ t('home.aboutTitle') }}
                </h2>

                <h3>
                  {{ t('home.aboutSub') }}
                </h3>
              </header>

              <div class="feature-image">
                <img :src="publicAsset('/LOGO.avif')" alt="" loading="lazy" decoding="async" />
              </div>

              <p>
                {{ t('home.aboutDesc') }}
              </p>

            </section>
          </div>

          <div class="col-4 col-6-medium col-12-small">
            <section>

              <header>
                <h2>
                  {{ t('home.serviceTitle') }}
                </h2>

                <h3>
                  {{ t('home.serviceSub') }}
                </h3>
              </header>

              <ul class="check-list">
                <li><span class="check-list-icon" aria-hidden="true">✓</span>{{ t('home.service1') }}</li>
                <li><span class="check-list-icon" aria-hidden="true">✓</span>{{ t('home.service2') }}</li>
                <li><span class="check-list-icon" aria-hidden="true">✓</span>{{ t('home.service3') }}</li>
                <li><span class="check-list-icon" aria-hidden="true">✓</span>{{ t('home.service4') }}</li>
                <li><span class="check-list-icon" aria-hidden="true">✓</span>{{ t('home.service5') }}</li>
              </ul>

            </section>
          </div>

          <div class="col-4 col-6-medium col-12-small">
            <section>

              <header>
                <h2>
                  {{ t('home.contactTitle') }}
                </h2>

                <h3>
                  {{ t('home.contactSub') }}
                </h3>
              </header>

              <ul class="quote-list">

                <li>
                  <p>
                    {{ t('home.phone') }}：{{ t('home.phonenumber') }}
                  </p>

                  <span>
                    {{ t('home.phoneDesc') }}
                  </span>
                </li>

                <li>
                  <p>
                    {{ t('home.fax') }}：{{ t('home.faxnumber') }}
                  </p>

                  <span>
                    {{ t('home.faxDesc') }}
                  </span>
                </li>

                <li>
                  <p>
                    {{ t('home.email') }}：{{ contactEmailParts[0] }}<wbr>@{{ contactEmailParts[1] }}
                  </p>

                  <span>
                    {{ t('home.emailDesc') }}
                  </span>
                </li>

              </ul>

            </section>
          </div>

        </div>
      </div>
    </section>

  </main>
</template>

<style>
@import url('~/assets/css/main.css');
</style>
