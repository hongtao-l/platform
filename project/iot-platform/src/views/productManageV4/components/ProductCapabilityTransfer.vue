<template>
  <a-modal
    v-model:open="visible"
    title="添加平台能力项—导入能力"
    :width="1200"
    :mask="{ closable: false }"
    destroy-on-hidden
    :ok-text="`导入 (${pending.length})`"
    :ok-button-props="{ disabled: !pending.length }"
    @ok="handleConfirm"
  >
    <div class="transfer">
      <!-- 可选能力 -->
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title">可选能力</span>
          <a-checkbox
            :checked="allChecked"
            :indeterminate="someChecked && !allChecked"
            @change="e => toggleAll(e.target.checked)"
          >
            全选
          </a-checkbox>
          <a-input v-model:value="keyword" placeholder="搜索能力名称或标识" allow-clear size="small" class="search" />
        </div>
        <div class="panel-body">
          <div v-for="group in filteredGroups" :key="group.key" class="module-block">
            <div class="module-title" @click="toggleExpand(group.key)">
              <span class="chevron" :class="{ collapsed: !isExpanded(group.key) }" />
              <a-checkbox
                :checked="isGroupChecked(group)"
                :indeterminate="isGroupIndeterminate(group)"
                @click.stop
                @change="e => toggleGroup(group, e.target.checked)"
              />
              <span class="module-name">{{ group.name }}</span>
              <span class="module-id">{{ group.identifier }}</span>
              <span class="module-count">{{ group.capabilities.length }} 个能力</span>
            </div>
            <div v-show="isExpanded(group.key)">
              <div
                v-for="cap in group.capabilities"
                :key="cap.id"
                class="cap-row"
                @click="toggleCap(cap, !checkedIds.includes(cap.id))"
              >
                <a-checkbox
                  :checked="checkedIds.includes(cap.id)"
                  @click.stop
                  @change="e => toggleCap(cap, e.target.checked)"
                />
                <CapabilityTypeTag :type="cap.capabilityType" />
                <span class="cap-name">{{ cap.capabilityName }}</span>
                <span class="cap-param">{{ paramUnitsOf(cap).length }} 个参数</span>
                <div class="cap-identifier">{{ cap.identifier }}</div>
              </div>
            </div>
          </div>
          <a-empty v-if="!filteredGroups.length" description="暂无可添加的能力项" />
        </div>
      </div>

      <!-- 移动按钮 -->
      <div class="arrows">
        <a-button :disabled="!checkedIds.length" @click="moveRight">›</a-button>
        <a-button :disabled="!activePendingId" @click="moveLeft">‹</a-button>
      </div>

      <!-- 待导入 -->
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title">待导入</span>
          <span class="module-count">{{ pending.length }} 项</span>
        </div>
        <div class="panel-body">
          <div v-for="group in pendingGroups" :key="group.key" class="module-block">
            <div class="module-title" @click="togglePendingExpand(group.key)">
              <span class="chevron" :class="{ collapsed: !isPendingExpanded(group.key) }" />
              <span class="module-name">{{ group.name }}</span>
              <span v-if="group.identifier" class="module-id">({{ group.identifier }})</span>
              <span class="module-count">{{ group.capabilities.length }} 个能力</span>
            </div>
            <div v-show="isPendingExpanded(group.key)">
              <div
                v-for="cap in group.capabilities"
                :key="cap.id"
                class="pending-row"
                :class="{ active: activePendingId === cap.id }"
                @click="activePendingId = activePendingId === cap.id ? '' : cap.id"
              >
                <div class="pending-main">
                  <div class="pending-line">
                    <CapabilityTypeTag :type="cap.capabilityType" />
                    <span class="cap-name">{{ cap.capabilityName }}</span>
                    <span class="cap-param">{{ paramUnitsOf(cap).length }} 个参数</span>
                  </div>
                  <div class="pending-id">{{ cap.identifier }}</div>
                </div>
                <a-button type="text" danger size="small" @click.stop="removePending(cap)">
                  <template #icon><DeleteOutlined /></template>
                </a-button>
              </div>
            </div>
          </div>
          <a-empty v-if="!pending.length" description="请从左侧勾选能力后点击 → 添加" />
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined } from '@antdv-next/icons'
import { v4ListCapability } from '@/api/thingModelV4'
import { v4ProductAvailableCapabilities } from '@/api/productManageV4'
import CapabilityTypeTag from '@/views/thingModelV4/components/CapabilityTypeTag.vue'
import { parseCapabilityParams } from '@/views/thingModelV4/utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  companyId: { type: String, default: '0' },
  productId: { type: String, default: '' },
  existingIdentifiers: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:open', 'confirm'])
const { message } = App.useApp()

const visible = ref(false)
const keyword = ref('')
const capabilities = ref([])
const checkedIds = ref([])
const pending = ref([])
const activePendingId = ref('')
// 折叠的模块（默认全部展开）；搜索时自动展开
const collapsedKeys = ref([])
const collapsedPendingKeys = ref([])

watch(
  () => props.open,
  async val => {
    visible.value = val
    if (!val) return
    keyword.value = ''
    checkedIds.value = []
    pending.value = []
    activePendingId.value = ''
    collapsedKeys.value = []
    collapsedPendingKeys.value = []
    await fetchCapabilities()
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

async function fetchCapabilities() {
  const existing = new Set(props.existingIdentifiers)
  if (props.productId) {
    const res = await v4ProductAvailableCapabilities({ productId: props.productId })
    capabilities.value = (res?.data?.list || []).filter(item => !existing.has(item.identifier))
    checkedIds.value = capabilities.value.map(item => item.id)
    return
  }
  const pageSize = 100
  const all = []
  for (let page = 1; page <= 50; page++) {
    const res = await v4ListCapability({
      companyId: props.companyId,
      sourceType: 1,
      keyword: '',
      page,
      pageSize
    })
    if (res?.code !== 0) break
    const list = res.data?.list || []
    all.push(...list)
    const total = Number(res.data?.total || 0)
    if (!list.length || all.length >= total) break
  }
  capabilities.value = all.filter(item => !existing.has(item.identifier))
  checkedIds.value = capabilities.value.map(item => item.id)
}

const groups = computed(() => {
  const map = new Map()
  capabilities.value.forEach(cap => {
    const identifier = cap.moduleIdentifier || ''
    const key = identifier || cap.moduleName || '未分组'
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: cap.moduleName || identifier || '未分组',
        identifier,
        capabilities: []
      })
    }
    map.get(key).capabilities.push(cap)
  })
  return [...map.values()]
})

const filteredGroups = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return groups.value
  return groups.value
    .map(group => ({
      ...group,
      capabilities: group.capabilities.filter(cap =>
        `${cap.capabilityName}${cap.identifier}`.toLowerCase().includes(kw))
    }))
    .filter(group => group.capabilities.length)
})

const filteredCapabilities = computed(() => filteredGroups.value.flatMap(group => group.capabilities))
const allChecked = computed(() => {
  const list = filteredCapabilities.value
  return list.length > 0 && list.every(cap => checkedIds.value.includes(cap.id))
})
const someChecked = computed(() => filteredCapabilities.value.some(cap => checkedIds.value.includes(cap.id)))

function toggleAll(checked) {
  if (checked) {
    checkedIds.value = filteredCapabilities.value.map(cap => cap.id)
    return
  }
  const filteredIDs = new Set(filteredCapabilities.value.map(cap => cap.id))
  checkedIds.value = checkedIds.value.filter(id => !filteredIDs.has(id))
}

function paramUnitsOf(cap) {
  return parseCapabilityParams(cap.params).params
}

function isExpanded(key) {
  if (keyword.value.trim()) return true
  return !collapsedKeys.value.includes(key)
}

function toggleExpand(key) {
  if (keyword.value.trim()) return
  collapsedKeys.value = collapsedKeys.value.includes(key)
    ? collapsedKeys.value.filter(item => item !== key)
    : [...collapsedKeys.value, key]
}

const pendingGroups = computed(() => {
  const map = new Map()
  pending.value.forEach(cap => {
    const identifier = cap.moduleIdentifier || ''
    const key = identifier || cap.moduleName || '未分组'
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: cap.moduleName || identifier || '未分组',
        identifier,
        capabilities: []
      })
    }
    map.get(key).capabilities.push(cap)
  })
  return [...map.values()]
})

function isPendingExpanded(key) {
  return !collapsedPendingKeys.value.includes(key)
}

function togglePendingExpand(key) {
  collapsedPendingKeys.value = collapsedPendingKeys.value.includes(key)
    ? collapsedPendingKeys.value.filter(item => item !== key)
    : [...collapsedPendingKeys.value, key]
}

function toggleCap(cap, checked) {
  if (checked) {
    if (!checkedIds.value.includes(cap.id)) checkedIds.value = [...checkedIds.value, cap.id]
  } else {
    checkedIds.value = checkedIds.value.filter(id => id !== cap.id)
  }
}

function isGroupChecked(group) {
  return group.capabilities.length > 0 && group.capabilities.every(cap => checkedIds.value.includes(cap.id))
}

function isGroupIndeterminate(group) {
  const count = group.capabilities.filter(cap => checkedIds.value.includes(cap.id)).length
  return count > 0 && count < group.capabilities.length
}

function toggleGroup(group, checked) {
  const ids = group.capabilities.map(cap => cap.id)
  if (checked) {
    checkedIds.value = [...new Set([...checkedIds.value, ...ids])]
  } else {
    checkedIds.value = checkedIds.value.filter(id => !ids.includes(id))
  }
}

function moveRight() {
  const added = capabilities.value.filter(
    cap => checkedIds.value.includes(cap.id) && !pending.value.some(item => item.id === cap.id)
  )
  if (!added.length) {
    checkedIds.value = []
    return
  }
  pending.value = [...pending.value, ...added]
  checkedIds.value = []
}

function moveLeft() {
  if (!activePendingId.value) return
  pending.value = pending.value.filter(item => item.id !== activePendingId.value)
  activePendingId.value = ''
}

function removePending(item) {
  pending.value = pending.value.filter(row => row.id !== item.id)
  if (activePendingId.value === item.id) activePendingId.value = ''
}

function handleConfirm() {
  if (!pending.value.length) {
    message.warning('请先添加要导入的能力项')
    return
  }
  const list = pending.value.map(cap => ({
    capabilitySource: 1,
    capabilityId: cap.id,
    capabilityName: cap.capabilityName,
    identifier: cap.identifier,
    moduleIdentifier: cap.moduleIdentifier || '',
    capabilityType: cap.capabilityType,
    params: JSON.stringify({ params: paramUnitsOf(cap) }),
    sort: 0
  }))
  emit('confirm', list)
  visible.value = false
}
</script>

<style scoped>
.transfer {
  display: grid;
  grid-template-columns: 1fr 56px 1fr;
  gap: 12px;
  min-height: 460px;
}
.panel {
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #f1f5f9;
}
.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.search {
  width: 220px;
}
.panel-body {
  flex: 1;
  max-height: 420px;
  overflow: auto;
  padding: 8px;
}
.module-block {
  margin-bottom: 12px;
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  overflow: hidden;
}
.module-title {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: #f8fafc;
  cursor: pointer;
  user-select: none;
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
  color: #334155;
  white-space: nowrap;
}
.module-id {
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
}
.module-count {
  margin-left: auto;
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  flex-shrink: 0;
}
.cap-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 10px;
  cursor: pointer;
  border-top: 1px solid #f8fafc;
  white-space: nowrap;
}
.cap-row:hover {
  background: #f8fafc;
}
.cap-name {
  font-size: 12px;
  color: #0f172a;
  white-space: nowrap;
}
.cap-param {
  margin-left: auto;
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  flex-shrink: 0;
}
.cap-identifier {
  flex: 0 0 100%;
  width: auto;
  padding-left: 26px;
  font-size: 11px;
  color: #94a3b8;
  font-family: 'JetBrains Mono', monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.arrows {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.pending-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid #f8fafc;
  cursor: pointer;
}
.pending-row:hover {
  background: #f8fafc;
}
.pending-row.active {
  background: #f0f9ff;
}
.pending-main {
  flex: 1;
  min-width: 0;
}
.pending-line {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.pending-id {
  padding-left: 26px;
  font-size: 11px;
  color: #94a3b8;
  font-family: 'JetBrains Mono', monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
