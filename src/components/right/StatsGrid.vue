<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const stats = [
  { key: 'passed', color: 'var(--status-pass)' },
  { key: 'failed', color: 'var(--status-fail)' },
  { key: 'warnings', color: 'var(--status-warn)' },
  { key: 'coverage', color: 'var(--accent)', suffix: '%' },
] as const
</script>

<template>
  <div v-if="store.coverage" class="grid grid-cols-2 gap-2 mb-4">
    <div
      v-for="stat in stats"
      :key="stat.key"
      class="rounded-lg p-3 text-center"
      :style="{ backgroundColor: 'var(--bg-primary)' }"
    >
      <div class="text-xl font-bold" :style="{ color: stat.color }">
        {{ store.coverage.overall[stat.key] }}{{ 'suffix' in stat ? stat.suffix : '' }}
      </div>
      <div class="text-[9px] capitalize" :style="{ color: 'var(--text-secondary)' }">
        {{ stat.key }}
      </div>
    </div>
  </div>
</template>
