<script setup>
import { InfoCircleOutlined, SaveOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import { getAppConfigAPI, saveAppConfigAPI } from '@/api/productManage/product'

const { message } = App.useApp()

const props = defineProps({ productId: { type: String, required: true } })
const saving = ref(false)

// 画面拼接/拆分相关常量
const CN_NUM = ['一', '二', '三', '四']
const CAMERA_IDS = [0, 1, 2, 3, 4, 5, 6]
const CAMERA_OPTIONS = CAMERA_IDS.map((id) => ({ label: `Camera ${id}`, value: id }))
const CAM_COUNT_OPTIONS = [
    { label: '2 路', value: 2 },
    { label: '3 路', value: 3 },
    { label: '4 路', value: 4 },
]
const SPLICE_COUNT_OPTIONS = Array.from({ length: 7 }, (_, i) => ({ label: `${i + 1} 路`, value: i + 1 }))

// 未配置时只保留开关与模式，其余字段留空由用户选择
function createEmptyScreenLayout() {
    return {
        Enabled: 0,
        Mode: 2,
        SplitList: [],
        SpliceConfig: { CameraIDs: [] },
    }
}

// 历史数据没有 ScreenLayout 时返回空结构，不做默认值补齐
function normalizeScreenLayout(raw) {
    if (!raw) return createEmptyScreenLayout()
    const splitList = (raw.SplitList || []).map((item) => {
        const camCount = Number(item.CamCount)
        let points = Array.isArray(item.SplitPoints) ? item.SplitPoints : []
        if (camCount > 1 && points.length !== camCount - 1) {
            points = Array.from({ length: camCount - 1 }, (_, i) => points[i] ?? null)
        }
        return { CameraID: item.CameraID, CamCount: item.CamCount, SplitPoints: points }
    })
    return {
        Enabled: raw.Enabled ?? 0,
        Mode: raw.Mode ?? 2,
        SplitList: splitList,
        SpliceConfig: {
            SpliceCount: raw.SpliceConfig?.SpliceCount,
            CameraIDs: raw.SpliceConfig?.CameraIDs || [],
        },
    }
}

const config = ref({
    PriorStreamID: 0,
    JpgResample: 1,
    VideoResample: 1,
    ResampleWidth: '',
    ResampleHight: '',
    FullColorMode: 1,
    PlayRestrictionFlag: 0,
    PlayLenth: '',
    PlayAlertFlag: 0,
    PlayAlertDuration: 0,
    ClickAlarm: 0,
    ScreenSplit: { OpenFlag: 0, ShownPrecent: "", SplitCamID: "" },
    LampFlag: 0,
    LightLevelMode: 1,
    LightMaxTime: 43200,
    LowBatteryPolicy: {
        Enabled: 0,
        Threshold: 20,
        DisabledFeatures: []
    },
    ScreenLayout: createEmptyScreenLayout(),
    DevicePreWake: 0
})

async function loadConfig() {
    const res = await getAppConfigAPI(props.productId)
    if (res.code === 0 && res.data?.defaultConfig) {
        const parsed = typeof res.data.defaultConfig === 'string' ? JSON.parse(res.data.defaultConfig) : res.data.defaultConfig
        Object.assign(config.value, parsed)
        config.value.ScreenLayout = normalizeScreenLayout(parsed.ScreenLayout)
    }
}

async function handleSave() {
    const layout = config.value.ScreenLayout
    if (layout?.Enabled === 1) {
        if (layout.Mode === 2) {
            if (!layout.SplitList?.length) {
                message.warning('请至少添加一个拆分配置')
                return
            }
            for (const item of layout.SplitList) {
                if (item.CameraID === undefined || item.CameraID === null) {
                    message.warning('请选择拆分配置的 Camera')
                    return
                }
                if (!item.CamCount) {
                    message.warning('请选择子画面数量')
                    return
                }
                const points = item.SplitPoints || []
                if (points.length !== item.CamCount - 1 || points.some((p) => p === null || p === undefined || p === '')) {
                    message.warning('请填写完整的分割点')
                    return
                }
                const invalid = points.some((p, i) => i > 0 && Number(p) <= Number(points[i - 1]))
                if (invalid) {
                    message.warning('分割点需严格递增，请重新填写')
                    return
                }
            }
            const cameraIds = layout.SplitList.map((item) => item.CameraID)
            if (new Set(cameraIds).size !== cameraIds.length) {
                message.warning('Camera 编号不可重复，请调整拆分配置')
                return
            }
        } else if (layout.Mode === 1) {
            const conf = layout.SpliceConfig
            if (!conf?.SpliceCount) {
                message.warning('请选择拼接路数')
                return
            }
            if (conf.CameraIDs.length !== conf.SpliceCount) {
                message.warning(`请选择 ${conf.SpliceCount} 个 Camera 参与拼接`)
                return
            }
        }
    }
    if (config.value.PlayRestrictionFlag === 1 && !config.value.PlayLenth) {
        message.warning('请填写限制时长')
        return
    }
    if (config.value.PlayAlertFlag === 1 && !config.value.PlayAlertDuration) {
        message.warning('请填写预警时长')
        return
    }
    if (alertDurationExceeds.value) {
        message.warning('预警时长不可大于限制时长')
        return
    }
    saving.value = true
    try {
        const res = await saveAppConfigAPI({ productId: props.productId, defaultConfig: config.value })
        if (res.code === 0) message.success('默认配置已保存')
    } finally { saving.value = false }
}

watch(() => config.value.VideoResample, (val) => {
    if (val === 1) config.value.JpgResample = 1
})

// 关闭低电量保护策略时，重置 Threshold 和 DisabledFeatures
watch(() => config.value.LowBatteryPolicy.Enabled, (val) => {
    if (val === 0) {
        config.value.LowBatteryPolicy.Threshold = 0
        config.value.LowBatteryPolicy.DisabledFeatures = []
    }
})

const alertDurationExceeds = computed(() => {
    const duration = parseFloat(config.value.PlayAlertDuration)
    const limit = parseFloat(config.value.PlayLenth) || 0
    if (isNaN(duration)) return false
    return duration > 0 && duration >= limit
})

// 低电量禁用功能选项（checkbox-group 用 :options 数组写法）
const lowBatteryOptions = [
    { label: 'PTZ控制', value: 'ptz' },
    { label: '语音对讲', value: 'talk' },
    { label: '一键呼叫', value: 'call' },
]

// ---------- 画面拼接/拆分 ----------

// 当前卡片可选的 Camera：已被其他卡片占用的编号置灰
function cameraOptionsFor(index) {
    const used = config.value.ScreenLayout.SplitList
        .filter((_, i) => i !== index)
        .map((item) => item.CameraID)
    return CAMERA_OPTIONS.map((opt) => ({ ...opt, disabled: used.includes(opt.value) }))
}

// 拼接 Camera：未选路数时不可选；已选满路数后，未选中的编号置灰
const spliceCameraOptions = computed(() => {
    const { CameraIDs, SpliceCount } = config.value.ScreenLayout.SpliceConfig
    return CAMERA_OPTIONS.map((opt) => ({
        ...opt,
        disabled: !SpliceCount || (!CameraIDs.includes(opt.value) && CameraIDs.length >= SpliceCount),
    }))
})

function addSplitConfig() {
    const list = config.value.ScreenLayout.SplitList
    if (list.length >= 4) {
        message.warning('最多添加 4 个拆分配置')
        return
    }
    list.push({ CameraID: undefined, CamCount: undefined, SplitPoints: [] })
}

function removeSplitConfig(index) {
    const list = config.value.ScreenLayout.SplitList
    if (list.length <= 1) {
        message.warning('至少保留一个拆分配置')
        return
    }
    list.splice(index, 1)
}

// 子画面数量变化：按个数重置分割点输入框，值留空由用户填写
function onCamCountChange(item) {
    item.SplitPoints = Array.from({ length: Math.max(Number(item.CamCount) - 1, 0) }, () => null)
}

// 分割点输入：钳制到该位置的合法区间，并保证严格递增（向两侧级联修正，空值不参与）
function onSplitPointChange(item, pointIndex) {
    const points = item.SplitPoints
    const len = points.length
    const current = points[pointIndex]
    if (current === null || current === undefined || current === '') return
    // 第 i 个点至少为 i+1，至多给后面的点各留 1 个百分点
    const min = pointIndex + 1
    const max = 99 - (len - 1 - pointIndex)
    points[pointIndex] = Math.min(max, Math.max(min, Math.round(Number(current))))
    for (let i = pointIndex + 1; i < len; i += 1) {
        if (points[i] === null || points[i] === undefined || points[i] === '') break
        if (points[i] >= points[i - 1] + 1) break
        points[i] = points[i - 1] + 1
    }
    for (let i = pointIndex; i > 0; i -= 1) {
        if (points[i - 1] === null || points[i - 1] === undefined || points[i - 1] === '') break
        if (points[i - 1] < points[i]) break
        points[i - 1] = Math.max(i, points[i] - 1)
    }
}

// 各子画面占比文案：分割点填写完整后再反算，只读
function splitRatioText(item) {
    const points = item.SplitPoints || []
    if (!item.CamCount || points.length !== item.CamCount - 1) return ''
    if (points.some((p) => p === null || p === undefined || p === '')) return ''
    const bounds = [0, ...points.map(Number), 100]
    return bounds
        .slice(1)
        .map((value, i) => `画面${CN_NUM[i]} ${value - bounds[i]}%`)
        .join('，')
}

// 拼接路数变化：截断超出的已选 Camera
function onSpliceCountChange(count) {
    const conf = config.value.ScreenLayout.SpliceConfig
    if (count && conf.CameraIDs.length > count) {
        conf.CameraIDs = conf.CameraIDs.slice(0, count)
    }
}

onMounted(loadConfig)
</script>

<template>
    <div class="default-config">
        <div class="section-title">默认生效配置</div>

        <!-- 默认分辨率 -->
        <div class="config-row">
            <div class="config-label">默认分辨率</div>
            <div class="config-content">
                <a-radio-group v-model:value="config.PriorStreamID">
                    <a-radio :value="0">
                        <b>超清 (HD)</b>
                        <span class="radio-desc">优先采用产品最高清晰度</span>
                    </a-radio>
                    <a-radio :value="1">
                        <b>标清 (SD)</b>
                        <span class="radio-desc">采用次高清清晰度以节省流量</span>
                    </a-radio>
                </a-radio-group>
            </div>
        </div>

        <!-- 插值设置 -->
        <div class="config-row">
            <div class="config-label">插值设置</div>
            <div class="config-content">
                <div class="interp-row">
                    <span class="interp-label">图片插值：</span>
                    <a-radio-group v-model:value="config.JpgResample" :disabled="config.VideoResample === 1">
                        <a-radio :value="1">开启</a-radio>
                        <a-radio :value="0">关闭</a-radio>
                    </a-radio-group>
                    <template v-if="config.JpgResample === 1">
                        <span class="ml-24">尺寸：</span>
                        <a-input v-model:value="config.ResampleHight" placeholder="高度" style="width: 90px">
                            <template #suffix>H</template>
                        </a-input>
                        <span class="mx-8">×</span>
                        <a-input v-model:value="config.ResampleWidth" placeholder="宽度" style="width: 90px">
                            <template #suffix>W</template>
                        </a-input>
                        <span class="ml-8">px</span>
                    </template>

                </div>
                <div class="interp-row mt-12">
                    <span class="interp-label">视频插值：</span>
                    <a-radio-group v-model:value="config.VideoResample">
                        <a-radio :value="1">开启</a-radio>
                        <a-radio :value="0">关闭</a-radio>
                    </a-radio-group>
                    <span class="warn-text ml-16">
                        <InfoCircleOutlined />
                        视频插值开启时，图片插值将强制同步开启且不可关闭
                    </span>
                </div>
            </div>
        </div>

        <!-- 画面拼接/拆分 -->
        <div class="config-row">
            <div class="config-label">画面拼接/拆分</div>
            <div class="config-content">
                <div class="flex items-center gap-12">
                    <a-switch v-model:checked="config.ScreenLayout.Enabled" :checked-value="1" :un-checked-value="0" />
                    <span class="hint-text">{{ config.ScreenLayout.Enabled === 1 ? '开启' : '关闭' }}</span>
                </div>

                <div v-if="config.ScreenLayout.Enabled === 1" class="screen-layout-block mt-12">
                    <div class="flex items-center gap-12">
                        <span class="sub-label">模式</span>
                        <a-radio-group v-model:value="config.ScreenLayout.Mode">
                            <a-radio :value="1">拼接</a-radio>
                            <a-radio :value="2">拆分</a-radio>
                        </a-radio-group>
                    </div>

                    <!-- 拆分：每条配置一张独立卡片 -->
                    <template v-if="config.ScreenLayout.Mode === 2">
                        <div v-for="(item, index) in config.ScreenLayout.SplitList" :key="index" class="split-card mt-12">
                            <div class="split-card-head">
                                <span class="sub-label">拆分配置 {{ index + 1 }}</span>
                                <a-button type="link" danger size="small" @click="removeSplitConfig(index)">删除</a-button>
                            </div>
                            <div class="split-row">
                                <span class="split-label">Camera</span>
                                <a-select
                                    v-model:value="item.CameraID"
                                    :options="cameraOptionsFor(index)"
                                    placeholder="请选择 Camera"
                                    style="width: 170px"
                                />
                            </div>
                            <div class="split-row">
                                <span class="split-label">子画面数量</span>
                                <a-select
                                    v-model:value="item.CamCount"
                                    :options="CAM_COUNT_OPTIONS"
                                    placeholder="请选择子画面数量"
                                    style="width: 170px"
                                    @change="onCamCountChange(item)"
                                />
                            </div>
                            <div v-if="item.CamCount" class="split-row">
                                <span class="split-label">分割点</span>
                                <div class="flex items-center gap-8">
                                    <template v-for="pointIndex in item.SplitPoints.length" :key="pointIndex">
                                        <a-input-number
                                            v-model:value="item.SplitPoints[pointIndex - 1]"
                                            :min="1"
                                            :max="99"
                                            :precision="0"
                                            placeholder="请输入"
                                            style="width: 96px"
                                            @change="onSplitPointChange(item, pointIndex - 1)"
                                        />
                                        <span>%</span>
                                    </template>
                                </div>
                            </div>
                            <div v-if="splitRatioText(item)" class="hint-text mt-8">{{ splitRatioText(item) }}</div>
                        </div>
                        <a-button
                            class="mt-12"
                            :disabled="config.ScreenLayout.SplitList.length >= 4"
                            @click="addSplitConfig"
                        >
                            + 添加配置
                        </a-button>
                    </template>

                    <!-- 拼接：路数 + Camera 多选 -->
                    <template v-else>
                        <div class="split-row mt-12">
                            <span class="split-label">拼接路数</span>
                            <a-select
                                v-model:value="config.ScreenLayout.SpliceConfig.SpliceCount"
                                :options="SPLICE_COUNT_OPTIONS"
                                placeholder="请选择拼接路数"
                                style="width: 170px"
                                @change="onSpliceCountChange"
                            />
                        </div>
                        <div class="split-row">
                            <span class="split-label">拼接 Camera</span>
                            <a-select
                                v-model:value="config.ScreenLayout.SpliceConfig.CameraIDs"
                                mode="multiple"
                                :options="spliceCameraOptions"
                                :max-tag-count="7"
                                placeholder="请选择 Camera"
                                style="min-width: 260px"
                            />
                        </div>
                        <div class="hint-text mt-8">
                            已选 {{ config.ScreenLayout.SpliceConfig.CameraIDs.length }} / {{ config.ScreenLayout.SpliceConfig.SpliceCount ?? '-' }} 路
                        </div>
                    </template>

                    <div class="hint-text mt-12">
                        拼接：多路视频流合成为一个画面；拆分：一路视频流按分割点拆分为多个画面。
                    </div>
                </div>
            </div>
        </div>

        <!-- 全彩模式时段 -->
        <div class="config-row">
            <div class="config-label">全彩模式时段</div>
            <div class="config-content flex items-center">
                <a-radio-group v-model:value="config.FullColorMode">
                    <a-radio :value="1">夜间智能感知</a-radio>
                    <a-radio :value="2">定时开启</a-radio>
                </a-radio-group>
                <span class="hint-text ml-16">App设置具体时，此处只设置默认模式。</span>
            </div>
        </div>

        <!-- App 安全策略 -->
        <div class="config-row">
            <div class="config-label">App 安全策略</div>
            <div class="config-content">
                <div class="flex items-center gap-12">
                    <span class="sub-label">视频播放时长限制</span>
                    <a-radio-group v-model:value="config.PlayRestrictionFlag">
                        <a-radio :value="1">开启限制</a-radio>
                        <a-radio :value="0">无限制</a-radio>
                    </a-radio-group>
                    <template v-if="config.PlayRestrictionFlag === 1">
                        <a-input v-model:value="config.PlayLenth" style="width: 120px" placeholder="时长">
                            <template #suffix>秒</template>
                        </a-input>
                    </template>
                </div>
                <template v-if="config.PlayRestrictionFlag === 1">
                    <div class="flex items-center gap-12 mt-12">
                        <span class="sub-label">预警开关</span>
                        <a-radio-group v-model:value="config.PlayAlertFlag">
                            <a-radio :value="1">开启</a-radio>
                            <a-radio :value="0">关闭</a-radio>
                        </a-radio-group>
                    </div>
                    <div class="hint-text mt-8">开启后，App 在持续播放一定时间后会弹窗询问用户是否继续，防止无效流量消耗。</div>
                    <template v-if="config.PlayAlertFlag === 1">
                        <div class="flex items-center gap-12 mt-12">
                            <span class="sub-label"><span class="text-red-500">*</span> 预警时长</span>
                            <a-input-number v-model:value="config.PlayAlertDuration" :min="0"
                                :max="config.PlayLenth ? Number(config.PlayLenth) - 1 : 1" :controls="false"
                                style="width: 120px" placeholder="秒" />
                            <span class="hint-text">播放剩余 {{ config.PlayAlertDuration || 0 }} 秒时触发预警</span>
                        </div>
                        <div v-if="alertDurationExceeds" class="err-text mt-8">预警时长不可大于限制时长</div>
                    </template>
                </template>
            </div>
        </div>

        <!-- 设备预唤醒 -->
        <div class="config-row">
            <div class="config-label">设备预唤醒</div>
            <div class="config-content">
                <div class="flex items-center gap-12">
                    <a-switch v-model:checked="config.DevicePreWake" :checked-value="1" :un-checked-value="0" />
                    <span class="hint-text">{{ config.DevicePreWake === 1 ? '开启' : '关闭' }}</span>
                </div>
                <div class="hint-text mt-8">
                    开启后，APP 进入首页时会自动唤醒该产品下的设备，减少打开时的等待时间。频繁唤醒会增加设备耗电与流量消耗。
                </div>
            </div>
        </div>

        <!-- 一键报警配置 -->
        <div class="config-row">
            <div class="config-label">一键报警配置</div>
            <div class="config-content flex items-center gap-16">
                <a-radio-group v-model:value="config.ClickAlarm">
                    <a-radio :value="1">启用</a-radio>
                    <a-radio :value="0">禁用</a-radio>
                </a-radio-group>
            </div>
        </div>

        <!-- 假三目设置 -->
        <div class="config-row">
            <div class="config-label">假三目设置</div>
            <div class="config-content">
                <div class="flex items-center gap-12">
                    <a-radio-group v-model:value="config.ScreenSplit.OpenFlag">
                        <a-radio :value="1">开启</a-radio>
                        <a-radio :value="0">关闭</a-radio>
                    </a-radio-group>
                    <template v-if="config.ScreenSplit.OpenFlag === 1">
                        <span>原始流ID：第</span>
                        <a-input v-model:value="config.ScreenSplit.SplitCamID" style="width: 80px" />
                        <span>个camera</span>
                        <span class="ml-16">截取百分比：</span>
                        <a-input v-model:value="config.ScreenSplit.ShownPrecent" style="width: 80px" />
                        <span>%</span>
                    </template>
                </div>
                <div class="hint-text mt-8">用于多目产品在 App 端的混合流展示与裁剪逻辑配置。</div>
            </div>
        </div>

        <!-- 灯光控制 -->
        <div class="config-row">
            <div class="config-label">灯控开关显示</div>
            <div class="config-content">
                <div class="flex items-center gap-12 mb-8">
                    <a-radio-group v-model:value="config.LampFlag">
                        <a-radio :value="0">不显示</a-radio>
                        <a-radio :value="1">显示</a-radio>
                    </a-radio-group>
                    <span class="ml-16">灯光控制时长：</span>
                    <a-input-number v-model:value="config.LightMaxTime" :min="0" :max="86400"
                        :controls="false" style="width: 160px" />
                </div>
                <div class="hint-text">App首页是否显示灯控开关；灯光控制时长取值 0~86400 秒，默认 43200</div>
            </div>
        </div>

        <!-- 低电量保护策略 -->
        <div class="config-row last">
            <div class="config-label">低电量保护策略</div>
            <div class="config-content">
                <div class="low-battery-block">
                    <div class="flex items-center gap-12">
                        <span class="sub-label">启用</span>
                        <a-switch v-model:checked="config.LowBatteryPolicy.Enabled" :checked-value="1" :un-checked-value="0" />
                    </div>
                    <template v-if="config.LowBatteryPolicy.Enabled === 1">
                        <div class="flex items-center gap-12 mt-12">
                            <span class="sub-label">低电量阈值</span>
                            <a-input-number
                                v-model:value="config.LowBatteryPolicy.Threshold"
                                :min="1"
                                :max="100"
                                :controls="false"
                                style="width: 120px"
                            />
                            <span>%</span>
                        </div>
                        <div class="hint-text mt-4">低于此电量将禁用所选功能</div>
                        <div class="mt-12">
                            <div class="sub-label mb-8">禁用功能</div>
                            <a-checkbox-group v-model:value="config.LowBatteryPolicy.DisabledFeatures" :options="lowBatteryOptions" />
                        </div>
                    </template>
                </div>
            </div>
        </div>

        <div class="save-bar">
            <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存默认配置</a-button>
        </div>
    </div>
</template>

<style scoped>
.default-config {
    padding: 20px;
    background: #fff;
}

.section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    border-left: 3px solid #1677ff;
    padding-left: 10px;
    margin-bottom: 4px;
}

.config-row {
    display: flex;
    align-items: flex-start;
    padding: 20px 0;
    border-bottom: 1px solid #e8e8e8;
}

.config-row.last {
    border-bottom: none;
}

.config-label {
    width: 110px;
    flex-shrink: 0;
    font-size: 14px;
    color: #606266;
    padding-top: 6px;
    line-height: 1.4;
}

.config-content {
    flex: 1;
    min-width: 0;
}

.radio-desc {
    margin-left: 6px;
    font-size: 13px;
    color: #909399;
    font-weight: normal;
}

.interp-row {
    display: flex;
    align-items: center;
}

.interp-label {
    font-size: 14px;
    color: #606266;
    white-space: nowrap;
}

.unit {
    margin: 0 4px;
    font-size: 13px;
    color: #909399;
}

.hint-text {
    font-size: 13px;
    color: #909399;
}

.err-text {
    font-size: 13px;
    color: #F56C6C;
}

.warn-text {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: #e6a23c;
}

.sub-label {
    font-size: 14px;
    color: #606266;
    white-space: nowrap;
}

.save-bar {
    display: flex;
    justify-content: flex-end;
    padding-top: 20px;
    margin-top: 4px;
    border-top: 1px solid #e8e8e8;
}

.low-battery-block {
    background: #f5f7fa;
    border-radius: 6px;
    padding: 12px;
    margin-top: 0;
}

.screen-layout-block {
    background: #f5f7fa;
    border-radius: 6px;
    padding: 12px;
}

.split-card {
    background: #fff;
    border: 1px solid #e8e8e8;
    border-radius: 6px;
    padding: 12px;
}

.split-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
}

.split-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 8px;
}

.split-label {
    width: 90px;
    flex-shrink: 0;
    font-size: 14px;
    color: #606266;
}
</style>
