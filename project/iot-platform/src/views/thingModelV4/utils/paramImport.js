// V4 参数 JSON 导入解析
// 规范见 docs/物模型V4-参数JSON导入规范.md
// 支持 { params: [...] } 与裸数组两种顶层结构

import {
  allKeys,
  cleanValueDef,
  trimFieldKeys,
  validateDefKey,
  validateValueDef
} from './paramSchema'

function asText(value) {
  return value === null || value === undefined ? '' : String(value)
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function stripAccessMode(def) {
  if (!def) return
  delete def.accessMode
  ;(def.fields || []).forEach(field => stripAccessMode(field))
}

// 校验字段类型，避免字符串数字等在后端 JSON 反序列化时失败
function checkParamTypes(param, label, errors) {
  if (param.defaultValue !== null && param.defaultValue !== undefined && typeof param.defaultValue !== 'string') {
    errors.push(`${label}：defaultValue 必须是字符串`)
  }
  ;['unit', 'description', 'accessMode', 'elementType'].forEach(key => {
    if (param[key] !== null && param[key] !== undefined && typeof param[key] !== 'string') {
      errors.push(`${label}：${key} 必须是字符串`)
    }
  })
  ;['min', 'max', 'step'].forEach(key => {
    if (param[key] !== null && param[key] !== undefined && param[key] !== '' && !isFiniteNumber(param[key])) {
      errors.push(`${label}：${key} 必须是数字`)
    }
  })
  ;['limit', 'elementCount'].forEach(key => {
    if (param[key] !== null && param[key] !== undefined && param[key] !== '' && !Number.isInteger(param[key])) {
      errors.push(`${label}：${key} 必须是整数`)
    }
  })
  if (param.enum !== null && param.enum !== undefined && !Array.isArray(param.enum)) {
    errors.push(`${label}：enum 必须是数组`)
  }
  if (Array.isArray(param.enum)) {
    param.enum.forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${label}：enum[${index}] 必须是对象`)
        return
      }
      if (typeof item.name !== 'string' || !item.name.trim()) {
        errors.push(`${label}：enum[${index}].name 必须是非空字符串`)
      }
      if (!Number.isInteger(item.value)) {
        errors.push(`${label}：enum[${index}].value 必须是整数`)
      }
    })
  }
  if (param.fields !== null && param.fields !== undefined && !Array.isArray(param.fields)) {
    errors.push(`${label}：fields 必须是数组`)
  }
  if (Array.isArray(param.fields)) {
    param.fields.forEach((field, index) => {
      if (!field || typeof field !== 'object' || Array.isArray(field)) {
        errors.push(`${label}：fields[${index}] 必须是对象`)
        return
      }
      checkParamTypes(field, `${label}.fields[${index}]`, errors)
    })
  }
}

function extractParams(raw, errors) {
  let data = raw
  if (typeof raw === 'string') {
    const text = raw.trim()
    if (!text) {
      errors.push('请粘贴或上传 JSON 内容')
      return []
    }
    try {
      data = JSON.parse(text)
    } catch (e) {
      errors.push(`JSON 解析失败：${e.message}`)
      return []
    }
  }
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object' && Array.isArray(data.params)) return data.params
  errors.push('JSON 顶层需为参数数组，或包含 params 数组的对象')
  return []
}

// 解析参数导入 JSON，返回 { list, errors }
// list 为清理后的参数对象，可直接追加到能力项参数列表
export function parseParamImport(raw, options = {}) {
  const errors = []
  const existingKeys = Array.isArray(options.existingKeys) ? options.existingKeys : []
  const capabilityType = Number(options.capabilityType ?? 1)
  const rawList = extractParams(raw, errors)
  if (rawList === null) return { list: [], errors }
  if (!rawList.length && !errors.length) errors.push('参数列表不能为空')

  const list = []
  rawList.forEach((rawParam, index) => {
    const label = `第 ${index + 1} 个参数`
    if (!rawParam || typeof rawParam !== 'object' || Array.isArray(rawParam)) {
      errors.push(`${label}必须是对象`)
      return
    }
    const param = JSON.parse(JSON.stringify(rawParam))
    trimFieldKeys(param)
    param.key = asText(param.key !== undefined ? param.key : param.identifier).trim()
    delete param.identifier
    param.name = asText(param.name).trim()

    const keyError = validateDefKey(param.key, `${label}：参数标识`, 1)
    if (keyError) errors.push(keyError)
    if (param.name.length < 2 || param.name.length > 50) {
      errors.push(`${label}：参数名称长度需为 2~50`)
    }
    checkParamTypes(param, label, errors)

    const cleaned = cleanValueDef(param)
    if (capabilityType !== 1) stripAccessMode(cleaned)
    const defError = validateValueDef(cleaned, `${label}：参数「${param.key || '-'}」`)
    if (defError) errors.push(defError)
    list.push(cleaned)
  })

  const seen = new Set()
  allKeys({ params: list }).forEach(key => {
    if (seen.has(key)) {
      errors.push(`参数标识重复 ${key}`)
    } else if (existingKeys.includes(key)) {
      errors.push(`参数标识与已有参数重复 ${key}`)
    }
    seen.add(key)
  })

  return { list, errors }
}
