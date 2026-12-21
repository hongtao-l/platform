<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { ClearOutlined, CloseOutlined, PlusOutlined } from '@antdv-next/icons'
import { getAvailableCapabilities, importCapabilities } from '@/api/algorithm.js'

const modelValue = defineModel('modelValue', { default: false })
const props = defineProps({
  aiiotType: { type: Number, default: 0 },
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const loading = ref(false)
const submitting = ref(false)
const availableModules = ref([])
const rightList = ref([])
const leftChecked = ref([])
const searchKeyword = ref('')
let searchTimer = null

watch(modelValue, (val) => {
  if (val) {
    rightList.value = []
    leftChecked.value = []
    searchKeyword.value = ''
    loadAvailable()
  }
})

async function loadAvailable() {
  loading.value = true
  try {
    const res = await getAvailableCapabilities({
      AIIoTType: props.aiiotType,
      keyword: searchKeyword.value || undefined,
    })
    availableModules.value = res.data?.modules || res.modules || []
  } finally {
    loading.value = false
  }
}

function onSearchInput() {
  leftChecked.value = []
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { loadAvailable() }, 300)
}

function moveToRight() {
  for (const id of leftChecked.value) {
    for (const m of availableModules.value) {
      const cap = m.capabilities.find(c => c.id === id)
      if (cap) {
        if (!rightList.value.find(r => r.id === cap.id)) {
          rightList.value.push({ ...cap, moduleName: m.moduleName })
        }
        break
      }
    }
  }
  leftChecked.value = []
}

function removeFromRight(cap) {
  const idx = rightList.value.findIndex(r => r.id === cap.id)
  if (idx !== -1) rightList.value.splice(idx, 1)
}

function clearRight() {
  rightList.value = []
}

const rightIdSet = computed(() => new Set(rightList.value.map(r => r.id)))

const typeLabel = (t) => t === 1 ? '属性' : t === 2 ? '服务' : '事件'

async function handleImport() {
  const ids = rightList.value.map(r => r.id)
  if (ids.length === 0) return
  submitting.value = true
  try {
    const res = await importCapabilities({
      capabilityIDs: ids,
      AIIoTType: Number(props.aiiotType),
    })
    if (res.code === 0) {
      message.success(`成功导入 ${res.data?.importedCount || ids.length} 个能力`)
      modelValue.value = false
      emit('success')
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    v-model:open="modelValue"
    :title="`导入能力 — 算法 ${aiiotType}`"
    :width="960"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-spin :spinning="loading">
      <div class="transfer-body">
        <div class="left-panel">
          <a-input
            v-model:value="searchKeyword"
            placeholder="搜索能力名称或标识符"
            allow-clear
            class="mb-8"
            @input="onSearchInput"
          />
          <div v-for="m in availableModules" :key="m.moduleId" class="module-group mb-12">
            <div class="group-header">
              {{ m.moduleName || '其他' }}（{{ m.capabilities.filter(c => !rightIdSet.has(c.id)).length }}）
            </div>
            <a-checkbox-group v-model:value="leftChecked" class="check-group-vertical">
              <div
                v-for="c in m.capabilities.filter(c => !rightIdSet.has(c.id))"
                :key="c.id"
                class="cap-item"
              >
                <a-checkbox :value="c.id">
                  <a-tag class="mr-4">{{ typeLabel(c.capabilityType) }}</a-tag>
                  {{ c.capabilityName }}
                  <code>{{ c.identifier }}</code>
                </a-checkbox>
              </div>
            </a-checkbox-group>
          </div>
          <a-empty v-if="availableModules.length === 0" description="暂无可导入能力" />
        </div>

        <div class="transfer-btns">
          <a-button :disabled="leftChecked.length === 0" @click="moveToRight">→</a-button>
        </div>

        <div class="right-panel">
          <div v-if="rightList.length > 0" class="right-header">
            <span>已选 {{ rightList.length }} 项</span>
            <a-button type="link" danger @click="clearRight"><template #icon><ClearOutlined /></template>清空</a-button>
          </div>
          <div v-for="r in rightList" :key="r.id" class="right-item">
            <a-tag class="mr-4">{{ typeLabel(r.capabilityType) }}</a-tag>
            {{ r.capabilityName }}
            <code>{{ r.identifier }}</code>
            <a-button type="link" danger class="ml-auto" @click="removeFromRight(r)">×</a-button>
          </div>
          <a-empty v-if="rightList.length === 0" description="左侧勾选后点击 → 添加" />
        </div>
      </div>
    </a-spin>

    <template #footer>
      <a-button @click="modelValue = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" :disabled="rightList.length === 0" @click="handleImport">
        <template #icon><PlusOutlined /></template>
        导入（{{ rightList.length }}）
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
code {
  font-family: monospace;
  color: #909399;
  font-size: 12px;
}
.ml-auto { margin-left: auto; }
.transfer-body {
  display: flex;
  gap: 12px;
  min-height: 400px;
}
.left-panel, .right-panel {
  flex: 1;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 8px;
  overflow-y: auto;
  max-height: 500px;
}
.transfer-btns {
  display: flex;
  align-items: center;
}
.group-header {
  font-weight: 600;
  color: #409EFF;
}
.cap-item {
  padding: 2px 0;
}
/* a-checkbox-group 默认 inline-flex 横向排列，改回原版纵向堆叠 */
.check-group-vertical {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.right-item {
  display: flex;
  align-items: center;
  padding: 4px 0;
}
.right-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 4px;
  font-size: 13px;
}
</style>
