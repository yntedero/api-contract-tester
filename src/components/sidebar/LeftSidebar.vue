<script setup lang="ts">
import EndpointSearch from './EndpointSearch.vue'
import StatusFilters from './StatusFilters.vue'
import EndpointTree from './EndpointTree.vue'
</script>

<template>
  <div class="h-full flex flex-col">
    <EndpointSearch />
    <StatusFilters />
    <div class="flex-1 overflow-y-auto border-t" :style="{ borderColor: 'var(--border)' }">
      <EndpointTree />
    </div>
  </div>
</template>
