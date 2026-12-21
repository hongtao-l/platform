import { describe, it, expect } from 'vitest'
import { buildToolListQuery } from '../helper.js'

describe('buildToolListQuery', () => {
  it('版本号去除首尾空格后作为查询条件', () => {
    expect(buildToolListQuery({ version: '  1.2.0  ', page: 1, pageSize: 10 })).toEqual({
      version: '1.2.0',
      page: 1,
      pageSize: 10,
    })
  })

  it('版本号为空串/纯空格/缺省时不传 version', () => {
    expect(buildToolListQuery({ version: '', page: 1, pageSize: 10 })).toEqual({ page: 1, pageSize: 10 })
    expect(buildToolListQuery({ version: '   ', page: 2, pageSize: 20 })).toEqual({ page: 2, pageSize: 20 })
    expect(buildToolListQuery()).toEqual({ page: 1, pageSize: 10 })
  })

  it('非法页码/每页数量兜底为 1 / 10', () => {
    expect(buildToolListQuery({ page: 0, pageSize: 0 })).toEqual({ page: 1, pageSize: 10 })
    expect(buildToolListQuery({ page: -3, pageSize: -5 })).toEqual({ page: 1, pageSize: 10 })
    expect(buildToolListQuery({ page: undefined, pageSize: undefined })).toEqual({ page: 1, pageSize: 10 })
  })
})
