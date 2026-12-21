<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, SettingOutlined } from '@antdv-next/icons'
import hmContainer from '@/layouts/hmContainer.vue'
import AlgorithmDialog from '@/views/algorithm/manage/components/AlgorithmDialog.vue'
import ServiceBindDrawer from '@/views/algorithm/manage/components/ServiceBindDrawer.vue'
import EventBindDrawer from './components/EventBindDrawer.vue'
import {
  pageAlgorithm,
  deleteAlgorithm,
} from '@/api/algorithm.js'

const router = useRouter()

const { message, modal } = App.useApp()

// ========== 列表 ==========
const loading = ref(false)
const tableData = ref([])
const pagin = reactive({ page: 1, pageSize: 10, total: 0 })

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: pagin.page,
  pageSize: pagin.pageSize,
  total: pagin.total,
  showSizeChanger: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const keyword = ref('')

function fetchList() {
  loading.value = true
  const params = {
    page: pagin.page,
    pageSize: pagin.pageSize,
  }
  if (keyword.value) params.keyword = keyword.value
  pageAlgorithm(params).then(res => {
    if (res.code === 0 && res.data) {
      tableData.value = res.data.list || []
      pagin.total = res.data.page?.totalCount || 0
    }
  }).finally(() => { loading.value = false })
}

function onSearch() {
  pagin.page = 1
  fetchList()
}

function onReset() {
  keyword.value = ''
  pagin.page = 1
  fetchList()
}

function handleTableChange(pager) {
  pagin.page = pager.current
  pagin.pageSize = pager.pageSize
  fetchList()
}

// ========== 算法弹窗（复用 manage/components/AlgorithmDialog） ==========
const algoDialogVisible = ref(false)
const algoDialogMode = ref('add')
const algoDialogData = ref(null)

function openAlgoDialog(mode, data) {
  algoDialogMode.value = mode
  algoDialogData.value = data || null
  algoDialogVisible.value = true
}

function onAlgoDialogSuccess() {
  algoDialogVisible.value = false
  fetchList()
}

function handleDelete(row) {
  modal.confirm({
    title: '确认删除',
    content: `确认删除算法「${row.name || row.AIIoTName}」（AIIoTType: ${row.aIIoTType}）？删除后不可恢复。`,
    okText: '确认删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteAlgorithm({ aIIoTType: row.aIIoTType })
      if (res.code === 0) { message.success('已删除'); fetchList() }
    },
  })
}

// ========== 事件绑定抽屉 ==========
const eventDrawerVisible = ref(false)
const eventAiiotType = ref(0)

function openEventBind(row) {
  eventAiiotType.value = row.aIIoTType
  eventDrawerVisible.value = true
}

function onEventBindSuccess() {
  fetchList()
}

// ========== 服务绑定抽屉（复用 manage/components/ServiceBindDrawer） ==========
const serviceDrawerVisible = ref(false)
const serviceAiiotType = ref(null)

function openServiceBind(row) {
  serviceAiiotType.value = row.aIIoTType
  serviceDrawerVisible.value = true
}

function onServiceBindSuccess() {
  fetchList()
}

// ========== 跳转能力详情 ==========
function goCapability(aiiotType) {
  router.push(`/algorithm/capability/${aiiotType}`)
}

// ========== 能力标签截断 ==========
function getActiveAbilities(row) {
  if (!row.abilities) return []
  return Object.keys(row.abilities).filter(k => row.abilities[k])
}

const abilityLabelMap = {
  switch: 'Switch',
  sensitivity: 'Sensitivity',
  schedule: 'Schedule',
  detectArea: 'DetectArea',
  soundAlarm: 'SoundAlarm',
  alarmRepeatCnt: 'AlarmRepeatCnt',
  customAudio: 'CustomAudio',
  lightAlarm: 'LightAlarm',
}

function isImageUrl(icon) {
  if (!icon) return false
  return /^https?:\/\//.test(icon) || /\.(png|jpe?g|gif|svg|webp)$/i.test(icon)
}

function getEventCount(row) {
  return row.eventCount ?? row.eventIds?.length ?? 0
}

function getServiceTags(row) {
  return row.services || row.serviceList || []
}

const columns = [
  { key: 'aIIoTType', title: '算法ID（AIIOTTYPE）', width: 180, align: 'center' },
  { key: 'icon', title: '图标', width: 70, align: 'center' },
  { key: 'name', title: '算法名称', width: 140 },
  { key: 'algoType', title: '算法类型', width: 80, align: 'center' },
  { key: 'abilities', title: '能力标签', width: 260 },
  { key: 'eventCount', title: '关联事件', width: 100, align: 'center' },
  { key: 'services', title: '关联服务', width: 140 },
  { key: 'deviceCount', title: '引用设备', width: 100, align: 'center' },
  { key: 'action', title: '操作', width: 140, fixed: 'right', align: 'center' },
]

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <!-- 搜索栏 -->
      <div class="search-bar">
        <div class="search-left">
          <a-input
            v-model:value="keyword"
            placeholder="搜索算法名称 / ID"
            allow-clear
            style="width: 260px"
            @press-enter="onSearch"
          />
          <a-button type="primary" @click="onSearch"><template #icon><SearchOutlined /></template>查询</a-button>
          <a-button @click="onReset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </div>
        <a-button type="primary" @click="openAlgoDialog('add')"><template #icon><PlusOutlined /></template>添加算法</a-button>
      </div>

      <!-- 表格 -->
      <a-table
        :loading="loading"
        :data-source="tableData"
        :columns="columns"
        bordered
        row-key="aIIoTType"
        :scroll="{ x: 1170 }"
        :pagination="tablePagination"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'aIIoTType'">
            <a-tag>{{ record.aIIoTType }}</a-tag>
          </template>
          <template v-else-if="column.key === 'icon'">
            <img
              v-if="isImageUrl(record.icon)"
              :src="record.icon"
              class="algo-icon-img"
            />
            <span v-else class="algo-icon-emoji">{{ record.icon || '📦' }}</span>
          </template>
          <template v-else-if="column.key === 'name'">
            <span class="font-600">{{ record.name || record.AIIoTName || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'algoType'">
            <a-tag :color="record.algoType === 2 ? 'warning' : 'default'">
              {{ record.algoType === 2 ? '平台' : '设备端' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'abilities'">
            <div class="cap-tags">
              <template v-if="getActiveAbilities(record).length > 0">
                <a-tag
                  v-for="ab in getActiveAbilities(record).slice(0, 5)"
                  :key="ab"
                  class="cap-tag"
                >
                  {{ abilityLabelMap[ab] || ab }}
                </a-tag>
                <a-tooltip
                  v-if="getActiveAbilities(record).length > 5"
                  :title="getActiveAbilities(record).slice(5).map(a => abilityLabelMap[a] || a).join('、')"
                >
                  <a-tag class="cap-more">+{{ getActiveAbilities(record).length - 5 }}</a-tag>
                </a-tooltip>
              </template>
              <a-button
                type="link"
                size="small"
                @click="goCapability(record.aIIoTType)"
              >
                <template #icon><EyeOutlined /></template>
                {{ getActiveAbilities(record).length }}个
              </a-button>
            </div>
          </template>
          <template v-else-if="column.key === 'eventCount'">
            <a-tag color="success" style="cursor: pointer" @click="openEventBind(record)">
              {{ getEventCount(record) }} 个
            </a-tag>
          </template>
          <template v-else-if="column.key === 'services'">
            <div class="service-tags">
              <template v-if="getServiceTags(record).length > 0">
                <a-tag
                  v-for="svc in getServiceTags(record)"
                  :key="svc.serviceId || svc.id"
                  color="warning"
                  class="service-tag"
                  @click="openServiceBind(record)"
                >
                  {{ svc.serviceName || svc.name || svc.serviceId }}
                </a-tag>
              </template>
              <a-button
                type="link"
                size="small"
                @click="openServiceBind(record)"
              >
                <template #icon><SettingOutlined /></template>
                {{ getServiceTags(record).length > 0 ? '管理' : '关联' }}
              </a-button>
            </div>
          </template>
          <template v-else-if="column.key === 'deviceCount'">
            <span>{{ record.deviceCount ?? 0 }}</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" @click="openAlgoDialog('edit', record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button type="link" danger class="ml-8" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </template>
        </template>

        <template #emptyText>
          <a-empty description="暂无算法数据" />
        </template>
      </a-table>
    </a-card>

    <!-- 算法弹窗（复用 manage/components/AlgorithmDialog） -->
    <AlgorithmDialog
      v-model="algoDialogVisible"
      :mode="algoDialogMode"
      :data="algoDialogData"
      @success="onAlgoDialogSuccess"
    />

    <!-- 事件绑定抽屉 -->
    <EventBindDrawer
      v-model="eventDrawerVisible"
      :aiiot-type="eventAiiotType"
      @success="onEventBindSuccess"
    />

    <!-- 服务绑定抽屉（复用 manage/components/ServiceBindDrawer） -->
    <ServiceBindDrawer
      v-model="serviceDrawerVisible"
      :aiiotType="serviceAiiotType"
      @success="onServiceBindSuccess"
    />
  </hmContainer>
</template>

<style scoped>
.search-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.search-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.algo-icon-img {
  width: 28px;
  height: 28px;
  object-fit: contain;
  border-radius: 4px;
}
.algo-icon-emoji {
  font-size: 18px;
}
.cap-tags {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.cap-tag {
  font-size: 12px;
}
.cap-more {
  font-size: 12px;
  cursor: default;
}
.service-tags {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.service-tag {
  cursor: pointer;
  font-size: 12px;
}
</style>
