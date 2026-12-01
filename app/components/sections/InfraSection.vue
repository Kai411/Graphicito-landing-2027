<script setup lang="ts">
import { site } from '~/data/site'
const s = site.infra
</script>

<template>
  <ScreenSection id="infrastructure" labelledby="h-infra">
    <div class="wrap">
      <LiquidGlass class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full">
        <h2 id="h-infra" class="rv text-h2 stacked:text-[clamp(1.75rem,7.4vw,2.2rem)] stacked:leading-[1.1]">{{ s.title }}</h2>
        <div class="rv grid grid-cols-2 gap-x-7 gap-y-5 stacked:grid-cols-1 stacked:gap-3.5">
          <div v-for="c in s.columns" :key="c.title">
            <h3 class="mb-1.5 text-[1.0625rem]">{{ c.title }}</h3>
            <p class="text-base text-ink-2 stacked:leading-normal stacked:text-ink">{{ c.body }}</p>
          </div>
        </div>
        <TerminalLog
          :lines="s.terminal"
          :label="s.terminalLabel"
          class="rv mx-[calc(var(--gpad)*-1)] mt-1 mb-[calc(var(--gpad)*-1)] rounded-b-[calc(var(--gr)-1px)] px-(--gpad) py-[18px]"
        />
      </LiquidGlass>
    </div>
  </ScreenSection>
</template>
