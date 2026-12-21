<template>
  <CapabilityCard :name="name" :item="item">
    <div v-if="!fields.length" class="text-gray">--</div>
    <div v-for="(val, key) in fields" :key="key" class="prop">
      <span class="prop-k">{{ key }}</span>
      <span class="prop-v">{{ val }}</span>
    </div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const fields = computed(() => {
  const buss = props.item?.Buss
  if (!buss || typeof buss !== 'object') return buss != null ? { '值': String(buss) } : {}
  const out = {}
  for (const [k, v] of Object.entries(buss)) {
    if (Array.isArray(v) && v.length === 0) continue
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [sk, sv] of Object.entries(v)) out[`${k}.${sk}`] = sv ?? '--'
      continue
    }
    out[k] = Array.isArray(v) ? `[${v.length}项]` : (v ?? '--')
  }
  return out
})
</script>

<style scoped>
.prop { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; margin-bottom: 3px; }
.prop-k { min-width: 56px; color: #909399; font-size: 12px; flex-shrink: 0; }
.prop-v { color: #303133; word-break: break-all; }
.text-gray { font-size: 13px; color: #909399; }
</style>
