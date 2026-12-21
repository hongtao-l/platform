<template>
  <a-spin :spinning="loading" description="加载中...">
    <div class="device-config">
      <a-result v-if="loadError && !loading" status="error" title="加载失败" :sub-title="loadError">
        <template #extra><a-button type="primary" @click="refreshAll">
          <template #icon><ReloadOutlined /></template>
          重新加载
        </a-button></template>
      </a-result>

      <template v-if="!loading && !loadError">
        <div class="topbar">
          <span class="topbar-time">设备ID：{{ config?.DID || '--' }}</span>
          <a-space>
            <a-button :loading="refreshing" size="small" @click="refreshAll">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
            <a-button size="small" @click="openRawConfig">
              <template #icon><EyeOutlined /></template>
              查看配置
            </a-button>
          </a-space>
        </div>

        <a-alert v-if="isOffline" type="warning" title="设备离线，以下为最后上报数据" show-icon :closable="false" class="mb-16" />

        <!-- ═══ 运行状态 ═══ -->
        <SectionBlock title="运行状态" :items="runStatusItems">
          <template v-for="item in runStatusItems" :key="item.id">
            <a-col :xs="12" :sm="8" :md="6" class="mb-12">
              <SdCardCard v-if="item.id === 'sdCard'" :license="license" :is-offline="isOffline" :buss-item="item.raw?.Buss" />
              <NetworkCard v-else-if="item.id === 'network'" :license="license" :is-offline="isOffline" />
              <component v-else :is="getCard(item.id)" :name="item.name" :item="item.raw" />
            </a-col>
          </template>
        </SectionBlock>

        <!-- ═══ 灯光管理 ═══ -->
        <SectionBlock v-if="vis.light" title="灯光管理" :items="lightItems">
          <a-col v-for="item in lightItems" :key="item.id" :xs="12" :sm="8" :md="6" class="mb-12">
            <component :is="getCard(item.id)" :name="item.name" :item="item.raw" />
          </a-col>
        </SectionBlock>

        <!-- ═══ 智能检测 ═══ -->
        <SectionBlock v-if="vis.detection" title="智能检测" :items="detectionItems">
          <a-col v-for="item in detectionItems" :key="item.id" :xs="12" :sm="8" :md="6" class="mb-12">
            <component :is="getCard(item.id)" :name="item.name" :item="item.raw" />
          </a-col>
        </SectionBlock>

        <!-- ═══ 外设 ═══ -->
        <SectionBlock v-if="vis.peripheral" title="外设" :items="peripheralItems">
          <a-col v-for="item in peripheralItems" :key="item.id" :xs="12" :sm="8" :md="6" class="mb-12">
            <component :is="getCard(item.id)" :name="item.name" :item="item.raw" />
          </a-col>
        </SectionBlock>
      </template>

      <configJsonModal v-model:visible="jsonVisible" :json-data="rawJson || {}" />
    </div>
  </a-spin>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ReloadOutlined, EyeOutlined } from '@antdv-next/icons'
import { useRoute } from 'vue-router'
import configJsonModal from './configJsonModal.vue'
import SectionBlock from './SectionBlock.vue'
import SdCardCard from './SdCardCard.vue'
import NetworkCard from './NetworkCard.vue'
import { getDeviceConfig, getDeviceRawConfig } from '@/api/device/deviceShadow.js'
import { CAPABILITY_IDS as IDS, CAPABILITY_NAME_MAP } from '../constants.js'

const route = useRoute()
const license = computed(() => route.query.license || route.query.did || '')

const loading = ref(true); const refreshing = ref(false); const loadError = ref('')
const jsonVisible = ref(false); const rawJson = ref(null)
const config = ref(null)

const cardModules = import.meta.glob('./cards/*.vue', { eager: true })
function getCard(type) { return cardModules[`./cards/${type}.vue`]?.default || cardModules['./cards/default.vue']?.default }

const isOffline = computed(() => config.value?.OnlineStatus === 2)
const cfg = computed(() => config.value?.DeviceConfig || {})
const vis = computed(() => {
  // 前端自行计算 sectionVisibility（基于 SupportFlag + OpenFlag）
  const check = (m) => m && Object.values(m).some(v => v.SupportFlag === '1' && v.OpenFlag === '1')
  return {
    light: check(cfg.value.Lighting),
    detection: check(cfg.value.Detection),
    peripheral: check(cfg.value.Peripheral),
  }
})

// ── 4 个固定分组 ──
function pick(capIds) {
  if (!cfg.value) return []
  const d = cfg.value
  const list = []
  for (const id of capIds) {
    if (id === IDS.SD_CARD) { const r = d.RunningStatus?.[id]; list.push({ id: 'sdCard', name: 'SD卡', raw: r }); continue }
    if (id === IDS.NETWORK) { list.push({ id: 'network', name: '网络' }); continue }
    const raw = d.RunningStatus?.[id] || d.Lighting?.[id] || d.Detection?.[id] || d.Peripheral?.[id]
    if (raw) list.push({ id, name: CAPABILITY_NAME_MAP[id] || id, raw })
  }
  return list
}

const runStatusIds = [IDS.NETWORK, IDS.SD_CARD, IDS.BATTERY, IDS.WORK_MODE, IDS.CLOUD_CAPTURE, IDS.EVENT_RECORD, IDS.LOCAL_CAPTURE, IDS.AUDIO, IDS.SPEAKER, IDS.TWO_WAY_VIDEO, IDS.WEBRTC, IDS.UPGRADE, IDS.LOG]
const lightIds = [IDS.WHITE_LIGHT, IDS.INFRARED_LIGHT, IDS.ALARM_LIGHT]
const detectionIds = [IDS.ONE_KEY_CALL, IDS.GESTURE_CALL]
const peripheralIds = [IDS.LENS, IDS.PTZ]

const runStatusItems = computed(() => pick(runStatusIds))
const lightItems = computed(() => pick(lightIds))
const detectionItems = computed(() => pick(detectionIds))
const peripheralItems = computed(() => pick(peripheralIds))

// ── 数据 ──
async function loadConfig() {
  if (!license.value) { loading.value = false; loadError.value = '缺少License'; return }
  loading.value = true; loadError.value = ''
  try { const r = await getDeviceConfig(license.value); r.code === 0 ? config.value = r.data.data || r.data : loadError.value = r.msg || '失败' }
  catch (e) { loadError.value = e.message || '网络错误' } finally { loading.value = false }
}
async function refreshAll() { refreshing.value = true; await loadConfig(); refreshing.value = false }
async function openRawConfig() { jsonVisible.value = true; rawJson.value = null; try { const r = await getDeviceRawConfig(license.value); if (r.code === 0) rawJson.value = r.data } catch { /* */ } }
onMounted(loadConfig)
</script>

<style scoped>
.device-config { min-height: 200px; }
.topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; padding: 10px 16px; background: #fafbfc; border-radius: 10px; border: 1px solid #e8eaed; }
.topbar-time { font-size: 13px; color: #6b7280; font-weight: 500; }
.prop { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; margin-bottom: 3px; }
.prop-k { min-width: 48px; color: #909399; font-size: 12px; flex-shrink: 0; }
.mono { font-family: Consolas, monospace; font-size: 12px; word-break: break-all; }
.text-error { font-size: 13px; color: #f56c6c; }
.text-warning { font-size: 13px; color: #e6a23c; }
</style>
