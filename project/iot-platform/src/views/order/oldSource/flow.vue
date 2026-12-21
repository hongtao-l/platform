<template>
  <component :is="activeComponent" />
</template>

<script setup>
import { useAppStore } from '@/stores/app.js'
import EnterpriseFlow from '@/views/order/old/flow/index.vue'
import ManageFlow from '@/views/order/old_manage/flow/index.vue'

const app = useAppStore()
const activeComponent = computed(() => app.isPlatform ? ManageFlow : EnterpriseFlow)
</script>
