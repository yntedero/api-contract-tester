<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="flex gap-1 px-3 py-2 border-b" :style="{ borderColor: 'var(--border)' }">
    <button
      class="px-3 py-1 text-[10px] rounded transition-colors"
      :style="{
        backgroundColor: store.rightPanelTab === 'dashboard' ? 'var(--accent)' : 'var(--bg-surface)',
        color: store.rightPanelTab === 'dashboard' ? 'white' : 'var(--text-secondary)',
      }"
      @click="store.setRightPanelTab('dashboard')"
    >
      Dashboard
    </button>
    <button
      class="px-3 py-1 text-[10px] rounded transition-colors"
      :style="{
        backgroundColor: store.rightPanelTab === 'detail' ? 'var(--accent)' : 'var(--bg-surface)',
        color: store.rightPanelTab === 'detail' ? 'white' : 'var(--text-secondary)',
      }"
      @click="store.setRightPanelTab('detail')"
    >
      Detail
    </button>
  </div>
</template>
