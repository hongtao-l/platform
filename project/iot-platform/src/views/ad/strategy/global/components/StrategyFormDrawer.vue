<template>
  <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑策略' : '新建策略'" :size="820" destroy-on-hidden :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :label-col="{ flex: '110px' }">
      <a-form-item label="策略名称" required>
        <a-input v-model:value="form.strategyName" placeholder="请输入策略名称" :maxlength="30" />
      </a-form-item>

      <a-form-item label="投放App" required>
        <div class="app-scope-wrap">
          <AppCascadeSelect
            ref="cascadeRef"
            :options="appOptions"
            :model-value="form.appScope"
            :platform-type="platformType"
            @update:model-value="form.appScope = $event"
            @update:platform-type="onPlatformTypeChange"
          />
          <a-alert type="info" show-icon class="mt-8" :closable="false"
            title="请先选择平台类型，再勾选该类型下的 App。勾选的每个 App（系统-区域）会在每个广告位下生成一行广告源配置。" />
          <div v-if="submitAttempted && (!form.appScope || form.appScope.length === 0)" class="field-error-tip">请至少选择一个App</div>
        </div>
      </a-form-item>

      <a-divider title-placement="left">广告配置</a-divider>

      <div class="ad-config-panel">
        <div class="segment-select-section">
          <div class="segment-select-head">
            <span class="segment-label">用户分群</span>
            <a-select
              v-model:value="selectedSegments"
              mode="multiple"
              placeholder="请选择用户分群"
              style="flex: 1"
              :disabled="!form.appScope || form.appScope.length === 0"
              :options="segmentSelectOptions"
              :max-tag-count="4"
            >
              <template #optionRender="{ option }">
                <div class="segment-option">
                  <span>{{ option.data.label }}</span>
                  <span v-if="option.data.occupied" class="occupied-tag">已占用</span>
                </div>
              </template>
            </a-select>
          </div>
          <div class="segment-tips">
            <span>广告配置为全局一份，所有已选 App 统一生效</span>
            <span class="tips-sep">·</span>
            <span>每个分群可独立配置广告位组与冷却间隔</span>
            <span class="tips-sep">·</span>
            <span>每个广告位下按 App（系统-区域）分别选择广告源，可留空</span>
            <span class="tips-sep">·</span>
            <span>已被其他策略配置的分群不可选</span>
          </div>
          <div v-if="submitAttempted && segmentGroups.length === 0" class="field-error-tip">请至少选择一个分群</div>
        </div>

        <SlotConfigCard
          v-for="(g, gi) in segmentGroups"
          :key="g.segmentCode"
          :slot-options="slotOptions"
          :app-platforms="flatAppPlatforms"
          :model="g"
          @remove="removeSegmentByCode(g.segmentCode)"
        />
      </div>
    </a-form>

    <template #footer>
      <a-space>
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from "vue"
import { App } from "antdv-next"
import { createAdStrategy, updateAdStrategy, getAdStrategyDetail, getAdStrategyAppOptions, getAdStrategySlotOptions, getAdStrategySegmentOptions } from "@/api/ad/strategy.js"
import AppCascadeSelect from "./AppCascadeSelect.vue"
import SlotConfigCard from "./SlotConfigCard.vue"

const emit = defineEmits(["success"])

const { message } = App.useApp()

const drawerVisible = ref(false)
const submitLoading = ref(false)
const submitAttempted = ref(false)
const editId = ref(null)
const editStrategyId = ref("")
const isEdit = computed(() => !!editId.value)

const appOptions = ref([])
const cascadeRef = ref(null)

const platformType = ref(null)

// 编辑初始快照：平台类型 + 后端返回的 App 勾选与分群广告配置，切回原平台类型时恢复
const editSnapshot = ref(null)
// 恢复快照过程中跳过 appScope 变化带来的清空副作用
const restoringSnapshot = ref(false)

// 全局（按勾选 appIds 交集）广告位选项与分群选项
const slotOptions = ref([])
const segmentOptions = ref([])

const form = reactive({
  strategyName: "",
  appScope: [],
})

// 已勾选的分群编码列表（多选下拉），驱动下方广告配置卡片
const selectedSegments = ref([])

// 分群广告配置：[{ segmentCode, segmentName, cooldown, slots }]，与 selectedSegments 一一对应
const segmentGroups = ref([])

// 分群多选下拉选项（含占用态 disabled + 自定义渲染）
const segmentSelectOptions = computed(() =>
  (segmentOptions.value || []).map(seg => ({
    label: `${seg.name} (${seg.code})`,
    value: seg.code,
    disabled: seg.occupied,
    occupied: seg.occupied,
  }))
)

function makeCfg() {
  return { slotId: null, displaySwitch: 0, frequencyLimit: 0, displayInterval: 0, refreshInterval: 0, appSources: [] }
}

// 收集当前勾选的全部 appid（跨 appCode）
function collectAppIds() {
  const ids = []
  for (const item of form.appScope || []) {
    for (const appId of item.appIds || []) {
      if (appId) ids.push(appId)
    }
  }
  return ids
}

// 已勾选 app_platform 扁平列表，供广告源按 app 分行展示
const flatAppPlatforms = computed(() => {
  const list = []
  for (const item of form.appScope || []) {
    const appName = item.appName || ""
    for (const appId of item.appIds || []) {
      if (!appId) continue
      const opt = (appOptions.value || []).find(o => o.platforms?.some(p => p.appId === appId))
      const plat = opt?.platforms?.find(p => p.appId === appId)
      list.push({ appId, appName, platformLabel: plat?.label || "" })
    }
  }
  return list
})

function onPlatformTypeChange(val) {
  const originalPlatformType = editSnapshot.value?.platformType
  platformType.value = val

  // 编辑场景：从其他平台切回原平台类型，用缓存快照恢复勾选与广告配置
  if (originalPlatformType != null && val != null && Number(val) === Number(originalPlatformType)) {
    restoreEditSnapshot()
    return
  }

  // 切换平台类型时，清空分群配置（广告位/分群选项需按新 appIds 重新加载）
  selectedSegments.value = []
  segmentGroups.value = []
  slotOptions.value = []
  segmentOptions.value = []
  loadAppOptions()
}

// 恢复编辑初始快照（App 勾选 + 分群广告配置 + 选项）
async function restoreEditSnapshot() {
  const snap = editSnapshot.value
  if (!snap) return

  restoringSnapshot.value = true
  try {
    await loadAppOptions()

    form.appScope = JSON.parse(JSON.stringify(snap.appScope))
    await nextTick()
    cascadeRef.value?.setSelection(form.appScope)

    slotOptions.value = JSON.parse(JSON.stringify(snap.slotOptions))
    segmentOptions.value = JSON.parse(JSON.stringify(snap.segmentOptions))
    segmentGroups.value = JSON.parse(JSON.stringify(snap.segmentGroups))
    selectedSegments.value = segmentGroups.value.map(g => g.segmentCode)
  } finally {
    restoringSnapshot.value = false
  }
}

async function loadAppOptions() {
  try {
    const params = {}
    if (platformType.value) params.platformType = platformType.value
    const res = await getAdStrategyAppOptions(params)
    appOptions.value = res?.data || []
  } catch { appOptions.value = [] }
}

async function loadSlotAndSegmentOptions() {
  const appIds = collectAppIds()
  if (!appIds.length) {
    slotOptions.value = []
    segmentOptions.value = []
    return
  }
  try {
    const res = await getAdStrategySlotOptions({ appIds })
    slotOptions.value = res?.data || []
  } catch { slotOptions.value = [] }
  try {
    const res = await getAdStrategySegmentOptions({ appIds, excludeStrategyId: editStrategyId.value || undefined })
    segmentOptions.value = res?.data || []
  } catch { segmentOptions.value = [] }
}

// 根据勾选的分群编码，自动同步下方广告配置卡片（新增/移除）
function syncSegmentGroups(codes) {
  const codeSet = new Set(codes || [])
  // 移除被取消勾选的分群
  segmentGroups.value = segmentGroups.value.filter(g => codeSet.has(g.segmentCode))
  // 新增勾选的分群
  const existing = new Set(segmentGroups.value.map(g => g.segmentCode))
  for (const code of codeSet) {
    if (existing.has(code)) continue
    const seg = segmentOptions.value.find(s => s.code === code)
    segmentGroups.value.push({
      segmentCode: code,
      segmentName: seg?.name || "",
      cooldown: 0,
      slots: [makeCfg()],
    })
  }
}

watch(selectedSegments, (codes) => syncSegmentGroups(codes))

function removeSegmentByCode(code) {
  selectedSegments.value = selectedSegments.value.filter(c => c !== code)
}

function cardTitle(g) {
  return g.segmentName || g.segmentCode || "分群"
}

watch(() => form.appScope, () => {
  // 恢复缓存快照时由 restoreEditSnapshot 统一处理，跳过此处的副作用
  if (restoringSnapshot.value) return
  // 切换 App 后广告位/分群选项按新 appIds 重新加载；保留已配置的广告内容，避免多勾选 App 时清空
  loadSlotAndSegmentOptions()
}, { deep: true })

function resetFormValues() {
  form.strategyName = ""
  form.appScope = []
  platformType.value = null
  editSnapshot.value = null
  restoringSnapshot.value = false
  selectedSegments.value = []
  segmentGroups.value = []
  slotOptions.value = []
  segmentOptions.value = []
  editStrategyId.value = ""
  submitAttempted.value = false
}

async function open(row) {
  editId.value = row?.id || null
  resetFormValues()
  editStrategyId.value = row?.strategyId || ""
  await loadAppOptions()

  if (!row?.id) {
    await nextTick()
    drawerVisible.value = true
    return
  }

  try {
    const res = await getAdStrategyDetail({ id: row.id })
    const d = res?.data
    if (d) {
      form.strategyName = d.strategyName || ""

      // app_scope 快照
      const scope = d.appScope || []
      form.appScope = scope.map(item => ({
        appCode: item.appCode,
        appName: item.appName,
        appIds: item.appIds || [],
      }))

      // 根据 appScope 推导 platformType（app_scope 内所有 appid 同属一个 platformType）
      if (form.appScope.length) {
        const firstAppId = form.appScope[0].appIds?.[0]
        const opt = (appOptions.value || []).find(o => o.platforms?.some(p => p.appId === firstAppId))
        const plat = opt?.platforms?.find(p => p.appId === firstAppId)
        platformType.value = plat?.platformType ?? null
        if (platformType.value) await loadAppOptions()
      }

      // 按 appIds 加载广告位/分群选项
      await loadSlotAndSegmentOptions()

      // 回填分群广告配置（分群维度 + per-app 广告源）
      const detailGroups = d.slotConfigs || []
      const rebuilt = []
      for (const dg of detailGroups) {
        const slots = (dg.slots || []).map(sc => {
          const slot = slotOptions.value.find(s => s.slotCode === sc.slotId)
          return {
            slotId: slot ? slot.slotId : null,
            displaySwitch: sc.displaySwitch ?? 0,
            frequencyLimit: sc.frequencyLimit || 0,
            displayInterval: sc.displayInterval || 0,
            refreshInterval: sc.refreshInterval || 0,
            appSources: (sc.appSources || []).map(as => ({ appId: as.appId, adId: as.adId || null })),
          }
        })
        rebuilt.push({
          segmentCode: dg.segmentCode,
          segmentName: dg.segmentName,
          cooldown: dg.cooldown || 0,
          slots: slots.length ? slots : [makeCfg()],
        })
      }
      if (rebuilt.length) {
        // 先填卡片，再回填勾选，watch 触发时不会重复新增
        segmentGroups.value = rebuilt
        selectedSegments.value = rebuilt.map(g => g.segmentCode)
      }

      // 缓存编辑初始快照，供切换平台类型后切回原平台时恢复真实数据
      editSnapshot.value = {
        platformType: platformType.value,
        appScope: JSON.parse(JSON.stringify(form.appScope)),
        slotOptions: JSON.parse(JSON.stringify(slotOptions.value)),
        segmentOptions: JSON.parse(JSON.stringify(segmentOptions.value)),
        segmentGroups: JSON.parse(JSON.stringify(segmentGroups.value)),
      }
    }
  } catch {
    message.error("加载策略详情失败")
  }

  await nextTick()
  cascadeRef.value?.setSelection(form.appScope)
  drawerVisible.value = true
}

async function handleSubmit() {
  submitAttempted.value = true
  if (!form.strategyName) { message.warning("请输入策略名称"); return }
  if (!form.appScope || form.appScope.length === 0) { message.warning("请至少选择一个App"); return }
  if (!segmentGroups.value.length) { message.warning("请至少选择一个分群"); return }
  for (const g of segmentGroups.value) {
    if (!g.segmentCode) { message.warning(`请为「${cardTitle(g)}」选择分群`); return }
    if (!g.slots.length || !g.slots.some(s => s.slotId)) { message.warning(`请为「${cardTitle(g)}」至少配置一个广告位`); return }
    for (const s of g.slots) {
      if (!s.slotId) { message.warning(`请为「${cardTitle(g)}」完善广告位`); return }
      if (s.displaySwitch && (s.frequencyLimit == null || s.frequencyLimit === "" || s.displayInterval == null || s.displayInterval === "" || s.refreshInterval == null || s.refreshInterval === "")) {
        message.warning("已开启展示的广告位，频次上限、展示间隔、刷新间隔不能为空"); return
      }
    }
  }

  const slotConfigs = segmentGroups.value.map(g => ({
    segmentCode: g.segmentCode,
    segmentName: g.segmentName,
    cooldown: g.cooldown || 0,
    slots: g.slots.map(s => ({
      slotId: s.slotId,
      displaySwitch: s.displaySwitch ?? 0,
      frequencyLimit: s.frequencyLimit || 0,
      displayInterval: s.displayInterval || 0,
      refreshInterval: s.refreshInterval || 0,
      appSources: (s.appSources || []).map(as => ({
        appId: as.appId,
        adId: as.adId || "",
      })),
    })),
  }))

  submitLoading.value = true
  try {
    const data = {
      strategyName: form.strategyName,
      appScope: form.appScope.map(item => ({
        appCode: item.appCode,
        appName: item.appName,
        appIds: item.appIds,
      })),
      slotConfigs,
    }
    let res
    if (isEdit.value) {
      res = await updateAdStrategy({ id: editId.value, ...data })
    } else {
      res = await createAdStrategy(data)
    }
    if (res.code !== 0 && res.code !== 200) return
    message.success(isEdit.value ? "更新成功" : "创建成功")
    drawerVisible.value = false
    emit("success")
  } catch (e) { /* 拦截器已弹错误 */ } finally { submitLoading.value = false }
}

defineExpose({ open })
</script>

<style scoped>
.field-tip { font-size: 12px; color: #909399; margin-left: 12px; }
.unit-text { font-size: 14px; color: #606266; margin-left: 8px; }
.field-error-tip { font-size: 12px; color: #f56c6c; margin-top: 4px; }
.app-scope-wrap { width: 100%; }
.ad-config-panel { padding: 16px; background: #fafafa; border: 1px solid #ebeef5; border-radius: 8px; }
.segment-select-section { margin-bottom: 16px; }
.segment-select-head { display: flex; align-items: center; gap: 12px; }
.segment-label { font-size: 14px; color: #606266; flex-shrink: 0; }
.segment-option { display: inline-flex; align-items: center; }
.segment-tips { margin-top: 8px; font-size: 12px; color: #909399; white-space: nowrap; }
.tips-sep { margin: 0 8px; color: #c0c4cc; }
.occupied-tag { color: #f56c6c; font-size: 12px; margin-left: 8px; }
.mt-8 { margin-top: 8px; }
</style>
