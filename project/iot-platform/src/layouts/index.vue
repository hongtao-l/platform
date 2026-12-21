<script setup>
import HmMenu from "./menu.vue"
import HmHeader from "./hmHeader.vue"
import PageView from "./pageView.vue"
import GlobalCaption from "@/components/GlobalCaption/index.vue"
import { ref } from "vue"
import { useAppStore} from "@/stores/app"
import { App } from "antdv-next"
import { getAnnouncementList } from "@/api/announcement.js"
import { buildUnreadCaptions, shouldShowCaption } from "@/components/GlobalCaption/helper.js"
const collapse = ref(false)
const appStore = useAppStore();
const route = useRoute()
const router = useRouter()
const { notification, modal } = App.useApp()
const stopBalanceAlarmWatch = watch(
    () => appStore.companyInfo?.isBalanceAlarm,
    (newVal) => {
        if (newVal !== 1) return;
        notification.warning({
            message: '余额警告通知',
            description: '当前的平台可用余额已低于设置的告警阈值，请尽快前往充值！',
            duration: 0
        })
        stopBalanceAlarmWatch();
    }
)

if (appStore.companyInfo?.isBalanceAlarm === 1) {
    notification.warning({
        message: '余额警告通知',
        description: '当前的平台可用余额已低于设置的告警阈值，请尽快前往充值！',
        duration: 0
    })
    stopBalanceAlarmWatch();
}

let companyServiceStatusDialogShowing = false;
async function handleCompanyServiceStatusNoMoney() {
    if (route.path === '/cost/consumption/account') return;
    if (companyServiceStatusDialogShowing) return;
    companyServiceStatusDialogShowing = true;
    try {
        await modal.confirm({
            title: '企业欠费通知',
            content: '您的企业消费账户已欠费，无法进行该业务操作，请前去充值',
            okText: '前往充值',
            cancelButtonProps: { style: { display: 'none' } },
            closable: false,
            keyboard: false,
            mask: { closable: false },
            onOk: () => {
                router.push({
                    path: '/cost/consumption/account'
                })
            },
        });
    } finally {
        companyServiceStatusDialogShowing = false;
    }
}

watch(
    () => appStore.companyInfo?.serviceStatus,
    (newVal) => {
        if (newVal !== 2) return;
        handleCompanyServiceStatusNoMoney();
    }
)

if (appStore.companyInfo?.serviceStatus === 2) {
    handleCompanyServiceStatusNoMoney();
}

// ========== 全局更新日志流光字幕 ==========
const captions = ref([])
async function loadCaptions() {
    if (!appStore.isLogin || !shouldShowCaption(route.path)) {
        captions.value = []
        return
    }
    try {
        // unreadOnly 只取未读，避免只看到第 1 页里恰好存在的未读条数（原 Bug）
        const res = await getAnnouncementList({ page: 1, pageSize: 10, unreadOnly: true })
        captions.value = res?.code === 0 ? buildUnreadCaptions(res.data?.list) : []
    } catch {
        captions.value = []
    }
}
function handleCaptionAction() {
    router.push('/announcement')
}
onMounted(() => {
    loadCaptions()
    window.addEventListener('announcement-read-change', loadCaptions)
})
onBeforeUnmount(() => {
    window.removeEventListener('announcement-read-change', loadCaptions)
})
watch(() => route.path, loadCaptions)
</script>

<template>
    <div class="h-100vh flex flex-col overflow-hidden">
        <HmHeader />
        <div class="flex flex-1 min-h-0">
            <HmMenu v-model="collapse" />
            <div class="flex-1 viewPage bg-white min-w-0">
                <PageView />
            </div>
        </div>
        <GlobalCaption :captions="captions" @action="handleCaptionAction" />
    </div>
</template>

<style scoped lang="scss">
.viewPage {
    display: flex;
    flex-direction: column;
}
</style>