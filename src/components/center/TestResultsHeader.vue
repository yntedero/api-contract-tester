<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { SortBy } from '@/types'

const store = useContractStore()
const sortOptions: SortBy[] = ['endpoint', 'severity', 'category']
</script>

<template>
  <div
    class="flex items-center justify-between px-4 py-2.5 border-b"
    :style="{ borderColor: 'var(--border)' }"
  >
    <div>
      <span class="text-sm font-semibold" :style="{ color: 'var(--text-primary)' }">
        Test Results
      </span>
      <span class="text-xs ml-2" :style="{ color: 'var(--text-secondary)' }">
        {{ store.filteredResults.length }} tests
      </span>
    </div>
    <div class="flex items-center gap-1 text-[9px]">
      <span :style="{ color: 'var(--text-secondary)' }">Sort:</span>
      <button
        v-for="opt in sortOptions"
        :key="opt"
        class="px-1 capitalize"
        :style="{
          color: store.sortBy === opt ? 'var(--accent)' : 'var(--text-secondary)',
        }"
        @click="store.setSortBy(opt)"
      >
        {{ opt }}
      </button>
    </div>
  </div>
</template>
