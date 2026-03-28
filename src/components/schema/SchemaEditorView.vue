<script setup lang="ts">
import { ref } from 'vue'
import CodeEditor from './CodeEditor.vue'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

const store = useContractStore()
const editorContent = ref('')
const isLoading = ref(false)

async function handleParse() {
  if (!editorContent.value.trim()) return
  isLoading.value = true
  await store.loadSchema(editorContent.value)
  isLoading.value = false
}

function loadExample() {
  editorContent.value = exampleSchemaYaml
}
</script>

<template>
  <div
    class="h-screen flex flex-col items-center justify-center p-8"
    :style="{ backgroundColor: 'var(--bg-primary)' }"
  >
    <div class="w-full max-w-4xl flex flex-col gap-4">
      <div class="text-center mb-4">
        <h1 class="text-2xl font-bold mb-2" :style="{ color: 'var(--accent)' }">
          API Contract Tester
        </h1>
        <p :style="{ color: 'var(--text-secondary)' }">
          Paste an OpenAPI 3.0 schema (JSON or YAML) to generate and run contract tests
        </p>
      </div>

      <div
        class="rounded-lg overflow-hidden border"
        :style="{ borderColor: 'var(--border)', height: '400px' }"
      >
        <CodeEditor v-model="editorContent" />
      </div>

      <div
        v-if="store.parseError"
        class="rounded-lg p-3 text-sm"
        :style="{
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--status-fail)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
        }"
      >
        {{ store.parseError }}
      </div>

      <div class="flex gap-3 justify-center">
        <button
          class="px-4 py-2 text-sm rounded-lg transition-colors"
          :style="{
            backgroundColor: 'var(--accent-muted)',
            color: 'var(--accent)',
          }"
          @click="loadExample"
        >
          Load Example Schema
        </button>
        <button
          class="px-4 py-2 text-sm rounded-lg text-white transition-colors"
          :style="{ backgroundColor: 'var(--accent)' }"
          :disabled="isLoading || !editorContent.trim()"
          @click="handleParse"
        >
          {{ isLoading ? 'Parsing...' : 'Parse & Analyze' }}
        </button>
      </div>
    </div>
  </div>
</template>
