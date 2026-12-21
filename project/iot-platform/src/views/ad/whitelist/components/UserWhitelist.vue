<template>
  <div class="user-whitelist">
    <a-card>
      <a-form :model="filterForm" layout="inline" class="search-form">
        <a-form-item>
          <a-select placeholder="请选择筛选类型" v-model:value="filterForm.searchType" :options="searchTypeOptions" style="width:110px" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="filterForm.keyword" placeholder="请输入关键词" allow-clear style="width:240px" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch" class="mr-8">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>
    <a-card class="mt-12">
      <div class="mb-12">
        <a-button type="primary" @click="handleAdd">
          <template #icon><PlusOutlined /></template>添加用户
        </a-button>
      </div>
      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
        row-key="id" :scroll="{ x: 800 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'userAdTagKey'">
            {{ record.userAdTagKey || '—' }}
          </template>
          <template v-else-if="column.key === 'expiration'">
            {{ record.expirationDays ? record.expirationDays + '天' : '永久' }}
          </template>
          <template v-else-if="column.key === 'endTime'">
            {{ formatTime(record.endTime) }}
          </template>
          <template v-else-if="column.key === 'remark'">
            {{ record.remark || '—' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无白名单记录" />
        </template>
      </a-table>
    </a-card>

    <a-drawer v-model:open="drawerVisible" title="添加用户" :size="650" destroy-on-hidden>
      <a-form layout="vertical">
        <a-form-item label="UID" required>
          <a-textarea v-model:value="form.uidText" :rows="6" placeholder="每行一个UID，支持批量输入" />
        </a-form-item>
        <a-form-item label="广告策略" required>
          <a-select v-model:value="form.userAdTagKey" style="width:200px"
            :options="AD_TAG_KEY_OPTIONS.map(item => ({ ...item, label: item.label, value: item.value }))" />
        </a-form-item>
        <a-form-item label="生效时长">
          <a-input v-model:value="form.expirationDays" placeholder="天（不填则默认9999天）" style="width:200px" />
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model:value="form.remark" placeholder="备注" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="drawerVisible = false">
          <template #icon><CloseOutlined /></template>取消
        </a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleSubmit">
          <template #icon><CheckOutlined /></template>保存
        </a-button>
      </template>
    </a-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from "vue"
import { App } from "antdv-next"
import { SearchOutlined, ReloadOutlined, PlusOutlined, DeleteOutlined, CloseOutlined, CheckOutlined } from "@antdv-next/icons"
import { listAdWhitelistUser, addAdWhitelistUser, deleteAdWhitelistUser } from "@/api/ad/whitelist.js"
import { AD_TAG_KEY_OPTIONS, AD_TAG_KEY_DEFAULT } from "../constants.js"
import dayjs from "dayjs"

const { message, modal } = App.useApp()

const formatTime = (ts) => ts ? dayjs.unix(ts).format("YYYY-MM-DD HH:mm:ss") : "-"

const searchTypeOptions = [
  { label: 'UID', value: 'uid' },
  { label: '用户账号', value: 'account' },
]

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const drawerVisible = ref(false)
const submitLoading = ref(false)

const filterForm = reactive({ searchType: "uid", keyword: "" })
const form = reactive({ uidText: "", userAdTagKey: AD_TAG_KEY_DEFAULT, expirationDays: "", remark: "" })

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (filterForm.keyword) {
      params[filterForm.searchType] = filterForm.keyword
    }
    const res = await listAdWhitelistUser(params)
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.total || 0
  } finally { loading.value = false }
}

function handleSearch() { page.value = 1; getList() }
function handleReset() { filterForm.keyword = ""; filterForm.searchType = "uid"; handleSearch() }

function handleAdd() {
  form.uidText = ""
  form.userAdTagKey = AD_TAG_KEY_DEFAULT
  form.expirationDays = ""
  form.remark = ""
  drawerVisible.value = true
}

async function handleSubmit() {
  const uids = form.uidText.split("\n").map(s => s.trim()).filter(Boolean)
  if (!uids.length) { message.warning("请至少输入一个UID"); return }
  submitLoading.value = true
  try {
    const res = await addAdWhitelistUser({
      uids,
      userAdTagKey: form.userAdTagKey,
      expirationDays: form.expirationDays ? Number(form.expirationDays) : undefined,
      remark: form.remark || undefined,
    })
    if (res.code !== 0) return
    message.success("添加成功")
    drawerVisible.value = false
    getList()
  } finally { submitLoading.value = false }
}

function handleDelete(row) {
  modal.confirm({
    title: '提示',
    content: '确认删除该白名单记录？',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteAdWhitelistUser({ id: row.id })
      if (res.code !== 0) return
      message.success("删除成功")
      getList()
    },
  })
}

onMounted(getList)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

const columns = [
  { title: '用户ID', dataIndex: 'uid', key: 'uid', width: 160 },
  { title: '用户账号', dataIndex: 'account', key: 'account', width: 160 },
  { title: '有效期', dataIndex: 'expirationDays', key: 'expiration', width: 100 },
  { title: '结束时间', dataIndex: 'endTime', key: 'endTime', width: 180 },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 140 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' },
]
</script>
<style scoped>
.text-gray { font-size: 12px; color: #909399; }
.search-form { flex-wrap: wrap; row-gap: 8px; }
.search-form :deep(.ant-form-item) { margin-bottom: 0; }
</style>
