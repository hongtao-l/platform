<script setup>
import { computed, ref, watch } from 'vue'
import { unitLabel } from '../constants.js'

/**
 * 活动页模版效果预览：按竖屏手机比例还原素材映射
 * 背景图与宣传页图至少一张，按钮图必传：
 *  - 只有背景图：背景图铺满整屏
 *  - 只有宣传页图：该图铺满整屏（多张轮播）
 *  - 两者都有：背景图铺满整屏，宣传页图居中（多张轮播）
 *  - 按钮图居底部（历史数据缺失时展示占位）
 * 编辑页传 form.assets 对象，列表页传行数据的 assets JSON 字符串，组件内部统一解析
 */
const open = defineModel('open', { default: false })

const props = defineProps({
    assets: { type: [Object, String], default: () => ({}) },
})

// 宣传页图可能是单图字符串（历史数据），也可能是多图数组
function promoToArray(v) {
    if (Array.isArray(v)) return v.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim())
    if (typeof v === 'string' && v.trim()) return [v.trim()]
    return []
}

// 兼容旧键名：bg/backdrop、promo/icon、btn/floatBtn
function parse(raw) {
    let obj = raw
    if (typeof raw === 'string') {
        try {
            obj = JSON.parse(raw)
        } catch {
            obj = {}
        }
    }
    if (!obj || typeof obj !== 'object') return {}
    const out = {}
    Object.keys(obj).forEach((u) => {
        const a = obj[u] || {}
        out[u] = {
            bg: a.bg || a.backdrop || '',
            promo: promoToArray(a.promo ?? a.icon),
            btn: a.btn || a.floatBtn || '',
        }
    })
    return out
}

const normalized = computed(() => parse(props.assets))

// domestic / overseas 固定在前，国家单元保持配置顺序
const unitKeys = computed(() => {
    const keys = Object.keys(normalized.value)
    const head = ['domestic', 'overseas'].filter((k) => keys.includes(k))
    return [...head, ...keys.filter((k) => !head.includes(k))]
})

const currentUnit = ref('')

const currentAsset = computed(() => normalized.value[currentUnit.value] || { bg: '', promo: [], btn: '' })

const hasBg = computed(() => !!currentAsset.value.bg)

// 没有背景图时，宣传页图顶替整屏底图
const promoFullscreen = computed(() => !hasBg.value && currentAsset.value.promo.length > 0)

// 整屏底图：背景图优先，其次宣传页图首张
const screenImage = computed(() => (hasBg.value ? currentAsset.value.bg : currentAsset.value.promo[0] || ''))

// 有背景图且配了宣传页图时，宣传页图在中间叠加展示
const showPromoInCenter = computed(() => hasBg.value && currentAsset.value.promo.length > 0)

watch([open, unitKeys], () => {
    if (!unitKeys.value.length) {
        currentUnit.value = ''
        return
    }
    if (!unitKeys.value.includes(currentUnit.value)) currentUnit.value = unitKeys.value[0]
}, { immediate: true })
</script>

<template>
    <a-modal v-model:open="open" title="效果预览" :width="480" :footer="null" destroy-on-close>
        <div class="pv-tabs">
            <button v-for="u in unitKeys" :key="u" type="button" class="pill" :class="{ on: currentUnit === u }"
                @click="currentUnit = u">{{ unitLabel(u) }}</button>
            <span v-if="!unitKeys.length" class="pv-empty">该模版还没有配置任何投放单元的素材</span>
        </div>
        <div class="pv-stage">
            <div class="pv-phone">
                <div class="pv-screen">
                    <!-- 整屏宣传页图（没有背景图时）：多张轮播，单张静态 -->
                    <a-carousel v-if="promoFullscreen && currentAsset.promo.length > 1" dots class="pv-full-swipe">
                        <div v-for="(u, i) in currentAsset.promo" :key="i" class="pv-full-slide"
                            :style="{ backgroundImage: `url(${u})` }" />
                    </a-carousel>
                    <div v-else-if="screenImage" class="pv-full-slide pv-full-static"
                        :style="{ backgroundImage: `url(${screenImage})` }" />

                    <div class="pv-content">
                        <div v-if="showPromoInCenter" class="pv-promo">
                            <a-carousel v-if="currentAsset.promo.length > 1" dots class="pv-promo-swipe">
                                <img v-for="(u, i) in currentAsset.promo" :key="i" :src="u" alt="宣传页图" />
                            </a-carousel>
                            <img v-else :src="currentAsset.promo[0]" alt="宣传页图" />
                        </div>
                        <div v-else-if="!screenImage" class="pv-promo">
                            <span class="pv-ph">背景图 / 宣传页图</span>
                        </div>
                        <div v-else class="pv-promo"></div>

                        <div class="pv-btn">
                            <img v-if="currentAsset.btn" :src="currentAsset.btn" alt="按钮图" />
                            <span v-else class="pv-ph">按钮图</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="pv-tip">
            按竖屏手机比例预览：只有背景图时整屏铺满；只有宣传页图时该图铺满整屏；两者都有时背景图铺满、宣传页图居中（多张轮播）；按钮图居底部
        </div>
    </a-modal>
</template>

<style scoped>
.pv-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 10px;
}

.pill {
    border: 1px solid #e4e7ed;
    background: #fff;
    border-radius: 12px;
    padding: 0 10px;
    height: 24px;
    line-height: 22px;
    font-size: 12px;
    color: #606266;
    cursor: pointer;
}

.pill.on {
    border-color: #409eff;
    color: #409eff;
    background: #ecf5ff;
}

.pv-empty {
    color: #909399;
    font-size: 12px;
}

.pv-stage {
    display: flex;
    justify-content: center;
    padding: 8px 0 12px;
}

.pv-phone {
    width: 268px;
    height: 480px;
    border-radius: 22px;
    border: 8px solid #2b2f36;
    background: #14161a;
    overflow: hidden;
}

.pv-screen {
    position: relative;
    width: 100%;
    height: 100%;
    background: #1f2329;
    overflow: hidden;
}

/* 整屏底图：背景图或（无背景图时的）宣传页图 */
.pv-full-slide {
    width: 100%;
    height: 100%;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
}

.pv-full-static {
    position: absolute;
    inset: 0;
}

/* 整屏轮播：铺满手机屏幕，每屏一张图 */
.pv-full-swipe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}

.pv-full-swipe :deep(.slick-slider),
.pv-full-swipe :deep(.slick-list),
.pv-full-swipe :deep(.slick-track),
.pv-full-swipe :deep(.slick-slide),
.pv-full-swipe :deep(.slick-slide > div) {
    height: 100%;
}

/* 内容层：顶部留白 / 中部宣传页图 / 底部按钮图 */
.pv-content {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    padding: 40px 18px 32px;
    box-sizing: border-box;
}

.pv-promo {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
}

.pv-promo img {
    max-width: 100%;
    max-height: 300px;
    object-fit: contain;
    border-radius: 8px;
}

/* 宣传页图多张时的轮播容器：占满父级宽度并让每张图居中 */
.pv-promo-swipe {
    width: 100%;
}

.pv-promo-swipe :deep(.slick-slide) {
    display: flex;
    align-items: center;
    justify-content: center;
}

.pv-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    padding-bottom: 8px;
}

.pv-btn img {
    max-width: 200px;
    max-height: 64px;
    object-fit: contain;
}

.pv-ph {
    color: rgba(255, 255, 255, 0.55);
    font-size: 12px;
    border: 1px dashed rgba(255, 255, 255, 0.35);
    border-radius: 6px;
    padding: 10px 16px;
}

.pv-tip {
    text-align: center;
    color: #909399;
    font-size: 12px;
}
</style>
