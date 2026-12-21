<template>
  <a-drawer
    :open="drawerVisible"
    :title="mode === 'create' ? '新建模型' : '编辑模型'"
    :size="500"
    :footer-style="{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }"
    destroy-on-hidden
    @update:open="(val) => { drawerVisible = val }"
  >
    <a-form :model="form" layout="vertical" class="model-form">
      <a-form-item label="API Provider" required>
        <a-input v-model:value="form.provider" placeholder="如：deepseek" />
      </a-form-item>
      <a-form-item label="Model" required>
        <a-input v-model:value="form.model" placeholder="如：v4-flash" />
      </a-form-item>
      <a-form-item label="API 地址" required>
        <a-input v-model:value="form.apiUrl" placeholder="如：https://api.deepseek.com/v1" />
      </a-form-item>
      <a-form-item label="服务区域" required>
        <a-checkbox-group
          v-model:value="form.regions"
          :options="regionOptions"
        />
      </a-form-item>
      <div class="price-section">
        <div class="price-title">输入/输出价格（元/百万token）</div>
        <div class="price-row">
          <div class="price-item">
            <a-input v-model:value="form.inputPrice" placeholder="0.0010">
              <template #addonBefore>输入</template>
              <template #prefix>¥</template>
            </a-input>
          </div>
          <div class="price-item">
            <a-input v-model:value="form.outputPrice" placeholder="0.0040">
              <template #addonBefore>输出</template>
              <template #prefix>¥</template>
            </a-input>
          </div>
        </div>
      </div>
    </a-form>
    <template #footer>
      <a-button @click="drawerVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitLoading" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { createAiModel, updateAiModel, getPlatformRegionList } from '@/api/agent/models.js'

const { message } = App.useApp()

const emit = defineEmits(['success'])
const drawerVisible = ref(false)
const submitLoading = ref(false)
const mode = ref('create')
const editRow = ref(null)
const form = reactive({
  provider: '',
  model: '',
  apiUrl: '',
  inputPrice: '',
  outputPrice: '',
  regions: [],
})

const allRegions = ref([])

const regionOptions = computed(() =>
  allRegions.value.map(r => ({ label: r.name, value: r.region }))
)

function open(type, row) {
  mode.value = type || 'create'
  editRow.value = row || null
  if (row) {
    form.provider = row.provider || ''
    form.model = row.model || ''
    form.apiUrl = row.apiUrl || ''
    form.inputPrice = row.inputPrice != null ? String(row.inputPrice) : ''
    form.outputPrice = row.outputPrice != null ? String(row.outputPrice) : ''
    const regionsStr = row.regions || '[]'
    try {
      form.regions = JSON.parse(regionsStr).map(r => r.CBID)
    } catch { form.regions = [] }
  } else {
    form.provider = ''
    form.model = ''
    form.apiUrl = ''
    form.inputPrice = ''
    form.outputPrice = ''
    form.regions = []
  }
  drawerVisible.value = true
}

async function handleSubmit() {
  if (!form.provider) { message.warning('请输入 API Provider'); return }
  if (!form.model) { message.warning('请输入 Model'); return }
  if (!form.apiUrl) { message.warning('请输入 API 地址'); return }
  if (!form.inputPrice) { message.warning('请输入输入价格'); return }
  if (!form.outputPrice) { message.warning('请输入输出价格'); return }
  if (!form.regions || form.regions.length === 0) { message.warning('请至少勾选一个服务区域'); return }

  submitLoading.value = true
  try {
    const payload = {
      provider: form.provider,
      model: form.model,
      apiUrl: form.apiUrl,
      inputPrice: parseFloat(form.inputPrice),
      outputPrice: parseFloat(form.outputPrice),
      regions: JSON.stringify(form.regions.map(code => {
        const r = allRegions.value.find(a => a.region === code)
        return { CBID: code, RegionName: r?.name || '' }
      })),
    }
    let res
    if (mode.value === 'edit') {
      res = await updateAiModel({ id: editRow.value.id, ...payload })
    } else {
      res = await createAiModel(payload)
    }
    if (res.code !== 0 && res.code !== 200) return
    message.success(mode.value === 'edit' ? '更新成功' : '创建成功')
    drawerVisible.value = false
    emit('success')
  } catch (e) {
    message.error(e.message || e)
  } finally {
    submitLoading.value = false
  }
}

async function loadRegions() {
  try {
    const res = await getPlatformRegionList()
    allRegions.value = Array.isArray(res) ? res : (res?.data || [])
  } catch { /* ignore */ }
}
loadRegions()

defineExpose({ open })
</script>

<style scoped>
.model-form {
  padding: 0 8px;
}

.price-section {
  margin-bottom: 18px;
}

.price-title {
  font-size: 14px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 8px;
}

.price-row {
  display: flex;
  gap: 12px;
}

.price-item {
  flex: 1;
}
</style>
