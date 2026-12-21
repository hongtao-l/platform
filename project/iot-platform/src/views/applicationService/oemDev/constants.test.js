import { describe, expect, it } from 'vitest'
import {
    TASK_STATUS, RUNNING_STATUS, MODULE_STATUS, BUILD_STATUS, STAGE_STATUS,
    STAGE_LABEL, FAIL_CODE, STAGE_OPTIONS, STATUS_OPTIONS, ERROR_TEXT,
    isRunning, canCancel, canRetry, canHandover, stageText, failText,
    fmtTime, fmtDuration, fmtSize, errText,
    hasRunning, countRunning, isStale, POLL_INTERVAL_MS, STALE_FAIL_THRESHOLD,
    badgeStatus, successRate, buildListQuery
} from './constants.js'

/*
	AI 开发任务页面的「状态矩阵 / 文案 / 格式化」单测。

	这些函数是页面所有状态判断与文案的唯一来源，改错会直接导致按钮错开、
	状态显示误导；纯函数因此必须锁死，且不依赖 DOM（不需要 jsdom）。
*/

describe('状态矩阵与后端状态机一致', () => {
    it('9 个任务状态都有文案与颜色', () => {
        const keys = Object.keys(TASK_STATUS)
        expect(keys).toEqual([
            'queued', 'preparing', 'developing', 'verifying', 'building',
            'succeeded', 'failed', 'canceled', 'timeout'
        ])
        keys.forEach((k) => {
            expect(TASK_STATUS[k].text).toBeTruthy()
            expect(TASK_STATUS[k].color).toBeTruthy()
        })
    })

    it('进行中状态 = 前 5 个（轮询判定依据）', () => {
        expect(RUNNING_STATUS).toEqual(['queued', 'preparing', 'developing', 'verifying', 'building'])
        RUNNING_STATUS.forEach((s) => expect(TASK_STATUS[s]).toBeTruthy())
    })

    it('模块/构建/工序状态集合齐备', () => {
        expect(Object.keys(MODULE_STATUS)).toEqual(['pending', 'running', 'done', 'failed', 'skipped'])
        expect(Object.keys(BUILD_STATUS)).toEqual(['pending', 'running', 'success', 'failed', 'canceled', 'timeout'])
        expect(Object.keys(STAGE_STATUS)).toEqual(['pending', 'running', 'done', 'failed', 'skipped'])
    })

    it('5 道工序码与展示名对齐', () => {
        expect(STAGE_LABEL).toEqual({ prepare: '准备', reskin: '换肤', verify: '核验', commit: '提交', build: '打包' })
    })

    it('12 类失败分类都有中文文案', () => {
        const codes = [
            'ENV_PREPARE', 'DESIGN_PARSE', 'BASE_CHECK', 'COMPILE_ERROR', 'TEST_FAILED',
            'BOUNDARY_VIOLATION', 'PUSH_FAILED', 'BUILD_TRIGGER', 'BUILD_FAILED',
            'TIMEOUT', 'AGENT_LOST', 'CANCELLED'
        ]
        codes.forEach((c) => expect(FAIL_CODE[c]).toBeTruthy())
        expect(Object.keys(FAIL_CODE)).toHaveLength(12)
    })
})

describe('isRunning：详情抽屉轮询的判定依据', () => {
    it('进行中的 5 个状态为真（含 building）', () => {
        RUNNING_STATUS.forEach((s) => expect(isRunning(s)).toBe(true))
        expect(isRunning('building')).toBe(true)
    })

    it('终态/空值/未知状态为假（抽屉停止轮询）', () => {
        ;['succeeded', 'failed', 'canceled', 'timeout', '', undefined, 'unknown'].forEach((s) =>
            expect(isRunning(s)).toBe(false)
        )
    })
})

describe('按钮可见性矩阵', () => {
    it('取消：仅进行中可用', () => {
        RUNNING_STATUS.forEach((s) => expect(canCancel(s)).toBe(true))
        ;['succeeded', 'failed', 'canceled', 'timeout', ''].forEach((s) => expect(canCancel(s)).toBe(false))
    })

    it('重试：failed/timeout/canceled 可用，进行中与成功不可用', () => {
        ;['failed', 'timeout', 'canceled'].forEach((s) => expect(canRetry(s)).toBe(true))
        ;['queued', 'preparing', 'developing', 'verifying', 'building', 'succeeded'].forEach((s) =>
            expect(canRetry(s)).toBe(false)
        )
    })

    it('转人工：仅 failed/timeout（取消与成功不允许）', () => {
        expect(canHandover('failed')).toBe(true)
        expect(canHandover('timeout')).toBe(true)
        ;['canceled', 'succeeded', 'developing'].forEach((s) => expect(canHandover(s)).toBe(false))
    })
})

describe('文案与格式化', () => {
    it('stageText 只认 1/2', () => {
        expect(stageText(1)).toBe('一阶段')
        expect(stageText(2)).toBe('二阶段')
        expect(stageText(0)).toBe('-')
        expect(stageText(undefined)).toBe('-')
    })

    it('failText 已知码翻译、未知码原样、空值占位', () => {
        expect(failText('BUILD_FAILED')).toBe('打包失败')
        expect(failText('SOME_NEW_CODE')).toBe('SOME_NEW_CODE')
        expect(failText('')).toBe('-')
        expect(failText(undefined)).toBe('-')
    })

    it('下拉选项由常量派生（改状态不漏选项）', () => {
        expect(STAGE_OPTIONS).toEqual([{ value: 1, label: '一阶段' }, { value: 2, label: '二阶段' }])
        expect(STATUS_OPTIONS.map((o) => o.value)).toEqual(Object.keys(TASK_STATUS))
    })

    it('fmtDuration：秒 → mm:ss / h:mm:ss，0 与负数占位', () => {
        expect(fmtDuration(0)).toBe('-')
        expect(fmtDuration(-5)).toBe('-')
        expect(fmtDuration(5)).toBe('00:05')
        expect(fmtDuration(65)).toBe('01:05')
        expect(fmtDuration(3599)).toBe('59:59')
        expect(fmtDuration(3725)).toBe('1:02:05')
    })

    it('fmtSize：字节 → B/KB/MB/GB', () => {
        expect(fmtSize(0)).toBe('-')
        expect(fmtSize(-1)).toBe('-')
        expect(fmtSize(512)).toBe('512 B')
        expect(fmtSize(1536)).toBe('1.5 KB')
        expect(fmtSize(5 * 1024 * 1024)).toBe('5.0 MB')
        expect(fmtSize(3 * 1024 * 1024 * 1024)).toBe('3.0 GB')
    })

    it('fmtTime：0 占位，正常值格式为 YYYY-MM-DD HH:mm', () => {
        expect(fmtTime(0)).toBe('-')
        expect(fmtTime(undefined)).toBe('-')
        const s = fmtTime(Date.UTC(2026, 9, 26, 10, 30) / 1000)
        expect(s).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    })

    it('errText：命中错误码表 / 回落后端 msg / 兜底文案', () => {
        expect(errText(41002)).toBe('该阶段已有进行中任务，请等待其结束或取消')
        expect(errText(41015)).toBe('AI 开发服务暂时不可用，请稍后重试')
        expect(errText(49999, '后端自定义提示')).toBe('后端自定义提示')
        expect(errText(49999)).toBe('操作失败，请稍后重试')
    })

    it('错误码表覆盖 41000~41016 与 41099', () => {
        for (let c = 41000; c <= 41016; c++) {
            expect(ERROR_TEXT[c]).toBeTruthy()
        }
        expect(ERROR_TEXT[41099]).toBeTruthy()
        expect(Object.keys(ERROR_TEXT)).toHaveLength(18)
    })
})

/*
	列表页交互逻辑（从 index.vue 抽出的纯函数）：轮询判定、徽标、成功率、查询参数。
	抽出的目的：这些逻辑原先只能在页面上手点验证，而组件级测试缺 jsdom/@vue/test-utils。
*/

describe('轮询判定', () => {
    it('有进行中任务才轮询（含 queued，避免刚触发就停轮询）', () => {
        expect(hasRunning([])).toBe(false)
        expect(hasRunning([{ status: 'queued' }])).toBe(true)
        expect(hasRunning([{ status: 'developing' }, { status: 'succeeded' }])).toBe(true)
        expect(hasRunning([{ status: 'succeeded' }, { status: 'failed' }, { status: 'timeout' }])).toBe(false)
    })

    it('进行中计数只数前 5 个状态', () => {
        const list = [
            { status: 'queued' }, { status: 'preparing' }, { status: 'developing' },
            { status: 'verifying' }, { status: 'building' }, { status: 'succeeded' }
        ]
        expect(countRunning(list)).toBe(5)
        expect(countRunning(null)).toBe(0)
    })

    it('轮询间隔 5s，连续 3 次失败才提示陈旧', () => {
        expect(POLL_INTERVAL_MS).toBe(5000)
        expect(STALE_FAIL_THRESHOLD).toBe(3)
        expect(isStale(0)).toBe(false)
        expect(isStale(2)).toBe(false)
        expect(isStale(3)).toBe(true)
    })
})

describe('徽标状态映射', () => {
    it('成功/失败/超时/排队/取消/进行中各自颜色', () => {
        expect(badgeStatus('succeeded')).toBe('success')
        expect(badgeStatus('failed')).toBe('error')
        expect(badgeStatus('timeout')).toBe('warning')
        expect(badgeStatus('queued')).toBe('default')
        expect(badgeStatus('canceled')).toBe('default')
        expect(badgeStatus('developing')).toBe('processing')
        expect(badgeStatus('verifying')).toBe('processing')
        expect(badgeStatus('building')).toBe('processing')
    })
})

describe('成功率与查询参数', () => {
    it('成功率四舍五入，total=0 不产生 NaN', () => {
        expect(successRate(0, 0)).toBe(0)
        expect(successRate(undefined, 5)).toBe(0)
        expect(successRate(3, 2)).toBe(67)
        expect(successRate(4, 4)).toBe(100)
        expect(successRate(3, 0)).toBe(0)
    })

    it('任务号优先走 keyword（后端最小契约），空值不传', () => {
        expect(buildListQuery({ page: 2, pageSize: 50, taskNo: 'OD2026', keyword: '忽略' })).toEqual({
            page: 2, pageSize: 50, keyword: 'OD2026', stage: 0, status: ''
        })
        expect(buildListQuery({ keyword: '项目名' }).keyword).toBe('项目名')
        expect(buildListQuery({}).keyword).toBeUndefined()
        expect(buildListQuery({ taskNo: '  ' }).keyword).toBe('  ')
    })

    it('stage 缺省 0（全部），status 缺省空串', () => {
        const q = buildListQuery({ stage: 2, status: 'failed' })
        expect(q.stage).toBe(2)
        expect(q.status).toBe('failed')
        expect(buildListQuery({}).page).toBe(1)
        expect(buildListQuery({}).pageSize).toBe(20)
    })
})
