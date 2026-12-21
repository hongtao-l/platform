<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftOutlined, PlusOutlined } from '@antdv-next/icons'
import hmContainer from '@/layouts/hmContainer.vue'
import ModuleSidebar from './components/ModuleSidebar.vue'
import CapabilityTable from './components/CapabilityTable.vue'
import ImportCapabilityTransfer from './components/ImportCapabilityTransfer.vue'
import CapabilityParamDialog from './components/CapabilityParamDialog.vue'
import { getAlgorithmCapabilities, getAvailableCapabilities } from '@/api/algorithm.js'

const route = useRoute()
const router = useRouter()

const aiiotType = computed(() => Number(route.params.aiiotType))
const algorithmName = ref('')

const loading = ref(false)
const capabilityList = ref([])
const modules = ref([])
const activeModule = ref(0)
const totalCount = ref(0)

// 分页
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

// a-table 内置分页配置（集成到 CapabilityTable，翻页走 @change）
const tablePagination = computed(() => ({
  current: pagination.page,
  pageSize: pagination.pageSize,
  total: pagination.total,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

onMounted(() => {
  fetchCapabilities()
})

async function fetchCapabilities() {
  if (!isNaN(aiiotType.value) && aiiotType.value && aiiotType.value <= 0) return
  loading.value = true
  try {
    const params = {
      AIIoTType: aiiotType.value,
      page: pagination.page,
      pageSize: pagination.pageSize,
    }
    if (activeModule.value > 0) {
      params.moduleId = activeModule.value
    }
    const res = await getAlgorithmCapabilities(params)
    if (res.code === 0) {
      const data = res.data
      algorithmName.value = data?.AIIoTName || data?.name || ''
      capabilityList.value = data?.list || []
      modules.value = data?.modules || []
      totalCount.value = data?.totalCount || 0
      const p = data?.page || {}
      pagination.page = p.page || 1
      pagination.pageSize = p.pageSize || 20
      pagination.total = p.totalCount || 0
    }
  } catch {
    /* ignore */
  } finally {
    loading.value = false
  }
}

function onModuleChange(moduleId) {
  activeModule.value = moduleId
  pagination.page = 1
  fetchCapabilities()
}

function onTableChange(pager) {
  pagination.page = pager?.current || 1
  pagination.pageSize = pager?.pageSize || 20
  fetchCapabilities()
}

function goBack() {
  router.back()
}

// ========== 可选能力 ==========
const loadingAvailable = ref(false)
const availableModules = ref([])

async function fetchAvailable() {
  if (!aiiotType.value || isNaN(aiiotType.value)) return
  loadingAvailable.value = true
  try {
    const res = await getAvailableCapabilities({ AIIoTType: aiiotType.value })
    availableModules.value = res.data?.modules || []
  } catch {
    /* ignore */
  } finally {
    loadingAvailable.value = false
  }
}

// ========== 导入能力 ==========
const importVisible = ref(false)

function openImport() {
  fetchAvailable()
  importVisible.value = true
}

function onImportSuccess() {
  pagination.page = 1
  fetchCapabilities()
}

// ========== 编辑能力 ==========
const editDialogVisible = ref(false)
const editingCapability = ref(null)

function handleEdit(row) {
  editingCapability.value = row
  editDialogVisible.value = true
}

function onEditSuccess() {
  fetchCapabilities()
}

function handleRemove() {
  pagination.page = 1
  fetchCapabilities()
}
</script>

<template>
  <hmContainer>
    <!-- 顶部栏 -->
    <div class="top-bar">
      <div class="top-left">
        <a-button type="text" @click="goBack">
          <template #icon><ArrowLeftOutlined /></template>
          返回
        </a-button>
        <span class="title">
          {{ algorithmName || '算法详情' }}
          <a-tag class="ml-8">[{{ totalCount }}]</a-tag>
        </span>
      </div>
      <a-button type="primary" @click="openImport"><template #icon><PlusOutlined /></template>关联能力</a-button>
    </div>

    <!-- 主体 -->
    <div class="page-body">
      <ModuleSidebar
        :modules="modules"
        :active-module="activeModule"
        @update:active-module="onModuleChange"
      />
      <div class="table-area">
        <CapabilityTable
          :capabilities="capabilityList"
          :loading="loading"
          :pagination="tablePagination"
          @change="onTableChange"
          @edit="handleEdit"
          @remove="handleRemove"
        />
      </div>
    </div>

    <!-- 导入能力 -->
    <ImportCapabilityTransfer
      v-model="importVisible"
      :aiiot-type="aiiotType"
      :available-modules="availableModules"
      @success="onImportSuccess"
    />

    <!-- 编辑能力参数 -->
    <CapabilityParamDialog
      v-model="editDialogVisible"
      :capability="editingCapability"
      @success="onEditSuccess"
    />
  </hmContainer>
</template>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  padding: 12px 20px;
  border-radius: 6px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}
.top-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.title {
  font-size: 16px;
  font-weight: 600;
}

.page-body {
  display: flex;
  gap: 16px;
  background: #fff;
  border-radius: 6px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}
.table-area {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
</style>
