<template>
  <!-- <detailTop></detailTop> -->
  <div class="info-header">
    <a-button v-if="appStore.isPlatform" type="primary" @click="emit('edit')">
      <template #icon><EditOutlined /></template>编辑
    </a-button>
    <a-button v-else-if="appStore.isCompany" type="primary" @click="emit('edit-name')">
      <template #icon><EditOutlined /></template>修改企业名称
    </a-button>
  </div>
  <a-descriptions :items="summaryItems" :column="2" bordered>
    <template #contentRender="{ item }">
      <template v-if="item.key === 'license'">
        <a-button v-if="companyData.licenseAttachment" type="link" @click="handleViewLicense">
          <template #icon><DownloadOutlined /></template>附件下载
        </a-button>
        <span v-else>暂无附件</span>
      </template>
      <template v-else>{{ item.content }}</template>
    </template>
  </a-descriptions>
</template>

<script setup>
import { computed } from 'vue'
import { downloadFile } from '@/api/common';
import { formatDate } from '@/utils';
import { saveAs } from '@/utils/download.js';
import { DownloadOutlined, EditOutlined } from '@antdv-next/icons';
import { useAppStore } from '@/stores/app.js';

const { companyData } = defineProps(["companyData"])
const emit = defineEmits(['edit', 'edit-name'])
const appStore = useAppStore()

function entryTypeText(t) {
  return Number(t) === 2 ? '测试企业' : '常规企业'
}
const handleViewLicense = async () => {
  
  // const res = await downloadFile("./upload/common/34/2016048918793555968.png");
  // saveAs(res, `营业执照.png`);
  window.open(companyData.licenseAttachment, "_blank")
}

// ── summaries items（:items 数组写法） ──
const summaryItems = computed(() => [
  { key: 'companyId', label: '企业ID', content: companyData.companyId },
  { key: 'companyCode', label: '唯一识别码', content: companyData.companyCode },
  { key: 'entryType', label: '入驻类型', content: entryTypeText(companyData.entryType) },
  { key: 'aliasName', label: '企业别名', content: companyData.aliasName || '--' },
  { key: 'creditCode', label: '统一社会信用代码', content: companyData.creditCode },
  { key: 'address', label: '公司地址', content: companyData.address },
  { key: 'registerPhone', label: '注册手机号', content: companyData.registerPhone },
  { key: 'legalRepresentative', label: '法定代表人', content: companyData.legalRepresentative },
  { key: 'contactPosition', label: '联系人职务', content: companyData.contactPosition },
  { key: 'license', label: '营业执照' },
  { key: 'contactEmail', label: '联系邮箱', content: companyData.contactEmail },
  { key: 'scale', label: '公司规模', content: companyData.scale },
  { key: 'description', label: '公司介绍', span: 2, content: companyData.description || '暂无介绍' },
])
</script>

<style scoped>
.value-content {
  padding: 0 12px;
}

.info-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
</style>
