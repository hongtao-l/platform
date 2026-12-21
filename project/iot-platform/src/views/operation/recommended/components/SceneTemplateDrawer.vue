<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import ScenePhonePreview from './ScenePhonePreview.vue'
import {
  SCENE_LANGS,
  CONTENT_FIELDS,
  SAMPLE_CONTENT,
  createEmptyForm,
} from './sceneTemplateMock.js'

const props = defineProps({
  editData: { type: Object, default: null },
  appCode: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['submit'])
const { message } = App.useApp()

const form = ref(createEmptyForm())
const previewLang = ref('1')
const saving = ref(false)
const formRef = ref(null)

const isEdit = computed(() => !!form.value.id)
/** 预览用示例文案：模版不承载文案，真实文案由漏斗位选择文案套决定 */
const previewContent = computed(() => SAMPLE_CONTENT[previewLang.value] || SAMPLE_CONTENT['1'])
const previewLangLabel = computed(
  () => SCENE_LANGS.find((l) => l.value === previewLang.value)?.label || '',
)

const rules = {
  code: [
    { required: true, message: '请输入模版ID', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_]+$/, message: '仅支持字母、数字、下划线', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入模版名称', trigger: 'blur' }],
}

watch(visible, (val) => {
  if (!val) return
  previewLang.value = '1'
  if (props.editData) {
    const copy = JSON.parse(JSON.stringify(props.editData))
    copy.images = (copy.images || []).map((url, i) => ({ uid: `img-${i}-${Date.now()}`, url }))
    copy.imagesEn = (copy.imagesEn || []).map((url, i) => ({ uid: `imgEn-${i}-${Date.now()}`, url }))
    copy.colors = { ...createEmptyForm().colors, ...(copy.colors || {}) }
    copy.badgeImage = copy.badgeImage || ''
    copy.backgroundImage = copy.backgroundImage || ''
    form.value = copy
  } else {
    const empty = createEmptyForm(props.appCode)
    empty.images = [{ uid: `img-0-${Date.now()}`, url: '' }, { uid: `img-1-${Date.now()}`, url: '' }]
    empty.imagesEn = [{ uid: `imgEn-0-${Date.now()}`, url: '' }, { uid: `imgEn-1-${Date.now()}`, url: '' }]
    form.value = empty
  }
})

/** 取色器回写：原生颜色选择器输出即为 #rrggbb，无需再做格式转换 */
function setColor(key, val) {
  form.value.colors[key] = val
}

/** 宣传图分组：中文版（简体 / 繁体共用）、英文版（非中文语言使用） */
const imageGroups = [
  { key: 'images', label: '中文版宣传图', tip: '图内文案为中文，简体 / 繁体共用' },
  { key: 'imagesEn', label: '英文版宣传图', tip: '图内文案为英文，非中文语言使用，必传' },
]

function addImage(key) {
  const list = form.value[key]
  if (list.length >= 3) {
    message.warning('最多 3 张宣传图')
    return
  }
  list.push({ uid: `${key}-${list.length}-${Date.now()}`, url: '' })
}

function removeImage(key, index) {
  form.value[key].splice(index, 1)
}

/** 预览用图片：中文语言看中文版，其它语言看英文版；英文版未传时回退中文版 */
const previewImages = computed(() => {
  const pick = (key) => (form.value[key] || []).map((i) => i.url).filter(Boolean)
  if (previewLang.value === '1' || previewLang.value === '3') return pick('images')
  const en = pick('imagesEn')
  return en.length ? en : pick('images')
})

async function handleSave() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  const cnImages = (form.value.images || []).map((i) => i.url).filter(Boolean)
  const enImages = (form.value.imagesEn || []).map((i) => i.url).filter(Boolean)
  if (!cnImages.length) {
    message.error('请至少上传 1 张中文版宣传图')
    return
  }
  if (!enImages.length) {
    message.error('请至少上传 1 张英文版宣传图')
    return
  }

  saving.value = true
  try {
    emit('submit', {
      id: form.value.id,
      appCode: form.value.appCode || props.appCode,
      code: form.value.code,
      name: form.value.name,
      type: 'package_upgrade',
      colors: { ...form.value.colors },
      images: cnImages,
      imagesEn: enImages,
      backgroundImage: form.value.backgroundImage || '',
      badgeImage: form.value.badgeImage || '',
    })
    visible.value = false
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :title="isEdit ? '编辑场景模版' : '新建场景模版'"
    :width="1180"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="st-drawer">
      <!-- 左：基础配置 -->
      <div class="st-col">
        <div class="st-block">
          <div class="st-block-title">基础配置</div>
          <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '84px' }">
            <a-form-item label="模版ID" name="code">
              <a-input
                v-model:value="form.code"
                placeholder="如：TPL_UP_001"
                :disabled="isEdit"
                :maxlength="64"
              />
            </a-form-item>
            <a-form-item label="模版名称" name="name">
              <a-input v-model:value="form.name" placeholder="如：云空间升级弹窗" :maxlength="50" />
            </a-form-item>
            <a-form-item label="角标图" name="badgeImage">
              <div class="st-badge-upload">
                <uploadOnceImage v-model="form.badgeImage" size="56" />
                <div class="st-badge-meta">
                  <a-input
                    v-model:value="form.badgeImage"
                    size="small"
                    placeholder="或粘贴图片URL"
                    allow-clear
                  />
                  <div class="st-badge-tip">
                    可选。小火箭 / 小火花等素材上传后，浮在「¥0.25/天 · 限时补贴价」胶囊右上角；建议 1:1 透明底，客户端按 20px 展示。
                  </div>
                </div>
              </div>
            </a-form-item>
          </a-form>
          <div class="st-type-row">
            <span class="st-type-label">模版类型</span>
            <a-tag color="blue">套餐升级对比弹窗</a-tag>
            <span class="st-type-tip">当前仅支持此类型</span>
          </div>
        </div>

        <div class="st-block">
          <div class="st-block-title">颜色风格</div>
          <div class="st-color-row">
            <span class="st-color-label">背景图</span>
            <uploadOnceImage v-model="form.backgroundImage" size="56" />
            <a-input
              v-model:value="form.backgroundImage"
              size="small"
              class="st-color-url"
              placeholder="或粘贴图片URL，留空=用背景色纯色"
              allow-clear
            />
            <span class="st-color-tip">可选，整图铺满弹窗（图片优先）</span>
          </div>
          <div v-for="item in [
            { key: 'mainColor', label: '主色', tip: '主标题文字' },
            { key: 'accentColor', label: '点缀色', tip: '顶部标签底色' },
            { key: 'backgroundColor', label: '背景色', tip: '弹窗底色' },
            { key: 'subTitleColor', label: '副标题色', tip: '副标题文字' },
            { key: 'buttonBgColor', label: '按钮底色', tip: '主按钮背景' },
            { key: 'buttonTextColor', label: '按钮文字色', tip: '主按钮文字' },
          ]" :key="item.key" class="st-color-row">
            <span class="st-color-label">{{ item.label }}</span>
            <label class="st-color-chip" :style="{ background: form.colors[item.key] }">
              <input
                type="color"
                :value="form.colors[item.key]"
                @input="setColor(item.key, $event.target.value)"
              />
            </label>
            <span class="st-color-val">{{ form.colors[item.key] }}</span>
            <span class="st-color-tip">{{ item.tip }}</span>
          </div>
        </div>

        <div class="st-block">
          <div class="st-block-title">
            宣传图（整图）
            <span class="st-block-sub">中英文各 1~3 张，分别按顺序铺图</span>
          </div>
          <div v-for="group in imageGroups" :key="group.key" class="st-img-group">
            <div class="st-img-group-title">
              {{ group.label }}
              <span class="st-block-sub">{{ group.tip }}</span>
            </div>
            <div class="st-img-list">
              <div v-for="(img, index) in form[group.key]" :key="img.uid" class="st-img-item">
                <uploadOnceImage v-model="img.url" size="104" />
                <a-input v-model:value="img.url" size="small" placeholder="或粘贴图片URL" class="st-img-url" />
                <div class="st-img-meta">
                  <span class="st-img-index">图 {{ index + 1 }}</span>
                </div>
                <a-button
                  v-if="form[group.key].length > 1"
                  type="text"
                  size="small"
                  danger
                  class="st-img-del"
                  @click="removeImage(group.key, index)"
                >
                  <template #icon><DeleteOutlined /></template>
                </a-button>
              </div>
              <div v-if="form[group.key].length < 3" class="st-img-add" @click="addImage(group.key)">
                <PlusOutlined />
                <span>添加图片</span>
              </div>
            </div>
          </div>
          <div class="st-hint">
            宣传图由 UI 设计并切好整图后上传，文案已做进图片，客户端只按顺序铺图，不叠加任何文字。
            同一张图需上传两份：中文版（客户端语言为中文时使用）、英文版（其它语言使用）。
          </div>
        </div>
      </div>

      <!-- 中：文案预览（只读，文案由此处不编辑） -->
      <div class="st-col">
        <div class="st-block st-grow">
          <div class="st-block-title">
            文案预览
            <span class="st-block-sub">示例文案 · 只读</span>
          </div>

          <div class="st-preview-note">
            模版只负责样式（颜色 + 宣传图）。投放时用哪一套文案由
            <b>推荐位套餐漏斗 → 漏斗位</b> 选择文案套决定，文案本身在
            <b>文案库</b> 按类别维护。
          </div>

          <div class="st-preview-sub">
            <span class="st-preview-sub-label">预览语言</span>
            <span class="st-field-lang">{{ previewLangLabel }}</span>
          </div>

          <div class="st-lang-wrap">
            <button
              v-for="lang in SCENE_LANGS"
              :key="lang.value"
              class="st-lang-chip"
              :class="{ active: previewLang === lang.value }"
              @click="previewLang = lang.value"
            >
              {{ lang.label }}
            </button>
          </div>

          <div class="st-readonly-list">
            <div v-for="field in CONTENT_FIELDS" :key="field.key" class="st-readonly-row">
              <span class="st-readonly-label">{{ field.label }}</span>
              <span class="st-readonly-value">{{ previewContent[field.key] || '—' }}</span>
            </div>
          </div>

          <div class="st-legend">
            <span class="st-legend-tip">
              以上为示例文案，模版内不可修改。价格（¥15/月、¥0.25/天）由客户端按套餐数据计算；
              《云服务协议》、关闭按钮为客户端固定内容。
            </span>
          </div>
        </div>
      </div>

      <!-- 右：实时预览 -->
      <div class="st-col st-col-preview">
        <div class="st-block">
          <div class="st-block-title">
            实时预览
            <span class="st-block-sub">{{ previewLangLabel }}</span>
          </div>
          <ScenePhonePreview
            :content="previewContent"
            :colors="form.colors"
            :images="previewImages"
            :background-image="form.backgroundImage"
            :badge-image="form.badgeImage"
          />
        </div>
      </div>
    </div>

    <div class="st-footer">
      <span class="st-footer-tip">保存后生成一条变更历史；停用/启用对客户端立即生效</span>
      <a-button @click="visible = false">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="saving" @click="handleSave">
        <template #icon><CheckOutlined /></template>保存模版
      </a-button>
    </div>
  </a-drawer>
</template>

<style scoped>
.st-drawer {
  display: grid;
  grid-template-columns: 340px minmax(360px, 1fr) 340px;
  gap: 16px;
  align-items: start;
  padding-bottom: 12px;
}

.st-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.st-col-preview {
  position: sticky;
  top: 0;
}

.st-block {
  border: 1px solid #ececf1;
  border-radius: 10px;
  padding: 14px 16px 16px;
  background: #fff;
}

.st-grow {
  min-height: 520px;
}

.st-block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #1f1d26;
  margin-bottom: 12px;
}

.st-block-sub {
  font-size: 11px;
  font-weight: 400;
  color: #9b98a5;
}

.st-preview-note {
  padding: 10px 12px;
  background: #f7f6fa;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: #6b6875;
  margin-bottom: 14px;
}

.st-preview-note b {
  color: #2b2933;
  font-weight: 600;
}

.st-preview-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.st-preview-sub-label {
  font-size: 12px;
  color: #9b98a5;
}

.st-readonly-list {
  display: flex;
  flex-direction: column;
  border: 1px solid #f0eef3;
  border-radius: 8px;
  overflow: hidden;
}

.st-readonly-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 12px;
  font-size: 12.5px;
}

.st-readonly-row + .st-readonly-row {
  border-top: 1px solid #f6f4f9;
}

.st-readonly-label {
  flex: 0 0 132px;
  color: #9b98a5;
}

.st-readonly-value {
  flex: 1;
  min-width: 0;
  color: #2b2933;
  line-height: 1.5;
  word-break: break-word;
}

.st-badge-upload {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.st-badge-meta {
  flex: 1;
  min-width: 0;
}

.st-badge-tip {
  margin-top: 6px;
  font-size: 11px;
  line-height: 1.5;
  color: #a3a0ab;
}

.st-type-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.st-type-label {
  font-size: 13px;
  color: #5c5a66;
}

.st-type-tip {
  font-size: 11px;
  color: #b3b0bc;
}

.st-color-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.st-color-label {
  width: 58px;
  font-size: 12px;
  color: #5c5a66;
  flex: none;
}

/* 色块即取色器入口：原生 input[type=color] 铺满并透明，输出值固定为 #rrggbb */
.st-color-chip {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: 1px solid #e4e3ea;
  overflow: hidden;
  cursor: pointer;
  flex: none;
}

.st-color-chip input {
  position: absolute;
  inset: -8px;
  width: 60px;
  height: 60px;
  border: none;
  padding: 0;
  cursor: pointer;
  background: transparent;
}

.st-color-val {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 11.5px;
  color: #6b6875;
  width: 62px;
}

.st-color-url {
  flex: 1;
  min-width: 0;
  font-size: 12px;
}

.st-color-tip {
  font-size: 11px;
  color: #b3b0bc;
}

.st-img-group + .st-img-group {
  margin-top: 16px;
}

.st-img-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--ant-color-text);
}

.st-img-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.st-img-item {
  position: relative;
  width: 104px;
}

.st-img-url {
  margin-top: 6px;
}

.st-img-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 11px;
  color: #8b8794;
}

.st-img-del {
  position: absolute;
  top: -6px;
  right: -6px;
}

.st-img-add {
  width: 104px;
  height: 104px;
  border: 1px dashed #d9d6e0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #9b98a5;
  font-size: 11px;
  cursor: pointer;
  background: #fafafc;
}

.st-img-add:hover {
  border-color: #2b2933;
  color: #5c5a66;
}

.st-hint {
  margin-top: 10px;
  font-size: 11px;
  line-height: 1.6;
  color: #9b98a5;
}

.st-ref-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 10px;
  background: #fbfaff;
  border: 1px solid #eeebf6;
  border-radius: 8px;
  margin-bottom: 8px;
}

.st-ref-label {
  font-size: 12px;
  font-weight: 600;
  color: #4a4753;
  white-space: nowrap;
}

.st-ref-select {
  width: 120px;
}

.st-ref-wide {
  width: 170px;
}

.st-ref-hint {
  font-size: 11px;
  color: #9b98a5;
  line-height: 1.5;
  margin-bottom: 10px;
}

.st-ai-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f6f7fb;
  margin-bottom: 12px;
}

.st-ai-text {
  flex: 1;
  font-size: 12px;
  color: #6b6875;
  line-height: 1.5;
}

.st-lang-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.st-lang-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid #e4e3ea;
  border-radius: 7px;
  background: #fff;
  font-size: 12px;
  color: #6b6875;
  cursor: pointer;
  transition: all 0.15s;
}

.st-lang-chip:hover {
  border-color: #b9b6c2;
}

.st-lang-chip.active {
  border-color: #2b2933;
  color: #1f1d26;
  font-weight: 600;
  background: #f7f7fa;
}

.st-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.st-dot.manual {
  background: #12a150;
}

.st-dot.ai {
  background: #3b6cf6;
}

.st-field-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #ececf1;
}

.st-field-lang {
  font-size: 13px;
  font-weight: 600;
  color: #1f1d26;
}

.flex-1 {
  flex: 1;
}

.st-form-item {
  margin-bottom: 14px;
}

.st-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding-top: 10px;
  border-top: 1px dashed #ececf1;
  font-size: 11px;
  color: #8b8794;
}

.st-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.st-legend-tip {
  color: #a3a0ab;
  line-height: 1.6;
}

.st-footer {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  background: #fff;
  border-top: 1px solid #f0eff4;
}

.st-footer-tip {
  flex: 1;
  font-size: 11px;
  color: #9b98a5;
}
</style>
