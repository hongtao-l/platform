<template>
  <a-modal
    v-model:open="visible"
    title="批量导入参数"
    :width="880"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="import-toolbar">
      <a-upload
        :before-upload="handleFile"
        accept=".json,application/json"
        :show-upload-list="false"
      >
        <a-button>选择 JSON 文件</a-button>
      </a-upload>
      <span class="tip">也可直接粘贴；请先按《物模型V4-参数JSON导入规范》预处理</span>
    </div>
    <a-textarea
      v-model:value="rawText"
      :rows="10"
      placeholder='粘贴参数 JSON，例如 {"params":[{"key":"temperature","name":"当前温度","dataType":"double","accessMode":"r","min":-20,"max":60,"step":0.1}]}'
    />

    <a-alert v-if="errors.length" type="error" show-icon class="mt-12">
      <template #message>校验未通过，共 {{ errors.length }} 个问题</template>
      <template #description>
        <div class="error-list">
          <div v-for="(err, index) in errors.slice(0, 50)" :key="index">{{ err }}</div>
          <div v-if="errors.length > 50">… 其余 {{ errors.length - 50 }} 条未展示</div>
        </div>
      </template>
    </a-alert>

    <template v-if="parsedList.length">
      <div class="preview-title">解析结果：共 {{ parsedList.length }} 个参数</div>
      <a-table
        :data-source="parsedList"
        :columns="columns"
        :pagination="false"
        row-key="_index"
        size="small"
        :scroll="{ x: 760 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'key'">
            <code class="font-mono">{{ record.key }}</code>
          </template>
          <template v-else-if="column.key === 'dataType'">
            {{ dataTypeLabel(record.dataType) }}
          </template>
          <template v-else-if="column.key === 'definition'">
            {{ formatDefinition(record) }}
          </template>
        </template>
      </a-table>
    </template>

    <template #footer>
      <a-button @click="visible = false">取消</a-button>
      <a-button @click="handleParse">解析预览</a-button>
      <a-button type="primary" :disabled="!canImport" @click="handleConfirm">确定导入</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { parseParamImport } from '../utils/paramImport'
import { dataTypeLabel, formatDefinition } from '../utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  // 当前能力项内已占用的标识（含嵌套字段）
  existingKeys: { type: Array, default: () => [] },
  // 当前能力项类型：服务/事件不保留 accessMode
  capabilityType: { type: Number, default: 1 }
})
const emit = defineEmits(['update:open', 'import'])
const { message } = App.useApp()

const visible = ref(false)
const rawText = ref('')
const parsedList = ref([])
const errors = ref([])

const canImport = computed(() => parsedList.value.length > 0 && errors.value.length === 0)

const columns = [
  { key: 'key', title: '参数标识', width: 190 },
  { key: 'name', title: '参数名称', dataIndex: 'name', width: 160 },
  { key: 'dataType', title: '数据类型', width: 120 },
  { key: 'definition', title: '数据定义', width: 260 }
]

watch(
  () => props.open,
  val => {
    visible.value = val
    if (val) reset()
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))
// JSON 内容变化后旧的解析结果失效，必须重新解析
watch(rawText, () => {
  parsedList.value = []
  errors.value = []
})

function reset() {
  rawText.value = ''
  parsedList.value = []
  errors.value = []
}

function readFileText(file) {
  if (typeof file.text === 'function') return file.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}

async function handleFile(file) {
  try {
    rawText.value = await readFileText(file)
  } catch (e) {
    message.error('读取文件失败，请直接粘贴 JSON 内容')
  }
  // 阻止组件自动上传
  return false
}

function handleParse() {
  const result = parseParamImport(rawText.value, {
    existingKeys: props.existingKeys,
    capabilityType: props.capabilityType
  })
  parsedList.value = result.list.map((param, index) => ({ ...param, _index: index }))
  errors.value = result.errors
  if (result.errors.length) {
    message.warning(`校验未通过，共 ${result.errors.length} 个问题`)
  } else {
    message.success(`校验通过，共 ${result.list.length} 个参数`)
  }
}

function handleConfirm() {
  if (errors.value.length || !parsedList.value.length) {
    message.warning('请先解析并通过校验')
    return
  }
  const list = parsedList.value.map(({ _index, ...param }) => param)
  emit('import', JSON.parse(JSON.stringify(list)))
  visible.value = false
}
</script>

<style scoped>
.import-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.tip {
  font-size: 12px;
  color: #94a3b8;
}
.mt-12 {
  margin-top: 12px;
}
.error-list {
  max-height: 160px;
  overflow: auto;
  line-height: 20px;
}
.preview-title {
  margin: 12px 0 8px;
  font-size: 13px;
  color: #475569;
}
</style>
