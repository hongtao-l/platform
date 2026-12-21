<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { SaveOutlined, CloseOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { renderMarkdown } from '@/utils/markdown.js'
import { createReleaseNote, updateReleaseNote, getReleaseNoteDetail } from '@/api/system/releaseNotes.js'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    editId: { type: [Number, String], default: null }
})
const emit = defineEmits(['success'])

const isEditMode = computed(() => !!props.editId)

const formRef = ref(null)
const pageLoading = ref(false)
const submitting = ref(false)
const activeTab = ref('edit')

const defaultForm = () => ({
    title: '',
    publishTime: dayjs(),  // a-date-picker 受控值需为 dayjs 对象
    content: '',
    visibleTo: [1]  // 默认勾选企业用户
})

const form = reactive(defaultForm())

const previewHtml = computed(() => renderMarkdown(form.content))

const rules = {
    title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
    publishTime: [{ required: true, message: '请选择发布时间', trigger: 'change' }],
    content: [{ required: true, message: '请输入发布内容', trigger: 'blur' }],
    visibleTo: [{
        validator: async (rule, value) => {
            if (!value || value.length === 0) {
                throw new Error('至少选择一项可见受众')
            }
        },
        trigger: 'change'
    }]
}

// 打开时初始化（文档：禁止用 @after-open-change/@open，统一 watch）；关闭时重置表单
watch(show, (val) => {
    if (val) handleOpen()
    else handleClosed()
})

async function handleOpen() {
    activeTab.value = 'edit'
    if (!props.editId) {
        Object.assign(form, defaultForm())
        return
    }
    pageLoading.value = true
    try {
        const res = await getReleaseNoteDetail(props.editId)
        if (res.code === 0) {
            const d = res.data
            form.title = d.title
            form.publishTime = d.publishTime ? dayjs(d.publishTime * 1000) : dayjs()
            form.content = d.content
            form.visibleTo = d.visibleTo || [1]
        }
    } finally {
        pageLoading.value = false
    }
}

function handleClosed() {
    formRef.value?.resetFields()
    Object.assign(form, defaultForm())
    activeTab.value = 'edit'
}

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const payload = {
            title: form.title,
            publishTime: dayjs(form.publishTime).unix(),
            content: form.content,
            visibleTo: form.visibleTo
        }
        let res
        if (props.editId) {
            res = await updateReleaseNote({ id: props.editId, ...payload })
        } else {
            res = await createReleaseNote(payload)
        }
        if (res.code === 0) {
            message.success(props.editId ? '发版记录已更新' : '发版记录已发布')
            show.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-drawer v-model:open="show" :title="isEditMode ? '编辑发版记录' : '新建发版记录'" placement="right" :size="840"
        :mask="{ closable: false }">
        <a-spin :spinning="pageLoading">
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
                <a-form-item label="标题" name="title">
                    <a-input v-model:value="form.title" placeholder="请输入发版标题" :maxlength="200" show-count />
                </a-form-item>

                <a-form-item label="发布时间" name="publishTime">
                    <a-date-picker v-model:value="form.publishTime" show-time placeholder="选择发布时间"
                        format="YYYY-MM-DD HH:mm" style="width: 100%" />
                </a-form-item>

                <a-form-item label="发布内容" name="content">
                    <div class="w-full">
                        <a-radio-group v-model:value="activeTab" size="small" class="editor-tabs" button-style="solid"
                            :options="[{ value: 'edit', label: '编辑' }, { value: 'preview', label: '预览' }]"
                            option-type="button" />

                        <!-- 固定高度 wrapper：form-item 的 flex 容器只看到这一个 div，内部 v-show 切换不改变容器高度 -->
                        <div class="editor-wrapper">
                            <a-textarea v-show="activeTab === 'edit'" v-model:value="form.content"
                                placeholder="支持 Markdown 语法：标题、列表、引用、链接等" class="editor-textarea" />
                            <div v-show="activeTab === 'preview'" class="markdown-body editor-preview"
                                v-html="previewHtml" />
                        </div>
                    </div>
                </a-form-item>

                <a-form-item label="可见受众" name="visibleTo">
                    <a-checkbox-group v-model:value="form.visibleTo"
                        :options="[
                            { value: 1, label: '企业用户（所有企业角色可见）' },
                            { value: 2, label: '平台用户（平台账务/运营/审核员等内部角色可见）' }
                        ]" />
                    <div class="form-tip">至少选择一项</div>
                </a-form-item>
            </a-form>
        </a-spin>

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="handleSubmit" :loading="submitting"><template #icon><SaveOutlined /></template>保存</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<style scoped>
.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.form-tip {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
}

.editor-tabs {
    margin-bottom: 8px;
}

/* form-item 看到的是一个固定高度的 div，内部 v-show 切换不影响 flex */
.editor-wrapper {
    height: 420px;
}

.editor-textarea,
.editor-preview {
    height: 100%;
}

.editor-textarea :deep(textarea) {
    height: 100% !important;
    font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
    font-size: 14px;
    line-height: 1.6;
    resize: none;
}

.editor-preview {
    overflow-y: auto;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    padding: 10px 12px;
    background: #fff;
}
</style>

<!-- 非 scoped：v-html 渲染的 Markdown 内容不受 scoped 样式影响 -->
<style>
.markdown-body {
    line-height: 1.75;
    color: #303133;
    word-break: break-word;
}

.markdown-body h1 {
    font-size: 1.6em;
    margin: 0.8em 0 0.4em;
    font-weight: 600;
    border-bottom: 1px solid #e4e7ed;
    padding-bottom: 0.3em;
}

.markdown-body h2 {
    font-size: 1.4em;
    margin: 0.7em 0 0.3em;
    font-weight: 600;
    border-bottom: 1px solid #e4e7ed;
    padding-bottom: 0.3em;
}

.markdown-body h3 {
    font-size: 1.2em;
    margin: 0.6em 0 0.2em;
    font-weight: 600;
}

.markdown-body h4 {
    font-size: 1.1em;
    margin: 0.5em 0 0.15em;
    font-weight: 600;
}

.markdown-body p {
    margin: 0.6em 0;
}

.markdown-body ul,
.markdown-body ol {
    padding-left: 1.5em;
    margin: 0.5em 0;
}

.markdown-body li {
    margin: 0.25em 0;
}

.markdown-body blockquote {
    border-left: 4px solid #409eff;
    padding: 0.5em 1em;
    margin: 0.8em 0;
    background: #f0f7ff;
    color: #606266;
}

.markdown-body code {
    background: #f5f7fa;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.9em;
    font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
    color: #e74c3c;
}

.markdown-body pre {
    background: #f5f7fa;
    padding: 16px;
    border-radius: 8px;
    overflow-x: auto;
    margin: 0.8em 0;
    line-height: 1.5;
}

.markdown-body pre code {
    background: transparent;
    padding: 0;
    color: #303133;
}

.markdown-body table {
    border-collapse: collapse;
    width: 100%;
    margin: 0.8em 0;
}

.markdown-body th,
.markdown-body td {
    border: 1px solid #dcdfe6;
    padding: 8px 12px;
    text-align: left;
}

.markdown-body th {
    background: #f5f7fa;
    font-weight: 600;
}

.markdown-body tr:hover td {
    background: #f5f7fa;
}

.markdown-body a {
    color: #409eff;
}

.markdown-body hr {
    border: none;
    border-top: 1px solid #e4e7ed;
    margin: 1.2em 0;
}

.markdown-body img {
    max-width: 100%;
    height: auto;
}

.markdown-body strong {
    font-weight: 600;
}
</style>
