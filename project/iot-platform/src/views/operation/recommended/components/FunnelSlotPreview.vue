<script setup>
/**
 * 漏斗位合成预览：场景模版（颜色 / 背景图 / 宣传图 / 角标图） + 文案套（17 语言文本）
 *
 * 组件自身只管展示，取值逻辑与"平台下发时的合并规则"一致：
 *   colors / backgroundImage / images / badgeImage ← 场景模版；
 *   title / mainTitle / subTitle / buttonText ← 文案套 content[language]
 *
 * 注意：当前模版、文案套数据来自原型期 mock（sceneTemplateMock.js / copyLibraryMock.js）。
 * 接口就绪后，改由父组件把模版详情与文案套详情传进来即可，组件内部逻辑不变。
 */
import { ref, computed, watch } from 'vue'
import ScenePhonePreview from './ScenePhonePreview.vue'
import { MOCK_SCENE_TEMPLATES, SCENE_LANGS, SAMPLE_CONTENT } from './sceneTemplateMock.js'
import { MOCK_COPY_SETS } from './copyLibraryMock.js'

const props = defineProps({
  /** 场景模版号（后端 funnel_config.sceneTemplateCode） */
  sceneTemplateCode: { type: String, default: '' },
  copyCategoryId: { type: String, default: '' },
  copySetId: { type: String, default: '' },
  slotIndex: { type: Number, default: 0 }
})

/** 与 AddFunnelDrawer 保持一致：随机标识值 */
const RANDOM_COPY_SET = '__random__'

const lang = ref('1')

const template = computed(() => {
  if (!props.sceneTemplateCode) return null
  // 原型 mock 用数字 id，正式数据用业务 code，两者都兼容
  return (
    MOCK_SCENE_TEMPLATES.find(
      (t) =>
        String(t.code) === String(props.sceneTemplateCode) ||
        String(t.id) === String(props.sceneTemplateCode),
    ) || null
  )
})

const isRandom = computed(() => props.copySetId === RANDOM_COPY_SET)

/** 随机模式下的候选池：该类别所有启用中的文案套 */
const randomPool = computed(() => {
  if (!isRandom.value || !props.copyCategoryId) return []
  return MOCK_COPY_SETS.filter(
    (s) => s.categoryId === props.copyCategoryId && s.status === 1
  )
})

/** 随机命中的那一套（切换类别 / 位次时重新抽，也可手动「换一个」） */
const randomSetId = ref('')

function rollRandomCopySet() {
  const pool = randomPool.value
  randomSetId.value = pool.length
    ? pool[Math.floor(Math.random() * pool.length)].id
    : ''
}

watch(
  () => [props.copySetId, props.copyCategoryId],
  () => {
    if (isRandom.value) rollRandomCopySet()
  },
  { immediate: true }
)

const copySet = computed(() => {
  const id = isRandom.value ? randomSetId.value : props.copySetId
  return MOCK_COPY_SETS.find((s) => s.id === id) || null
})

const colors = computed(() => template.value?.colors || {})

/** 宣传图分中英文两版：中文（简体 / 繁体）用 images，其它语言用 imagesEn，英文版缺失回退中文版 */
const images = computed(() => {
  const tpl = template.value
  if (!tpl) return []
  const isZh = lang.value === '1' || lang.value === '3'
  const en = tpl.imagesEn || []
  return !isZh && en.length ? en : tpl.images || []
})

/** 文案取文案套；未选文案套时用示例文案占位，便于看清模版样式 */
const content = computed(() => {
  const set = copySet.value
  if (set) {
    return set.content?.[lang.value] || set.content?.['1'] || {}
  }
  return SAMPLE_CONTENT[lang.value] || SAMPLE_CONTENT['1'] || {}
})

/** 该语言在文案套里缺失（回退中文时要提醒，避免误以为翻译好了） */
const langMissing = computed(() => {
  if (!copySet.value) return false
  return lang.value !== '1' && !copySet.value.content?.[lang.value]
})

const templateLabel = computed(() => template.value?.name || '未选模版')
const copyLabel = computed(() => {
  if (isRandom.value) {
    const name = copySet.value?.name
    return name ? `随机 · 命中「${name}」` : '随机（该类别暂无可选文案套）'
  }
  return copySet.value?.name || '未选文案套'
})
</script>

<template>
  <div class="slot-preview">
    <div class="sp-head">
      效果预览
      <span>漏斗位 #{{ slotIndex + 1 }}</span>
    </div>

    <div class="sp-langs">
      <button
        v-for="item in SCENE_LANGS"
        :key="item.value"
        class="sp-lang"
        :class="{ active: lang === item.value }"
        @click="lang = item.value"
      >
        {{ item.label }}
      </button>
    </div>

    <div v-if="isRandom" class="sp-random">
      <span>随机模式：从该类别 {{ randomPool.length }} 套文案中随机命中</span>
      <button class="sp-random-btn" @click="rollRandomCopySet">换一个</button>
    </div>

    <div v-if="langMissing" class="sp-warn">该语言在文案套中未翻译，预览回退中文</div>

    <ScenePhonePreview
      :content="content"
      :colors="colors"
      :images="images"
      :background-image="template?.backgroundImage || ''"
      :badge-image="template?.badgeImage || ''"
    />

    <div class="sp-src">
      <div><b>样式</b>：{{ templateLabel }}</div>
      <div><b>文案</b>：{{ copyLabel }}</div>
    </div>
  </div>
</template>

<style scoped>
.slot-preview {
  padding: 14px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fbfaff;
}

.sp-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #2b2933;
  margin-bottom: 10px;
}

.sp-head span {
  font-size: 11.5px;
  font-weight: 400;
  color: #9b98a5;
}

.sp-langs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.sp-lang {
  padding: 2px 8px;
  border: 1px solid #ebe8f2;
  border-radius: 10px;
  background: #fff;
  font-size: 11px;
  color: #6b6875;
  cursor: pointer;
}

.sp-lang.active {
  border-color: #2b2933;
  background: #2b2933;
  color: #fff;
}

.sp-warn {
  margin-bottom: 10px;
  padding: 6px 8px;
  border-radius: 6px;
  background: #fff7e6;
  border: 1px solid #ffe0a3;
  font-size: 11.5px;
  color: #ad6800;
}

.sp-random {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  padding: 6px 8px;
  border-radius: 6px;
  background: #f4effc;
  border: 1px solid #e4d8f7;
  font-size: 11.5px;
  color: #6b3fa0;
}

.sp-random-btn {
  flex-shrink: 0;
  padding: 1px 8px;
  border: 1px solid #c9b3e8;
  border-radius: 10px;
  background: #fff;
  font-size: 11px;
  color: #6b3fa0;
  cursor: pointer;
}

.sp-src {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed #e8e5ef;
  font-size: 11.5px;
  line-height: 1.8;
  color: #6b6875;
}

.sp-src b {
  color: #2b2933;
  font-weight: 600;
}
</style>
