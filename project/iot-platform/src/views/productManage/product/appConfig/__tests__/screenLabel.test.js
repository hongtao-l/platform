import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 产品 App 默认配置「画面标签配置」护栏（画面标签配置需求）
 *
 * 需求：产品 → App 功能配置 → 默认配置 新增「画面标签配置」：
 * - 总开关「是否显示画面标签」默认关闭，不做强制多目校验；与产品开发「镜头配置」解耦，先选原始流路数（1~7 路）再按 Camera 0~N-1 顺序逐路配置；
 * - 开关开启后按所选路数逐路选名称枚举（含「不显示」，默认不显示，必选）；
 * - 随默认配置全量保存，APP 下次拉取生效。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../defaultConfig.vue'), 'utf8')
const MOCK = readFileSync(resolve(HERE, '../../../../../mock/handlers/productManage.js'), 'utf8')

describe('product/appConfig/defaultConfig · 画面标签配置', () => {
    it('初始值包含 ScreenLabel（默认关闭、未选原始流路数）', () => {
        expect(SFC).toContain('ScreenLabel: createEmptyScreenLabel()')
        expect(SFC).toContain('return { Enabled: 0, Count: 0, Labels: [] }')
    })

    it('名称枚举包含 12 项（不显示 + 3 类枪球 + 4 类镜头 + 画面一~四）', () => {
        const values = [...SFC.matchAll(/\{ label: '([^']+)', value: '([a-z0-9]+)' \}/g)].map(m => m[1])
        expect(values).toEqual(expect.arrayContaining([
            '不显示', '追踪球机', '固定球机', '枪机', '广角', '全景', '长焦', '细节',
            '画面一', '画面二', '画面三', '画面四',
        ]))
    })

    it('总开关绑定 ScreenLabel.Enabled，不做强制多目校验也不依赖镜头配置', () => {
        expect(SFC).toContain('v-model:checked="config.ScreenLabel.Enabled"')
        expect(SFC).not.toContain('canEnableScreenLabel')
        expect(SFC).not.toContain('lensLoadError')
        expect(SFC).not.toContain('仅多目产品支持画面标签')
    })

    it('先选原始流路数（1~7 路），再按 Camera 0~N-1 顺序逐路渲染名称下拉', () => {
        expect(SFC).toContain('v-model:value="config.ScreenLabel.Count"')
        expect(SFC).toContain(':options="LABEL_COUNT_OPTIONS"')
        expect(SFC).toContain('@change="onLabelCountChange"')
        expect(SFC).toContain('v-for="camId in labelCameraIds"')
        expect(SFC).toContain('v-model:value="config.ScreenLabel.Labels[camId]"')
        expect(SFC).toContain('CAMERA_IDS.slice(0, config.value.ScreenLabel.Count || 0)')
        expect(SFC).not.toContain('getProductDevelopConfigAPI')
        expect(SFC).not.toContain('lensList')
    })

    it('右侧提供 Fanco 样式 APP 预览并与配置实时联动', () => {
        expect(SFC).toContain('class="app-preview-panel"')
        expect(SFC).toContain('APP 预览（Fanco）')
        expect(SFC).toContain('previewLabels')
        expect(SFC).toContain('previewCamIds')
        expect(SFC).toContain('previewMode')
        expect(SFC).toContain('aspect-ratio: 16 / 9')
        expect(SFC).toContain('height: 585px')
    })

    it('预览联动其它默认配置项（分辨率/全彩/拼接拆分/假三目/插值/低电量/一键报警/播放限制）', () => {
        expect(SFC).toContain('previewChips')
        expect(SFC).toContain('resolutionLabel')
        expect(SFC).toContain('fullColorLabel')
        expect(SFC).toContain('splitMarksByCam')
        expect(SFC).toContain('previewTools')
        expect(SFC).toContain('isToolDisabled')
        expect(SFC).toContain('liveRestricted')
        expect(SFC).toContain('fanco-split-line')
        expect(SFC).toContain('fanco-play-alert')
        expect(SFC).toContain('低电量保护（禁用功能置灰）')
        expect(SFC).toMatch(/previewMode\.value === 'live' && config\.value\.PlayRestrictionFlag === 1/)
    })

    it('保存时校验：开关开启须选择原始流路数且每路名称合法，并随 defaultConfig 全量提交', () => {
        expect(SFC).toContain('请选择原始流路数')
        expect(SFC).toContain('请为 Camera ${invalidIndex} 选择画面标签')
        expect(SFC).toMatch(/saveAppConfigAPI\(\{\s*productId:\s*props\.productId,\s*defaultConfig:\s*config\.value\s*\}\)/)
    })

    it('mock 默认配置包含 ScreenLabel，且多目演示产品返回多镜头配置', () => {
        expect(MOCK).toContain('ScreenLabel: { Enabled: 0, Count: 0, Labels: [] }')
        expect(MOCK).toContain("MULTI_LENS_PRODUCT_MAP = { '100102': 4 }")
    })
})
