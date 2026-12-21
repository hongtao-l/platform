<template>
  <a-modal
    v-model:open="visible"
    title="发起固件OTA"
    :width="600"
    :mask="{ closable: false }"
    destroy-on-hidden
    @after-close="handleClosed"
  >
    <a-form ref="formRef" :model="form" :rules="rules" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <!-- 当前设备信息 -->
      <div class="device-info-bar">
        <span>设备 License：<code>{{ license }}</code></span>
        <span style="margin-left: 24px">当前固件版本：<b>{{ currentFirmwareVersion || '--' }}</b></span>
      </div>

      <!-- 升级中冲突校验由提交接口 /device/ota/create 完成后端拦截，弹窗不做前置检查 -->

      <!-- 固件来源切换 -->
      <a-form-item label="固件来源" name="firmwareSource">
        <a-radio-group v-model:value="form.firmwareSource" @change="handleSourceChange" :options="firmwareSourceOptions" option-type="button" />
      </a-form-item>

      <!-- 模式一：选择已定版固件 -->
      <template v-if="form.firmwareSource === FIRMWARE_SOURCE.FINALIZED">
        <a-form-item label="选择固件" name="firmwareId">
          <a-select
            v-model:value="form.firmwareId"
            placeholder="请选择"
            style="width: 100%"
            @change="handleFirmwareSelect"
            :options="firmwareOptions"
          >
            <template #notFoundContent>
              <div class="empty-tip">
                当前产品下暂无已定版的升级固件<br/>您可以切换至直接上传模式
              </div>
            </template>
          </a-select>
        </a-form-item>
        <a-form-item label="固件版本">
          <a-input :value="selectedFirmwareVersion" disabled />
        </a-form-item>
        <a-form-item>
          <span class="hint-text">下发后设备将生效固件级物模型配置</span>
        </a-form-item>
      </template>

      <!-- 模式二：直接上传固件包 -->
      <template v-if="form.firmwareSource === FIRMWARE_SOURCE.UPLOAD">
        <a-form-item label="上传固件包" required>
          <uploadOnceFile
            ref="uploadOnceRef"
            :splicing-domain="false"
            upload-url="/common/uploadFirmwareCos"
            v-model="firmwareFileUrl"
          />
        </a-form-item>
        <a-form-item label="目标版本号" name="targetVersion">
          <a-input v-model:value="form.targetVersion" placeholder="如 V3.1.0" />
        </a-form-item>
        <a-form-item>
          <span class="hint-text">下发后设备将生效产品级物模型配置</span>
        </a-form-item>
      </template>
    </a-form>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SendOutlined /></template>确认下发</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SendOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { createDeviceOtaAPI } from '@/api/device/deviceOta.js'
import { getFirmwareGetListAPI } from '@/api/productManage/firmware.js'
import { getFileMd5 } from '@/utils/index.js'
import { FW_STATUS } from '@/utils/firmwareStatus.js'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'

const FIRMWARE_SOURCE = { FINALIZED: 1, UPLOAD: 2 }

const appStore = useAppStore()
const { message, modal } = App.useApp()
const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
  license: { type: String, required: true },
  productId: { type: String, default: '' },
  currentFirmwareVersion: { type: String, default: '' },
})
const emit = defineEmits(['success'])

const formRef = ref(null)
const uploadOnceRef = ref(null)
const submitting = ref(false)
const availableFirmwares = ref([])
const selectedFirmwareVersion = ref('')
const firmwareFileUrl = ref('')

const form = ref({
  firmwareSource: FIRMWARE_SOURCE.FINALIZED,
  firmwareId: null,
  targetVersion: '',
  highFirmwareVersion: '',
})

const firmwareSourceOptions = [
  { label: '选择已定版固件', value: FIRMWARE_SOURCE.FINALIZED },
  { label: '直接上传固件包', value: FIRMWARE_SOURCE.UPLOAD },
]

const firmwareOptions = computed(() =>
  availableFirmwares.value.map(fw => ({ label: `${fw.firmwareName} / ${fw.firmwareVersion}`, value: fw.id }))
)

const rules = computed(() => ({
  firmwareId: form.value.firmwareSource === FIRMWARE_SOURCE.FINALIZED ? [
    { required: true, message: '请选择目标固件', trigger: 'change' }
  ] : [],
  targetVersion: form.value.firmwareSource === FIRMWARE_SOURCE.UPLOAD ? [
    { required: true, message: '请输入目标版本号', trigger: 'blur' }
  ] : [],
}))

watch(visible, async (val) => {
  if (val && form.value.firmwareSource === FIRMWARE_SOURCE.FINALIZED) {
    await loadAvailableFirmwares()
  }
})

async function loadAvailableFirmwares() {
  try {
    const res = await getFirmwareGetListAPI(appStore.companyId, props.productId)
    if (res.code === 0) {
      const allList = res.data || []
      // 前端筛选：已定版 + 升级固件
      availableFirmwares.value = allList.filter(
        fw => fw.firmwareStatus === FW_STATUS.FINALIZED && (fw.firmwareType & 2)
      )
    }
  } catch (e) {
    console.error('获取固件列表失败', e)
  }
}

function handleSourceChange() {
  form.value.firmwareId = null
  form.value.targetVersion = ''
  form.value.highFirmwareVersion = ''
  firmwareFileUrl.value = ''
  formRef.value?.clearValidate()
  selectedFirmwareVersion.value = ''

  if (form.value.firmwareSource === FIRMWARE_SOURCE.FINALIZED) {
    loadAvailableFirmwares()
  }
}

function handleFirmwareSelect(fwId) {
  const fw = availableFirmwares.value.find(f => f.id === fwId)
  selectedFirmwareVersion.value = fw?.firmwareVersion || ''
}

function handleClosed() {
  formRef.value?.resetFields()
  form.value = {
    firmwareSource: FIRMWARE_SOURCE.FINALIZED,
    firmwareId: null,
    targetVersion: '',
    highFirmwareVersion: '',
  }
  firmwareFileUrl.value = ''
  selectedFirmwareVersion.value = ''
  availableFirmwares.value = []
}

async function handleSubmit() {
  const targetVer = form.value.firmwareSource === FIRMWARE_SOURCE.FINALIZED ? selectedFirmwareVersion.value : form.value.targetVersion
  if (targetVer && props.currentFirmwareVersion && targetVer === props.currentFirmwareVersion) {
    message.warning("目标版本与设备当前版本一致，无需升级")
    return
  }
  if (form.value.firmwareSource === FIRMWARE_SOURCE.UPLOAD) {
    if (!firmwareFileUrl.value) {
      message.warning('请上传固件包')
      return
    }
    if (!form.value.targetVersion) {
      message.warning('请输入目标版本号')
      return
    }
      if (!props.currentFirmwareVersion) {
        message.warning("无法获取设备当前固件版本，请刷新页面后重试")
        return
      }
    // 风险确认
    modal.confirm({
      title: '风险提示',
      content: '此固件未经平台测试验证，直接下发可能导致设备异常。确定要继续吗？',
      okText: '确认下发',
      cancelText: '取消',
      onOk: async () => {
        await doSubmit()
      },
    })
    return
  } else {
    if (!form.value.firmwareId) {
      message.warning('请选择目标固件')
      return
    }
  }

  await doSubmit()
}

async function doSubmit() {
  submitting.value = true
  try {
    let md5 = ''
    let fileSize = 0
    if (form.value.firmwareSource === FIRMWARE_SOURCE.UPLOAD) {
      const rawFile = uploadOnceRef.value?.getFile()?.raw
      if (rawFile) {
        md5 = await getFileMd5(rawFile)
        fileSize = rawFile.size
      }
    }

    const res = await createDeviceOtaAPI({
      license: props.license,
      firmwareSource: form.value.firmwareSource,
      firmwareId: form.value.firmwareId,
      firmwareUrl: firmwareFileUrl.value,
      firmwareMd5: md5,
      firmwareSize: fileSize,
      targetVersion: form.value.targetVersion,
      highFirmwareVersion: form.value.highFirmwareVersion,
      currentVersion: props.currentFirmwareVersion,
    })
    if (res.code === 0) {
      message.success('已发起固件升级')
      emit('success')
      visible.value = false
    }
  } catch (e) {
    console.error('发起OTA失败', e)
    message.error('操作失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.device-info-bar {
  background: #f5f7fa;
  padding: 10px 12px;
  border-radius: 4px;
  margin-bottom: 16px;
  font-size: 13px;
  display: flex;
  align-items: center;
}
.device-info-bar code {
  font-family: 'Courier New', monospace;
  background: #e4e7ed;
  padding: 2px 6px;
  border-radius: 3px;
}
.hint-text { color: #909399; font-size: 13px; }
.empty-tip { text-align: center; color: #909399; padding: 20px 0; }
.upload-tip { color: #909399; font-size: 12px; margin-top: 4px; }
</style>
