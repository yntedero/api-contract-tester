<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useKeyboardNavigation } from '@/composables/useKeyboardNavigation'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'
import AppShell from '@/components/layout/AppShell.vue'
import SchemaEditorView from '@/components/schema/SchemaEditorView.vue'
import SchemaSlideOver from '@/components/schema/SchemaSlideOver.vue'
import LeftSidebar from '@/components/sidebar/LeftSidebar.vue'
import CenterPanel from '@/components/center/CenterPanel.vue'
import RightPanel from '@/components/right/RightPanel.vue'

useKeyboardNavigation()

const store = useContractStore()
const editorOpen = ref(false)

async function handleLoadExample() {
  await store.loadSchema(exampleSchemaYaml)
}

function handleToggleEditor() {
  editorOpen.value = !editorOpen.value
}

onMounted(() => {
  window.addEventListener('toggle-schema-editor', handleToggleEditor)
})

onUnmounted(() => {
  window.removeEventListener('toggle-schema-editor', handleToggleEditor)
})
</script>

<template>
  <!-- Full-screen editor when no schema loaded -->
  <SchemaEditorView v-if="!store.schemaLoaded" />

  <!-- Three-panel layout when schema loaded -->
  <template v-else>
    <AppShell
      @load-example="handleLoadExample"
      @edit-schema="editorOpen = true"
    >
      <template #sidebar>
        <LeftSidebar />
      </template>
      <template #center>
        <CenterPanel />
      </template>
      <template #right>
        <RightPanel />
      </template>
    </AppShell>

    <SchemaSlideOver :open="editorOpen" @close="editorOpen = false" />
  </template>
</template>
