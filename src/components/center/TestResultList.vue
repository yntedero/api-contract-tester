<script setup lang="ts">
import { computed } from 'vue'
import { useContractStore } from '@/stores/contractStore'
import TestResultCard from './TestResultCard.vue'
import type { TestResult } from '@/types'

const store = useContractStore()

const groupedResults = computed<Array<{ label: string; results: TestResult[] }>>(() => {
  const results = store.filteredResults
  if (store.sortBy === 'category') {
    const groups = new Map<string, TestResult[]>()
    for (const r of results) {
      const existing = groups.get(r.category) ?? []
      existing.push(r)
      groups.set(r.category, existing)
    }
    return [...groups.entries()].map(([label, results]) => ({
      label: label.toUpperCase(),
      results,
    }))
  }
  if (store.sortBy === 'severity') {
    const fail = results.filter((r) => r.status === 'fail')
    const warn = results.filter((r) => r.status === 'warn')
    const pass = results.filter((r) => r.status === 'pass')
    const groups: Array<{ label: string; results: TestResult[] }> = []
    if (fail.length > 0) groups.push({ label: 'FAILURES', results: fail })
    if (warn.length > 0) groups.push({ label: 'WARNINGS', results: warn })
    if (pass.length > 0) groups.push({ label: 'PASSED', results: pass })
    return groups
  }
  // Default: group by endpoint
  const groups = new Map<string, TestResult[]>()
  for (const r of results) {
    const existing = groups.get(r.endpointId) ?? []
    existing.push(r)
    groups.set(r.endpointId, existing)
  }
  return [...groups.entries()].map(([label, results]) => ({
    label: label.toUpperCase(),
    results,
  }))
})
</script>

<template>
  <div class="px-4 py-2">
    <div v-if="store.filteredResults.length === 0" class="text-center py-8 text-xs" :style="{ color: 'var(--text-secondary)' }">
      <template v-if="store.allResults.length === 0">
        Run tests to see results here
      </template>
      <template v-else>
        No results match current filters
      </template>
    </div>
    <div v-for="group in groupedResults" :key="group.label" class="mb-4">
      <div
        class="text-[9px] tracking-widest uppercase mb-2"
        :style="{ color: 'var(--text-secondary)' }"
      >
        {{ group.label }}
      </div>
      <TestResultCard
        v-for="result in group.results"
        :key="result.id"
        :result="result"
      />
    </div>
  </div>
</template>
