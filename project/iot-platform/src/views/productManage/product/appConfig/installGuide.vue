<script setup>
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import Multilingual from '@/components/multilingual/index.vue'
import langList from '@/components/multilingual/language.json'
import { PlusOutlined, DeleteOutlined, SaveOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import { getAppConfigAPI, saveAppConfigAPI } from '@/api/productManage/product'

const { message, modal } = App.useApp()

const props = defineProps({ productId: { type: String, required: true } })
const steps = ref([])
const saving = ref(false)

async function loadConfig() {
    const res = await getAppConfigAPI(props.productId)
    if (res.code === 0 && res.data?.installationSteps) {
        const parsed = typeof res.data.installationSteps === 'string' ? JSON.parse(res.data.installationSteps) : res.data.installationSteps
        steps.value = parsed.map(step => ({
            ...step,
            Desc: typeof step.Desc === 'string' ? JSON.parse(step.Desc) : (step.Desc ?? { '1': '' }),
            Media: {
                ...step.Media,
                url: parseMediaUrl(step.Media?.url),
            },
        }))
    }
}

async function handleSave() {
    saving.value = true
    try {
        const res = await saveAppConfigAPI({
            productId: props.productId,
            installationSteps: steps.value.map(step => ({
                ...step,
                Desc: JSON.stringify(step.Desc),
                Media: { ...step.Media, url: JSON.stringify(step.Media.url) },
            })),
        })
        if (res.code === 0) message.success('安装指引已保存')
    } finally { saving.value = false }
}

const activeIndex = ref(0)
const currentStep = computed(() => steps.value[activeIndex.value] ?? null)

// 切换当前编辑的步骤（模板内联 ref 赋值会因解包失效，统一走函数）
const selectStep = (index) => {
    activeIndex.value = index
}

const addStep = () => {
    steps.value.push({
        title: `步骤${steps.value.length + 1}`,
        step: steps.value.length + 1,
        Desc: { '1': '' },
        Media: { type: 0, url: { '1': '' } },
    })
    activeIndex.value = steps.value.length - 1
}

const deleteStep = (index) => {
    steps.value.splice(index, 1)
    if (activeIndex.value >= steps.value.length) {
        activeIndex.value = Math.max(0, steps.value.length - 1)
    }
}

const confirmDelete = (index) => {
    modal.confirm({
        title: '确认删除此步骤？',
        okText: '删除',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: () => deleteStep(index),
    })
}

// 解析 Media.url：兼容老格式多语言JSON和新格式纯字符串
const parseMediaUrl = (url) => {
    if (!url) return { '1': '' }
    if (typeof url === 'string' && url.startsWith('{')) {
        try { return JSON.parse(url) } catch { return { '1': url } }
    }
    if (typeof url === 'object') return url
    return { '1': url }
}

// 根据文件扩展名自动判断资源类型：1=图片, 2=GIF, 3=视频
const detectMediaType = (url) => {
    if (!url) return 0
    const urlStr = typeof url === 'object' ? (url['1'] || '') : String(url)
    const ext = urlStr.split('?')[0].split('.').pop().toLowerCase()
    if (ext === 'gif') return 2
    if (['mp4', 'mov', 'avi', 'webm'].includes(ext)) return 3
    return 1
}

const getLangCount = (desc) =>
    Object.values(desc || {}).filter(v => v?.trim()).length
const totalLang = langList.length

watch(
    () => currentStep.value?.Media?.url?.['1'],
    (url) => {
        if (currentStep.value) {
            currentStep.value.Media.type = detectMediaType(currentStep.value.Media.url)
        }
    }
)

onMounted(loadConfig)
</script>

<template>
    <div class="install-guide">
        <div class="guide-body">
            <!-- 左侧步骤列表 -->
            <div class="guide-sidebar">
                <div class="sidebar-header">
                    <span class="sidebar-title">指引步骤</span>
                    <a-button type="primary" shape="circle" size="small" @click="addStep">
                        <template #icon><PlusOutlined /></template>
                    </a-button>
                </div>
                <div
                    v-for="(step, index) in steps"
                    :key="step.step"
                    class="step-item"
                    :class="{ 'is-active': activeIndex === index }"
                    @click="selectStep(index)"
                >
                    <span class="step-name">{{ step.title }}</span>
                    <DeleteOutlined class="step-delete" @click.stop="confirmDelete(index)" />
                </div>
                <div v-if="!steps.length" class="sidebar-empty">暂无步骤</div>
            </div>

            <!-- 右侧编辑区 -->
            <div class="guide-content">
                <template v-if="currentStep">
                    <a-alert type="info" show-icon :closable="false" class="mb-20">
                        <template #description>安装指引会在 APP 设备激活页面展示，请确保文案准确且配图清晰。</template>
                    </a-alert>
                    <a-form :model="currentStep" layout="vertical" :key="currentStep.step">
                        <a-form-item label="步骤标题" name="title">
                            <a-input v-model:value="currentStep.title" placeholder="请输入步骤标题" class="w-full" />
                        </a-form-item>

                        <uploadDragOnceFile v-model="currentStep.Media.url['1']" label="点击或拖拽上传（图片/GIF/视频）"
                            accept="jpg,jpeg,png,gif,mp4,mov" />

                        <a-form-item label="安装指引文案" name="Desc['1']">
                            <a-textarea
                                v-model:value="currentStep.Desc['1']"
                                :rows="4"
                                :maxlength="500"
                                show-count
                                placeholder="请输入安装指引文案"
                                class="w-full"
                            />
                        </a-form-item>

                        <a-form-item label="多语言支持">
                            <Multilingual
                                v-model="currentStep.Desc"
                                :dialog-title="`配置多语言翻译 - ${currentStep.title}`"
                                :button-text="`配置多语言翻译（已配置 ${getLangCount(currentStep.Desc)}/${totalLang} 种语言）`"
                            />
                        </a-form-item>


                    </a-form>
                </template>
                <a-empty v-else description="请点击左侧 + 添加步骤" />
            </div>
        </div>

        <div class="save-bar">
            <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存安装指引</a-button>
        </div>
    </div>
</template>

<style scoped>
.install-guide {
    display: flex;
    flex-direction: column;
}

.guide-body {
    display: flex;
    align-items: flex-start;
    flex: 1;
    min-height: 0;
}

.guide-sidebar {
    width: 220px;
    flex-shrink: 0;
    border-right: 1px solid #e8e8e8;
}

.sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 16px 12px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    border-bottom: 1px solid #e8e8e8;
}

.step-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    cursor: pointer;
    transition: background 0.15s;
    font-size: 13px;
    color: #606266;
}

.step-item:hover {
    background: #f5f5f5;
}

.step-item.is-active {
    background: #e6f4ff;
    color: #1677ff;
    border-left: 3px solid #1677ff;
    padding-left: 13px;
}

.step-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.step-delete {
    color: #ff4d4f;
    font-size: 14px;
    flex-shrink: 0;
    margin-left: 8px;
    opacity: 0;
    transition: opacity 0.15s;
}

.step-item:hover .step-delete {
    opacity: 1;
}

.sidebar-empty {
    padding: 16px;
    font-size: 12px;
    color: #909399;
    text-align: center;
}

.guide-content {
    flex: 1;
    min-width: 0;
    padding: 20px 24px;
}
.save-bar {
    display: flex;
    justify-content: flex-end;
    padding: 16px 24px 0;
    border-top: 1px solid #e8e8e8;
}
</style>
