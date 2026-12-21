<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { saveCrmReview } from '@/api/customer/crm.js'
import UploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'

const { message } = App.useApp()

const props = defineProps({ visible: Boolean, companyId: String, editData: Object })
const emit = defineEmits(['update:visible', 'success'])

const vis = ref(false)
watch(() => props.visible, v => { vis.value = v; if (v) resetForm() })
watch(vis, v => emit('update:visible', v))

const isEdit = ref(false)
const saving = ref(false)
const fileUrl = ref('')

const form = ref({ reviewTime: new Date(), reviewer: '', problemDescription: '', causeAnalysis: '', solution: '', lessonsLearned: '' })

function resetForm() {
  if (props.editData) {
    isEdit.value = true
    form.value = {
      reviewTime: new Date(props.editData.reviewTime * 1000),
      reviewer: props.editData.reviewer || '',
      problemDescription: props.editData.problemDescription,
      causeAnalysis: props.editData.causeAnalysis || '',
      solution: props.editData.solution || '',
      lessonsLearned: props.editData.lessonsLearned || ''
    }
    fileUrl.value = props.editData.reviewFile || ''
  } else {
    isEdit.value = false
    form.value = { reviewTime: new Date(), reviewer: '', problemDescription: '', causeAnalysis: '', solution: '', lessonsLearned: '' }
    fileUrl.value = ''
  }
}

function disabledDate(time) { return time.getTime() > Date.now() }

async function handleSave() {
  if (!form.value.problemDescription) { message.warning('请填写问题描述'); return }
  if (form.value.reviewTime.getTime() > Date.now()) { message.warning('复盘时间不能晚于当前时间'); return }
  saving.value = true
  try {
    const sv = await saveCrmReview({
      id: props.editData?.id,
      companyId: props.companyId,
      ...form.value,
      reviewTime: Math.floor(form.value.reviewTime.getTime() / 1000),
      reviewFile: fileUrl.value
    })
    if (sv.code === 0) { message.success('复盘记录已保存'); vis.value = false; emit('success') }
  } finally { saving.value = false }
}
</script>

<template>
  <a-modal v-model:open="vis" :title="isEdit ? '编辑复盘' : '新增复盘'" :width="720" :mask="{ closable: false }">
    <a-form :label-col="{ flex: '100px' }" label-align="right">
      <a-form-item label="复盘时间" required>
        <a-date-picker v-model:value="form.reviewTime" show-time :disabled-date="disabledDate" style="width:100%" />
      </a-form-item>
      <a-form-item label="复盘人员"><a-input v-model:value="form.reviewer" placeholder="多人用逗号分隔" /></a-form-item>
      <a-form-item label="问题描述" required><a-textarea v-model:value="form.problemDescription" :rows="4" /></a-form-item>
      <a-form-item label="产生原因"><a-textarea v-model:value="form.causeAnalysis" :rows="4" /></a-form-item>
      <a-form-item label="解决方案"><a-textarea v-model:value="form.solution" :rows="4" /></a-form-item>
      <a-form-item label="经验与收获"><a-textarea v-model:value="form.lessonsLearned" :rows="4" /></a-form-item>
      <a-form-item label="附件">
        <UploadDragOnceFile v-model="fileUrl" label="将文件拖到此处，或点击上传" />
      </a-form-item>
    </a-form>
    <template #footer><a-button @click="vis = false"><template #icon><CloseOutlined /></template>取消</a-button><a-button type="primary" @click="handleSave" :loading="saving"><template #icon><SaveOutlined /></template>保存</a-button></template>
  </a-modal>
</template>
