// 用户分群页共用常量与纯函数（便于单测，供弹窗与列表复用）

// 分群规则类型选项（对应 user_segments.rule_type）
export const RULE_TYPE_OPTIONS = [
  { value: 1, label: '按消费金额' },
  { value: 2, label: '按注册时间' },
  { value: 3, label: '按活跃度' },
  { value: 4, label: '按设备数量' },
  { value: 5, label: '自定义规则' },
]

// 分群编码格式：字母、数字、下划线、点、中划线，长度 1~64（与后端 segmentCodePattern 一致）
export const SEGMENT_CODE_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/

// 组装新增分群请求体：type 由页面写死，其余字段去首尾空格
export function buildAddSegmentPayload({ type, name, code, description, ruleType }) {
  return {
    type,
    name: (name || '').trim(),
    code: (code || '').trim(),
    description: (description || '').trim(),
    ruleType,
  }
}

// 组装编辑分群请求体：编码与类型不可变更，不随请求提交
export function buildUpdateSegmentPayload({ id, name, description, ruleType }) {
  return {
    id,
    name: (name || '').trim(),
    description: (description || '').trim(),
    ruleType,
  }
}

// 新增分群表单校验规则
export function buildAddSegmentRules() {
  return {
    name: [{ required: true, message: '请输入分群名称', trigger: 'blur' }],
    code: [
      { required: true, message: '请输入分群编码', trigger: 'blur' },
      {
        pattern: SEGMENT_CODE_PATTERN,
        message: '仅支持字母、数字、下划线、点和中划线，长度不超过 64 位',
        trigger: 'blur',
      },
    ],
    ruleType: [{ required: true, message: '请选择分群规则类型', trigger: 'change' }],
  }
}

// 表单校验规则：编辑态编码只读，无需校验
export function buildSegmentRules(isEdit = false) {
  const rules = buildAddSegmentRules()
  if (isEdit) rules.code = []
  return rules
}

// 规则类型文案
export function getRuleTypeLabel(ruleType) {
  return RULE_TYPE_OPTIONS.find((item) => item.value === ruleType)?.label || '-'
}
