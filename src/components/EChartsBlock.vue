<template>
  <div ref="chartRef" :style="{ width, height }"></div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option:   { type: Object, required: true },
  width:    { type: String, default: '100%' },
  height:   { type: String, default: '360px' },
  renderer: { type: String, default: 'canvas' } // 需要 SVG 渲染可传 'svg'
})

const chartRef = ref(null)
let chart

function render() {
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value, undefined, { renderer: props.renderer })
    window.addEventListener('resize', resize)
  }
  chart.setOption(props.option, true)
}
function resize() { chart && chart.resize() }

onMounted(render)
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  if (chart) { chart.dispose(); chart = null }
})
watch(() => props.option, render, { deep: true })
</script>
