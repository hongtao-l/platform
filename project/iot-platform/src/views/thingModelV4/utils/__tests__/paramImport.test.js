import { describe, it, expect } from 'vitest'
import { parseParamImport } from '../paramImport'

describe('paramImport', () => {
  it('解析 params 包装与裸数组', () => {
    const wrapped = parseParamImport(JSON.stringify({
      params: [
        { key: 'temperature', name: '温度', dataType: 'double', accessMode: 'r', min: -20, max: 60, step: 0.1 },
        { key: 'humidity', name: '湿度', dataType: 'int', accessMode: 'r', min: 0, max: 100 }
      ]
    }))
    expect(wrapped.errors).toEqual([])
    expect(wrapped.list).toHaveLength(2)
    expect(wrapped.list[0].key).toBe('temperature')

    const bare = parseParamImport(JSON.stringify([
      { key: 'switch', name: '开关', dataType: 'boolean' }
    ]))
    expect(bare.errors).toEqual([])
    expect(bare.list).toHaveLength(1)
  })

  it('顶层结构与 JSON 非法时报错', () => {
    expect(parseParamImport('{').errors[0]).toContain('JSON 解析失败')
    expect(parseParamImport('').errors[0]).toContain('请粘贴')
    expect(parseParamImport('{"foo":[]}').errors[0]).toContain('params')
    expect(parseParamImport('{"params":[]}').errors[0]).toContain('不能为空')
  })

  it('参数标识、名称与类型校验', () => {
    const result = parseParamImport(JSON.stringify([
      { key: '1bad', name: '温', dataType: 'foo' },
      { key: 'aa', name: '温度', dataType: 'int', min: '0', defaultValue: 1 },
      { key: 'bb', name: '配置', dataType: 'struct', fields: [{ key: 'cc', name: '丙丙', dataType: 'int' }] },
      { key: 'bb', name: '配置2', dataType: 'struct', fields: [{ key: 'cc', name: '丙丙', dataType: 'int' }] },
      { key: 'dd', name: '非法字段', dataType: 'struct', fields: [{ key: 'ee', name: '字段', dataType: 'foo' }] }
    ]))
    const text = result.errors.join('\n')
    expect(text).toContain('参数标识需以字母开头')
    expect(text).toContain('参数名称长度需为 2~50')
    expect(text).toContain('不支持的数据类型 foo')
    expect(text).toContain('min 必须是数字')
    expect(text).toContain('defaultValue 必须是字符串')
    expect(text).toContain('参数标识重复 bb')
    expect(text).toContain('参数标识重复 cc')
    expect(text).toContain('字段不支持的数据类型 foo')
  })

  it('与已有参数标识冲突时报错', () => {
    const result = parseParamImport(JSON.stringify([
      { key: 'temperature', name: '温度', dataType: 'int' }
    ]), { existingKeys: ['temperature', 'config'] })
    expect(result.errors.join('\n')).toContain('参数标识与已有参数重复 temperature')
  })

  it('导入前清理无关配置与嵌套默认值，并按能力项类型处理 accessMode', () => {
    const property = parseParamImport(JSON.stringify({
      params: [{
        key: 'num',
        name: '数值',
        dataType: 'int',
        accessMode: 'rw',
        enum: [{ name: '开', value: 1 }],
        limit: 8,
        elementType: 'struct',
        elementCount: 2,
        fields: [{ key: 'aa', name: '甲甲', dataType: 'int', defaultValue: '1' }]
      }]
    }), { capabilityType: 1 })
    expect(property.errors).toEqual([])
    const param = property.list[0]
    expect(param.accessMode).toBe('rw')
    expect(param.enum).toEqual([])
    expect(param.limit).toBeNull()
    expect(param.elementType).toBe('')
    expect(param.elementCount).toBeNull()
    expect(param.fields).toEqual([])

    const service = parseParamImport(JSON.stringify([
      { key: 'delay', name: '延迟', dataType: 'int', accessMode: 'rw' }
    ]), { capabilityType: 2 })
    expect(service.errors).toEqual([])
    expect(service.list[0].accessMode).toBeUndefined()
  })

  it('规范文档中的 AI 示例可直接解析', () => {
    const property = parseParamImport(JSON.stringify({
      params: [{
        key: 'tempCurrent',
        name: '当前温度',
        dataType: 'double',
        accessMode: 'r',
        unit: '℃',
        min: -20,
        max: 60,
        step: 0.1
      }]
    }), { capabilityType: 1 })
    expect(property.errors).toEqual([])

    const service = parseParamImport(JSON.stringify({
      params: [
        { key: 'brightness', name: '亮度', dataType: 'int', min: 1, max: 100 },
        { key: 'result', name: '结果', dataType: 'boolean' }
      ]
    }), { capabilityType: 2 })
    expect(service.errors).toEqual([])
  })

  it('数组默认值超过最大个数时报错', () => {
    const result = parseParamImport(JSON.stringify([
      {
        key: 'list',
        name: '列表',
        dataType: 'array',
        accessMode: 'rw',
        elementType: 'int',
        elementCount: 2,
        defaultValue: '[1,2,3]'
      }
    ]), { capabilityType: 1 })
    expect(result.errors.join('\n')).toContain('不能超过 2')
  })
})
