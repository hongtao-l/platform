import { describe, it, expect } from 'vitest'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

/**
 * AppPlatformCascader 的 props 契约与调用点传参护栏。
 *
 * 为什么需要这组用例（2026-09-23 用户联调反馈的真实缺陷）：
 *   「"选择下单应用"无法勾选多个 app，勾选第二个时第一个自动被取消」
 *
 * 根因：组件用**数组语法** `defineProps([...])` 声明 props → 没有类型信息 →
 * Vue **不会**把裸属性编译出的 `multiple: ""` 强转成 `true`
 * （@vue/runtime-core normalizePropsOptions 仅在 propType 含 Boolean 时置 shouldCast，
 *   resolvePropValue 只在该标记为真时做 "" → true）→ 组件内 `props.multiple` 为 falsy →
 *   a-tree-select 静默退化为单选。
 *
 * 旧用例只断言了源码里「写了 multiple」这一**字面量**，无法证明它生效，故本组用例改为断言
 * ① 编译产物中的 props 声明形态（对象语法 + Boolean 类型）；② 页面传给组件的编译产物值。
 *
 * 注意：本仓未安装 @vue/test-utils / jsdom，且直接 import 该 SFC 会连带加载 antdv-next
 * （其内部 `dayjs/plugin/advancedFormat` 无扩展名导入在 vitest 下无法解析），
 * 故这里用 vue/compiler-sfc（@vue/compiler-sfc 的 re-export，本仓未单装该包）对**真实源文件**做编译期断言，而不是挂载渲染。
 * 声明为未覆盖项的「真实勾选交互」见单元测试文档 §6。
 */

const here = dirname(fileURLToPath(import.meta.url))
const repoFile = (rel) => readFileSync(resolve(here, rel), 'utf8')

const CASCADER = '../appPlatformCascader.vue'
const SEARCH_FORM = '../../../views/order/services/searchForm.vue'

/** 编译 SFC 的 `<script setup>`，返回去掉注释后的产物（便于断言 props 声明形态） */
function compileSetup(src, filename) {
    const { descriptor, errors } = parse(src, { filename })
    if (errors.length) throw new Error(`${filename} 解析失败: ${errors[0].message}`)
    const out = compileScript(descriptor, { id: 'test-probe' })
    return out.content.replace(/\/\*[\s\S]*?\*\//g, '') // 去掉 /*@__PURE__*/ 之类注释
}

/** 编译 SFC 的 template，返回渲染函数源码 */
function compileTpl(src, filename) {
    const { descriptor, errors } = parse(src, { filename })
    if (errors.length) throw new Error(`${filename} 解析失败: ${errors[0].message}`)
    return compileTemplate({ source: descriptor.template.content, filename, id: 'test-probe' }).code
}

/**
 * 模板里的组件标签名 → 编译产物中的局部变量名（编译器 toValidAssetId 规则：非字母数字换成下划线）。
 * 例如 `AppPlatformCascader` → `_component_AppPlatformCascader`。
 */
const assetVar = (tag) => `_component_${tag.replace(/[^a-zA-Z0-9]/g, '_')}`

/**
 * 取出「创建本组件 vnode」那一段 props 源码。
 *
 * ⚠️ 必须按**确切的变量名**定位，不能用 /cascader/ 模糊匹配：
 * `searchForm.vue` 里还有两个 antd 内置 `<a-cascader>`（订单来源、应用方向），
 * 模糊匹配会把它们一起捞进来，任何一个带上 multiple 就会让断言**假通过**。
 * 同时注意不能直接 indexOf 组件名 —— 编译产物顶部有 _resolveComponent("...") 声明，会先命中它。
 */
function cascaderVNodeProps(compiled, tag, file) {
    const marker = `_createVNode(${assetVar(tag)},`
    const at = compiled.indexOf(marker)
    expect(at, `${file} 中未找到 <${tag}> 的 vnode 创建（调用点写法变了？请同步本用例）`).toBeGreaterThan(-1)
    return compiled.slice(at, at + 600)
}

/** 取出编译产物里 `_mergeModels({...}, {model 定义})` 的第一个对象（即 defineProps 的声明） */
function declaredPropsChunk(compiled) {
    const start = compiled.indexOf('_mergeModels(')
    expect(start, '编译产物中未找到 _mergeModels(props, models)').toBeGreaterThan(-1)
    const end = compiled.indexOf('"modelValue"', start)
    return compiled.slice(start, end > start ? end : start + 800)
}

// ============================================================================
// ① 组件 props 契约：布尔 prop 必须声明 Boolean 类型，才能吃下裸属性
// ============================================================================
describe('appPlatformCascader.vue · props 契约（本次缺陷的根因护栏）', () => {
    const compiled = compileSetup(repoFile(CASCADER), 'appPlatformCascader.vue')
    const props = declaredPropsChunk(compiled)

    it('props 必须用**对象语法**声明（数组语法没有类型信息 → 裸属性不会强转成 true）', () => {
        // 反面：`defineProps(['disabled', 'multiple', ...])` 会编译成 `props: [...]`
        expect(
            compiled,
            'props 使用了数组语法：裸属性 `multiple` 编译产物为 `multiple: ""`（falsy），' +
            '组件会静默退化为单选（勾选第二个会取消第一个）。必须改为带 type 的对象声明。',
        ).not.toMatch(/props:\s*\[/)
        expect(props).toMatch(/multiple:\s*\{/)
    })

    it('multiple 声明为 Boolean（Vue 仅在 Boolean 类型下做 "" → true 强转）', () => {
        expect(
            props,
            'multiple 必须是 { type: Boolean, default: false }：否则裸属性 multiple 传进来是 "" → 单选',
        ).toMatch(/multiple:\s*\{\s*type:\s*Boolean\s*,\s*default:\s*false\s*\}/)
    })

    it('disabled 同样声明为 Boolean（同类隐式强转问题，裸属性 disabled 也必须生效）', () => {
        expect(props).toMatch(/disabled:\s*\{\s*type:\s*Boolean\s*,\s*default:\s*false\s*\}/)
    })

    it('multiple 的默认值必须是 false：不传 multiple 的调用点（占位/自动分润搜索）保持单选', () => {
        expect(props).toMatch(/multiple:\s*\{[\s\S]*?default:\s*false/)
    })

    it('toCompanyId / configId / maxTagCount 的默认值必须是 undefined（不能是 null）', () => {
        // 组件用 `props.toCompanyId !== undefined` 区分「广告分润场景（等选完分润企业再加载应用）」；
        // 若默认成 null，该判断为真 → 会走错 getAvailableAppList 分支（携带空 toCompanyId 请求）
        for (const key of ['toCompanyId', 'configId', 'maxTagCount']) {
            expect(props, `${key} 缺少 default: undefined`).toMatch(
                new RegExp(`${key}:\\s*\\{[\\s\\S]*?default:\\s*undefined`),
            )
            expect(props, `${key} 的默认值不得为 null（会改变 toCompanyId !== undefined 的分支判断）`).not.toMatch(
                new RegExp(`${key}:\\s*\\{[\\s\\S]*?default:\\s*null`),
            )
        }
    })

    it('复选框能力仍由 multiple 驱动（tree-checkable 必须跟随 multiple）', () => {
        const src = repoFile(CASCADER)
        expect(src).toContain(':tree-checkable="multiple"')
        expect(src).toContain(':multiple="multiple"')
    })
})

// ============================================================================
// ② 本页传参：编译产物必须是布尔 true，不能是裸属性的 ""
// ============================================================================
describe('searchForm.vue · 「选择下单应用」传参（页面层护栏）', () => {
    const src = repoFile(SEARCH_FORM)
    const tpl = compileTpl(src, 'searchForm.vue')

    it('以显式布尔 `:multiple="true"` 挂载（不依赖框架隐式强转）', () => {
        const line = src.split('\n').find(l => l.includes('AppPlatformCascader v-model:identifier'))
        expect(line, '未找到 AppPlatformCascader 用法').toBeTruthy()
        expect(line, '必须写 :multiple="true"（裸属性 multiple 依赖组件的 Boolean 声明，见①）').toContain(':multiple="true"')
        expect(line).toContain('v-model:identifier="appIds"')
        expect(line).toContain('max-tag-count')
    })

    it('编译产物里传给组件的 multiple 必须是 true（**不得**是裸属性的 ""）', () => {
        const chunk = cascaderVNodeProps(tpl, 'AppPlatformCascader', 'searchForm.vue')
        expect(chunk, '编译产物里 multiple 不是布尔 true（很可能被写回了裸属性）').toMatch(/multiple:\s*true/)
        expect(chunk, 'multiple 传参退化成了空字符串（裸属性），组件会静默变成单选').not.toMatch(/multiple:\s*""/)
    })
})

// ============================================================================
// ③ 同一根因下的既有调用点：多选意图必须继续被满足
// ============================================================================
describe('既有调用点的多选意图（本次根因修复的覆盖范围）', () => {
    const multiCallers = [
        { name: '订单搜索栏（本页）', file: SEARCH_FORM, tag: 'AppPlatformCascader' },
        { name: 'share/app/components/CreateShareDrawer.vue', file: '../../../views/share/app/components/CreateShareDrawer.vue', tag: 'appPlatformCascader' },
        { name: 'share/app/autoComponent/CreateShareDrawer.vue', file: '../../../views/share/app/autoComponent/CreateShareDrawer.vue', tag: 'appPlatformCascader' },
        {
            name: 'share/app/enterpriseComponent/CreateEnterpriseShareDrawer.vue',
            file: '../../../views/share/app/enterpriseComponent/CreateEnterpriseShareDrawer.vue',
            tag: 'appPlatformCascader',
        },
        { name: 'share/adProfit/config/components/ConfigFormDrawer.vue', file: '../../../views/share/adProfit/config/components/ConfigFormDrawer.vue', tag: 'app-platform-cascader' },
    ]

    it.each(multiCallers)('$name 仍以多选使用该组件', ({ file, tag }) => {
        const chunk = cascaderVNodeProps(compileTpl(repoFile(file), file), tag, file)
        expect(chunk, `${file} 丢失了 multiple`).toMatch(/multiple/)
    })

    it('三个分润应用表单要求数组值（证明它们与本次修复强耦合：单选写回标量会让 type: array 校验恒失败）', () => {
        for (const file of [
            '../../../views/share/app/components/CreateShareDrawer.vue',
            '../../../views/share/app/autoComponent/CreateShareDrawer.vue',
            '../../../views/share/app/enterpriseComponent/CreateEnterpriseShareDrawer.vue',
        ]) {
            const src = repoFile(file)
            expect(src, `${file} 的分润应用字段应为数组`).toMatch(/appPlatforms:\s*\[\]/)
            expect(src, `${file} 的分润应用校验应为 type: 'array'`).toMatch(/name="appPlatforms"|appPlatforms:\s*\[\{[\s\S]*?type:\s*'array'/)
            expect(src, `${file} 提交时按数组序列化`).toContain('JSON.stringify(form.value.appPlatforms)')
        }
    })

    it('自动分润搜索（单数 appId）保持单选：不得给它加 multiple', () => {
        const src = repoFile('../../../views/share/app/enterpriseAutoShare.vue')
        const line = src.split('\n').find(l => l.includes('appPlatformCascader v-model="searchForm.appId"'))
        expect(line, '未找到自动分润搜索的 cascader 用法').toBeTruthy()
        expect(line, '该调用点是单选语义（绑定单数 searchForm.appId），不得加 multiple').not.toContain('multiple')
    })
})
