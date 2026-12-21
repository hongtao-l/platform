// V4 物模型参数纯函数
// 能力项 = 外壳（name/key 在能力项上）；params 为参数列表：
//   属性 / 服务 / 事件统一为 key + name + 内联数据定义（无 input/output）

export const DATA_TYPE_OPTIONS = [
  { value: 'enum', label: '枚举型(Enum)' },
  { value: 'int', label: '数值型(Int)' },
  { value: 'double', label: '浮点型(Double)' },
  { value: 'boolean', label: '布尔型(Boolean)' },
  { value: 'string', label: '字符串(String)' },
  { value: 'array', label: '数组型(Array)' },
  { value: 'struct', label: '结构体型(Struct)' }
]

const DATA_TYPE_LABELS = DATA_TYPE_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item.label
  return acc
}, {})

const DATA_TYPE_VALUES = DATA_TYPE_OPTIONS.map(item => item.value)

// 递归去除结构体字段标识两端空格（导入/保存共用）
export function trimFieldKeys(def) {
  if (!def || !Array.isArray(def.fields)) return
  def.fields.forEach(field => {
    if (!field) return
    field.key = (field.key || '').trim()
    trimFieldKeys(field)
  })
}

// 数组元素类型：与数据协议保持一致（struct 时用 fields 描述单个元素结构）
export const ELEMENT_TYPE_OPTIONS = [
  { value: 'int', label: '数值型(Int)' },
  { value: 'double', label: '浮点型(Double)' },
  { value: 'string', label: '字符串(String)' },
  { value: 'boolean', label: '布尔型(Boolean)' },
  { value: 'struct', label: '结构体型(Struct)' }
]

export const CAPABILITY_TYPE_OPTIONS = [
  { value: 0, label: '全部' },
  { value: 1, label: '属性', dot: '#0284c7' },
  { value: 2, label: '服务', dot: '#10b981' },
  { value: 3, label: '事件', dot: '#f59e0b' }
]

// 读写模式（参数级，仅属性能力项的参数有效）
export const ACCESS_MODE_OPTIONS = [
  { value: 'rw', label: '可读可写（rw）' },
  { value: 'r', label: '只读（r）' }
]

export function capabilityTypeLabel(type) {
  return type === 1 ? '属性' : type === 2 ? '服务' : type === 3 ? '事件' : '—'
}

export function dataTypeLabel(type) {
  return DATA_TYPE_LABELS[type] || type || '—'
}

export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return String(Number(num.toFixed(4)))
}

// ==================== 数据定义 ====================

export function newValueDef() {
  return {
    dataType: 'int',
    accessMode: 'rw',
    unit: '',
    defaultValue: '',
    min: null,
    max: null,
    step: null,
    limit: null,
    enum: [],
    elementType: 'int',
    elementCount: null,
    fields: [],
    description: ''
  }
}

// 保存前清理：仅保留当前数据类型相关的配置，避免切换类型后残留字段落库
// 字段层（isField=true）不允许默认值，统一清空
export function cleanValueDef(def, isField = false) {
  if (!def) return def
  const next = { ...def }
  if (isField) next.defaultValue = ''
  const isNumber = next.dataType === 'int' || next.dataType === 'double'
  if (next.dataType !== 'enum') next.enum = []
  if (!isNumber) {
    next.min = null
    next.max = null
    next.step = null
    next.unit = ''
  }
  if (next.dataType !== 'string') next.limit = null
  if (next.dataType === 'array') {
    next.elementType = String(next.elementType || '').trim().toLowerCase()
  } else {
    next.elementType = ''
    next.elementCount = null
  }
  const keepFields = next.dataType === 'struct'
    || (next.dataType === 'array' && next.elementType === 'struct')
  next.fields = keepFields && Array.isArray(next.fields)
    ? next.fields.filter(Boolean).map(field => cleanValueDef(field, true))
    : []
  return next
}

export function formatDefinition(def) {
  if (!def) return '—'
  switch (def.dataType) {
    case 'enum':
      return (def.enum || []).map(item => `${item.name}=${item.value}`).join(' / ') || '—'
    case 'int':
    case 'double': {
      const range = `${formatNumber(def.min)}~${formatNumber(def.max)}`
      const step = def.step === undefined || def.step === null ? '' : ` 步长${formatNumber(def.step)}`
      const unit = def.unit ? ` ${def.unit}` : ''
      return `${range}${step}${unit}`
    }
    case 'string':
      return def.limit ? `最大 ${def.limit} 字节` : '—'
    case 'array': {
      const base = `${def.elementType || '—'} ≤ ${def.elementCount ?? '—'}`
      // 数组元素为结构体时补充字段数，便于在字段列表里看出嵌套结构
      if (def.elementType === 'struct') return `${base}（${(def.fields || []).length} 个字段）`
      return base
    }
    case 'struct':
      return `${(def.fields || []).length} 个字段`
    case 'boolean':
      return 'true / false'
    default:
      return '—'
  }
}

function isEmptyDefault(value) {
  return value === null || value === undefined || value === ''
}

function hasNumber(value) {
  return value !== null && value !== undefined && value !== ''
}

function fieldKeyList(fields) {
  return (fields || []).filter(Boolean).map(field => (field.key || '').trim()).filter(Boolean)
}

// 数据定义最大嵌套层级（顶层参数为第 1 层，与后端保持一致）
export const MAX_NEST_DEPTH = 10

// 结构体字段列表校验（数组元素为结构体时复用）
// 字段类型可为任意数据类型，数组/结构体字段递归校验，嵌套不超过 MAX_NEST_DEPTH 层
function validateFields(fields, label, noun = '结构体', depth = 1) {
  if (depth + 1 > MAX_NEST_DEPTH) return `${label}：数据定义嵌套不能超过 ${MAX_NEST_DEPTH} 层`
  if (!Array.isArray(fields) || !fields.length) return `${label}：${noun}至少需要一个字段`
  const keys = []
  for (const field of fields) {
    if (!field) return `${label}：${noun}字段配置格式错误`
    const err = validateDefKey(field.key, `${label}的${noun}字段标识`)
    if (err) return err
    if (!field.name || field.name.trim().length < 2 || field.name.trim().length > 50) {
      return `${label}：${noun}字段名称长度需为 2~50`
    }
    if (!field.dataType) return `${label}：${noun}字段数据类型不能为空`
    if (!DATA_TYPE_VALUES.includes(field.dataType)) {
      return `${label}：${noun}字段不支持的数据类型 ${field.dataType}`
    }
    if (keys.includes(field.key)) return `${label}：${noun}字段标识重复 ${field.key}`
    keys.push(field.key)
    if (field.dataType === 'struct' || field.dataType === 'array') {
      const nestedLabel = `${label}：${noun}字段「${field.key || field.name || ''}」`
      // 默认值只允许最外层参数配置，嵌套字段的默认值不参与校验
      const nestedError = validateValueDef({ ...field, defaultValue: '' }, nestedLabel, depth + 1)
      if (nestedError) return nestedError
    }
  }
  return ''
}

// 默认值对象字段必须与已配置的字段列表完全对应（不多不少）
function checkObjectKeys(obj, keys, label) {
  const actual = Object.keys(obj)
  const invalid = actual.find(key => !keys.includes(key))
  if (invalid) return `${label}存在未定义的字段 ${invalid}，合法字段为：${keys.join('、') || '无'}`
  const missing = keys.find(key => !actual.includes(key))
  if (missing) return `${label}缺少字段 ${missing}，所有字段为：${keys.join('、')}`
  return ''
}

function checkNumberDefault(def, label) {
  const num = Number(def.defaultValue)
  if (!Number.isFinite(num)) return `${label}：默认值必须是数字`
  if (def.dataType === 'int' && !Number.isInteger(num)) return `${label}：默认值必须是整数`
  if (hasNumber(def.min) && num < Number(def.min)) return `${label}：默认值不能小于最小值 ${def.min}`
  if (hasNumber(def.max) && num > Number(def.max)) return `${label}：默认值不能大于最大值 ${def.max}`
  return ''
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

// 数组元素基础类型校验（数组字段的 min/max/limit 不作用于元素）
function validatePrimitiveElement(type, value, label) {
  if (type === 'int') return Number.isInteger(value) ? '' : `${label}必须是整数`
  if (type === 'double') {
    return typeof value === 'number' && !Number.isNaN(value) ? '' : `${label}必须是数字`
  }
  if (type === 'string') return typeof value === 'string' ? '' : `${label}必须是字符串`
  if (type === 'boolean') return typeof value === 'boolean' ? '' : `${label}必须是 true/false`
  return ''
}

// 深层校验：按字段定义递归校验默认值 JSON 中的值
function validateNestedValue(field, value, label, depth) {
  if (depth > MAX_NEST_DEPTH) return `${label}：数据定义嵌套不能超过 ${MAX_NEST_DEPTH} 层`
  switch (field.dataType) {
    case 'enum': {
      const values = (field.enum || []).map(item => String(item.value))
      return values.includes(String(value)) ? '' : `${label}必须是枚举值之一（${values.join(' / ')}）`
    }
    case 'int': {
      if (!Number.isInteger(value)) return `${label}必须是整数`
      if (hasNumber(field.min) && value < Number(field.min)) return `${label}不能小于最小值 ${field.min}`
      if (hasNumber(field.max) && value > Number(field.max)) return `${label}不能大于最大值 ${field.max}`
      return ''
    }
    case 'double': {
      if (typeof value !== 'number' || Number.isNaN(value)) return `${label}必须是数字`
      if (hasNumber(field.min) && value < Number(field.min)) return `${label}不能小于最小值 ${field.min}`
      if (hasNumber(field.max) && value > Number(field.max)) return `${label}不能大于最大值 ${field.max}`
      return ''
    }
    case 'string': {
      if (typeof value !== 'string') return `${label}必须是字符串`
      if (hasNumber(field.limit) && new TextEncoder().encode(value).length > Number(field.limit)) {
        return `${label}长度不能超过 ${field.limit} 字节`
      }
      return ''
    }
    case 'boolean':
      return typeof value === 'boolean' ? '' : `${label}必须是 true/false`
    case 'array': {
      if (!Array.isArray(value)) return `${label}必须是数组`
      if (hasNumber(field.elementCount) && value.length > Number(field.elementCount)) {
        return `${label}元素个数不能超过 ${field.elementCount}，当前为 ${value.length}`
      }
      for (let i = 0; i < value.length; i += 1) {
        const itemLabel = `${label}[${i}]`
        const item = value[i]
        if (field.elementType === 'struct') {
          if (!isPlainObject(item)) return `${itemLabel}必须是对象`
          const err = validateObjectValue(item, field.fields, itemLabel, depth)
          if (err) return err
        } else {
          const err = validatePrimitiveElement(field.elementType, item, itemLabel)
          if (err) return err
        }
      }
      return ''
    }
    case 'struct': {
      if (!isPlainObject(value)) return `${label}必须是对象`
      return validateObjectValue(value, field.fields, label, depth)
    }
    default:
      return ''
  }
}

// 校验默认值对象与字段列表一一对应，并递归校验每个字段的值
function validateObjectValue(obj, fields, label, depth) {
  const err = checkObjectKeys(obj, fieldKeyList(fields), label)
  if (err) return err
  for (const field of fields || []) {
    if (!field) continue
    const fieldError = validateNestedValue(field, obj[field.key], `${label}.${field.key}`, depth + 1)
    if (fieldError) return fieldError
  }
  return ''
}

function checkArrayDefault(def, label) {
  let parsed
  try {
    parsed = JSON.parse(def.defaultValue)
  } catch (e) {
    return `${label}：数组默认值必须是合法的 JSON 数组，例如 [1,2,3]`
  }
  if (!Array.isArray(parsed)) return `${label}：数组默认值必须是 JSON 数组`
  if (hasNumber(def.elementCount) && parsed.length > Number(def.elementCount)) {
    return `${label}：默认值元素个数不能超过 ${def.elementCount}，当前为 ${parsed.length}`
  }
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i]
    const itemLabel = `${label}：默认值第 ${i + 1} 个元素`
    if (def.elementType === 'struct') {
      if (!isPlainObject(item)) return `${label}：元素类型为 Struct，${itemLabel}必须是对象`
      const err = validateObjectValue(item, def.fields, itemLabel, 1)
      if (err) return err
    } else {
      const err = validatePrimitiveElement(def.elementType, item, itemLabel)
      if (err) return err
    }
  }
  return ''
}

function checkStructDefault(def, label) {
  let parsed
  try {
    parsed = JSON.parse(def.defaultValue)
  } catch (e) {
    return `${label}：结构体默认值必须是合法的 JSON 对象，例如 {"key":"value"}`
  }
  if (!isPlainObject(parsed)) {
    return `${label}：结构体默认值必须是 JSON 对象`
  }
  return validateObjectValue(parsed, def.fields, `${label}：默认值`, 1)
}

// 默认值必须与已配置的数据结构对齐
function validateDefaultValue(def, label) {
  switch (def.dataType) {
    case 'enum': {
      const values = (def.enum || []).map(item => String(item.value))
      if (!values.includes(String(def.defaultValue))) {
        return `${label}：默认值必须是枚举值之一（${values.join(' / ')}）`
      }
      return ''
    }
    case 'int':
    case 'double':
      return checkNumberDefault(def, label)
    case 'string': {
      if (hasNumber(def.limit) && new TextEncoder().encode(String(def.defaultValue)).length > Number(def.limit)) {
        return `${label}：默认值长度不能超过 ${def.limit} 字节`
      }
      return ''
    }
    case 'boolean':
      return def.defaultValue === 'true' || def.defaultValue === 'false'
        ? ''
        : `${label}：默认值只能是 true / false`
    case 'array':
      return checkArrayDefault(def, label)
    case 'struct':
      return checkStructDefault(def, label)
    default:
      return ''
  }
}

// 校验一份数据定义，返回错误文案（空字符串表示通过）
// depth：当前数据定义所在层级，顶层参数为 1
export function validateValueDef(def, label = '参数定义', depth = 1) {
  if (depth > MAX_NEST_DEPTH) return `${label}：数据定义嵌套不能超过 ${MAX_NEST_DEPTH} 层`
  if (!def || !def.dataType) return `${label}的数据类型不能为空`
  if (!DATA_TYPE_VALUES.includes(def.dataType)) return `${label}：不支持的数据类型 ${def.dataType}`
  if (def.accessMode && def.accessMode !== 'r' && def.accessMode !== 'rw') {
    return `${label}：读写模式仅支持 r / rw`
  }
  if (def.dataType === 'enum') {
    if (!def.enum || !def.enum.length) return `${label}：枚举型至少需要一个枚举值`
    if (def.enum.some(item => !item.name || !item.name.trim())) return `${label}：枚举名称不能为空`
    const values = def.enum.map(item => item.value)
    if (new Set(values).size !== values.length) return `${label}：枚举值不能重复`
  }
  if (def.dataType === 'int' || def.dataType === 'double') {
    if (def.min !== null && def.max !== null && def.min !== '' && def.max !== '' && Number(def.max) <= Number(def.min)) {
      return `${label}：最大值必须大于最小值`
    }
    if (def.step !== null && def.step !== '' && Number(def.step) <= 0) {
      return `${label}：步长必须大于 0`
    }
  }
  if (def.dataType === 'string' && def.limit !== null && def.limit !== '' && (def.limit < 1 || def.limit > 65535)) {
    return `${label}：字符串长度需为 1~65535`
  }
  if (def.dataType === 'array') {
    if (!def.elementType) return `${label}：数组型必须指定元素类型`
    if (!ELEMENT_TYPE_OPTIONS.some(item => item.value === def.elementType)) {
      return `${label}：不支持的数组元素类型 ${def.elementType}`
    }
    if (def.elementCount === null || def.elementCount === '' || def.elementCount < 1 || def.elementCount > 1000) {
      return `${label}：数组元素最大个数需为 1~1000`
    }
    if (def.elementType === 'struct') {
      const fieldError = validateFields(def.fields, label, '数组元素结构', depth)
      if (fieldError) return fieldError
    }
  }
  if (def.dataType === 'struct') {
    const fieldError = validateFields(def.fields, label, '结构体', depth)
    if (fieldError) return fieldError
  }
  if (!isEmptyDefault(def.defaultValue)) {
    return validateDefaultValue(def, label)
  }
  return ''
}

export function validateDefKey(value, label = '参数标识', minLength = 2) {
  const text = (value || '').trim()
  if (text.length < minLength || text.length > 50) return `${label}长度需为 ${minLength}~50`
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(text)) return `${label}需以字母开头，且仅包含字母、数字、下划线`
  return ''
}

// ==================== 能力项参数容器 ====================

export function emptyCapabilityParams() {
  return { params: [] }
}

function normalizeUnit(unit) {
  const key = unit.key || unit.identifier || ''
  return {
    ...unit,
    key,
    identifier: undefined,
    name: unit.name || ''
  }
}

// 兼容：裸数组、{params:[]}
function convertLegacy(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value.params)) return value.params
  return []
}

export function parseCapabilityParams(raw) {
  if (raw === null || raw === undefined || raw === '') return emptyCapabilityParams()
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch (e) {
      return emptyCapabilityParams()
    }
  }
  if (!value || typeof value !== 'object') return emptyCapabilityParams()

  return { params: convertLegacy(value).map(unit => normalizeUnit(unit || {})) }
}

export function stringifyCapabilityParams(payload) {
  const value = payload || emptyCapabilityParams()
  return JSON.stringify({ params: value.params || [] })
}

// 顶层参数数量（不含结构体子字段），与参数表格展示的行数保持一致
export function countParams(list) {
  if (!Array.isArray(list)) return 0
  return list.filter(Boolean).length
}

export function countCapabilityParams(payload) {
  if (!payload || !Array.isArray(payload.params)) return 0
  return countParams(payload.params)
}

export function allKeys(payload) {
  if (!payload || !Array.isArray(payload.params)) return []
  const keys = []
  const walk = list => {
    ;(list || []).forEach(item => {
      if (!item) return
      if (item.key) keys.push(item.key)
      walk(item.fields)
    })
  }
  payload.params.forEach(unit => {
    if (!unit) return
    if (unit.key) keys.push(unit.key)
    walk(unit.fields)
  })
  return keys
}

export function removeParamFromPayload(payload, key) {
  if (!payload || !Array.isArray(payload.params)) {
    return { payload: emptyCapabilityParams(), removed: false }
  }
  let removed = false
  const removeFromList = list => {
    const result = []
    ;(list || []).forEach(item => {
      if (!item) return
      if (item.key === key) {
        removed = true
        return
      }
      if (Array.isArray(item.fields) && item.fields.length) {
        item = { ...item, fields: removeFromList(item.fields) }
      }
      result.push(item)
    })
    return result
  }
  const params = payload.params.map(unit => {
    if (unit.key === key) {
      removed = true
      return null
    }
    const next = { ...unit }
    if (Array.isArray(unit.fields) && unit.fields.length) next.fields = removeFromList(unit.fields)
    return next
  }).filter(Boolean)
  return { payload: { params }, removed }
}
