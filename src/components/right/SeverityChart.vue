<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const categoryLabels: Record<string, string> = {
  happy: 'Happy Path',
  negative: 'Negative',
  composition: 'Composition',
}
</script>

<template>
  <div v-if="store.coverage && store.coverage.severityChart.length > 0" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Severity by Category
    </div>
    <div v-for="cat in store.coverage.severityChart" :key="cat.category" class="mb-2">
      <div class="flex justify-between text-[10px] mb-0.5">
        <span :style="{ color: 'var(--text-primary)' }">
          {{ categoryLabels[cat.category] ?? cat.category }}
        </span>
        <span :style="{ color: 'var(--text-secondary)' }">
          {{ cat.passed + cat.failed + cat.warnings }}
        </span>
      </div>
      <div
        class="flex h-1.5 rounded-full overflow-hidden"
        :style="{ backgroundColor: 'var(--border)' }"
      >
        <div
          v-if="cat.passed > 0"
          :style="{
            width: `${(cat.passed / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-pass)',
          }"
        />
        <div
          v-if="cat.failed > 0"
          :style="{
            width: `${(cat.failed / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-fail)',
          }"
        />
        <div
          v-if="cat.warnings > 0"
          :style="{
            width: `${(cat.warnings / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-warn)',
          }"
        />
      </div>
    </div>
  </div>
</template>
