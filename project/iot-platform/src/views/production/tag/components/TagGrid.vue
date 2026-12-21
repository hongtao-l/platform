<template>
    <div>
        <a-upload v-model:file-list="uploadFileList" :custom-request="handleUploadRequest" :show-upload-list="false" accept=".label">
            <a-button type="primary">
                <template #icon><UploadOutlined /></template>
                导入标签
            </a-button>
        </a-upload>
        <div class="tag-grid" v-if="labeltemplate.length">
            <div v-for="item in labeltemplate" :key="item.id" class="masterplate">
                <a-image :src="getImageUrl(item)" alt="标签预览" class="tag" />
                <div class="tag-btn">
                    <div class="tag-btnName">{{ item.name }}</div>
                    <div class="tag-btnTag">
                        <div class="tag-action" @click.stop="setName(item)">
                            <EditOutlined class="action-icon" />
                        </div>
                        <div class="tag-action" @click.stop="download(item)">
                            <DownloadOutlined class="action-icon" />
                        </div>
                        <div class="tag-action" @click.stop="handleDelete(item)">
                            <DeleteOutlined class="action-icon" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <a-empty v-else description="暂无标签" />
        <a-pagination
            class="mt-12"
            :current="page"
            :page-size="pageSize"
            :total="total"
            show-size-changer
            :show-total="(t) => `共${t}条记录`"
            @change="handlePageChange"
            @show-size-change="handleSizeChange"
        />
        <!-- 编辑标签名称弹窗 -->
        <a-modal v-model:open="showNameDialog" title="编辑标签名称" :width="400" destroy-on-hidden
            @ok="handleNameSave">
            <a-input v-model:value="editName" placeholder="请输入标签名称" @keyup.enter="handleNameSave" />
        </a-modal>
    </div>
</template>
<script setup>
import { ref, onMounted, watch } from "vue";
import { App } from "antdv-next";
import { EditOutlined, DownloadOutlined, DeleteOutlined, UploadOutlined } from "@antdv-next/icons";
import { getLabeltemplate, deleteTag, editTag, uploadTag } from "@/api/tag.js";

const props = defineProps({
    // 目标企业ID，平台用户查看指定企业标签时传入；企业用户留空
    companyId: { type: String, default: "" }
});

const { message, modal } = App.useApp()
const labeltemplate = ref([]);
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 每次上传后清空文件列表，保证同一文件可重复选择上传
const uploadFileList = ref([]);

// 自定义上传方法（skill：customRequest 需解构 onSuccess/onError 闭环上传状态；原始文件在 originFileObj）
const handleUploadRequest = async ({ file, onSuccess, onError }) => {
    try {
        const res = await uploadTag(file.originFileObj || file, props.companyId || undefined);
        if (res.code === 0) {
            message.success('导入成功');
            uploadFileList.value = [];
            onSuccess?.({ code: 0 });
            await getTagTemplate();
        } else {
            throw new Error(res.message || '导入失败');
        }
    } catch (error) {
        message.error('上传失败，请重试');
        onError?.(error);
    }
};

// 获取标签模板列表
const getTagTemplate = async () => {
    const res = await getLabeltemplate({
        page: page.value,
        pageSize: pageSize.value,
        companyId: props.companyId || undefined
    });
    labeltemplate.value = (res.data.list || []).map(e => ({ ...e, content: JSON.parse(e.content) }));
    total.value = res.data.page.totalCount || 0;
};

// 分页
function handlePageChange(p, ps) {
    page.value = p
    pageSize.value = ps
    getTagTemplate()
}
function handleSizeChange(current, size) {
    pageSize.value = size
    page.value = 1
    getTagTemplate()
}

// 删除标签操作
const handleDelete = (row) => {
    modal.confirm({
        title: '提示',
        content: '确认删除此标签？',
        okText: '确认',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            await itemDelete(row.id);
        },
    });
};

// 执行删除
const itemDelete = async (id) => {
    const { code } = await deleteTag(id, props.companyId || undefined);

    if (code === 0) {
        message.success("删除成功");
        await getTagTemplate();
    }
};

function getImageUrl(item) {
    if (item.content && item.content.PreviewBase64) {
        return 'data:image/png;base64,' + item.content.PreviewBase64
    }
    if (item.url) {
        return item.url
    }
}
// 下载标签文件
const download = (item) => {
    if (item.url) {
        window.open(item.url);
    } else {
        message.warning("下载地址不存在");
    }
};

// 设置标签名称
const showNameDialog = ref(false)
const editName = ref('')
const currentRow = ref(null)
const setName = (row) => {
    currentRow.value = row
    editName.value = row.name
    showNameDialog.value = true
}

const handleNameSave = async () => {
    if (!editName.value || !editName.value.trim()) {
        message.warning("标签名称不能为空");
        return
    }
    const { code } = await editTag({ name: editName.value.trim(), id: currentRow.value.id, companyId: props.companyId || undefined });
    if (code === 0) {
        message.success("操作成功");
    }
    showNameDialog.value = false
    await getTagTemplate();
};

// companyId 变化时重新加载（平台用户切换企业）
watch(() => props.companyId, () => {
    if (props.companyId) {
        page.value = 1;
        getTagTemplate();
    }
});

// 页面初始化
onMounted(() => {
    getTagTemplate();
});
</script>
<style lang="scss" scoped>
.tag-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 24px;
    margin-top: 24px;
}

.masterplate {
    position: relative;
    width: 350px;
    height: 240px;
    border: 1px solid #bbb;
    border-radius: 4px;
    overflow: hidden;
    transition: transform 0.2s;

    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    .tag {
        width: 100%;
        height: 200px;
        object-fit: cover;
    }
}

.tag-btn {
    width: 100%;
    height: 40px;
    background-color: #eee;
    position: absolute;
    bottom: 0;
    display: flex;
    align-items: center;
    padding: 0 10px;

    .action-icon {
        font-size: 20px;
        cursor: pointer;
        transition: all 0.2s;

        &:hover {
            transform: scale(1.1);
            color: #1677ff;
        }
    }

    .tag-btnName {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding-right: 10px;
    }

    .tag-btnTag {
        display: flex;
        gap: 16px;
    }

    .tag-action {
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
    }
}
</style>
