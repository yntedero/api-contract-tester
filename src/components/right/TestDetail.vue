<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import JsonViewer from './JsonViewer.vue'

const store = useContractStore()

const statusLabels: Record<string, string> = {
  pass: '✓ Pass',
  fail: '✗ Fail',
  warn: '⚠ Warning',
}
</script>

<template>
  <div v-if="store.selectedResult" class="p-3">
    <div class="text-sm font-semibold mb-2" :style="{ color: 'var(--text-primary)' }">
      {{ store.selectedResult.name }}
    </div>

    <div class="grid grid-cols-2 gap-2 mb-3 text-[10px]">
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Category:</span>
        <span class="ml-1 capitalize" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.category }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Status:</span>
        <span class="ml-1">{{ statusLabels[store.selectedResult.status] }}</span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Expected:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.expectedStatus }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Actual:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.actualStatus }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Duration:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.duration }}ms
        </span>
      </div>
    </div>

    <div v-if="store.selectedResult.input !== null" class="mb-3">
      <div class="text-[10px] mb-1" :style="{ color: 'var(--text-secondary)' }">
        Input Payload
      </div>
      <JsonViewer :data="store.selectedResult.input" />
    </div>

    <div v-if="store.selectedResult.validationErrors.length > 0" class="mb-3">
      <div class="text-[10px] mb-1" :style="{ color: 'var(--text-secondary)' }">
        Validation Errors
      </div>
      <div
        v-for="(err, i) in store.selectedResult.validationErrors"
        :key="i"
        class="text-[11px] mb-1 p-2 rounded"
        :style="{
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--status-fail)',
        }"
      >
        <strong>{{ err.path || '/' }}</strong>: {{ err.message }}
        <span class="opacity-60">({{ err.keyword }})</span>
      </div>
    </div>
  </div>
  <div
    v-else
    class="p-3 text-center text-xs py-8"
    :style="{ color: 'var(--text-secondary)' }"
  >
    Select a test to see details
  </div>
</template>
