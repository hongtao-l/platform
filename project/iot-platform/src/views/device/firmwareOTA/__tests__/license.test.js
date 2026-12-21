import { describe, expect, it } from 'vitest'
import { buildInvalidLicenseConfirm, parseLicenseInput } from '../license'

describe('parseLicenseInput', () => {
    it('空输入返回空数组', () => {
        expect(parseLicenseInput('')).toEqual([])
        expect(parseLicenseInput(undefined)).toEqual([])
    })

    it('按行拆分并去除首尾空白、丢弃空行', () => {
        expect(parseLicenseInput(' L1 \n\n  L2\t\n')).toEqual(['L1', 'L2'])
    })

    it('重复 License 按首次出现顺序去重', () => {
        expect(parseLicenseInput('L2\nL1\nL2\n L1 ')).toEqual(['L2', 'L1'])
    })

    it('兼容 CRLF 换行', () => {
        expect(parseLicenseInput('L1\r\nL2\r\n')).toEqual(['L1', 'L2'])
    })
})

describe('buildInvalidLicenseConfirm', () => {
    it('摘要包含非法数量与合法数量', () => {
        const { summary } = buildInvalidLicenseConfirm(['BAD1', 'BAD2'], 3)
        expect(summary).toContain('以下 2 个 License 不属于所选产品')
        expect(summary).toContain('仅对 3 个合法 License 生效')
        expect(summary).toContain('不计入覆盖设备数')
    })

    it('仅展示非法 License，按顿号连接', () => {
        const { licenseText } = buildInvalidLicenseConfirm(['BAD1', 'BAD2'], 1)
        expect(licenseText).toBe('BAD1、BAD2')
    })

    it('超过 20 个时折叠为「等共 N 个」', () => {
        const invalid = Array.from({ length: 25 }, (_, i) => `BAD${i + 1}`)
        const { licenseText } = buildInvalidLicenseConfirm(invalid, 0)
        expect(licenseText).toBe(`${invalid.slice(0, 20).join('、')} 等共 25 个`)
    })
})
