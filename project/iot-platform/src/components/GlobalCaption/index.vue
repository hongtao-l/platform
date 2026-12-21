<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  captions: { type: Array, default: () => [] },
  interval: { type: Number, default: 5000 },
})
const emit = defineEmits(['action'])

const index = ref(0)
const visible = ref(true)
const paused = ref(false)

const count = computed(() => props.captions.length)
const current = computed(() => props.captions[index.value] || props.captions[0] || null)

let timer = null
function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}
function startTimer() {
  clearTimer()
  if (!visible.value || paused.value || count.value <= 1) return
  timer = setInterval(() => {
    index.value = (index.value + 1) % count.value
  }, props.interval)
}
watch([visible, paused, count, () => props.interval], startTimer, { immediate: true })
watch(count, (n) => {
  if (n > 0 && index.value >= n) index.value = 0
})

function handleClose() {
  visible.value = false
}
function handleAction() {
  if (current.value) emit('action', current.value)
}
function goDot(i) {
  index.value = i
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <div
    v-if="visible && count > 0"
    class="gc-root"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
  >
    <div class="gc-beam">
      <div class="gc-inner">
        <span class="gc-icon" :class="`gc-tone-${current.tone || 'info'}`">
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
            <path
              d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12zM14 3.2v2.06a7 7 0 0 1 0 13.48v2.06a9 9 0 0 0 0-17.6z"
            />
          </svg>
        </span>
        <span v-if="current.type" class="gc-tag" :class="`gc-tone-${current.tone || 'info'}`">
          {{ current.type }}
        </span>
        <div class="gc-viewport">
          <div :key="current.key" class="gc-text">{{ current.text }}</div>
        </div>
        <span class="gc-action" @click="handleAction">
          查看
          <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
        <button type="button" class="gc-close" aria-label="关闭" @click="handleClose">
          <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>

    <div v-if="count > 1" class="gc-dots">
      <span
        v-for="(item, i) in captions"
        :key="item.key"
        class="gc-dot"
        :class="{ active: i === index }"
        @click="goDot(i)"
      />
    </div>
  </div>
</template>

<style scoped>
/* ========================================
   全局流光字幕 · 顶部居中 · 旋转光束描边
   主题色统一由 .gc-root 上的 CSS 变量控制
   ======================================== */
.gc-root {
  --gc-accent: #ff6a00;
  --gc-accent-light: #ffb066;
  --gc-card-1: rgba(26, 24, 44, 0.96);
  --gc-card-2: rgba(43, 28, 58, 0.96);
  --gc-card-3: rgba(20, 22, 42, 0.96);
  --gc-radius: 16px;

  position: fixed;
  left: 50%;
  top: 76px; /* 顶栏高度 64px + 间距；底部改 bottom: 28px 即可 */
  transform: translateX(-50%);
  z-index: 900;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  pointer-events: none;
  animation: gc-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.gc-root > * {
  pointer-events: auto;
}

@keyframes gc-rise {
  from {
    opacity: 0;
    transform: translate(-50%, -18px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

/* 流光边框容器 */
.gc-beam {
  position: relative;
  padding: 2px; /* 边框厚度 = 光带宽度 */
  border-radius: var(--gc-radius);
  overflow: hidden; /* 裁切旋转大圆盘成描边 */
  background: rgba(255, 255, 255, 0.14);
  box-shadow:
    0 12px 34px rgba(13, 16, 38, 0.3),
    0 0 22px rgba(255, 106, 0, 0.2);
}

.gc-beam::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 150%;
  aspect-ratio: 1 / 1;
  transform: translate(-50%, -50%) rotate(0deg);
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    transparent 245deg,
    rgba(255, 106, 0, 0.55) 300deg,
    var(--gc-accent) 330deg,
    #ffd76e 348deg,
    #ffffff 358deg,
    transparent 360deg
  );
  animation: gc-beam-spin 3.6s linear infinite;
}
@keyframes gc-beam-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

/* 内层深色玻璃卡 */
.gc-inner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 460px;
  max-width: 680px;
  padding: 10px 12px 10px 14px;
  border-radius: calc(var(--gc-radius) - 2px);
  background: linear-gradient(135deg, var(--gc-card-1) 0%, var(--gc-card-2) 55%, var(--gc-card-3) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #fff;
}

/* 图标 + 呼吸光环 */
.gc-icon {
  position: relative;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
}
.gc-icon::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 9px;
  animation: gc-pulse 2.2s ease-out infinite;
}
@keyframes gc-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(255, 106, 0, 0.45);
  }
  70% {
    box-shadow: 0 0 0 9px rgba(255, 106, 0, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(255, 106, 0, 0);
  }
}

/* 类型标签 */
.gc-tag {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.5px;
  padding: 2px 8px;
  border-radius: 6px;
  white-space: nowrap;
}

/* 文案（轮播切换动画） */
.gc-viewport {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.gc-text {
  font-size: 14px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.92);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  animation: gc-text-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes gc-text-in {
  from {
    opacity: 0;
    transform: translateY(9px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 查看 / 关闭 */
.gc-action {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--gc-accent-light);
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s;
}
.gc-action:hover {
  color: #ffd3a6;
}

.gc-close {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.gc-close:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

/* 指示点（深色卡外侧，适配浅色背景） */
.gc-dots {
  display: flex;
  align-items: center;
  gap: 6px;
}
.gc-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.18);
  cursor: pointer;
  transition: all 0.25s;
}
.gc-dot.active {
  width: 16px;
  border-radius: 3px;
  background: var(--gc-accent);
  box-shadow: 0 0 8px rgba(255, 106, 0, 0.55);
}

/* 色调变体 */
.gc-tone-info {
  color: #8cc8ff;
  background: rgba(64, 150, 255, 0.15);
}
.gc-tone-warn {
  color: #ffcf7a;
  background: rgba(255, 170, 0, 0.16);
}
.gc-tone-success {
  color: #7ee2a8;
  background: rgba(38, 200, 120, 0.16);
}

/* 窄屏 */
@media (max-width: 720px) {
  .gc-inner {
    min-width: 0;
    width: calc(100vw - 40px);
    max-width: calc(100vw - 40px);
  }
  .gc-action {
    display: none;
  }
}

/* 尊重系统「减少动态效果」 */
@media (prefers-reduced-motion: reduce) {
  .gc-root,
  .gc-beam::before,
  .gc-text,
  .gc-icon::after {
    animation: none !important;
  }
}
</style>
