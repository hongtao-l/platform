<template>
  <a-drawer
    v-model:open="visible"
    title="关联能力"
    :size="1020"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="transfer-page">
      <div class="tip-bar">
        <span class="tip-tag">标准能力</span>
        <span class="tip-text">选择能力项将连带关联其下的全部参数</span>
      </div>

      <div class="transfer-body">
        <section class="panel">
          <header class="panel-header">
            <span class="panel-title">可选能力</span>
          </header>
          <div class="panel-search">
            <a-input v-model:value="keyword" placeholder="搜索能力名称或标识" allow-clear />
          </div>
          <div class="panel-body">
            <a-spin :spinning="loading">
              <div v-for="module in filteredModules" :key="module.moduleId" class="module-block">
              <div class="module-title" @click="toggleModulePanel(module.moduleId)">
                <span class="chevron" :class="{ collapsed: !isExpanded(module.moduleId) }" />
                <a-checkbox
                  :checked="isModuleChecked(module)"
                  :indeterminate="isModuleIndeterminate(module)"
                  @click.stop
                  @change="e => toggleModule(module, e.target.checked)"
                />
                <span class="module-name">
                  {{ module.moduleName }}
                  <span v-if="module.moduleIdentifier" class="module-identifier">({{ module.moduleIdentifier }})</span>
                </span>
                <span class="module-count">{{ module.capabilities.length }} 个能力</span>
              </div>
              <div v-show="isExpanded(module.moduleId)" class="items">
                <div
                  v-for="cap in module.capabilities"
                  :key="cap.id"
                  class="item"
                  @click="toggleCheck(cap.id)"
                >
                  <a-checkbox
                    :checked="checkedIds.includes(cap.id)"
                    @click.stop
                    @change="e => toggleCheck(cap.id, e.target.checked)"
                  />
                  <div class="item-main">
                    <div class="item-line">
                      <CapabilityTypeTag :type="cap.capabilityType" />
                      <span class="item-name">{{ cap.capabilityName }}</span>
                      <span class="item-params">{{ cap.paramCount || 0 }} 个参数</span>
                    </div>
                    <code class="item-identifier">{{ cap.identifier }}</code>
                  </div>
                </div>
              </div>
            </div>
            <a-empty v-if="!filteredModules.length" description="暂无可关联能力" />
            </a-spin>
          </div>
        </section>

        <div class="transfer-actions">
          <a-button :disabled="!checkedIds.length" @click="moveRight">›</a-button>
          <a-button :disabled="!checkedRightIds.length" @click="moveLeft">‹</a-button>
        </div>

        <section class="panel">
          <header class="panel-header">
            <span class="panel-title">待关联</span>
            <span class="panel-count">{{ selectedIds.length }} 项</span>
          </header>
          <div class="panel-body">
            <div
              v-for="item in selectedItems"
              :key="item.id"
              class="item"
              @click="toggleRightCheck(item.id)"
            >
              <a-checkbox
                :checked="checkedRightIds.includes(item.id)"
                @click.stop
                @change="e => toggleRightCheck(item.id, e.target.checked)"
              />
              <div class="item-main">
                <div class="item-line">
                  <CapabilityTypeTag :type="item.capabilityType" />
                  <span class="item-name">{{ item.capabilityName }}</span>
                  <span class="item-params">{{ item.paramCount || 0 }} 个参数</span>
                </div>
                <code class="item-identifier">{{ item.identifier }}</code>
              </div>
            </div>
            <a-empty v-if="!selectedItems.length" description="请从左侧勾选能力后点击 → 添加" />
          </div>
        </section>
      </div>
    </div>

    <template #footer>
      <a-space class="flex justify-end">
        <a-button @click="visible = false">取消</a-button>
        <a-button type="primary" :disabled="!selectedIds.length" @click="handleConfirm">
          关联（{{ selectedIds.length }}）
        </a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { v4AvailableCapabilities } from '@/api/thingModelV4'
import CapabilityTypeTag from './CapabilityTypeTag.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  categoryId: { type: [Number, String], default: 0 }
})
const emit = defineEmits(['update:open', 'confirm'])
const { message } = App.useApp()

const visible = ref(false)
const loading = ref(false)
const keyword = ref('')
const modules = ref([])
// 左侧勾选、右侧勾选、已移入右侧
const checkedIds = ref([])
const checkedRightIds = ref([])
const selectedIds = ref([])
const collapsedModuleIds = ref([])

const allCapabilities = computed(() => {
  const map = new Map()
  modules.value.forEach(module => {
    module.capabilities.forEach(cap => {
      map.set(cap.id, { ...cap, moduleName: module.moduleName })
    })
  })
  return map
})

const selectedItems = computed(() => selectedIds.value.map(id => allCapabilities.value.get(id)).filter(Boolean))

// 左侧只展示未移入右侧的能力项
const filteredModules = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return modules.value
    .map(module => ({
      ...module,
      capabilities: module.capabilities.filter(cap => {
        if (selectedIds.value.includes(cap.id)) return false
        if (!kw) return true
        return `${cap.capabilityName}${cap.identifier}`.toLowerCase().includes(kw)
      })
    }))
    .filter(module => module.capabilities.length)
})

watch(
  () => props.open,
  val => {
    visible.value = val
    if (val) {
      keyword.value = ''
      checkedIds.value = []
      checkedRightIds.value = []
      selectedIds.value = []
      collapsedModuleIds.value = []
      fetchList()
    }
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

async function fetchList() {
  loading.value = true
  try {
    const res = await v4AvailableCapabilities({ categoryId: props.categoryId })
    modules.value = res.data?.modules || []
  } finally {
    loading.value = false
  }
}

function isExpanded(moduleId) {
  return !collapsedModuleIds.value.includes(moduleId)
}

function toggleModulePanel(moduleId) {
  collapsedModuleIds.value = collapsedModuleIds.value.includes(moduleId)
    ? collapsedModuleIds.value.filter(id => id !== moduleId)
    : [...collapsedModuleIds.value, moduleId]
}

function toggleCheck(id, checked) {
  const next = checked === undefined ? !checkedIds.value.includes(id) : checked
  if (next) {
    if (!checkedIds.value.includes(id)) checkedIds.value = [...checkedIds.value, id]
  } else {
    checkedIds.value = checkedIds.value.filter(item => item !== id)
  }
}

function toggleRightCheck(id, checked) {
  const next = checked === undefined ? !checkedRightIds.value.includes(id) : checked
  if (next) {
    if (!checkedRightIds.value.includes(id)) checkedRightIds.value = [...checkedRightIds.value, id]
  } else {
    checkedRightIds.value = checkedRightIds.value.filter(item => item !== id)
  }
}

function isModuleChecked(module) {
  return module.capabilities.length > 0 && module.capabilities.every(cap => checkedIds.value.includes(cap.id))
}

function isModuleIndeterminate(module) {
  const checked = module.capabilities.filter(cap => checkedIds.value.includes(cap.id)).length
  return checked > 0 && checked < module.capabilities.length
}

function toggleModule(module, checked) {
  const ids = module.capabilities.map(cap => cap.id)
  if (checked) {
    const merged = new Set([...checkedIds.value, ...ids])
    checkedIds.value = [...merged]
  } else {
    checkedIds.value = checkedIds.value.filter(id => !ids.includes(id))
  }
}

function moveRight() {
  if (!checkedIds.value.length) return
  const next = new Set([...selectedIds.value, ...checkedIds.value])
  selectedIds.value = [...next]
  checkedIds.value = []
}

function moveLeft() {
  if (!checkedRightIds.value.length) return
  selectedIds.value = selectedIds.value.filter(id => !checkedRightIds.value.includes(id))
  checkedRightIds.value = []
}

function handleConfirm() {
  if (!selectedIds.value.length) {
    message.warning('请至少选择一个能力项')
    return
  }
  emit('confirm', [...selectedIds.value])
  visible.value = false
}
</script>

<style scoped>
.transfer-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.tip-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 6px;
}
.tip-tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  color: #0369a1;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 4px;
}
.tip-text {
  font-size: 12px;
  color: #64748b;
}
.transfer-body {
  display: grid;
  grid-template-columns: 1fr 48px 1fr;
  gap: 12px;
  flex: 1;
  min-height: 0;
  height: calc(100vh - 220px);
}
.panel {
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  min-height: 0;
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.panel-count {
  font-size: 12px;
  font-weight: 400;
  color: #94a3b8;
}
.panel-search {
  padding: 10px 12px 0;
}
.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
}
.module-block {
  margin-bottom: 10px;
  border: 1px solid #f1f5f9;
  border-radius: 6px;
  overflow: hidden;
}
.module-title {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  cursor: pointer;
  background: #f8fafc;
}
.chevron {
  width: 0;
  height: 0;
  border-left: 5px solid #64748b;
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
  transform: rotate(90deg);
  transition: transform 0.2s;
}
.chevron.collapsed {
  transform: rotate(0deg);
}
.module-name {
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}
.module-identifier {
  font-size: 11px;
  font-weight: 400;
  color: #94a3b8;
}
.module-count {
  margin-left: auto;
  font-size: 11px;
  color: #64748b;
}
.items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 10px 8px;
}
.item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
}
.item:hover {
  background: #f8fafc;
}
.item-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.item-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.item-name {
  font-size: 12px;
  color: #0f172a;
}
.item-params {
  font-size: 11px;
  color: #94a3b8;
}
.item-identifier {
  font-size: 11px;
  color: #94a3b8;
}
.transfer-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
</style>
