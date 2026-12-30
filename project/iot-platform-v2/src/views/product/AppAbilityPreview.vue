<template>
  <div class="app-preview-panel">
    <div class="preview-head">
      <div class="preview-title">APP 预览（Fanco）</div>
      <div class="preview-tabs">
        <button type="button" class="preview-tab" :class="{ 'is-active': previewMode === 'live' }" @click="previewMode = 'live'">直播</button>
        <button type="button" class="preview-tab" :class="{ 'is-active': previewMode === 'playback' }" @click="previewMode = 'playback'">回放</button>
      </div>
    </div>

    <div class="fanco-phone">
      <div class="fanco-status">
        <span>9:41</span>
        <span class="fanco-island"></span>
        <span>5G</span>
      </div>
      <div class="fanco-nav">
        <span class="fanco-back">‹</span>
        <span class="fanco-title">Fanco 多目摄像机</span>
        <span class="fanco-online"><i></i>在线</span>
      </div>
      <div class="fanco-chips">
        <span v-if="!previewChips.length" class="fanco-chip">暂无启用的功能点</span>
        <span v-for="chip in previewChips" :key="chip" class="fanco-chip">{{ chip }}</span>
      </div>
      <div class="fanco-stage-wrap">
        <div class="fanco-stage">
          <div class="fanco-pane">
            <span class="fanco-pane-watermark">Camera 1</span>
            <span v-if="previewMode === 'live'" class="fanco-live">● LIVE</span>
          </div>
          <div v-if="visibleGroups.length" class="fanco-groups">
            <div v-for="g in visibleGroups" :key="g.title" class="fanco-group">
              <div class="fanco-group-title">{{ g.title }}</div>
              <div class="fanco-group-chips">
                <span v-for="f in g.items" :key="f.id" class="fanco-group-chip">
                  {{ f.label }}<em v-if="f.detail">{{ f.detail }}</em>
                </span>
              </div>
            </div>
          </div>
          <div v-else class="fanco-empty">暂无启用的 APP 功能点</div>
        </div>
      </div>
      <template v-if="previewMode === 'playback'">
        <div class="fanco-playback">
          <div class="fanco-timeline"><span></span></div>
          <div class="fanco-playback-text">回放 · 时间轴（示意）</div>
        </div>
      </template>
      <div v-else class="fanco-tools">
        <span
          v-for="tool in previewTools"
          :key="tool"
          :class="{ 'is-disabled': isToolDisabled(tool) }"
        >{{ tool }}</span>
      </div>
    </div>

    <div class="link-panel">
      <div class="link-head">能力配置 → APP 功能联动</div>
      <div class="link-list">
        <div v-for="f in features" :key="f.id" class="link-row" :class="{ off: !f.visible }">
          <span class="link-dot" :class="{ on: f.visible }"></span>
          <span class="link-label">{{ f.label }}</span>
          <code class="link-src">{{ f.source }}</code>
          <span class="link-state" :class="{ on: f.visible }">{{ f.visible ? '显示' : '隐藏' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  abilityGroups: { type: Array, default: () => [] }
})

const previewMode = ref('live')
const previewTools = ['对讲', '回放', '录制', '截图', '更多']

const FEATURE_GROUPS = [
  {
    title: '画面与侦测',
    items: [
      { id: 'snap', label: '抓拍', source: 'support_snap_ability', on: v => v === 1 },
      { id: 'wdr', label: '宽动态 WDR', source: 'support_wdr_ability', on: v => v === 1 },
      { id: 'hdr', label: '高动态 HDR', source: 'support_hdr_ability', on: v => v === 1 },
      { id: 'flicker', label: '抗闪烁', source: 'support_anti_flicker_ability', on: v => v === 1 },
      { id: 'region', label: '区域标记', source: 'support_region_sign_ability', on: v => v === 1 },
      { id: 'mask', label: '隐私遮挡', source: 'support_privacy_mask_ability', on: v => v === 1 },
      { id: 'humanRegion', label: '人形区域', source: 'support_human_region_ability', on: v => v === 1 },
      { id: 'humanFrame', label: '人形画框', source: 'support_human_frame_ability', on: v => v === 1 }
    ]
  },
  {
    title: '声音与对讲',
    items: [
      { id: 'mic', label: '麦克风', source: 'micphone_ability', on: v => v === 1 },
      { id: 'spk', label: '扬声器', source: 'speaker_ability', on: v => v === 1 },
      {
        id: 'intercom', label: '语音对讲', source: 'intercom_ability', on: v => v > 0,
        detail: v => ({ 1: '单工', 2: '双工' }[v] || '')
      },
      { id: 'micVol', label: '麦克风音量', source: 'micphone_volumn_ability', on: v => v === 1 },
      { id: 'spkVol', label: '扬声器音量', source: 'speaker_volumn_ability', on: v => v === 1 },
      { id: 'customAudio', label: '自定义语音', source: 'audio_custom_ability', on: v => v === 1 }
    ]
  },
  {
    title: '屏显',
    items: [
      { id: 'display', label: '屏显', source: 'display_ability', on: v => v === 1 },
      { id: 'displayText', label: '文字展示', source: 'display_text_ability', on: v => v === 1 },
      { id: 'displayPic', label: '图片展示', source: 'display_picture_ability', on: v => v === 1 },
      { id: 'displayVideo', label: '视频展示', source: 'display_video_ability', on: v => v === 1 },
      { id: 'displaySplit', label: '分屏显示', source: 'display_screen_split_ability', on: v => v === 1 }
    ]
  },
  {
    title: '存储 / 网关 / 升级',
    items: [
      { id: 'storage', label: '存储卡管理', source: 'max_storage_count', on: v => v > 0, detail: v => `最多${v}个` },
      { id: 'gateway', label: '子设备管理', source: 'max_sub_device_count', on: v => v > 0, detail: v => `最多${v}个` },
      { id: 'ota', label: 'OTA 升级', source: 'ota_ability', on: v => v === 1 }
    ]
  }
]

const paramMap = computed(() => {
  const map = {}
  ;(props.abilityGroups || []).forEach(g => {
    (g.params || []).forEach(p => { map[p.identifier] = p })
  })
  return map
})

function readValue(id) {
  const p = paramMap.value[id]
  if (!p) return { has: false, value: undefined }
  const raw = p.abilityValue
  if (typeof raw === 'number') return { has: true, value: raw }
  if (raw === '' || raw === null || raw === undefined) return { has: true, value: raw }
  const n = Number(raw)
  return { has: true, value: Number.isNaN(n) ? raw : n }
}

const features = computed(() => {
  const out = []
  FEATURE_GROUPS.forEach(g => {
    g.items.forEach(it => {
      const { has, value } = readValue(it.source)
      const visible = has && value !== '' && it.on(value)
      out.push({
        id: it.id,
        group: g.title,
        label: it.label,
        source: it.source,
        visible,
        detail: has && it.detail ? it.detail(value) : ''
      })
    })
  })
  return out
})

const visibleGroups = computed(() => {
  const out = []
  FEATURE_GROUPS.forEach(g => {
    const items = features.value.filter(f => f.group === g.title && f.visible)
    if (items.length) out.push({ title: g.title, items })
  })
  return out
})

const previewChips = computed(() =>
  features.value
    .filter(f => f.visible)
    .map(f => (f.detail ? `${f.label} · ${f.detail}` : f.label))
)

function isToolDisabled(tool) {
  if (tool === '对讲') return !features.value.some(f => f.id === 'intercom' && f.visible)
  return false
}
</script>

<style scoped>
.app-preview-panel {
  position: sticky;
  top: 16px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #F2DFD3;
  border-radius: 12px;
}

.preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.preview-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.preview-tabs {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: #FFF7F1;
  border: 1px solid #F2DFD3;
}

.preview-tab {
  min-height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  font-size: 12px;
  color: #6B4F43;
  cursor: pointer;
}

.preview-tab.is-active {
  background: #FFE6DA;
  color: #D9481F;
  font-weight: 600;
}

.fanco-phone {
  display: flex;
  flex-direction: column;
  width: 270px;
  height: 585px;
  margin: 0 auto;
  padding: 8px;
  border-radius: 32px;
  background: #101116;
  box-shadow: 0 10px 24px #24233c29;
}

.fanco-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  height: 26px;
  padding: 0 14px;
  border-radius: 24px 24px 0 0;
  background: #1B120E;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
}

.fanco-island {
  width: 64px;
  height: 16px;
  border-radius: 10px;
  background: #000;
}

.fanco-nav {
  display: flex;
  align-items: center;
  flex: none;
  gap: 6px;
  padding: 4px 10px 8px;
  background: #1B120E;
  color: #fff;
}

.fanco-back {
  font-size: 18px;
  line-height: 1;
  color: #fff;
}

.fanco-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 500;
}

.fanco-online {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: #FFFFFF14;
  font-size: 9px;
  color: #FFFFFFCC;
}

.fanco-online i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #22A06B;
}

.fanco-chips {
  display: flex;
  flex-wrap: wrap;
  flex: none;
  gap: 4px;
  max-height: 48px;
  overflow: hidden;
  padding: 0 10px 6px;
  background: #1B120E;
}

.fanco-chip {
  padding: 1px 5px;
  border-radius: 999px;
  background: #FFFFFF14;
  color: #FFFFFFCC;
  font-size: 9px;
  line-height: 14px;
}

.fanco-stage-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  background: #000;
}

.fanco-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: #000;
}

.fanco-stage::-webkit-scrollbar {
  display: none;
}

.fanco-pane {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: radial-gradient(120% 120% at 50% 30%, #3B2419, #1B120E 70%);
  color: #FFFFFF66;
  font-size: 10px;
}

.fanco-pane-watermark {
  pointer-events: none;
}

.fanco-live {
  position: absolute;
  left: 6px;
  top: 6px;
  padding: 1px 5px;
  border-radius: 3px;
  background: #0009;
  color: #FFB38A;
  font-size: 9px;
  line-height: 14px;
}

.fanco-groups {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px 8px 8px;
  background: #1B120E;
}

.fanco-group-title {
  margin-bottom: 3px;
  font-size: 9px;
  font-weight: 600;
  color: #FFFFFF99;
}

.fanco-group-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.fanco-group-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 999px;
  background: #FFFFFF14;
  color: #FFFFFFCC;
  font-size: 9px;
  line-height: 14px;
}

.fanco-group-chip em {
  font-style: normal;
  color: #FFB38A;
}

.fanco-empty {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 24px 0;
  font-size: 10px;
  color: #FFFFFF59;
}

.fanco-tools {
  display: flex;
  align-items: center;
  justify-content: space-around;
  flex: none;
  padding: 8px 4px 10px;
  border-radius: 0 0 24px 24px;
  background: #1B120E;
  color: #fff;
  font-size: 9px;
}

.fanco-tools .is-disabled {
  color: #FFFFFF59;
  text-decoration: line-through;
}

.fanco-playback {
  flex: none;
  padding: 8px 10px 10px;
  border-radius: 0 0 24px 24px;
  background: #1B120E;
  color: #FFFFFFB3;
  font-size: 9px;
}

.fanco-timeline {
  height: 4px;
  border-radius: 2px;
  background: #FFFFFF33;
  overflow: hidden;
}

.fanco-timeline span {
  display: block;
  width: 42%;
  height: 100%;
  background: #F2612E;
}

.fanco-playback-text {
  margin-top: 6px;
  text-align: center;
}

.link-panel {
  margin-top: 14px;
  border-top: 1px dashed #F2DFD3;
  padding-top: 12px;
}

.link-head {
  font-size: 12px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.link-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 250px;
  overflow-y: auto;
}

.link-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  line-height: 1.4;
}

.link-row.off {
  opacity: 0.55;
}

.link-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #c0c4cc;
  flex-shrink: 0;
}

.link-dot.on {
  background: #D9481F;
}

.link-label {
  color: #303133;
  white-space: nowrap;
}

.link-src {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  color: #909399;
}

.link-state {
  flex-shrink: 0;
  padding: 0 5px;
  border-radius: 3px;
  font-size: 10px;
  background: #f4f4f5;
  color: #909399;
}

.link-state.on {
  background: #FFF7F1;
  color: #D9481F;
}
</style>
