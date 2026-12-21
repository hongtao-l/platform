<!-- 交互控制详情卡片 -->
<script setup>
const props = defineProps({
    interactionData: {
        type: Object,
        default: () => ({
            voiceAssistantCount: 0,
        })
    }
})
</script>

<template>
    <a-card>
        <h3 class="mb-16 text-16 font-medium">交互控制详情</h3>
        <div class="flex gap-16">
            <!-- 语音助手 -->
            <div class="interaction-item">
                <div class="interaction-label">语音助手</div>
                <div class="interaction-count">
                    <span class="num">{{ interactionData.voiceAssistantCount ?? 0 }}</span> 个语音助手
                </div>
                <div class="mt-8 text-gray-400 text-12">详情见下方列表</div>
            </div>
        </div>
    </a-card>
</template>

<style scoped>
.interaction-item {
    width: 33.333%;
    padding: 16px;
    background: #f9fafb;
    border-radius: 8px;
    border: 1px solid #ebeef5;
    display: flex;
    flex-direction: column;
}
.interaction-label {
    font-size: 13px;
    color: #909399;
    margin-bottom: 8px;
}
.interaction-count {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}
.num {
    color: #409eff;
}
</style>
