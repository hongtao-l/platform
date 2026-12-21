<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ArrowLeftOutlined } from '@antdv-next/icons'
import editHeader from '@/components/editHeader/index.vue'
import {
  getCustomSaleEntryDetail,
  getCustomSalePackageList,
  deleteCustomSalePackage,
} from '@/api/operation/customSale.js'
import { regionLabel, parseReleaseArea, platformCostText } from './helper.js'
import CategoryTree from './components/CategoryTree.vue'
import SelectPackageDialog from './components/SelectPackageDialog.vue'
import EditPackageDialog from './components/EditPackageDialog.vue'
import PriceCell from './components/PriceCell.vue'

const route = useRoute()
const router = useRouter()
const { message, modal } = App.useApp()

const entryId = ref(route.query.entryId ? Number(route.query.entryId) : 0)

const notFound = ref(false)
const entryInfo = ref({})

// 左侧选中视图
const view = ref({ type: 'all', id: null })

const keywordInput = ref('')
const keyword = ref('')

const list = ref([])
const loading = ref(false)
const total = ref(0)

const addDialogVisible = ref(false)
const editDialogVisible = ref(false)
const editData = ref(null)
// 套餐增删改后需同步刷新左侧分类树的节点统计
const categoryTreeRef = ref(null)

const columns = [
  { title: '套餐信息', key: 'packageInfo', width: 200 },
  { title: '应用方向', key: 'applicationDirection', width: 90, align: 'center' },
  { title: '上架 App', key: 'apps', width: 200 },
  { title: '售卖区域', key: 'releaseArea', width: 130 },
  { title: '订阅类型', key: 'subscriptionType', width: 150 },
  { title: '国内售价', key: 'priceCny', width: 130 },
  { title: '海外售价', key: 'priceUsd', width: 170 },
  { title: '套餐底价', key: 'platformCost', width: 150 },
  { title: '归属分类', key: 'categoryName', width: 130 },
  { title: '操作', key: 'action', width: 130, align: 'center', fixed: 'right' },
]

const viewName = computed(() => {
  if (view.value.type === 'all') return '所有分类'
  if (view.value.type === 'uncategorized') return '未分类'
  return entryInfo.value.name ? '当前分类' : '当前分类'
})

// 视图 → 后端 categoryId：all=-1（所有分类）、uncategorized=0、category=具体ID
const categoryIdParam = computed(() => {
  if (view.value.type === 'all') return -1
  if (view.value.type === 'uncategorized') return 0
  return view.value.id
})

async function fetchEntry() {
  try {
    const res = await getCustomSaleEntryDetail(entryId.value)
    if (res.code === 0 && res.data) {
      entryInfo.value = res.data
    } else {
      notFound.value = true
    }
  } catch (e) {
    notFound.value = true
  }
}

async function fetchPackages() {
  if (notFound.value) return
  loading.value = true
  try {
    const res = await getCustomSalePackageList({
      entryId: entryId.value,
      categoryId: categoryIdParam.value,
      keyword: keyword.value || undefined,
    })
    if (res.code === 0) {
      list.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  keyword.value = keywordInput.value.trim()
  fetchPackages()
}

function handleReset() {
  keywordInput.value = ''
  keyword.value = ''
  fetchPackages()
}

function handleEdit(row) {
  editData.value = row
  editDialogVisible.value = true
}

function handleRemove(row) {
  modal.confirm({
    title: '移除确认',
    content: `确定要移除套餐「${row.packageName}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCustomSalePackage(row.id)
      if (res.code === 0) {
        message.success('移除成功')
        await refreshAll()
      }
    },
  })
}

function goBack() {
  router.push('/operation/custom-sale')
}

function getApplicationDirectionText(direction) {
  return { 1: '设备', 2: '用户' }[direction] ?? '-'
}

function areaText(row) {
  // 兼容后端字段为字符串（历史 base64 脏数据）或数组
  return parseReleaseArea(row.releaseArea).map((a) => regionLabel(a)).join(' / ') || '-'
}

async function refreshAll() {
  await Promise.all([fetchEntry(), fetchPackages(), categoryTreeRef.value?.reload()])
}

onMounted(() => {
  if (!entryId.value) {
    message.error('缺少功能入口参数')
    goBack()
    return
  }
  refreshAll()
})
</script>

<template>
  <hmContainer hide-title>
    <a-card variant="borderless">
      <template #title>
        <editHeader :title="entryInfo.name || '功能入口'">
          <template #extra>
            <a-space :size="8">
              <a-button @click="goBack">
                <template #icon><ArrowLeftOutlined /></template>返回列表
              </a-button>
              <a-button v-if="!notFound" type="primary" @click="addDialogVisible = true">
                <template #icon><PlusOutlined /></template>添加套餐
              </a-button>
            </a-space>
          </template>
        </editHeader>
        <p v-if="!notFound" class="entry-desc">
          编码：{{ entryInfo.code }} · 共 {{ entryInfo.packageCount || 0 }} 个套餐 · {{ entryInfo.categoryCount || 0 }} 个分类
        </p>
      </template>

      <a-result v-if="notFound" status="404" title="404" sub-title="功能入口不存在或无权访问">
        <template #extra>
          <a-button type="primary" @click="goBack">返回列表</a-button>
        </template>
      </a-result>

      <div v-else class="config-body">
        <div class="config-left">
          <CategoryTree ref="categoryTreeRef" v-model:view="view" :entry-id="entryId" @refresh="refreshAll" />
        </div>

        <div class="config-right">
          <div class="query-bar">
            <a-input
              v-model:value="keywordInput"
              placeholder="请输入套餐名称或套餐ID"
              allow-clear
              style="width: 220px"
              @press-enter="handleSearch"
            />
            <a-space :size="8">
              <a-button type="primary" @click="handleSearch">
                <template #icon><SearchOutlined /></template>查询
              </a-button>
              <a-button @click="handleReset">重置</a-button>
            </a-space>
            <span class="view-name">{{ viewName }} · {{ total }} 个套餐</span>
          </div>

          <a-table
            :data-source="list"
            :columns="columns"
            :loading="loading"
            :scroll="{ x: 1480 }"
            :pagination="false"
            row-key="id"
            bordered
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'packageInfo'">
                <div class="package-info">
                  <div class="package-name">{{ record.packageName || '（套餐已失效）' }}</div>
                  <div class="package-id">{{ record.packageId }}</div>
                </div>
              </template>

              <template v-else-if="column.key === 'applicationDirection'">
                {{ getApplicationDirectionText(record.applicationDirection) }}
              </template>

              <template v-else-if="column.key === 'apps'">
                <div class="tag-wrap">
                  <a-tag v-for="(app, idx) in record.apps || []" :key="app.appCode || idx" color="blue">
                    {{ app.appName }}<template >({{ app.appIds.length }})</template>
                  </a-tag>
                  <span v-if="!(record.apps || []).length">-</span>
                </div>
              </template>

              <template v-else-if="column.key === 'releaseArea'">
                {{ areaText(record) }}
              </template>

              <template v-else-if="column.key === 'subscriptionType'">
                <a-tag v-if="record.isFree === 1" color="green">免费套餐</a-tag>
                <template v-else>
                  <a-tag v-if="record.isSubscription === 1" color="blue" class="mr-4">订阅制</a-tag>
                  <a-tag v-if="record.isNoSubscription === 1" color="orange">非订阅</a-tag>
                  <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                </template>
              </template>

              <template v-else-if="column.key === 'priceCny'">
                <PriceCell :record="record" />
              </template>

              <template v-else-if="column.key === 'priceUsd'">
                <PriceCell :record="record" overseas />
              </template>

              <template v-else-if="column.key === 'platformCost'">
                <span>{{ platformCostText(record) }}</span>
              </template>

              <template v-else-if="column.key === 'categoryName'">
                {{ record.categoryName || '未分类' }}
              </template>

              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
                    <template #icon><EditOutlined /></template>编辑
                  </a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="handleRemove(record)">
                    <template #icon><DeleteOutlined /></template>移除
                  </a-button>
                </a-space>
              </template>
            </template>

            <template #emptyText>
              <a-empty description="该分类下暂无套餐" />
            </template>
          </a-table>
        </div>
      </div>
    </a-card>

    <SelectPackageDialog
      v-model="addDialogVisible"
      :entry-id="entryId"
      :company-id="String(entryInfo.companyId || '')"
      @refresh="refreshAll"
    />
    <EditPackageDialog
      v-model="editDialogVisible"
      :entry-id="entryId"
      :company-id="String(entryInfo.companyId || '')"
      :edit-data="editData"
      @refresh="refreshAll"
    />
  </hmContainer>
</template>

<style scoped>
.entry-desc {
  margin: 0;
  padding: 8px 0 0;
  font-size: 13px;
  color: #909399;
}

.config-body {
  display: flex;
  gap: 16px;
  min-height: 520px;
}

.config-left {
  flex: 0 0 300px;
  width: 300px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
}

.config-right {
  flex: 1;
  min-width: 0;
}

.query-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}

.view-name {
  margin-left: auto;
  padding: 2px 10px;
  font-size: 12px;
  color: #1677ff;
  background: #e6f4ff;
  border-radius: 10px;
}

.package-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.package-name {
  font-weight: 600;
  color: #303133;
}

.package-id {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}

.tag-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
