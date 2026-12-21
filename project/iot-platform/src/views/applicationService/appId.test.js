import { describe, expect, it } from 'vitest'
import { APP_ID_CHARSET, isValidAppIdChars, validateAppId } from './appId.js'

/*
	创建 App 版本时 AppID 的纯函数单测。

	这里锁的是「可编辑但位数不变」的核心规则：
	- 接口返回 16 位 → 用户只能保留 16 位；
	- 字符集与后端生成器一致（排除 I/L/O/0/1）；
	- 空值 / 非法字符给出可读提示。
*/

describe('AppID 字符集', () => {
  it('包含 55 个字符，且排除易混淆字符', () => {
    expect(APP_ID_CHARSET).toHaveLength(55)
    for (const ch of ['I', 'O', 'i', 'l', 'o', '0', '1']) {
      expect(APP_ID_CHARSET.includes(ch)).toBe(false)
    }
    for (const ch of ['A', 'L', 'z', '2', '9']) {
      expect(APP_ID_CHARSET.includes(ch)).toBe(true)
    }
  })

  it('isValidAppIdChars 拒绝空值与字符集外字符', () => {
    expect(isValidAppIdChars('')).toBe(false)
    expect(isValidAppIdChars('ABCDEFGHJKLMNPQR')).toBe(true)
    expect(isValidAppIdChars('ABCDEFGHIJKLMNOP')).toBe(false) // 含 I / O
    expect(isValidAppIdChars('ABCDEFGHJKLMNPQ0')).toBe(false) // 含 0
    expect(isValidAppIdChars('ABCDEFGHJKLMNPQ中')).toBe(false)
  })
})

describe('validateAppId', () => {
  it('接口返回 16 位时，16 位合法值通过', () => {
    const value = 'ABCDEFGHJKLMNPQR'
    expect(value).toHaveLength(16)
    expect(validateAppId(value, 16)).toBe('')
  })

  it('接口返回 16 位时，15 位/17 位都被拦截', () => {
    expect(validateAppId('ABCDEFGHJKLMNPQ', 16)).toBe('AppID 长度必须为 16 位')
    expect(validateAppId('ABCDEFGHJKLMNPQRS', 16)).toBe('AppID 长度必须为 16 位')
  })

  it('接口返回 17 位时，按 17 位校验', () => {
    expect(validateAppId('ABCDEFGHJKLMNPQRS', 17)).toBe('')
    expect(validateAppId('ABCDEFGHJKLMNPQR', 17)).toBe('AppID 长度必须为 17 位')
  })

  it('空值提示获取/输入', () => {
    expect(validateAppId('', 16)).toBe('请输入 AppID')
    expect(validateAppId(null, 16)).toBe('请输入 AppID')
  })

  it('非法字符提示字符集约束', () => {
    expect(validateAppId('ABCDEFGHJKLMNPQI', 16)).toBe(
      'AppID 只能包含字母和数字（不含 I、O、i、l、o、0、1）'
    )
    expect(validateAppId('ABCDEFGHJKLMNPQ ', 16)).toBe(
      'AppID 只能包含字母和数字（不含 I、O、i、l、o、0、1）'
    )
  })

  it('尚未拿到接口位数时只校验字符集', () => {
    expect(validateAppId('ABCDEFGHJKLMNPQR', 0)).toBe('')
    expect(validateAppId('ABCDEFGHJKLMNPQI', 0)).toBe(
      'AppID 只能包含字母和数字（不含 I、O、i、l、o、0、1）'
    )
  })
})
