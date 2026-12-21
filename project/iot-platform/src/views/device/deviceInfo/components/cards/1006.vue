<template>
  <CapabilityCard :name="name" :item="item">
    <div class="section-label">预置位</div>
    <div v-if="!preSets.length" class="text-gray">无</div>
    <div v-for="(p, idx) in preSets" :key="idx" class="preset-item">
      <span class="preset-num">#{{ idx + 1 }}</span>
      <span>{{ p.Name || '未命名' }}</span>
      <span class="text-gray ml-auto">X{{ p.Point?.X ?? '--' }} Y{{ p.Point?.Y ?? '--' }} Z{{ p.Point?.Z ?? '--' }}</span>
    </div>

    <a-divider class="my-8" />
    <div class="prop" v-if="!cruises.length"><span class="prop-v text-gray">无巡航轨迹</span></div>
    <div v-for="(c, idx) in cruises" :key="idx" class="cruise-item">
      <div class="prop"><span class="prop-k">轨迹{{ idx + 1 }}</span><span class="prop-v">{{ c.Name || '--' }}</span></div>
      <div class="prop"><span class="prop-k">巡航方式</span><span class="prop-v">{{ cruiseTypeMap[c.CruiseType] || '--' }}</span></div>
      <div class="prop"><span class="prop-k">自动回归</span><a-tag :color="c.AutoHome === '1' ? 'success' : 'red'">{{ c.AutoHome === '1' ? '开启' : '关闭' }}</a-tag></div>
    </div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const preSets = computed(() => props.item?.Buss?.PreSets || [])
const cruises = computed(() => props.item?.Buss?.Cruises || [])
const cruiseTypeMap = { '0': '单向', '1': '往返' }
</script>

<style scoped>
.section-label { font-size: 12px; color: #909399; margin-bottom: 6px; }
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
.text-gray { font-size: 13px; color: #909399; }
.preset-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: #f5f7fa; border-radius: 4px; margin-bottom: 4px; font-size: 13px; color: #606266; }
.preset-num { font-weight: 500; color: #303133; }
.cruise-item { background: #f5f7fa; border-radius: 4px; padding: 6px 8px; margin-bottom: 6px; }
</style>
