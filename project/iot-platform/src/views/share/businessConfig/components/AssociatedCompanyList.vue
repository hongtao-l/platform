<script setup>
import { CloseOutlined, DeleteOutlined, PlusOutlined, SettingOutlined } from '@antdv-next/icons'

import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { getRuleCompanyList, addRuleCompany, deleteRuleCompany, getAvailableCompaniesForRule } from '@/api/share/businessRule.js'

const { message, modal } = App.useApp()

const props = defineProps({
    ruleId: { type: Number, required: true },
    // 平台管理账号所选企业；企业账号为空
    companyId: { type: String, default: '' },
    readonly: { type: Boolean, default: false },
})

const loading = ref(false)
const companyList = ref([])
const addDialogShow = ref(false)
const addSubmitting = ref(false)
const treeData = ref([])
const selectedValues = ref([])

const columns = [
    { key: 'companyName', title: '企业名称', dataIndex: 'companyName', width: 160 },
    { key: 'companyId', title: '企业ID', dataIndex: 'companyId', width: 160 },
    { key: 'createdAt', title: '关联时间', width: 180 },
    { key: 'action', title: '操作', width: 100, align: 'center' },
]

async function loadData() {
    loading.value = true
    try {
        const res = await getRuleCompanyList(props.ruleId)
        if (res.code === 0) companyList.value = res.data?.list || []
    } finally {
        loading.value = false
    }
}

async function openAddDialog() {
    selectedValues.value = []
    addDialogShow.value = true
    try {
        const res = await getAvailableCompaniesForRule(props.companyId || undefined)
        if (res.code === 0) {
            const data = res.data
            const tree = []

            // 合作企业（companyType=1）
            if (data.partnerCompanies?.length) {
                tree.push({
                    title: '合作企业',
                    value: '__partner__',
                    disabled: true,
                    children: data.partnerCompanies.map(c => ({
                        title: `${c.companyName}${c.tag ? ' (' + c.tag + ')' : ''}`,
                        value: `1:${c.companyId}`,
                        companyType: 1,
                        companyId: c.companyId,
                        companyName: c.companyName,
                        tag: c.tag || '',
                    })),
                })
            }

            // 下级企业（companyType=2）
            if (data.subCompanies?.length) {
                tree.push({
                    title: '下级企业',
                    value: '__sub__',
                    disabled: true,
                    children: data.subCompanies.map(c => ({
                        title: c.companyName,
                        value: `2:${c.companyId}`,
                        companyType: 2,
                        companyId: c.companyId,
                        companyName: c.companyName,
                        tag: '',
                    })),
                })
            }

            treeData.value = tree
        }
    } catch { /* ignore */ }
}

async function onAddCompany() {
    if (!selectedValues.value.length) {
        message.warning('请选择企业')
        return
    }

    addSubmitting.value = true
    try {
        // 从树数据中提取选中的企业信息
        const companies = []
        const flatNodes = []
        for (const group of treeData.value) {
            if (group.children) {
                for (const child of group.children) {
                    flatNodes.push(child)
                }
            }
        }

        for (const val of selectedValues.value) {
            // tree-check-strictly 开启后 v-model 值为 labelInValue 对象，取 .value
            const rawVal = val && typeof val === 'object' ? val.value : val
            const node = flatNodes.find(n => n.value === rawVal)
            if (node) {
                companies.push({
                    companyType: node.companyType,
                    companyId: node.companyId,
                    companyName: node.companyName,
                })
            }
        }

        const res = await addRuleCompany({
            ruleId: props.ruleId,
            companyId: props.companyId || undefined,
            companies,
        })
        if (res.code === 0) {
            message.success(`成功添加 ${companies.length} 个企业`)
            addDialogShow.value = false
            await loadData()
        }
    } finally {
        addSubmitting.value = false
    }
}

function onRemove(row) {
    modal.confirm({
        title: '移除确认',
        content: '移出后将回到默认规则',
        okText: '确定',
        cancelText: '取消',
        onOk: async () => {
            const res = await deleteRuleCompany(row.id, props.companyId)
            if (res.code === 0) {
                message.success('移除成功')
                await loadData()
            }
        },
    })
}

watch(() => props.ruleId, loadData, { immediate: true })
</script>

<template>
    <a-spin :spinning="loading">
        <div class="flex items-center justify-between mb-12">
            <span class="text-14 text-gray-500">将企业关联到当前规则，一个企业只能关联一条规则</span>
            <a-button v-if="!readonly" size="small" type="primary" @click="openAddDialog"><template #icon><PlusOutlined /></template>添加企业</a-button>
        </div>

        <a-table :data-source="companyList" :columns="columns" bordered row-key="id" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">
                    {{ record.createdAt ? new Date(record.createdAt * 1000).toLocaleString() : '-' }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button v-if="!readonly" type="link" danger size="small" @click="onRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
                </template>
            </template>
            <template #emptyText>
                <a-empty description="暂未关联企业" />
            </template>
        </a-table>

        <!-- 添加企业弹窗 -->
        <a-modal v-model:open="addDialogShow" title="添加企业" :width="560" :closable="false" destroy-on-hidden>
            <a-form :label-col="{ flex: '80px' }">
                <a-form-item label="选择企业">
                    <a-tree-select
                        v-model:value="selectedValues"
                        :tree-data="treeData"
                        multiple
                        tree-check-strictly
                        placeholder="请选择要关联的企业"
                        show-search
                        style="width: 100%"
                        tree-default-expand-all
                    />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-space size="small">
                    <a-button @click="addDialogShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="addSubmitting" @click="onAddCompany">
                        <template #icon><SettingOutlined /></template>确定（已选 {{ selectedValues.length }} 个）
                    </a-button>
                </a-space>
            </template>
        </a-modal>
    </a-spin>
</template>
