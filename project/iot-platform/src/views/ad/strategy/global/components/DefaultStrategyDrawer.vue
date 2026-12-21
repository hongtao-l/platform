<template>
  <a-drawer
    v-model:open="visible"
    title="默认策略"
    width="900"
    :closable="false"
    :mask-closable="false"
    :keyboard="false"
    destroy-on-hidden
  >
    <a-spin :spinning="loading">
      <a-result
        v-if="loadError"
        status="error"
        title="默认策略加载失败"
        sub-title="请检查网络后重试"
      >
        <template #extra>
          <a-button type="primary" @click="load">重试</a-button>
        </template>
      </a-result>

      <template v-else>
        <a-tabs v-model:activeKey="activeTab" :items="tabItems" @change="onTabChange" />

        <div class="section">
          <div class="section-title">投放App <span class="required">*</span></div>
          <AppCascadeSelect
            :key="activeTab"
            ref="cascadeRef"
            :options="appOptions[activeTab] || []"
            :model-value="currentForm.appScope"
            :platform-type="activeTab"
            :show-platform-filter="false"
            @update:model-value="onAppsChange"
          />
        </div>

        <div class="section">
          <div class="section-head">
            <span class="section-title">广告位配置</span>
          </div>

          <a-empty
            v-if="!currentForm.slotConfigs.length"
            description="暂无广告位，点击下方「+ 添加广告位」"
            :image="Empty.PRESENTED_IMAGE_SIMPLE"
          />

          <div v-for="(slot, si) in currentForm.slotConfigs" :key="si" class="slot-card">
            <div class="slot-head">
              <div class="slot-select-wrap">
                <a-select
                  v-model:value="slot.slotId"
                  placeholder="请选择广告位"
                  style="width: 100%"
                  :options="slotSelectOptions(si)"
                  :disabled="!hasSelectedApps"
                  @change="onSlotChange(si)"
                />
              </div>
              <a-button type="link" danger class="p-0" @click="removeSlot(si)">删除</a-button>
            </div>

            <div class="display-row">
              <span class="field-label">展示</span>
              <a-select
                v-model:value="slot.displaySwitch"
                style="width: 90px"
                :options="displaySwitchOptions"
                @change="markDirty"
              />
              <span class="field-label">最大次数</span>
              <a-input-number v-model:value="slot.frequencyLimit" :min="0" style="width: 100px" @change="markDirty" />
              <span class="field-label">展示间隔</span>
              <a-input-number v-model:value="slot.displayInterval" :min="0" style="width: 100px" @change="markDirty" />
              <span class="unit-text">秒</span>
              <span class="field-label">刷新间隔</span>
              <a-input-number v-model:value="slot.refreshInterval" :min="0" style="width: 100px" @change="markDirty" />
              <span class="unit-text">秒</span>
            </div>

            <div class="source-tip">广告源（按App-系统-区域配置；配置了版本区间时必须选择默认广告源）</div>
            <div v-for="(as, ai) in slot.appSources" :key="as.appId" class="source-item">
              <div class="source-row">
                <span class="source-app-label">{{ appLabel(activeTab, as.appId) }}</span>
                <a-select
                  v-model:value="as.adId"
                  placeholder="请选择广告源"
                  allow-clear
                  style="flex: 1"
                  :disabled="!slot.slotId"
                  :options="adSourceOptionsOf(slot, as.appId)"
                  @change="markDirty"
                />
                <a-button type="link" class="p-0" @click="toggleVersions(si, ai, as)">
                  绑定版本{{ (as.versions || []).length ? `(${as.versions.length})` : '' }} {{ isVersionOpen(si, ai) ? '收起' : '展开' }}
                </a-button>
              </div>
              <div v-if="isVersionOpen(si, ai)" class="version-panel">
                <div class="version-tip">
                  版本区间为闭区间；命中某条区间时使用该区间配置的广告源，全部未命中时回落上方默认广告源。
                </div>
                <div v-for="(row, vi) in as.versions" :key="vi" class="version-row">
                  <span class="row-index">{{ vi + 1 }}</span>
                  <a-input v-model:value="row.versionStart" placeholder="开始版本 如 1.0.0" style="width: 130px" @change="markDirty" />
                  <span class="range-sep">~</span>
                  <a-input v-model:value="row.versionEnd" placeholder="结束版本 如 1.2.9" style="width: 130px" @change="markDirty" />
                  <a-select
                    v-model:value="row.adId"
                    placeholder="请选择广告源"
                    allow-clear
                    style="flex: 1"
                    :options="adSourceOptionsOf(slot, as.appId)"
                    @change="markDirty"
                  />
                  <a-button type="link" danger class="p-0" @click="removeVersionRow(as, vi)">删除</a-button>
                </div>
                <div v-if="!(as.versions || []).length" class="version-empty">暂未配置版本区间，该App全部版本使用默认广告源</div>
                <a-button type="dashed" block class="add-version-btn" @click="addVersionRow(as)">+ 添加版本区间</a-button>
              </div>
            </div>
          </div>

          <a-button type="dashed" block class="add-slot-btn" :disabled="!hasSelectedApps" @click="addSlot">
            + 添加广告位
          </a-button>
          <div v-if="!hasSelectedApps" class="add-slot-tip">请先勾选投放App</div>
        </div>
      </template>
    </a-spin>

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="handleClose">取消</a-button>
        <a-button type="primary" :loading="saving" :disabled="loading || loadError" @click="save">保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { computed, reactive, ref } from "vue"
import { App, Empty } from "antdv-next"
import AppCascadeSelect from "./AppCascadeSelect.vue"
import {
  getAdDefaultStrategy,
  saveAdDefaultStrategy,
  getAdStrategyAppOptions,
  getAdStrategySlotOptions,
} from "@/api/ad/strategy.js"

const { message, modal } = App.useApp()

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }
const displaySwitchOptions = [
  { label: "开", value: 1 },
  { label: "关", value: 0 },
]

const visible = ref(false)
const loading = ref(false)
const loadError = ref(false)
const saving = ref(false)
const dirty = ref(false)
const activeTab = ref(1)
const cascadeRef = ref(null)
const slotOptions = ref([])
const appOptions = reactive({ 1: [], 2: [] })
const forms = reactive({ 1: createEmptyForm(1), 2: createEmptyForm(2) })

function createEmptyForm(platformType) {
  return { platformType, appScope: [], slotConfigs: [] }
}

function platformName(pt) {
  return pt === 1 ? "iOS" : "Android"
}

function leafIds(scope) {
  const out = []
  for (const item of scope || []) {
    for (const id of item.appIds || []) {
      if (id) out.push(id)
    }
  }
  return out
}

const currentForm = computed(() => forms[activeTab.value])

const tabItems = computed(() =>
  [1, 2].map((pt) => {
    const count = leafIds(forms[pt].appScope).length
    return { key: pt, label: count ? `${platformName(pt)}（${count} 个 App）` : platformName(pt) }
  })
)

const hasSelectedApps = computed(() => leafIds(currentForm.value.appScope).length > 0)

// 单个广告位面板的可选广告位：排除其他面板已选，且每个已选 App 都有可用广告源
// 当前面板已选中的广告位始终保留，避免 App 变化后静默丢失
function slotSelectOptions(slotIdx) {
  const appIds = leafIds(currentForm.value.appScope)
  if (!appIds.length) return []
  const cur = currentForm.value.slotConfigs[slotIdx]
  const usedByOthers = new Set(
    (currentForm.value.slotConfigs || [])
      .filter((_, i) => i !== slotIdx)
      .map((s) => s.slotId)
      .filter(Boolean)
  )
  return (slotOptions.value || [])
    .filter((o) => !usedByOthers.has(o.slotId))
    .filter(
      (o) =>
        o.slotId === cur?.slotId ||
        appIds.every((appId) =>
          (o.adSources || []).some((src) => !Array.isArray(src.appIds) || src.appIds.includes(appId))
        )
    )
    .map((o) => ({ label: slotLabel(o), value: o.slotId }))
}function markDirty() {
  dirty.value = true
}

function slotLabel(slot) {
  return `${slotTypeMap[slot.slotType] || `类型${slot.slotType}`}-${slot.slotName} (${slot.slotCode})`
}

function appLabel(pt, appId) {
  for (const o of appOptions[pt] || []) {
    for (const p of o.platforms || []) {
      if (p.appId !== appId) continue
      return o.appName ? `${o.appName}-${p.label}` : p.label
    }
  }
  return appId
}

function slotOptionOf(slot) {
  return (slotOptions.value || []).find((o) => o.slotId === slot.slotId)
}

function adSourceOptionsOf(slot, appId) {
  const opt = slotOptionOf(slot)
  return (opt?.adSources || [])
    .filter((s) => !Array.isArray(s.appIds) || s.appIds.includes(appId))
    .map((s) => ({ label: `${s.adTitle}（${s.adPlatform}）`, value: s.adId }))
}

// --- 加载 ---

function buildForm(pt, cfg) {
  const slots = (cfg?.slotConfigs || []).map((sc) => {
    const opt = (slotOptions.value || []).find((o) => o.slotCode === sc.slotId)
    return {
      slotId: opt ? opt.slotId : null,
      slotCode: sc.slotId,
      slotType: sc.slotType,
      slotName: sc.slotName,
      displaySwitch: sc.displaySwitch ?? 1,
      frequencyLimit: sc.frequencyLimit ?? 0,
      displayInterval: sc.displayInterval ?? 0,
      refreshInterval: sc.refreshInterval ?? 0,
      appSources: (sc.appSources || []).map((as) => ({
        appId: as.appId,
        adId: as.adId || null,
        versions: (as.versions || []).map((v) => ({
          versionStart: v.versionStart,
          versionEnd: v.versionEnd,
          adId: v.adId,
        })),
      })),
    }
  })
  return {
    platformType: pt,
    appScope: (cfg?.appScope || []).map((x) => ({
      appCode: x.appCode,
      appName: x.appName,
      appIds: [...(x.appIds || [])],
    })),
    slotConfigs: slots,
  }
}

async function load() {
  loading.value = true
  loadError.value = false
  try {
    const [detailRes, opt1, opt2, slotRes] = await Promise.all([
      getAdDefaultStrategy(),
      getAdStrategyAppOptions({ platformType: 1 }),
      getAdStrategyAppOptions({ platformType: 2 }),
      getAdStrategySlotOptions({}),
    ])
    slotOptions.value = slotRes.data || []
    appOptions[1] = opt1.data || []
    appOptions[2] = opt2.data || []

    const configs = detailRes.data?.configs || []
    for (const pt of [1, 2]) {
      const cfg = configs.find((c) => c.platformType === pt)
      forms[pt] = buildForm(pt, cfg)
    }
    activeTab.value = 1
    autoExpandVersions(1)
    dirty.value = false
  } catch (e) {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function open() {
  visible.value = true
  load()
}

// --- App 选择 ---

function countVersionsOf(appIds) {
  let cnt = 0
  for (const slot of currentForm.value.slotConfigs || []) {
    for (const as of slot.appSources || []) {
      if (appIds.includes(as.appId)) cnt += (as.versions || []).length
    }
  }
  return cnt
}

function confirmBox(content, title = "提示") {
  return new Promise((resolve) => {
    modal.confirm({
      title,
      content,
      okText: "确定",
      cancelText: "取消",
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
}

async function onAppsChange(scope) {
  const oldIds = leafIds(currentForm.value.appScope)
  const newIds = leafIds(scope)
  const removed = oldIds.filter((id) => !newIds.includes(id))

  if (removed.length) {
    const versionCount = countVersionsOf(removed)
    if (versionCount > 0) {
      const ok = await confirmBox(`该App下已配置 ${versionCount} 条版本区间，取消后会一并清除`)
      if (!ok) {
        cascadeRef.value?.setSelection(currentForm.value.appScope)
        return
      }
    }
  }

  currentForm.value.appScope = scope
  syncAppSources()
  markDirty()
}

// 让每个广告位的 appSources 与当前勾选的 App 对齐，保留已有配置
function syncAppSources() {
  const ids = leafIds(currentForm.value.appScope)
  for (const slot of currentForm.value.slotConfigs || []) {
    const map = new Map((slot.appSources || []).map((as) => [as.appId, as]))
    slot.appSources = ids.map((id) => map.get(id) || { appId: id, adId: null, versions: [] })
  }
}

// --- 广告位 ---

function addSlot() {
  currentForm.value.slotConfigs.push({
    slotId: null,
    slotCode: "",
    slotType: null,
    slotName: "",
    displaySwitch: 1,
    frequencyLimit: 0,
    displayInterval: 0,
    refreshInterval: 0,
    appSources: leafIds(currentForm.value.appScope).map((id) => ({ appId: id, adId: null, versions: [] })),
  })
  markDirty()
}

// 切换广告位后，原广告源与版本区间全部失效，需重置
function onSlotChange(slotIdx) {
  const slot = currentForm.value.slotConfigs[slotIdx]
  const opt = (slotOptions.value || []).find((o) => o.slotId === slot.slotId)
  slot.slotCode = opt?.slotCode || ""
  slot.slotType = opt?.slotType || null
  slot.slotName = opt?.slotName || ""
  for (const as of slot.appSources || []) {
    as.adId = null
    as.versions = []
  }
  versionOpenKeys.value = []
  markDirty()
}

function removeSlot(idx) {
  currentForm.value.slotConfigs.splice(idx, 1)
  versionOpenKeys.value = []
  markDirty()
}

// --- 绑定版本 ---

// 已展开的版本面板集合（key = 广告位下标:App下标），允许同时展开多个
const versionOpenKeys = ref([])

// 进入某平台时，把已配置版本区间的面板直接展开，省去用户逐个点击
function autoExpandVersions(pt) {
  const keys = []
  ;(forms[pt]?.slotConfigs || []).forEach((slot, si) => {
    ;(slot.appSources || []).forEach((as, ai) => {
      if ((as.versions || []).length) keys.push(`${si}:${ai}`)
    })
  })
  versionOpenKeys.value = keys
}

function onTabChange(pt) {
  autoExpandVersions(pt)
}

function isVersionOpen(slotIdx, sourceIdx) {
  return versionOpenKeys.value.includes(`${slotIdx}:${sourceIdx}`)
}

function toggleVersions(slotIdx, sourceIdx, appSource) {
  const key = `${slotIdx}:${sourceIdx}`
  if (versionOpenKeys.value.includes(key)) {
    versionOpenKeys.value = versionOpenKeys.value.filter((k) => k !== key)
    return
  }
  if (!Array.isArray(appSource.versions)) appSource.versions = []
  versionOpenKeys.value = [...versionOpenKeys.value, key]
}

function addVersionRow(appSource) {
  if (!Array.isArray(appSource.versions)) appSource.versions = []
  appSource.versions.push({ versionStart: "", versionEnd: "", adId: "" })
  markDirty()
}

function removeVersionRow(appSource, idx) {
  appSource.versions.splice(idx, 1)
  markDirty()
}

const VERSION_PATTERN = /^\d{1,4}(\.\d{1,4}){0,3}$/

/** 点分版本号比较（缺失段按 0），返回 -1 / 0 / 1 */
function compareVersionStr(a, b) {
  const as = String(a).split(".")
  const bs = String(b).split(".")
  const n = Math.max(as.length, bs.length)
  for (let i = 0; i < n; i++) {
    const x = i < as.length ? Number(as[i]) : 0
    const y = i < bs.length ? Number(bs[i]) : 0
    if (x < y) return -1
    if (x > y) return 1
  }
  return 0
}

/** 校验版本区间列表，返回 { valid: true } 或 { valid: false, message } */
function validateVersionRows(rows) {
  const list = (rows || []).map((r) => ({
    versionStart: String(r?.versionStart ?? "").trim(),
    versionEnd: String(r?.versionEnd ?? "").trim(),
    adId: r?.adId || "",
  }))

  for (const r of list) {
    if (!r.versionStart || !r.versionEnd) return { valid: false, message: "请填写版本号" }
    if (!VERSION_PATTERN.test(r.versionStart) || !VERSION_PATTERN.test(r.versionEnd)) {
      return { valid: false, message: "版本号格式不正确，示例：1.0.0" }
    }
    if (compareVersionStr(r.versionStart, r.versionEnd) > 0) {
      return { valid: false, message: "开始版本不能大于结束版本" }
    }
    if (!r.adId) return { valid: false, message: "请选择该版本区间的广告源" }
  }

  list.sort((a, b) => compareVersionStr(a.versionStart, b.versionStart))
  for (let i = 1; i < list.length; i++) {
    if (compareVersionStr(list[i].versionStart, list[i - 1].versionEnd) <= 0) {
      return { valid: false, message: `与第 ${i} 条版本区间重叠` }
    }
  }
  return { valid: true }
}

// --- 保存 ---

function validateForm(pt) {
  const form = forms[pt]
  const ids = leafIds(form.appScope)
  if (!ids.length) return null // 空平台按「清空」处理
  if (!form.slotConfigs.length) return `${platformName(pt)}：请至少配置一个广告位`

  for (const slot of form.slotConfigs) {
    if (!slot.slotId) return `${platformName(pt)}：请选择广告位`
    if ([slot.frequencyLimit, slot.displayInterval, slot.refreshInterval].some((v) => Number(v) < 0)) {
      return `${platformName(pt)}：展示参数不能小于0`
    }
    for (const as of slot.appSources || []) {
      if ((as.versions || []).length && !as.adId) {
        return `${platformName(pt)}：${appLabel(pt, as.appId)} 配置了版本区间时必须选择默认广告源`
      }
      const vr = validateVersionRows(as.versions)
      if (!vr.valid) {
        return `${platformName(pt)}：${appLabel(pt, as.appId)} ${vr.message}`
      }
    }
  }
  return null
}

function toPayload(form) {
  const empty = !leafIds(form.appScope).length
  return {
    platformType: form.platformType,
    appScope: empty ? [] : form.appScope,
    slotConfigs: empty
      ? []
      : form.slotConfigs.map((slot) => ({
          slotId: slot.slotId,
          displaySwitch: slot.displaySwitch ?? 1,
          frequencyLimit: Number(slot.frequencyLimit) || 0,
          displayInterval: Number(slot.displayInterval) || 0,
          refreshInterval: Number(slot.refreshInterval) || 0,
          appSources: (slot.appSources || []).map((as) => ({
            appId: as.appId,
            adId: as.adId || "",
            versions: (as.versions || []).map((v) => ({
              versionStart: v.versionStart,
              versionEnd: v.versionEnd,
              adId: v.adId,
            })),
          })),
        })),
  }
}

async function save() {
  for (const pt of [1, 2]) {
    const err = validateForm(pt)
    if (err) {
      message.error(err)
      return
    }
  }

  for (const pt of [1, 2]) {
    if (!leafIds(forms[pt].appScope).length) {
      const ok = await confirmBox(`${platformName(pt)} 平台未选择任何App，保存后将清空该平台默认策略，是否继续？`)
      if (!ok) return
    }
  }

  saving.value = true
  try {
    const res = await saveAdDefaultStrategy({ configs: [1, 2].map((pt) => toPayload(forms[pt])) })
    if (res.code !== 0 && res.code !== 200) return
    message.success("保存成功")
    dirty.value = false
    visible.value = false
  } finally {
    saving.value = false
  }
}

async function handleClose() {
  if (dirty.value) {
    const ok = await confirmBox("配置未保存，确定关闭？")
    if (!ok) return
  }
  visible.value = false
}

defineExpose({ open })
</script>

<style scoped>
.section {
  margin-bottom: 20px;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}
.required {
  color: #f56c6c;
}
.slot-card {
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 12px;
  background: #fff;
  margin-bottom: 12px;
}
.slot-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.slot-select-wrap {
  /* 固定宽度：避免空值与选中后文案长度不同导致下拉框宽度跳动 */
  width: 480px;
  max-width: 100%;
  flex-shrink: 0;
}
.add-slot-btn {
  height: 40px;
  border-radius: 8px;
  color: #606266;
}
.add-slot-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
}
.display-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px dashed #ebeef5;
}
.field-label {
  font-size: 13px;
  color: #606266;
}
.unit-text {
  font-size: 13px;
  color: #909399;
}
.source-tip {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}
.source-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.source-app-label {
  flex-shrink: 0;
  width: 220px;
  font-size: 13px;
  color: #606266;
}
.version-panel {
  margin: 0 0 12px 232px;
  padding: 12px;
  background: #f8f8f8;
  border: 1px solid #ececec;
  border-radius: 6px;
}
.version-tip {
  font-size: 12px;
  color: #909399;
  margin-bottom: 10px;
}
.version-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.row-index {
  width: 18px;
  flex-shrink: 0;
  font-size: 13px;
  color: #909399;
  text-align: right;
}
.range-sep {
  color: #909399;
}
.version-empty {
  font-size: 12px;
  color: #c0c4cc;
  margin-bottom: 10px;
}
.add-version-btn {
  margin-top: 2px;
}
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
.p-0 {
  padding: 0;
}
</style>
