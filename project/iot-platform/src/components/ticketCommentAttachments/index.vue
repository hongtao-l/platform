<script setup>
import {
  FileZipOutlined, FilePdfOutlined, FileExcelOutlined,
  FileWordOutlined, FilePptOutlined, FileTextOutlined,
} from '@antdv-next/icons'
import { attachmentFileName, isImageAttachment } from './helper.js'

const props = defineProps({
  // 评论附件 URL 数组
  attachments: { type: Array, default: () => [] }
})

const fileName = attachmentFileName
const isImg = isImageAttachment

// 文件类型图标（与工单详情主附件展示保持一致）
function fileIcon(url) {
  const ext = (fileName(url).split('.').pop() || '').toLowerCase()
  const zip = ['zip', 'rar', '7z', 'tar', 'gz']
  const pdf = ['pdf']
  const excel = ['xls', 'xlsx', 'csv']
  const word = ['doc', 'docx']
  const ppt = ['ppt', 'pptx']
  if (zip.includes(ext)) return FileZipOutlined
  if (pdf.includes(ext)) return FilePdfOutlined
  if (excel.includes(ext)) return FileExcelOutlined
  if (word.includes(ext)) return FileWordOutlined
  if (ppt.includes(ext)) return FilePptOutlined
  return FileTextOutlined
}
</script>

<template>
  <div v-if="props.attachments?.length" class="comment-attachments">
    <template v-for="(url, idx) in props.attachments" :key="`${url}-${idx}`">
      <!-- 图片：80×80 缩略图，点击放大预览 -->
      <a-image
        v-if="isImg(url)"
        :src="url"
        :width="80"
        :height="80"
        :preview="{ src: url }"
        class="comment-att-image"
      />
      <!-- 非图片：类型图标 + 文件名链接 -->
      <div v-else class="comment-att-file">
        <component :is="fileIcon(url)" class="comment-att-icon" />
        <a
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="comment-att-link"
          :title="fileName(url)"
        >{{ fileName(url) }}</a>
      </div>
    </template>
  </div>
</template>

<style scoped>
.comment-attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.comment-att-image {
  border-radius: 4px;
  object-fit: cover;
}
.comment-att-file {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}
.comment-att-icon {
  color: #1677ff;
  flex-shrink: 0;
}
.comment-att-link {
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
