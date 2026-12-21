<template>
    <a-drawer v-model:open="visible" :title="isRecompile ? '再次编译' : '发起编译'" :size="600" destroy-on-hidden
        :mask="{ closable: false }">
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-divider orientation="left">基础信息</a-divider>
            <a-form-item v-if="isPlatform" label="所属企业" name="companyId">
                <companySelect v-model="form.companyId" @change="handleCompanyChange" />
            </a-form-item>
            <a-form-item label="编译链" name="toolchainId">
                <a-select v-model:value="form.toolchainId" placeholder="请选择编译链" :options="toolchainOptions"
                    :loading="toolchainLoading" :disabled="platformNoCompany" allow-clear show-search
                    :option-filter-prop="['label']" />
                <div v-if="!toolchainLoading && toolchainOptions.length === 0" class="field-tip">
                    暂无可用编译链，请先在「编译链管理」上传
                </div>
            </a-form-item>
            <a-form-item label="编译链内依赖库路径" name="toolchainLibPath">
                <a-input v-model:value="form.toolchainLibPath" placeholder="编译链内相对路径（选填）" allow-clear />
            </a-form-item>
            <a-form-item label="目标产品" name="productId">
                <a-select v-model:value="form.productId" placeholder="请选择目标产品" :options="productOptions"
                    :loading="productLoading" :disabled="platformNoCompany" allow-clear show-search
                    :option-filter-prop="['label']" @change="handleProductChange" />
            </a-form-item>
            <a-form-item label="IOT类目">
                <a-input :value="categoryName" disabled placeholder="随目标产品自动带出" />
            </a-form-item>
            <a-form-item label="SDK服务" name="sdkServiceId">
                <a-select v-model:value="form.sdkServiceId" placeholder="请选择SDK服务" :options="sdkOptions"
                    :loading="sdkLoading" :disabled="!form.productId" allow-clear show-search
                    :option-filter-prop="['label']" @change="handleServiceChange" />
                <div v-if="form.productId && !sdkLoading && sdkOptions.length === 0" class="field-tip">
                    该产品类目下暂无可用SDK服务
                </div>
            </a-form-item>
            <a-form-item label="SDK版本（TAG）" name="sdkTag">
                <a-select v-model:value="form.sdkTag" placeholder="请选择SDK版本" :options="tagOptions"
                    :loading="tagLoading" :disabled="!form.sdkServiceId" allow-clear show-search />
            </a-form-item>

            <a-divider orientation="left">SDK功能开关</a-divider>
            <a-form-item v-for="sw in switchConfig" :key="sw.key" :label="sw.label">
                <a-radio-group v-model:value="form[sw.key]" :options="onOffOptions" />
            </a-form-item>

            <a-divider orientation="left">编译选项</a-divider>
            <a-form-item label="静态/动态库编译">
                <a-radio-group v-model:value="form.buildLibType" :options="libTypeOptions" />
            </a-form-item>
            <a-form-item label="构建类型">
                <a-radio-group v-model:value="form.buildType" :options="buildTypeOptions" />
            </a-form-item>
            <a-alert type="info" show-icon
                message="适配层当前仅支持 Linux，系统自动传递 COS_OS=3，无需选择。" />
        </a-form>
        <template #footer>
            <a-space>
                <a-button @click="visible = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>提交
                </a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { App } from 'antdv-next';
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons';
import { computed, reactive, ref, watch } from 'vue';
import { useAppStore } from '@/stores/app';
import companySelect from '@/components/searchSelect/companySelect.vue';
import { getProductListAPI } from '@/api/productManage/product';
import {
    getToolchainListAPI, getSdkServiceOptionsAPI, getCompileTagListAPI, createCompileTaskAPI,
} from '@/api/productManage/deviceSdk.js';
import { defaultSwitches } from '../constants.js';

const props = defineProps({
    recompileRow: { type: Object, default: null },
});
const emit = defineEmits(['success']);
const { message } = App.useApp();
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const visible = defineModel({ type: Boolean, default: false });
const formRef = ref();
const submitting = ref(false);

const toolchainOptions = ref([]);
const toolchainLoading = ref(false);
const productOptions = ref([]);
const productLoading = ref(false);
const sdkOptions = ref([]);
const sdkLoading = ref(false);
const tagOptions = ref([]);
const tagLoading = ref(false);
const categoryName = ref('');

const onOffOptions = [
    { label: 'ON', value: 1 },
    { label: 'OFF', value: 0 },
];
const libTypeOptions = [
    { label: 'STATIC', value: 'STATIC' },
    { label: 'SHARED', value: 'SHARED' },
];
const buildTypeOptions = [
    { label: 'Release', value: 'Release' },
    { label: 'Debug', value: 'Debug' },
];
const switchConfig = [
    { key: 'enableMbedtls', label: 'MBEDTLS库编译开关' },
    { key: 'enableWebrtc', label: 'webrtc 开关' },
    { key: 'enableGb28181', label: '国标开关' },
    { key: 'enableOnvif', label: 'onvif 开关' },
    { key: 'enableRtsp', label: 'rtsp 开关' },
    { key: 'enableRf', label: 'RF 射频模块开关' },
];

const isRecompile = computed(() => !!props.recompileRow?.id);
const platformNoCompany = computed(() => isPlatform.value && !form.companyId);

const form = reactive({
    id: 0,
    companyId: '',
    toolchainId: undefined,
    toolchainLibPath: '',
    productId: undefined,
    sdkServiceId: undefined,
    sdkTag: undefined,
    buildLibType: 'STATIC',
    buildType: 'Release',
    ...defaultSwitches(),
});

const rules = {
    companyId: [{ required: true, message: '请选择所属企业', trigger: 'change' }],
    toolchainId: [{ required: true, message: '请选择编译链', trigger: 'change' }],
    productId: [{ required: true, message: '请选择目标产品', trigger: 'change' }],
    sdkServiceId: [{ required: true, message: '请选择SDK服务', trigger: 'change' }],
    sdkTag: [{ required: true, message: '请选择SDK版本', trigger: 'change' }],
};

async function loadToolchains(companyId) {
    toolchainLoading.value = true;
    try {
        const res = await getToolchainListAPI({ companyId, status: 10, page: 1, pageSize: 1000 });
        if (res.code === 0) {
            // 仅展示可用（status=10）编译链；是否可选由后端校验
            toolchainOptions.value = (res.data?.list || [])
                .filter((t) => t.status === 10)
                .map((t) => ({ value: t.id, label: `${t.name}（${t.serialNumber || t.id}）` }));
        }
    } finally {
        toolchainLoading.value = false;
    }
}

async function loadProducts(companyId) {
    productLoading.value = true;
    try {
        const res = await getProductListAPI(companyId || undefined);
        if (res.code === 0) {
            productOptions.value = (res.data || []).map((p) => ({
                value: p.productId,
                label: `${p.productName}（ID:${p.productId}）`,
                categoryId: p.categoryId,
                categoryName: p.categoryName,
            }));
        }
    } finally {
        productLoading.value = false;
    }
}

async function loadSdkOptions(categoryId) {
    sdkOptions.value = [];
    if (!categoryId) return;
    sdkLoading.value = true;
    try {
        const res = await getSdkServiceOptionsAPI({ categoryId });
        if (res.code === 0) {
            sdkOptions.value = (res.data?.list || []).map((s) => ({ value: s.id, label: s.serviceName }));
        }
    } finally {
        sdkLoading.value = false;
    }
}

async function loadTags(sdkServiceId, keepTag) {
    tagOptions.value = [];
    if (!sdkServiceId) return;
    tagLoading.value = true;
    try {
        const res = await getCompileTagListAPI({ sdkServiceId });
        if (res.code === 0) {
            const tags = res.data?.tags || [];
            tagOptions.value = tags.map((t) => ({ value: t, label: t }));
            if (keepTag && tags.includes(keepTag)) {
                form.sdkTag = keepTag;
            } else if (res.data?.latest) {
                form.sdkTag = res.data.latest;
            }
        } else {
            message.error(res.msg || 'TAG列表拉取失败，请重试');
        }
    } finally {
        tagLoading.value = false;
    }
}

function applyProductCategory(productId) {
    const p = productOptions.value.find((x) => x.value === productId);
    categoryName.value = p?.categoryName || '';
}

function handleCompanyChange() {
    form.toolchainId = undefined;
    form.productId = undefined;
    form.sdkServiceId = undefined;
    form.sdkTag = undefined;
    categoryName.value = '';
    const cid = form.companyId;
    loadToolchains(cid);
    loadProducts(cid);
}

function handleProductChange(productId) {
    form.sdkServiceId = undefined;
    form.sdkTag = undefined;
    applyProductCategory(productId);
    const p = productOptions.value.find((x) => x.value === productId);
    loadSdkOptions(p?.categoryId);
}

function handleServiceChange(sdkServiceId) {
    form.sdkTag = undefined;
    loadTags(sdkServiceId, null);
}

async function init() {
    // 重置
    Object.assign(form, {
        id: 0, companyId: '', toolchainId: undefined, toolchainLibPath: '', productId: undefined,
        sdkServiceId: undefined, sdkTag: undefined, buildLibType: 'STATIC', buildType: 'Release',
        ...defaultSwitches(),
    });
    categoryName.value = '';

    const row = props.recompileRow;
    if (row) {
        Object.assign(form, {
            id: row.id,
            companyId: isPlatform.value ? row.companyId : '',
            toolchainId: row.toolchainId,
            toolchainLibPath: row.toolchainLibPath || '',
            productId: row.productId,
            sdkServiceId: row.sdkServiceId,
            sdkTag: row.sdkTag,
            buildLibType: row.buildLibType || 'STATIC',
            buildType: row.buildType || 'Release',
            enableMbedtls: row.enableMbedtls ?? 0,
            enableWebrtc: row.enableWebrtc ?? 0,
            enableGb28181: row.enableGb28181 ?? 0,
            enableOnvif: row.enableOnvif ?? 0,
            enableRtsp: row.enableRtsp ?? 0,
            enableRf: row.enableRf ?? 0,
        });
        const cid = isPlatform.value ? row.companyId : '';
        await Promise.all([loadToolchains(cid), loadProducts(cid)]);
        applyProductCategory(row.productId);
        const p = productOptions.value.find((x) => x.value === row.productId);
        await loadSdkOptions(p?.categoryId);
        await loadTags(row.sdkServiceId, row.sdkTag);
    } else {
        await Promise.all([loadToolchains(''), loadProducts('')]);
    }
}

async function handleSubmit() {
    await formRef.value.validate();
    submitting.value = true;
    try {
        const res = await createCompileTaskAPI({
            id: form.id || 0,
            companyId: isPlatform.value ? form.companyId : undefined,
            toolchainId: form.toolchainId,
            toolchainLibPath: form.toolchainLibPath,
            productId: form.productId,
            sdkServiceId: form.sdkServiceId,
            sdkTag: form.sdkTag,
            enableMbedtls: form.enableMbedtls,
            enableWebrtc: form.enableWebrtc,
            enableGb28181: form.enableGb28181,
            enableOnvif: form.enableOnvif,
            enableRtsp: form.enableRtsp,
            enableRf: form.enableRf,
            buildLibType: form.buildLibType,
            buildType: form.buildType,
        });
        if (res.code === 0) {
            message.success('已提交运维平台构建，构建完成后可下载产物');
            visible.value = false;
            emit('success');
        }
    } finally {
        submitting.value = false;
    }
}

watch(visible, (val) => {
    if (val) init();
});
</script>

<style scoped lang="scss">
.field-tip {
    font-size: 12px;
    color: #ff4d4f;
    margin-top: 4px;
}
</style>
