<script setup lang="ts">
import { ref, watch } from 'vue'
import CodeEditor from './CodeEditor.vue'
import { useContractStore } from '@/stores/contractStore'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useContractStore()
const editorContent = ref(store.rawSchema)
const isLoading = ref(false)

watch(
  () => props.open,
  (val) => {
    if (val) editorContent.value = store.rawSchema
  },
)

async function handleReparse() {
  isLoading.value = true
  await store.loadSchema(editorContent.value)
  isLoading.value = false
  if (!store.parseError) emit('close')
}
</script>

<template>
  <Transition name="slide">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex"
    >
      <div
        class="w-[600px] max-w-full h-full flex flex-col border-r"
        :style="{
          backgroundColor: 'var(--bg-primary)',
          borderColor: 'var(--border)',
        }"
      >
        <div
          class="flex items-center justify-between px-4 py-3 border-b"
          :style="{ borderColor: 'var(--border)' }"
        >
          <span class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
            Edit Schema
          </span>
          <button
            class="text-xs px-2 py-1 rounded"
            :style="{ color: 'var(--text-secondary)' }"
            @click="emit('close')"
          >
            ✕ Close
          </button>
        </div>

        <div class="flex-1 overflow-hidden">
          <CodeEditor v-model="editorContent" />
        </div>

        <div
          v-if="store.parseError"
          class="px-4 py-2 text-xs"
          :style="{ color: 'var(--status-fail)' }"
        >
          {{ store.parseError }}
        </div>

        <div class="px-4 py-3 border-t" :style="{ borderColor: 'var(--border)' }">
          <button
            class="w-full px-4 py-2 text-sm rounded-lg text-white"
            :style="{ backgroundColor: 'var(--accent)' }"
            :disabled="isLoading"
            @click="handleReparse"
          >
            {{ isLoading ? 'Parsing...' : 'Re-parse Schema' }}
          </button>
        </div>
      </div>

      <div class="flex-1 bg-black/50" @click="emit('close')" />
    </div>
  </Transition>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: all 200ms ease;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
}
.slide-enter-from > div:first-child,
.slide-leave-to > div:first-child {
  transform: translateX(-100%);
}
</style>
