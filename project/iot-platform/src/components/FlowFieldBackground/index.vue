<script setup>
/**
 * FlowFieldBackground —— 复刻 deepseek.com 首页 hero 背景
 *
 * 结构（自下而上）：
 *   1. WebGL2 片元着色器：噪声 → 域扭曲 → swirl 迭代 → checks/stripes 图案 → 多色混合
 *   2. 2D Canvas 点阵网格（纯装饰，只在尺寸变化时重绘，触屏设备隐藏）
 *   3. 统一的 CSS mask 自上而下淡出
 *
 * 性能策略：
 *   - 渲染帧率上限 30fps（带相位补偿）
 *   - IntersectionObserver + visibilitychange：不可见即停
 *   - DPR 上限：着色器 1.5，网格 2
 *   - prefers-reduced-motion 或启动后 3s 内实测帧率 < 24fps → 退化为静帧
 *   - 不支持 WebGL2 → 回退到 CSS 渐变
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  /** 形状：checks（棋盘）/ stripes（条纹）/ gradient（渐变） */
  shape: { type: String, default: 'checks' },
  /** 颜色序列，2~6 个，建议首个为底色 */
  colors: {
    type: Array,
    default: () => ['#8AA3D6', '#FFFFFF', '#FFFFFF']
  },
  /** 流动速度，百分比（100 = 基准速度） */
  speed: { type: Number, default: 14 },
  /** 域扭曲强度（0~100） */
  distortion: { type: Number, default: 20 },
  /** swirl 强度（0~100） */
  swirl: { type: Number, default: 12 },
  /** swirl 迭代次数（1~30） */
  swirlIterations: { type: Number, default: 8 },
  /** 图案密度（0~100） */
  scale: { type: Number, default: 0.5 },
  /** 旋转角度（-90~90） */
  rotation: { type: Number, default: -5 },
  /** 图案分界比例（0~100） */
  proportion: { type: Number, default: 50 },
  /** 颜色过渡柔和度（0~100） */
  softness: { type: Number, default: 100 },
  /** 图案密度（0~100） */
  shapeScale: { type: Number, default: 10 },
  /** x 方向偏移（百分比） */
  offsetX: { type: Number, default: 0 },
  /** y 方向偏移（百分比） */
  offsetY: { type: Number, default: 65 },
  /** 颗粒噪点（0 关闭） */
  grain: { type: Number, default: 0 },
  /** 是否显示点阵网格 */
  grid: { type: Boolean, default: true },
  /** 网格颜色（rgb 数值串） */
  gridColor: { type: String, default: '60, 100, 160' },
  /** 网格间距（px） */
  gridSpacing: { type: Number, default: 90 },
  /** 网格线透明度 */
  gridLineOpacity: { type: Number, default: 0.1 },
  /** 网格点透明度 */
  gridDotOpacity: { type: Number, default: 0.04 },
  /** 遮罩，默认自上而下淡出 */
  mask: {
    type: String,
    default: 'linear-gradient(#000000fc 0%, #000000e8 8.98%, transparent 100%)'
  }
})

const SHAPES = { checks: 0, stripes: 1, gradient: 2 }
const FRAME_INTERVAL = 1000 / 30
const FPS_SAMPLE_MS = 3000
const FPS_MIN = 24

const rootRef = ref(null)
const glCanvasRef = ref(null)
const gridCanvasRef = ref(null)
const fallback = ref(false)

/* ------------------------------------------------------------------ */
/* 着色器                                                              */
/* ------------------------------------------------------------------ */

const VERTEX_SHADER = `#version 300 es
in vec4 a_position;
void main() {
  gl_Position = a_position;
}`

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;

uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1;
uniform vec4 u_color2;
uniform vec4 u_color3;
uniform vec4 u_color4;
uniform vec4 u_color5;
uniform vec4 u_color6;
uniform float u_colorCount;
uniform float u_grain;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;
uniform vec2 u_offset;

out vec4 fragColor;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}

vec3 blend_multi(float mixer, float softness) {
  float edge = 1.0 - softness;
  vec3 col = u_color1.rgb;
  if (u_colorCount > 1.5) {
    float r1 = smoothstep(0.0 + 0.35 * edge, 0.7 - 0.35 * edge, mixer);
    col = mix(col, u_color2.rgb, r1);
  }
  if (u_colorCount > 2.5) {
    float r2 = smoothstep(0.3 + 0.35 * edge, 1.0 - 0.35 * edge, mixer);
    col = mix(col, u_color3.rgb, r2);
  }
  if (u_colorCount > 3.5) {
    col = mix(col, u_color4.rgb, smoothstep(0.4, 0.75, mixer));
  }
  if (u_colorCount > 4.5) {
    col = mix(col, u_color5.rgb, smoothstep(0.55, 0.85, mixer));
  }
  if (u_colorCount > 5.5) {
    col = mix(col, u_color6.rgb, smoothstep(0.7, 0.95, mixer));
  }
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;

  float t = .5 * u_time;
  float noise_scale = .0005 + .006 * u_scale;

  uv -= .5;
  uv *= (noise_scale * u_resolution);
  uv = rotate(uv, u_rotation * .5 * PI);
  uv /= u_pixelRatio;
  uv += .5;
  uv += u_offset;

  // 两层噪声求极角，做域扭曲
  float n1 = noise(uv * 1. + t);
  float n2 = noise(uv * 2. - t);
  float angle = n1 * TWO_PI;
  uv.x += 4. * u_distortion * n2 * cos(angle);
  uv.y += 4. * u_distortion * n2 * sin(angle);

  // 迭代 swirl，强度按 1/i 衰减
  float iterations_number = ceil(clamp(u_swirlIterations, 1., 30.));
  for (float i = 1.; i <= 30.0; i++) {
    if (i > iterations_number) break;
    uv.x += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1.5 * uv.y);
    uv.y += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1. * uv.x);
  }

  float proportion = clamp(u_proportion, 0., 1.);

  float shape = 0.;
  float mixer = 0.;
  if (u_shape < .5) {
    vec2 checks_shape_uv = uv * (.5 + 3.5 * u_shapeScale);
    shape = .5 + .5 * sin(checks_shape_uv.x) * cos(checks_shape_uv.y);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else if (u_shape < 1.5) {
    vec2 stripes_shape_uv = uv * (.25 + 3. * u_shapeScale);
    float f = fract(stripes_shape_uv.y);
    shape = smoothstep(.0, .55, f) * smoothstep(1., .45, f);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else {
    float sh = 1. - uv.y;
    sh -= .5;
    sh /= (noise_scale * u_resolution.y);
    sh += .5;
    float shape_scaling = .2 * (1. - u_shapeScale);
    shape = smoothstep(.45 - shape_scaling, .55 + shape_scaling, sh + .3 * (proportion - .5));
    mixer = shape;
  }

  vec3 col = blend_multi(mixer, clamp(u_softness, 0., 1.));
  fragColor = vec4(col, 1.0);

  if (u_grain > 0.0) {
    float g = random(gl_FragCoord.xy + vec2(u_time * 100.0));
    fragColor.rgb += (g - 0.5) * u_grain;
  }
}`

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */

/** #RRGGBB → 0~1 的 RGB 分量 */
function hexToRgb(hex) {
  const value = String(hex || '').replace('#', '')
  if (value.length !== 6) return [0, 0, 0]
  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255
  ]
}

function clampDpr(max) {
  return Math.min(window.devicePixelRatio || 1, max)
}

/* ------------------------------------------------------------------ */
/* 生命周期                                                            */
/* ------------------------------------------------------------------ */

let gl = null
let program = null
let uniforms = {}
let buffer = null
let vertexShader = null
let fragmentShader = null

let rafId = 0
let running = false
let lastFrameAt = 0
let startedAt = 0
let inView = true
let frozen = false
let sampled = false
let sampleStartAt = 0
let frameCount = 0
let resizeTimer = 0
let resizeObserver = null
let intersectionObserver = null
let mediaQuery = null

let gridCtx = null
let gridPoints = []
let gridCols = 0
let gridRows = 0
let gridWidth = 0
let gridHeight = 0

/** 创建编译着色器 */
function compileShader(type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  console.error('[FlowFieldBackground] shader compile error:', gl.getShaderInfoLog(shader))
  gl.deleteShader(shader)
  return null
}

function setupWebGL(canvas) {
  gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: 'low-power'
  })
  if (!gl) return false

  vertexShader = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER)
  fragmentShader = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vertexShader || !fragmentShader) return false

  program = gl.createProgram()
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('[FlowFieldBackground] program link error:', gl.getProgramInfoLog(program))
    return false
  }
  gl.useProgram(program)

  // 一个覆盖全屏的三角形带
  buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  ;[
    'u_time', 'u_pixelRatio', 'u_resolution', 'u_scale', 'u_rotation',
    'u_color1', 'u_color2', 'u_color3', 'u_color4', 'u_color5', 'u_color6',
    'u_colorCount', 'u_grain', 'u_proportion', 'u_softness', 'u_shape',
    'u_shapeScale', 'u_distortion', 'u_swirl', 'u_swirlIterations', 'u_offset'
  ].forEach((name) => {
    uniforms[name] = gl.getUniformLocation(program, name)
  })

  return true
}

function drawShader(now) {
  if (!gl || !program) return
  const colors = Array.from({ length: 6 }, (_, index) =>
    index < props.colors.length ? hexToRgb(props.colors[index]) : [0, 0, 0]
  )
  const dpr = clampDpr(1.5)

  gl.uniform1f(uniforms.u_scale, props.scale)
  gl.uniform2f(uniforms.u_offset, (props.offsetX || 0) / 100, (props.offsetY || 0) / 100)
  gl.uniform1f(uniforms.u_rotation, props.rotation / 90)
  colors.forEach((color, index) => {
    gl.uniform4f(uniforms[`u_color${index + 1}`], color[0], color[1], color[2], 1)
  })
  gl.uniform1f(uniforms.u_colorCount, props.colors.length)
  gl.uniform1f(uniforms.u_grain, props.grain)
  gl.uniform1f(uniforms.u_proportion, props.proportion / 100)
  gl.uniform1f(uniforms.u_softness, props.softness / 100)
  gl.uniform1f(uniforms.u_shape, SHAPES[props.shape] ?? 0)
  gl.uniform1f(uniforms.u_shapeScale, props.shapeScale / 100)
  gl.uniform1f(uniforms.u_distortion, props.distortion / 100)
  gl.uniform1f(uniforms.u_swirl, props.swirl / 50)
  gl.uniform1f(uniforms.u_swirlIterations, props.swirlIterations)
  gl.uniform1f(uniforms.u_time, (now - startedAt) * 0.001 * (props.speed / 100))
  gl.uniform1f(uniforms.u_pixelRatio, dpr)
  gl.uniform2f(uniforms.u_resolution, glCanvasRef.value.width, glCanvasRef.value.height)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
}

/* ------------------------------- 网格 ------------------------------ */

function buildGrid() {
  const spacing = props.gridSpacing
  gridCols = Math.ceil(gridWidth / spacing) + 1
  gridRows = Math.ceil(gridHeight / spacing) + 1
  const offsetX = (gridWidth - (gridCols - 1) * spacing) / 2
  const offsetY = (gridHeight - (gridRows - 1) * spacing) / 2

  gridPoints = []
  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols; col++) {
      gridPoints.push({ x: offsetX + col * spacing, y: offsetY + row * spacing })
    }
  }
}

function linkPoints(from, to) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length <= 20) return

  // 两端各缩进 10px，避免压到圆点
  const unitX = (dx / length) * 10
  const unitY = (dy / length) * 10
  gridCtx.beginPath()
  gridCtx.moveTo(from.x + unitX, from.y + unitY)
  gridCtx.lineTo(to.x - unitX, to.y - unitY)
  gridCtx.stroke()
}

function drawGrid() {
  if (!gridCtx) return

  gridCtx.clearRect(0, 0, gridWidth, gridHeight)
  gridCtx.strokeStyle = `rgba(${props.gridColor}, ${props.gridLineOpacity})`
  gridCtx.lineWidth = 0.5

  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols - 1; col++) {
      linkPoints(gridPoints[row * gridCols + col], gridPoints[row * gridCols + col + 1])
    }
  }
  for (let col = 0; col < gridCols; col++) {
    for (let row = 0; row < gridRows - 1; row++) {
      linkPoints(gridPoints[row * gridCols + col], gridPoints[(row + 1) * gridCols + col])
    }
  }

  gridCtx.fillStyle = `rgba(${props.gridColor}, ${props.gridDotOpacity})`
  gridPoints.forEach((point) => {
    gridCtx.beginPath()
    gridCtx.arc(point.x, point.y, 1.8, 0, Math.PI * 2)
    gridCtx.fill()
  })
}

/* ------------------------------ 渲染循环 ---------------------------- */

function renderFrame(now) {
  rafId = 0
  if (!running) return

  drawShader(now)

  // 启动后采样 3s 实际帧率，过低则退化为静帧
  if (!sampled) {
    frameCount += 1
    if (now - sampleStartAt >= FPS_SAMPLE_MS) {
      const fps = (frameCount * 1000) / (now - sampleStartAt)
      sampled = true
      if (fps < FPS_MIN) {
        frozen = true
        stopLoop()
        return
      }
    }
  }

  schedule()
}

function schedule() {
  if (rafId || !running) return
  rafId = requestAnimationFrame((now) => {
    rafId = 0
    if (!running) return
    const elapsed = now - lastFrameAt
    if (elapsed < FRAME_INTERVAL) {
      // 相位补偿，避免节流导致抖动
      schedule()
      return
    }
    lastFrameAt = now - (elapsed % FRAME_INTERVAL)
    renderFrame(now)
  })
}

function startLoop() {
  if (running || frozen || !gl) return
  running = true
  schedule()
}

function stopLoop() {
  running = false
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function syncLoopState() {
  if (inView && !document.hidden) {
    // 暂停后恢复时重新计时，避免把暂停时长算进帧率采样
    if (!sampled) {
      sampleStartAt = performance.now()
      frameCount = 0
    }
    startLoop()
  } else {
    stopLoop()
  }
}

/* ------------------------------- 尺寸 ------------------------------ */

function applySize() {
  const canvas = glCanvasRef.value
  const root = rootRef.value
  if (!canvas || !root) return

  const rect = root.getBoundingClientRect()
  if (!rect.width || !rect.height) return

  // 着色器画布
  const glDpr = clampDpr(1.5)
  canvas.width = Math.max(1, Math.round(rect.width * glDpr))
  canvas.height = Math.max(1, Math.round(rect.height * glDpr))
  if (gl) {
    gl.viewport(0, 0, canvas.width, canvas.height)
    // 静止状态（降级 / reduced-motion）下也刷新一帧
    if (!running) drawShader(performance.now())
  }

  // 网格画布
  const gridCanvas = gridCanvasRef.value
  if (!gridCanvas) return
  gridWidth = rect.width
  gridHeight = rect.height
  const gridDpr = clampDpr(2)
  gridCanvas.width = Math.max(1, Math.round(gridWidth * gridDpr))
  gridCanvas.height = Math.max(1, Math.round(gridHeight * gridDpr))
  gridCtx = gridCanvas.getContext('2d')
  gridCtx.setTransform(gridDpr, 0, 0, gridDpr, 0, 0)
  buildGrid()
  drawGrid()
}

function onResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    resizeTimer = 0
    applySize()
  }, 100)
}

/* ------------------------------ 初始化 ------------------------------ */

function dispose() {
  stopLoop()
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  window.removeEventListener('resize', onResize)
  document.removeEventListener('visibilitychange', syncLoopState)
  mediaQuery?.removeEventListener?.('change', onMotionChange)

  if (gl) {
    if (program) gl.deleteProgram(program)
    if (vertexShader) gl.deleteShader(vertexShader)
    if (fragmentShader) gl.deleteShader(fragmentShader)
    if (buffer) gl.deleteBuffer(buffer)
  }
  gl = null
  program = null
  buffer = null
  uniforms = {}
}

function onMotionChange(event) {
  if (event.matches) {
    stopLoop()
    return
  }
  // 用户重新允许动效：重置采样状态后恢复
  frozen = false
  sampled = false
  frameCount = 0
  sampleStartAt = performance.now()
  startedAt = performance.now()
  syncLoopState()
}

onMounted(() => {
  const canvas = glCanvasRef.value
  const root = rootRef.value
  if (!canvas || !root) return

  const supported = setupWebGL(canvas)
  fallback.value = !supported

  startedAt = performance.now()
  lastFrameAt = 0
  sampleStartAt = startedAt
  frameCount = 0
  applySize()

  if (!supported) return

  // 初始只画一帧，避免首屏空白
  drawShader(performance.now())

  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  mediaQuery.addEventListener?.('change', onMotionChange)

  if (!mediaQuery.matches) {
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting
        syncLoopState()
      }, { threshold: 0 })
      intersectionObserver.observe(root)
    }
    document.addEventListener('visibilitychange', syncLoopState)
    syncLoopState()
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(root)
  } else {
    window.addEventListener('resize', onResize)
  }
})

onBeforeUnmount(dispose)
</script>

<template>
  <div
    ref="rootRef"
    class="flow-field"
    :class="{ 'is-fallback': fallback }"
    aria-hidden="true"
    :style="{
      mask: props.mask,
      WebkitMask: props.mask
    }"
  >
    <canvas ref="glCanvasRef" class="flow-field__gl"></canvas>
    <canvas v-if="props.grid" ref="gridCanvasRef" class="flow-field__grid"></canvas>
  </div>
</template>

<style scoped>
.flow-field {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  /* WebGL2 不可用时的兜底底色 */
  background: radial-gradient(circle at 40% 35%, #dbe7f5 0%, #eff5fc 55%, #ffffff 100%);
}

.flow-field__gl,
.flow-field__grid {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.flow-field__gl {
  background: transparent;
}

.flow-field__grid {
  display: none;
}

/* 触屏设备隐藏网格，节省性能 */
@media (hover: hover) and (pointer: fine) {
  .flow-field__grid {
    display: block;
  }
}

/* 着色器不可用时退化为纯渐变 */
.flow-field.is-fallback .flow-field__gl {
  display: none;
}
</style>
