import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 产品 App 默认配置「设备预唤醒」护栏（设备预唤醒-技术方案）
 *
 * 需求：产品 → App 配置 → 默认生效配置 新增「设备预唤醒」开关，
 * 保存进 product.default_config 的 `DevicePreWake` 字段（1-开启，0-关闭）。
 *
 * 沿用仓库既有源码扫描手法（无 @vue/test-utils）：把 SFC 原文读进来断言，
 * 保证「初始值兜底 0」「开关绑定 0/1」「全量提交 defaultConfig」不会被改坏。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../defaultConfig.vue'), 'utf8')

describe('product/appConfig/defaultConfig · 设备预唤醒', () => {
    it('config 初始值包含 DevicePreWake: 0（旧数据缺字段时默认关闭）', () => {
        expect(SFC).toMatch(/DevicePreWake:\s*0/)
    })

    it('模板开关绑定 DevicePreWake，取值为 1/0', () => {
        expect(SFC).toContain('v-model:checked="config.DevicePreWake"')
        expect(SFC).toMatch(/:checked-value="1"\s+:un-checked-value="0"/)
    })

    it('展示需求给定的提示文案', () => {
        expect(SFC).toContain('开启后，APP 进入首页时会自动唤醒该产品下的设备，减少打开时的等待时间。')
        expect(SFC).toContain('频繁唤醒会增加设备耗电与流量消耗。')
    })

    it('保存时随 defaultConfig 全量提交（后端 AddAppProductConfig 取请求体）', () => {
        expect(SFC).toMatch(/saveAppConfigAPI\(\{\s*productId:\s*props\.productId,\s*defaultConfig:\s*config\.value\s*\}\)/)
    })
})
