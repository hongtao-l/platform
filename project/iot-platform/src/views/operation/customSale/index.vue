<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, SearchOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app'
import companyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import { getCustomSaleEntryList, deleteCustomSaleEntry } from '@/api/operation/customSale.js'
import EntryDialog from './components/EntryDialog.vue'

const router = useRouter()
const appStore = useAppStore()
const { message, modal } = App.useApp()

const isPlatform = computed(() => appStore.isPlatform)

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 平台视角：按企业筛选
const filterCompanyId = ref('')

const dialogVisible = ref(false)
const editData = ref(null)

const columns = computed(() => {
  const cols = []
  if (isPlatform.value) {
    cols.push({ title: '所属企业', key: 'company', width: 220 })
  }
  cols.push(
    { title: '功能入口', key: 'entry', width: 260 },
    { title: '排序', key: 'sortOrder', width: 90, align: 'center' },
    { title: '套餐配置', key: 'packageCount', width: 120, align: 'center' },
    { title: '操作', key: 'action', width: 200, align: 'center', fixed: 'right' },
  )
  return cols
})

const scrollX = computed(() => (isPlatform.value ? 1100 : 880))

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

async function fetchList() {
  loading.value = true
  try {
    const res = await getCustomSaleEntryList({
      companyId: filterCompanyId.value || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      list.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  filterCompanyId.value = ''
  page.value = 1
  fetchList()
}

function handleAdd() {
  editData.value = null
  dialogVisible.value = true
}

function handleEdit(row) {
  editData.value = row
  dialogVisible.value = true
}

function goConfig(row) {
  router.push({ path: '/operation/custom-sale/config', query: { entryId: row.id } })
}

function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确定删除功能入口「${row.name}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCustomSaleEntry(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchList()
      }
    },
  })
}

fetchList()
</script>

<template>
  <hmContainer>
    <div class="page-breadcrumb">运营管理 / 套餐售卖 / 自定义售卖</div>
    <a-card variant="borderless">
      <template #title>
        <div class="card-title">
          <span class="text-lg font-600">功能入口</span>
          <a-button v-hasPermi="'operation:customSale:add'" type="primary" @click="handleAdd">
            <template #icon><PlusOutlined /></template>新增功能入口
          </a-button>
        </div>
      </template>

      <p class="card-desc">
        功能入口为企业 App 上的售卖位置，由企业自定义；点「套餐配置」进入该入口的套餐售卖清单。
      </p>

      <div v-if="isPlatform" class="filter-bar">
        <companyAllSelect v-model="filterCompanyId" placeholder="请选择所属企业" style="width: 320px" />
        <a-space :size="8">
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">重置</a-button>
        </a-space>
      </div>

      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        :scroll="{ x: scrollX }"
        :pagination="tablePagination"
        row-key="id"
        size="middle"
        bordered
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'company'">
            <div>{{ record.companyName || '-' }}</div>
            <div class="sub-text">{{ record.companyId }}</div>
          </template>

          <template v-else-if="column.key === 'entry'">
            <div class="name-cell">{{ record.name }}</div>
            <div class="sub-text">{{ record.code }}</div>
          </template>

          <template v-else-if="column.key === 'sortOrder'">
            {{ record.sortOrder }}
          </template>

          <template v-else-if="column.key === 'packageCount'">
            <a-button type="link" size="small" class="p-0" @click="goConfig(record)">
              <template #icon><EyeOutlined /></template>{{ record.packageCount || 0 }} 个套餐
            </a-button>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="goConfig(record)">
                <template #icon><EyeOutlined /></template>配置
              </a-button>
              <a-button v-hasPermi="'operation:customSale:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)">
                <template #icon><EditOutlined /></template>编辑
              </a-button>
              <a-button v-hasPermi="'operation:customSale:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                <template #icon><DeleteOutlined /></template>删除
              </a-button>
            </a-space>
          </template>
        </template>

        <template #emptyText>
          <a-empty description="暂无功能入口，点击右上角『新增功能入口』" />
        </template>
      </a-table>
    </a-card>

    <EntryDialog v-model="dialogVisible" :is-platform="isPlatform" :edit-data="editData" @refresh="fetchList" />
  </hmContainer>
</template>

<style scoped>
.page-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #909399;
}

.card-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-desc {
  margin: 0 0 16px;
  padding-bottom: 12px;
  font-size: 13px;
  line-height: 20px;
  color: #909399;
  border-bottom: 1px solid #f0f0f0;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}

.name-cell {
  font-weight: 600;
  color: #303133;
}

.sub-text {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}
</style>
