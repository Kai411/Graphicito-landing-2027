<script setup lang="ts">
import { site } from '~/data/site'

/** Clear over the hero picture, solid once the page has scrolled past the top. */
const solid = ref(false)
const onScroll = () => { solid.value = scrollY > 24 }
onMounted(() => { onScroll(); addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => removeEventListener('scroll', onScroll))
</script>

<template>
  <header
    class="fixed inset-x-0 top-0 z-30 border-b pt-[env(safe-area-inset-top,0px)] text-ink max-md:border-fog max-md:bg-paper"
    :class="solid ? 'border-fog bg-paper' : 'border-transparent'"
  >
    <div class="wrap flex h-(--head) items-center gap-7">
      <a href="#hero" class="mr-auto py-2 text-[1.3125rem] font-medium tracking-[-0.03em] no-underline">{{ site.name }}</a>
      <nav aria-label="Main" class="flex gap-7 text-[0.9375rem] max-md:hidden">
        <a v-for="item in site.nav" :key="item.href" :href="item.href" class="py-3 no-underline hover:underline">{{ item.label }}</a>
      </nav>
      <NightToggle />
    </div>
  </header>
</template>
