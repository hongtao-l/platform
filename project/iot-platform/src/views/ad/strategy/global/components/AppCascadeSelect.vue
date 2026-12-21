<template>
  <div class="app-cascade-select">
    <div v-if="showPlatformFilter" class="platform-filter">
      <span class="filter-label">平台类型</span>
      <a-select
        v-model:value="localPlatformType"
        placeholder="请选择平台类型"
        allow-clear
        style="width: 220px"
        :options="platformOptions"
        @change="onPlatformChange"
      />
    </div>
    <div class="cascade-toolbar">
      <a-button type="link" @click="selectAll">全选</a-button>
      <a-button type="link" @click="clearAll">清空</a-button>
    </div>
    <a-empty v-if="platformType == null" description="请先选择平台类型" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
    <a-tree
      v-else
      ref="treeRef"
      :tree-data="treeData"
      checkable
      :field-names="{ key: 'key', title: 'title', children: 'children' }"
      :checked-keys="checkedKeys"
      :expanded-keys="expandedKeys"
      @check="onCheck"
      @expand="onExpand"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue"
import { Empty } from "antdv-next"
import { platformTypeKV } from "@/views/applicationService/merchant/enmu.js"

const props = defineProps({
  options: { type: Array, default: () => [] },
  modelValue: { type: Array, default: () => [] },
  platformType: { type: Number, default: null },
  // 是否展示组件内部的平台类型下拉；默认策略由抽屉页签固定平台时传 false
  showPlatformFilter: { type: Boolean, default: true },
})
const emit = defineEmits(["update:modelValue", "update:platformType"])

const treeRef = ref(null)

// 平台类型下拉选项（enmu 的 KV 值转字符串 → Number 保持与后端一致）
const platformOptions = computed(() =>
  Object.keys(platformTypeKV || {}).map(k => ({ label: platformTypeKV[k], value: Number(k) }))
)

const localPlatformType = computed({
  get: () => props.platformType,
  set: (v) => emit("update:platformType", v),
})

// 受控勾选/展开（antdv-next tree 异步数据下 default-expand-all 仅初始化生效，需受控 expandedKeys）
const checkedKeys = ref([])
const expandedKeys = ref([])

function onPlatformChange() {
  // 切换平台类型后，已勾选的 App 清空（不同平台类型的 appid 不可混选）
  emit("update:modelValue", [])
  checkedKeys.value = []
}

const treeData = computed(() =>
  (props.options || []).map(o => ({
    key: `app:${o.appCode}`,
    title: o.appName ? `${o.appName} (${o.appCode})` : o.appCode,
    children: (o.platforms || []).map(p => ({
      key: `appid:${p.appId}`,
      title: p.label,
    })),
  }))
)

// appId → { appCode, appName }
const appIdAppMap = computed(() => {
  const m = {}
  for (const o of props.options || []) {
    for (const p of o.platforms || []) {
      m[p.appId] = { appCode: o.appCode, appName: o.appName }
    }
  }
  return m
})

function onCheck(keys) {
  checkedKeys.value = Array.isArray(keys) ? keys : (keys?.checked || [])
  const byApp = {}
  for (const key of checkedKeys.value) {
    if (!String(key).startsWith("appid:")) continue
    const appId = String(key).replace("appid:", "")
    const meta = appIdAppMap.value[appId]
    if (!meta) continue
    if (!byApp[meta.appCode]) {
      byApp[meta.appCode] = { appCode: meta.appCode, appName: meta.appName, appIds: [] }
    }
    byApp[meta.appCode].appIds.push(appId)
  }
  emit("update:modelValue", Object.values(byApp))
}

function onExpand(keys) {
  expandedKeys.value = keys || []
}

function collectLeafKeys(items) {
  const keys = []
  for (const it of items || []) {
    for (const appId of it.appIds || []) {
      keys.push(`appid:${appId}`)
    }
  }
  return keys
}

// 展开已勾选叶子节点所属的应用节点，便于编辑回显时一眼看到勾选位置
function expandAppNodes(items) {
  const appKeys = []
  for (const it of items || []) {
    if (it.appIds && it.appIds.length) appKeys.push(`app:${it.appCode}`)
  }
  const merged = Array.from(new Set([...expandedKeys.value, ...appKeys]))
  if (merged.length !== expandedKeys.value.length) expandedKeys.value = merged
}

async function setSelection(items) {
  checkedKeys.value = collectLeafKeys(items)
  expandAppNodes(items)
}

function selectAll() {
  checkedKeys.value = Object.keys(appIdAppMap.value).map(appId => `appid:${appId}`)
  onCheck(checkedKeys.value)
}

function clearAll() {
  checkedKeys.value = []
  onCheck([])
}

// 组件挂载时回显外部 modelValue（修复 destroy-on-close 下首次挂载未回显的问题）
onMounted(() => {
  if (props.modelValue && props.modelValue.length) {
    setSelection(props.modelValue)
  }
})

// 外部 modelValue 变化时回显勾选（编辑回显）
watch(() => props.modelValue, (val) => {
  setSelection(val || [])
}, { deep: true })

defineExpose({ setSelection, selectAll, clearAll })
</script>

<style scoped>
.platform-filter {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.filter-label { font-size: 14px; color: #606266; }
.cascade-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}
.app-cascade-select {
  width: 100%;
}
</style>
