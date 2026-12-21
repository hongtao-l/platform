import { describe, it, expect } from 'vitest'
import {
  parseCapabilityParams,
  stringifyCapabilityParams,
  countCapabilityParams,
  allKeys,
  removeParamFromPayload,
  countParams,
  formatDefinition,
  dataTypeLabel,
  validateValueDef,
  validateDefKey,
  cleanValueDef,
  newValueDef,
  ELEMENT_TYPE_OPTIONS,
  MAX_NEST_DEPTH
} from '../paramSchema'

describe('paramSchema', () => {
  it('空值与非法 JSON 返回空 params', () => {
    expect(parseCapabilityParams('')).toEqual({ params: [] })
    expect(parseCapabilityParams('null')).toEqual({ params: [] })
    expect(parseCapabilityParams('{')).toEqual({ params: [] })
  })

  it('属性参数', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{ key: 'brightness', name: '亮度', dataType: 'int', min: 0, max: 100 }]
    }))
    expect(payload.params).toHaveLength(1)
    expect(payload.params[0].key).toBe('brightness')
    expect(countCapabilityParams(payload)).toBe(1)
  })

  it('服务参数与属性结构一致', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{ key: 'switch', name: '开关', dataType: 'boolean' }]
    }))
    expect(payload.params).toHaveLength(1)
    expect(payload.params[0].dataType).toBe('boolean')
    expect(payload.params[0].input).toBeUndefined()
    expect(payload.params[0].output).toBeUndefined()
  })

  it('事件参数与属性结构一致', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{
        key: 'alarm', name: '告警', dataType: 'struct',
        fields: [{ key: 'level', name: '等级', dataType: 'int' }]
      }]
    }))
    expect(payload.params).toHaveLength(1)
    expect(payload.params[0].fields).toHaveLength(1)
  })

  it('兼容裸数组与 identifier 字段', () => {
    const payload = parseCapabilityParams(JSON.stringify([
      { identifier: 'brightness', name: '亮度', dataType: 'int' }
    ]))
    expect(payload.params).toHaveLength(1)
    expect(payload.params[0].key).toBe('brightness')
    expect(payload.params[0].identifier).toBeUndefined()
  })

  it('统计顶层参数（不含结构体字段）', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{
        key: 'switch',
        name: '开关',
        dataType: 'struct',
        fields: [{ key: 'bb', name: '乙乙', dataType: 'int' }]
      }]
    }))
    expect(countCapabilityParams(payload)).toBe(1)
    expect(countParams(payload.params[0].fields)).toBe(1)
    expect(allKeys(payload)).toEqual(['switch', 'bb'])
  })

  it('移除参数与内嵌字段', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{
        key: 'switch',
        name: '开关',
        dataType: 'struct',
        fields: [{ key: 'bb', name: '乙乙', dataType: 'int' }]
      }]
    }))
    const nested = removeParamFromPayload(payload, 'bb')
    expect(nested.removed).toBe(true)
    expect(countCapabilityParams(nested.payload)).toBe(1)

    const unit = removeParamFromPayload(payload, 'switch')
    expect(unit.removed).toBe(true)
    expect(unit.payload.params).toHaveLength(0)
    expect(removeParamFromPayload(payload, 'not-exist').removed).toBe(false)
  })

  it('参数级读写模式', () => {
    const payload = parseCapabilityParams(JSON.stringify({
      params: [{ key: 'voltage', name: '电压', dataType: 'double', accessMode: 'r' }]
    }))
    expect(payload.params[0].accessMode).toBe('r')
    expect(newValueDef().accessMode).toBe('rw')
    expect(validateValueDef({ ...newValueDef(), accessMode: 'w' })).toContain('读写模式')
    expect(validateValueDef({ ...newValueDef(), accessMode: 'r' })).toBe('')
  })

  it('空容器序列化为 params 空数组', () => {
    expect(JSON.parse(stringifyCapabilityParams(null))).toEqual({ params: [] })
  })

  it('数据定义展示', () => {
    expect(formatDefinition({ dataType: 'double', min: 0.12345, max: 1.23456, step: 0.1 }))
      .toBe('0.1235~1.2346 步长0.1')
    expect(formatDefinition({ dataType: 'enum', enum: [{ name: '开', value: 1 }] })).toBe('开=1')
    expect(formatDefinition({
      dataType: 'array',
      elementType: 'struct',
      elementCount: 2,
      fields: [{ key: 'aa', name: '甲甲', dataType: 'int' }]
    })).toBe('struct ≤ 2（1 个字段）')
    expect(dataTypeLabel('double')).toBe('浮点型(Double)')
  })

  it('数据定义校验', () => {
    expect(validateValueDef({ dataType: 'enum', enum: [] })).toContain('至少需要一个枚举值')
    expect(validateValueDef({ dataType: 'double', min: 10, max: 1 })).toContain('最大值必须大于最小值')
    expect(validateValueDef({ dataType: 'struct', fields: [] })).toContain('至少需要一个字段')
    expect(validateValueDef({ dataType: 'struct', fields: [{ key: 'aa', name: '甲甲', dataType: 'int' }] })).toBe('')
    expect(validateValueDef(newValueDef())).toBe('')
  })

  it('参数标识允许 1~50 个字符（结构体字段仍为 2~50）', () => {
    expect(validateDefKey('a', '参数标识', 1)).toBe('')
    expect(validateDefKey('a', '参数标识')).toContain('2~50')
    expect(validateDefKey('a'.repeat(51), '参数标识', 1)).toContain('1~50')
    expect(validateDefKey('1abc', '参数标识', 1)).toContain('字母开头')
  })

  it('数组元素类型仅支持协议枚举值', () => {
    expect(validateValueDef({ dataType: 'array', elementType: 'foo', elementCount: 1 }))
      .toContain('不支持的数组元素类型')
    expect(validateValueDef({ dataType: 'array', elementType: 'int', elementCount: 1 })).toBe('')
  })

  it('数组元素类型支持结构体', () => {
    expect(ELEMENT_TYPE_OPTIONS.map(o => o.value)).toContain('struct')
    const base = {
      dataType: 'array',
      elementType: 'struct',
      elementCount: 2,
      fields: []
    }
    expect(validateValueDef(base)).toContain('数组元素结构至少需要一个字段')
    expect(validateValueDef({
      ...base,
      fields: [{ key: 'osd_id', name: 'OSD编号', dataType: 'int' }]
    })).toBe('')
  })

  it('数组元素结构允许嵌套数组/结构体', () => {
    const base = {
      dataType: 'array',
      elementType: 'struct',
      elementCount: 1,
      fields: []
    }
    expect(validateValueDef({
      ...base,
      fields: [{ key: 'osd_id', name: 'OSD编号', dataType: 'int' }]
    })).toBe('')
    expect(validateValueDef({
      ...base,
      fields: [{ key: 'osd_ids', name: 'OSD编号列表', dataType: 'array', elementType: 'int', elementCount: 2 }]
    })).toBe('')
    expect(validateValueDef({
      ...base,
      fields: [{ key: 'osd_info', name: 'OSD信息', dataType: 'struct', fields: [{ key: 'aa', name: '甲甲', dataType: 'int' }] }]
    })).toBe('')
    expect(validateValueDef({
      dataType: 'struct',
      fields: [{ key: 'inner', name: '子结构', dataType: 'struct', fields: [{ key: 'aa', name: '甲甲', dataType: 'int' }] }]
    })).toBe('')
  })

  it('嵌套字段递归校验', () => {
    expect(validateValueDef({
      dataType: 'array',
      elementType: 'struct',
      elementCount: 1,
      fields: [{ key: 'osd_info', name: 'OSD信息', dataType: 'struct', fields: [] }]
    })).toContain('至少需要一个字段')
    expect(validateValueDef({
      dataType: 'struct',
      fields: [{ key: 'aa', name: '甲甲', dataType: 'array', elementCount: 2 }]
    })).toContain('必须指定元素类型')
    expect(validateValueDef({
      dataType: 'struct',
      fields: [{ key: 'aa', name: '甲甲', dataType: 'struct', fields: [{ key: '1x', name: '乙乙', dataType: 'int' }] }]
    })).toContain('字母开头')
  })

  it('保存前清理与数据类型无关的配置', () => {
    const cleaned = cleanValueDef({
      dataType: 'int',
      min: 0,
      max: 10,
      step: 1,
      unit: 'V',
      defaultValue: '1',
      enum: [{ name: '开', value: 1 }],
      limit: 8,
      elementType: 'struct',
      elementCount: 3,
      fields: [{ key: 'bb', name: '乙乙', dataType: 'int' }]
    })
    expect(cleaned.enum).toEqual([])
    expect(cleaned.limit).toBeNull()
    expect(cleaned.elementType).toBe('')
    expect(cleaned.elementCount).toBeNull()
    expect(cleaned.fields).toEqual([])
    expect(cleaned.min).toBe(0)
    expect(cleaned.max).toBe(10)
    expect(cleaned.unit).toBe('V')
    expect(cleaned.defaultValue).toBe('1')

    const structCleaned = cleanValueDef({
      dataType: 'struct',
      min: 0,
      unit: 'V',
      elementType: 'int',
      elementCount: 2,
      fields: [{ key: 'aa', name: '甲甲', dataType: 'int', defaultValue: '1', limit: 3, min: 0 }]
    })
    expect(structCleaned.min).toBeNull()
    expect(structCleaned.unit).toBe('')
    expect(structCleaned.elementType).toBe('')
    expect(structCleaned.elementCount).toBeNull()
    expect(structCleaned.fields[0].defaultValue).toBe('')
    expect(structCleaned.fields[0].limit).toBeNull()
    // 数值字段自身的范围配置应保留
    expect(structCleaned.fields[0].min).toBe(0)

    const arrayStruct = cleanValueDef({
      dataType: 'array',
      elementType: 'struct',
      elementCount: 1,
      min: 0,
      enum: [{ name: '开', value: 1 }],
      fields: [{ key: 'bb', name: '乙乙', dataType: 'int' }]
    })
    expect(arrayStruct.fields).toHaveLength(1)
    expect(arrayStruct.min).toBeNull()
    expect(arrayStruct.enum).toEqual([])

    const arrayPrimitive = cleanValueDef({
      dataType: 'array',
      elementType: 'int',
      elementCount: 2,
      fields: [{ key: 'cc', name: '丙丙', dataType: 'int' }]
    })
    expect(arrayPrimitive.fields).toEqual([])
  })

  it('深层默认值递归校验', () => {
    const def = {
      dataType: 'struct',
      fields: [
        {
          key: 'net',
          name: '网络',
          dataType: 'struct',
          fields: [{ key: 'rssi', name: '信号', dataType: 'int', min: -100, max: 0 }]
        },
        {
          key: 'list',
          name: '列表',
          dataType: 'array',
          elementType: 'struct',
          elementCount: 1,
          fields: [{ key: 'mode', name: '模式', dataType: 'enum', enum: [{ name: '开', value: 1 }] }]
        }
      ]
    }
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":-60},"list":[{"mode":1}]}' })).toBe('')
    expect(validateValueDef({ ...def, defaultValue: '{"net":"x","list":[{"mode":1}]}' })).toContain('必须是对象')
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":-200},"list":[{"mode":1}]}' })).toContain('不能小于最小值')
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":-60},"list":[{"mode":2}]}' })).toContain('枚举值之一')
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":-60},"list":[{"mode":1,"x":1}]}' })).toContain('未定义的字段')
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":"-60"},"list":[{"mode":1}]}' })).toContain('必须是整数')
    expect(validateValueDef({ ...def, defaultValue: '{"net":{"rssi":-60},"list":[{"mode":1},{"mode":1}]}' })).toContain('不能超过 1')
  })

  it('嵌套字段的默认值不参与校验（仅最外层可配）', () => {
    expect(validateValueDef({
      dataType: 'struct',
      fields: [{
        key: 'aa',
        name: '甲甲',
        dataType: 'struct',
        defaultValue: 'not-json',
        fields: [{ key: 'bb', name: '乙乙', dataType: 'int' }]
      }]
    })).toBe('')
  })

  it('嵌套层级不能超过上限', () => {
    function build(levels) {
      let def = { dataType: 'int' }
      for (let i = 0; i < levels; i += 1) {
        def = {
          dataType: 'struct',
          fields: [{ key: `f${i}`, name: `字段${i}`, ...def }]
        }
      }
      return def
    }
    expect(validateValueDef(build(MAX_NEST_DEPTH - 1))).toBe('')
    expect(validateValueDef(build(MAX_NEST_DEPTH))).toContain(`不能超过 ${MAX_NEST_DEPTH} 层`)
  })

  it('默认值需与已配置的数据结构对齐', () => {
    const enumDef = { dataType: 'enum', enum: [{ name: '开', value: 1 }] }
    expect(validateValueDef({ ...enumDef, defaultValue: '2' })).toContain('枚举值之一')
    expect(validateValueDef({ ...enumDef, defaultValue: '1' })).toBe('')

    expect(validateValueDef({ dataType: 'int', min: 0, max: 10, defaultValue: '11' })).toContain('不能大于最大值')
    expect(validateValueDef({ dataType: 'int', min: 0, max: 10, defaultValue: '1.5' })).toContain('必须是整数')
    expect(validateValueDef({ dataType: 'int', min: 0, max: 10, defaultValue: '5' })).toBe('')

    expect(validateValueDef({ dataType: 'boolean', defaultValue: '1' })).toContain('true / false')
    expect(validateValueDef({ dataType: 'boolean', defaultValue: 'true' })).toBe('')

    expect(validateValueDef({ dataType: 'string', limit: 4, defaultValue: 'abcdef' })).toContain('不能超过 4 字节')
    expect(validateValueDef({ dataType: 'string', limit: 4, defaultValue: 'abcd' })).toBe('')

    // elementCount 是最大个数：少于等于上限都合法
    const arrayDef = { dataType: 'array', elementType: 'int', elementCount: 2 }
    expect(validateValueDef({ ...arrayDef, defaultValue: '[1]' })).toBe('')
    expect(validateValueDef({ ...arrayDef, defaultValue: '[]' })).toBe('')
    expect(validateValueDef({ ...arrayDef, defaultValue: '[1,2,3]' })).toContain('不能超过 2')
    expect(validateValueDef({ ...arrayDef, defaultValue: '["a","b"]' })).toContain('必须是整数')
    expect(validateValueDef({ ...arrayDef, defaultValue: '[1,2]' })).toBe('')

    const structArray = {
      dataType: 'array',
      elementType: 'struct',
      elementCount: 1,
      fields: [{ key: 'osd_id', name: 'OSD编号', dataType: 'int' }]
    }
    expect(validateValueDef({ ...structArray, defaultValue: '[{}]' })).toContain('缺少字段 osd_id')
    expect(validateValueDef({ ...structArray, defaultValue: '[{"osd_id":1}]' })).toBe('')

    const structDef = { dataType: 'struct', fields: [{ key: 'osd_id', name: 'OSD编号', dataType: 'int' }] }
    expect(validateValueDef({ ...structDef, defaultValue: '{"osd_size":1}' })).toContain('未定义的字段')
    expect(validateValueDef({ ...structDef, defaultValue: '{"osd_id":1}' })).toBe('')
  })
})
