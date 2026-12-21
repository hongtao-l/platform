<!-- 产品详情右侧信息栏：展示产品图片和关键信息 -->
<script setup>
import { computed } from 'vue'
import { PictureOutlined } from '@antdv-next/icons'

const props = defineProps({
    product: { type: Object, default: () => ({}) }
})

// 授权单价（分转元）
const licensePriceText = computed(() => {
    if (props.product.licensePrice != null && props.product.licensePrice !== undefined) {
        return `¥ ${(props.product.licensePrice / 100).toFixed(2)}`
    }
    return '-'
})

// 区域限制类型
const countryAuthTypeText = computed(() => {
    const t = props.product.countryAuthType
    if (t === 1) return '白名单'
    if (t === 2) return '黑名单'
    return '不限制'
})

// 国家名称列表
const countryNames = computed(() => {
    return props.product.countryNameList || []
})

// 格式化时间戳
function formatTime(ts) {
    if (!ts) return '-'
    const d = new Date(ts * 1000)
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
</script>

<template>
    <div class="side-panel">
        <!-- 产品图片 -->
        <div class="side-panel__image">
            <a-image
                v-if="product.picture"
                :src="product.picture"
                :preview="{ src: product.picture }"
                class="product-image"
            />
            <div v-else class="image-placeholder">
                <PictureOutlined :style="{ fontSize: '32px' }" />
                <span class="placeholder-text">暂无产品图</span>
            </div>
        </div>

        <!-- 信息列表 -->
        <div class="side-panel__info">
            <div class="info-item">
                <span class="info-label">产品型号</span>
                <span class="info-value">{{ product.productModel || '-' }}</span>
            </div>

            <div class="info-item">
                <span class="info-label">授权单价</span>
                <span class="info-value price">{{ licensePriceText }}</span>
            </div>

            <div class="info-item">
                <span class="info-label">免费授权数量</span>
                <span class="info-value">{{ product.freeLicenseCount ?? 0 }}</span>
            </div>

            <div class="info-item">
                <span class="info-label">生产授权数量</span>
                <span class="info-value">{{ product.availableLicenseCount ?? 0 }}</span>
            </div>

            <div class="info-item">
                <span class="info-label">设备使用区域</span>
                <div class="info-value">
                    <a-tag :color="product.countryAuthType === 1 ? 'success' : product.countryAuthType === 2 ? 'warning' : 'default'">
                        {{ countryAuthTypeText }}
                    </a-tag>
                    <div v-if="countryNames.length" class="country-list">
                        <a-tag
                            v-for="name in countryNames"
                            :key="name"
                            class="country-tag"
                        >{{ name }}</a-tag>
                    </div>
                </div>
            </div>

            <div class="info-item">
                <span class="info-label">时间节点</span>
                <div class="info-value time-info">
                    <div class="time-row">
                        <span class="time-dot created"></span>
                        <span>创建于：{{ formatTime(product.createdAt) }}</span>
                    </div>
                    <div class="time-row">
                        <span class="time-dot updated"></span>
                        <span>更新于：{{ formatTime(product.updatedAt) }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.side-panel {
    width: 280px;
    min-width: 280px;
    background: #fff;
    border-radius: 8px;
    border: 1px solid #ebeef5;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: fit-content;
    position: sticky;
    top: 16px;
}

.side-panel__image {
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: 6px;
    overflow: hidden;
    background: #f5f7fa;
    display: flex;
    align-items: center;
    justify-content: center;
}

.product-image {
    width: 100%;
    height: 100%;
}

.image-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    color: #c0c4cc;
}

.placeholder-text {
    font-size: 12px;
}

.side-panel__info {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.info-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.info-label {
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}

.info-value {
    font-size: 14px;
    color: #303133;
    line-height: 1.5;
}

.info-value.price {
    color: #f56c6c;
    font-weight: 600;
}

.country-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 6px;
}

.country-tag {
    margin: 0;
}

.time-info {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
}

.time-row {
    display: flex;
    align-items: center;
    gap: 6px;
}

.time-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
}

.time-dot.created {
    background-color: #67c23a;
}

.time-dot.updated {
    background-color: #e6a23c;
}
</style>
