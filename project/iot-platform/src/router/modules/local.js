// 本地独有功能路由（从本地原型迁移而来，线上 front/ 无对应页面）
// 1. A/B Test：实验列表 + 实验数据看板
// 2. Agent 工厂：工作流列表 + 工作流画布编辑器
export const localRouters = [
    {
        path: '/abtest',
        name: 'AbTestList',
        component: () => import('@/views/abtest/list.vue'),
        meta: {
            key: 'abtest:list',
            title: 'A/B Test',
        },
    },
    {
        path: '/abtest/:id',
        name: 'AbTestDashboard',
        component: () => import('@/views/abtest/dashboard.vue'),
        meta: {
            key: 'abtest:detail',
            title: '实验数据看板',
            hidden: true,
            isVisible: 1,
        },
    },
    {
        path: '/agent/workflow',
        name: 'AgentWorkflowList',
        component: () => import('@/views/agent/workflow/index.vue'),
        meta: {
            key: 'agent:workflow',
            title: 'Agent 工厂',
        },
    },
    {
        path: '/agent/workflow/:id',
        name: 'AgentWorkflowEditor',
        component: () => import('@/views/agent/workflow/editor.vue'),
        meta: {
            key: 'agent:workflow:editor',
            title: '工作流配置',
            hidden: true,
            isVisible: 1,
        },
    },
]
