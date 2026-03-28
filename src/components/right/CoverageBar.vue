<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div v-if="store.coverage" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Overall Coverage
    </div>
    <div
      class="h-2 rounded-full overflow-hidden"
      :style="{ backgroundColor: 'var(--border)' }"
    >
      <div class="flex h-full">
        <div
          :style="{
            width: `${(store.coverage.overall.passed / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            background: 'linear-gradient(90deg, var(--accent), #06b6d4)',
          }"
        />
        <div
          :style="{
            width: `${(store.coverage.overall.failed / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            backgroundColor: 'var(--status-fail)',
          }"
        />
        <div
          :style="{
            width: `${(store.coverage.overall.warnings / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            backgroundColor: 'var(--status-warn)',
          }"
        />
      </div>
    </div>
  </div>
</template>
