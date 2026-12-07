<template>
  <aside class="igp">
    <div class="igp-head">APP 预览</div>

    <div class="phone">
      <div class="phone-screen">
        <div class="bar">
          <span class="bar-side">‹</span>
          <span class="bar-title">设备激活</span>
          <span class="bar-side" />
        </div>

        <div class="meter">第 {{ total ? activeIndex + 1 : 0 }} 步 / 共 {{ total }} 步</div>

        <div class="media">
          <img v-if="mediaType === 'image' && mediaUrl" :src="mediaUrl" alt="" />
          <video v-else-if="mediaType === 'video' && mediaUrl" :src="mediaUrl" muted autoplay loop playsinline />
          <div v-else class="media-empty">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 15l5-4 4 3 3-2 6 4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>未上传配图</span>
          </div>
        </div>

        <div class="title">{{ title || '步骤标题' }}</div>
        <div class="text">{{ text || '安装指引文案将在这里展示' }}</div>

        <div v-if="total" class="dots">
          <span
            v-for="i in total"
            :key="i"
            class="dot"
            :class="{ on: i - 1 === activeIndex }"
          />
        </div>

        <div class="cta">下一步</div>
      </div>
    </div>

    <div class="igp-tip">预览仅示意 APP 内的展示效果，实际以客户端为准</div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  activeIndex: { type: Number, default: 0 }
})

const total = computed(() => props.steps.length)
const current = computed(() => props.steps[props.activeIndex] || null)

const mediaType = computed(() => current.value?.mediaType || '')
const mediaUrl = computed(() => current.value?.mediaUrl || '')
const title = computed(() => current.value?.title || '')
// 多语言字段以 '1'（中文）为默认展示值
const text = computed(() => current.value?.text?.['1'] || '')
</script>

<style lang="scss" scoped>
.igp {
  width: 260px;
  flex-shrink: 0;
}

.igp-head {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

/* ---------- 手机外框 ---------- */
.phone {
  background: #111827;
  border-radius: 30px;
  padding: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
}

.phone-screen {
  background: #f5f7fa;
  border-radius: 21px;
  padding: 14px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 420px;
}

/* ---------- 顶部导航 ---------- */
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: #303133;
}

.bar-title {
  font-weight: 600;
}

.bar-side {
  width: 14px;
  font-size: 16px;
  color: #909399;
  line-height: 1;
}

.meter {
  font-size: 11px;
  color: #909399;
}

/* ---------- 配图 ---------- */
.media {
  height: 150px;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #ebeef5;

  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    background: #f2f4f7;
  }
}

.media-empty {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 11px;
  color: #c0c4cc;
}

/* ---------- 文案 ---------- */
.title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  word-break: break-word;
}

.text {
  font-size: 12px;
  color: #606266;
  line-height: 1.6;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ---------- 进度点 ---------- */
.dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: auto;
  padding-top: 4px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #dcdfe6;

  &.on {
    width: 14px;
    border-radius: 3px;
    background: var(--sky-600, #0284c7);
  }
}

/* ---------- 底部按钮 ---------- */
.cta {
  height: 34px;
  border-radius: 17px;
  background: var(--sky-600, #0284c7);
  color: #fff;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.igp-tip {
  margin-top: 10px;
  font-size: 11px;
  color: var(--text-placeholder);
  line-height: 1.6;
  text-align: center;
}
</style>
