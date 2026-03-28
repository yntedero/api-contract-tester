<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'
import { useContractStore } from '@/stores/contractStore'

const emit = defineEmits<{
  loadExample: []
  editSchema: []
}>()

const store = useContractStore()
const { theme, toggle: toggleTheme } = useTheme()
</script>

<template>
  <header
    class="flex items-center justify-between px-4 py-2 border-b"
    :style="{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }"
  >
    <div class="flex items-center gap-3">
      <span class="font-bold text-sm" :style="{ color: 'var(--accent)' }">
        API Contract Tester
      </span>
    </div>
    <div class="flex items-center gap-2">
      <button
        v-if="store.schemaLoaded"
        class="px-3 py-1.5 text-xs rounded-md transition-colors"
        :style="{
          backgroundColor: 'var(--accent-muted)',
          color: 'var(--accent)',
        }"
        @click="emit('editSchema')"
      >
        Edit Schema
      </button>
      <button
        class="px-3 py-1.5 text-xs rounded-md transition-colors"
        :style="{
          backgroundColor: 'var(--accent-muted)',
          color: 'var(--accent)',
        }"
        @click="emit('loadExample')"
      >
        Load Example
      </button>
      <button
        v-if="store.schemaLoaded"
        class="px-3 py-1.5 text-xs rounded-md text-white transition-colors"
        :style="{ backgroundColor: 'var(--accent)' }"
        :disabled="store.isRunning"
        @click="store.runAllTests()"
      >
        {{ store.isRunning ? 'Running...' : 'Run All Tests' }}
      </button>
      <button
        class="w-8 h-8 flex items-center justify-center rounded-full transition-colors"
        :style="{ backgroundColor: 'var(--bg-secondary)' }"
        :title="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
        @click="toggleTheme"
      >
        <span :style="{ color: 'var(--text-secondary)' }">
          {{ theme === 'dark' ? '☀️' : '🌙' }}
        </span>
      </button>
    </div>
  </header>
</template>
