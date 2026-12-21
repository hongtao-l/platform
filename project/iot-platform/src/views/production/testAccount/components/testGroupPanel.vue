<template>
    <div class="group-panel">
        <div class="group-panel-header">
            <span class="group-panel-title">产测分组</span>
            <a-button type="primary" size="small" @click="onAddGroup">
                <template #icon><PlusOutlined /></template>
                创建分组
            </a-button>
        </div>
        <!-- 平台：企业搜索 + 二级可折叠树 -->
        <template v-if="isPlatform">
            <a-input v-model:value="companyKeyword" placeholder="查询企业" allow-clear size="small" class="mb-8">
                <template #prefix>
                    <SearchOutlined />
                </template>
            </a-input>
            <a-spin :spinning="loading" class="tree-list">
                <div v-for="company in filteredCompanyTree" :key="company.companyId" class="company-node">
                    <div class="company-header" @click="toggleCompany(company.companyId)">
                        <CaretDownOutlined v-if="expandedSet.has(company.companyId)" class="mr-6" />
                        <CaretRightOutlined v-else class="mr-6" />
                        <span class="company-name">{{ company.companyName }}</span>
                        <span class="company-count">{{ company.groups.length }}个分组</span>
                    </div>
                    <template v-if="expandedSet.has(company.companyId)">
                        <div
                            v-for="group in company.groups"
                            :key="group.id"
                            class="group-item"
                            :class="{ active: modelValue === group.id }"
                            @click="selectGroup(group)"
                        >
                            <FolderOutlined class="mr-6" />
                            <span class="group-item-name">{{ group.name }}</span>
                            <a-tag v-if="group.isDefault == 1" color="warning" class="ml-4 flex-shrink-0">默认</a-tag>
                            <div v-if="group.isDefault != 1" class="group-item-actions">
                                <EditOutlined class="action-btn" @click.stop="onEditGroup(group, company)" />
                                <a-tooltip :title="group.accountCount > 0 ? '分组下存在产测账号不可删除!' : ''">
                                    <DeleteOutlined
                                        class="action-btn danger"
                                        :class="{ disabled: group.accountCount > 0 }"
                                        @click.stop="group.accountCount <= 0 && onDeleteGroup(group)"
                                    />
                                </a-tooltip>
                            </div>
                        </div>
                    </template>
                </div>
                <div v-if="filteredCompanyTree.length === 0 && !loading" class="empty-tip">暂无企业</div>
            </a-spin>
        </template>

        <!-- 企业：平铺分组列表 -->
        <template v-else>
            <a-spin :spinning="loading" class="group-list">
                <div
                    v-for="group in groupList"
                    :key="group.id"
                    class="group-item"
                    :class="{ active: modelValue === group.id }"
                    @click="selectGroup(group)"
                >
                    <FolderOutlined class="mr-6" />
                    <span class="group-item-name">{{ group.name }}</span>
                    <a-tag v-if="group.isDefault == 1" color="warning" class="ml-4 flex-shrink-0">默认</a-tag>
                    <!-- 默认分组不可编辑、不可删除 -->
                    <div v-if="group.isDefault != 1" class="group-item-actions">
                        <EditOutlined class="action-btn" @click.stop="onEditGroup(group)" />
                        <a-tooltip :title="group.accountCount > 0 ? '分组下存在产测账号不可删除!' : ''">
                            <DeleteOutlined
                                class="action-btn danger"
                                :class="{ disabled: group.accountCount > 0 }"
                                @click.stop="group.accountCount <= 0 && onDeleteGroup(group)"
                            />
                        </a-tooltip>
                    </div>
                </div>
            </a-spin>
        </template>

        <AddGroupDialog v-model:show="showGroupDialog" :edit-data="editGroupData" @success="onGroupSaved" />
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { FolderOutlined, EditOutlined, DeleteOutlined, PlusOutlined, SearchOutlined, CaretDownOutlined, CaretRightOutlined } from '@antdv-next/icons'
import AddGroupDialog from './addGroupDialog.vue'
import { getGroupListAllAPI, getProduceTestGroupPlatformTreeAPI, groupDeleteAPI } from '@/api/production/group.js'
import { useAppStore } from '@/stores/app.js'
import { useRoute } from 'vue-router'

const { message, modal } = App.useApp()
const props = defineProps({
    modelValue: { default: null }
})
const emit = defineEmits(['update:modelValue', 'change'])

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const route = useRoute()
const groupList = ref([])
const companyTree = ref([])
const companyKeyword = ref('')
const expandedSet = ref(new Set())
const loading = ref(false)
const showGroupDialog = ref(false)
const editGroupData = ref(null)

const filteredCompanyTree = computed(() => {
    const kw = companyKeyword.value.trim().toLowerCase()
    if (!kw) return companyTree.value
    return companyTree.value.filter(c => (c.companyName || '').toLowerCase().includes(kw))
})

async function loadGroups(keepActive = false) {
    loading.value = true
    try {
        if (isPlatform.value) {
            await loadPlatformTree()
        } else {
            await loadCompanyGroups(keepActive)
        }
    } finally {
        loading.value = false
    }
}

async function loadCompanyGroups(keepActive = false) {
    const result = await getGroupListAllAPI()
    if (result.code === 0) {
        groupList.value = result.data
        // 若不保留当前选中（初次加载），则自动选择
        if (!keepActive || !props.modelValue) {
            const preselect = route.query.groupId
                ? result.data.find(g => String(g.id) === String(route.query.groupId))
                : result.data.find(g => g.isDefault == 1) || result.data[0]
            if (preselect) {
                emit('update:modelValue', preselect.id)
                emit('change', preselect.id, preselect)
            }
        }
    }
}

async function loadPlatformTree() {
    const result = await getProduceTestGroupPlatformTreeAPI()
    if (result.code === 0) {
        companyTree.value = result.data?.list || []
        // 默认展开全部企业
        expandedSet.value = new Set(companyTree.value.map(c => c.companyId))
    }
}

function selectGroup(group) {
    emit('update:modelValue', group.id)
    emit('change', group.id, group)
}

function toggleCompany(companyId) {
    const next = new Set(expandedSet.value)
    if (next.has(companyId)) {
        next.delete(companyId)
    } else {
        next.add(companyId)
    }
    expandedSet.value = next
}

function onAddGroup() {
    editGroupData.value = null
    showGroupDialog.value = true
}

function onEditGroup(group, company) {
    editGroupData.value = { ...group }
    if (company) {
        editGroupData.value.companyId = company.companyId
        editGroupData.value.companyName = company.companyName
    }
    showGroupDialog.value = true
}

function onDeleteGroup(group) {
    modal.confirm({
        title: '删除确认',
        content: `你确定要删除分组【${group.name}】吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const wasActive = props.modelValue === group.id
            const res = await groupDeleteAPI(group.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (isPlatform.value) {
                    await loadPlatformTree()
                } else {
                    await loadCompanyGroups(true)
                }
                // 删除的是当前激活分组，则清空选中（平台默认空，企业切默认/第一个）
                if (wasActive) {
                    if (isPlatform.value) {
                        emit('update:modelValue', null)
                        emit('change', null, null)
                    } else {
                        const fallback = groupList.value.find(g => g.isDefault == 1) || groupList.value[0]
                        if (fallback) {
                            emit('update:modelValue', fallback.id)
                            emit('change', fallback.id, fallback)
                        }
                    }
                }
            }
        },
    })
}

async function onGroupSaved() {
    await loadGroups(true)
}

onMounted(() => loadGroups())
</script>

<style scoped>
.group-panel {
    width: 240px;
    flex-shrink: 0;
    border-right: 1px solid #e4e7ed;
    padding-right: 12px;
    margin-right: 16px;
}

.group-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f0f0;
    margin-bottom: 8px;
}

.group-panel-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

/* 固定高度可滚动 */
.group-list,
.tree-list {
    height: 560px;
    overflow-y: auto;
}

.company-node {
    margin-bottom: 2px;
}

.company-header {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s;
    font-size: 14px;
    font-weight: 500;
    color: #303133;
}

.company-header:hover {
    background: #f5f7fa;
}

.company-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.company-count {
    font-size: 12px;
    color: #909399;
    flex-shrink: 0;
}

.group-item {
    display: flex;
    align-items: center;
    padding: 8px 10px 8px 26px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s;
}

.group-item:hover {
    background: #f5f7fa;
}

.group-item.active {
    background: #fff6ec;
    color: #e6a23c;
}

.group-item-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
}

.group-item-actions {
    display: none;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
}

.group-item:hover .group-item-actions {
    display: flex;
}

.action-btn {
    cursor: pointer;
    font-size: 14px;
    color: #409eff;
    padding: 2px;
}

.action-btn.danger {
    color: #f56c6c;
}

.action-btn.disabled {
    color: #c0c4cc;
    cursor: not-allowed;
}

.empty-tip {
    padding: 24px 0;
    text-align: center;
    color: #909399;
    font-size: 13px;
}
</style>
