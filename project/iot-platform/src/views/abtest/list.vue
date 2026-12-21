<template>
  <HmContainer>
    <a-card>
      <div class="flex items-center justify-between mb-12">
        <span class="text-16 font-600">实验列表</span>
        <a-button type="primary" @click="openDrawer('add')">
          <template #icon><PlusOutlined /></template>
          创建实验
        </a-button>
      </div>
      <a-table
        :data-source="experiments"
        :columns="columns"
        bordered
        row-key="id"
        :pagination="false"
        :scroll="{ x: 1000 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <span class="font-500">{{ record.name }}</span>
          </template>
          <template v-else-if="column.key === 'key'">
            <code class="key-tag">{{ record.key }}</code>
          </template>
          <template v-else-if="column.key === 'traffic'">
            A {{ record.trafficA }}% / B {{ 100 - record.trafficA }}%
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="STATUS_COLOR[record.status] || 'default'">{{ STATUS_LABEL[record.status] || record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4" wrap>
              <a-button v-if="record.status === 'pending'" type="link" size="small" class="p-0" @click="startExperiment(record)">启动</a-button>
              <a-button v-if="record.status !== 'ended'" type="link" size="small" class="p-0" @click="openDrawer('edit', record)">编辑</a-button>
              <a-button v-if="record.status === 'running'" type="link" size="small" class="p-0" @click="pauseExperiment(record)">暂停</a-button>
              <a-button v-if="record.status === 'paused'" type="link" size="small" class="p-0" @click="resumeExperiment(record)">恢复</a-button>
              <a-button type="link" size="small" class="p-0" @click="goDashboard(record)">数据</a-button>
              <a-button v-if="record.status === 'ended' && record.winner" type="link" size="small" class="p-0" @click="applyWinner(record)">
                应用{{ record.winner }}(胜出)
              </a-button>
              <a-popconfirm title="确定删除该实验？此操作不可撤销。" @confirm="deleteExperiment(record)">
                <a-button type="link" size="small" class="p-0" danger>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 创建/编辑抽屉 -->
    <a-drawer
      v-model:open="drawerVisible"
      :title="drawerMode === 'add' ? '创建实验' : '编辑实验'"
      :size="560"
      :mask-closable="false"
    >
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <span class="section-label">基础信息</span>
        <a-form-item label="实验名称" name="name">
          <a-input v-model:value="form.name" placeholder="如：全能AI落地页v1 vs v2" allow-clear />
        </a-form-item>
        <a-form-item label="实验Key" name="key">
          <a-input
            v-model:value="form.key"
            placeholder="如：ai_landing_test_01"
            :disabled="drawerMode === 'edit'"
            class="mono-input"
            allow-clear
          />
          <span class="form-hint">系统唯一标识，创建后不可修改</span>
        </a-form-item>

        <span class="section-label">流量分配</span>
        <a-form-item label="变体A流量占比">
          <div class="slider-labels">
            <span>B 端</span>
            <span>A 端</span>
          </div>
          <a-slider v-model:value="form.trafficA" :min="0" :max="100" />
          <div class="traffic-display">
            <span class="traffic-a">A <strong>{{ form.trafficA }}</strong>%</span>
            <span class="traffic-b">B <strong>{{ 100 - form.trafficA }}</strong>%</span>
          </div>
        </a-form-item>

        <a-form-item label="备注" name="note">
          <a-textarea v-model:value="form.note" :rows="2" placeholder="实验目的和假设说明（选填）" />
        </a-form-item>
      </a-form>

      <template #footer>
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="saveExperiment">
          {{ drawerMode === 'add' ? '保存并启动' : '保存修改' }}
        </a-button>
      </template>
    </a-drawer>
  </HmContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined } from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import {
  experiments, STATUS_COLOR, STATUS_LABEL, segmentLabel, segmentValue,
} from './data.js'

const router = useRouter()
const { message, modal } = App.useApp()

const columns = [
  { title: '实验名称', key: 'name', width: 220 },
  { title: '实验Key', key: 'key', width: 200 },
  { title: '流量', key: 'traffic', width: 140 },
  { title: '状态', key: 'status', width: 110, align: 'center' },
  { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 130 },
  { title: '操作', key: 'action', width: 300, fixed: 'right' },
]

const drawerVisible = ref(false)
const drawerMode = ref('add')
const editingId = ref(null)
const saving = ref(false)
const formRef = ref(null)

const form = reactive({
  name: '',
  key: '',
  segment: 'new_user',
  urlA: '',
  urlB: '',
  trafficA: 50,
  note: '',
})

const rules = {
  name: [{ required: true, message: '请输入实验名称', trigger: 'blur' }],
  key: [
    { required: true, message: '请输入实验Key', trigger: 'blur' },
    { pattern: /^[a-z0-9_]+$/, message: '仅支持小写字母、数字、下划线', trigger: 'blur' },
  ],
}

const resetForm = () => {
  form.name = ''
  form.key = ''
  form.segment = 'new_user'
  form.urlA = ''
  form.urlB = ''
  form.trafficA = 50
  form.note = ''
  editingId.value = null
}

const openDrawer = (mode, row) => {
  resetForm()
  drawerMode.value = mode
  if (mode === 'edit' && row) {
    editingId.value = row.id
    form.name = row.name
    form.key = row.key
    form.segment = segmentValue(row.segment)
    form.urlA = row.urlA
    form.urlB = row.urlB
    form.trafficA = row.trafficA
    form.note = row.note || ''
  }
  drawerVisible.value = true
}

const saveExperiment = async () => {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  saving.value = true
  setTimeout(() => {
    if (drawerMode.value === 'add') {
      experiments.unshift({
        id: Date.now(),
        name: form.name,
        key: form.key,
        segment: segmentLabel(form.segment),
        urlA: form.urlA,
        urlB: form.urlB,
        trafficA: form.trafficA,
        status: 'running',
        createdAt: new Date().toISOString().slice(0, 10),
        winner: null,
      })
      message.success('实验已创建并启动')
    } else {
      const exp = experiments.find(e => e.id === editingId.value)
      if (exp) {
        Object.assign(exp, {
          name: form.name,
          segment: segmentLabel(form.segment),
          urlA: form.urlA,
          urlB: form.urlB,
          trafficA: form.trafficA,
          note: form.note,
        })
      }
      message.success('实验已更新')
    }
    drawerVisible.value = false
    saving.value = false
  }, 300)
}

const startExperiment = (row) => {
  modal.confirm({
    title: '启动实验',
    content: '确定启动该实验？启动后用户将被分流到变体A/B。',
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      row.status = 'running'
      message.success('实验已启动')
    },
  })
}

const pauseExperiment = (row) => {
  modal.confirm({
    title: '提示',
    content: '确定暂停该实验？暂停后所有用户将看到默认版本。',
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      row.status = 'paused'
      message.success('实验已暂停')
    },
  })
}

const resumeExperiment = (row) => {
  row.status = 'running'
  message.success('实验已恢复')
}

const applyWinner = (row) => {
  modal.confirm({
    title: '应用胜出变体',
    content: `确定将变体${row.winner}应用为默认配置？所有用户将立即看到该版本。`,
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      message.success(`变体${row.winner}已应用为默认配置`)
    },
  })
}

const deleteExperiment = (row) => {
  const idx = experiments.findIndex(e => e.id === row.id)
  if (idx >= 0) experiments.splice(idx, 1)
  message.success('实验已删除')
}

const goDashboard = (row) => {
  router.push(`/abtest/${row.id}`)
}
</script>

<style lang="scss" scoped>
.key-tag {
  font-size: 12px;
  color: #2b7af3;
  background: #e8f3ff;
  padding: 2px 6px;
  border-radius: 4px;
}

.section-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 8px;
  margin-top: 16px;

  &:first-child { margin-top: 0; }
}

.form-hint {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  display: block;
}

.slider-labels {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.traffic-display {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 14px;
}

.traffic-a {
  color: #2b7af3;
  strong { font-size: 18px; }
}

.traffic-b {
  color: #666;
  strong { font-size: 18px; }
}

.mono-input :deep(input) {
  font-family: monospace;
}
</style>
