import { onMounted, onUnmounted } from 'vue'

// ECharts 容器 resize 组合函数：监听 window resize 自适应 + 卸载清理
export function useChartResize(getInstance) {
  const handleResize = () => {
    const chart = getInstance()
    chart && chart.resize()
  }
  onMounted(() => {
    window.addEventListener('resize', handleResize)
  })
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    const chart = getInstance()
    chart && chart.dispose()
  })
}
