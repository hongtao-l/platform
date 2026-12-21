// 产测售后操作类型常量：与后端 models.ProdTestResetBusinessType 对齐
// 1 产测置新 / 2 对外流量置空
export const OPERATION_TYPE_MAP = {
  1: { label: '设备置新', tag: 'blue' },
  2: { label: '流量置空', tag: 'warning' },
}

export function operationTypeLabel(type) {
  return OPERATION_TYPE_MAP[type]?.label || '-'
}

export function operationTypeTag(type) {
  return OPERATION_TYPE_MAP[type]?.tag || 'default'
}
