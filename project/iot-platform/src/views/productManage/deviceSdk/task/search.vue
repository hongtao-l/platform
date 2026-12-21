<template>
    <a-form :model="form" layout="inline">
        <a-form-item v-if="isPlatform" name="companyId">
            <companySelect v-model="form.companyId" :search-width="240" @change="handleCompanyChange" />
        </a-form-item>
        <a-form-item name="toolchainId">
            <a-select v-model:value="form.toolchainId" allow-clear placeholder="编译链" style="width: 200px"
                :options="toolchainOptions" :loading="toolchainLoading" />
        </a-form-item>
        <a-form-item name="status">
            <a-select v-model:value="form.status" allow-clear placeholder="状态" style="width: 140px"
                :options="statusOptions" />
        </a-form-item>
        <a-form-item name="createdAt">
            <a-range-picker v-model:value="form.createdAt" value-format="X" format="YYYY-MM-DD"
                :placeholder="['开始时间', '结束时间']" />
        </a-form-item>
        <a-form-item>
            <a-space>
                <a-button type="primary" @click="search">
                    <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button @click="reset">
                    <template #icon><ReloadOutlined /></template>重置
                </a-button>
            </a-space>
        </a-form-item>
    </a-form>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons';
import { useAppStore } from '@/stores/app';
import { getToolchainListAPI } from '@/api/productManage/deviceSdk.js';
import companySelect from '@/components/searchSelect/companySelect.vue';
import { getEndTimeStamp } from '@/utils/index.js';
import { TASK_STATUS_MAP } from '../constants.js';

const emit = defineEmits(['search']);
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const statusOptions = Object.entries(TASK_STATUS_MAP).map(([value, v]) => ({
    value: Number(value),
    label: v.label,
}));

const form = reactive({
    companyId: '',
    toolchainId: undefined,
    status: undefined,
    createdAt: undefined,
});

const toolchainOptions = ref([]);
const toolchainLoading = ref(false);

async function loadToolchains(companyId) {
    toolchainLoading.value = true;
    try {
        const res = await getToolchainListAPI({ companyId, page: 1, pageSize: 1000 });
        if (res.code === 0) {
            toolchainOptions.value = (res.data?.list || []).map((t) => ({ value: t.id, label: t.name }));
        }
    } finally {
        toolchainLoading.value = false;
    }
}

function handleCompanyChange() {
    form.toolchainId = undefined;
    loadToolchains(form.companyId);
}

function search() {
    emit('search', {
        companyId: form.companyId,
        toolchainId: form.toolchainId,
        status: form.status,
        startTime: form.createdAt?.[0] ? Number(form.createdAt[0]) : undefined,
        endTime: form.createdAt?.[1] ? getEndTimeStamp(Number(form.createdAt[1])) : undefined,
    });
}

function reset() {
    form.companyId = '';
    form.toolchainId = undefined;
    form.status = undefined;
    form.createdAt = undefined;
    loadToolchains('');
    search();
}

onMounted(() => loadToolchains(''));
</script>
