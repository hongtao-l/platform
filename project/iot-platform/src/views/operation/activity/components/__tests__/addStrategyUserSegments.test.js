import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 活动策略添加/编辑抽屉「投放用户分群改为非必填」护栏（活动位运营-技术方案 §10.1）
 *
 * 需求：「/operation/activity 添加活动策略，投放用户分群改为非必填」。
 *
 * **为什么用源码断言而不是渲染断言**：本仓库前端测试环境没有 `@vue/test-utils`
 * （`front/package.json` 只有 vitest，测试均为模块级），而「分群是否必填」只体现在
 * `formRules`、`validateFields` 字段列表与模板 `required` 标记三处构造上，没有可导出的纯函数。
 * 因此沿用 `views/cost/trafficBill/index.test.js` 已建立的源码扫描手法：把 SFC 原文读进来断言，
 * 这样「有人把必填规则加回来」「有人把 userSegments 塞回下一步校验」都会在这里失败。
 *
 * 断言只针对代码构造（规则对象、字段名、模板属性），不针对注释措辞。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../AddStrategyDrawer.vue'), 'utf8')

describe('activity/AddStrategyDrawer · 投放用户分群选填', () => {
    it('formRules 中不再有 userSegments 的必填规则', () => {
        expect(SFC).not.toMatch(/userSegments:\s*\[\s*\{[^}]*required:\s*true/)
    })

    it('Step2「下一步」校验字段不含 userSegments，且其余必填项仍在', () => {
        const step2Call = SFC.match(/validateFields\(\[[^\]]*popupInterval[^\]]*\]\)/)
        expect(step2Call).not.toBeNull()
        expect(step2Call[0]).not.toContain('userSegments')
        expect(step2Call[0]).toContain('popupInterval')
        expect(step2Call[0]).toContain('regions')
        expect(step2Call[0]).toContain('appCodes')
    })

    it('表单项不再标 required，并给出选填提示', () => {
        expect(SFC).not.toMatch(/<a-form-item label="投放用户分群"[^>]*\srequired[\s>]/)
        expect(SFC).toContain('<a-form-item label="投放用户分群" name="userSegments">')
        expect(SFC).toContain('选填，不选择则不限制用户分群')
    })

    it('提交时仍原样带上 userSegments（编辑清空分群会传空数组）', () => {
        expect(SFC).toMatch(/userSegments:\s*formData\.value\.userSegments/)
        expect(SFC).toMatch(/<a-checkbox-group v-model:value="formData\.userSegments"/)
    })
})
