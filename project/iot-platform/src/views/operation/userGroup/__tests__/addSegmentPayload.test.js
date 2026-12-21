import { describe, it, expect } from 'vitest'
import {
  RULE_TYPE_OPTIONS,
  SEGMENT_CODE_PATTERN,
  buildAddSegmentPayload,
  buildAddSegmentRules,
  buildSegmentRules,
  buildUpdateSegmentPayload,
  getRuleTypeLabel,
} from '../helper.js'

describe('buildAddSegmentPayload', () => {
  it('商城分群：type 原样透传，名称/编码/描述去首尾空格', () => {
    const payload = buildAddSegmentPayload({
      type: 1,
      name: '  新客分群  ',
      code: '  mall_new_user ',
      description: '  商城位专用 ',
      ruleType: 3,
    })
    expect(payload).toEqual({
      type: 1,
      name: '新客分群',
      code: 'mall_new_user',
      description: '商城位专用',
      ruleType: 3,
    })
  })

  it('活动分群：type=4 保留，描述为空时归一为空串', () => {
    const payload = buildAddSegmentPayload({
      type: 4,
      name: '活动分群',
      code: 'act_spring',
      description: undefined,
      ruleType: 5,
    })
    expect(payload).toEqual({
      type: 4,
      name: '活动分群',
      code: 'act_spring',
      description: '',
      ruleType: 5,
    })
  })

  it('不修改传入对象', () => {
    const input = { type: 1, name: ' 名称 ', code: 'c_1', description: '', ruleType: 1 }
    buildAddSegmentPayload(input)
    expect(input.name).toBe(' 名称 ')
  })
})

describe('buildUpdateSegmentPayload', () => {
  it('只提交 id/name/description/ruleType，不提交编码与类型', () => {
    const payload = buildUpdateSegmentPayload({
      id: 7,
      type: 4,
      name: '  新名称  ',
      code: ' act_spring ',
      description: '  新描述 ',
      ruleType: 5,
    })
    expect(payload).toEqual({
      id: 7,
      name: '新名称',
      description: '新描述',
      ruleType: 5,
    })
    expect('code' in payload).toBe(false)
    expect('type' in payload).toBe(false)
  })

  it('描述为空时归一为空串', () => {
    const payload = buildUpdateSegmentPayload({ id: 1, name: '分群', description: undefined, ruleType: 2 })
    expect(payload.description).toBe('')
  })
})

describe('buildSegmentRules', () => {
  it('新增态编码必填并校验格式', () => {
    const rules = buildSegmentRules()
    expect(rules.code[0].required).toBe(true)
    expect(rules.code[1].pattern).toBe(SEGMENT_CODE_PATTERN)
  })

  it('编辑态编码不校验，名称与规则类型仍必填', () => {
    const rules = buildSegmentRules(true)
    expect(rules.code).toEqual([])
    expect(rules.name[0].required).toBe(true)
    expect(rules.ruleType[0].required).toBe(true)
  })

  it('编辑态不修改新增态规则对象', () => {
    const addRules = buildSegmentRules()
    buildSegmentRules(true)
    expect(addRules.code.length).toBe(2)
  })
})

describe('SEGMENT_CODE_PATTERN', () => {
  it.each(['mall_new_user', 'act.spring', 'ug-active', 'A1'])('接受合法编码 %s', (code) => {
    expect(SEGMENT_CODE_PATTERN.test(code)).toBe(true)
  })

  it.each(['', '含中文', 'has space', 'bad!char'])('拒绝非法编码 %s', (code) => {
    expect(SEGMENT_CODE_PATTERN.test(code)).toBe(false)
  })

  it('拒绝超过 64 位', () => {
    expect(SEGMENT_CODE_PATTERN.test('a'.repeat(65))).toBe(false)
  })
})

describe('buildAddSegmentRules', () => {
  it('名称、编码、规则类型均必填', () => {
    const rules = buildAddSegmentRules()
    expect(rules.name[0].required).toBe(true)
    expect(rules.code[0].required).toBe(true)
    expect(rules.ruleType[0].required).toBe(true)
  })

  it('编码规则复用同一正则', () => {
    const rules = buildAddSegmentRules()
    expect(rules.code[1].pattern).toBe(SEGMENT_CODE_PATTERN)
  })
})

describe('getRuleTypeLabel', () => {
  it('命中选项时返回中文文案', () => {
    expect(getRuleTypeLabel(3)).toBe('按活跃度')
  })

  it('未命中返回占位符', () => {
    expect(getRuleTypeLabel(undefined)).toBe('-')
    expect(getRuleTypeLabel(99)).toBe('-')
  })

  it('选项覆盖 1~5', () => {
    expect(RULE_TYPE_OPTIONS.map((o) => o.value)).toEqual([1, 2, 3, 4, 5])
  })
})
