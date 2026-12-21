<template>
  <div class="enterprise-info-table">
    <a-table :data-source="tableData" :columns="columns" :row-key="(r) => r.key" :pagination="false" bordered>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'label'">
          <span class="font-medium text-gray-700">{{ record.label }}</span>
        </template>
        <template v-else-if="column.key === 'value'">
          <div class="value-content">
            <span v-if="!record.businessLicense" class="text-gray-900">{{ record.value }}</span>
            <a-button v-else type="link" @click="handleViewLicense" class="text-blue-600 hover:text-blue-800">
              <template #icon><EyeOutlined /></template>查看
            </a-button>
          </div>
        </template>
        <template v-else-if="column.key === 'rightLabel'">
          <span v-if="record.rightLabel" class="font-medium text-gray-700">{{ record.rightLabel }}</span>
        </template>
        <template v-else-if="column.key === 'rightValue'">
          <span v-if="record.rightValue" class="text-gray-900">{{ record.rightValue }}</span>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { EyeOutlined } from '@antdv-next/icons'
import { formatDate } from '@/utils'

const props = defineProps({
  companyData: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['view-license'])

// 表格列定义
const columns = [
  { title: '', dataIndex: 'label', key: 'label', width: 120, className: 'label-column' },
  { title: '', dataIndex: 'value', key: 'value' },
  { title: '', dataIndex: 'rightLabel', key: 'rightLabel', width: 120, className: 'label-column' },
  { title: '', dataIndex: 'rightValue', key: 'rightValue' },
]

const tableData = computed(() => [
  {
    key: 'legalRepresentative',
    label: '法定代表人',
    value: props.companyData.legalRepresentative,
    rightLabel: '企业ID',
    rightValue: props.companyData.companyId,
  },
  {
    key: 'creditCode',
    label: '统一社会信用代码',
    value: props.companyData.creditCode,
    rightLabel: '公司地址',
    rightValue: props.companyData.companyAddress,
  },
  {
    key: 'contactPosition',
    label: '注册联系人',
    value: props.companyData.contactPosition,
    rightLabel: '联系人职务',
    rightValue: props.companyData.contactPosition,
  },
  {
    key: 'contactPhone',
    label: '联系人电话',
    value: props.companyData.contactPhone,
    rightLabel: '注册时间',
    rightValue: formatDate(props.companyData.registrationTime * 1000),
  },
  {
    key: 'contactEmail',
    label: '联系邮箱',
    value: props.companyData.contactEmail,
    rightLabel: '营业执照',
    rightValue: '',
    businessLicense: true
  },
  {
    key: 'registrationAddress',
    label: '注册地址',
    value: props.companyData.registrationAddress,
    rightLabel: '',
    rightValue: ''
  }
])

const handleViewLicense = () => {
  emit('view-license')
}
</script>

<style scoped>
.enterprise-info-table {
  background: white;
  border-radius: 8px;
}



.value-content {
  padding: 0 12px;
}
</style>
