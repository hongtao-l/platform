<template>
  <component :is="activeComponent" />
</template>

<script setup>
import { useAppStore } from '@/stores/app.js'
import EnterpriseAdded from '@/views/order/old/added/index.vue'
import ManageAdded from '@/views/order/old_manage/added/index.vue'

const app = useAppStore()
const activeComponent = computed(() => app.isPlatform ? ManageAdded : EnterpriseAdded)
</script>
