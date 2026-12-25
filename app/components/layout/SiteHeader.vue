<script setup lang="ts">
import { site } from '~/data/site'
</script>

<template>
  <header class="fixed inset-x-0 top-[env(safe-area-inset-top,0px)] z-20 h-(--head) border-b border-fog bg-paper/97 text-ink">
    <div class="wrap flex h-full items-center gap-7 max-md:gap-3">
      <a href="#hero" class="mr-auto flex items-center gap-2 font-display text-xl font-extrabold tracking-[-0.02em] no-underline [font-stretch:125%]"><LogoMark class="size-7 flex-none" />{{ site.name }}</a>
      <nav aria-label="Main" class="flex gap-6 text-sm max-md:hidden">
        <a v-for="item in site.nav" :key="item.href" :href="item.href" class="py-1.5 no-underline hover:underline">{{ item.label }}</a>
      </nav>
      <ThemeToggle />
    </div>
  </header>
</template>
