<script>
import { defineComponent, h, Transition } from "vue";
import { RouterView } from "vue-router";
export default defineComponent({
    props: ["renderPageNameList"],
    setup() {
        return () => h(RouterView, null, ({ Component, route }) => h(
            Transition,
            { name: 'fade-slide', mode: 'out-in' },
            () => h('div', {
                class: "pageViewContainer overflow-y-auto bg-[#fff] h-100%",
                key: route.fullPath
            }, h(Component))
        ))
    }
})
</script>

<style>
.fade-slide-leave-active,
.fade-slide-enter-active {
    transition: all 0.3s;
}

.fade-slide-enter-from {
    opacity: 0;
    transform: translateX(30px);
}

.fade-slide-leave-to {
    opacity: 0;
    transform: translateX(-30px);
}
</style>