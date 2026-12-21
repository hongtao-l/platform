<script setup>
import { computed, ref } from 'vue'
import { App } from 'antdv-next'
import { TranslationOutlined } from '@antdv-next/icons'
import language from '@/components/multilingual/language.json'

const { message } = App.useApp()

// 语言 1 为中文原文，内嵌区只展示外语；补阿拉伯语 17，与后端 sceneLanguageNames 对齐
const langs = [
    ...language.filter((l) => l.value !== '1'),
    { label: '阿拉伯语', value: '17', code: 'ar' },
].map((l) => ({ ...l, rtl: l.value === '17' }))

const model = defineModel({ default: () => ({}) })

const props = defineProps({
    title: { type: String, default: '多语言名称' },
    // 单语言字符上限，与输入框 maxlength 保持一致
    maxlength: { type: Number, default: 0 },
    disabled: { type: Boolean, default: false },
    // 传入 async (text, maxLen) => ({ '2': '...' }) 才显示 AI 按钮
    aiTranslate: { type: Function, default: null },
})

const folded = ref(false)
const translating = ref(false)

const total = computed(() => langs.length)
const filled = computed(() => langs.filter((l) => String(model.value?.[l.value] ?? '').trim()).length)

function setVal(val, v) {
    model.value = { ...(model.value || {}), [val]: v }
}

function onClear() {
    const next = { ...(model.value || {}) }
    for (const l of langs) delete next[l.value]
    model.value = next
    message.success('已清空译文')
}

async function onAiTranslate() {
    if (typeof props.aiTranslate !== 'function') return
    const base = String(model.value?.['1'] ?? '').trim()
    if (!base) {
        message.warning('请先填写中文内容')
        return
    }
    translating.value = true
    try {
        const result = (await props.aiTranslate(base, props.maxlength || 0)) || {}
        const next = { ...(model.value || {}) }
        let filledCount = 0
        let keptCount = 0
        for (const l of langs) {
            const v = String(result[l.value] ?? '').trim()
            if (!v) continue
            // 人工已填的译文不覆盖
            if (String(next[l.value] ?? '').trim()) {
                keptCount++
                continue
            }
            next[l.value] = props.maxlength ? v.slice(0, props.maxlength) : v
            filledCount++
        }
        model.value = next
        if (!filledCount && !keptCount) {
            message.error('翻译失败，请重试')
            return
        }
        message.success(
            keptCount
                ? `已填充 ${filledCount} 种外语，${keptCount} 种已有译文保持不变`
                : `已填充 ${filledCount} 种外语译文，请核对后保存`,
        )
    } catch (e) {
        message.error(e?.message || '翻译失败，请重试')
    } finally {
        translating.value = false
    }
}
</script>

<template>
    <div class="ml-inline">
        <div class="ml-inline__head">
            <span class="ml-inline__title">
                {{ title }}
                <a-tag color="blue" :bordered="false" class="m-0">{{ total }} 语种</a-tag>
            </span>
            <span class="ml-inline__count" :class="{ 'is-done': filled >= total }">
                已配 {{ filled }} / {{ total }} 种外语
            </span>
            <span class="flex-1" />
            <a-button v-if="aiTranslate" type="primary" size="small" :loading="translating" :disabled="disabled"
                @click="onAiTranslate">
                <template #icon><TranslationOutlined /></template>AI 一键翻译
            </a-button>
            <a-button type="link" size="small" :disabled="disabled" @click="onClear">清空</a-button>
            <a-button type="link" size="small" @click="folded = !folded">{{ folded ? '展开' : '收起' }}</a-button>
        </div>
        <div v-show="!folded" class="ml-inline__body">
            <div class="ml-inline__grid">
                <div v-for="l in langs" :key="l.value" class="ml-inline__item">
                    <div class="ml-inline__label">
                        <b>{{ l.label }}</b>
                        <span class="ml-inline__code">{{ l.code }}</span>
                        <span class="ml-inline__badge"
                            :class="{ 'is-filled': String(model?.[l.value] ?? '').trim() }">
                            {{ String(model?.[l.value] ?? '').trim() ? '已填' : '未填' }}
                        </span>
                        <span class="ml-inline__len">{{ String(model?.[l.value] ?? '').length }}{{ maxlength ? ' / ' + maxlength : '' }}</span>
                    </div>
                    <a-textarea :value="model?.[l.value]" :maxlength="maxlength || undefined" :disabled="disabled"
                        :dir="l.rtl ? 'rtl' : undefined" :auto-size="{ minRows: 1, maxRows: 3 }" :bordered="false"
                        placeholder="未填则回退中文" @update:value="(v) => setVal(l.value, v)" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.ml-inline {
    margin-top: 10px;
    border: 1px solid #e8eaed;
    border-radius: 8px;
    background: #fafbfc;
    overflow: hidden;
}

.ml-inline__head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #f7f8fa;
    border-bottom: 1px solid #eef0f2;
}

.ml-inline__title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #303133;
}

.ml-inline__count {
    font-size: 12px;
    color: #8f959e;
}

.ml-inline__count.is-done {
    color: #237804;
    font-weight: 600;
}

.ml-inline__body {
    padding: 12px;
}

.ml-inline__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 12px;
}

.ml-inline__item {
    border: 1px solid #e8eaed;
    border-radius: 6px;
    background: #fff;
    padding: 7px 9px 6px;
    transition: 0.15s;
}

.ml-inline__item:focus-within {
    border-color: #1677ff;
    box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.08);
}

.ml-inline__label {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    color: #8f959e;
    margin-bottom: 4px;
}

.ml-inline__label b {
    color: #1f2329;
    font-size: 12.5px;
    font-weight: 600;
}

.ml-inline__code {
    font-size: 9.5px;
    color: #c2c6cd;
}

.ml-inline__badge {
    margin-left: 2px;
    padding: 0 5px;
    border-radius: 8px;
    font-size: 10px;
    line-height: 16px;
    color: #8f959e;
    background: #f2f3f5;
}

.ml-inline__badge.is-filled {
    color: #1677ff;
    background: #e6f4ff;
}

.ml-inline__len {
    margin-left: auto;
    font-size: 11px;
    color: #8f959e;
    font-variant-numeric: tabular-nums;
}
</style>
