import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 角色权限面板护栏
 *
 * 需求：
 * - 菜单一行；按钮另起一行横向排列，首行缩进两个字符；
 * - 已停用菜单（status=0）标红，鼠标移入气泡提示停用菜单的完整路径；
 * - 平台/企业辨识标签展示保持；
 * - 菜单说明小字 tag 超长省略。
 *
 * 三处角色弹窗（insideRole / companyRole / companyAdmin RoleFormModal）共用该组件。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../../components/MenuPermissionPanel.vue'), 'utf8')

describe('MenuPermissionPanel · 菜单权限面板', () => {
    it('菜单行按 status 渲染停用状态', () => {
        expect(SFC).toContain('showStatus && row.node.status === 0')
    })

    it('已停用菜单标红并使用完整路径气泡', () => {
        expect(SFC).toContain('菜单已停用：')
        expect(SFC).toContain('pathOf(row.node)')
        expect(SFC).toContain('pathOf(btn)')
        expect(SFC).toContain('showStatus && btn.status === 0')
        expect(SFC).toContain('class="perm-name menu-disabled"')
        expect(SFC).toMatch(/\.menu-disabled\s*\{[^}]*color:\s*#ff4d4f/)
    })

    it('辨识标签渲染保持原样', () => {
        expect(SFC).toContain('row.node.identifyTags?.length')
        expect(SFC).toContain('IDENTIFY_TAG_MAP[t]?.color')
    })

    it('按钮另起一行、横向换行并缩进两个字符', () => {
        expect(SFC).toContain('class="perm-buttons"')
        expect(SFC).toMatch(/\.perm-buttons\s*\{[^}]*flex-wrap:\s*wrap/)
        expect(SFC).toMatch(/\.perm-buttons\s*\{[^}]*padding-left:\s*2em/)
    })

    it('功能说明使用黄色醒目字体并超长省略', () => {
        expect(SFC).toContain('class="menu-remark-text"')
        expect(SFC).toContain('功能说明：')
        expect(SFC).toMatch(/\.menu-remark-text\s*\{[^}]*color:\s*#d48806/)
        expect(SFC).toMatch(/\.menu-remark-text\s*\{[^}]*text-overflow:\s*ellipsis/)
    })

    it('目录支持展开收起', () => {
        expect(SFC).toContain('toggleExpand')
        expect(SFC).toContain('class="perm-expand"')
        expect(SFC).toContain('visibleRows')
        expect(SFC).toMatch(/\.expand-icon\.is-collapsed\s*\{[^}]*rotate\(-90deg\)/)
    })

    it('下级菜单在层级基础上额外缩进', () => {
        expect(SFC).toContain('rowPadding')
        expect(SFC).toContain("row.depth > 0 ? 16 : 0")
    })
})
