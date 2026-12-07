<template>
  <div class="guide-wrap">
    <!-- 左侧步骤列表 -->
    <aside class="guide-nav">
      <div class="guide-nav-head">
        <span class="guide-nav-title">指引步骤</span>
        <button class="guide-add" title="添加步骤" @click="addStep">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4">
            <path d="M12 5v14M5 12h14" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <div class="guide-nav-list">
        <div
          v-for="(s, i) in model.steps"
          :key="s.uid"
          class="guide-nav-item"
          :class="{ active: i === activeIndex }"
          @click="activeIndex = i"
        >
          <span class="guide-nav-name">{{ s.title || `步骤${i + 1}` }}</span>
          <span class="guide-nav-ops">
            <button :disabled="i === 0" title="上移" @click.stop="move(i, -1)">↑</button>
            <button :disabled="i === model.steps.length - 1" title="下移" @click.stop="move(i, 1)">↓</button>
            <button class="danger" title="删除" @click.stop="removeStep(i)">×</button>
          </span>
        </div>

        <div v-if="!model.steps.length" class="guide-nav-empty">暂无步骤</div>
      </div>
    </aside>

    <!-- 右侧编辑区 -->
    <section class="guide-main">
      <div class="guide-tip">
        <el-icon><InfoFilled /></el-icon>
        <span>安装指引会在 APP 设备激活页面展示，请确保文案准确且配图清晰。</span>
      </div>

      <template v-if="current">
        <div class="guide-field">
          <label class="guide-label">步骤标题 <em>*</em></label>
          <el-input v-model="current.title" placeholder="请输入步骤标题" />
        </div>

        <div class="guide-field">
          <label class="guide-label">
            安装指引配图 / 视频 <em>*</em>
            <el-tooltip placement="top" :show-after="80">
              <template #content>
                <div style="max-width: 360px; line-height: 1.7">
                  建议图片尺寸 800px*600px，大小不超过 200K，支持 png 和 gif 格式，gif 格式建议帧数不要超过 10 帧。<br />
                  视频：建议尺寸 600px*450px，不超过 500K，不超过 15 秒，支持 .mp4 格式
                </div>
              </template>
              <el-icon class="guide-tip-icon"><InfoFilled /></el-icon>
            </el-tooltip>
          </label>
          <el-upload
            class="guide-upload"
            drag
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*,video/*"
            :on-change="f => onMedia(current, f)"
          >
            <div v-if="current.media" class="guide-media">
              <img v-if="current.mediaType === 'image'" :src="current.mediaUrl" alt="" />
              <video v-else :src="current.mediaUrl" muted />
              <span class="guide-media-name">{{ current.media }}</span>
            </div>
            <div v-else class="guide-upload-empty">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="26" height="26">
                <path d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>点击或拖拽上传（图片 / GIF / 视频）</span>
            </div>
          </el-upload>
        </div>

        <div class="guide-field">
          <label class="guide-label">安装指引文案 <em>*</em></label>
          <LangField v-model="current.text" placeholder="请输入安装指引文案" />
          <div class="guide-hint">中文、英文为必填，点右侧图标可配置其余 15 种语言</div>
        </div>
      </template>

      <div v-else class="guide-empty">
        点击左上角 <b>+</b> 添加第一个安装指引步骤
      </div>
    </section>

    <!-- 右侧：APP 预览 -->
    <InstallGuidePreview :steps="model.steps" :active-index="activeIndex" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import LangField from '@/components/LangField.vue'
import InstallGuidePreview from './InstallGuidePreview.vue'

const props = defineProps({
  model: { type: Object, required: true }
})
const model = props.model

const activeIndex = ref(0)
const current = computed(() => model.steps[activeIndex.value] || null)

// 删除后下标收敛
watch(
  () => model.steps.length,
  (len) => {
    if (activeIndex.value > len - 1) activeIndex.value = Math.max(0, len - 1)
  }
)

let seed = 0
function newStep() {
  return { uid: `g${++seed}_${Date.now()}`, title: '', media: '', mediaType: '', mediaUrl: '', text: {} }
}

function addStep() {
  if (model.steps.length >= 10) {
    ElMessage.warning('安装指引最多 10 个步骤')
    return
  }
  model.steps.push(newStep())
  activeIndex.value = model.steps.length - 1
}

function removeStep(index) {
  model.steps.splice(index, 1)
}

function move(index, delta) {
  const target = index + delta
  if (target < 0 || target >= model.steps.length) return
  const list = model.steps
  ;[list[index], list[target]] = [list[target], list[index]]
  activeIndex.value = target
}

function onMedia(step, file) {
  step.media = file.name
  step.mediaType = file.raw && file.raw.type.startsWith('video') ? 'video' : 'image'
  step.mediaUrl = file.raw ? URL.createObjectURL(file.raw) : ''
}
</script>

<style lang="scss" scoped>
.guide-wrap {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

/* ---------- 左侧步骤列表 ---------- */
.guide-nav {
  width: 200px;
  flex-shrink: 0;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  overflow: hidden;
}

.guide-nav-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-lighter, #e4e7ed);
}

.guide-nav-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.guide-add {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--sky-600, #0284c7);
  color: #fff;
  border: none;
  cursor: pointer;

  &:hover {
    background: var(--sky-500, #0ea5e9);
  }
}

.guide-nav-list {
  padding: 6px;
  max-height: 460px;
  overflow-y: auto;
}

.guide-nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  border-left: 2px solid transparent;

  &:hover {
    background: #f5f7fa;
  }

  &.active {
    background: #eaf3ff;
    border-left-color: var(--sky-500, #0ea5e9);
  }
}

.guide-nav-name {
  font-size: 13px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.guide-nav-ops {
  display: flex;
  gap: 2px;
  flex-shrink: 0;

  button {
    width: 18px;
    height: 18px;
    border: none;
    background: transparent;
    color: var(--text-placeholder);
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
    border-radius: 3px;

    &:hover:not(:disabled) {
      background: #fff;
      color: var(--sky-600, #0284c7);
    }

    &.danger:hover {
      color: #f43f5e;
    }

    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
  }
}

.guide-nav-empty {
  padding: 18px 0;
  text-align: center;
  font-size: 12px;
  color: var(--text-placeholder);
}

/* ---------- 右侧编辑区 ---------- */
.guide-main {
  flex: 1;
  min-width: 0;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  padding: 16px 20px 20px;
}

.guide-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  background: #eaf3ff;
  border: 1px solid #bcdcff;
  border-radius: 6px;
  font-size: 12px;
  color: #2563eb;
  margin-bottom: 18px;

  .el-icon {
    flex-shrink: 0;
    font-size: 15px;
  }
}

.guide-field {
  margin-bottom: 18px;
}

.guide-label {
  display: block;
  font-size: 13px;
  color: var(--text-primary);
  margin-bottom: 8px;

  em {
    color: #f56c6c;
    font-style: normal;
    margin-left: 2px;
  }
}

.guide-tip-icon {
  font-size: 13px;
  color: var(--text-placeholder);
  cursor: help;
  margin-left: 4px;
  vertical-align: -1px;
}

.guide-hint {
  font-size: 12px;
  color: var(--text-placeholder);
  margin-top: 6px;
}

.guide-upload {
  display: block;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    padding: 0;
    border-radius: 8px;
    background: #fafbfc;
  }
}

.guide-upload-empty {
  height: 150px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-placeholder);
}

.guide-media {
  position: relative;
  width: 100%;
  height: 180px;
  border-radius: 6px;
  overflow: hidden;

  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #0f172a0d;
  }
}

.guide-media-name {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 4px 10px;
  font-size: 11px;
  color: #fff;
  background: rgba(15, 23, 42, 0.55);
  text-align: left;
}

.guide-empty {
  padding: 60px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-placeholder);

  b {
    color: var(--sky-600, #0284c7);
  }
}
</style>
