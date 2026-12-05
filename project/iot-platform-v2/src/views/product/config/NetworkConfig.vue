<template>
  <div class="net-config">
    <!-- 通讯方式 -->
    <section class="cfg-block">
      <div class="cfg-head">
        <h3 class="cfg-title">通讯方式</h3>
        <span class="cfg-hint">决定设备与平台通讯的方式和协议</span>
      </div>
      <el-checkbox-group v-model="model.netTypes">
        <el-checkbox v-for="n in NET_TYPES" :key="n.value" :value="n.value">{{ n.label }}</el-checkbox>
      </el-checkbox-group>
    </section>

    <!-- 配网方式：自定义配置在APP端应用的配网方式 -->
    <section class="cfg-block">
      <div class="cfg-head">
        <h3 class="cfg-title">配网方式</h3>
        <span class="cfg-hint">自定义配置在APP端应用的配网方式</span>
      </div>

      <div v-if="!activeNets.length" class="cfg-empty sm">请先在上方选择通讯方式</div>

      <div class="net-tabs">
        <div
          v-for="net in activeNets"
          :key="net.value"
          class="net-tab"
          :class="{ active: activeNet === net.value }"
          @click="activeNet = net.value"
        >{{ net.label }}</div>
      </div>

      <div v-if="activeNets.length" class="net-panel">
        <div class="line">
          <span class="line-label">配网方式</span>
          <el-checkbox-group :model-value="formOf(activeNet).methods" @update:model-value="setMethods">
            <el-checkbox v-for="m in methodOptions(activeNet)" :key="m.value" :value="m.value">
              {{ m.label }}
            </el-checkbox>
          </el-checkbox-group>
        </div>
        <div class="line">
          <span class="line-label">默认配网方式</span>
          <el-select v-model="formOf(activeNet).defaultMethod" style="width: 200px" placeholder="请选择默认配网方式">
            <el-option v-for="m in chosenMethods(activeNet)" :key="m.value" :label="m.label" :value="m.value" />
          </el-select>
          <span class="line-hint">只能是已选配网方式中的一个</span>
        </div>
        <div v-if="activeNet === 'wifi'" class="line">
          <span class="line-label">5GHz 双频</span>
          <el-radio-group v-model="model.supportDualBand" size="small">
            <el-radio value="yes">支持</el-radio>
            <el-radio value="no">不支持</el-radio>
          </el-radio-group>
          <span class="line-hint">支持后可搜索到 5GHz 频段的 Wi-Fi</span>
        </div>
      </div>
    </section>

    <!-- 配网步骤：全局一套 + APP 预览 -->
    <section class="cfg-block">
      <div class="cfg-head">
        <h3 class="cfg-title">配网步骤</h3>
      </div>

      <div class="steps-layout">
        <div class="steps-main">
          <div
            v-for="(step, i) in model.steps"
            :key="step.uid"
            class="step-card"
            :class="{ focused: i === previewIndex }"
            @click="previewIndex = i"
          >
            <div class="step-head">
              <span class="step-no">步骤 {{ i + 1 }}</span>
              <el-input v-model="step.title" placeholder="步骤标题，如：请先给设备通电" size="small" />
              <el-button size="small" text type="danger" @click.stop="removeStep(i)">删除</el-button>
            </div>

            <div class="step-body">
              <div class="step-media">
                <div class="media-label">
                  <span>配图 / 视频</span>
                  <el-tooltip placement="top" :show-after="80">
                    <template #content>
                      <div style="max-width: 360px; line-height: 1.7">
                        建议图片尺寸 800px*600px，大小不超过 200K，支持 png 和 gif 格式，gif 格式建议帧数不要超过 10 帧。<br />
                        视频：建议尺寸 600px*450px，不超过 500K，不超过 15 秒，支持 .mp4 格式
                      </div>
                    </template>
                    <el-icon class="media-tip-icon"><InfoFilled /></el-icon>
                  </el-tooltip>
                </div>
                <el-upload
                  class="media-upload"
                  :auto-upload="false"
                  :show-file-list="false"
                  accept="image/*,video/*"
                  :on-change="f => onMedia(step, f)"
                >
                  <div v-if="step.media" class="media-preview">
                    <img v-if="step.mediaType === 'image'" :src="step.mediaUrl" alt="" />
                    <video v-else :src="step.mediaUrl" muted />
                    <span class="media-name">{{ step.media }}</span>
                  </div>
                  <div v-else class="media-empty">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="18" height="18">
                      <path d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span>上传配图 / GIF / 视频</span>
                  </div>
                </el-upload>
              </div>

              <div class="step-text">
                <LangField v-model="step.text" placeholder="配网引导文案（中文）" />
                <div class="field-hint">中文、英文为必填，其余语言可选</div>
              </div>
            </div>
          </div>

          <el-button class="add-step-btn" size="small" @click="addStep">+ 添加步骤</el-button>
        </div>

        <!-- APP 预览 -->
        <aside class="app-preview">
          <div class="preview-head">APP 效果预览</div>

          <div class="phone">
            <div class="ph-screen">
              <div class="ph-status">
                <span>9:41</span>
                <span class="ph-icons">▮▮ ▮</span>
              </div>

              <div class="ph-bar">
                <span class="ph-back">‹</span>
                <span class="ph-title">添加设备</span>
                <span class="ph-placeholder" />
              </div>

              <div class="ph-body">
                <div class="ph-media">
                  <img
                    v-if="currentStep && currentStep.mediaUrl && currentStep.mediaType === 'image'"
                    :src="currentStep.mediaUrl"
                    alt=""
                  />
                  <video v-else-if="currentStep && currentStep.mediaUrl" :src="currentStep.mediaUrl" muted />
                  <div v-else class="ph-media-empty">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" width="26" height="26">
                      <rect x="3" y="5" width="18" height="14" rx="2.5" />
                      <path d="M3 15.5l4.5-4 4 3.2 3.2-2.6L21 16" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span>步骤配图</span>
                  </div>
                </div>

                <p class="ph-text">
                  {{ (currentStep && currentStep.text && currentStep.text['1']) || '配网引导文案会展示在这里' }}
                </p>
              </div>

              <div class="ph-foot">
                <div class="ph-dots">
                  <span
                    v-for="(s, i) in model.steps"
                    :key="s.uid"
                    :class="{ on: i === previewIndex }"
                    @click="previewIndex = i"
                  />
                </div>
                <button class="ph-btn" :disabled="previewIndex >= model.steps.length - 1" @click="previewIndex++">
                  {{ previewIndex >= model.steps.length - 1 ? '完成' : '下一步' }}
                </button>
              </div>
            </div>
          </div>

          <div class="preview-hint">示例效果，实际以 APP 内展示为准</div>
        </aside>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import LangField from '@/components/LangField.vue'

const props = defineProps({
  model: { type: Object, required: true }
})
const model = props.model

const NET_TYPES = [
  { value: 'wired', label: '有线' },
  { value: 'wifi', label: 'WIFI' },
  { value: 'cellular', label: '移动网络' },
  { value: 'ble', label: '蓝牙' }
]

const WIFI_METHODS = [
  { value: 'ap', label: 'AP 热点' },
  { value: 'sound', label: '声音配网' },
  { value: 'smartlink', label: 'SmartLink' },
  { value: 'qr_camera', label: '摄像头扫码' },
  { value: 'lan', label: '局域网发现' },
  { value: 'qr_app', label: '扫描机身二维码' },
  { value: 'ble', label: '蓝牙' }
]
const BLE_METHODS = [
  { value: 'ble', label: '蓝牙' },
  { value: 'qr_app', label: '扫描机身二维码' }
]
const SCAN_METHODS = [
  { value: 'qr_app', label: '扫描机身二维码' },
  { value: 'qr_camera', label: '摄像头扫码' }
]

function methodOptions(net) {
  if (net === 'wifi') return WIFI_METHODS
  if (net === 'ble') return BLE_METHODS
  return SCAN_METHODS
}

const activeNets = computed(() => NET_TYPES.filter(n => model.netTypes.includes(n.value)))
const chosenMethods = net => methodOptions(net).filter(m => formOf(net).methods.includes(m.value))

const activeNet = ref('wifi')
const previewIndex = ref(0)
const currentStep = computed(() => model.steps[previewIndex.value] || null)

function formOf(net) {
  if (!model.byNet[net]) {
    model.byNet[net] = { methods: [], defaultMethod: '' }
  }
  return model.byNet[net]
}

let seed = 0
function newStep() {
  return { uid: `s${++seed}_${Date.now()}`, title: '', media: '', mediaType: '', mediaUrl: '', text: {} }
}

function addStep() {
  model.steps.push(newStep())
  previewIndex.value = model.steps.length - 1
}

function removeStep(index) {
  if (model.steps.length <= 1) {
    ElMessage.warning('至少保留 1 个配网步骤')
    return
  }
  model.steps.splice(index, 1)
  if (previewIndex.value > model.steps.length - 1) previewIndex.value = model.steps.length - 1
}

function onMedia(step, file) {
  step.media = file.name
  step.mediaType = file.raw && file.raw.type.startsWith('video') ? 'video' : 'image'
  step.mediaUrl = file.raw ? URL.createObjectURL(file.raw) : ''
}

// 勾选配网方式后立刻收敛默认值
function setMethods(val) {
  formOf(activeNet.value).methods = val
  syncDefault(activeNet.value)
}

// 默认配网方式必须落在已选范围内
function syncDefault(net) {
  const form = formOf(net)
  if (!form.methods.length) {
    form.defaultMethod = ''
    return
  }
  if (!form.methods.includes(form.defaultMethod)) form.defaultMethod = form.methods[0]
}

// 通讯方式变化 → 初始化 / 收敛每个通讯方式的配网方式
watch(
  () => model.netTypes.slice(),
  (types) => {
    types.forEach((net) => {
      const form = formOf(net)
      const allowed = methodOptions(net).map(m => m.value)
      const kept = form.methods.filter(v => allowed.includes(v))
      form.methods = kept.length ? kept : net === 'wifi' ? ['ap'] : allowed.slice()
      syncDefault(net)
    })
    if (!types.includes('wifi')) model.supportDualBand = 'no'
    if (!types.includes(activeNet.value)) activeNet.value = types[0] || 'wifi'
    if (!model.steps.length) model.steps.push(newStep())
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.cfg-block {
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 14px;
}

.cfg-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 12px;
}

.cfg-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.cfg-hint {
  font-size: 12px;
  color: var(--text-placeholder);
}


.cfg-empty {
  padding: 28px;
  text-align: center;
  font-size: 13px;
  color: var(--text-placeholder);
  border: 1px dashed var(--border-lighter, #e4e7ed);
  border-radius: 8px;

  &.sm {
    padding: 16px;
    font-size: 12px;
  }
}

/* ---------- 配网方式：横向 tab ---------- */
.net-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--border-light, #e8e8e8);
  margin-bottom: 14px;
}

.net-tab {
  padding: 6px 16px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: all 0.15s;

  &:hover {
    color: var(--text-primary);
  }

  &.active {
    color: var(--sky-600, #0284c7);
    border-bottom-color: var(--sky-600, #0284c7);
    font-weight: 600;
  }
}

.net-panel {
  padding-bottom: 2px;
}

.line {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 4px 0;
}

.line-label {
  width: 96px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--text-primary);
  line-height: 28px;
}

.line-hint {
  font-size: 12px;
  color: var(--text-placeholder);
}

/* ---------- 配网步骤 + 预览 ---------- */
.steps-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.steps-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.step-card {
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 6px;
  padding: 10px 12px;
  background: #fafbfc;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: #bcdcff;
  }

  &.focused {
    border-color: var(--sky-400, #38bdf8);
    box-shadow: 0 0 0 2px rgb(14 165 233 / 0.1);
    background: #fff;
  }
}

.step-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.step-no {
  font-size: 12px;
  font-weight: 600;
  color: var(--sky-600, #0284c7);
  white-space: nowrap;
}

.step-body {
  display: flex;
  gap: 16px;
  margin-top: 10px;
}

.step-media {
  width: 132px;
  flex-shrink: 0;
}

.media-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.media-tip-icon {
  font-size: 13px;
  color: var(--text-placeholder);
  cursor: help;
}

.media-empty {
  width: 132px;
  height: 88px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed #cbd5e1;
  border-radius: 6px;
  background: #fff;
  color: var(--text-placeholder);
  font-size: 11px;
  cursor: pointer;

  &:hover {
    border-color: var(--sky-500, #0ea5e9);
    color: var(--sky-600, #0284c7);
  }
}

.media-preview {
  position: relative;
  width: 132px;
  height: 88px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--border-lighter, #e4e7ed);
  background: #fff;

  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.media-name {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 2px 6px;
  font-size: 10px;
  color: #fff;
  background: rgba(15, 23, 42, 0.55);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.step-text {
  flex: 1;
  min-width: 0;
}

.field-hint {
  font-size: 12px;
  color: var(--text-placeholder);
  margin-top: 6px;
}

.add-step-btn {
  width: 100%;
  border-style: dashed;
}

/* ---------- APP 预览 ---------- */
.app-preview {
  position: sticky;
  top: 0;
  width: 268px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  background: #f7f9fc;
}

.preview-head {
  align-self: flex-start;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.phone {
  width: 216px;
  height: 400px;
  border-radius: 22px;
  background: #0f172a;
  padding: 6px;
  box-shadow: 0 10px 24px -12px rgb(15 23 42 / 0.45);
}

.ph-screen {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 17px;
  background: #fff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ph-status {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px 0;
  font-size: 9px;
  color: #94a3b8;
}

.ph-icons {
  letter-spacing: 1px;
  font-size: 7px;
}

.ph-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px 6px;
}

.ph-back {
  font-size: 16px;
  line-height: 1;
  color: #334155;
}

.ph-title {
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}

.ph-placeholder {
  width: 10px;
}

.ph-body {
  flex: 1;
  min-height: 0;
  padding: 4px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ph-media {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: #eef2f7;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.ph-media-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: #b6c2d1;
}

.ph-text {
  margin-top: 12px;
  font-size: 11px;
  line-height: 1.7;
  color: #475569;
  text-align: center;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ph-foot {
  padding: 8px 12px 12px;
  flex-shrink: 0;
}

.ph-dots {
  display: flex;
  justify-content: center;
  gap: 5px;
  margin-bottom: 10px;

  span {
    width: 5px;
    height: 5px;
    border-radius: 3px;
    background: #dbe3ec;
    cursor: pointer;
    transition: all 0.15s;

    &.on {
      width: 12px;
      background: var(--sky-600, #0284c7);
    }
  }
}

.ph-btn {
  width: 100%;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: var(--sky-600, #0284c7);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;

  &:disabled {
    background: #cbd5e1;
    cursor: not-allowed;
  }
}

.preview-hint {
  margin-top: 10px;
  font-size: 11px;
  color: var(--text-placeholder);
  text-align: center;
}
</style>
