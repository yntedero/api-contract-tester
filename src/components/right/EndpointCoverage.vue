<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

function barColor(percentage: number): string {
  if (percentage === 100) return 'var(--status-pass)'
  if (percentage > 50) return 'var(--accent)'
  if (percentage > 0) return 'var(--status-fail)'
  return 'var(--text-secondary)'
}
</script>

<template>
  <div v-if="store.coverage" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Per Endpoint
    </div>
    <div
      v-for="ep in store.coverage.perEndpoint"
      :key="ep.endpointId"
      class="mb-2"
    >
      <div class="flex justify-between text-[10px] mb-0.5">
        <span :style="{ color: 'var(--text-primary)' }">
          {{ ep.method }} {{ ep.path }}
        </span>
        <span :style="{ color: barColor(ep.percentage) }">
          {{ ep.percentage }}%
        </span>
      </div>
      <div
        class="h-1 rounded-full"
        :style="{ backgroundColor: 'var(--border)' }"
      >
        <div
          class="h-full rounded-full transition-all duration-300"
          :style="{
            width: `${ep.percentage}%`,
            backgroundColor: barColor(ep.percentage),
          }"
        />
      </div>
    </div>
  </div>
</template>
