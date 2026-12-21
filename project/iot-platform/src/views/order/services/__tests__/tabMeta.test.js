import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
    ORDER_TABS,
    ORDER_TAB_VAS,
    ORDER_TAB_SHARE,
    ORDER_TAB_SHARE_PLATFORM,
    visibleTabs,
    isShareMode,
    PAYMENT_METHOD_COMPANY,
    PAYMENT_METHOD_PLATFORM,
    canRefundRow,
    canRefundTab,
    emptyText,
    toAppIds,
    buildQueryParams,
    packageInRow3,
    expandedRowCols,
} from '../tabMeta.js'

// 双 tab（App订单 / 分成订单）口径护栏。
//
// 本次改造的核心风险是「两个 tab 用错接口」，那会让某一侧查到另一侧的数据
// 或统计口径串台，且前端不会报错（只是数字不对）。这里把映射锁死。

describe('ORDER_TABS', () => {
    it('全量目录含三个 tab：App订单 → 分成订单 → 企业分成订单', () => {
        expect(ORDER_TABS.map(t => t.key)).toEqual([ORDER_TAB_VAS, ORDER_TAB_SHARE, ORDER_TAB_SHARE_PLATFORM])
        // 2026-09-23 用户口径：tab 文案「增值服务订单」→「App订单」
        // 2026-11-12 平台新增「企业分成订单」tab
        expect(ORDER_TABS.map(t => t.label)).toEqual(['App订单', '分成订单', '企业分成订单'])
    })

    it('文案变更不得连带改 key（改 key 会让已存库的列配置 vas_order_list 失效）', () => {
        expect(ORDER_TAB_VAS).toBe('vas')
        expect(ORDER_TAB_SHARE).toBe('share')
        expect(ORDER_TAB_SHARE_PLATFORM).toBe('share_platform')
        expect(ORDER_TABS[0].key).toBe('vas')
    })
})

describe('isShareMode（分成类 tab 判定）', () => {
    it('企业分成订单 / 平台企业分成订单均为 true', () => {
        expect(isShareMode(ORDER_TAB_SHARE)).toBe(true)
        expect(isShareMode(ORDER_TAB_SHARE_PLATFORM)).toBe(true)
    })

    it('App订单 / 未知 mode 为 false', () => {
        for (const mode of [ORDER_TAB_VAS, undefined, null, '', 'nope']) {
            expect(isShareMode(mode)).toBe(false)
        }
    })
})

describe('visibleTabs（账号身份决定可见 tab）', () => {
    it('企业账号：App订单 + 分成订单，不出现平台企业分成订单', () => {
        expect(visibleTabs(false).map(t => t.key)).toEqual([ORDER_TAB_VAS, ORDER_TAB_SHARE])
        expect(visibleTabs(false).map(t => t.label)).toEqual(['App订单', '分成订单'])
    })

    it('平台管理员：App订单 + 企业分成订单，不出现企业侧分成订单', () => {
        expect(visibleTabs(true).map(t => t.key)).toEqual([ORDER_TAB_VAS, ORDER_TAB_SHARE_PLATFORM])
        expect(visibleTabs(true).map(t => t.label)).toEqual(['App订单', '企业分成订单'])
        expect(visibleTabs(true).some(t => t.key === ORDER_TAB_SHARE)).toBe(false)
    })

    it('返回新数组，不得污染 ORDER_TABS（它是全量目录，tabsApi 装配键与单测都依赖它）', () => {
        const companyTabs = visibleTabs(false)
        expect(companyTabs).not.toBe(ORDER_TABS)
        companyTabs.pop()
        expect(ORDER_TABS).toHaveLength(3)

        const platformTabs = visibleTabs(true)
        expect(platformTabs).not.toBe(ORDER_TABS)
        platformTabs.push({ key: 'x', label: 'x' })
        expect(ORDER_TABS).toHaveLength(3)
    })

    it('不变量：任何入参下都包含 App订单 tab（配合 index.vue 的 activeTab 初值=vas，杜绝白屏）', () => {
        for (const input of [true, false, undefined, null, 0, '']) {
            const keys = visibleTabs(input).map(t => t.key)
            expect(keys, `isPlatform=${String(input)} 丢失了 App订单 tab`).toContain(ORDER_TAB_VAS)
            expect(keys.length, `isPlatform=${String(input)} 返回空列表`).toBeGreaterThan(0)
        }
    })

    it('身份未知（undefined / null）按企业账号处理 → App订单 + 分成订单（fail-open）', () => {
        expect(visibleTabs(undefined).map(t => t.key)).toEqual([ORDER_TAB_VAS, ORDER_TAB_SHARE])
        expect(visibleTabs(null).map(t => t.key)).toEqual([ORDER_TAB_VAS, ORDER_TAB_SHARE])
        // 反向断言：只有**明确为 true** 的平台身份才走平台分支
        expect(visibleTabs(undefined).map(t => t.key)).not.toEqual(visibleTabs(true).map(t => t.key))
    })
})

describe('tabsApi 接口装配（静态校验，避免引入请求链）', () => {
    // 这里刻意用源码文本断言而不 import tabsApi.js：
    // tabsApi.js 会 import @/api/order/services.js → alova → dayjs 插件，
    // 在测试环境会因第三方依赖解析问题导致整个 suite collect 失败。
    const here = dirname(fileURLToPath(import.meta.url))
    const apiSrc = readFileSync(resolve(here, '../../../../api/order/services.js'), 'utf8')
    const tabsApiSrc = readFileSync(resolve(here, '../tabsApi.js'), 'utf8')

    const DEFS = {
        list: ['getServicesOrderList', 'getShareOrderList'],
        statistics: ['getServicesOrderSummary', 'getShareOrderStatistics'],
        export: ['exportServicesOrder', 'exportShareOrderList'],
        packageOptions: ['getVasOrderPackageOptions', 'getShareOrderPackageOptions'],
        getViewConfig: ['getServicesTableViewConfig', 'getShareOrderListViewConfig'],
        setViewConfig: ['setServicesTableViewConfig', 'setShareOrderListViewConfig'],
    }

    it('两 tab 的六个能力装配的是两两不同的函数', () => {
        for (const [key, [vasFn, shareFn]] of Object.entries(DEFS)) {
            expect(tabsApiSrc, `${key} 未装配 vas`).toContain(`${key}: ${vasFn},`)
            expect(tabsApiSrc, `${key} 未装配 share`).toContain(`${key}: ${shareFn},`)
            expect(vasFn, `${key} 两 tab 装配了同一个函数`).not.toBe(shareFn)
        }
    })

    it('分成订单的六个接口都在 api 模块中定义，且路径以 /order/share 开头', () => {
        const PATHS = {
            getShareOrderList: '/order/share/list',
            exportShareOrderList: '/order/share/list/export',
            getShareOrderStatistics: '/order/share/statistics',
            getShareOrderPackageOptions: '/order/share/packageOptions',
            getShareOrderListViewConfig: '/order/share/list/viewConfig',
        }
        for (const [fn, path] of Object.entries(PATHS)) {
            expect(apiSrc, `${fn} 未定义`).toContain(`export function ${fn}(`)
            expect(apiSrc, `${fn} 路径不符`).toContain(path)
        }
        // setViewConfig 为 POST，路径与 getViewConfig 相同
        expect(apiSrc).toContain('export function setShareOrderListViewConfig(')
    })

    it('平台「企业分成订单」tab 与企业分成分成订单共用接口', () => {
        const platformBlock = tabsApiSrc.slice(tabsApiSrc.indexOf('[ORDER_TAB_SHARE_PLATFORM]'))
        expect(platformBlock).toContain('list: getShareOrderList,')
        expect(platformBlock).toContain('export: exportShareOrderList,')
        expect(platformBlock).not.toContain('getServicesOrderList')
    })

    it('增值服务订单 tab 不装配任何 /order/share 接口', () => {
        const vasBlock = tabsApiSrc.slice(
            tabsApiSrc.indexOf('[ORDER_TAB_VAS]'),
            tabsApiSrc.indexOf('[ORDER_TAB_SHARE]'),
        )
        expect(vasBlock, 'vas tab 混入了分成接口').not.toContain('Share')
        const shareBlock = tabsApiSrc.slice(tabsApiSrc.indexOf('[ORDER_TAB_SHARE]'))
        expect(shareBlock, 'share tab 混入了自有订单接口').not.toContain('getServicesOrderList')
    })
})

// 企业端 App订单 退款入口（2026-09-29）。
//
// 判据形态：**前端按行现算**（用户口径 —— 列表接口已返回 appCompanyId 与 paymentMethod，
// 不再需要后端额外下发 canRefund 字段）。前端这份判据是「可见性镜像」，
// 真正的授权守在后端 refundVasOrderLogic.go:53-59；两侧若分叉即出现
// 「按钮可见但提交报权限不足」的静默错配，故下面既锁死前端判据矩阵，也做一次两侧同源对照。

describe('canRefundRow（退款按钮 v-if 的唯一判据）', () => {
    const ME = 'C100'      // 当前登录企业
    const OTHER = 'C200'   // 他企业（分成企业所见订单的 appCompanyId）

    // 便捷构造：row 只需 appCompanyId / paymentMethod 两个字段（与列表接口契约一致）
    const row = (appCompanyId, paymentMethod) => ({ appCompanyId, paymentMethod })

    it('App订单 tab + 企业账号 + 本企业自有 + 企业自收款 → 渲染按钮（本次放开的场景）', () => {
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row(ME, PAYMENT_METHOD_COMPANY),
            isPlatform: false, currentCompanyId: ME,
        })).toBe(true)
    })

    it('App订单 tab + 企业账号 + 本企业自有 + 平台代收款 → 不渲染（钱由平台代收，退款应由平台发起）', () => {
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row(ME, PAYMENT_METHOD_PLATFORM),
            isPlatform: false, currentCompanyId: ME,
        })).toBe(false)
    })

    it('App订单 tab + 企业账号 + 他企业订单（分成企业）→ 不渲染', () => {
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row(OTHER, PAYMENT_METHOD_COMPANY),
            isPlatform: false, currentCompanyId: ME,
        })).toBe(false)
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row(OTHER, PAYMENT_METHOD_PLATFORM),
            isPlatform: false, currentCompanyId: ME,
        })).toBe(false)
    })

    it('App订单 tab + 平台账号 → 不受企业与收款方式限制（平台行为不得收紧）', () => {
        for (const r of [row(ME, PAYMENT_METHOD_COMPANY), row(ME, PAYMENT_METHOD_PLATFORM), row(OTHER, PAYMENT_METHOD_PLATFORM)]) {
            expect(canRefundRow({ mode: ORDER_TAB_VAS, row: r, isPlatform: true, currentCompanyId: '0' })).toBe(true)
        }
    })

    it('分成订单 tab 一律不渲染（企业不得对非自有订单发起退款）', () => {
        expect(canRefundRow({
            mode: ORDER_TAB_SHARE, row: row(ME, PAYMENT_METHOD_COMPANY),
            isPlatform: false, currentCompanyId: ME,
        })).toBe(false)
        expect(canRefundRow({
            mode: ORDER_TAB_SHARE, row: row(ME, PAYMENT_METHOD_COMPANY),
            isPlatform: true, currentCompanyId: '0',
        })).toBe(false)
    })

    it('未知 / 缺失 mode 一律不渲染', () => {
        for (const mode of [undefined, '', 'nope']) {
            expect(canRefundRow({ mode, row: row(ME, PAYMENT_METHOD_COMPANY), isPlatform: true })).toBe(false)
        }
    })

    it('企业账号缺少登录企业ID（上下文异常）→ 失败关闭', () => {
        for (const currentCompanyId of [undefined, null, '', '0']) {
            expect(canRefundRow({
                mode: ORDER_TAB_VAS, row: row('0', PAYMENT_METHOD_COMPANY),
                isPlatform: false, currentCompanyId,
            })).toBe(false)
        }
    })

    it('行缺失 / 关键字段缺失或脏值 → 一律不放行（失败关闭）', () => {
        const bad = [
            undefined, null, {},
            { appCompanyId: ME },                        // paymentMethod 缺失
            { paymentMethod: PAYMENT_METHOD_COMPANY },    // appCompanyId 缺失
            { appCompanyId: '', paymentMethod: PAYMENT_METHOD_COMPANY },
            { appCompanyId: ME, paymentMethod: 0 },
            { appCompanyId: ME, paymentMethod: 3 },
        ]
        for (const r of bad) {
            expect(canRefundRow({ mode: ORDER_TAB_VAS, row: r, isPlatform: false, currentCompanyId: ME })).toBe(false)
        }
    })

    it('无参数调用不抛异常且不放行（失败关闭）', () => {
        expect(canRefundRow()).toBe(false)
    })

    it('企业ID按字符串比较（数字/字符串混用不误判）', () => {
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row(1001, PAYMENT_METHOD_COMPANY),
            isPlatform: false, currentCompanyId: '1001',
        })).toBe(true)
        expect(canRefundRow({
            mode: ORDER_TAB_VAS, row: row('1001', PAYMENT_METHOD_COMPANY),
            isPlatform: false, currentCompanyId: 1001,
        })).toBe(true)
    })
})

describe('canRefundTab（退款弹窗挂载判据）', () => {
    it('App订单 tab 需挂载弹窗（平台与企业账号都要能退）', () => {
        expect(canRefundTab(ORDER_TAB_VAS)).toBe(true)
    })

    it('分成订单 tab 不挂载弹窗（连 DOM 都不应存在）', () => {
        expect(canRefundTab(ORDER_TAB_SHARE)).toBe(false)
    })

    it('平台企业分成订单 tab 不挂载弹窗', () => {
        expect(canRefundTab(ORDER_TAB_SHARE_PLATFORM)).toBe(false)
    })

    it('未知 mode 不挂载', () => {
        expect(canRefundTab(undefined)).toBe(false)
        expect(canRefundTab('nope')).toBe(false)
    })
})

describe('OrderTab 模板护栏（源码结构断言）', () => {
    // 刻意不 mount 组件：OrderTab 会引入 alova 请求链与 antdv 全量组件，
    // 在测试环境成本高且易碎。这里只钉死本次改造的核心不变量：判据接线必须唯一且走纯函数。
    const here = dirname(fileURLToPath(import.meta.url))
    const tabSrc = readFileSync(resolve(here, '../OrderTab.vue'), 'utf8')

    it('退款按钮 v-if 走 showRefundBtn(record)（内部委托 canRefundRow）', () => {
        expect(tabSrc).toContain('v-if="showRefundBtn(record)"')
        expect(tabSrc).toContain('canRefundRow({')
    })

    it('不得残留改造前的按角色开关 refundVisible；退款按钮不得退化为内联条件判断', () => {
        expect(tabSrc).not.toContain('refundVisible')
        expect(tabSrc).not.toContain('record.canRefund')
    })

    it('判据入参齐备：mode / isPlatform / currentCompanyId 均来自当前账号上下文', () => {
        expect(tabSrc).toContain('mode: props.mode,')
        expect(tabSrc).toContain('isPlatform: isPlatform.value,')
        expect(tabSrc).toContain('currentCompanyId: currentCompanyId.value,')
        expect(tabSrc).toContain('appStore.isPlatform')
        expect(tabSrc).toContain('appStore.companyId')
    })

    it('退款弹窗按 tab 挂载（canRefundTab）', () => {
        expect(tabSrc).toContain('<Refund v-if="refundTabVisible"')
        expect(tabSrc).toContain('canRefundTab(props.mode)')
    })

    it('已退款订单仍渲染按钮但禁用（isRefund>=1），与平台端现状一致', () => {
        expect(tabSrc).toContain(':disabled="record.isRefund >= 1 || Number(record.orderType) === 4"')
    })
})

describe('index.vue tab 可见性接线（源码结构断言）', () => {
    // 判定本身在 visibleTabs（已单测）；这里只钉死容器**如何**使用它：
    // 一旦有人把 a-tab-pane 或内容改回「全量 ORDER_TABS / 写死 tab key」，
    // 平台管理员就会重新看到「分成订单」tab —— 且不会有任何运行时报错。
    const here = dirname(fileURLToPath(import.meta.url))
    const indexSrc = readFileSync(resolve(here, '../index.vue'), 'utf8')

    it('tab 列表与内容都来自 visibleTabs(appStore.isPlatform) 派生的 tabs', () => {
        expect(indexSrc).toContain('visibleTabs(appStore.isPlatform)')
        expect(indexSrc).toContain('v-for="tab in tabs"')
    })

    it('不得直接渲染全量 ORDER_TABS（那会让平台管理员看到「分成订单」）', () => {
        expect(indexSrc).not.toContain('v-for="tab in ORDER_TABS"')
    })

    it('内容在**可见列表内**遍历：被隐藏的 tab 结构上不可能渲染（RULE-016）', () => {
        expect(indexSrc).toContain('<template v-for="tab in tabs" :key="tab.key">')
        expect(indexSrc).toContain('<OrderTab v-if="activeTab === tab.key" :mode="tab.key" />')
    })

    it('不得残留写死 tab key 的内容分支（可见性与渲染若分两处判断，迟早分叉）', () => {
        expect(indexSrc).not.toContain("activeTab === 'share'")
        expect(indexSrc).not.toContain("activeTab === 'vas'")
        expect(indexSrc).not.toContain('mode="share"')
    })

    it('activeTab 初值恒为 ORDER_TAB_VAS（与 visibleTabs 的「恒含 App订单」不变量配套）', () => {
        expect(indexSrc).toContain('const activeTab = ref(ORDER_TAB_VAS)')
    })
})

describe('平台分成订单的后端口径护栏（源码对照）', () => {
    // 平台 tab 的数据口径是本次改造的核心：平台不能再拿到「全量增值服务订单」，
    // 企业端也不能因为新增上下级入参而改变原有「分入本企业」口径。
    const here = dirname(fileURLToPath(import.meta.url))
    const vasLogicPath = resolve(here, '../../../../../../ecosystem-platform/internal/logic/order/getVasOrderListLogic.go')
    const vasLogicSrc = readFileSync(vasLogicPath, 'utf8')
    const modelPath = resolve(here, '../../../../../../ecosystem-platform/models/order.go')
    const modelSrc = readFileSync(modelPath, 'utf8')
    const shareExportPath = resolve(here, '../../../../../../ecosystem-platform/internal/logic/order/exportShareOrderListLogic.go')
    const shareExportSrc = readFileSync(shareExportPath, 'utf8')
    const orderTabSrc = readFileSync(resolve(here, '../OrderTab.vue'), 'utf8')
    const vasExportSrc = readFileSync(
        resolve(here, '../../../../../../ecosystem-platform/internal/logic/order/exportVasOrderListLogic.go'),
        'utf8',
    )

    it('企业端强制清空分成上/下级入参（后端兜底，不依赖前端默认值）', () => {
        expect(vasLogicSrc).toContain('req.FromCompanyID = ""')
        expect(vasLogicSrc).toContain('req.ToCompanyID = ""')
    })

    it('平台分成订单必须收敛到「命中分成批次的订单」', () => {
        expect(modelSrc).toContain('companyID == "" && visibility != OrderVisibilityShareIn')
        expect(modelSrc).toContain('order_id IN (SELECT psbo.order_id FROM profit_share_batch_order psbo)')
    })

    it('平台列表走「订单 × 批次」查询，而非订单级 VasList', () => {
        expect(vasLogicSrc).toContain('getPlatformShareOrderList') 
        expect(vasLogicSrc).toContain('models.NewOrder().ShareOrderBatchList(')
    })

    it('平台导出带分成三列与独立文件名前缀', () => {
        expect(shareExportSrc).toContain('platformShareExportFilePrefix')
        expect(shareExportSrc).toContain('true)')
    })

    // profit_share_batch.share_rate 存的是百分数（decimal(5,2)，30 = 30%），
    // 与分润详情（BillOrderDrawer 直接 `${shareRate}%`）同口径。展示/导出再 ×100 会得到 3000%。
    it('分成比例按百分数原值展示/导出，不得再 ×100', () => {
        expect(orderTabSrc).toContain('Number(record.shareRate || 0).toFixed(2)')
        expect(orderTabSrc).not.toContain('record.shareRate || 0) * 100')
        expect(vasExportSrc).toContain("strconv.FormatFloat(record.ShareRate, 'f', 2, 64)")
        expect(vasExportSrc).not.toContain('record.ShareRate*100')
    })
})

describe('前后端退款口径同源护栏（源码对照）', () => {
    // 前端改为自行判定后，两份判据分叉的风险由「后端下发字段」转移成了「两边各写一份规则」。
    // 这里直接读后端逻辑文件，把「企业账号需同时满足 自有 + 企业自收款」钉死：
    // 只改一边（例如后端收紧为分成企业也不可退）会让本用例立刻失败，而不是等用户点出「权限不足」。
    const here = dirname(fileURLToPath(import.meta.url))
    const backendPath = resolve(here, '../../../../../../ecosystem-platform/internal/logic/order/refundVasOrderLogic.go')
    const backendSrc = readFileSync(backendPath, 'utf8')

    it('后端仍保留「非平台管理员」分流分支', () => {
        expect(backendSrc).toContain('if !logic.NewCommonLogic(l.ctx, l.svcCtx).GetIsPlatformAdminByContext() {')
    })

    it('后端企业账号仍需「订单归属校验」（对应前端 appCompanyId 判据）', () => {
        expect(backendSrc).toContain('orderInfo.CompanyID != logic.NewCommonLogic(l.ctx, l.svcCtx).GetCompanyIDByContext()')
    })

    it('后端企业账号仍需「企业自收款校验」（对应前端 paymentMethod=1 判据）', () => {
        expect(backendSrc).toContain('orderInfo.PaymentMethod != global.PaymentMethodCompany')
    })

    it('前端判据常量与后端枚举取值一致（企业自收款=1、平台代收款=2）', () => {
        expect(PAYMENT_METHOD_COMPANY).toBe(1)
        expect(PAYMENT_METHOD_PLATFORM).toBe(2)
        expect(backendSrc).toContain('global.PaymentMethodCompany')
    })
})

describe('emptyText', () => {
    it('两个分成 tab 都说明「仅含已匹配分批次的订单」，避免误判为漏单', () => {
        for (const mode of [ORDER_TAB_SHARE, ORDER_TAB_SHARE_PLATFORM]) {
            const text = emptyText(mode)
            expect(text).toContain('分成批次')
            expect(text).not.toBe(emptyText(ORDER_TAB_VAS))
        }
    })

    it('增值服务订单 tab 保持原文案', () => {
        expect(emptyText(ORDER_TAB_VAS)).toBe('暂无数据')
    })
})

describe('buildQueryParams', () => {
    it('剔除仅前端使用的 payTime / lastRefundTime / timezoneMode', () => {
        const params = buildQueryParams(
            { orderId: 'O1', payTime: [1, 2], lastRefundTime: [3, 4], timezoneMode: 'utc' },
            { paymentStartTime: 1, paymentEndTime: 2 },
        )
        expect(params).toEqual({ orderId: 'O1', paymentStartTime: 1, paymentEndTime: 2 })
        expect(params.payTime).toBeUndefined()
        expect(params.lastRefundTime).toBeUndefined()
        expect(params.timezoneMode).toBeUndefined()
    })

    it('搜索表单为空时只返回时间参数', () => {
        expect(buildQueryParams(undefined, { paymentStartTime: 9 })).toEqual({ paymentStartTime: 9 })
        expect(buildQueryParams({})).toEqual({})
    })

    it('时间参数覆盖同名表单字段（时区换算结果优先）', () => {
        const params = buildQueryParams({ paymentStartTime: 1 }, { paymentStartTime: 999 })
        expect(params.paymentStartTime).toBe(999)
    })

    // 「设备企业」搜索项只在增值服务订单 tab 存在；分成订单 tab 必须结构性剔除该参数。
    // 只隐藏输入框是不够的：model 里的残留值仍会随请求发出，后端照当筛选条件用，
    // 结果是「搜索后没数据」且没有任何提示。
    describe('deviceCompanyId 按 tab 剔除', () => {
        it('分成订单 tab：即使在 model 里残留也必须剔除', () => {
            const params = buildQueryParams(
                { orderId: 'O1', deviceCompanyId: 'C_DEVICE' },
                {},
                ORDER_TAB_SHARE,
            )
            expect(params).toEqual({ orderId: 'O1' })
            expect('deviceCompanyId' in params).toBe(false)
        })

        it('增值服务订单 tab：保留 deviceCompanyId（该 tab 有此项）', () => {
            const params = buildQueryParams(
                { orderId: 'O1', deviceCompanyId: 'C_DEVICE' },
                {},
                ORDER_TAB_VAS,
            )
            expect(params.deviceCompanyId).toBe('C_DEVICE')
        })

        it('mode 缺省时不做剔除（兼容既有调用方，避免静默改变 VAS 口径）', () => {
            const params = buildQueryParams({ deviceCompanyId: 'C_DEVICE' })
            expect(params.deviceCompanyId).toBe('C_DEVICE')
        })

        it('剔除后其余筛选（appIds / appCompanyId）不受影响', () => {
            const params = buildQueryParams(
                { deviceCompanyId: 'C_DEVICE', appIds: ['A1', 'A2'], appCompanyId: 'C_APP' },
                {},
                ORDER_TAB_SHARE,
            )
            expect(params).toEqual({ appIds: ['A1', 'A2'], appCompanyId: 'C_APP' })
        })

        it('平台企业分成订单 tab：同样剔除 deviceCompanyId，但保留分成上级/下级', () => {
            const params = buildQueryParams(
                { deviceCompanyId: 'C_DEVICE', fromCompanyId: 'C_UP', toCompanyId: 'C_DOWN' },
                {},
                ORDER_TAB_SHARE_PLATFORM,
            )
            expect(params).toEqual({ fromCompanyId: 'C_UP', toCompanyId: 'C_DOWN' })
            expect('deviceCompanyId' in params).toBe(false)
        })
    })

    // 企业端「分成订单」口径恒为「分入本企业」：即使 model 里残留上下级，也不得发出。
    describe('splitCompanyId 按 tab 剔除', () => {
        it('企业分成订单 tab：剔除 fromCompanyId / toCompanyId', () => {
            const params = buildQueryParams(
                { orderId: 'O1', fromCompanyId: 'C_UP', toCompanyId: 'C_DOWN' },
                {},
                ORDER_TAB_SHARE,
            )
            expect(params).toEqual({ orderId: 'O1' })
            expect('fromCompanyId' in params).toBe(false)
            expect('toCompanyId' in params).toBe(false)
        })

        it('App订单 tab：不额外处理上下级参数（后端不会使用）', () => {
            const params = buildQueryParams({ fromCompanyId: 'C_UP' }, {}, ORDER_TAB_VAS)
            expect(params.fromCompanyId).toBe('C_UP')
        })
    })
})

// 「选择下单应用」多选（2026-09-23 用户口径：两个 tab 都是多选）。
// 风险点：① 多选值必须是数组（标量会被请求层原样发出 → 后端只按其中一个值过滤）；
// ② 遗留的单选键 appId 必须结构性剔除（否则「看起来传了筛选、实际没生效」）；
// ③ 空值一律不得产生筛选（后端 IN ('') 会命中 app_id 为空的历史订单）。
describe('toAppIds（下单应用多选值归一化）', () => {
    it('数组原样归一化为 string[]', () => {
        expect(toAppIds(['A1', 'A2'])).toEqual(['A1', 'A2'])
    })

    it('空串 / undefined / null 一律剔除（空数组 = 未筛选）', () => {
        expect(toAppIds([])).toEqual([])
        expect(toAppIds(['', null, undefined, 'A1', ''])).toEqual(['A1'])
        expect(toAppIds(undefined)).toEqual([])
        expect(toAppIds(null)).toEqual([])
        expect(toAppIds('')).toEqual([])
    })

    it('标量输入被包成单元素数组（组件取消最后一个勾选时可能退化为标量）', () => {
        expect(toAppIds('A1')).toEqual(['A1'])
    })

    it('去重：重复的应用标识不会重复下发', () => {
        expect(toAppIds(['A1', 'A1', 'A2'])).toEqual(['A1', 'A2'])
    })

    it('非字符串值统一转字符串（组件在部分场景会回填数字 id）', () => {
        expect(toAppIds([12, '12'])).toEqual(['12'])
    })
})

describe('buildQueryParams · appIds 归一化', () => {
    it('数组原样下发（请求层再展开为重复 key）', () => {
        expect(buildQueryParams({ appIds: ['A1', 'A2'] })).toEqual({ appIds: ['A1', 'A2'] })
    })

    it('标量 appIds 被纠正为数组（不得按标量原样发出）', () => {
        expect(buildQueryParams({ appIds: 'A1' })).toEqual({ appIds: ['A1'] })
    })

    it('空值下发为空数组（请求层整参数丢弃，等价于「不筛选」）', () => {
        expect(buildQueryParams({ appIds: '' })).toEqual({ appIds: [] })
        expect(buildQueryParams({ appIds: ['', null] })).toEqual({ appIds: [] })
    })

    it('遗留的单选键 appId 被结构性剔除，不得与 appIds 并存', () => {
        const params = buildQueryParams({ appId: 'A1', appIds: ['A2'] })
        expect('appId' in params).toBe(false)
        expect(params.appIds).toEqual(['A2'])
    })

    it('两个 tab 的多选口径一致（分成 tab 不影响 appIds）', () => {
        for (const mode of [ORDER_TAB_VAS, ORDER_TAB_SHARE]) {
            expect(buildQueryParams({ appIds: ['A1', 'A2'], deviceCompanyId: 'C_D' }, {}, mode).appIds)
                .toEqual(['A1', 'A2'])
        }
        // 分成 tab 仍结构性剔除设备企业（既有护栏，不因多选改造回退）
        expect('deviceCompanyId' in buildQueryParams({ deviceCompanyId: 'C_D' }, {}, ORDER_TAB_SHARE)).toBe(false)
    })
})

// 组件层无法用单测渲染（项目未装 @vue/test-utils），故对源码做**静态断言**，
// 锁死「多选已开启、参数只发 appIds、组件折叠已选标签」三件事。
describe('searchForm.vue 静态断言（下单应用多选）', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const searchFormSrc = readFileSync(resolve(here, '../searchForm.vue'), 'utf8')
    const cascaderSrc = readFileSync(resolve(here, '../../../../components/select/appPlatformCascader.vue'), 'utf8')

    it('AppPlatformCascader 以多选挂载，且绑定的是数组状态 appIds', () => {
        const line = searchFormSrc.split('\n').find(l => l.includes('AppPlatformCascader v-model:identifier'))
        expect(line, '未找到 AppPlatformCascader 用法').toBeTruthy()
        // ⚠️ 必须是显式布尔：裸属性 `multiple` 编译产物是 `multiple: ""`，只有组件 props 声明了
        // Boolean 类型才会被强转（2026-09-23 曾因组件用数组语法 defineProps 而静默退化为单选 → 勾第二个取消第一个）
        expect(line, '必须以 :multiple="true" 挂载（裸属性 multiple 依赖框架隐式强转）').toContain(':multiple="true"')
        expect(line, '未绑定 appIds（多选值必须是数组状态）').toContain('v-model:identifier="appIds"')
        expect(line, '缺少 max-tag-count（窄栅格内标签会换行堆叠）').toContain('max-tag-count')
    })

    it('请求参数只发 appIds，不得回退到单选键 appId', () => {
        expect(searchFormSrc).not.toMatch(/appId\s*:/)
        expect(searchFormSrc).toContain('appIds: toAppIds(appIds.value)')
        // 套餐下拉同样按多选下发，否则「选了应用 A 却仍列出 B 的套餐 → 选完查不到」
        expect(searchFormSrc).toContain('appIds: toAppIds(appIds.value),')
    })

    it('重置时置空的是新数组（同一引用不会触发组件回填清空）', () => {
        expect(searchFormSrc).toContain('appIds.value = []')
    })

    it('maxTagCount 是多选组件上的**可选** prop（默认 undefined = 不生效，不影响既有调用方）', () => {
        // 组件侧完整 props 契约（Boolean 类型化、undefined 默认值）见
        // src/components/select/__tests__/appPlatformCascader.test.js
        expect(cascaderSrc).toContain(':max-tag-count="maxTagCount"')
        expect(cascaderSrc, 'maxTagCount 必须保持 undefined 默认值（传 undefined = 不折叠）').toMatch(
            /maxTagCount:\s*\{\s*type:\s*\[String,\s*Number\]\s*,\s*default:\s*undefined/,
        )
    })
})

// 2026-11-12 用户口径：平台「企业分成订单」默认分成上级固定为汇云（写死 companyId）。
describe('searchForm.vue 静态断言（平台默认分成上级）', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const searchFormSrc = readFileSync(resolve(here, '../searchForm.vue'), 'utf8')

    it('写死汇云 companyId，且仅平台「企业分成订单」tab 初始化', () => {
        expect(searchFormSrc).toContain("DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID = 'DrS1623205604012'")
        expect(searchFormSrc).toContain("props.mode === ORDER_TAB_SHARE_PLATFORM ? DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID : ''")
    })

    it('重置后仍恢复默认分成上级（不得清空）', () => {
        expect(searchFormSrc).toContain("fromCompanyId.value = isPlatformShareMode.value ? DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID : ''")
    })

    it('初始化即 syncToModel，保证首屏列表请求带上默认值', () => {
        expect(searchFormSrc).toMatch(/syncToModel\(\)\s*<\/script>/)
    })
})

// 搜索区布局。分成 tab 去掉「设备企业」后第 3 行只剩 2 个条件，套餐前移补位（用户口径）。
// 这里锁死两件事：①套餐的位置；②每行 span 合计**恰为 24**（否则右侧空出或换行）。
describe('搜索区布局', () => {
    const sum = (arr) => arr.reduce((a, b) => a + b, 0)

    describe('packageInRow3', () => {
        it('分成订单 tab：套餐在第 3 行（常显）', () => {
            expect(packageInRow3(ORDER_TAB_SHARE)).toBe(true)
            expect(packageInRow3(ORDER_TAB_SHARE_PLATFORM)).toBe(true)
        })

        it('增值服务订单 tab：套餐留在可展开区（第 3 行已被 4 个条件占满）', () => {
            expect(packageInRow3(ORDER_TAB_VAS)).toBe(false)
        })
    })

    describe('expandedRowCols', () => {
        it('展开行合计（含套餐列 + 6 列按钮）所有场景恰为 24', () => {
            // VAS：套餐(6) + 应用方向(4) + 用户ID(4) + 是否订阅(4) + 按钮(6) = 24
            expect(sum([6, ...expandedRowCols(ORDER_TAB_VAS), 6])).toBe(24)
            // 分成：套餐已移到第 3 行（故无套餐列）+ 6 列按钮 = 24
            expect(sum([...expandedRowCols(ORDER_TAB_SHARE), 6])).toBe(24)
        })

        it('增值服务订单 tab：套餐仍在此行，沿用原 4/4/4', () => {
            expect(expandedRowCols(ORDER_TAB_VAS)).toEqual([4, 4, 4])
        })

        it('分成订单 tab：套餐已移走，3 个条件补满（按钮位固定 6，故为 6/6/6）', () => {
            expect(expandedRowCols(ORDER_TAB_SHARE)).toEqual([6, 6, 6])
        })

        it('回归：分成 tab 两个方向都不得越界 —— 4/4/4 合计 18（空 6 列）、8/8/8 合计 30（超 24 换行）', () => {
            expect(sum([4, 4, 4, 6])).toBe(18)   // 太小
            expect(sum([8, 8, 8, 6])).toBe(30)   // 太大
            expect(sum([...expandedRowCols(ORDER_TAB_SHARE), 6])).toBe(24) // 正确
        })

        it('回归：分成 tab 若沿用 4/4/4 + 按钮 6，合计仅 18（右侧空 6 列）', () => {
            expect(sum([4, 4, 4, 6])).toBe(18)
            expect(sum([...expandedRowCols(ORDER_TAB_SHARE), 6])).not.toBe(18)
        })
    })
})
