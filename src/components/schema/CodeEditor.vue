<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { json } from '@codemirror/lang-json'
import { yaml } from '@codemirror/lang-yaml'
import { EditorView } from '@codemirror/view'
import type { Extension } from '@codemirror/state'
import { useSchemaParser } from '@/composables/useSchemaParser'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const parser = useSchemaParser()

const darkTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#0d1321',
      color: '#e2e8f0',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#2563eb',
    },
    '.cm-cursor': {
      borderLeftColor: '#2563eb',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(37, 99, 235, 0.08)',
    },
    '.cm-gutters': {
      backgroundColor: '#0a0f1a',
      color: '#475569',
      borderRight: '1px solid #1e293b',
    },
    '.cm-lineNumbers .cm-gutterElement': {
      padding: '0 8px',
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(37, 99, 235, 0.3)',
    },
    '.cm-focused .cm-selectionBackground': {
      backgroundColor: 'rgba(37, 99, 235, 0.3)',
    },
    '.cm-matchingBracket': {
      backgroundColor: 'rgba(37, 99, 235, 0.3)',
    },
  },
  { dark: true },
)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const extensions = shallowRef<Extension[]>([darkTheme as any])

watch(
  () => props.modelValue,
  (val) => {
    const format = parser.detectFormat(val || '{}')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extensions.value = [darkTheme as any, format === 'json' ? json() : yaml()]
  },
  { immediate: true },
)

function handleUpdate(value: string) {
  emit('update:modelValue', value)
}
</script>

<template>
  <Codemirror
    :model-value="modelValue"
    :extensions="extensions"
    :style="{
      height: '100%',
      fontSize: '13px',
    }"
    @update:model-value="handleUpdate"
  />
</template>
