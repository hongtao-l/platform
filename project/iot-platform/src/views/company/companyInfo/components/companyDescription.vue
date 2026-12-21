<template>
  <div class="section-card">
    <div class="section-header">
      <span class="section-title">企业介绍</span>
      <a-button v-if="!editing" type="link" @click="startEdit">
        <template #icon><EditOutlined /></template>
        编辑
      </a-button>
      <a-button v-else type="link" @click="stopEdit">
        <template #icon><CheckOutlined /></template>
        完成
      </a-button>
    </div>
    <a-textarea
      v-if="editing"
      v-model:value="descValue"
      :rows="5"
      placeholder="请输入企业介绍"
      @blur="handleBlur"
    />
    <div v-else class="desc-content">{{ companyData.description || '暂无介绍' }}</div>
  </div>
</template>

<script setup>
import { EditOutlined, CheckOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import { submitUpdateCompanyAPI } from '@/api/company'

const { message } = App.useApp()
const props = defineProps(['companyData'])
const emit = defineEmits(['reset'])

const editing = ref(false)
const descValue = ref('')

watch(() => props.companyData?.description, () => {
  if (editing.value) descValue.value = props.companyData.description || ''
})

function startEdit() {
  descValue.value = props.companyData.description || ''
  editing.value = true
}

function stopEdit() {
  editing.value = false
}

async function handleBlur() {
  const newVal = descValue.value
  const oldVal = props.companyData.description || ''
  if (newVal === oldVal) return

  try {
    const res = await submitUpdateCompanyAPI({
      ...props.companyData,
      description: newVal,
    })
    if (res.code === 0) {
      message.success('企业介绍更新成功')
      emit('reset')
    }
  } catch {
    descValue.value = oldVal
  }
}
</script>

<style scoped>
.section-card {
  padding: 20px 0;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.desc-content {
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
}
</style>
