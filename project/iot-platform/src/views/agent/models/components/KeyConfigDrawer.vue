<template>
  <a-drawer
    :open="drawerVisible"
    title="API Key 配置"
    :size="780"
    :footer-style="{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }"
    destroy-on-hidden
    @update:open="(val) => { drawerVisible = val }"
  >
    <div v-if="model" class="model-info">
      <a-descriptions :column="2" bordered size="small" :items="modelDescriptions" />
    </div>

    <a-divider />

    <div class="key-table-header">
      <span class="title">API Key 列表</span>
      <a-button type="primary" size="small" @click="addKey"><template #icon><PlusOutlined /></template>添加 Key</a-button>
    </div>

    <a-table :data-source="keyList" :columns="columns" bordered size="small"
      :row-key="(r) => String(r._tempId ?? r.id)" :pagination="false" style="margin-top: 12px">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'keyName'">
          <a-input v-model:value="record.keyName" placeholder="请输入 Key 名称" size="small" />
        </template>
        <template v-else-if="column.key === 'keyValue'">
          <a-input v-model:value="record.keyValue" placeholder="请输入 Key 值" size="small" />
        </template>
        <template v-else-if="column.key === 'default'">
          <a-radio
            :checked="defaultKeyId === (record.id || record._tempId)"
            @change="() => setDefault(record)"
          />
        </template>
        <template v-else-if="column.key === 'callCount'">
          {{ record.callCount ?? '-' }}
        </template>
        <template v-else-if="column.key === 'successRate'">
          {{ record.successRate != null ? record.successRate + '%' : '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" danger size="small" class="p-0" @click="removeKey(index)"><template #icon><DeleteOutlined /></template>删除</a-button>
        </template>
      </template>
    </a-table>

    <a-empty v-if="keyList.length === 0" description="暂无 API Key，请添加" />

    <template #footer>
      <a-button @click="drawerVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="saveLoading" @click="handleSave"><template #icon><SaveOutlined /></template>保存配置</a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { getAiModelKeyList, batchSaveKeys } from '@/api/agent/models.js'

const { message } = App.useApp()

const emit = defineEmits(['success'])
const drawerVisible = ref(false)
const saveLoading = ref(false)
const model = ref(null)
const keyList = ref([])
const defaultKeyId = ref(null)

const modelDescriptions = computed(() => {
  if (!model.value) return []
  return [
    { key: 'provider', label: 'Provider', content: model.value.provider },
    { key: 'model', label: 'Model', content: model.value.model },
    { key: 'apiUrl', label: 'API 地址', span: 2, content: model.value.apiUrl },
  ]
})

const columns = [
  { title: 'Key 名称', key: 'keyName', width: 140 },
  { title: 'Key 值', key: 'keyValue', width: 200 },
  { title: '默认', key: 'default', width: 70, align: 'center' },
  { title: '调用次数', key: 'callCount', width: 100 },
  { title: '成功率', key: 'successRate', width: 90 },
  { title: '操作', key: 'action', width: 80, align: 'center' },
]

let tempIdCounter = 0

async function open(m) {
  model.value = m
  defaultKeyId.value = null
  keyList.value = []
  drawerVisible.value = true

  if (m && m.id) {
    try {
      const res = await getAiModelKeyList(m.id)
      if (res.code === 0 || res.code === 200) {
        const list = res.data?.list || []
        keyList.value = list.map(k => ({ ...k }))
        const def = list.find(k => k.isDefault === 1 || k.isDefault === true)
        if (def) defaultKeyId.value = def.id
      }
    } catch (e) {
      message.error(e.message || e)
    }
  }
}

function addKey() {
  const tempId = 'temp_' + (++tempIdCounter)
  keyList.value.push({
    _tempId: tempId,
    id: tempId,
    keyName: '',
    keyValue: '',
    isDefault: 0,
  })
}

function removeKey(index) {
  const row = keyList.value[index]
  const keyId = String(row.id || row._tempId)
  if (keyId && keyId === String(defaultKeyId.value)) {
    message.warning('默认 Key 不可删除')
    return
  }
  keyList.value.splice(index, 1)
}

function setDefault(row) {
  keyList.value.forEach(k => {
    k.isDefault = (k.id === row.id || k._tempId === row._tempId) ? 1 : 0
  })
  defaultKeyId.value = row.id || row._tempId
}

async function handleSave() {
  // validate
  for (const k of keyList.value) {
    if (!k.keyName) { message.warning('Key 名称不能为空'); return }
    if (!k.keyValue) { message.warning('Key 值不能为空'); return }
  }

  saveLoading.value = true
  try {
    const modelId = model.value.id
    const currents = keyList.value

    // 全量覆盖：前端只需传当前列表，后端在事务内先全删再插入
    const savePayload = currents.map(k => ({
      id: k._tempId ? 0 : k.id,
      modelId,
      keyName: k.keyName,
      keyValue: k.keyValue,
      isDefault: k.isDefault || 0,
    }))

    const batchRes = await batchSaveKeys({ modelId, keys: savePayload })
    if (batchRes.code !== 0 && batchRes.code !== 200) return

    message.success('保存成功')
    drawerVisible.value = false
    emit('success')
  } catch (e) {
    message.error(e.message || e)
  } finally {
    saveLoading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped>
.model-info {
  margin-bottom: 0;
}
.key-table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.key-table-header .title {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}
</style>
