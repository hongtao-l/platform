<template>
  <hm-container>
    <a-card variant="borderless">
      <div class="flex items-center justify-end mb-16">
        <a-button v-hasPermi="'agent:models:add'" type="primary" @click="handleCreate"><template #icon><PlusOutlined /></template>新建模型</a-button>
      </div>

      <a-table
        :loading="loading"
        :data-source="tableData"
        :columns="columns"
        row-key="id"
        bordered
        :scroll="{ x: 1600 }"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'provider'">
            <a-tag color="blue">{{ record.provider || '-' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'model'">
            <code>{{ record.model || '-' }}</code>
          </template>
          <template v-else-if="column.key === 'apiUrl'">
            <span class="api-url">{{ record.apiUrl || '-' }}</span>
            <a-button
              v-if="record.apiUrl"
              link
              size="small"
              type="primary"
              class="p-0"
              @click="copyText(record.apiUrl)"
            >
              <template #icon><CopyOutlined /></template>
            </a-button>
          </template>
          <template v-else-if="column.key === 'inputPrice'">
            {{ record.inputPrice != null ? record.inputPrice : '-' }}
          </template>
          <template v-else-if="column.key === 'outputPrice'">
            {{ record.outputPrice != null ? record.outputPrice : '-' }}
          </template>
          <template v-else-if="column.key === 'keyCount'">
            <a-tag :color="record.keyCount ? 'success' : 'default'">
              {{ record.keyCount || 0 }} 个
            </a-tag>
          </template>
          <template v-else-if="column.key === 'regions'">
            <template v-if="record.regions">
              <a-tag
                v-for="(r, idx) in parseRegions(record.regions)"
                :key="idx"
                color="success"
                style="margin-right:4px;margin-bottom:2px;"
              >
                {{ r.RegionName }}
              </a-tag>
            </template>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-button type="link" size="small" class="p-0" @click="handleConfigKeys(record)"><template #icon><KeyOutlined /></template>配置 API Key</a-button>
              <a-button v-hasPermi="'agent:models:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button v-hasPermi="'agent:models:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>

      <a-empty v-if="!loading && tableData.length === 0" description="暂无模型数据" />

      <div v-if="tableData.length > 0" class="pagination-wrap">
        共 {{ tableData.length }} 条记录
      </div>
    </a-card>

    <ModelFormDrawer ref="formDrawerRef" @success="getList" />
    <KeyConfigDrawer ref="keyDrawerRef" @success="getList" />
  </hm-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, PlusOutlined, EditOutlined, DeleteOutlined, KeyOutlined } from '@antdv-next/icons'
import { getAiModelList, deleteAiModel } from '@/api/agent/models.js'
import ModelFormDrawer from './components/ModelFormDrawer.vue'
import KeyConfigDrawer from './components/KeyConfigDrawer.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const formDrawerRef = ref(null)
const keyDrawerRef = ref(null)

const columns = [
  { title: 'API Provider', key: 'provider', width: 140 },
  { title: 'Model', key: 'model', width: 160 },
  { title: 'API 地址', key: 'apiUrl', width: 220 },
  { title: '输入（元/百万token）', key: 'inputPrice', width: 160, align: 'right' },
  { title: '输出（元/百万token）', key: 'outputPrice', width: 160, align: 'right' },
  { title: 'API Key', key: 'keyCount', width: 100, align: 'center' },
  { title: '服务区域', key: 'regions', width: 180 },
  { title: '操作', key: 'action', width: 240, align: 'center', fixed: 'right' },
]

async function getList() {
  loading.value = true
  try {
    const res = await getAiModelList({ page: 1, pageSize: 999 })
    if (res.code === 0 || res.code === 200) {
      tableData.value = res.data?.list || []
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    loading.value = false
  }
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    message.success('已复制')
  }).catch(() => {
    message.error('复制失败')
  })
}

function parseRegions(regionsStr) {
  try { return typeof regionsStr === 'string' ? JSON.parse(regionsStr) : (regionsStr || []) } catch { return [] }
}

function handleCreate() {
  formDrawerRef.value?.open('create')
}

function handleEdit(row) {
  formDrawerRef.value?.open('edit', row)
}

function handleConfigKeys(row) {
  keyDrawerRef.value?.open(row)
}

async function handleDelete(row) {
  modal.confirm({
    title: '提示',
    content: '确认删除该模型？删除后相关 API Key 也将失效。',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const res = await deleteAiModel(row.id)
        if (res.code !== 0 && res.code !== 200) return
        message.success('已删除')
        getList()
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.api-url {
  margin-right: 4px;
  word-break: break-all;
}
.pagination-wrap {
  text-align: right;
  margin-top: 12px;
  font-size: 13px;
  color: #909399;
}
</style>
