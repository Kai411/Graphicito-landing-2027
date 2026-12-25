<script setup lang="ts">
import { site } from '~/data/site'

/** Clear over the hero picture. The bar fades in with the scroll and is solid after FADE pixels. */
const FADE = 180
const fill = ref(0)
const onScroll = () => {
  const t = Math.min(1, Math.max(0, scrollY / FADE))
  fill.value = t * t * (3 - 2 * t) // eases in and out, so neither end of the fade is noticeable
}
onMounted(() => { onScroll(); addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top,0px)] text-ink">
    <!-- The short transition smooths out jumps, such as the Home key or a coarse mouse wheel. -->
    <div class="absolute inset-0 border-b border-fog bg-paper transition-opacity duration-200 ease-out" :style="{ opacity: fill }" aria-hidden="true" />
    <div class="wrap relative flex h-(--head) items-center gap-7">
      <a href="#hero" class="mr-auto flex items-center gap-2.5 py-2 text-[1.3125rem] font-semibold tracking-[-0.03em] no-underline"><LogoMark class="size-[30px] flex-none text-brand" />{{ site.name }}</a>
      <nav aria-label="Main" class="flex gap-7 text-[0.9375rem] max-md:hidden">
        <a v-for="item in site.nav" :key="item.href" :href="item.href" class="py-3 no-underline hover:underline">{{ item.label }}</a>
      </nav>
      <NightToggle />
    </div>
  </header>
</template>
