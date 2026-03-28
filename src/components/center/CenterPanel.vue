<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import TestResultsHeader from './TestResultsHeader.vue'
import TestResultList from './TestResultList.vue'

const store = useContractStore()
</script>

<template>
  <div class="h-full flex flex-col">
    <TestResultsHeader />

    <!-- Progress bar during test run -->
    <div
      v-if="store.isRunning"
      class="h-1"
      :style="{ backgroundColor: 'var(--border)' }"
    >
      <div
        class="h-full transition-all duration-100"
        :style="{
          width: store.progress.total > 0
            ? `${(store.progress.current / store.progress.total) * 100}%`
            : '0%',
          background: 'linear-gradient(90deg, var(--accent), #06b6d4)',
        }"
      />
    </div>

    <div class="flex-1 overflow-y-auto">
      <TestResultList />
    </div>
  </div>
</template>
