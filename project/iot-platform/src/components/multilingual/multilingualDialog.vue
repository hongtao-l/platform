<script setup>
import language from "./language.json"
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const visible = defineModel({ type: Boolean, default: false })
const form = defineModel('data', { required: true, default: () => ({}) })
const emit = defineEmits(['change'])

const {
    showWordLimit = false,
    maxlength = 0,
    disabled = false,
    dialogTitle = '配置多语言翻译',
} = defineProps(['showWordLimit', 'maxlength', 'disabled', 'dialogTitle'])

const languages = ref(language)
const otherLangs = computed(() => languages.value.filter(l => l.value !== '1'))

// 立即补全缺失字段
function ensureAllLangs() {
    const merged = { ...form.value }
    let changed = false
    for (const lang of languages.value) {
        if (!(lang.value in merged)) {
            merged[lang.value] = ''
            changed = true
        }
    }
    if (changed) form.value = merged
}

// 组件挂载时立即同步
onMounted(() => ensureAllLangs())

// form 被外部替换时也同步
watch(() => form.value, () => ensureAllLangs(), { immediate: true })

function save() {
    emit('change', { ...form.value })
    visible.value = false
}
</script>

<template>
    <a-modal v-model:open="visible" :title="dialogTitle" :width="700">
        <div class="default-preview">
            <div class="default-preview__label">默认展示文案（中文）：</div>
            <div class="default-preview__value">{{ form['1'] || '暂未填写' }}</div>
        </div>

        <div class="lang-grid">
            <div v-for="item in otherLangs" :key="item.value" class="lang-item">
                <div class="lang-label">
                    {{ item.label }}<sup class="lang-code">{{ item.code }}</sup>
                </div>
                <a-textarea :disabled="disabled" :show-count="showWordLimit"
                    :maxlength="maxlength || undefined" :placeholder="`请输入${item.label}翻译内容`"
                    v-model:value="form[item.value]" />
            </div>
        </div>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" @click="save">
                <template #icon><CheckOutlined /></template>确认
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.default-preview {
    background: #e6f4ff;
    border: 1px solid #91caff;
    border-radius: 6px;
    padding: 12px 16px;
    margin-bottom: 20px;
}
.default-preview__label {
    font-size: 13px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 6px;
}
.default-preview__value {
    font-size: 14px;
    color: #606266;
    min-height: 20px;
    white-space: pre-wrap;
    word-break: break-all;
}
.lang-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px 24px;
}
.lang-label {
    font-size: 13px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 6px;
}
.lang-code {
    font-size: 11px;
    color: #909399;
    font-weight: normal;
    margin-left: 2px;
    vertical-align: super;
}
</style>
