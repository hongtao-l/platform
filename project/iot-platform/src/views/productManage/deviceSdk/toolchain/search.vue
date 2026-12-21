<template>
    <a-form :model="form" layout="inline">
        <a-form-item v-if="isPlatform" name="companyId">
            <companySelect v-model="form.companyId" :search-width="260" />
        </a-form-item>
        <a-form-item name="keywordType">
            <a-space-compact style="width: 100%">
                <a-select v-model:value="form.keywordType" style="width: 100px" :options="keywordTypeOptions" />
                <a-input v-model:value="form.keyword" allow-clear style="width: 200px" :placeholder="keywordPlaceholder"
                    @press-enter="search" />
            </a-space-compact>
        </a-form-item>
        <a-form-item name="status">
            <a-select v-model:value="form.status" allow-clear placeholder="状态" style="width: 140px"
                :options="statusOptions" />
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
import { computed, reactive } from 'vue';
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons';
import { useAppStore } from '@/stores/app';
import companySelect from '@/components/searchSelect/companySelect.vue';

const emit = defineEmits(['search']);
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const keywordTypeOptions = [
    { value: 'name', label: '名称' },
    { value: 'id', label: '流水号' },
];
const statusOptions = [
    { value: 1, label: '上传OSS中' },
    { value: 2, label: '上传OSS失败' },
    { value: 3, label: '上传运维系统中' },
    { value: 4, label: '上传运维系统失败' },
    { value: 10, label: '可用' },
];

const form = reactive({
    keywordType: 'name',
    keyword: '',
    status: undefined,
    companyId: '',
});

const keywordPlaceholder = computed(() =>
    form.keywordType === 'id' ? '请输入编译链流水号' : '请输入编译链名称'
);

function search() {
    emit('search', {
        keyword: form.keyword,
        keywordType: form.keywordType,
        status: form.status,
        companyId: form.companyId,
    });
}

function reset() {
    form.keywordType = 'name';
    form.keyword = '';
    form.status = undefined;
    form.companyId = '';
    search();
}
</script>
