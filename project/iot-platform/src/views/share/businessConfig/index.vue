<script setup>
import { ref, computed } from 'vue'
import BusinessRulePanel from './components/BusinessRulePanel.vue'
import RuleDetailCard from './components/RuleDetailCard.vue'
import AssociatedCompanyList from './components/AssociatedCompanyList.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)
const scopeCompanyId = ref('')

const activeRuleId = ref(null)
const detailRefreshKey = ref(0)

function onRuleChange(ruleId) {
    activeRuleId.value = ruleId
    detailRefreshKey.value++
}

function onRuleUpdated() {
    detailRefreshKey.value++
}
</script>

<template>
    <hmContainer>
        <a-card variant="borderless" :styles="{ body: { padding: '20px' } }">
            <!-- 平台账号：企业作用域 -->
            <div v-if="isPlatform" class="mb-16">
                <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="businessRule" type="profit"
                    placeholder="请选择企业查看底价手续费规则" />
            </div>

            <!-- 平台账号未选择企业时不展示规则内容 -->
            <a-empty v-if="isPlatform && !scopeCompanyId" description="请先选择企业" />
            <div v-else class="layout-wrap">
                <!-- 左侧：商务规则列表 -->
                <BusinessRulePanel v-model="activeRuleId" :company-id="isPlatform ? scopeCompanyId : ''"
                    @change="onRuleChange" />

                <!-- 右侧：上下结构 -->
                <div class="right-panel" v-if="activeRuleId">
                    <a-alert
                        type="info"
                        :closable="false"
                        show-icon
                        class="mb-12"
                        title="订单收益优先扣除套餐服务底价（若设折扣则按底价×折扣扣减），再扣除支付通道手续费，剩余金额按分润比例分配。修改仅对未来账单生效。"
                    />

                    <!-- 右上：规则详情 Card（文本展示 + 编辑 Modal） -->
                    <RuleDetailCard :rule-id="activeRuleId" :company-id="isPlatform ? scopeCompanyId : ''"
                        :key="'detail-' + detailRefreshKey" @updated="onRuleUpdated" />

                    <!-- 右下：关联企业（flex:1 撑满剩余空间） -->
                    <div class="company-section">
                        <AssociatedCompanyList :rule-id="activeRuleId" :company-id="isPlatform ? scopeCompanyId : ''"
                            :key="'company-' + detailRefreshKey" />
                    </div>
                </div>
                <a-empty v-else description="请选择一个商务规则" class="flex-1" />
            </div>
        </a-card>
    </hmContainer>
</template>

<style scoped>
.layout-wrap {
    display: flex;
    min-height: 500px;
}

.right-panel {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.company-section {
    flex: 1;
    min-height: 0;
    margin-top: 16px;
    overflow: auto;
}
</style>
