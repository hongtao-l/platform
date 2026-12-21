// Agent 工厂（工作流应用）本地数据：list.vue 与 editor.vue 共享
// 说明：该功能为本地原型迁移功能（线上 front/ 无对应页面），数据为前端 Mock
import { reactive } from 'vue'

export const workflowList = reactive([
    {
        id: 1,
        appId: 'wf_552f73c8e1a24f6d',
        name: '全能AI工作流',
        descr: '通用视觉分析工作流：画面理解 → 异常判定 → 告警输出',
        type: 'workflow',
        enabled: true,
        draft: false,
        updatedAt: '2026/7/14 10:30:00',
        nodes: [],
        edges: [],
    },
    {
        id: 2,
        appId: 'wf_a9ca3f12d8e04b7c',
        name: '厨房安全检测工作流',
        descr: '专注厨房区域的火灾、烟雾、燃气泄漏检测',
        type: 'workflow',
        enabled: false,
        draft: true,
        updatedAt: '2026/7/13 16:20:00',
        nodes: [],
        edges: [],
    },
    {
        id: 3,
        appId: 'wf_064ec4a9b2f04d8e',
        name: '老人看护工作流',
        descr: '检测跌倒、长时间不动等异常行为并通知家属',
        type: 'workflow',
        enabled: false,
        draft: true,
        updatedAt: '2026/7/12 09:15:00',
        nodes: [],
        edges: [],
    },
])

export function findWorkflow(id) {
    return workflowList.find(w => String(w.id) === String(id) && w.type === 'workflow')
}

export function generateAppId() {
    const chars = 'abcdef0123456789'
    let s = 'wf_'
    for (let i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)]
    return s
}

export function createWorkflow({ name, descr = '' }) {
    const now = new Date().toLocaleString('zh-CN', {
        year: 'numeric', month: 'numeric', day: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    const workflow = {
        id: Date.now(),
        appId: generateAppId(),
        name: name.trim(),
        descr: descr.trim(),
        type: 'workflow',
        enabled: false,
        draft: true,
        updatedAt: now,
        nodes: [],
        edges: [],
    }
    workflowList.unshift(workflow)
    return workflow
}

export function deleteWorkflow(id) {
    const idx = workflowList.findIndex(w => String(w.id) === String(id))
    if (idx > -1) workflowList.splice(idx, 1)
}
