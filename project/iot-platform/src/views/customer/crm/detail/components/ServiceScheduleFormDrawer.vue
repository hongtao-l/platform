<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { saveServiceSchedule, getCsSelectOptions } from '@/api/customer/crm.js'

const { message } = App.useApp()

const props = defineProps({ open: Boolean, companyId: String, editData: Object })
const emit = defineEmits(['update:open', 'success'])

const vis = ref(false)
watch(() => props.open, v => { vis.value = v; if (v) resetForm() })
watch(vis, v => emit('update:open', v))

const isEdit = ref(false)
const saving = ref(false)
const responsibleOptions = ref([])

const emptyForm = () => ({ serviceContent: '', startTime: null, endTime: null, responsibleUserId: undefined, status: 1, isMilestone: false, remark: '' })
const form = ref(emptyForm())

const statusOptions = [
  { label: '待开始', value: 1 },
  { label: '进行中', value: 2 },
  { label: '已完成', value: 3 },
]

async function loadResponsible() {
  try {
    const res = await getCsSelectOptions()
    const list = res.data?.list || []
    responsibleOptions.value = list.map(i => ({ value: i.userId, label: i.account ? `${i.userName}（${i.account}）` : i.userName }))
  } catch { /* 平台客服加载失败不阻塞 */ }
}

function resetForm() {
  loadResponsible()
  if (props.editData) {
    isEdit.value = true
    form.value = {
      serviceContent: props.editData.serviceContent || '',
      startTime: props.editData.startTime ? dayjs.unix(props.editData.startTime) : null,
      endTime: props.editData.endTime ? dayjs.unix(props.editData.endTime) : null,
      responsibleUserId: props.editData.responsibleUserId || undefined,
      status: props.editData.status ?? 1,
      isMilestone: !!props.editData.isMilestone,
      remark: props.editData.remark || '',
    }
  } else {
    isEdit.value = false
    form.value = emptyForm()
  }
}

async function handleSave() {
  if (!form.value.serviceContent) { message.warning('请填写服务内容'); return }
  if (!form.value.startTime || !form.value.endTime) { message.warning('请选择开始与结束时间'); return }
  if (form.value.endTime.isBefore(form.value.startTime)) { message.warning('结束时间不能早于开始时间'); return }

  saving.value = true
  try {
    const res = await saveServiceSchedule({
      id: props.editData?.id,
      companyId: props.companyId,
      serviceContent: form.value.serviceContent,
      startTime: form.value.startTime.startOf('day').unix(),
      endTime: form.value.endTime.startOf('day').unix(),
      responsibleUserId: form.value.responsibleUserId || 0,
      status: form.value.status,
      isMilestone: form.value.isMilestone,
      remark: form.value.remark,
    })
    if (res.code === 0) { message.success('已保存'); vis.value = false; emit('success') }
  } finally { saving.value = false }
}
</script>

<template>
  <a-modal v-model:open="vis" :title="isEdit ? '编辑服务排期' : '新增服务排期'" :width="680" :mask="{ closable: false }">
    <a-form :label-col="{ flex: '110px' }" label-align="right">
      <a-form-item label="服务内容" required>
        <a-textarea v-model:value="form.serviceContent" :rows="3" :maxlength="500" placeholder="请输入服务内容" />
      </a-form-item>
      <a-form-item label="开始时间" required>
        <a-date-picker v-model:value="form.startTime" style="width:100%" />
      </a-form-item>
      <a-form-item label="结束时间" required>
        <a-date-picker v-model:value="form.endTime" style="width:100%" />
      </a-form-item>
      <a-form-item label="平台客服">
        <a-select v-model:value="form.responsibleUserId" :options="responsibleOptions" allow-clear show-search
          :filter-option="(input, option) => (option.label || '').toLowerCase().includes(input.toLowerCase())"
          placeholder="请选择平台客服" style="width:100%" />
      </a-form-item>
      <a-form-item label="状态" required>
        <a-select v-model:value="form.status" :options="statusOptions" style="width:100%" />
      </a-form-item>
      <a-form-item label="里程碑">
        <a-switch v-model:checked="form.isMilestone" />
        <span class="ml-8 text-gray-400" style="font-size:12px">开启后甘特图以菱形节点展示</span>
      </a-form-item>
      <a-form-item label="备注">
        <a-textarea v-model:value="form.remark" :rows="3" :maxlength="500" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="vis = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
    </template>
  </a-modal>
</template>
