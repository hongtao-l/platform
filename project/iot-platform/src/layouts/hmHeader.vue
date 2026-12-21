<script setup>

import headerGIF from "./header.png"
import { useRouter } from 'vue-router';
import { loginOut } from '@/utils';
import { removeToken } from '@/stores/legacy-login.js';
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import { useAppStore } from "@/stores/app.js";
import { App } from 'antdv-next';
import { CopyOutlined } from '@antdv-next/icons';
import { useClipboard } from '@vueuse/core'
import UpdatePassword from '@/views/company/user/updatePassword.vue';
import { getManual } from "@/api/user.js";
import { getUnreadCount } from '@/api/announcement.js'
const { message } = App.useApp();
const app = useAppStore();
const userName = computed(() => app.userInfo && app.userInfo.username);
const userAuditRoleName = computed(() => {
    if (app.isPlatform) return "平台管理员"
    if (app.userInfo.roleNames) return app.userInfo.roleNames
    if (app.companyId && app.companyInfo) {
        const kv = {
            1: "个人开发者",
            2: "企业管理员",
            3: "个人开发者",
        }
        return kv[app.companyInfo.status]
    } else {
        return "个人开发者"
    }

});
const router = useRouter();

function dropDownCommand({ key }) {
    if (key === "loginOut") {
        removeToken()
        loginOut()
    }
    if (key === "menuSetting") router.push("/root/menu")
    if (key === "userinfo") router.push("/user/info")
    if (key === "manual") openManual()
    if (key === "changePassword") passwordDialogVisible.value = true
}

function handleGoAnnouncement() {
    router.push('/announcement')
}
import logoImg from '@/assets/images/logo.png'
const defaultLogoSrc = logoImg

// 用户头像下拉菜单项
const userMenuItems = computed(() => {
    const items = [
        { key: 'userinfo', label: '个人信息' },
    ]
    if (manualUrl.value) {
        items.push({ key: 'manual', label: '操作手册' })
    }
    items.push({ key: 'changePassword', label: '修改密码' })
    items.push({ type: 'divider' })
    items.push({ key: 'loginOut', label: '退出登录', danger: true })
    return items
})
function toAudit() {
    router.push("/authentication")
}
const showAuditInvitation = ref(false);
const passwordDialogVisible = ref(false);
const manualUrl = ref("");

function openManual() {
    if (manualUrl.value) {
        window.open(manualUrl.value, "_blank");
    }
}

onMounted(async () => {
    const companyId = app.companyId ?? "0";
    try {
        const res = await getManual(companyId);
        if (res && res.code === 0 && res.data && res.data.manualUrl) {
            manualUrl.value = res.data.manualUrl;
        }
    } catch (e) {
        // 获取手册失败不阻塞页面
    }
});
function toAuditInvitation() {
    showAuditInvitation.value = true
}
// 邀请码和邀请链接（这里使用示例数据，实际应该从接口获取）
const invitationCode = computed(e => app.companyInfo.selfInvitationCode)
const invitationLink = computed(() => new URL("/authentication?invite=" + invitationCode.value, location.origin));
const { copy: clipboardCopy } = useClipboard()
// 复制到剪贴板
function copyToClipboard(text, type) {
    clipboardCopy(text);
    message.success(`${type}已复制到剪贴板`);
}
const showAuditInvitationButton = computed(() => app.isCompany && app.companyId && app.companyInfo.status === 2);

// ========== 更新日志未读 Badge + 空闲/切页自动刷新 ==========
const unreadCount = ref(0)
const IDLE_TIMEOUT = 5 * 60 * 1000 // 5分钟
const lastActivityTime = ref(Date.now())
const shouldRefreshUnread = ref(false)

// 节流：避免 mousemove 每像素都触发响应式更新（60fps → 1fps 足够）
let lastActivityUpdate = 0
function onUserActivity() {
    const now = Date.now()
    if (now - lastActivityUpdate > 1000) {
        lastActivityTime.value = now
        lastActivityUpdate = now
    }
}

let idleCheckTimer = null
function startIdleCheck() {
    idleCheckTimer = setInterval(() => {
        if (Date.now() - lastActivityTime.value >= IDLE_TIMEOUT) {
            shouldRefreshUnread.value = true
        }
    }, 10_000)
}

// 页面切走时停定时器
function onPageHidden() {
    if (idleCheckTimer) {
        clearInterval(idleCheckTimer)
        idleCheckTimer = null
    }
}

// 页面回来时立即刷新 + 重启定时器
function onPageVisible() {
    console.log('[announcement] 页面激活，立即刷新')
    lastActivityTime.value = Date.now()
    fetchUnreadCount()
    startIdleCheck()
}

function onVisibilityChange() {
    console.log("???")
    if (document.hidden) {
        onPageHidden()
    } else {
        onPageVisible()
    }
}

watch(shouldRefreshUnread, (val) => {
    if (val) {
        fetchUnreadCount()
        lastActivityTime.value = Date.now()
        shouldRefreshUnread.value = false
    }
})

async function fetchUnreadCount() {
    try {
        const res = await getUnreadCount({})
        if (res.code === 0) {
            unreadCount.value = res.data.count || 0
        }
    } catch {
        // 静默失败
    }
}

function onAnnouncementReadChange() {
    fetchUnreadCount()
}

onMounted(() => {
    fetchUnreadCount()

    const activityEvents = ['mousemove', 'keydown', 'touchstart', 'scroll']
    activityEvents.forEach(evt => window.addEventListener(evt, onUserActivity, { passive: true }))

    // visibilitychange: 切换 Tab
    document.addEventListener('visibilitychange', onVisibilityChange)
    // focus: 最小化恢复、Alt+Tab 切回（visibilitychange 不触发的场景）
    window.addEventListener('focus', onPageVisible)
    // blur: 窗口失去焦点 → 停定时器
    window.addEventListener('blur', onPageHidden)

    startIdleCheck()

    window.addEventListener('announcement-read-change', onAnnouncementReadChange)
})

onBeforeUnmount(() => {
    const activityEvents = ['mousemove', 'keydown', 'touchstart', 'scroll']
    activityEvents.forEach(evt => window.removeEventListener(evt, onUserActivity))

    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('focus', onPageVisible)
    window.removeEventListener('blur', onPageHidden)

    if (idleCheckTimer) clearInterval(idleCheckTimer)

    window.removeEventListener('announcement-read-change', onAnnouncementReadChange)
})
// ========== 未读 Badge 部分结束 ==========

</script>
<template>
    <a-modal v-model:open="showAuditInvitation" width="700px" class="invitation-dialog" :footer="null">
        <div class="invitation-container">
            <!-- 标题 -->
            <div class="invitation-title">认证邀请</div>
            <div class="invitation-subtitle">使用此邀请码进行认证的企业，将成为您的子合作企业</div>
            <!-- 邀请码部分 -->
            <div class="invitation-section">
                <div class="section-left">
                    <div class="section-title">您的专属邀请码</div>
                    <div class="section-desc">分享此邀请码给您的客户</div>
                </div>
                <a-input v-model:value="invitationCode" readonly class="invitation-input" />
                <a-button type="primary" @click="copyToClipboard(invitationCode, '邀请码')" class="copy-btn">
                    <template #icon>
                        <CopyOutlined />
                    </template>
                    复制邀请码
                </a-button>
            </div>

            <!-- 邀请链接部分 -->
            <div class="invitation-section">
                <div class="section-left">
                    <div class="section-title">您的专属邀请链接</div>
                    <div class="section-desc">分享此链接给您的客户</div>
                </div>
                <a-input v-model:value="invitationLink" readonly class="invitation-input" />
                <a-button type="primary" @click="copyToClipboard(invitationLink, '链接')" class="copy-btn">
                    <template #icon>
                        <CopyOutlined />
                    </template>
                    复制链接
                </a-button>
            </div>

            <!-- 底部提示 -->
            <div class="invitation-footer">如有任何问题，请联系平台客服团队</div>
        </div>
    </a-modal>
    <div class="h[50px] relative flex items-center hmHeader">


        <div class="h[100%] flex items-center cursor-pointer" title="点击打开产测统计调试面板"
            @click="handleLogoClick">
            <img
              :src="(app.brand.isEnabled && app.brand.headerLogoUrl) || defaultLogoSrc"
              style="object-fit: cover; height: 34px; margin-right: 14px;"
              @error="e => { if (e.target.dataset.retried) return; e.target.dataset.retried = '1'; e.target.src = defaultLogoSrc }"
            />
            <span class="ml-1 title">{{ (app.brand.isEnabled && app.brand.headerTitle) || '鹤梦云生态平台' }}</span>
        </div>

        <div class="ml-auto flex items-center">
            <!-- 🚀 更新日志按钮：平台和企业用户均可见 -->
            <a-button type="text" class="mr-12 announcement-btn" @click="handleGoAnnouncement">
                🚀 更新日志
                <span v-if="unreadCount > 0" class="unread-badge">
                    {{ unreadCount > 99 ? '99+' : unreadCount }}
                </span>
            </a-button>

            <!-- <a-button class="mr-14" type="primary" v-if="showAuditInvitationButton"
                @click="toAuditInvitation">认证邀请</a-button> -->

            <!-- <Btn @click="toAuditInvitation" /> -->
            <!-- <div class="i-ant-design:deployment-unit-outlined" /> -->
            <!-- <div class="i-ant-design:shopping-outlined" /> -->


            <a-dropdown :menu="{ items: userMenuItems }" placement="bottomRight" @menu-click="dropDownCommand">
                <div class="flex items-end cursor-pointer">
                    <a-avatar :src="headerGIF" />
                </div>
                <template #popupRender="menu">
                    <div class="flex flex-col min-w-200" style="background: #fff; border-radius: 8px; box-shadow: 0 6px 16px rgba(0,0,0,.08), 0 3px 6px -4px rgba(0,0,0,.12); padding: 8px 0;">
                        <div class="flex flex-col px-16 pb-12">
                            <div class="flex items-center gap-8 mb-8">
                                <span class="font-semibold text-14 text-gray-800">{{ userName }}</span>
                                <a-tag color="success"
                                    v-if="app.companyId && app.companyInfo && app.companyInfo.status === 2"
                                    class="text-13 text-gray-800 font-medium">{{ app.companyInfo.name }}</a-tag>
                            </div>
                            <div class="flex items-center gap-8 mb-8">
                                <a-tag
                                    v-for="role in (Array.isArray(userAuditRoleName) ? userAuditRoleName : [userAuditRoleName])"
                                    :key="role" class="mr-4">{{ role }}</a-tag>
                                <div class="cursor-pointer" @click="toAudit" v-if="app.isCompany">
                                    <a-tag v-if="!app.companyId" color="warning">前往企业认证</a-tag>
                                    <a-tag v-else-if="app.companyInfo.status === 1" color="warning">前往企业认证</a-tag>
                                    <a-tag v-else-if="app.companyInfo.status === 3" color="error">审核被拒绝,重新认证</a-tag>
                                </div>
                            </div>
                            <template v-if="app.companyId && app.companyInfo && app.companyInfo.status === 2">
                                <span class="text-12 text-gray-500">企业ID: {{ app.companyId }}</span>
                            </template>
                            <span v-else-if="app.userInfo" class="text-13 text-gray-600">{{ app.userInfo.companyName }}</span>
                        </div>
                        <a-divider style="margin: 4px 0" />
                        <component :is="menu" style="box-shadow: none; border-inline-end: none;" />
                    </div>
                </template>
            </a-dropdown>
        </div>
    </div>
    <UpdatePassword v-model="passwordDialogVisible" />
</template>

<style scoped>
.hmHeader {
    min-height: 50px;
    z-index: 2;
    padding: 0 20px;
    box-shadow: 0px 0px 10px 0px rgba(0, 0, 0, 0.1);
}

.title {
    font-weight: bold;
    font-size: 16px;
    color: #333333;
    /* margin-left: 10px; */
}

.drowDownItem {
    padding: 8px 12px;
    border-radius: 6px;
    font-size: 14px;
    color: #606266;
    cursor: pointer;
    transition: all 0.2s ease;
    user-select: none;
}

.drowDownItem:hover {
    background-color: #f0f9ff;
    color: #2563eb;
}

.drowDownItem:active {
    background-color: #dbeafe;
    transform: translateY(1px);
}

/* 邀请对话框样式 */
.invitation-container {
    padding: 32px 40px;
}

.invitation-title {
    font-size: 24px;
    font-weight: 600;
    color: #1f2937;
    text-align: center;
    margin-bottom: 12px;
}

.invitation-subtitle {
    font-size: 14px;
    color: #6b7280;
    text-align: center;
    margin-bottom: 40px;
}

.invitation-section {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 24px;
    background-color: #f9fafb;
    border-radius: 8px;
    margin-bottom: 24px;
    border: 1px solid #e5e7eb;
}

.section-left {
    flex-shrink: 0;
    min-width: 140px;
}

.section-title {
    font-size: 15px;
    font-weight: 500;
    color: #1f2937;
    margin-bottom: 4px;
}

.section-desc {
    font-size: 12px;
    color: #9ca3af;
}

.invitation-input {
    flex: 1;
}

.invitation-input :deep(.ant-input) {
    background-color: white;
    border-radius: 6px;
}

.copy-btn {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    padding: 10px 20px;
}

.invitation-footer {
    font-size: 13px;
    color: #6b7280;
    text-align: center;
    margin-top: 16px;
}

.announcement-btn {
    position: relative;
}

.unread-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    margin-left: 6px;
    background: #ff4d4f;
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    border-radius: 9px;
    vertical-align: middle;
}
</style>