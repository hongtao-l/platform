<template>
  <div class="rich-editor">
    <Toolbar class="rich-editor-toolbar" :editor="editorRef" :default-config="toolbarConfig" mode="default" />
    <Editor class="rich-editor-content" v-model="valueHtml" :default-config="editorConfig" mode="default"
      @on-created="handleCreated" @on-change="handleChange" />
    <div class="rich-editor-footer">
      <span class="rich-editor-tip">支持上传图片、附件与插入工单附件</span>
      <div class="rich-editor-actions">
        <a-button size="small" @click="pickUploadFile">上传附件</a-button>
        <a-button size="small" :disabled="!insertTicketFiles.length" @click="openTicketFilesModal">插入工单附件</a-button>
      </div>
    </div>
    <!-- 隐藏的文件选择载体：仅由"上传附件"按钮 click() 触发，不参与布局/聚焦 -->
    <input ref="fileInputRef" type="file" class="rich-editor-hidden-input" hidden tabindex="-1" aria-hidden="true"
      @change="onFilePicked" />
  </div>
</template>

<script setup>
import { shallowRef, ref, onBeforeUnmount, watch, h } from 'vue'
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { App, Checkbox, Tag } from 'antdv-next'
import { isImageUrl, fileNameFromUrl } from '@/utils/richText.js'
import { request } from '@/utils/request.js'

const { message, modal } = App.useApp()

const props = defineProps({
  // 富文本 HTML（v-model）
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '请输入内容...' },
  // 工单附件 URL 数组（"插入工单附件"候选，可删后重插）
  insertTicketFiles: { type: Array, default: () => [] },
  // 单张图片上限（MB），超过转 base64 会被拦截
  maxImageSize: { type: Number, default: 5 },
  // 单个附件上限（MB），非图片走 COS 上传
  maxFileSize: { type: Number, default: 20 },
})
const emit = defineEmits(['update:modelValue'])

const editorRef = shallowRef()
const valueHtml = ref('')
const fileInputRef = ref(null)

// 常用工具栏精简集（保留高频功能，避免抽屉内过挤）
const toolbarConfig = {
  toolbarKeys: [
    'undo',
    'redo',
    '|',
    'headerSelect',
    'bold',
    'italic',
    'underline',
    'through',
    'color',
    'bgColor',
    'clearStyle',
    '|',
    'bulletedList',
    'numberedList',
    'blockquote',
    'codeBlock',
    'insertTable',
    'insertLink',
    'uploadImage',
  ],
}

// ==================== 图片插入（统一通道）====================
// 统一的"把图片 src 插入光标处"能力：
// - 工具栏 uploadImage 菜单：customUpload(file, insertFn) → 内部转 base64 后调用 insertImageSrc
// - "上传附件"选中的图片：同上 customUpload(file, insertFn)，insertFn 可能为 null，由 insertImageSrc 兜底
// - "插入工单附件"选中图片 URL：直接 insertImageSrc(url)
// insertFn（若存在）是 wangEditor 官方链路注入，内部会构造带 children 的 image 节点；不存在时用等价实现。
let uploadImageInsertFn = null
function insertImageSrc(src, alt) {
  const editor = editorRef.value
  if (!editor) return
  editor.restoreSelection()
  if (uploadImageInsertFn) {
    uploadImageInsertFn(src, alt || '', '')
    return
  }
  // 兜底：与 wangEditor uploadImage 菜单同构的 image 节点
  editor.insertNode({
    type: 'image',
    src,
    alt: alt || '',
    href: '',
    style: {},
    children: [{ text: '' }],
  })
}

function customUpload(file, insertFn) {
  if (file.size > props.maxImageSize * 1024 * 1024) {
    message.warning(`图片超过 ${props.maxImageSize}MB，请压缩后上传`)
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    // 本次菜单触发的 insertFn 优先（官方链路），其余时候回落 insertImageSrc 兜底
    if (insertFn) uploadImageInsertFn = insertFn
    insertImageSrc(e.target.result, file.name)
  }
  reader.readAsDataURL(file)
}

const editorConfig = {
  placeholder: props.placeholder,
  MENU_CONF: {
    uploadImage: {
      // 不使用服务端上传，自定义转 base64 嵌入
      customUpload,
    },
  },
}

// 同步外部 modelValue → 编辑器（避免双向覆盖死循环）
watch(() => props.modelValue, (val) => {
  if (val === valueHtml.value) return
  valueHtml.value = val || ''
}, { immediate: true })

function handleCreated(editor) {
  editorRef.value = editor
  if (props.modelValue) valueHtml.value = props.modelValue
}

function handleChange() {
  emit('update:modelValue', valueHtml.value)
}

// 光标处插入文件链接：<a href="url">📎 文件名</a>
function insertFileLink(url) {
  const editor = editorRef.value
  if (!editor) return
  const name = fileNameFromUrl(url) || url
  const link = { type: 'link', url, children: [{ text: `📎 ${name}` }] }
  editor.restoreSelection()
  editor.insertNode(link)
  editor.move(1) // 光标移到链接后，便于继续输入
}

// ==================== 上传附件（非图片）====================
function pickUploadFile() {
  fileInputRef.value && fileInputRef.value.click()
}

function onFilePicked(e) {
  const file = e.target.files && e.target.files[0]
  e.target.value = '' // 允许重复选同一文件
  if (!file) return
  if (file.size > props.maxFileSize * 1024 * 1024) {
    message.warning(`附件不能超过 ${props.maxFileSize}MB`)
    return
  }
  // 图片：转 base64 后经统一图片通道插入（同工具栏 uploadImage）
  if (isImageUrl(file.name)) {
    customUpload(file, uploadImageInsertFn)
    return
  }
  // 非图片：走项目标准 COS 上传（与 API 层 uploadTag 一致：FormData + file 字段，Content-Type 交由 alova/fetch 自动带 boundary，勿手动设置）
  const fd = new FormData()
  fd.append('file', file)
  request.Post('/common/uploadCos', fd, { meta: {} }).then(res => {
    if (res.code !== 0) { message.error(res.msg || '附件上传失败'); return }
    const rawUrl = res?.data?.fileUrl
    if (!rawUrl) { message.error('附件上传失败'); return }
    // 统一转为完整地址后以链接插入
    insertFileLink(new URL(rawUrl, location.origin).href)
    message.success('附件已插入')
  }).catch(() => { message.error('附件上传失败') })
}

// ==================== 插入工单附件（多选 + 去重） ====================
let ticketFileChecked = ref([]) // 当前勾选（未插入）的附件 URL
let ticketFileDisabled = ref([]) // 已在富文本中存在、禁止重复插入的附件 URL
const ticketFilesForPicker = ref([]) // 弹窗候选：未插入的才可选

// 从当前编辑器 Slate JSON 模型（editor.children）实时收集"已存在的附件引用"：
// 直接深递归遍历节点树（不解析 HTML 字符串，也不受 getElemsByType 仅返回顶层元素的限制，
// 列表/表格内嵌套的图片与链接同样能被找到）。字段名对齐 Slate 元素结构：img 取 src，link 取 url。
function collectInsertedAttachments() {
  const set = new Set()
  const editor = editorRef.value
  if (editor && Array.isArray(editor.children)) {
    ; (function walk(nodes) {
      ; (nodes || []).forEach(node => {
        if (!node) return
        if (Array.isArray(node.children)) {
          walk(node.children)
          // 元素节点（有 children 且含 type）
          if (typeof node.type === 'string') {
            if (node.type === 'image' && node.src) set.add(node.src)
            if (node.type === 'link' && node.url) {
              // 仅统计含 📎 文本的工单附件链接，避免误伤普通外链
              const text = node.children.map(c => (c && c.text != null ? c.text : '')).join('')
              if (text.includes('📎')) set.add(node.url)
            }
          }
        }
      })
    })(editor.children)
    return set
  }
  // 兜底：编辑器未创建时解析 HTML
  const html = valueHtml.value || ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('img').forEach(img => img.src && set.add(img.src))
  doc.querySelectorAll('a[href]').forEach(a => {
    if (a.textContent.includes('📎')) set.add(a.href)
  })
  return set
}

function openTicketFilesModal() {
  if (!props.insertTicketFiles.length) { message.info('工单暂无附件可插入'); return }
  // 每次打开时基于当前编辑器模型重算已插入集合
  const inserted = collectInsertedAttachments()
  const norm = (u) => u && u.split('#')[0].split('?')[0] // 忽略 query/hash 去重比较
  ticketFileDisabled.value = (props.insertTicketFiles || []).filter(u => inserted.has(u) || (norm(u) && [...inserted].some(x => norm(x) === norm(u))))
  ticketFilesForPicker.value = (props.insertTicketFiles || []).filter(u => !ticketFileDisabled.value.includes(u))
  ticketFileChecked.value = []
  modal.confirm({
    title: '插入工单附件（可多选）',
    width: 560,
    content: () => h('div', { class: 'ticket-files-picker' }, [
      // 类型提示
      h('p', { style: { marginBottom: '8px', color: '#888', fontSize: '12px' } },
        '图片附件将作为【图片】插入，其他文件作为【链接】插入；已插入过的附件不可重复选择。'),
      ...ticketFilesForPicker.value.map(url => {
        const disabled = ticketFileDisabled.value.includes(url)
        const isImg = isImageUrl(url)
        return h('div', { key: url, class: 'ticket-file-item' }, [
          h(Checkbox, {
            checked: !disabled && ticketFileChecked.value.includes(url),
            disabled,
            onChange: (e) => {
              const checked = e.target.checked
              const list = ticketFileChecked.value
              if (checked) { if (!list.includes(url)) list.push(url) }
              else { const i = list.indexOf(url); if (i > -1) list.splice(i, 1) }
            },
          }),
          h('span', { class: 'ticket-file-name', title: fileNameFromUrl(url) }, `📎 ${fileNameFromUrl(url)}`),
          h(Tag, { color: isImg ? 'blue' : 'green', style: { marginLeft: 'auto', flexShrink: 0 } }, isImg ? '将插入为图片' : '将插入为链接'),
        ])
      }),
      ticketFilesForPicker.value.length === 0
        ? h('div', { style: { color: '#999', padding: '8px 0' } }, '所有工单附件均已插入到内容中，无更多可插入附件。')
        : null,
    ]),
    okText: '插入选中',
    onOk: () => {
      const list = ticketFileChecked.value
      if (!list.length) { message.warning('请先勾选要插入的附件'); return false }
      list.forEach((url) => {
        // 再校验一次，防止并发状态下重复
        const inserted = collectInsertedAttachments()
        if (inserted.has(url)) return
        if (isImageUrl(url)) insertImageSrc(url, fileNameFromUrl(url))
        else insertFileLink(url)
      })
      message.success(`已插入 ${list.length} 个附件`)
      return true
    },
  })
}

onBeforeUnmount(() => {
  const editor = editorRef.value
  if (editor) editor.destroy()
  editorRef.value = null
})
</script>

<style scoped>
.rich-editor {
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
  z-index: 100;
}

.rich-editor-toolbar {
  border-bottom: 1px solid #e5e6eb !important;
  flex-wrap: wrap;
}

/* wangEditor 默认 toolbar 下划线去除，避免双线 */
.rich-editor-toolbar :deep(.w-e-toolbar) {
  border-bottom: none !important;
}

/* 菜单项过多时自动换行，避免被裁切 */
.rich-editor-toolbar :deep(.w-e-bar) {
  flex-wrap: wrap;
}

.rich-editor-content {
  min-height: 200px;
}

/* 编辑器内容区图片自动限宽，避免大图撑爆布局 */
.rich-editor-content :deep(img) {
  max-width: 100% !important;
  height: auto !important;
}

.rich-editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;
}

.rich-editor-tip {
  font-size: 12px;
  color: #999;
}

.rich-editor-actions {
  display: flex;
  gap: 8px;
}

.rich-editor-hidden-input {
  display: none !important;
  visibility: hidden;
  width: 0;
  height: 0;
}

/* 插入工单附件弹窗选项 */
:deep(.ticket-files-picker .ticket-file-item) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
}

:deep(.ticket-files-picker .ticket-file-name) {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}
</style>
