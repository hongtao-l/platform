<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { ThunderboltOutlined, DeleteOutlined } from '@antdv-next/icons'
import { SCENE_LANGS, CONTENT_FIELDS, countLangCoverage } from './sceneTemplateMock.js'
import { createEmptyCopySet } from './copyLibraryMock.js'
import { translateCopySet } from '@/api/operation/recommend.js'

const props = defineProps({
  editData: { type: Object, default: null },
  // 类别选项由父组件传入（取自 recommend/copyLibrary/categoryList 接口），不再用本地 mock
  categoryOptions: { type: Array, default: () => [] },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['submit'])
const { message } = App.useApp()

const form = ref(createEmptyCopySet())
const activeLang = ref('1')
const translating = ref(false)
const saving = ref(false)
const formRef = ref(null)

const isEdit = computed(() => !!form.value.id)
const activeContent = computed(() => form.value.content[activeLang.value] || {})
const currentLangLabel = computed(
  () => SCENE_LANGS.find((l) => l.value === activeLang.value)?.label || '',
)
const coverage = computed(() => countLangCoverage(form.value.content))

const rules = {
  name: [{ required: true, message: '请输入文案名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择文案类别', trigger: 'change' }],
}

watch(visible, (val) => {
  if (!val) return
  activeLang.value = '1'
  form.value = props.editData
    ? JSON.parse(JSON.stringify(props.editData))
    : createEmptyCopySet(props.categoryOptions[0]?.value || '')
})

function switchLang(val) {
  activeLang.value = val
}

function updField(key, val) {
  if (!form.value.content[activeLang.value]) {
    form.value.content[activeLang.value] = { source: 'manual' }
  }
  form.value.content[activeLang.value][key] = val
  form.value.content[activeLang.value].source = 'manual'
}

function handleReset(lang) {
  form.value.content[lang] = { title: '', mainTitle: '', subTitle: '', buttonText: '', source: 'manual' }
}

/** 调后端 translate 接口，由后端调 LLM 把中文补齐为其余 16 种语言 */
async function handleTranslate() {
  const cn = form.value.content['1'] || {}
  if (!cn.mainTitle) {
    message.warning('请先填写中文主标题，再执行 AI 翻译')
    return
  }
  translating.value = true
  try {
    const res = await translateCopySet({
      content: {
        1: {
          title: cn.title || '',
          mainTitle: cn.mainTitle || '',
          subTitle: cn.subTitle || '',
          buttonText: cn.buttonText || '',
          source: 'manual',
        },
      },
    })
    if (res.code !== 0) {
      message.error(res.msg || 'AI 翻译失败，请重试')
      return
    }
    const list = res.data?.content || {}
    let filled = 0
    Object.entries(list).forEach(([lang, item]) => {
      if (!item) return
      if (lang !== '1') filled += 1
      form.value.content[lang] = {
        title: item.title || '',
        mainTitle: item.mainTitle || '',
        subTitle: item.subTitle || '',
        buttonText: item.buttonText || '',
        source: item.source || 'ai',
      }
    })
    const expected = SCENE_LANGS.length - 1
    if (filled >= expected) {
      message.success(`已生成 ${filled} 种语言译文，可逐条校对`)
    } else {
      message.warning(`已生成 ${filled}/${expected} 种语言，部分语言缺失，可再次点击补齐`)
    }
  } catch (e) {
    message.error(e?.message || 'AI 翻译失败，请重试')
  } finally {
    translating.value = false
  }
}

async function handleSave() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const content = {}
    Object.entries(form.value.content).forEach(([lang, item]) => {
      if (item && (item.title || item.mainTitle || item.subTitle || item.buttonText)) {
        content[lang] = {
          title: item.title || '',
          mainTitle: item.mainTitle || '',
          subTitle: item.subTitle || '',
          buttonText: item.buttonText || '',
          source: item.source || 'manual',
        }
      }
    })
    emit('submit', {
      ...JSON.parse(JSON.stringify(form.value)),
      content,
      updatedAt: form.value.updatedAt || '2026-11-02 10:00',
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :width="880"
    :title="isEdit ? '编辑文案' : '新建文案'"
    placement="right"
  >
    <template #extra>
      <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
    </template>

    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <div class="cl-block">
        <div class="cl-block-title">基础信息</div>
        <div class="cl-grid">
          <a-form-item label="文案名称" name="name">
            <a-input v-model:value="form.name" placeholder="如：新购-标准版" :maxlength="30" />
          </a-form-item>
          <a-form-item label="文案类别" name="categoryId">
            <a-select
              v-model:value="form.categoryId"
              :options="categoryOptions"
              placeholder="选择类别"
            />
          </a-form-item>
          <a-form-item label="状态">
            <a-radio-group v-model:value="form.status">
              <a-radio :value="1">启用</a-radio>
              <a-radio :value="0">停用</a-radio>
            </a-radio-group>
          </a-form-item>
        </div>
      </div>

      <div class="cl-block">
        <div class="cl-block-title">
          多语言文案
          <span class="cl-block-sub">已配置 {{ coverage }}/{{ SCENE_LANGS.length }}</span>
        </div>

        <div class="cl-ai-bar">
          <div class="cl-ai-text">
            只录中文，AI 翻译其余 {{ SCENE_LANGS.length - 1 }} 种语言；<b>不扩写</b>，超长自动换更短的词
          </div>
          <a-button type="primary" :loading="translating" @click="handleTranslate">
            <template #icon><ThunderboltOutlined /></template>
            AI 翻译 {{ SCENE_LANGS.length - 1 }} 种语言
          </a-button>
        </div>

        <div class="cl-lang-wrap">
          <button
            v-for="lang in SCENE_LANGS"
            :key="lang.value"
            class="cl-lang-chip"
            :class="{
              active: activeLang === lang.value,
              filled: form.content[lang.value] && form.content[lang.value].mainTitle,
            }"
            @click="switchLang(lang.value)"
          >
            {{ lang.label }}
            <i v-if="form.content[lang.value] && form.content[lang.value].source === 'ai'" class="cl-dot ai"></i>
            <i v-else-if="form.content[lang.value] && form.content[lang.value].mainTitle" class="cl-dot manual"></i>
          </button>
        </div>

        <div class="cl-field-head">
          <span class="cl-field-lang">{{ currentLangLabel }}</span>
          <a-tag v-if="activeLang === '1'" color="green">主语言</a-tag>
          <a-tag v-else-if="activeContent.source === 'ai'" color="blue">AI 翻译 · 可校对</a-tag>
          <a-tag v-else-if="activeContent.mainTitle" color="default">人工填写</a-tag>
          <a-tag v-else color="warning">未配置</a-tag>
          <div class="flex-1"></div>
          <a-button
            v-if="activeLang !== '1' && activeContent.mainTitle"
            type="link"
            size="small"
            @click="handleReset(activeLang)"
          >
            <template #icon><DeleteOutlined /></template>清空该语言
          </a-button>
        </div>

        <a-form-item
          v-for="field in CONTENT_FIELDS"
          :key="field.key"
          :label="field.label"
          :required="field.required"
          class="cl-form-item"
        >
          <a-input
            :value="activeContent[field.key]"
            :placeholder="field.placeholder"
            :maxlength="field.maxlength"
            show-count
            @update:value="(val) => updField(field.key, val)"
          />
        </a-form-item>

        <div class="cl-legend">
          <span><i class="cl-dot manual"></i>人工填写</span>
          <span><i class="cl-dot ai"></i>AI 翻译</span>
          <span class="cl-legend-tip">
            文案库只保存 16 语言 × 4 字段文本；价格、协议、按钮样式均由客户端或场景模版决定。
          </span>
        </div>
      </div>
    </a-form>
  </a-drawer>
</template>

<style scoped>
.cl-block + .cl-block {
  margin-top: 18px;
}

.cl-block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #2b2933;
  margin-bottom: 10px;
}

.cl-block-sub {
  font-size: 11.5px;
  font-weight: 400;
  color: #9b98a5;
}

.cl-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
}

.cl-ai-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: #f7f6fa;
  border-radius: 8px;
  margin-bottom: 12px;
}

.cl-ai-text {
  font-size: 12px;
  color: #6b6875;
  line-height: 1.5;
}

.cl-lang-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.cl-lang-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border: 1px solid #e6e3ec;
  background: #fff;
  border-radius: 14px;
  font-size: 12px;
  color: #4a4753;
  cursor: pointer;
  transition: all 0.15s;
}

.cl-lang-chip:hover {
  border-color: #c9c4d6;
}

.cl-lang-chip.active {
  border-color: #2b2933;
  color: #2b2933;
  font-weight: 600;
  background: #f3f1f7;
}

.cl-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  display: inline-block;
}

.cl-dot.manual {
  background: #35b37e;
}

.cl-dot.ai {
  background: #3b82f6;
}

.cl-field-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-top: 1px dashed #ece9f1;
  margin-bottom: 6px;
}

.cl-field-lang {
  font-size: 12.5px;
  font-weight: 600;
  color: #2b2933;
}

.cl-form-item {
  margin-bottom: 10px;
}

.cl-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 11px;
  color: #9b98a5;
  margin-top: 4px;
}

.cl-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cl-legend-tip {
  flex-basis: 100%;
  line-height: 1.5;
}

.flex-1 {
  flex: 1;
}
</style>
