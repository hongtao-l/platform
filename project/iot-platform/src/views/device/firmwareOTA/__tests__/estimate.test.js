import { describe, expect, it } from 'vitest'
import {
    buildEstimateDeviceCountPayload,
    formatEstimateDeviceCountText,
    shouldEstimateDeviceCount,
} from '../estimate'

describe('shouldEstimateDeviceCount', () => {
    it('全部设备且已选产品时触发', () => {
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 1, upgradeFirmwareVersionType: 0,
        })).toBe(true)
    })

    it('指定区域需同时已选国家码', () => {
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 2, upgradeFirmwareVersionType: 0, specifyCountry: [],
        })).toBe(false)
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 2, upgradeFirmwareVersionType: 0, specifyCountry: ['CN'],
        })).toBe(true)
    })

    it('指定设备范围不触发', () => {
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 3,
        })).toBe(false)
    })

    it('未选产品不触发', () => {
        expect(shouldEstimateDeviceCount({
            productId: null, upgradeScopeType: 1,
        })).toBe(false)
    })

    it('指定版本但未选版本时不触发', () => {
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 1, upgradeFirmwareVersionType: 1, specifyFirmwareVersion: ['  '],
        })).toBe(false)
        expect(shouldEstimateDeviceCount({
            productId: 'P1', upgradeScopeType: 1, upgradeFirmwareVersionType: 1, specifyFirmwareVersion: ['V1'],
        })).toBe(true)
    })
})

describe('buildEstimateDeviceCountPayload', () => {
    it('全部设备不限版本：版本与国家都传空数组', () => {
        expect(buildEstimateDeviceCountPayload({
            productId: 'P1',
            upgradeScopeType: 1,
            upgradeFirmwareVersionType: 0,
            specifyFirmwareVersion: ['V1'],
            specifyCountry: ['CN'],
        })).toEqual({
            productId: 'P1',
            upgradeScopeType: 1,
            upgradeFirmwareVersionType: 0,
            specifyFirmwareVersion: [],
            specifyCountry: [],
        })
    })

    it('指定区域指定版本：清洗并传递版本与国家码', () => {
        expect(buildEstimateDeviceCountPayload({
            productId: 'P1',
            upgradeScopeType: 2,
            upgradeFirmwareVersionType: 1,
            specifyFirmwareVersion: [' V1 ', 'V1', '', 'V2'],
            specifyCountry: [' CN ', 'US', 'CN'],
        })).toEqual({
            productId: 'P1',
            upgradeScopeType: 2,
            upgradeFirmwareVersionType: 1,
            specifyFirmwareVersion: ['V1', 'V2'],
            specifyCountry: ['CN', 'US'],
        })
    })
})

describe('formatEstimateDeviceCountText', () => {
    it('不展示时返回空串', () => {
        expect(formatEstimateDeviceCountText({ visible: false })).toBe('')
    })

    it('查询中 / 失败 / 成功文案', () => {
        expect(formatEstimateDeviceCountText({ visible: true, loading: true })).toBe('预估覆盖设备：查询中…')
        expect(formatEstimateDeviceCountText({ visible: true, error: true })).toBe('预估覆盖设备：获取失败')
        expect(formatEstimateDeviceCountText({ visible: true, count: 123 })).toBe('预估覆盖设备：123 台')
        expect(formatEstimateDeviceCountText({ visible: true, count: null })).toBe('预估覆盖设备：0 台')
    })
})
