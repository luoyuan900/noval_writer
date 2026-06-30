import { useEffect, useRef } from 'react'

interface FireworksEffectProps {
  /** 每次 trigger 数值增加时播放一次烟花动画 */
  trigger: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

const FIREWORK_COLORS = [
  '#ff6b6b', '#f7d046', '#6bcf7f', '#4d9de0', '#b06bcf', '#ffd700', '#ff9ff3', '#74b9ff',
]

/**
 * 烟花特效：覆盖整个视口的一次性粒子动画。
 * 父层以 position:fixed; inset:0; pointer-events:none 覆盖，不阻挡输入。
 * 每次 trigger 增加时播放约 1.8 秒动画后自动清空 canvas。
 */
export default function FireworksEffect({ trigger }: FireworksEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const lastTriggerRef = useRef(0)

  useEffect(() => {
    // 检查用户是否启用了"减少动效"系统偏好
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    if (trigger === lastTriggerRef.current) return
    lastTriggerRef.current = trigger
    if (trigger <= 0) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: Particle[] = []
    // 3-5 个随机发射点
    const launchCount = 3 + Math.floor(Math.random() * 3)

    for (let i = 0; i < launchCount; i++) {
      const cx = canvas.width * (0.2 + Math.random() * 0.6)
      const cy = canvas.height * (0.2 + Math.random() * 0.4)
      const particleCount = 40 + Math.floor(Math.random() * 30)
      const baseColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]
      for (let j = 0; j < particleCount; j++) {
        const angle = (Math.PI * 2 * j) / particleCount + Math.random() * 0.3
        const speed = 2 + Math.random() * 4
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 60 + Math.random() * 30,
          color:
            Math.random() < 0.7
              ? baseColor
              : FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
          size: 2 + Math.random() * 2,
        })
      }
    }

    const startTime = performance.now()
    const duration = 1800
    let rafId: number | null = null

    const animate = (now: number) => {
      const elapsed = now - startTime
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      let alive = false
      for (const p of particles) {
        if (p.life >= p.maxLife) continue
        alive = true
        p.life += 1
        p.vy += 0.08 // 重力
        p.vx *= 0.99 // 空气阻力
        p.vy *= 0.99
        p.x += p.vx
        p.y += p.vy
        const alpha = Math.max(0, 1 - p.life / p.maxLife)
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (elapsed < duration && alive) {
        rafId = requestAnimationFrame(animate)
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        rafId = null
      }
    }
    rafId = requestAnimationFrame(animate)

    // 兜底清理：动画时长 + 缓冲后强制清空
    const timeoutId = window.setTimeout(() => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }, duration + 200)

    return () => {
      window.removeEventListener('resize', resize)
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }
      clearTimeout(timeoutId)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [trigger])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1100,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  )
}
