<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import { useReportExport } from '@/composables/useReportExport'
import { ref } from 'vue'

const store = useContractStore()
const { generateMarkdown, copyToClipboard } = useReportExport()
const copied = ref(false)

async function handleCopyReport() {
  if (!store.coverage) return
  const md = generateMarkdown(
    store.allResults,
    store.endpoints,
    store.coverage,
  )
  const success = await copyToClipboard(md)
  if (success) {
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
}
</script>

<template>
  <footer
    class="flex items-center justify-between px-4 py-1.5 text-xs border-t"
    :style="{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border)',
      color: 'var(--text-secondary)',
    }"
  >
    <span v-if="store.schemaLoaded">
      Schema loaded · {{ store.endpoints.length }} endpoints ·
      {{ store.allTestCases.length }} tests generated
    </span>
    <span v-else>No schema loaded</span>
    <div class="flex items-center gap-3">
      <button
        v-if="store.allResults.length > 0"
        class="transition-colors"
        :style="{ color: copied ? 'var(--status-pass)' : 'var(--accent)' }"
        @click="handleCopyReport"
      >
        {{ copied ? 'Copied!' : 'Copy Report' }}
      </button>
      <span v-if="store.coverage">
        Execution: {{ store.coverage.overall.executionTime }}ms
      </span>
    </div>
  </footer>
</template>
