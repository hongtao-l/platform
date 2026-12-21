<template>
  <div class="app-config-groups">
    <div class="group-card">
      <div class="group-head">
        <div class="group-title">分辨率显示模式</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="显示模式">
          <a-radio-group v-model:value="form.resolutionMode.mode" :options="resolutionModeOptions" />
          <div class="tip">APP 端控设备实际像素规格显示，如「1080P」「2K」「4K」</div>
        </a-form-item>
      </a-form>
    </div>

    <div class="group-card">
      <div class="group-head">
        <div class="group-title">插值设置</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="图片插值">
          <a-radio-group v-model:value="form.interpolation.imageInterpolation" :options="boolOptions" />
        </a-form-item>
        <a-form-item label="图片宽度">
          <a-input-number v-model:value="form.interpolation.imageWidth" :min="1" style="width: 220px" />
          <span class="unit">px</span>
        </a-form-item>
        <a-form-item label="图片高度">
          <a-input-number v-model:value="form.interpolation.imageHeight" :min="1" style="width: 220px" />
          <span class="unit">px</span>
        </a-form-item>
        <a-form-item label="视频插值">
          <a-radio-group
            v-model:value="form.interpolation.videoInterpolation"
            :options="boolOptions"
            @change="onVideoInterpolationChange"
          />
          <div class="tip">视频插值开启时，图片插值将强制同步开启</div>
        </a-form-item>
      </a-form>
    </div>

    <div class="group-card">
      <div class="group-head">
        <div class="group-title">App 安全策略</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="视频播放时长限制">
          <a-radio-group v-model:value="form.securityPolicy.videoLimitEnabled" :options="videoLimitOptions" />
        </a-form-item>
        <a-form-item label="限制时长">
          <a-input-number
            v-model:value="form.securityPolicy.videoLimitSeconds"
            :min="0"
            :disabled="!form.securityPolicy.videoLimitEnabled"
            style="width: 220px"
          />
          <span class="unit">秒</span>
        </a-form-item>
        <a-form-item label="预警开关">
          <a-radio-group
            v-model:value="form.securityPolicy.prewarningEnabled"
            :options="boolOptions"
            :disabled="!form.securityPolicy.videoLimitEnabled"
          />
        </a-form-item>
        <a-form-item label="预警时长">
          <a-input-number
            v-model:value="form.securityPolicy.prewarningSeconds"
            :min="1"
            :disabled="!form.securityPolicy.videoLimitEnabled || !form.securityPolicy.prewarningEnabled"
            style="width: 220px"
          />
          <span class="unit">秒</span>
          <div class="tip">播放剩余该时长时触发预警，需小于播放限制时长</div>
        </a-form-item>
      </a-form>
    </div>

    <div class="group-card">
      <div class="group-head">
        <div class="group-title">假三目设置</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="假三目">
          <a-radio-group v-model:value="form.fakeTri.fakeTriEnabled" :options="boolOptions" />
        </a-form-item>
        <a-form-item label="原始流 ID">
          <a-input-number v-model:value="form.fakeTri.streamId" :min="1" style="width: 220px" />
          <span class="unit">个 camera</span>
        </a-form-item>
        <a-form-item label="截取百分比">
          <a-input-number v-model:value="form.fakeTri.cropPercent" :min="1" :max="100" style="width: 220px" />
          <span class="unit">%</span>
        </a-form-item>
      </a-form>
    </div>

    <div class="group-card">
      <div class="group-head">
        <div class="group-title">灯光开关显示</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="灯光开关显示">
          <a-radio-group v-model:value="form.lightControl.lightVisible" :options="lightVisibleOptions" />
        </a-form-item>
        <a-form-item label="灯光控制时长">
          <a-input-number
            v-model:value="form.lightControl.lightDurationSeconds"
            :min="0"
            :max="86400"
            :disabled="!form.lightControl.lightVisible"
            style="width: 220px"
          />
          <span class="unit">秒</span>
          <div class="tip">取值 0~86400 秒，默认 43200</div>
        </a-form-item>
      </a-form>
    </div>

    <div class="group-card">
      <div class="group-head">
        <div class="group-title">低电量保护策略</div>
      </div>
      <a-form :label-col="{ flex: '150px' }">
        <a-form-item label="启用低电量保护">
          <a-switch v-model:checked="form.lowBattery.lowBatteryEnabled" />
        </a-form-item>
        <a-form-item label="低电量阈值">
          <a-input-number
            v-model:value="form.lowBattery.lowBatteryThreshold"
            :min="1"
            :max="100"
            :disabled="!form.lowBattery.lowBatteryEnabled"
            style="width: 220px"
          />
          <span class="unit">%</span>
        </a-form-item>
        <a-form-item label="禁用功能">
          <a-checkbox-group
            v-model:value="form.lowBattery.lowBatteryDisabled"
            :options="disabledFunctionOptions"
            :disabled="!form.lowBattery.lowBatteryEnabled"
          />
        </a-form-item>
      </a-form>
    </div>

    <div class="form-footer">
      <a-button type="primary" :loading="saving" @click="handleSave">保存配置</a-button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { App } from 'antdv-next'

const props = defineProps({
  saveHandler: { type: Function, required: true }
})
const { message } = App.useApp()
const saving = ref(false)

const boolOptions = [
  { label: '开启', value: true },
  { label: '关闭', value: false }
]
const resolutionModeOptions = [
  { label: '通俗标识', value: 'label' },
  { label: '像素规格', value: 'pixel' }
]
const videoLimitOptions = [
  { label: '开启限制', value: true },
  { label: '无限制', value: false }
]
const lightVisibleOptions = [
  { label: '显示', value: true },
  { label: '不显示', value: false }
]
const disabledFunctionOptions = [
  { label: 'PTZ 控制', value: 'ptz' },
  { label: '语音对讲', value: 'talk' },
  { label: '一键呼叫', value: 'call' }
]

const form = reactive({
  resolutionMode: { mode: 'label' },
  interpolation: { imageInterpolation: false, imageWidth: 1080, imageHeight: 1920, videoInterpolation: false },
  securityPolicy: { videoLimitEnabled: true, videoLimitSeconds: 0, prewarningEnabled: true, prewarningSeconds: 1 },
  fakeTri: { fakeTriEnabled: true, streamId: 3, cropPercent: 100 },
  lightControl: { lightVisible: true, lightDurationSeconds: 43200 },
  lowBattery: { lowBatteryEnabled: false, lowBatteryThreshold: 22, lowBatteryDisabled: ['ptz', 'talk', 'call'] }
})

function onVideoInterpolationChange() {
  if (form.interpolation.videoInterpolation) {
    form.interpolation.imageInterpolation = true
  }
}

async function handleSave() {
  saving.value = true
  try {
    const result = await props.saveHandler(JSON.parse(JSON.stringify(form)))
    if (result !== false) {
      message.success('保存成功')
    }
  } finally {
    saving.value = false
  }
}

// 页面读取生效配置后回填；只接收组件内已写死的分组字段
function setValues(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return
  Object.keys(form).forEach(groupKey => {
    const source = values[groupKey]
    if (!source || typeof source !== 'object' || Array.isArray(source)) return
    Object.keys(form[groupKey]).forEach(fieldKey => {
      if (source[fieldKey] !== undefined) {
        form[groupKey][fieldKey] = Array.isArray(source[fieldKey])
          ? [...source[fieldKey]]
          : source[fieldKey]
      }
    })
  })
}

defineExpose({ setValues })
</script>

<style scoped>
.form-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
.group-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fff;
}
.group-card + .group-card {
  margin-top: 12px;
}
.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.group-title {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.unit {
  margin-left: 8px;
  font-size: 12px;
  color: #64748b;
}
.tip {
  margin-top: 6px;
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.6;
}
</style>
