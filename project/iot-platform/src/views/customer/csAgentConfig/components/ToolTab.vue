<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined } from '@antdv-next/icons'
import { bindAgentTool, getAgentTools, unbindAgentTool } from '@/api/customer/ent/csAgent.js'

const props = defineProps({ agentId: { type: Number, required: true } })
const { message, modal } = App.useApp()

const tools = ref([])
const loading = ref(false)
const bindOpen = ref(false)
const bindSaving = ref(false)
const selectedToolIds = ref([])

const boundTools = computed(() => tools.value.filter((t) => t.bound))
const unboundOptions = computed(() =>
  tools.value.filter((t) => !t.bound).map((t) => ({ value: t.id, label: `${t.name}（${t.toolType}）` }))
)

const columns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '类型', dataIndex: 'toolType', key: 'toolType', width: 100, align: 'center' },
  { title: '分类', dataIndex: 'category', key: 'category', width: 140 },
  { title: '操作', key: 'action', width: 100, align: 'center' },
]

async function fetchTools() {
  loading.value = true
  try {
    const res = await getAgentTools(props.agentId)
    if (res.code !== 0) return
    tools.value = res.data?.list || []
  } finally {
    loading.value = false
  }
}

function openBind() {
  selectedToolIds.value = []
  bindOpen.value = true
}

async function submitBind() {
  if (!selectedToolIds.value.length) {
    message.warning('请选择工具')
    return
  }
  bindSaving.value = true
  try {
    for (const toolId of selectedToolIds.value) {
      const res = await bindAgentTool(props.agentId, toolId)
      if (res.code !== 0) return
    }
    message.success('绑定成功')
    bindOpen.value = false
    fetchTools()
  } finally {
    bindSaving.value = false
  }
}

function unbind(tool) {
  modal.confirm({
    title: '确认解绑',
    content: `确定从当前智能体解绑工具「${tool.name}」吗？`,
    okText: '解绑',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await unbindAgentTool(props.agentId, tool.id)
      if (res.code !== 0) return
      message.success('已解绑')
      fetchTools()
    },
  })
}

onMounted(fetchTools)
</script>

<template>
  <div>
    <a-alert
      class="mb-12"
      type="warning"
      show-icon
      :closable="false"
      message="TODO：功能开发中"
    />
    <div class="flex items-center gap-12 mb-12">
      <a-button type="primary" @click="openBind">
        <template #icon><PlusOutlined /></template>
        绑定工具
      </a-button>
      <a-button @click="fetchTools">
        <template #icon><ReloadOutlined /></template>
        刷新
      </a-button>
    </div>

    <a-table :data-source="boundTools" :columns="columns" :loading="loading" row-key="id" bordered size="middle" :pagination="false">
      <template #emptyText>当前智能体尚未绑定工具</template>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'description'">{{ record.description || '-' }}</template>
        <template v-else-if="column.key === 'category'">{{ record.category || '-' }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" danger class="p-0" @click="unbind(record)">解绑</a-button>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="bindOpen" title="绑定工具" :width="560" :mask="{ closable: false }">
      <a-form layout="vertical">
        <a-form-item label="选择工具">
          <a-select
            v-model:value="selectedToolIds"
            mode="multiple"
            :options="unboundOptions"
            placeholder="可多选"
            show-search
            option-filter-prop="label"
          />
          <div v-if="!unboundOptions.length" class="hint mt-8">暂无可绑定的工具</div>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="bindOpen = false">取消</a-button>
          <a-button type="primary" :loading="bindSaving" :disabled="!unboundOptions.length" @click="submitBind">绑定</a-button>
        </a-space>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
.hint {
  font-size: 12px;
  color: #8a8d93;
}
</style>
