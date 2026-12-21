<template>
    <div>
        <a-form-item name="SupportNetAccessMode" label="联网方式" :rules="rules.SupportNetAccessMode">
            <a-checkbox-group v-model:value="form.SupportNetAccessMode"
                :options="[
                    { label: '有线', value: 1 },
                    { label: 'WIFI', value: 2 },
                    { label: '移动网络', value: 8 },
                ]" />
        </a-form-item>
        <a-form-item :label-col="{ flex: '180px' }"  name="DualFrequencyAbility" label="是否支持双频路由器(5Ghz)" :rules="rules.DualFrequencyAbility"
            v-if="showIsSupport5GWifi">
            <a-radio-group v-model:value="form.DualFrequencyAbility"
                :options="[
                    { label: '否', value: 0 },
                    { label: '是', value: 1 },
                ]" />
        </a-form-item>
        <a-form-item name="SupportConfigNetMode" label="配网方式" :rules="rules.SupportConfigNetMode"
          >
            <a-checkbox-group v-model:value="form.SupportConfigNetMode"
                :options="[
                    { label: 'AP', value: 1 },
                    { label: '声音', value: 2 },
                    { label: 'smartlink', value: 4 },
                    { label: '摄像机识别二维码添加', value: 8 },
                    { label: '局域网', value: 16 },
                    { label: 'APP扫码添加', value: 32 },
                    { label: '蓝牙添加', value: 256 },
                ]" />
        </a-form-item>
        <a-form-item name="PriorConfigNetMode" label="默认配网方式" :rules="rules.PriorConfigNetMode"
            v-if="showPriorityNetworkConfigWay">
            <a-select v-model:value="priorConfigNetModeProxy" style="width: 200px;"
                :options="form.SupportConfigNetMode.map(item => ({ value: item, label: SupportConfigNetMode[item] }))" />
        </a-form-item>
        <a-form-item :label-col="{ flex: '180px' }"  name="isSupportHotspotPasswordSet" label="热点是否支持设置密码" :rules="rules.isSupportHotspotPasswordSet"
            v-if="showIsSupport5GWifi">
            <a-radio-group v-model:value="form.isSupportHotspotPasswordSet"
                :options="[
                    { label: '否', value: 0 },
                    { label: '是', value: 1 },
                ]" />
        </a-form-item>
    </div>
</template>


<script setup>
import { computed, watchEffect } from 'vue';
const SupportConfigNetMode = {
    1: "AP",
    2: "声音",
    4: "smartlink",
    8: "摄像机识别二维码添加",
    16: "局域网",
    32: "APP扫码添加",
    256: "蓝牙添加",
}
const form = defineModel("form", {
    default: () => ({
        SupportNetAccessMode: [],
        DualFrequencyAbility: 0,
        SupportConfigNetMode: [],
        isSupportHotspotPasswordSet: 0,
        PriorConfigNetMode: null
    })
});
const rules = {
    // SupportNetAccessMode: { required: true, message: "请选择联网方式" },
    // DualFrequencyAbility: { required: true, message: "请选择是否支持5Ghz-WIFI" },
    // SupportConfigNetMode: { required: true, message: "请选择配网方式" },
    // PriorConfigNetMode: { required: true, message: "请选择默认配网方式" },
    // isSupportHotspotPasswordSet: { required: true, message: "请选择热点是否支持设置密码" },
}

const showPriorityNetworkConfigWay = computed(e => form.value.SupportConfigNetMode.length>0)
const showIsSupport5GWifi = computed(e => form.value.SupportNetAccessMode.includes(2))

// 归一化 PriorConfigNetMode 类型，解决 string/number 回显不匹配问题
const priorConfigNetModeProxy = computed({
    get() {
        const val = form.value.PriorConfigNetMode;
        return val === null || val === '' ? null : Number(val);
    },
    set(val) {
        form.value.PriorConfigNetMode = val === null || val === '' ? null : Number(val);
    }
});

/* ================= 依赖清理逻辑（watchEffect 统一处理） =================
 * 1. 取消所有联网方式 -> 清空配网方式 / 默认配网方式 / 5G 能力
 * 2. 移除 WIFI(1) -> 关闭 5G、剔除依赖 WIFI 的配网方式
 * 3. 默认配网方式不在当前集合 -> 置空
 * 4. 不包含 AP(1) 时若默认方式为 1 -> 置空
 */
const wifiRelatedConfigModes = [1, 2, 4, 8, 256]; // 可按业务调整

watchEffect(() => {
    // const accessModes = form.value.SupportNetAccessMode;
    // const configModes = form.value.SupportConfigNetMode;

    // if (!Array.isArray(accessModes) || !Array.isArray(configModes)) return;

    // // 情况 1：全部取消
    // if (accessModes.length === 0) {
    //     if (configModes.length > 0) form.value.SupportConfigNetMode = [];
    //     if (form.value.PriorConfigNetMode !== null) form.value.PriorConfigNetMode = null;
    //     if (form.value.DualFrequencyAbility !== 0) form.value.DualFrequencyAbility = 0;
    //     return; // 直接返回，避免下面逻辑再次处理
    // }

    // const hasWifi = accessModes.includes(1);
    // if (!hasWifi) {
    //     // 关闭 5G 能力
    //     if (form.value.DualFrequencyAbility !== 0) form.value.DualFrequencyAbility = 0;
    //     // 过滤掉依赖 WIFI 的配网方式
    //     let filtered = configModes.filter(m => !wifiRelatedConfigModes.includes(m));
    //     if (filtered.length !== configModes.length) {
    //         form.value.SupportConfigNetMode = filtered;
    //     }
    // }

    // // 默认方式必须有效
    // if (!configModes.includes(form.value.PriorConfigNetMode)) {
    //     if (form.value.PriorConfigNetMode !== null) form.value.PriorConfigNetMode = null;
    // }

    // // 不再包含 AP 但默认方式仍是 AP -> 清空
    // if (!configModes.includes(1) && form.value.PriorConfigNetMode === 1) {
    //     form.value.PriorConfigNetMode = null;
    // }
});

</script>

<style lang="scss" scoped></style>
