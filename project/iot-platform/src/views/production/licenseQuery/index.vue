<template>
  <hmContainer>
    <a-alert
      title="温馨提示"
      type="info"
      :closable="true"
      show-icon
      class="mb-16"
      description="未使用平台产测工具的客户，License状态不存在「已生产」环节。如需连接License生命周期，后续可通过开放API上报License状态。"
    />

    <a-card hoverable>
      <SearchForm :initial-license="initialLicense" @search="handleSearch" @reset="handleReset" />

      <div v-if="loadError" class="empty-state">
        <p class="empty-text">加载失败，请重试</p>
        <a-button type="primary" class="mt-12" @click="getList">
          <template #icon><ReloadOutlined /></template>
          重新加载
        </a-button>
      </div>

      <template v-else>
        <div class="total-info">
          共 <strong>{{ total }}</strong> 条 License
          <a-button v-hasPermi="'production:licenseQuery:export'"
            v-if="total > 0"
            type="primary"
            ghost
            size="small"
            :loading="exporting"
            @click="handleExport"
            style="margin-left: 12px"
          >
            <template #icon><DownloadOutlined /></template>
            导出
          </a-button>
        </div>
        <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="license"
          :locale="{ emptyText }" :scroll="{ x: 1300 }"
          :pagination="tablePagination" @change="handlePageChange">
          <template #bodyCell="{ column, record }">
            <!-- License码 -->
            <template v-if="column.key === 'license'">
              <div class="license-cell">
                <span class="license-text">{{ record.license }}</span>
                <a-button type="link" size="small" @click="copyLicense(record.license)"><template #icon><CopyOutlined /></template>复制</a-button>
              </div>
            </template>

            <!-- 设备ID -->
            <template v-else-if="column.key === 'did'">
              <div v-if="record.did" class="license-cell">
                <span class="license-text">{{ record.did }}</span>
                <a-button type="link" size="small" @click="copyLicense(record.did)"><template #icon><CopyOutlined /></template>复制</a-button>
              </div>
              <span v-else class="color-#909399">—</span>
            </template>

            <!-- 产品信息 -->
            <template v-else-if="column.key === 'product'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.productName || '-' }}</div>
                <div class="sub-text">{{ record.productId || '-' }}</div>
              </div>
            </template>

            <!-- 所属方案 -->
            <template v-else-if="column.key === 'solution'">
              <div v-if="record.solutionProductId" class="double-row-cell">
                <div class="main-text">{{ record.solutionProductName || '-' }}</div>
                <div class="sub-text">{{ record.solutionProductId }}</div>
              </div>
              <span v-else class="text-gray-400">-</span>
            </template>

            <!-- 企业信息 -->
            <template v-else-if="column.key === 'company'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.companyName || '-' }}</div>
                <div class="sub-text">{{ record.companyId || '-' }}</div>
              </div>
            </template>

            <!-- 生产状态 -->
            <template v-else-if="column.key === 'produceStatus'">
              <a-tag v-if="record.produceStatus === 'produced'" color="success">已生产</a-tag>
              <a-tag v-else color="warning">待生产</a-tag>
            </template>

            <!-- 所属工单 -->
            <template v-else-if="column.key === 'order'">
              <div v-if="record.orderId" class="double-row-cell">
                <div class="main-text">{{ record.orderName || '-' }}</div>
                <div class="sub-text">{{ record.orderId }}</div>
              </div>
              <span v-else class="color-#909399">—</span>
            </template>

            <!-- 创建时间 -->
            <template v-else-if="column.key === 'createdAt'">
              <span v-if="record.createdAt" class="text-13">{{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</span>
              <span v-else class="color-#909399">—</span>
            </template>

            <!-- 激活信息 -->
            <template v-else-if="column.key === 'activeStatus'">
              <div class="activation-cell">
                <template v-if="record.activeStatus === 1">
                  <a-tag color="success">已激活</a-tag>
                  <div class="activation-time">{{ record.activeTime ? dayjs.unix(record.activeTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}</div>
                </template>
                <a-tag v-else color="default">未激活</a-tag>
              </div>
            </template>

            <!-- 操作 -->
            <template v-else-if="column.key === 'action'">
              <a-button type="link" size="small" @click="goDeviceDetail(record.license)"><template #icon><EyeOutlined /></template>查看设备</a-button>
            </template>
          </template>
        </a-table>
      </template>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useClipboard } from '@vueuse/core'
import { App } from 'antdv-next'
import { ReloadOutlined, DownloadOutlined, CopyOutlined, EyeOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { getLicenseList, exportLicenseList } from '@/api/device/licenseQuery.js'
import SearchForm from './search.vue'
import hmContainer from '@/layouts/hmContainer.vue'

const { message } = App.useApp()
const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const loadError = ref(false)
const exporting = ref(false)
const searchParams = ref({})
const hasSearched = ref(false)
const initialLicense = ref('')

const emptyText = computed(() => {
  if (hasSearched.value) return '暂无符合条件的License'
  return '暂无License数据'
})

const columns = computed(() => {
  const base = [
    { key: 'license', title: 'License码', width: 220 },
    { key: 'did', title: '设备ID', width: 220 },
    { key: 'product', title: '产品信息', width: 180 },
    { key: 'solution', title: '所属方案', width: 180 },
  ]
  if (isPlatform.value) {
    base.push({ key: 'company', title: '企业信息', width: 180 })
  }
  base.push(
    { key: 'produceStatus', title: '生产状态', width: 110, align: 'center' },
    { key: 'order', title: '所属工单', width: 180 },
    { key: 'createdAt', title: '创建时间', width: 170, align: 'center' },
    { key: 'activeStatus', title: '激活信息', width: 140, align: 'center' },
    { key: 'action', title: '操作', width: 110, align: 'center' },
  )
  return base
})

onMounted(() => {
  const licenseFromQuery = route.query.license
  if (licenseFromQuery) {
    initialLicense.value = licenseFromQuery
    searchParams.value = { license: licenseFromQuery }
    hasSearched.value = true
    getList()
  }
})

async function getList(isSearch) {
  loading.value = true
  loadError.value = false
  try {
    const res = await getLicenseList({
      ...searchParams.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      tableData.value = res.data.list ?? []
      total.value = res.data.page?.totalCount ?? 0
    } else {
      if (isSearch) {
        message.error('查询失败，请重试')
      } else {
        loadError.value = true
      }
    }
  } catch {
    if (isSearch) {
      message.error('查询失败，请重试')
    } else {
      loadError.value = true
    }
  } finally {
    loading.value = false
  }
}

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

function handleSearch(data) {
  if (!data || Object.keys(data).length === 0) {
    message.error('请选择搜索条件')
    return
  }
  page.value = 1
  searchParams.value = data
  hasSearched.value = true
  getList(true)
}

function handleReset() {
  page.value = 1
  searchParams.value = {}
  hasSearched.value = false
  tableData.value = []
  total.value = 0
}

const { copy: clipboardCopy } = useClipboard()

async function copyLicense(license) {
  try {
    await clipboardCopy(license)
    message.success('已复制')
  } catch {
    message.error('复制失败')
  }
}

function goDeviceDetail(license) {
  const route = router.resolve({ path: '/device/info', query: { license } })
  window.open(route.href, '_blank')
}

async function handleExport() {
  exporting.value = true
  try {
    const res = await exportLicenseList(searchParams.value)
    if (res.code === 0 && res.data?.fileUrl) {
      window.open(res.data.fileUrl, '_blank')
      message.success('导出成功')
    } else {
      message.error('导出失败，请重试')
    }
  } catch {
    message.error('导出失败，请重试')
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped>
.license-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.license-text {
  font-family: 'Consolas', 'Courier New', monospace;
  font-size: 13px;
  color: #303133;
}

.double-row-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.double-row-cell.center-cell {
  align-items: center;
}
.main-text {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}
.sub-text {
  font-size: 12px;
  color: #909399;
}

.total-info {
  padding: 4px 0;
  font-size: 14px;
  color: #606266;
}
.total-info strong {
  color: #303133;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 0;
}
.empty-text {
  font-size: 15px;
  color: #909399;
  margin-bottom: 6px;
}

.activation-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.activation-time {
  font-size: 12px;
  color: #909399;
}
</style>
