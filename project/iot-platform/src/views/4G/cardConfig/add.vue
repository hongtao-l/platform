<template>
    <a-drawer v-model:open="visible" :title="isEdit ? '修改卡商配置' : '卡商配置'" :size="720" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '90px' }">
            <a-spin :spinning="loading">
                <!-- 卡商名称 -->
                <a-form-item label="卡商名称" name="groupId">
                    <a-select v-model:value="form.groupId" placeholder="请选择卡商分组" allow-clear show-search
                        :options="groupOptions" option-filter-prop="label" style="width: 100%" />
                </a-form-item>

                <!-- 选择流量池 -->
                <a-form-item label="选择流量池" name="poolId">
                    <a-select v-model:value="form.poolId" placeholder="请选择流量池（非必选）" allow-clear show-search
                        :disabled="isEdit" :filter-option="filterPoolOption" :options="poolOptions" style="width: 100%">
                        <template #optionRender="{ option }">
                            <div class="pool-option">
                                <div>{{ option.data.poolName }}</div>
                                <div class="pool-option-company">{{ option.data.companyName }}</div>
                            </div>
                        </template>
                        <template #labelRender="{ value: val }">
                            <template v-if="selectedPool">
                                <div class="pool-option">
                                    <div>{{ selectedPool.poolName }}</div>
                                    <div class="pool-option-company">{{ selectedPool.companyName }}</div>
                                </div>
                            </template>
                            <span v-else-if="val">-</span>
                        </template>
                    </a-select>
                    <div v-if="isEdit" class="pool-package-tip">流量池创建后不可修改</div>
                    <div v-if="showPoolTip" class="pool-package-tip">流量池4G卡，可在平台内自定义封装套餐</div>
                </a-form-item>

                <!-- 开发者接入 -->
                <div class="step-section">
                    <div class="step-title">
                        <span class="step-number">●</span>
                        <span class="step-text">开发者接入</span>
                    </div>

                    <div class="step-content">
                        <div class="tip-list">
                            <div class="tip-item">
                                <span>1、鹤梦平台定义一套通用业务系统需要的接口；</span>
                                <a-button type="link" size="small" class="ml-8 p-0" @click="handleDownload"><template #icon><DownloadOutlined /></template>立即下载</a-button>
                            </div>
                            <div class="tip-item">2、下载查看鹤梦平台所需4G相关接口</div>
                            <div class="tip-subitem">
                                2.1、企业开发者先对接卡商API以满足鹤梦平台所需接口相关内容（套餐、流量查询等）
                            </div>
                            <div class="tip-subitem">
                                2.2、配置域名：企业开发者满足鹤梦平台接口（文档）的所属域名
                            </div>
                        </div>

                        <a-form-item label="配置域名" name="apiDomain" class="mt-20">
                            <a-input v-model:value="form.apiDomain" placeholder="请填写" allow-clear style="width: 100%" />
                        </a-form-item>
                    </div>
                </div>

                <!-- 购买配置 -->
                <div class="step-section">
                    <div class="step-title">
                        <span class="step-number">●</span>
                        <span class="step-text">购买配置</span>
                    </div>

                    <div class="step-content">
                        <div class="optional-tip">此项为非必填项：</div>
                        <div class="tip-list">
                            <div class="tip-item">1、不填写可在鹤梦平台公版，或任意App内完成4G流量购买</div>
                            <div class="tip-item">2、填写将跳转到已填写的地址下单购买4G套餐</div>
                        </div>

                        <a-form-item label="购买地址" class="mt-20">
                            <a-input v-model:value="form.purchaseUrl" placeholder="请填写，以https://开头" allow-clear
                                style="width: 100%" />
                        </a-form-item>
                    </div>
                </div>

                <!-- 完成配置 -->
                <div class="step-section">
                    <div class="step-title">
                        <span class="step-number">●</span>
                        <span class="step-text">完成配置</span>
                    </div>

                    <div class="step-content">
                        <div class="complete-tip">
                            配置完成后，为保证企业4G相关接口安全，系统将生成Key和Secret，用以请求接口验签
                        </div>
                    </div>
                </div>
            </a-spin>
        </a-form>

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { addCardMerchant, updateCardMerchant, getCardMerchant, getMerchantPoolOptions } from '@/api/4G/index.js'
import { getCardDefinitions } from '@/api/4G/definition.js'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
    id: {
        type: [String, Number],
        default: null
    }
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const formRef = ref(null)
const loading = ref(false)
const isEdit = computed(() => !!props.id)
const poolOptions = ref([])
const groupList = ref([])

const form = ref({
    id: '',
    groupId: undefined,
    merchantName: '',
    poolId: undefined,
    apiDomain: '',
    purchaseUrl: ''
})

const rules = {
    groupId: [
        { required: true, message: '请选择卡商分组', trigger: 'change' }
    ],
    apiDomain: [
        { required: true, message: '请填写配置域名', trigger: 'blur' }
    ]
}

const groupOptions = computed(() => groupList.value.map(item => ({ label: item.name, value: item.id })))
const selectedPool = computed(() => poolOptions.value.find(item => item.value === form.value.poolId))
const showPoolTip = computed(() => !!form.value.poolId)

function filterPoolOption(input, option) {
    const keyword = String(input || '').toLowerCase()
    const data = option?.data || option || {}
    return `${data.poolName || ''}${data.companyName || ''}`.toLowerCase().includes(keyword)
}

// 监听抽屉打开时重置表单或加载详情
watch(visible, async (val) => {
    if (val) {
        await Promise.all([loadPoolOptions(), loadGroupOptions()])
        if (props.id) {
            await loadDetail()
        } else {
            resetForm()
        }
    }
})

// 加载卡商分组（卡商定义）
const loadGroupOptions = async () => {
    try {
        const res = await getCardDefinitions()
        if (res.code === 0) {
            groupList.value = res.data.list ?? []
        }
    } catch (error) {
        console.error('获取卡商分组列表失败:', error)
    }
}

// 加载可绑定的流量池（平台池 + 当前企业池）
const loadPoolOptions = async () => {
    try {
        const res = await getMerchantPoolOptions()
        if (res.code === 0) {
            poolOptions.value = (res.data.list ?? []).map(item => ({
                value: item.id,
                poolName: item.platformName,
                companyName: item.companyName,
                label: `${item.platformName} ${item.companyName}`,
            }))
        }
    } catch (error) {
        console.error('获取流量池列表失败:', error)
    }
}

// 加载详情
const loadDetail = async () => {
    loading.value = true
    try {
        const res = await getCardMerchant(props.id)
        if (res.code === 0) {
            form.value = {
                id: res.data.id,
                groupId: res.data.groupId || undefined,
                merchantName: res.data.merchantName || '',
                poolId: res.data.poolId || undefined,
                apiDomain: res.data.apiDomain || '',
                purchaseUrl: res.data.purchaseUrl || ''
            }
            formRef.value?.clearValidate()
        } else {
            visible.value = false
        }
    } catch (error) {
        console.error('获取卡商详情失败:', error)
        message.error('获取卡商详情失败')
        visible.value = false
    } finally {
        loading.value = false
    }
}

// 重置表单
const resetForm = () => {
    form.value = {
        id: '',
        groupId: undefined,
        merchantName: '',
        poolId: undefined,
        apiDomain: '',
        purchaseUrl: ''
    }
    formRef.value?.clearValidate()
}

// 下载文档
const handleDownload = () => {
    window.open('/4G接口规范.pdf')
}

// 关闭抽屉
const handleClose = () => {
    visible.value = false
}

// 提交表单
const handleSubmit = async () => {
    try {
        await formRef.value.validate()

        const selectedGroup = groupList.value.find(item => item.id === form.value.groupId)
        const payload = {
            groupId: form.value.groupId,
            merchantName: selectedGroup?.name || form.value.merchantName,
            apiDomain: form.value.apiDomain,
            purchaseUrl: form.value.purchaseUrl,
        }
        // 流量池仅在新增时设置，编辑时不允许修改
        if (!isEdit.value) {
            payload.poolId = form.value.poolId || 0
        }
        const apiCall = isEdit.value
            ? () => updateCardMerchant({ id: form.value.id, ...payload })
            : () => addCardMerchant(payload)
        const res = await apiCall()

        if (res.code === 0) {
            message.success(isEdit.value ? '修改成功' : '配置成功')
            emit('success')
            handleClose()
        }
    } catch (error) {
        console.error('表单验证失败:', error)
    }
}
</script>

<style scoped>
.step-section {
    margin-bottom: 28px;
}

.step-title {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
}

.step-number {
    color: #409EFF;
    font-size: 16px;
    margin-right: 8px;
    font-weight: bold;
}

.step-text {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

.step-content {
    background: #F5F7FA;
    border-radius: 6px;
    padding: 20px;
    border: 1px solid #E4E7ED;
}

.tip-list {
    color: #606266;
    font-size: 14px;
    line-height: 2;
}

.tip-item {
    margin-bottom: 8px;
    display: flex;
    align-items: flex-start;
}

.tip-subitem {
    padding-left: 20px;
    margin-bottom: 8px;
    color: #909399;
}

.optional-tip {
    color: #303133;
    font-size: 14px;
    margin-bottom: 12px;
    font-weight: 500;
}

.complete-tip {
    color: #606266;
    font-size: 14px;
    line-height: 2;
}

.pool-package-tip {
    margin-top: 8px;
    padding: 6px 10px;
    border-radius: 4px;
    background: #f0f7ff;
    color: #1677ff;
    font-size: 12px;
}

.pool-option {
    line-height: 18px;
    padding: 2px 0;
}

.pool-option-company {
    color: #8c8c8c;
    font-size: 12px;
}


.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding-top: 20px;
}
</style>
