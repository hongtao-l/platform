<template>
  <div class="app-config-form">
    <div v-if="!enabledKeys.length" class="app-config-empty">该产品类目未配置 APP 配置项</div>
      <div v-if="has('resolution_display_mode')" class="app-config-item">
        <span class="app-config-label">分辨率显示模式</span>
        <div class="app-config-col">
          <el-radio-group v-model="appConfig.resolutionDisplayMode">
            <el-radio value="friendly">通俗标识</el-radio>
            <el-radio value="pixel">像素规格</el-radio>
          </el-radio-group>
          <span class="app-config-desc">{{ resolutionDisplayDesc }}</span>
        </div>
      </div>

      <!-- 插值设置 -->
      <div v-if="has('interp')" class="app-config-item">
        <span class="app-config-label">插值设置</span>
        <div class="app-config-col" style="gap:10px">
          <div class="app-config-inline">
            <span class="app-config-sub" style="margin-left:0">图片插值:</span>
            <el-radio-group v-model="appConfig.imageInterp" :disabled="appConfig.videoInterp">
              <el-radio :value="true">开启</el-radio>
              <el-radio :value="false">关闭</el-radio>
            </el-radio-group>
            <span class="app-config-sub">尺寸:</span>
            <el-input v-model="appConfig.imageHeight" placeholder="高度" style="width:90px" :disabled="!appConfig.imageInterp" />
            <span class="app-config-hint">×</span>
            <el-input v-model="appConfig.imageWidth" placeholder="宽度" style="width:90px" :disabled="!appConfig.imageInterp" />
            <span class="app-config-hint">px</span>
          </div>
          <div class="app-config-inline">
            <span class="app-config-sub" style="margin-left:0">视频插值:</span>
            <el-radio-group v-model="appConfig.videoInterp">
              <el-radio :value="true">开启</el-radio>
              <el-radio :value="false">关闭</el-radio>
            </el-radio-group>
            <span v-if="appConfig.videoInterp" class="app-config-warn">
              <el-icon><WarningFilled /></el-icon>视频插值开启时，图片插值将强制同步开启且不可关闭
            </span>
          </div>
        </div>
      </div>

      <div v-if="has('app_security')" class="app-config-item">
        <span class="app-config-label">App 安全</span>
        <div class="app-config-col" style="gap:10px">
          <div class="app-config-inline">
            <span class="app-config-sublabel">视频播放时长限制</span>
            <el-radio-group v-model="appConfig.videoLimit">
              <el-radio value="limited">开启限制</el-radio>
              <el-radio value="unlimited">无限制</el-radio>
            </el-radio-group>
            <el-input-number
              v-model="appConfig.videoLimitSeconds"
              :min="0" size="small" placeholder="时长"
              style="width:140px"
              :disabled="appConfig.videoLimit !== 'limited'"
            />
            <span class="app-config-hint">秒</span>
          </div>
          <!-- 只有「开启限制」才需要配置预警 -->
          <template v-if="appConfig.videoLimit === 'limited'">
            <div class="app-config-inline">
              <span class="app-config-sublabel">预警开关</span>
              <el-radio-group v-model="appConfig.warningSwitch">
                <el-radio :value="true">开启</el-radio>
                <el-radio :value="false">关闭</el-radio>
              </el-radio-group>
            </div>
            <span class="app-config-desc" style="padding-left:128px">开启后，App 在持续播放一定时间后会弹窗询问用户是否继续，防止无效流量消耗。</span>
            <!-- 预警开关打开后才需要填预警时长 -->
            <div v-if="appConfig.warningSwitch" class="app-config-inline">
              <span class="app-config-sublabel"><span style="color:#F56C6C">*</span> 预警时长</span>
              <el-input-number v-model="appConfig.warningSeconds" :min="0" size="small" style="width:140px" />
              <span class="app-config-desc">播放剩余 {{ appConfig.warningSeconds }} 秒时触发预警</span>
            </div>
          </template>
        </div>
      </div>

      <div v-if="has('fake_triple')" class="app-config-item">
        <span class="app-config-label">假三目设置</span>
        <div class="app-config-col">
          <div class="app-config-inline">
            <el-radio-group v-model="appConfig.fakeTriple">
              <el-radio value="on">开启</el-radio>
              <el-radio value="off">关闭</el-radio>
            </el-radio-group>
            <template v-if="appConfig.fakeTriple === 'on'">
              <span class="app-config-sub">原始流ID: 第</span>
              <el-input-number v-model="appConfig.fakeTripleStreamId" :min="1" size="small" style="width:100px" />
              <span class="app-config-sub" style="margin-left:0">个camera</span>
              <span class="app-config-sub">截取百分比:</span>
              <el-input-number v-model="appConfig.fakeTriplePercent" :min="1" :max="100" size="small" style="width:100px" />
              <span class="app-config-hint">%</span>
            </template>
          </div>
          <span class="app-config-desc">用于多目产品在 App 端的混合流展示与裁剪逻辑配置。</span>
        </div>
      </div>

      <div v-if="has('layout_split')" class="app-config-item">
        <span class="app-config-label">画面分屏</span>
        <div class="app-config-col" style="gap:12px">
          <div class="app-config-inline">
            <el-switch v-model="appConfig.layoutEnabled" size="small" />
            <span class="app-config-sub" style="margin-left:0">{{ appConfig.layoutEnabled ? '开启' : '关闭' }}</span>
          </div>

          <template v-if="appConfig.layoutEnabled">
            <div class="app-config-inline">
              <span class="app-config-sublabel">模式</span>
              <el-radio-group v-model="appConfig.layoutMode">
                <el-radio value="stitch">拼接</el-radio>
                <el-radio value="split">拆分</el-radio>
              </el-radio-group>
            </div>

            <!-- 拼接 -->
            <template v-if="appConfig.layoutMode === 'stitch'">
              <div class="app-config-inline">
                <span class="app-config-sublabel">拼接路数</span>
                <el-select :model-value="appConfig.stitchCount" style="width:140px" @update:model-value="setStitchCount">
                  <el-option v-for="n in stitchCountOptions" :key="n" :label="`${n} 路`" :value="n" />
                </el-select>
                <span class="app-config-sublabel">拼接 Camera</span>
                <el-select
                  v-model="appConfig.stitchCameras"
                  multiple
                  collapse-tags
                  :multiple-limit="appConfig.stitchCount"
                  placeholder="选择需要拼接的 Camera"
                  style="width:260px"
                >
                  <el-option v-for="n in cameraOptions" :key="n" :label="`Camera ${n}`" :value="n" />
                </el-select>
                <span class="app-config-hint">已选 {{ appConfig.stitchCameras.length }} / {{ appConfig.stitchCount }} 路</span>
              </div>
            </template>

            <!-- 拆分 -->
            <template v-else>
              <div
                v-for="(cfg, i) in appConfig.splitConfigs"
                :key="cfg.id"
                class="app-config-panel"
                style="padding:12px 14px"
              >
                <div class="app-config-inline">
                  <span class="app-config-sublabel">Camera</span>
                  <el-select v-model="cfg.camera" size="small" style="width:140px">
                    <el-option
                      v-for="n in cameraOptions"
                      :key="n"
                      :label="`Camera ${n}`"
                      :value="n"
                      :disabled="isCameraUsed(n, cfg.id)"
                    />
                  </el-select>
                  <span class="app-config-sublabel">子画面</span>
                  <el-select
                    :model-value="cfg.paneCount"
                    size="small"
                    style="width:110px"
                    @update:model-value="v => setPaneCount(cfg, v)"
                  >
                    <el-option v-for="n in paneOptions" :key="n" :label="`${n} 路`" :value="n" />
                  </el-select>
                  <span class="app-config-sublabel">分割点</span>
                  <span v-for="(v, j) in cfg.splits" :key="j" class="app-config-inline" style="gap:4px">
                    <el-input-number
                      v-model="cfg.splits[j]"
                      :min="1"
                      :max="99"
                      size="small"
                      controls-position="right"
                      style="width:90px"
                      @change="normalizeSplits(cfg)"
                    />
                    <span class="app-config-hint">%</span>
                  </span>
                  <el-button size="small" text type="danger" @click="removeSplitConfig(i)">删除</el-button>
                </div>
                <span class="app-config-desc">{{ splitRatioHint(cfg) }}</span>
              </div>
              <div class="app-config-inline">
                <el-button size="small" @click="addSplitConfig">+ 添加拆分配置</el-button>
              </div>
            </template>
          </template>

          <span class="app-config-desc">拼接：多路视频流合成为一个画面；拆分：一路视频流按分割点拆分为多个画面。仅作用于实时预览。</span>
        </div>
      </div>

      <div v-if="has('light_switch')" class="app-config-item">
        <span class="app-config-label">灯控开关显示</span>
        <div class="app-config-col">
          <div class="app-config-inline">
            <el-radio-group v-model="appConfig.lightSwitch">
              <el-radio value="hide">不显示</el-radio>
              <el-radio value="show">显示</el-radio>
            </el-radio-group>
            <span class="app-config-sub">灯光控制时长:</span>
            <el-input-number v-model="appConfig.lightDuration" :min="0" :max="86400" :step="100" size="small" style="width:150px" />
          </div>
          <span class="app-config-desc">App首页是否显示灯控开关；灯光控制时长取值 0~86400 秒，默认 43200</span>
        </div>
      </div>

      <div v-if="has('low_battery')" class="app-config-item">
        <span class="app-config-label">低电量保护</span>
        <div class="app-config-panel" style="flex:1">
          <div class="app-config-inline">
            <span class="app-config-sub" style="margin-left:0">启用</span>
            <el-switch v-model="appConfig.lowBatteryEnabled" size="small" />
          </div>
          <div v-if="appConfig.lowBatteryEnabled" style="margin-top:12px">
            <div class="app-config-inline">
              <span class="app-config-sub" style="margin-left:0">低电量阈值</span>
              <el-input-number v-model="appConfig.lowBatteryThreshold" :min="1" :max="100" size="small" style="width:110px" />
              <span class="app-config-hint">%</span>
            </div>
            <div class="app-config-desc" style="margin-top:6px">低于此电量将禁用所选功能</div>
            <div class="app-config-sub" style="margin:12px 0 8px 0">禁用功能</div>
            <el-checkbox-group v-model="appConfig.disabledFeatures">
              <el-checkbox value="ptz">PTZ控制</el-checkbox>
              <el-checkbox value="talk">语音对讲</el-checkbox>
              <el-checkbox value="sos">一键呼叫</el-checkbox>
            </el-checkbox-group>
          </div>
        </div>
      </div>

    </div>
</template>

<script setup>
import { reactive, computed, watch } from 'vue'

const props = defineProps({
  // 当前产品类目生效的 APP 配置项 key 列表，来自类目管理
  enabledKeys: { type: Array, default: () => [] }
})

function has(key) {
  return props.enabledKeys.includes(key)
}
import { ElMessage } from 'element-plus'
import { WarningFilled } from '@element-plus/icons-vue'

// ===== 画面分屏：拼接 / 拆分 =====
const cameraOptions = Array.from({ length: 7 }, (_, i) => i)
const stitchCountOptions = cameraOptions.map(n => n + 1)
const paneOptions = [2, 3, 4]

function evenSplits(count) {
  const arr = []
  for (let i = 1; i < count; i++) arr.push(Math.round((100 / count) * i))
  return arr
}
function newSplitLayoutConfig(camera) {
  return { id: Date.now() + Math.random(), camera, paneCount: 2, splits: evenSplits(2) }
}

const appConfig = reactive({
  resolutionDisplayMode: 'friendly', // friendly=通俗标识(超清/高清) / pixel=像素规格(1080P/2K/4K)
  // 插值设置
  imageInterp: true,
  imageHeight: '1080',
  imageWidth: '1920',
  videoInterp: true,
  // 其他
  videoLimit: 'unlimited',        // limited=开启限制 / unlimited=无限制
  videoLimitSeconds: 0,           // 视频播放时长限制(秒)
  warningSwitch: true,            // 播放预警开关
  warningSeconds: 0,              // 播放剩余多少秒时触发预警
  fakeTriple: 'on',               // on / off
  fakeTripleStreamId: 1,
  fakeTriplePercent: 100,
  lightSwitch: 'show',            // hide / show
  lightDuration: 43200,           // 0~86400 秒
  lowBatteryEnabled: false,
  lowBatteryThreshold: 20,
  disabledFeatures: [],
  // 画面分屏（拼接 / 拆分）
  layoutEnabled: false,
  layoutMode: 'split',            // stitch = 拼接 / split = 拆分
  stitchCount: 2,
  stitchCameras: [],
  splitConfigs: [newSplitLayoutConfig(0)]
})

function isCameraUsed(num, exceptId) {
  return appConfig.splitConfigs.some(c => c.id !== exceptId && c.camera === num)
}
function nextCameraNumber() {
  const used = appConfig.splitConfigs.map(c => c.camera)
  for (let i = 0; i < cameraOptions.length; i++) {
    if (!used.includes(i)) return i
  }
  return 0
}
function addSplitConfig() {
  if (appConfig.splitConfigs.length >= 4) { ElMessage.warning('最多添加 4 个拆分配置'); return }
  appConfig.splitConfigs.push(newSplitLayoutConfig(nextCameraNumber()))
}
function removeSplitConfig(idx) {
  if (appConfig.splitConfigs.length <= 1) { ElMessage.warning('至少保留一个拆分配置'); return }
  appConfig.splitConfigs.splice(idx, 1)
}
function setStitchCount(n) {
  appConfig.stitchCount = n
  if (appConfig.stitchCameras.length > n) appConfig.stitchCameras = appConfig.stitchCameras.slice(0, n)
}
function setPaneCount(cfg, n) {
  cfg.paneCount = n
  cfg.splits = evenSplits(n)
}
function normalizeSplits(cfg) {
  const len = cfg.splits.length
  const next = []
  cfg.splits.forEach((v, i) => {
    const min = i === 0 ? 1 : next[i - 1] + 1
    const max = 99 - (len - 1 - i)
    const val = Number(v) || min
    next.push(Math.min(max, Math.max(min, Math.round(val))))
  })
  cfg.splits = next
}
function splitRatioHint(cfg) {
  const bounds = [0, ...cfg.splits, 100]
  const parts = []
  const cn = ['一', '二', '三', '四']
  for (let i = 0; i < bounds.length - 1; i++) parts.push(`画面${cn[i]} ${bounds[i + 1] - bounds[i]}%`)
  return parts.join('，')
}

// 视频插值开启时，图片插值强制同步开启且不可关闭
watch(() => appConfig.videoInterp, (v) => { if (v) appConfig.imageInterp = true })

// 分辨率显示模式的说明文案
const resolutionDisplayDesc = computed(() =>
  appConfig.resolutionDisplayMode === 'pixel'
    ? 'APP 端按设备实际像素规格显示，如「1080P」「2K」「4K」'
    : 'APP 端按清晰度档位显示，如「超清」「高清」「标清」'
)
</script>

<style lang="scss" scoped>
// APP配置步骤
.app-config-empty {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-placeholder);
}

.app-config-form {
  padding: 4px 20px 8px;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
}
.app-config-item {
  display: flex; align-items: flex-start; gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--border-lighter, #e4e7ed);
  &:last-child { border-bottom: none; }
}
.app-config-label { width: 120px; flex-shrink: 0; font-size: 14px; color: var(--text-primary); line-height: 32px; }
.app-config-inline { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.app-config-col { display: flex; flex-direction: column; gap: 6px; }
.app-config-desc { font-size: 12px; color: var(--text-placeholder); }
.app-config-warn {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 12px; color: #E6A23C;
}
.app-config-hint { font-size: 13px; color: var(--text-secondary); }
.app-config-sub { font-size: 13px; color: var(--text-secondary); margin-left: 8px; }
.app-config-sublabel { width: 120px; flex-shrink: 0; font-size: 13px; color: var(--text-primary); }
.app-config-panel {
  background: var(--bg-page, #f5f7fa);
  border-radius: 6px;
  padding: 12px 16px;
}
</style>
