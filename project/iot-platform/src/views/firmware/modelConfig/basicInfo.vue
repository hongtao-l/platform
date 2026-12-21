<template>
    <div>
        <a-card variant="borderless">
            <a-descriptions title="产品信息" bordered :column="2" size="small" class="mb-16"
                :items="productItems" />

            <a-descriptions title="固件信息" bordered :column="2" size="small" class="mb-16"
                :items="firmwareItems">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'modelVersion'">
                        <a-tag v-if="Number(overview.modelVersion) === 2" color="processing">V4</a-tag>
                        <a-tag v-else-if="Number(overview.modelVersion) === 1" color="default">旧版</a-tag>
                        <span v-else>—</span>
                    </template>
                    <template v-else-if="item.key === 'firmwareType'">
                        <a-tag v-if="overview.firmwareType & 1" color="default">生产固件</a-tag>
                        <a-tag v-if="overview.firmwareType & 2" color="success" class="ml-4">升级固件</a-tag>
                        <span v-if="!(overview.firmwareType & 1) && !(overview.firmwareType & 2)">—</span>
                    </template>
                    <template v-else-if="item.key === 'firmwareStatus'">
                        <a-tag v-if="overview.firmwareStatus === 4" color="warning">已定版</a-tag>
                        <a-tag v-else color="default">未定版</a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>

            <a-descriptions v-if="isPlatform" title="企业信息" bordered :column="2" size="small"
                :items="companyItems" />
        </a-card>

        <!-- 物模型来源提示（独立卡片） -->
        <a-card variant="borderless">
            <a-alert
                :title="modelSource === 2 ? '固件定义' : '继承产品'"
                :type="modelSource === 2 ? 'warning' : (isDerivedProduct ? 'warning' : 'info')"
                :closable="false"
                show-icon
            >
                <template #description>
                    <!-- F-10：方案派生 + 继承来源 → 企业/平台均不可修改 -->
                    <div v-if="modelSource !== 2 && isDerivedProduct">
                        <p>本产品为方案派生，固件物模型继承自方案产品，企业及平台均不可修改。</p>
                    </div>
                    <div v-else-if="modelSource === 2">
                        <p>该固件已有独立物模型配置，不再跟随产品变更。</p>
                        <p v-if="!disabled" style="margin-top: 4px; color: #909399; font-size: 12px;">
                            修改后保存将更新当前独立配置。
                        </p>
                    </div>
                    <div v-else>
                        <p>该固件当前跟随产品物模型，产品变更后自动生效。</p>
                        <p v-if="!disabled" style="margin-top: 4px; color: #909399; font-size: 12px;">
                            保存固件级配置后，将脱离产品继承，不再跟随变更。
                        </p>
                    </div>
                </template>
            </a-alert>
        </a-card>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    overview: { type: Object, default: () => ({}) },
    isPlatform: { type: Boolean, default: false },
    modelSource: { type: Number, default: 1 },
    isDerivedProduct: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
})

const productItems = computed(() => [
    { key: 'productName', label: '产品名称', content: props.overview.productName || '—' },
    { key: 'productId', label: '产品ID', content: props.overview.productId || '—' },
    { key: 'productModel', label: '产品型号', content: props.overview.productModel || '—' },
    { key: 'categoryName', label: '产品类目', content: props.overview.categoryName || '—' },
])

const firmwareItems = computed(() => [
    { key: 'firmwareName', label: '固件名称', content: props.overview.firmwareName || '—' },
    { key: 'firmwareVersion', label: '固件版本', content: props.overview.firmwareVersion || '—' },
    { key: 'modelVersion', label: '物模型版本', content: '' },
    { key: 'firmwareType', label: '固件类型', content: '' },
    { key: 'firmwareStatus', label: '固件状态', content: '' },
])

const companyItems = computed(() => [
    { key: 'companyName', label: '企业名称', content: props.overview.companyName || '—' },
    { key: 'companyId', label: '企业ID', content: props.overview.companyId || '—' },
])
</script>
