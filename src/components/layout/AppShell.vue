<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import TopBar from './TopBar.vue'
import BottomBar from './BottomBar.vue'

defineEmits<{
  loadExample: []
  editSchema: []
}>()

const isMobile = ref(false)
const activeTab = ref<'endpoints' | 'tests' | 'dashboard'>('tests')
const sidebarCollapsed = ref(false)

function checkBreakpoint() {
  isMobile.value = window.innerWidth < 768
  if (window.innerWidth >= 768) {
    sidebarCollapsed.value = window.innerWidth < 1024
  }
}

onMounted(() => {
  checkBreakpoint()
  window.addEventListener('resize', checkBreakpoint)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkBreakpoint)
})
</script>

<template>
  <div class="h-screen flex flex-col" :style="{ backgroundColor: 'var(--bg-primary)' }">
    <TopBar
      @load-example="$emit('loadExample')"
      @edit-schema="$emit('editSchema')"
    />

    <!-- Progress bar -->
    <slot name="progress" />

    <!-- Mobile tabs -->
    <div
      v-if="isMobile"
      class="flex border-b"
      :style="{ borderColor: 'var(--border)' }"
    >
      <button
        v-for="tab in (['endpoints', 'tests', 'dashboard'] as const)"
        :key="tab"
        class="flex-1 py-2 text-xs text-center capitalize transition-colors"
        :style="{
          color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
          borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
        }"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </div>

    <!-- Desktop layout -->
    <div v-if="!isMobile" class="flex flex-1 overflow-hidden">
      <aside
        class="border-r overflow-y-auto transition-all duration-200"
        :style="{
          width: sidebarCollapsed ? '0px' : '240px',
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border)',
        }"
      >
        <slot name="sidebar" />
      </aside>

      <main class="flex-1 overflow-y-auto min-w-0">
        <slot name="center" />
      </main>

      <aside
        class="border-l overflow-y-auto w-[300px]"
        :style="{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border)',
        }"
      >
        <slot name="right" />
      </aside>
    </div>

    <!-- Mobile layout -->
    <div v-else class="flex-1 overflow-y-auto">
      <slot v-if="activeTab === 'endpoints'" name="sidebar" />
      <slot v-if="activeTab === 'tests'" name="center" />
      <slot v-if="activeTab === 'dashboard'" name="right" />
    </div>

    <BottomBar />
  </div>
</template>
