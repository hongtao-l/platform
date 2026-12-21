export const OP_TYPE = {
  CREATE: 'create',
  EDIT: 'edit',
  DELETE: 'delete',
  STATUS_CHANGE: 'status_change',
  CONFIG_MODIFY: 'config_modify',
}

export const OP_TYPE_LABELS = {
  [OP_TYPE.CREATE]: '创建',
  [OP_TYPE.EDIT]: '编辑',
  [OP_TYPE.DELETE]: '删除',
  [OP_TYPE.STATUS_CHANGE]: '状态变更',
  [OP_TYPE.CONFIG_MODIFY]: '配置修改',
}

/** 操作类型标签配置（用于 el-tag） */
export const OP_TYPE_TAGS = [
  { value: OP_TYPE.CREATE, label: '创建', type: '' },
  { value: OP_TYPE.EDIT, label: '编辑', type: 'warning' },
  { value: OP_TYPE.DELETE, label: '删除', type: 'danger' },
  { value: OP_TYPE.STATUS_CHANGE, label: '状态变更', type: '' },
  { value: OP_TYPE.CONFIG_MODIFY, label: '配置修改', type: 'success' },
]

export function getOpTypeLabel(type) {
  return OP_TYPE_LABELS[type] || type
}

export function getOpTypeTag(type) {
  return OP_TYPE_TAGS.find(t => t.value === type)
}
