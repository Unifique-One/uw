<template>
  <div class="ai-bg">
    <canvas ref="aiCanvas" id="aiCanvas"></canvas>
    <div class="ai-glow"></div>
  </div>
</template>

<script setup lang="ts">
const aiCanvas = ref<HTMLCanvasElement | null>(null)

onMounted(() => {
  if (!aiCanvas.value) return
  
  const canvas = aiCanvas.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const nodes: Array<{
    x: number
    y: number
    vx: number
    vy: number
  }> = []
  
  const NODE_COUNT = 35

  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2
    })
  }

  function draw() {
    if (!ctx || !canvas) return
    
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    for (let n of nodes) {
      n.x += n.vx
      n.y += n.vy
      
      if (n.x < 0 || n.x > canvas.width) n.vx *= -1
      if (n.y < 0 || n.y > canvas.height) n.vy *= -1
      
      ctx.beginPath()
      ctx.arc(n.x, n.y, 2, 0, Math.PI * 2)
      ctx.fillStyle = '#7ea1ff'
      ctx.fill()
    }
    
    connect()
    requestAnimationFrame(draw)
  }

  function connect() {
    if (!ctx) return
    
    for (let a = 0; a < nodes.length; a++) {
      for (let b = a; b < nodes.length; b++) {
        let dx = nodes[a].x - nodes[b].x
        let dy = nodes[a].y - nodes[b].y
        let dist = Math.sqrt(dx * dx + dy * dy)
        
        if (dist < 160) {
          let opacity = 1 - (dist / 160)
          ctx.strokeStyle = `rgba(126, 161, 255, ${opacity * 0.6})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(nodes[a].x, nodes[a].y)
          ctx.lineTo(nodes[b].x, nodes[b].y)
          ctx.stroke()
        }
      }
    }
  }

  draw()

  const handleResize = () => {
    if (!canvas) return
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }

  window.addEventListener('resize', handleResize)

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
  })
})
</script>

<style scoped>
.ai-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: #05081f;
  overflow: hidden;
}

#aiCanvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.ai-glow {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 500px;
  height: 500px;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(33, 36, 146, 0.35), transparent 70%);
  filter: blur(60px);
  pointer-events: none;
}
</style>
