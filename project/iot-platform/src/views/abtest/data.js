// A/B Test 本地数据（本地原型迁移功能，线上 front/ 无对应页面）
import { reactive } from 'vue'

export const experiments = reactive([
    {
        id: 1,
        name: '全能AI落地页 v1 vs v2',
        key: 'ai_landing_test_01',
        segment: '新注册用户',
        urlA: 'https://xxx.com/landing/ai_v1.html',
        urlB: 'https://xxx.com/landing/ai_v2.html',
        trafficA: 50,
        status: 'running',
        runDays: 12,
        createdAt: '2026-05-14',
        winner: null,
    },
    {
        id: 2,
        name: 'Pro套餐文案测试',
        key: 'ai_pro_copy_test',
        segment: '高价值用户',
        urlA: 'https://xxx.com/landing/ai_pro_v1.html',
        urlB: 'https://xxx.com/landing/ai_pro_v2.html',
        trafficA: 50,
        status: 'paused',
        createdAt: '2026-05-10',
        winner: null,
    },
    {
        id: 3,
        name: '全量新用户落地页优化',
        key: 'ai_all_new_test',
        segment: '全部用户',
        urlA: 'https://xxx.com/landing/ai_all_v1.html',
        urlB: 'https://xxx.com/landing/ai_all_v2.html',
        trafficA: 50,
        status: 'ended',
        createdAt: '2026-04-20',
        winner: 'B',
    },
    {
        id: 4,
        name: '沉默用户触达实验',
        key: 'ai_silent_test',
        segment: '沉默用户',
        urlA: 'https://xxx.com/landing/ai_silent_v1.html',
        urlB: 'https://xxx.com/landing/ai_silent_v2.html',
        trafficA: 50,
        status: 'pending',
        createdAt: '2026-05-16',
        winner: null,
    },
])

export const STATUS_COLOR = {
    running: 'success',
    paused: 'warning',
    ended: 'default',
    pending: 'processing',
}

export const STATUS_LABEL = {
    running: '运行中',
    paused: '已暂停',
    ended: '已结束',
    pending: '待启动',
}

export const SEGMENTS = [
    { label: '全部用户', value: 'all' },
    { label: '新注册用户', value: 'new_user' },
    { label: '高价值用户', value: 'high_value' },
    { label: '活跃用户', value: 'active' },
    { label: '沉默用户', value: 'silent' },
]

export const segmentLabel = (key) => SEGMENTS.find(s => s.value === key)?.label || key
export const segmentValue = (label) => SEGMENTS.find(s => s.label === label)?.value || 'new_user'

export const findExperiment = (id) => experiments.find(e => String(e.id) === String(id))
