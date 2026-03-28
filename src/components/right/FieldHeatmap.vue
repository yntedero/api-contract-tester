<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const cellColors: Record<string, string> = {
  pass: 'var(--status-pass)',
  fail: 'var(--status-fail)',
  untested: 'var(--border)',
}
</script>

<template>
  <div v-if="store.coverage && store.coverage.fieldHeatmap.fields.length > 0">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Field Coverage
    </div>
    <div class="overflow-x-auto">
      <div class="inline-grid gap-0.5" :style="{ gridTemplateColumns: `auto repeat(${store.coverage.fieldHeatmap.fields.length}, 1fr)` }">
        <!-- Header row -->
        <div />
        <div
          v-for="field in store.coverage.fieldHeatmap.fields"
          :key="field"
          class="text-[8px] truncate px-1 -rotate-45 origin-bottom-left h-12 flex items-end"
          :style="{ color: 'var(--text-secondary)' }"
          :title="field"
        >
          {{ field }}
        </div>
        <!-- Data rows -->
        <template
          v-for="(epId, rowIdx) in store.coverage.fieldHeatmap.endpoints"
          :key="epId"
        >
          <div class="text-[8px] truncate pr-2 flex items-center" :style="{ color: 'var(--text-secondary)' }">
            {{ epId }}
          </div>
          <div
            v-for="(status, colIdx) in store.coverage.fieldHeatmap.cells[rowIdx]"
            :key="colIdx"
            class="w-5 h-5 rounded-sm"
            :style="{ backgroundColor: cellColors[status ?? 'untested'] }"
            :title="`${store.coverage.fieldHeatmap.fields[colIdx]}: ${status}`"
          />
        </template>
      </div>
    </div>
  </div>
</template>
