<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { TestResult } from '@/types'

const props = defineProps<{
  result: TestResult
}>()

const store = useContractStore()

const methodColors: Record<string, string> = {
  GET: '#4ade80',
  POST: '#60a5fa',
  PUT: '#f59e0b',
  DELETE: '#ef4444',
  PATCH: '#a78bfa',
}

const statusStyles: Record<string, { bg: string; color: string; label: string }> = {
  pass: { bg: 'rgba(74, 222, 128, 0.15)', color: 'var(--status-pass)', label: 'PASS' },
  fail: { bg: 'rgba(239, 68, 68, 0.15)', color: 'var(--status-fail)', label: 'FAIL' },
  warn: { bg: 'rgba(245, 158, 11, 0.15)', color: 'var(--status-warn)', label: 'WARN' },
}

function getMethod(): string {
  const parts = props.result.endpointId.split('-')
  return (parts[0] ?? '').toUpperCase()
}
</script>

<template>
  <button
    class="w-full text-left rounded-lg p-3 mb-1.5 border transition-all"
    :style="{
      backgroundColor: 'var(--bg-secondary)',
      borderColor:
        result.status === 'fail'
          ? 'rgba(239, 68, 68, 0.3)'
          : store.selectedTestId === result.id
            ? 'var(--accent)'
            : 'var(--border)',
    }"
    @click="store.selectTest(result.id)"
  >
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="text-[9px] font-bold shrink-0"
          :style="{ color: methodColors[getMethod()] ?? 'var(--text-secondary)' }"
        >
          {{ getMethod() }}
        </span>
        <span class="text-xs truncate" :style="{ color: 'var(--text-primary)' }">
          {{ result.name }}
        </span>
      </div>
      <span
        class="text-[9px] px-2 py-0.5 rounded shrink-0 ml-2"
        :style="{
          backgroundColor: statusStyles[result.status]?.bg,
          color: statusStyles[result.status]?.color,
        }"
      >
        {{ statusStyles[result.status]?.label }}
      </span>
    </div>
    <div class="text-[10px] mt-1" :style="{ color: 'var(--text-secondary)' }">
      {{ result.expectedStatus === result.actualStatus ? `${result.actualStatus} OK` : `Expected ${result.expectedStatus} · Got ${result.actualStatus}` }}
      · {{ result.duration }}ms
    </div>
  </button>
</template>
