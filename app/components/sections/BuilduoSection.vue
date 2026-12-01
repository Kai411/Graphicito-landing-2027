<script setup lang="ts">
import { site } from '~/data/site'
const b = site.builduo
</script>

<template>
  <ScreenSection id="builduo" labelledby="h-bd" ground="panel" stacked-align="center">
    <div class="wrap">
      <div class="grid w-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-end gap-14 max-[860px]:grid-cols-1 max-[860px]:gap-10">
        <div class="flex flex-col gap-[22px]">
          <h2 id="h-bd" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ b.title }}</h2>
          <p class="rv max-w-[46ch] text-lead text-on-panel-2">{{ b.lead }}</p>
          <div class="rv flex flex-wrap gap-3">
            <BaseButton :href="b.cta.href" variant="ghost" tone="panel" external>{{ b.cta.label }}</BaseButton>
          </div>
        </div>
        <div class="rv grid grid-cols-1 border-t border-on-panel/25" role="group" :aria-label="b.statsLabel">
          <StatCounter v-for="st in b.stats" :key="st.label" :value="st.value" :suffix="st.suffix" :label="st.label" />
        </div>
      </div>
    </div>
  </ScreenSection>
</template>
