<template>
  <div class="ability-preview">
    <div class="preview-head">
      <div class="preview-title">APP 展示预览</div>
      <div class="preview-sub">按左侧 APP显示能力项 默认值实时联动</div>
    </div>

    <div class="phone">
      <div class="phone-screen">
        <div class="phone-status">
          <span class="phone-dot"></span>
          <span>Camera_1 · 在线</span>
        </div>
        <div class="phone-video">
          <span class="video-tag">LIVE</span>
          <span class="video-cam">Camera_1</span>
        </div>

        <div v-if="visibleGroups.length" class="phone-groups">
          <div v-for="g in visibleGroups" :key="g.title" class="phone-group">
            <div class="phone-group-title">{{ g.title }}</div>
            <div class="phone-chips">
              <span v-for="f in g.items" :key="f.id" class="phone-chip">
                {{ f.label }}<em v-if="f.detail">{{ f.detail }}</em>
              </span>
            </div>
          </div>
        </div>
        <div v-else class="phone-empty">暂无启用的 APP 功能点</div>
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
import { computed } from 'vue'

const props = defineProps({
  abilityGroups: { type: Array, default: () => [] }
})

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
</script>

<style scoped>
.ability-preview {
  padding: 18px 16px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}

.preview-head {
  text-align: center;
  margin-bottom: 14px;
}

.preview-title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.preview-sub {
  margin-top: 3px;
  font-size: 11px;
  color: #909399;
}

.phone {
  width: 240px;
  max-width: 100%;
  margin: 0 auto;
  background: #111827;
  border-radius: 34px;
  padding: 9px;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.16);
}

.phone-screen {
  background: #f5f7fa;
  border-radius: 26px;
  padding: 14px 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 440px;
  overflow-y: auto;
}

.phone-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #303133;
  flex-shrink: 0;
}

.phone-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #67c23a;
  box-shadow: 0 0 0 2px rgba(103, 194, 58, 0.2);
}

.phone-video {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(160deg, #5b6b7a 0%, #2f3b47 55%, #1b2530 100%);
}

.video-tag,
.video-cam {
  position: absolute;
  top: 8px;
  font-size: 10px;
  color: #fff;
  background: rgba(0, 0, 0, 0.42);
  padding: 2px 7px;
  border-radius: 4px;
  line-height: 1.4;
}

.video-tag { left: 8px; font-weight: 600; }
.video-cam { right: 8px; }

.phone-groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.phone-group-title {
  font-size: 11px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 5px;
}

.phone-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.phone-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid #e4e7ed;
  font-size: 11px;
  color: #303133;
  line-height: 1.3;
}

.phone-chip em {
  font-style: normal;
  font-size: 10px;
  color: #7c3aed;
}

.phone-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #c0c4cc;
  padding: 24px 0;
}

.link-panel {
  margin-top: 14px;
  border-top: 1px dashed #e4e7ed;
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
  background: #7c3aed;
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
  background: #f5f3ff;
  color: #7c3aed;
}
</style>
