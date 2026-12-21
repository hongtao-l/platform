<template>
  <hmContainer>
    <a-alert
      title="温馨提示"
      type="info"
      :closable="true"
      show-icon
      class="mb-16"
    >
      <template #description>
        <div>导入企业自有 unique_id，按导入数量批量生成 License 并建立 unique_id ↔ License 映射；唯一性校验范围为当前企业内（文件内重复 + 本企业历史已存在）。</div>
        <div class="use-limit">仅限不上鹤梦公有云的设备使用！！</div>
      </template>
    </a-alert>

    <a-card hoverable>
      <SearchForm @search="handleSearch" @reset="handleReset" />

      <div class="toolbar">
        <a-space>
          <a-button v-hasPermi="'production:uniqueIdLicense:import'" type="primary" @click="openImport">
            <template #icon><ImportOutlined /></template>
            导入
          </a-button>
          <a-button v-hasPermi="'production:uniqueIdLicense:export'" :loading="exporting" @click="handleExport">
            <template #icon><DownloadOutlined /></template>
            导出
          </a-button>
        </a-space>
      </div>

      <a-table
        :data-source="tableData"
        :columns="columns"
        bordered
        :loading="loading"
        row-key="license"
        :locale="{ emptyText: '暂无 unique_id-License 映射数据' }"
        :scroll="{ x: 900 }"
        :pagination="tablePagination"
        @change="handlePageChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'uniqueId'">
            <div class="copy-cell">
              <span class="mono-text">{{ record.uniqueId }}</span>
              <CopyOutlined class="copy-icon" @click="copyText(record.uniqueId)" />
            </div>
          </template>

          <template v-else-if="column.key === 'license'">
            <div class="copy-cell">
              <span class="mono-text">{{ record.license }}</span>
              <CopyOutlined class="copy-icon" @click="copyText(record.license)" />
            </div>
          </template>

          <template v-else-if="column.key === 'generateTime'">
            <span v-if="record.generateTime">{{ fmtUnixUTC(record.generateTime) }}</span>
            <span v-else class="color-#909399">—</span>
          </template>

          <template v-else-if="column.key === 'company'">
            <div class="double-row-cell">
              <div class="main-text">{{ record.companyName || '-' }}</div>
              <div class="sub-text">{{ record.companyId || '-' }}</div>
            </div>
          </template>
        </template>
      </a-table>
    </a-card>

    <ImportModal v-model:open="importVisible" @success="handleImportSuccess" />
  </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { ImportOutlined, DownloadOutlined, CopyOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { getUniqueIdLicenseList, exportUniqueIdLicenseList } from '@/api/production/uniqueIdLicense.js'
import { saveAs } from '@/utils/download.js'
import { fmtUnixUTC } from '@/utils/index.js'
import hmContainer from '@/layouts/hmContainer.vue'
import SearchForm from './search.vue'
import ImportModal from './components/ImportModal.vue'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const exporting = ref(false)
const searchParams = ref({ queryType: 'uniqueId' })
const importVisible = ref(false)

const columns = computed(() => {
  const base = [
    { key: 'uniqueId', title: 'unique_id', width: 260 },
    { key: 'license', title: 'License', width: 260 },
    { key: 'generateTime', title: '生成时间（UTC）', width: 180, align: 'center' },
  ]
  if (isPlatform.value) {
    base.push({ key: 'company', title: '所属企业', width: 200 })
  }
  return base
})

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

async function getList() {
  loading.value = true
  try {
    const res = await getUniqueIdLicenseList({
      ...searchParams.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      tableData.value = res.data.list ?? []
      total.value = res.data.page?.totalCount ?? 0
    } else {
      message.error('查询失败，请重试')
    }
  } catch {
    message.error('查询失败，请重试')
  } finally {
    loading.value = false
  }
}

function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

function handleSearch(params) {
  page.value = 1
  searchParams.value = params
  getList()
}

function handleReset() {
  page.value = 1
  searchParams.value = { queryType: 'uniqueId' }
  getList()
}

function openImport() {
  importVisible.value = true
}

function handleImportSuccess() {
  page.value = 1
  getList()
}

const { copy: clipboardCopy } = useClipboard()

function copyText(text) {
  if (!text) return
  clipboardCopy(text)
  message.success('已复制')
}

async function handleExport() {
  exporting.value = true
  try {
    const blob = await exportUniqueIdLicenseList(searchParams.value)
    if (blob instanceof Blob && blob.size > 0) {
      saveAs(blob, `外部授权码-${dayjs().format('YYYYMMDD')}.csv`)
      message.success('导出成功')
    } else {
      message.warning('当前筛选结果为空，无可导出数据')
    }
  } catch {
    message.warning('当前筛选结果为空，无可导出数据')
  } finally {
    exporting.value = false
  }
}

getList()
</script>

<style scoped>
.use-limit {
  margin-top: 4px;
  font-weight: 600;
  color: #d4380d;
}
.toolbar {
  display: flex;
  justify-content: flex-end;
  padding: 4px 0 12px;
}
.copy-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}
.copy-icon {
  flex: 0 0 auto;
  color: #1677ff;
  cursor: pointer;
}
.mono-text {
  font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.2px;
  color: #303133;
  word-break: break-all;
}
.double-row-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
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
</style>
