<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from '#app'
import { useI18n } from 'vue-i18n'
import { useLocalePath, usePublicAsset } from '#imports'

import { productCategories, productGroups, productTags } from '~/data/productCategories'
import { productSeries, products } from '~/data/catalogProducts'
import { contactPageEnabled, productDetailPageEnabled } from '~/config/pageVisibility'
import { localizedText, toSimplifiedChinese } from '~/utils/localization'
import type { LocaleCode, LocalizedText } from '~/data/softServeCatalog'

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()
const publicAsset = usePublicAsset()
const pageRoot = ref<HTMLElement | null>(null)
let revealObserver: IntersectionObserver | null = null

function text(data: LocalizedText | string | undefined): string {
  return localizedText(data, locale.value as LocaleCode)
}

function list(data: LocalizedText | string[] | undefined): string[] {
  const value = Array.isArray(data)
    ? data
    : data?.[locale.value as keyof LocalizedText] || data?.['zh-TW']

  if (!Array.isArray(value)) return []
  return locale.value === 'zh-CN' ? value.map(toSimplifiedChinese) : value
}

function tagLabel(tag: string) {
  return localizedText(productTags[tag]?.label, locale.value as LocaleCode) || tag
}

const currentItem = computed(() => products.find(
  product => product.id === route.params.id
    && productDetailPageEnabled,
))
if (!currentItem.value) setResponseStatus(404)
const category = computed(() => productCategories.find(candidate => candidate.id === currentItem.value?.categoryId))
const group = computed(() => productGroups.find(candidate => candidate.id === currentItem.value?.groupId))
const series = computed(() => productSeries.find(candidate => candidate.id === currentItem.value?.seriesId))
const siblingProducts = computed(() => {
  if (!series.value) return []
  return series.value.productIds
    .map(id => products.find(product => product.id === id))
    .filter(product => product && productDetailPageEnabled)
})
const featureList = computed(() => list(currentItem.value?.features))
const applicationList = computed(() => list(currentItem.value?.applications))
const specList = computed(() => currentItem.value?.specs || [])

onMounted(() => {
  const root = pageRoot.value
  if (!root) return

  const revealTargets = root.querySelectorAll<HTMLElement>('.item-reveal')
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(target => target.classList.add('is-visible'))
    return
  }

  root.classList.add('motion-ready')
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      }
    })
  }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' })

  revealTargets.forEach(target => revealObserver?.observe(target))
})

onBeforeUnmount(() => revealObserver?.disconnect())
</script>

<template>
  <main ref="pageRoot" class="item-page">
    <section v-if="currentItem" class="item-shell">
      <NuxtLink class="item-back" :to="localePath('/goods')">
        {{ t('item.back') }}
      </NuxtLink>

      <section class="item-hero">
        <div class="item-media">
          <span class="item-media-glow" aria-hidden="true"></span>
          <img v-if="currentItem.image" :src="publicAsset(currentItem.image)" :alt="text(currentItem.name)">
          <div v-else class="item-image-placeholder">
            <strong>{{ text(currentItem.model) }}</strong>
            <span>{{ t('item.catalog') }}</span>
          </div>
        </div>

        <div class="item-info">
          <p class="item-kicker">{{ text(category?.name) }} / {{ text(group?.name) }}</p>
          <h1>{{ text(currentItem.name) }}</h1>
          <p class="item-model">{{ text(currentItem.model) }}</p>

          <div v-if="currentItem.tags?.length" class="item-tags">
            <em v-for="tag in currentItem.tags" :key="tag">{{ tagLabel(tag) }}</em>
          </div>

          <div class="item-actions">
            <NuxtLink v-if="contactPageEnabled" class="item-primary-btn" :to="localePath('/contact')">
              {{ t('item.contactSales') }}
            </NuxtLink>
            <a v-if="currentItem.pdf" class="item-secondary-btn" :href="currentItem.pdf" target="_blank" rel="noopener">
              {{ t('item.download') }}
            </a>
          </div>
        </div>
      </section>

      <section v-if="series && siblingProducts.length" class="item-series-section item-reveal">
        <div>
          <p class="item-series-kicker">{{ t('item.series') }}</p>
          <h2>{{ text(series.name) }}</h2>
        </div>
        <div class="item-series-links">
          <NuxtLink
            v-for="sibling in siblingProducts"
            :key="sibling.id"
            :class="{ active: sibling.id === currentItem.id }"
            :to="localePath(`/goods/${sibling.id}`)"
          >
            {{ text(sibling.model) }}
          </NuxtLink>
        </div>
      </section>

      <div class="item-details-panel">
        <section class="item-section item-detail-section item-reveal">
          <h2>{{ t('item.description') }}</h2>
          <p>{{ text(currentItem.desc) }}</p>
        </section>

        <section v-if="featureList.length || applicationList.length" class="item-grid item-detail-grid">
          <article v-if="featureList.length" class="item-card item-reveal">
            <h3>{{ t('item.features') }}</h3>
            <ul><li v-for="feature in featureList" :key="feature">{{ feature }}</li></ul>
          </article>

          <article v-if="applicationList.length" class="item-card item-reveal">
            <h3>{{ t('item.applicationScenes') }}</h3>
            <ul><li v-for="application in applicationList" :key="application">{{ application }}</li></ul>
          </article>
        </section>

        <section v-if="specList.length" class="item-section item-detail-section item-spec-section item-reveal">
          <h2>{{ t('item.specifications') }}</h2>
          <div class="item-spec-table-wrap">
            <table class="item-spec-table">
              <thead>
                <tr>
                  <th scope="col">&#38917;&#30446; / Item</th>
                  <th scope="col">&#35215;&#26684; / Specification</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="itemSpec in specList" :key="text(itemSpec.label)">
                  <th scope="row">{{ text(itemSpec.label) }}</th>
                  <td>{{ text(itemSpec.value) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="item-section item-detail-section item-basic-section item-reveal">
          <h2>{{ t('item.basicInfo') }}</h2>
          <dl class="item-basic-list">
            <div><dt>{{ t('item.category') }}</dt><dd>{{ text(category?.name) }}</dd></div>
            <div><dt>{{ t('item.group') }}</dt><dd>{{ text(group?.name) }}</dd></div>
            <div><dt>{{ t('item.model') }}</dt><dd>{{ text(currentItem.model) }}</dd></div>
            <div><dt>{{ t('products.catalog') }}</dt><dd>{{ currentItem.pdf ? t('item.available') : t('item.notAvailable') }}</dd></div>
          </dl>
        </section>
      </div>
    </section>

    <section v-else class="item-shell item-empty">
      <h1>{{ t('item.nofound') }}</h1>
      <NuxtLink :to="localePath('/goods')">{{ t('item.back') }}</NuxtLink>
    </section>
  </main>
</template>

<style scoped>
.item-series-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  margin: 1.5rem 0 2rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid rgb(79 98 80 / 14%);
  border-radius: 1rem;
  background: #f4f0e9;
}

.item-series-kicker {
  margin: 0 0 .35rem;
  color: #6b805d;
  font-size: .75rem;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.item-series-section h2 {
  margin: 0;
  color: #2f493b;
  font-size: 1.2rem;
}

.item-series-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: .5rem;
}

.item-series-links a {
  padding: .5rem .75rem;
  border: 1px solid rgb(79 98 80 / 22%);
  border-radius: 999px;
  color: #526550;
  font-size: .85rem;
  font-weight: 700;
  text-decoration: none;
}

.item-series-links a.active,
.item-series-links a:hover {
  color: #fff;
  background: #526d58;
}

@media (max-width: 720px) {
  .item-series-section {
    align-items: flex-start;
    flex-direction: column;
  }

  .item-series-links {
    justify-content: flex-start;
  }
}
</style>

<style scoped>
@import url('~/assets/css/item.css');
</style>
