<script setup>
import language from "./language.json"
import { PlusOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const form = defineModel({ required: true, default: () => ({}) })
const emit = defineEmits(["save"])
const showInputLanguage = ref(false)
const languages = ref(language)

const {
    showWordLimit = false,
    maxlength = 0,
    disabled = false,
    link = false,
    buttonText = '多语言',
    dialogTitle = '配置多语言翻译',
} = defineProps(['link', 'showWordLimit', 'maxlength', 'disabled', 'buttonText', 'dialogTitle'])

const otherLangs = computed(() => languages.value.filter(l => l.value !== '1'))
function save() {
    emit("save")
    showInputLanguage.value = false
}
</script>

<template>
    <a-button v-if="link" type="link" size="small" @click="showInputLanguage = true">
        <template #icon><PlusOutlined /></template>{{ buttonText }}
    </a-button>

    <a-button v-else @click="showInputLanguage = true">
        <template #icon><PlusOutlined /></template>{{ buttonText }}
    </a-button>

    <a-modal v-model:open="showInputLanguage" :title="dialogTitle" :width="700">
        <!-- 默认中文预览 -->
        <div class="default-preview">
            <div class="default-preview__label">默认展示文案（中文）：</div>
            <div class="default-preview__value">{{ form['1'] || '暂未填写' }}</div>
        </div>

        <!-- 其他语言 2列布局 -->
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
            <a-button @click="showInputLanguage = false">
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
