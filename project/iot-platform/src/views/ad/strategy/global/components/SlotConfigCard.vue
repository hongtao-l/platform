<template>
  <div class="segment-config-card">
    <div class="card-header">
      <span class="card-title">{{ model.segmentName || model.segmentCode || '分群' }}</span>
      <a-button type="link" danger @click="$emit('remove')">删除分群</a-button>
    </div>

    <div class="cooldown-row">
      <span class="cooldown-label">冷却间隔</span>
      <a-input-number v-model:value="model.cooldown" :min="0" :controls="false" style="width: 120px" />
      <span class="unit-text">秒</span>
    </div>
    <div class="field-tip">0 表示不限制。同一用户命中该分群两次广告之间的最小时间间隔。</div>

    <div class="slots-wrap">
      <div v-for="(cfg, idx) in model.slots" :key="idx" class="slot-panel">
        <div class="row-head">
          <div class="slot-select-wrap">
            <a-select
              v-model:value="cfg.slotId"
              placeholder="请选择广告位"
              style="width: 100%"
              :options="slotSelectOptions"
              @change="onSlotChange(idx)"
            />
          </div>
          <a-button type="link" danger @click="removeSlot(idx)">删除</a-button>
        </div>

        <div class="source-config-wrap">
          <div class="source-tip">广告源（按App-系统-区域配置，非必填，留空则该组合不生效）</div>
          <div v-for="as in cfg.appSources" :key="as.appId" class="source-row">
            <span class="source-app-label">{{ appLabelOf(as.appId) }}</span>
            <a-select
              v-model:value="as.adId"
              placeholder="请选择广告源"
              allow-clear
              style="flex: 1"
              :disabled="!cfg.slotId"
              :options="adSourceOptionsOf(cfg, as.appId)"
            />
          </div>
        </div>

        <div class="display-switch-row">
          <span class="display-label">展示状态</span>
          <a-switch v-model:checked="cfg.displaySwitch" :checked-value="1" :un-checked-value="0" />
          <span class="display-status" :class="cfg.displaySwitch ? 'is-active' : 'is-inactive'">
            {{ cfg.displaySwitch ? '已开启' : '已关闭' }}
          </span>
        </div>

        <div v-if="cfg.displaySwitch" class="display-params">
          <div class="param-col">
            <div class="param-label">频次上限（次/小时）</div>
            <a-input-number v-model:value="cfg.frequencyLimit" :min="0" style="width: 100%" />
            <div class="param-tip">0 表示不限制</div>
          </div>
          <div class="param-col">
            <div class="param-label">展示间隔（秒）</div>
            <a-input-number v-model:value="cfg.displayInterval" :min="0" style="width: 100%" />
            <div class="param-tip">0 表示不限制</div>
          </div>
          <div class="param-col">
            <div class="param-label">刷新间隔（秒）</div>
            <a-input-number v-model:value="cfg.refreshInterval" :min="0" style="width: 100%" />
            <div class="param-tip">0 表示不限制</div>
          </div>
        </div>
      </div>

      <div class="add-slot-btn" @click="addSlot">+ 添加广告位</div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"

const props = defineProps({
  slotOptions: { type: Array, default: () => [] },
  // 已勾选的 app_platform 扁平列表：[{ appId, appName, platformLabel }]
  appPlatforms: { type: Array, default: () => [] },
  model: { type: Object, required: true },
})

defineEmits(["remove"])

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }

// 缓存：{ slotId: { appId: adId } }
// 跨 App 勾选/取消保留用户已选广告源，去掉后勾回能还原
const adIdCache = ref({})

// 广告源是否覆盖指定 appId（未带 appIds 视为覆盖全部）
function sourceCoversApp(src, appId) {
  return !Array.isArray(src.appIds) || src.appIds.includes(appId)
}

// 可选广告位：仅保留「每个已选 App 都能在该广告位下找到广告源」的广告位（多 App 取交集）
const selectableSlots = computed(() => {
  const appIds = (props.appPlatforms || []).map(p => p.appId).filter(Boolean)
  if (!appIds.length) return []
  return (props.slotOptions || []).filter(s =>
    appIds.every(appId => (s.adSources || []).some(src => sourceCoversApp(src, appId)))
  )
})

// 广告位下拉选项（a-select :options 数组，label 含类型/名称/编码）
// 已配置的广告位即使不满足当前 App 交集也保留，避免切换 App 后静默丢失已存配置
const slotSelectOptions = computed(() => {
  const ids = new Set(selectableSlots.value.map(s => s.slotId))
  for (const cfg of props.model.slots || []) {
    if (cfg.slotId) ids.add(cfg.slotId)
  }
  return (props.slotOptions || [])
    .filter(s => ids.has(s.slotId))
    .map(s => ({
      label: `${slotTypeMap[s.slotType] || '类型' + s.slotType} · ${s.slotName} (${s.slotCode})`,
      value: s.slotId,
      slot: s,
    }))
})

function makeCfg() {
  return { slotId: null, displaySwitch: 0, frequencyLimit: 0, displayInterval: 0, refreshInterval: 0, appSources: [] }
}

function addSlot() {
  const cfg = makeCfg()
  alignAppSources(cfg)
  props.model.slots.push(cfg)
}

function removeSlot(idx) {
  // 删除前清掉该 slot 对应的缓存
  const cfg = props.model.slots[idx]
  if (cfg?.slotId) delete adIdCache.value[cfg.slotId]
  if (props.model.slots.length > 1) props.model.slots.splice(idx, 1)
  else {
    const fresh = makeCfg()
    alignAppSources(fresh)
    props.model.slots.splice(idx, 1, fresh)
  }
}

function slotOf(slotId) {
  return (props.slotOptions || []).find(x => x.slotId === slotId)
}

function sourcesOfSlot(slotId) {
  const s = slotOf(slotId)
  return s?.adSources || []
}

function adSourceOptionsOf(cfg, appId) {
  const srcs = sourcesOfSlot(cfg.slotId) || []
  return srcs
    .filter(src => !Array.isArray(src.appIds) || src.appIds.includes(appId))
    .map(src => ({
      label: `${src.adTitle} (${src.adId})`,
      value: src.adId,
    }))
}

function appLabelOf(appId) {
  const p = (props.appPlatforms || []).find(x => x.appId === appId)
  if (!p) return appId
  if (p.appName && p.platformLabel) return `${p.appName}-${p.platformLabel}`
  return p.platformLabel || p.appName || appId
}

// 让 cfg.appSources 与当前勾选的 app_platform 对齐，保留已有选择并从缓存兜底
function alignAppSources(cfg) {
  const platforms = props.appPlatforms || []
  const cur = cfg.appSources || []
  const curIds = cur.map(x => x.appId).join(",")
  const wantIds = platforms.map(x => x.appId).join(",")
  if (curIds === wantIds) return

  // 先把旧值（还没丢的 appId）写入缓存
  for (const as of cur) {
    if (cfg.slotId && as.appId && as.adId) {
      adIdCache.value[cfg.slotId] ||= {}
      adIdCache.value[cfg.slotId][as.appId] = as.adId
    }
  }

  cfg.appSources = platforms.map(p => {
    // 优先从缓存取（去掉后勾回来的还原路径）
    const cached = cfg.slotId ? adIdCache.value[cfg.slotId]?.[p.appId] : null
    return { appId: p.appId, adId: cached ?? null }
  })
}

function onSlotChange(idx) {
  const cfg = props.model.slots[idx]
  // 广告位变化 → 该 slot 的缓存整体失效 + 清空已选
  if (cfg.slotId) delete adIdCache.value[cfg.slotId]
  for (const as of cfg.appSources || []) as.adId = null
}

// 持续把用户已选的 adId 写入缓存（应对跨 slot 变化的 adId 选择）
watch(
  () => props.model.slots,
  (slots) => {
    for (const cfg of slots || []) {
      if (!cfg.slotId) continue
      for (const as of cfg.appSources || []) {
        if (as.appId && as.adId) {
          adIdCache.value[cfg.slotId] ||= {}
          adIdCache.value[cfg.slotId][as.appId] = as.adId
        }
      }
    }
  },
  { deep: true }
)

// 勾选的 app_platform 变化或 model 变化时，对齐每个广告位下的 appSources 行
watch(
  [() => props.appPlatforms, () => props.model],
  () => {
    for (const cfg of props.model.slots || []) alignAppSources(cfg)
  },
  { deep: true, immediate: true }
)
</script>

<style scoped>
.segment-config-card {
  margin-bottom: 16px;
  padding: 16px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.card-title { font-size: 14px; font-weight: 600; color: #303133; }
.cooldown-row { display: flex; align-items: center; gap: 8px; }
.cooldown-label { font-size: 14px; color: #606266; }
.unit-text { font-size: 14px; color: #606266; }
.field-tip { font-size: 12px; color: #909399; margin-bottom: 12px; }
.slots-wrap { margin-top: 12px; }
.slot-panel {
  border: 1px solid #e8e8e8; border-radius: 8px; padding: 12px;
  background: #fff; margin-bottom: 12px;
}
.row-head { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
.slot-select-wrap { flex: 1; }
.source-config-wrap { margin-bottom: 12px; }
.source-tip { font-size: 12px; color: #909399; margin-bottom: 8px; }
.source-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.source-app-label { flex-shrink: 0; width: 200px; font-size: 13px; color: #606266; }
.display-switch-row { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.display-label { font-size: 14px; color: #606266; font-weight: 500; }
.display-status { font-size: 14px; }
.display-status.is-active { color: #606266; }
.display-status.is-inactive { color: #909399; }
.display-params { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
.param-col { display: flex; flex-direction: column; gap: 6px; }
.param-label { font-size: 13px; color: #606266; }
.param-tip { font-size: 12px; color: #c0c4cc; }
.add-slot-btn {
  display: flex; align-items: center; justify-content: center; height: 40px;
  border: 1px dashed #dcdfe6; border-radius: 8px; color: #606266; font-size: 14px;
  cursor: pointer; background: #fff; transition: all 0.2s;
}
.add-slot-btn:hover { border-color: #409eff; color: #409eff; }
</style>
