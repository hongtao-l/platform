import { describe, it, expect } from 'vitest'
import {
  buildCompileLogFileName,
  buildToolchainDemoFileName,
  buildToolchainDemoUrl,
  TOOLCHAIN_DEMO_SOURCE,
} from '../constants.js'

describe('buildCompileLogFileName', () => {
  it('以「编译任务日志-流水号.log」命名，替代原先不可辨识的雪花 ID 文件名', () => {
    expect(buildCompileLogFileName({ serialNumber: '2102958958963597312' })).toBe(
      '编译任务日志-2102958958963597312.log'
    )
  })

  it('流水号为空串 / null / undefined 时退回任务 ID', () => {
    expect(buildCompileLogFileName({ serialNumber: '', id: 88 })).toBe('编译任务日志-88.log')
    expect(buildCompileLogFileName({ serialNumber: null, id: 88 })).toBe('编译任务日志-88.log')
    expect(buildCompileLogFileName({ serialNumber: undefined, id: 88 })).toBe('编译任务日志-88.log')
  })

  it('流水号与任务 ID 均缺失时兜底为 compile，不产生空文件名', () => {
    expect(buildCompileLogFileName({})).toBe('编译任务日志-compile.log')
    expect(buildCompileLogFileName({ id: 0 })).toBe('编译任务日志-compile.log')
  })

  it('row 为 null / undefined 时不抛异常', () => {
    expect(buildCompileLogFileName(null)).toBe('编译任务日志-compile.log')
    expect(buildCompileLogFileName(undefined)).toBe('编译任务日志-compile.log')
  })

  it('文件名固定以 .log 结尾且前缀为「编译任务日志-」', () => {
    const name = buildCompileLogFileName({ serialNumber: 'CT202609240001' })
    expect(name.endsWith('.log')).toBe(true)
    expect(name.startsWith('编译任务日志-')).toBe(true)
  })
})

describe('buildToolchainDemoUrl', () => {
  it('base 为 "/" 时拼出根路径下的静态资源地址（生产默认 base）', () => {
    expect(buildToolchainDemoUrl('/')).toBe('/demo.zip')
  })

  it('base 不带尾斜杠时自动补上分隔符，不出现 /demo.zip 之外的畸形路径', () => {
    expect(buildToolchainDemoUrl('/admin')).toBe('/admin/demo.zip')
  })

  it('base 带尾斜杠时原样拼接，不产生重复斜杠', () => {
    expect(buildToolchainDemoUrl('/admin/')).toBe('/admin/demo.zip')
    expect(buildToolchainDemoUrl('/admin/demo.zip')).not.toContain('//')
  })

  it('多级子路径部署同样成立', () => {
    expect(buildToolchainDemoUrl('/a/b/')).toBe('/a/b/demo.zip')
    expect(buildToolchainDemoUrl('/a/b')).toBe('/a/b/demo.zip')
  })

  it('base 缺失（undefined/null/空串）时不拼出 undefined/demo.zip 这类畸形地址', () => {
    // 仅断言"不产生畸形地址"，不规定兜底成绝对还是相对路径（避免过度约束实现）
    for (const base of [undefined, null, '']) {
      const url = buildToolchainDemoUrl(base)
      expect(url.endsWith(TOOLCHAIN_DEMO_SOURCE)).toBe(true)
      expect(url).not.toMatch(/undefined|null/)
    }
  })

  it('地址末端恒为静态资源名，且不含未替换的占位符', () => {
    const url = buildToolchainDemoUrl('/admin/')
    expect(url.endsWith(`/${TOOLCHAIN_DEMO_SOURCE}`)).toBe(true)
    expect(url).not.toMatch(/undefined|null|\[object/)
  })
})

describe('buildToolchainDemoFileName', () => {
  it('下载文件名为「编译链目录结构demo.zip」，与裸 demo.zip 区分开', () => {
    expect(buildToolchainDemoFileName()).toBe('编译链目录结构demo.zip')
    expect(buildToolchainDemoFileName()).not.toBe(TOOLCHAIN_DEMO_SOURCE)
  })

  it('无需额外参数即可调用（下载名与静态资源名解耦，互不影响）', () => {
    expect(buildToolchainDemoFileName.length).toBe(0)
  })

  it('文件名以 .zip 结尾且只出现一次后缀，不出现 .zip.zip', () => {
    const name = buildToolchainDemoFileName()
    expect(name.endsWith('.zip')).toBe(true)
    expect(name.endsWith('.zip.zip')).toBe(false)
    expect(name.split('.zip')).toHaveLength(2)
  })

  it('文件名非空且不含路径分隔符（否则浏览器会丢弃 download 属性）', () => {
    const name = buildToolchainDemoFileName()
    expect(name.length).toBeGreaterThan(0)
    expect(name).not.toContain('/')
    expect(name).not.toContain('\\')
  })
})

