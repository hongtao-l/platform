<script setup>
/**
 * 推荐位套餐漏斗 —— 原型演示（纯本地 mock）
 *
 * 与真实页面保持一致：
 *   - 列表形态：漏斗名称 / 创建时间 / 操作（编辑、删除），与 PackageFunnelList.vue 相同
 *   - 新增/编辑：直接复用真实抽屉 `AddFunnelDrawer`（prototype-only 模式不发请求）
 *   - 关联套餐：点击「请选择套餐」打开「选择套餐」弹窗（SelectPackageDialog），与线上完全一致
 * 仅在真实基础上做了两处原型增强：
 *   1. 展开行展示 4 个漏斗位摘要（套餐 / 模版 / 文案套）
 *   2. 抽屉右侧实时合成预览（show-preview）
 *
 * 漏斗位 = 套餐 + 场景模版 + 文案套
 */
import { ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import AddFunnelDrawer from './AddFunnelDrawer.vue'
import { MOCK_SCENE_TEMPLATES } from './sceneTemplateMock.js'
import { MOCK_COPY_SETS } from './copyLibraryMock.js'

const { message, modal } = App.useApp()

const NOW = '2026-11-02'
const FUNNEL_COUNT = 4

const templateName = (id) =>
  MOCK_SCENE_TEMPLATES.find((t) => String(t.id) === String(id))?.name || ''
/** 随机文案套（投放时从该类别全部启用套中命中）在列表里的展示文案 */
const RANDOM_COPY_SET = '__random__'
const copySetName = (id) => {
  if (id === RANDOM_COPY_SET) return '随机（同类别全部）'
  return MOCK_COPY_SETS.find((s) => s.id === id)?.name || ''
}

/** 原型列表数据（funnelConfig 字段与真实接口一致） */
const funnelList = ref([
  {
    id: 1001,
    name: '首页弹窗漏斗',
    createdAt: NOW,
    slots: [
      {
        position: 1,
        packageId: 'PKG_50G_Y',
        packageName: '50GB 云存储年卡',
        templateId: 1,
        copyCategoryId: 'upgrade',
        // 演示随机：投放时从「套餐升级」类别下所有启用文案套中随机命中一套
        copySetId: RANDOM_COPY_SET
      },
      {
        position: 2,
        packageId: 'PKG_100G_Y',
        packageName: '100GB 云存储年卡',
        templateId: 2,
        copyCategoryId: 'purchase',
        copySetId: 'CP_NEW_001'
      },
      {
        position: 3,
        packageId: '',
        packageName: '',
        templateId: undefined,
        copyCategoryId: undefined,
        copySetId: ''
      },
      {
        position: 4,
        packageId: '',
        packageName: '',
        templateId: undefined,
        copyCategoryId: undefined,
        copySetId: ''
      }
    ]
  }
])

/** 默认展开第一行，方便评审直接看到 4 个漏斗位的模版 / 文案配置 */
const expandedRowKeys = ref([1001])

const columns = [
  { title: '漏斗名称', key: 'name', dataIndex: 'name', width: 220 },
  { title: '创建时间', key: 'createdAt', width: 180, align: 'center' },
  { title: '操作', key: 'action', width: 150, align: 'center' }
]

const drawerVisible = ref(false)
const editingRecord = ref(null)

function handleAdd() {
  editingRecord.value = null
  drawerVisible.value = true
}

/** 编辑：转成抽屉回显结构（后端漏斗详情同理） */
function handleEdit(record) {
  editingRecord.value = {
    id: record.id,
    name: record.name,
    funnelConfig: record.slots.map((slot) => ({
      position: slot.position,
      packageId: slot.packageId,
      packageName: slot.packageName,
      templateId: slot.templateId,
      copyCategoryId: slot.copyCategoryId,
      copySetId: slot.copySetId
    }))
  }
  drawerVisible.value = true
}

function handleDelete(record) {
  modal.confirm({
    title: '删除确认',
    content: `确定要删除漏斗"${record.name}"吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: () => {
      funnelList.value = funnelList.value.filter((f) => f.id !== record.id)
      message.success('删除成功')
    }
  })
}

/** 抽屉保存回调：原型模式返回提交数据，落到本地列表 */
function handleSaved(payload) {
  const slots = Array.from({ length: FUNNEL_COUNT }, (_, i) => {
    const slot = payload?.slots?.[i] || {}
    return {
      position: i + 1,
      packageId: slot.packageId || '',
      packageName: slot.packageName || '',
      templateId: slot.templateId,
      copyCategoryId: slot.copyCategoryId,
      copySetId: slot.copySetId || ''
    }
  })

  if (payload?.id) {
    const idx = funnelList.value.findIndex((f) => f.id === payload.id)
    if (idx > -1) {
      funnelList.value[idx] = {
        ...funnelList.value[idx],
        name: payload.name,
        slots
      }
    }
  } else {
    const id = Date.now()
    funnelList.value.unshift({
      id,
      name: payload?.name || '未命名漏斗',
      createdAt: NOW,
      slots
    })
    expandedRowKeys.value = [id]
  }
}
</script>

<template>
  <div class="fp">
    <div class="fp-head">
      <div>
        <div class="fp-title">推荐位套餐漏斗</div>
        <div class="fp-sub">
          漏斗位 = 套餐 + 场景模版 + 文案套：套餐走「选择套餐」弹窗，模版管样式（颜色 / 宣传图），文案套管 16 语言文本
        </div>
      </div>
    </div>

    <div class="fp-toolbar">
      <a-button type="primary" @click="handleAdd">
        <template #icon><PlusOutlined /></template>添加漏斗
      </a-button>
    </div>

    <a-table
      :data-source="funnelList"
      :columns="columns"
      v-model:expanded-row-keys="expandedRowKeys"
      bordered
      row-key="id"
      :pagination="false"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <div class="font-600">{{ record.name }}</div>
        </template>
        <template v-else-if="column.key === 'createdAt'">
          {{ record.createdAt || '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="12">
            <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
              <template #icon><EditOutlined /></template>编辑
            </a-button>
            <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </a-space>
        </template>
      </template>

      <template #expandedRowRender="{ record }">
        <div class="fp-slots">
          <div v-for="(s, i) in record.slots" :key="i" class="fp-slot">
            <div class="fp-slot-no">漏斗位 #{{ i + 1 }}</div>
            <div class="fp-slot-pkg" :class="{ empty: !s.packageName }">
              {{ s.packageName || '未配置' }}
            </div>
            <div v-if="s.packageName" class="fp-slot-meta">
              <span class="fp-tag tpl" :class="{ empty: !s.templateId }">
                {{ templateName(s.templateId) || '未选模版' }}
              </span>
              <span class="fp-tag copy" :class="{ empty: !s.copySetId }">
                {{ copySetName(s.copySetId) || '未选文案' }}
              </span>
            </div>
          </div>
        </div>
      </template>
    </a-table>

    <!-- 与真实页面同一个抽屉组件：创建 / 编辑 / 选套餐交互完全一致 -->
    <AddFunnelDrawer
      v-model="drawerVisible"
      :edit-data="editingRecord"
      app-id="APP_CAMERA"
      slot-code="/camera/home/popup"
      prototype-only
      show-preview
      @success="handleSaved"
    />
  </div>
</template>

<style scoped>
.fp {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fp-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.fp-title {
  font-size: 15px;
  font-weight: 600;
  color: #2b2933;
}

.fp-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #8b8794;
}

.fp-toolbar {
  display: flex;
  justify-content: flex-end;
}

.fp-slots {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.fp-slot {
  border: 1px solid #f0eef3;
  background: #fbfaff;
  border-radius: 8px;
  padding: 10px;
}

.fp-slot-no {
  font-size: 11px;
  color: #9b98a5;
}

.fp-slot-pkg {
  margin: 4px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #2b2933;
}

.fp-slot-pkg.empty {
  font-weight: 400;
  color: #b9b6c2;
}

.fp-slot-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fp-tag {
  display: inline-block;
  max-width: 100%;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fp-tag.tpl {
  background: #eef3ff;
  color: #2f54eb;
}

.fp-tag.copy {
  background: #f6effb;
  color: #7b3fb5;
}

.fp-tag.empty {
  background: #f4f4f6;
  color: #b9b6c2;
}
</style>
