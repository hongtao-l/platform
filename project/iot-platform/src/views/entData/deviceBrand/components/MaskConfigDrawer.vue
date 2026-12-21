<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { listMaskConfig, deleteMaskConfig } from '@/api/entData/deviceBrand.js'
import MaskDetailModal from './MaskDetailModal.vue'
import MaskFormModal from './MaskFormModal.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
})
const emit = defineEmits(['update:open', 'changed'])

const { message } = App.useApp()

// 「输入中」与「已生效」两套条件：**仅点「查询」才把输入拷贝为已生效**
// —— 输入框不实时过滤、不响应回车（UIDesign §3.3② 交互 #3/#4）
const emptyFilter = () => ({
  companyKeyword: '',
  companyId: '',
  appKeyword: '',
  appId: '',
  appCompanyKeyword: '',
  appCompanyId: '',
})
const input = reactive(emptyFilter())
const applied = ref(emptyFilter())

const list = ref([])
const total = ref(0)
const totalAll = ref(null) // 未过滤的总条数（「全部 M 条」用）
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

const detailOpen = ref(false)
const detailCompanyId = ref('')
const formOpen = ref(false)
const formRecord = ref(null)

const isFiltered = computed(() => Object.values(applied.value).some((v) => v))

// 分页用 a-table 内置分页（与本仓库其他列表页一致：adRevenue / testStatistics / order/services）
// 注：`设计规范速查.md` 里写的「全局 pagination 组件」在本仓库**并不存在**（已核对 components/ 与 main.js）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  { key: 'company', title: '指定企业', width: 260 },
  { key: 'maskedApp', title: '屏蔽 App', width: 110 },
  { key: 'appCompany', title: 'App 企业', width: 260 },
  { key: 'updated', title: '更新时间', width: 150 },
  { key: 'action', title: '操作', width: 110 },
]

async function fetchList() {
  loading.value = true
  try {
    const res = await listMaskConfig({ ...applied.value, page: page.value, pageSize: pageSize.value })
    if (res.code === 0) {
      list.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
      // 未加条件时顺便记下「全部 M 条」
      if (!isFiltered.value) totalAll.value = total.value
    }
  } catch { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

// 「全部 M 条」在已过滤状态下需要单独取一次（轻量：pageSize=1），只取一次并缓存
async function ensureTotalAll() {
  if (totalAll.value !== null) return
  try {
    const res = await listMaskConfig({ page: 1, pageSize: 1 })
    if (res.code === 0) totalAll.value = res.data?.page?.totalCount || 0
  } catch { /* 拦截器已提示 */ }
}

function handleSearch() {
  applied.value = { ...input }
  page.value = 1
  ensureTotalAll()
  fetchList()
}

function handleReset() {
  Object.assign(input, emptyFilter())
  applied.value = emptyFilter()
  page.value = 1
  fetchList()
}

// 服务端分页：a-table 内置分页变更 → 重新请求后端
function handleTableChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  fetchList()
}

function onOpen() {
  page.value = 1
  totalAll.value = null
  fetchList()
}
watch(() => props.open, (v) => {
  if (v) onOpen()
})

function close() {
  emit('update:open', false)
}

function openDetail(record) {
  detailCompanyId.value = record.companyId
  detailOpen.value = true
}
function openAdd() {
  formRecord.value = null
  formOpen.value = true
}
function openEdit(record) {
  formRecord.value = { companyId: record.companyId, companyName: record.companyName }
  formOpen.value = true
}
function handleSaved() {
  fetchList()
  emit('changed') // 配置变更后父页面需重拉（屏蔽立即生效）
}

async function handleDelete(record) {
  try {
    const res = await deleteMaskConfig({ companyId: record.companyId })
    if (res.code === 0) {
      message.success('屏蔽配置已删除')
      fetchList()
      emit('changed')
    }
  } catch { /* 拦截器已提示 */ }
}

const formatTime = (v) => (v ? dayjs.unix(v).format('YYYY-MM-DD HH:mm:ss') : '-')
</script>

<template>
  <!-- open 是 prop，不可写 → 用 :open + @update:open（不能写 v-model:open="open"） -->
  <a-drawer :open="open" title="屏蔽配置" :size="920" destroy-on-hidden
    @update:open="(v) => emit('update:open', v)">
    <!-- ① 信息提示（文案逐字照抄需求） -->
    <a-alert type="info" show-icon class="info-alert"
      message="此功能可指定某企业，屏蔽指定 App 的设备绑定数据"
      description="常见场景：平台测试人员在企业未知的 App 上测试产生脏数据，导致企业质疑。屏蔽后，该企业在《设备品牌统计》中对应 App-系统-区域的绑定数据不再计入统计（不影响其他企业），配置长期保存。" />

    <!-- ② 查询条件（灰底卡片，6 项 AND；**3+3 两行**——4 项一行会超出抽屉 920 的可用宽度而自行折行） -->
    <div class="filter-card">
      <div class="filter-row">
        <a-input v-model:value="input.appKeyword" placeholder="请输入App名称" :style="{ width: '170px' }" allow-clear />
        <a-input v-model:value="input.appId" placeholder="请输入AppID" :style="{ width: '150px' }" allow-clear />
        <a-input v-model:value="input.appCompanyKeyword" placeholder="请输入App企业名称" :style="{ width: '170px' }" allow-clear />
      </div>
      <div class="filter-row">
        <a-input v-model:value="input.appCompanyId" placeholder="请输入App企业ID" :style="{ width: '160px' }" allow-clear />
        <a-input v-model:value="input.companyKeyword" placeholder="请输入指定企业名称" :style="{ width: '170px' }" allow-clear />
        <a-input v-model:value="input.companyId" placeholder="请输入指定企业ID" :style="{ width: '160px' }" allow-clear />
      </div>
      <div class="filter-row actions">
        <!-- 仅「查询」按钮触发过滤（不绑回车） -->
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
      </div>
    </div>

    <!-- ③ 列表工具行 -->
    <div class="list-toolbar">
      <span class="list-count">
        共 {{ total }} 条配置{{ isFiltered ? `（已过滤，全部 ${totalAll ?? total} 条）` : '' }}
      </span>
      <a-button type="primary" @click="openAdd">
        <template #icon><PlusOutlined /></template>添加
      </a-button>
    </div>

    <!-- ④ 配置列表（服务端分页） -->
    <a-table :data-source="list" :columns="columns" :loading="loading" row-key="companyId"
      size="small" :pagination="tablePagination" :scroll="{ x: 890 }" @change="handleTableChange">
      <template #emptyText>暂无配置</template>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'company'">
          <div>{{ record.companyName || '-' }}</div>
          <div class="text-gray">{{ record.companyId }}</div>
        </template>

        <template v-else-if="column.key === 'maskedApp'">
          <a class="link" @click="openDetail(record)">{{ record.maskedAppCount }}</a>
        </template>

        <template v-else-if="column.key === 'appCompany'">
          <div v-if="!record.appCompanies?.length">-</div>
          <div v-else-if="record.appCompanies.length === 1">
            <div>{{ record.appCompanies[0].companyName || '-' }}</div>
            <div class="text-gray">{{ record.appCompanies[0].companyId }}</div>
          </div>
          <a-tooltip v-else placement="right">
            <template #title>
              <div v-for="c in record.appCompanies" :key="c.companyId">
                {{ c.companyName }} {{ c.companyId }}
              </div>
            </template>
            <a>{{ record.appCompanies.length }} 个企业</a>
          </a-tooltip>
        </template>

        <template v-else-if="column.key === 'updated'">
          <div>{{ formatTime(record.updatedAt) }}</div>
          <div class="text-gray">{{ record.updatedBy || '-' }}</div>
        </template>

        <template v-else-if="column.key === 'action'">
          <a class="link" @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm ok-text="删除" cancel-text="取消" @confirm="handleDelete(record)">
            <template #title>
              <div>确认删除该屏蔽配置？</div>
              <div class="pop-desc">删除后该企业对应的 App 绑定数据将恢复统计。</div>
            </template>
            <a class="danger">删除</a>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <!-- 明细弹窗 / 添加编辑弹窗 -->
    <MaskDetailModal v-model:open="detailOpen" :company-id="detailCompanyId" />
    <MaskFormModal v-model:open="formOpen" :record="formRecord" @saved="handleSaved" />
  </a-drawer>
</template>

<style scoped>
.info-alert {
  margin-bottom: 12px;
}
.filter-card {
  background: #fafafa;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;
}
.filter-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.filter-row + .filter-row {
  margin-top: 8px;
}
/* 查询 / 重置 独占一行并右对齐（3+3 条件行之后），避免与条件挤在一行 */
.filter-row.actions {
  justify-content: flex-end;
}
.filter-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}
.list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.list-count {
  font-size: 13px;
  color: #606266;
}
.list-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.text-gray {
  color: #909399;
  font-size: 12px;
}
.link {
  color: #1677ff;
}
.danger {
  color: #ff4d4f;
}
.pop-desc {
  color: #909399;
  font-size: 12px;
}
</style>
