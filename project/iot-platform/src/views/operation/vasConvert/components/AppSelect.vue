<template>
  <div class="app-tree-card">
    <!-- 卡片头：适用 App + 全选/清空 -->
    <div class="app-tree-header">
      <span class="app-tree-title">适用 App</span>
      <div class="app-tree-actions">
        <a-button type="link" size="small" class="p-0" :disabled="loading" @click="handleCheckAll"><template #icon><CheckOutlined /></template>全选</a-button>
        <span class="app-tree-slash"> / </span>
        <a-button type="link" size="small" class="p-0" :disabled="loading" @click="handleClearAll"><template #icon><CloseOutlined /></template>清空</a-button>
      </div>
    </div>

    <!-- App → 系统平台-区域 两级复选树 -->
    <a-spin :spinning="loading">
      <a-tree
        class="app-tree"
        :tree-data="treeData"
        :field-names="treeFieldNames"
        checkable
        :checked-keys="checkedKeys"
        :expanded-keys="expandedKeys"
        @update:expanded-keys="expandedKeys = $event"
        @check="handleCheck"
      >
        <template #titleRender="nodeData">
          <span class="app-tree-node" :class="{ 'is-disabled': nodeData.disabled }">
            <span class="app-tree-name">{{ nodeData.appName }}</span>
          </span>
        </template>
      </a-tree>
    </a-spin>

    <!-- 提示文案 -->
    <div class="app-tree-tip">
      <InfoCircleOutlined class="app-tree-tip-icon" />
      <span>策略级配置，该策略下所有绑定产品均适用于以下 App 及系统平台-区域</span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { CheckOutlined, CloseOutlined, InfoCircleOutlined } from '@antdv-next/icons'
import { getAppListByPermission, getAllAppWithPlatforms } from '@/api/app/index.js'

const modelValue = defineModel({ type: Array, default: () => [] })
const emit = defineEmits(['change'])

const loading = ref(false)
const treeData = ref([])
// a-tree 无 setCheckedKeys/setExpandedKeys 实例方法，勾选/展开统一走受控模式
const checkedKeys = ref([])
const expandedKeys = ref([])

const treeFieldNames = { title: 'appName', key: 'id', children: 'children' }

// 平台类型 / 上架区域 枚举映射
const PLATFORM_TYPE_KV = {
  1: 'iOS', 2: 'Android', 3: '微信小程序', 4: 'Windows',
  5: 'macOS', 6: 'Linux', 7: 'Web/H5', 8: 'Android（鸿蒙）',
}
const REGION_KV = { 1: '国内', 2: '海外', 3: '全球通用' }

// 叶子节点 id <-> system_platform.identifier 双向映射
const idToIdentifier = ref({})
const identifierToId = ref({})

async function loadApps() {
  loading.value = true
  try {
    const [appRes, platformRes] = await Promise.all([
      getAppListByPermission(),
      getAllAppWithPlatforms().catch(() => ({ code: -1, data: [] })),
    ])
    const apps = appRes.code === 0 && Array.isArray(appRes.data) ? appRes.data : []

    // 平台信息按 AppCode 归集（仅挂到有权限的 App 下）
    const platformMap = {}
    if (platformRes.code === 0 && Array.isArray(platformRes.data)) {
      platformRes.data.forEach(app => {
        if (app.appCode && Array.isArray(app.platforms)) {
          platformMap[app.appCode] = app.platforms
        }
      })
    }

    const idToVal = {}
    const valToId = {}
    treeData.value = apps.map(app => {
      const platforms = platformMap[app.appCode] || []
      const children = platforms.map(p => {
        const leafId = `sp:${app.appCode}:${p.id}`
        // 平台标识：app_platform.app_id（原 system_platform.identifier，包名/BundleID/AppID）
        const identifier = p.appId || String(p.id)
        valToId[identifier] = leafId
        idToVal[leafId] = identifier
        return {
          id: leafId,
          appName: `${PLATFORM_TYPE_KV[p.platformType] || p.platformType}-${REGION_KV[p.region] || p.region}`,
        }
      })
      return {
        id: `app:${app.appCode}`,
        appName: app.appName,
        disabled: children.length === 0,
        children,
      }
    })
    identifierToId.value = valToId
    idToIdentifier.value = idToVal

    // 默认展开第一个含子节点的 App
    const firstWithChildren = treeData.value.find(n => n.children && n.children.length)
    expandedKeys.value = firstWithChildren ? [firstWithChildren.id] : []
  } catch { /* 忽略 */ } finally {
    loading.value = false
  }
}

// modelValue（identifier 数组）→ checkedKeys（叶子 id）
function syncChecked() {
  checkedKeys.value = (modelValue.value || [])
    .map(v => identifierToId.value[v])
    .filter(Boolean)
}

function handleCheck(keys) {
  // 先同步受控勾选态（含父节点 key），避免 UI 回弹
  checkedKeys.value = keys
  // 仅取叶子（系统平台-区域）节点，映射为 system_platform.identifier
  const values = keys
    .map(id => idToIdentifier.value[id])
    .filter(Boolean)
  emit('update:modelValue', values)
}

function handleCheckAll() {
  const allLeafIds = Object.keys(idToIdentifier.value)
  checkedKeys.value = allLeafIds
  emit('update:modelValue', allLeafIds.map(id => idToIdentifier.value[id]).filter(Boolean))
}

function handleClearAll() {
  checkedKeys.value = []
  emit('update:modelValue', [])
}

// 数据加载完成、回显值变化时同步勾选状态
watch([treeData, modelValue], () => syncChecked())

watch(modelValue, () => emit('change', modelValue.value), { deep: true })

loadApps()
</script>

<style scoped>
.app-tree-card {
  width: 100%;
  background: #fafafa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px 12px 8px;
}

.app-tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.app-tree-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.app-tree-actions {
  display: flex;
  align-items: center;
  font-size: 13px;
}

.app-tree-slash {
  color: #409eff;
  margin: 0 4px;
}

.app-tree {
  background: transparent;
}

.app-tree :deep(.ant-tree-node-content-wrapper) {
  height: 30px;
  display: inline-flex;
  align-items: center;
}

.app-tree-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #303133;
}

.app-tree-node.is-disabled {
  color: #c0c4cc;
}

.app-tree-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  padding: 8px 10px;
  background: #ecf5ff;
  border-radius: 4px;
  font-size: 12px;
  color: #303133;
  line-height: 1.5;
}

.app-tree-tip-icon {
  color: #409eff;
  font-size: 14px;
  margin-top: 1px;
  flex-shrink: 0;
}
</style>
