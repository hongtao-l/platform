<script setup>
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, ProfileOutlined, UndoOutlined, SettingOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getCrmCustomerList, restoreCrmCustomer, getCrmTagCategoryList } from '@/api/customer/crm.js'
import TagGroup from './TagGroup.vue'

const { message, modal } = App.useApp()

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue', 'restore'])
const router = useRouter()
const tagCategories = ref([])

const visible = ref(false)
watch(() => props.modelValue, async v => { visible.value = v; if (v) { tagCategories.value = (await getCrmTagCategoryList()).data?.list || []; getList() } })
watch(visible, v => emit('update:modelValue', v))

const searchKeyword = ref(''), searchCompanyId = ref(''), loading = ref(false)
const tableData = ref([]), page = ref(1), pageSize = ref(20), total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

function getTagGroup(tags, catId) { if (!Array.isArray(tags)) return []; return tags.find(t => t?.categoryId === catId)?.tags || [] }
function fmtTime(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm') : '-' }

async function getList() {
  loading.value = true
  try {
    const params = { status: 'archived', page: page.value, pageSize: pageSize.value }
    const kw = (searchKeyword.value || '').trim()
    const cid = (searchCompanyId.value || '').trim()
    if (kw) params.keyword = kw
    if (cid) params.companyId = cid
    const res = await getCrmCustomerList(params)
    tableData.value = res.data?.list || []; total.value = res.data?.page?.totalCount || 0
  } finally { loading.value = false }
}

function handleRestore(companyId) {
  modal.confirm({
    title: '确认恢复该客户？',
    content: '恢复后可继续编辑',
    okText: '恢复',
    cancelText: '取消',
    onOk: async () => {
      try {
        const rr = await restoreCrmCustomer(companyId)
        if (rr.code === 0) { message.success('已恢复'); getList(); emit('restore') }
      } catch {}
    },
  })
}

function goDetail(id) { visible.value = false; router.push(`/customer/crm/detail/${id}`) }
function handleQuery() { page.value = 1; getList() }

const columns = computed(() => {
  const base = [
    { title: '企业名称', key: 'companyName', width: 230, dataIndex: 'companyName', ellipsis: true },
    { title: '企业别名', key: 'aliasName', width: 160, dataIndex: 'aliasName', ellipsis: true },
    ...tagCategories.value.map(c => ({ title: c.name, key: 'tag_cat_' + c.id, width: 160 })),
    { title: '责任人', key: 'responsibleUserName', width: 100, dataIndex: 'responsibleUserName' },
    { title: '归档时间', key: 'archivedAt', width: 150 },
    { title: '操作', key: 'action', width: 150, fixed: 'right' },
  ]
  return base
})

// 横向滚动：列宽总和 + 余量（tag 分类列动态增减，避免列被挤压）
const scrollX = computed(() => {
  const sum = columns.value.reduce((acc, col) => acc + (col.width || 0), 0)
  return sum + 60
})
</script>

<template>
  <a-drawer v-model:open="visible" placement="right" :size="960" title="归档客户" :mask="{ closable: false }">
    <div class="mb-16" style="display:flex;gap:8px;align-items:center">
      <a-input v-model:value="searchKeyword" placeholder="请输入企业名称或别名" allow-clear style="width:240px" />
      <a-input v-model:value="searchCompanyId" placeholder="请输入企业ID" allow-clear style="width:200px" />
      <a-button type="primary" @click="handleQuery"><template #icon><SearchOutlined /></template>查询</a-button>
      <a-button @click="searchKeyword='';searchCompanyId='';handleQuery()"><template #icon><ReloadOutlined /></template>重置</a-button>
    </div>
    <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: scrollX }" row-key="companyId" size="middle"
      :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'companyName'">
          <a-button type="link" class="p-0 company-name-btn" @click="goDetail(record.companyId)"><template #icon><SettingOutlined /></template><span class="company-name-text">{{ record.companyName }}</span></a-button>
        </template>
        <template v-else-if="String(column.key).startsWith('tag_cat_')">
          <TagGroup :tags="getTagGroup(record.tags, Number(String(column.key).split('_')[2]))" :max-show="2" />
        </template>
        <template v-else-if="column.key === 'archivedAt'">
          {{ fmtTime(record.archivedAt) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" class="p-0" @click="goDetail(record.companyId)"><template #icon><ProfileOutlined /></template>详情</a-button>
          <a-button type="link" class="p-0" @click="handleRestore(record.companyId)"><template #icon><UndoOutlined /></template>恢复</a-button>
        </template>
      </template>
      <template #emptyText><a-empty description="暂无归档客户" /></template>
    </a-table>
  </a-drawer>
</template>

<style scoped>
.company-name-btn {
  max-width: 100%;
  overflow: hidden;
}
.company-name-text {
  display: inline-block;
  max-width: 230px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
</style>
