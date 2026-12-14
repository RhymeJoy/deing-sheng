<script setup lang="ts">
import { usePageSeo } from '~/composables/usePageSeo'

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
