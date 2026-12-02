<script setup lang="ts">
import { site } from '~/data/site'
const s = site.infra
</script>

<template>
  <ScreenSection id="infrastructure" labelledby="h-infra">
    <div class="wrap flex flex-col gap-[clamp(28px,6vh,64px)]">
      <LiquidGlass class="flex flex-col gap-8 max-w-[min(700px,54%)] stacked:max-w-full stacked:gap-6">
        <h2 id="h-infra" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ s.title }}</h2>
        <div class="rv grid grid-cols-2 gap-x-10 gap-y-6 stacked:grid-cols-1 stacked:gap-3">
          <div v-for="c in s.columns" :key="c.title">
            <h3 class="mb-2.5 text-[1.0625rem] stacked:mb-1 stacked:text-base">{{ c.title }}</h3>
            <p class="text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem] stacked:leading-snug">{{ c.body }}</p>
          </div>
        </div>
        <!-- Phones and portrait: the run as a terminal log -->
        <TerminalLog
          :lines="s.terminal"
          :label="s.terminalLabel"
          class="hidden stacked:block stacked:rounded-lg stacked:px-4 stacked:py-3.5 stacked:text-xs stacked:leading-[1.65]"
        />
      </LiquidGlass>
      <!-- Wide screens: the same run, live, through glass -->
      <DeployPipeline :steps="s.pipeline" :label="s.terminalLabel" class="rv stacked:hidden" />
    </div>
  </ScreenSection>
</template>
