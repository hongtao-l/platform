// 验证码平台统一管理 路由
// 平台端：验证码通道（默认规则以抽屉形式在通道管理页内打开）；企业端：企业通道（按身份切换视角）
export const verificationRouters = [
    {
        path: '/verification/channel',
        name: 'VerificationChannel',
        component: () => import('@/views/verification/channel/index.vue'),
        meta: {
            key: 'verification:channel',
            title: '验证码通道',
        },
    },
    // 发送记录：暂不开放（后续需要时取消注释并在菜单 mock 中补充入口）
    // {
    //     path: '/verification/log',
    //     name: 'VerificationLog',
    //     component: () => import('@/views/verification/log/index.vue'),
    //     meta: {
    //         key: 'verification:log',
    //         title: '发送记录',
    //     },
    // },
]
