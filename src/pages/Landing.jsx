import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import ConnectButton from '@/components/ConnectButton.jsx'

// ── Global animation styles injected once ─────────────────────
const ANIM_STYLES = `
  @keyframes ticker {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
  @keyframes float-slow {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    33%       { transform: translateY(-18px) rotate(1deg); }
    66%       { transform: translateY(-8px) rotate(-1deg); }
  }
  @keyframes float-med {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    50%       { transform: translateY(-12px) rotate(2deg); }
  }
  @keyframes pulse-ring {
    0%   { transform: scale(1);   opacity: 0.6; }
    100% { transform: scale(2.2); opacity: 0; }
  }
  @keyframes scan {
    0%   { transform: translateY(-100%); opacity: 0; }
    10%  { opacity: 1; }
    90%  { opacity: 1; }
    100% { transform: translateY(400%); opacity: 0; }
  }
  @keyframes counter-up {
    from { transform: translateY(100%); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }
  @keyframes glow-pulse {
    0%, 100% { opacity: 0.4; }
    50%       { opacity: 0.8; }
  }
  @keyframes draw-line {
    from { stroke-dashoffset: 1000; }
    to   { stroke-dashoffset: 0; }
  }
  @keyframes rotate-slow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes shimmer-move {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(40px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fade-in-scale {
    from { opacity: 0; transform: scale(0.92); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes slide-in-left {
    from { opacity: 0; transform: translateX(-60px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes slide-in-right {
    from { opacity: 0; transform: translateX(60px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes number-tick {
    0%   { transform: translateY(0); }
    25%  { transform: translateY(-25%); }
    50%  { transform: translateY(-50%); }
    75%  { transform: translateY(-75%); }
    100% { transform: translateY(-100%); }
  }
  @keyframes card-hover-glow {
    0%, 100% { box-shadow: 0 0 20px #3ddc6e11; }
    50%       { box-shadow: 0 0 40px #3ddc6e33; }
  }

  .reveal-up {
    opacity: 0;
    transform: translateY(50px);
    transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .reveal-up.visible {
    opacity: 1;
    transform: translateY(0);
  }
  .reveal-left {
    opacity: 0;
    transform: translateX(-50px);
    transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .reveal-left.visible {
    opacity: 1;
    transform: translateX(0);
  }
  .reveal-right {
    opacity: 0;
    transform: translateX(50px);
    transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .reveal-right.visible {
    opacity: 1;
    transform: translateX(0);
  }
  .reveal-scale {
    opacity: 0;
    transform: scale(0.88);
    transition: opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .reveal-scale.visible {
    opacity: 1;
    transform: scale(1);
  }

  .card-3d {
    transform-style: preserve-3d;
    transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.4s ease;
  }
  .card-3d:hover {
    box-shadow: 0 30px 60px rgba(0,0,0,0.4), 0 0 30px #3ddc6e22;
  }

  .shimmer-text {
    background: linear-gradient(
      90deg,
      #e8f5ec 0%,
      #3ddc6e 25%,
      #6fefaa 50%,
      #3ddc6e 75%,
      #e8f5ec 100%
    );
    background-size: 200% auto;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    animation: shimmer-move 4s linear infinite;
  }

  .stat-number {
    display: inline-block;
    overflow: hidden;
    vertical-align: bottom;
  }

  .magnetic-btn {
    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .grass-particle {
    position: absolute;
    pointer-events: none;
    font-size: 1.2rem;
    animation: float-slow 6s ease-in-out infinite;
  }

  .hex-grid-item {
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .hex-grid-item:hover {
    transform: translateY(-8px) scale(1.05);
    border-color: #3ddc6e55 !important;
    box-shadow: 0 20px 40px rgba(0,0,0,0.3), 0 0 20px #3ddc6e22;
  }

  .progress-bar-fill {
    transition: width 1.5s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @media (max-width: 768px) {
    .hide-mobile { display: none !important; }
    .mobile-stack { flex-direction: column !important; }
  }
`

// ── Intersection Observer hook ────────────────────────────────
function useReveal(threshold = 0.15) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('visible')
          observer.unobserve(el)
        }
      },
      { threshold }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return ref
}

// ── Stagger children reveal ───────────────────────────────────
function useStaggerReveal(threshold = 0.1) {
  const ref = useRef(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return
    const children = container.querySelectorAll('[data-stagger]')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          children.forEach((child, i) => {
            setTimeout(() => child.classList.add('visible'), i * 120)
          })
          observer.unobserve(container)
        }
      },
      { threshold }
    )
    observer.observe(container)
    return () => observer.disconnect()
  }, [])
  return ref
}

// ── 3D Card tilt effect ───────────────────────────────────────
function use3DTilt() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width  - 0.5
      const y = (e.clientY - rect.top)  / rect.height - 0.5
      el.style.transform = `perspective(1000px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(10px)`
    }
    const onLeave = () => {
      el.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg) translateZ(0px)'
    }
    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
    }
  }, [])
  return ref
}

// ── Parallax scroll hook ──────────────────────────────────────
function useParallax(speed = 0.3) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      const rect = el.getBoundingClientRect()
      const scrollY = window.scrollY
      const offset  = (rect.top + scrollY) * speed
      el.style.transform = `translateY(${-offset * 0.15}px)`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [speed])
  return ref
}

// ── Animated counter ──────────────────────────────────────────
function AnimatedCounter({ target, prefix = '', suffix = '', duration = 2000 }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const start = Date.now()
        const tick = () => {
          const elapsed = Date.now() - start
          const progress = Math.min(elapsed / duration, 1)
          const eased = 1 - Math.pow(1 - progress, 3)
          setCount(Math.floor(eased * target))
          if (progress < 1) requestAnimationFrame(tick)
          else setCount(target)
        }
        requestAnimationFrame(tick)
        observer.unobserve(el)
      }
    }, { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [target, duration])

  return (
    <span ref={ref}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  )
}

// ── Floating particles ────────────────────────────────────────
function FloatingParticles() {
  const particles = [
    { emoji: '🌿', top: '15%', left: '8%',  delay: '0s',   dur: '7s'  },
    { emoji: '✦',  top: '25%', left: '92%', delay: '1.5s', dur: '6s'  },
    { emoji: '🌿', top: '60%', left: '5%',  delay: '3s',   dur: '8s'  },
    { emoji: '◈',  top: '75%', left: '95%', delay: '0.5s', dur: '5s'  },
    { emoji: '✦',  top: '45%', left: '3%',  delay: '2s',   dur: '9s'  },
    { emoji: '🌿', top: '85%', left: '88%', delay: '4s',   dur: '7s'  },
    { emoji: '◆',  top: '10%', left: '50%', delay: '1s',   dur: '10s' },
    { emoji: '✦',  top: '50%', left: '97%', delay: '3.5s', dur: '6s'  },
  ]

  return (
    <>
      {particles.map((p, i) => (
        <div key={i} className="grass-particle" style={{
          top: p.top, left: p.left,
          animationDuration: p.dur,
          animationDelay: p.delay,
          opacity: 0.25,
          fontSize: p.emoji === '🌿' ? '1.4rem' : '0.8rem',
          color: '#3ddc6e',
          zIndex: 0,
        }}>
          {p.emoji}
        </div>
      ))}
    </>
  )
}

// ── Animated grid background ──────────────────────────────────
function AnimatedGrid() {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let frame = 0
    let animId

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      frame++
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const gridSize = 60
      const cols = Math.ceil(canvas.width  / gridSize) + 1
      const rows = Math.ceil(canvas.height / gridSize) + 1

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * gridSize
          const y = j * gridSize
          const wave = Math.sin((i + j + frame * 0.02) * 0.5) * 0.5 + 0.5
          const alpha = wave * 0.08 + 0.02

          ctx.strokeStyle = `rgba(61, 220, 110, ${alpha})`
          ctx.lineWidth   = 0.5

          // Horizontal lines
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + gridSize, y)
          ctx.stroke()

          // Vertical lines
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + gridSize)
          ctx.stroke()

          // Dot at intersection
          if (wave > 0.7) {
            ctx.beginPath()
            ctx.arc(x, y, 1.2, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(61, 220, 110, ${alpha * 3})`
            ctx.fill()
          }
        }
      }

      animId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas ref={canvasRef} style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 0,
    }} />
  )
}

// ── Scan line effect ──────────────────────────────────────────
function ScanLine() {
  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      overflow: 'hidden',
      zIndex: 1,
    }}>
      <div style={{
        position: 'absolute',
        left: 0, right: 0,
        height: 2,
        background: 'linear-gradient(90deg, transparent, #3ddc6e44, transparent)',
        animation: 'scan 6s ease-in-out infinite',
        top: 0,
      }} />
    </div>
  )
}

// ── Hero stat card ────────────────────────────────────────────
function HeroStat({ value, label, delay = '0s' }) {
  return (
    <div style={{
      padding: 'var(--space-4) var(--space-5)',
      background: 'rgba(13, 26, 16, 0.8)',
      backdropFilter: 'blur(12px)',
      border: '1px solid #2d6b3a55',
      borderRadius: 'var(--radius-lg)',
      textAlign: 'center',
      animation: `fade-up 0.8s cubic-bezier(0.16,1,0.3,1) ${delay} both`,
    }}>
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.6rem',
        fontWeight: 800,
        color: '#3ddc6e',
        lineHeight: 1,
        marginBottom: 4,
      }}>
        {value}
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '0.65rem',
        color: '#4a6b52',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
      }}>
        {label}
      </div>
    </div>
  )
}

// ── Multiplier tier card ──────────────────────────────────────
function MultiplierCard({ days, label, mult, color, badge, index }) {
  const tiltRef = use3DTilt()
  const WIDTH_MAP = { 0: '25%', 3: '50%', 7: '75%', '30+': '100%' }

  return (
    <div
      ref={tiltRef}
      className="card-3d"
      data-stagger
      style={{
        padding: 'var(--space-5)',
        background: 'rgba(13,26,16,0.6)',
        backdropFilter: 'blur(16px)',
        border: `1px solid ${color}33`,
        borderRadius: 'var(--radius-xl)',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'default',
        opacity: 0,
        transform: 'translateY(40px)',
        transition: `opacity 0.7s ease ${index * 0.1}s, transform 0.7s cubic-bezier(0.16,1,0.3,1) ${index * 0.1}s`,
      }}
    >
      {/* Corner accent */}
      <div style={{
        position: 'absolute', top: 0, right: 0,
        width: 80, height: 80,
        background: `radial-gradient(circle at top right, ${color}22, transparent 70%)`,
        pointerEvents: 'none',
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)' }}>
        <div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            color: '#4a6b52',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginBottom: 4,
          }}>
            {label}
          </div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: '2.2rem',
            fontWeight: 800,
            color: color,
            lineHeight: 1,
          }}>
            {mult}
          </div>
        </div>
        <div style={{
          width: 48, height: 48,
          borderRadius: 'var(--radius-md)',
          background: `${color}15`,
          border: `1px solid ${color}33`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: '0.85rem',
          color: color,
        }}>
          {days === '30+' ? '30+' : days + 'd'}
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 4, background: '#1a3d22', borderRadius: 999, overflow: 'hidden' }}>
        <div
          className="progress-bar-fill"
          style={{
            height: '100%',
            width: '0%',
            background: `linear-gradient(90deg, ${color}88, ${color})`,
            borderRadius: 999,
            '--target-width': WIDTH_MAP[days] || '50%',
          }}
          ref={el => {
            if (el) {
              setTimeout(() => {
                el.style.width = WIDTH_MAP[days] || '50%'
              }, 600 + index * 150)
            }
          }}
        />
      </div>

      {badge && (
        <div style={{
          marginTop: 'var(--space-3)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '2px 10px',
          background: '#d4af3722',
          border: '1px solid #d4af3744',
          borderRadius: 999,
          fontFamily: 'var(--font-mono)',
          fontSize: '0.65rem',
          color: '#d4af37',
          letterSpacing: '0.08em',
        }}>
          {'★ ' + badge}
        </div>
      )}
    </div>
  )
}

// ── Step card ─────────────────────────────────────────────────
function StepCard({ n, title, body, icon, index }) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      data-stagger
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: 'var(--space-6)',
        background: hovered ? 'rgba(18,32,22,0.9)' : 'rgba(13,26,16,0.5)',
        backdropFilter: 'blur(16px)',
        border: `1px solid ${hovered ? '#3ddc6e44' : '#1a2e1e'}`,
        borderRadius: 'var(--radius-xl)',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'default',
        transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
        transform: hovered ? 'translateY(-6px)' : 'translateY(0)',
        boxShadow: hovered ? '0 24px 48px rgba(0,0,0,0.4), 0 0 24px #3ddc6e18' : 'none',
        opacity: 0,
      }}
      ref={el => {
        if (el && !el._observed) {
          el._observed = true
          const obs = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) {
              setTimeout(() => {
                el.style.opacity = '1'
                el.style.transform = hovered ? 'translateY(-6px)' : 'translateY(0)'
              }, index * 120)
              obs.unobserve(el)
            }
          }, { threshold: 0.1 })
          obs.observe(el)
        }
      }}
    >
      {/* Big number watermark */}
      <div style={{
        position: 'absolute',
        top: -10, right: 'var(--space-4)',
        fontFamily: 'var(--font-display)',
        fontSize: '6rem',
        fontWeight: 800,
        color: hovered ? '#3ddc6e18' : '#1a2e1e88',
        lineHeight: 1,
        userSelect: 'none',
        transition: 'color 0.4s ease',
        pointerEvents: 'none',
      }}>
        {n}
      </div>

      {/* Icon */}
      <div style={{
        width: 44, height: 44,
        borderRadius: 'var(--radius-md)',
        background: hovered ? '#3ddc6e22' : '#122016',
        border: `1px solid ${hovered ? '#3ddc6e55' : '#1a3d22'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)',
        fontWeight: 800,
        color: '#3ddc6e',
        marginBottom: 'var(--space-4)',
        fontSize: '1.1rem',
        transition: 'all 0.4s ease',
      }}>
        {icon}
      </div>

      <h4 style={{
        marginBottom: 'var(--space-2)',
        color: hovered ? '#e8f5ec' : '#c8e8ce',
        transition: 'color 0.3s ease',
      }}>
        {title}
      </h4>
      <p style={{
        fontSize: '0.85rem',
        lineHeight: 1.65,
        color: '#8aab92',
      }}>
        {body}
      </p>

      {/* Bottom line reveal */}
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0,
        height: 2,
        width: hovered ? '100%' : '0%',
        background: 'linear-gradient(90deg, #3ddc6e, #6fefaa)',
        transition: 'width 0.5s cubic-bezier(0.16,1,0.3,1)',
        borderRadius: '0 0 var(--radius-xl) var(--radius-xl)',
      }} />
    </div>
  )
}

// ── Animated ticker ───────────────────────────────────────────
const TAPE_ITEMS = [
  '🌿 TOUCH GRASS', '◈ EARN YIELD', '⚡ STARKNET', '◉ GPS VERIFIED',
  '🌿 STAY CONSISTENT', '◈ STACK STRK', '⬆ 3.0x MULTIPLIER',
  '🌿 TOUCH GRASS', '◈ EARN YIELD', '⚡ STARKNET', '◉ GPS VERIFIED',
  '🌿 STAY CONSISTENT',
]

function TickerTape({ reverse = false }) {
  return (
    <div style={{ overflow: 'hidden', padding: '10px 0' }}>
      <div style={{
        display: 'flex',
        gap: 'var(--space-8)',
        animation: `ticker ${reverse ? '20s' : '25s'} linear infinite ${reverse ? 'reverse' : 'normal'}`,
        width: 'max-content',
        whiteSpace: 'nowrap',
      }}>
        {[...TAPE_ITEMS, ...TAPE_ITEMS].map((item, i) => (
          <span key={i} style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            letterSpacing: '0.1em',
            color: i % 4 === 0 ? '#3ddc6e' : i % 4 === 2 ? '#f5a623' : '#4a6b52',
            textTransform: 'uppercase',
          }}>
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Live proof feed simulation ────────────────────────────────
const MOCK_PROOFS = [
  { addr: '0x7cbc...dc6f', location: 'Gandhinagar, IN',   time: '2m ago',  mult: '1.5x' },
  { addr: '0x2f31...a698', location: 'Mumbai, IN',         time: '5m ago',  mult: '2.0x' },
  { addr: '0x9a4d...b3e1', location: 'New York, US',       time: '8m ago',  mult: '1.0x' },
  { addr: '0x3c8f...2d7a', location: 'London, UK',         time: '12m ago', mult: '3.0x' },
  { addr: '0x1e5c...9f4b', location: 'Tokyo, JP',          time: '15m ago', mult: '2.0x' },
]

function LiveProofFeed() {
  const [active, setActive] = useState(0)
  const ref = useReveal(0.2)

  useEffect(() => {
    const interval = setInterval(() => {
      setActive(prev => (prev + 1) % MOCK_PROOFS.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div ref={ref} className="reveal-scale" style={{
      background: 'rgba(7,15,9,0.9)',
      backdropFilter: 'blur(20px)',
      border: '1px solid #1a2e1e',
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      width: '100%',
      maxWidth: 380,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid #0d1a10',
        background: '#0a1a0e',
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: '#3ddc6e',
          boxShadow: '0 0 8px #3ddc6e',
          animation: 'glow-pulse 2s infinite',
        }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#3ddc6e', letterSpacing: '0.08em' }}>
          LIVE PROOF FEED
        </span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: '#2d6b3a' }}>
          {MOCK_PROOFS.length} RECENT
        </span>
      </div>

      {/* Proof rows */}
      {MOCK_PROOFS.map((proof, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
          padding: 'var(--space-3) var(--space-4)',
          borderBottom: '1px solid #0a1208',
          background: i === active ? '#0d2416' : 'transparent',
          transition: 'background 0.5s ease',
        }}>
          <div style={{
            width: 32, height: 32,
            borderRadius: 'var(--radius-sm)',
            background: i === active ? '#3ddc6e22' : '#122016',
            border: `1px solid ${i === active ? '#3ddc6e44' : '#1a2e1e'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.9rem',
            transition: 'all 0.5s ease',
          }}>
            🌿
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              color: i === active ? '#e8f5ec' : '#4a6b52',
              transition: 'color 0.5s ease',
            }}>
              {proof.addr}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#2d6b3a', fontFamily: 'var(--font-mono)' }}>
              {proof.location}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.85rem',
              color: proof.mult === '3.0x' ? '#d4af37' : proof.mult === '2.0x' ? '#3ddc6e' : proof.mult === '1.5x' ? '#f5a623' : '#4a6b52',
            }}>
              {proof.mult}
            </div>
            <div style={{ fontSize: '0.62rem', color: '#2d6b3a', fontFamily: 'var(--font-mono)' }}>
              {proof.time}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Main data ─────────────────────────────────────────────────
const MULTIPLIERS = [
  { days: '0',   label: 'No streak',    mult: '1.0x', color: '#4a6b52' },
  { days: '3',   label: '3-day streak', mult: '1.5x', color: '#f5a623' },
  { days: '7',   label: '7-day streak', mult: '2.0x', color: '#3ddc6e' },
  { days: '30+', label: '30 day streak',mult: '3.0x', color: '#d4af37', badge: 'Governance' },
]

const STEPS = [
  { n: '01', title: 'Stake STRK',  icon: '◈', body: 'Deposit STRK into the GrassFi yield vault. Your capital earns base rate immediately while you build your streak.' },
  { n: '02', title: 'Touch Grass', icon: '🌿', body: 'Step outside once a day. Snap a photo. The app captures your GPS coordinates as proof of physical presence.' },
  { n: '03', title: 'Get Verified', icon: '◉', body: 'GPS coordinates and photo metadata verify your outdoor presence. The protocol checks you are really outside.' },
  { n: '04', title: 'Earn More',   icon: '⬆', body: 'Your streak drives your multiplier. Miss a day and it resets. Stay consistent to reach 3x and governance rights.' },
]

// ── Main Landing page ─────────────────────────────────────────
export default function Landing() {
  const { isConnected } = useWallet()
  const heroRef   = useRef(null)
  const orbRef    = useRef(null)
  const stepsRef  = useStaggerReveal(0.1)
  const multRef   = useStaggerReveal(0.1)
  const heroTextRef = useRef(null)

  // Mouse parallax for hero orb
  useEffect(() => {
    const onMove = (e) => {
      if (!orbRef.current) return
      const x = (e.clientX / window.innerWidth  - 0.5) * 60
      const y = (e.clientY / window.innerHeight - 0.5) * 60
      orbRef.current.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // Hero text parallax on scroll
  useEffect(() => {
    const onScroll = () => {
      if (!heroTextRef.current) return
      const y = window.scrollY
      heroTextRef.current.style.transform = `translateY(${y * 0.2}px)`
      heroTextRef.current.style.opacity   = Math.max(0, 1 - y / 600) + ''
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <main style={{ paddingTop: 'var(--nav-height)', overflowX: 'hidden' }}>
      <style>{ANIM_STYLES}</style>

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section ref={heroRef} style={{
        minHeight: 'calc(100dvh - var(--nav-height))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        padding: 'var(--space-20) var(--space-6)',
      }}>
        {/* Animated canvas grid */}
        <AnimatedGrid />

        {/* Scan line */}
        <ScanLine />

        {/* Floating particles */}
        <FloatingParticles />

        {/* Main glow orb */}
        <div ref={orbRef} style={{
          position: 'absolute',
          top: '45%', left: '50%',
          width: 'clamp(500px, 70vw, 900px)',
          height: 'clamp(500px, 70vw, 900px)',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #3ddc6e14 0%, #3ddc6e06 40%, transparent 70%)',
          pointerEvents: 'none',
          transition: 'transform 0.2s ease-out',
          transform: 'translate(-50%, -50%)',
          zIndex: 1,
        }} />

        {/* Pulse rings */}
        {[1, 2, 3].map(i => (
          <div key={i} style={{
            position: 'absolute',
            top: '50%', left: '50%',
            width: 200, height: 200,
            borderRadius: '50%',
            border: '1px solid #3ddc6e33',
            transform: 'translate(-50%, -50%)',
            animation: `pulse-ring 3s ease-out ${i * 1}s infinite`,
            pointerEvents: 'none',
            zIndex: 1,
          }} />
        ))}

        {/* Hero content */}
        <div ref={heroTextRef} style={{
          position: 'relative', zIndex: 2,
          textAlign: 'center',
          maxWidth: 860,
          width: '100%',
        }}>
          {/* Eyebrow */}
          <div style={{
            display: 'flex', gap: 8, justifyContent: 'center',
            marginBottom: 'var(--space-6)',
            animation: 'fade-up 0.8s cubic-bezier(0.16,1,0.3,1) 0.1s both',
          }}>
            <span style={{
              padding: '4px 14px',
              background: '#3ddc6e15',
              border: '1px solid #3ddc6e44',
              borderRadius: 999,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              color: '#3ddc6e',
              letterSpacing: '0.08em',
            }}>
              ⚡ POWERED BY STARKNET
            </span>
            <span style={{
              padding: '4px 14px',
              background: '#f5a62315',
              border: '1px solid #f5a62344',
              borderRadius: 999,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              color: '#f5a623',
              letterSpacing: '0.08em',
            }}>
              ◉ GPS + PHOTO VERIFIED
            </span>
          </div>

          {/* Main headline */}
          <div style={{ animation: 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) 0.2s both' }}>
            <h1 style={{
              marginBottom: 'var(--space-2)',
              fontSize: 'clamp(2.8rem, 7vw, 6rem)',
              fontWeight: 800,
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
              color: '#e8f5ec',
            }}>
              {'Stake Crypto.'}
            </h1>
            <h1 className="shimmer-text" style={{
              marginBottom: 'var(--space-2)',
              fontSize: 'clamp(2.8rem, 7vw, 6rem)',
              fontWeight: 800,
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
            }}>
              Touch Grass.
            </h1>
            <h1 style={{
              fontSize: 'clamp(2.8rem, 7vw, 6rem)',
              fontWeight: 800,
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
              color: '#e8f5ec',
            }}>
              {'Earn More.'}
            </h1>
          </div>

          {/* Subheadline */}
          <p style={{
            fontSize: 'clamp(1rem, 2.2vw, 1.15rem)',
            color: '#8aab92',
            maxWidth: 520,
            margin: 'var(--space-6) auto var(--space-8)',
            lineHeight: 1.7,
            animation: 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) 0.35s both',
          }}>
            {'GrassFi rewards you for going outside daily. Prove physical presence with GPS and photo. Unlock up to '}
            <span style={{ color: '#d4af37', fontWeight: 700 }}>3x</span>
            {' yield multipliers on your staked STRK.'}
          </p>

          {/* CTA buttons */}
          <div style={{
            display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap',
            animation: 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) 0.5s both',
          }}>
            {isConnected ? (
              <>
                <Link to="/dashboard" className="btn btn--primary btn--lg magnetic-btn">
                  {'Open Dashboard →'}
                </Link>
                <Link to="/stake" style={{
                  padding: '14px 28px',
                  background: 'transparent',
                  border: '1px solid #2d6b3a',
                  borderRadius: 'var(--radius-md)',
                  color: '#3ddc6e',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  transition: 'all 0.3s ease',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}>
                  {'Stake STRK'}
                </Link>
              </>
            ) : (
              <>
                <ConnectButton size="lg" variant="primary" />
                <a href="#how-it-works" style={{
                  padding: '14px 28px',
                  background: 'transparent',
                  border: '1px solid #1a2e1e',
                  borderRadius: 'var(--radius-md)',
                  color: '#8aab92',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  transition: 'all 0.3s ease',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}>
                  {'How it works'}
                </a>
              </>
            )}
          </div>

          {/* Trust line */}
          <p style={{
            marginTop: 'var(--space-6)',
            fontSize: '0.7rem',
            color: '#2d6b3a',
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.1em',
            animation: 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) 0.65s both',
          }}>
            {'NON-CUSTODIAL \u00B7 OPEN SOURCE \u00B7 STARKNET MAINNET'}
          </p>

          {/* Mini stats row */}
          <div style={{
            display: 'flex', gap: 12, justifyContent: 'center',
            flexWrap: 'wrap', marginTop: 'var(--space-8)',
            animation: 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) 0.75s both',
          }}>
            <HeroStat value="3.0x"  label="Max Multiplier"   delay="0.8s" />
            <HeroStat value="30d"   label="Streak For Max"    delay="0.9s" />
            <HeroStat value="8.4%"  label="Base APY"          delay="1.0s" />
            <HeroStat value="GPS"   label="Proof of Presence" delay="1.1s" />
          </div>
        </div>

        {/* Scroll indicator */}
        <div style={{
          position: 'absolute', bottom: 'var(--space-8)',
          left: '50%', transform: 'translateX(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
          animation: 'fade-up 1s ease 1.5s both',
          zIndex: 2,
        }}>
          <div style={{
            width: 24, height: 38,
            border: '1px solid #2d6b3a',
            borderRadius: 12,
            display: 'flex', justifyContent: 'center', paddingTop: 6,
          }}>
            <div style={{
              width: 3, height: 8, background: '#3ddc6e',
              borderRadius: 999,
              animation: 'scan 2s ease-in-out infinite',
            }} />
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: '#2d6b3a', letterSpacing: '0.1em' }}>
            SCROLL
          </span>
        </div>
      </section>

      {/* ── TICKER TAPES ──────────────────────────────────────── */}
      <div style={{ background: '#070f09', borderTop: '1px solid #0d1a10', borderBottom: '1px solid #0d1a10' }}>
        <TickerTape />
        <div style={{ height: 1, background: '#0a1208' }} />
        <TickerTape reverse />
      </div>

      {/* ── LIVE ACTIVITY + STATS ─────────────────────────────── */}
      <section style={{ padding: 'var(--space-20) 0', background: '#070f09', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow */}
        <div style={{
          position: 'absolute', top: '50%', left: '30%',
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, #3ddc6e08 0%, transparent 70%)',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
        }} />

        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 'var(--space-12)',
            alignItems: 'center',
          }}>
            {/* Left: stats */}
            <div>
              <div className="reveal-left" ref={useReveal(0.2)} style={{
                marginBottom: 'var(--space-8)',
              }}>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  color: '#3ddc6e',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  marginBottom: 'var(--space-3)',
                }}>
                  Protocol Stats
                </div>
                <h2 style={{ marginBottom: 'var(--space-2)', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
                  {'Real people,'}
                  <br />
                  <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#3ddc6e' }}>
                    real grass,
                  </span>
                  <br />
                  {'real yield.'}
                </h2>
                <p style={{ color: '#8aab92', maxWidth: 380, lineHeight: 1.7 }}>
                  {'Every proof is GPS-stamped and photo-verified. No faking it. The protocol enforces going outside through cryptographic proof.'}
                </p>
              </div>

              {/* Big stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                {[
                  { n: 1000, suffix: '+', label: 'Daily Proofs Target', color: '#3ddc6e' },
                  { n: 3,    suffix: 'x',  label: 'Max Yield Boost',    color: '#d4af37' },
                  { n: 30,   suffix: 'd',  label: 'Days for Max Tier',  color: '#f5a623' },
                  { n: 100,  suffix: '%',  label: 'On-chain Verified',  color: '#3ddc6e' },
                ].map((stat, i) => (
                  <div key={i} className="reveal-up" ref={useReveal(0.2)} style={{
                    padding: 'var(--space-5)',
                    background: 'rgba(13,26,16,0.4)',
                    border: '1px solid #1a2e1e',
                    borderRadius: 'var(--radius-lg)',
                    transitionDelay: `${i * 0.1}s`,
                  }}>
                    <div style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '2.2rem',
                      fontWeight: 800,
                      color: stat.color,
                      lineHeight: 1,
                      marginBottom: 4,
                    }}>
                      <AnimatedCounter target={stat.n} suffix={stat.suffix} />
                    </div>
                    <div style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.68rem',
                      color: '#4a6b52',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: live feed */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <LiveProofFeed />
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────── */}
      <section id="how-it-works" style={{ padding: 'var(--space-24) 0', background: '#040c06', position: 'relative' }}>
        {/* Decorative line */}
        <div style={{
          position: 'absolute', top: 0, left: '50%',
          width: 1, height: '100%',
          background: 'linear-gradient(to bottom, transparent, #1a2e1e44, transparent)',
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
        }} />

        <div className="container">
          {/* Section header */}
          <div className="reveal-up" ref={useReveal(0.2)} style={{ textAlign: 'center', marginBottom: 'var(--space-16)' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 16px',
              background: '#3ddc6e12',
              border: '1px solid #3ddc6e33',
              borderRadius: 999,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              color: '#3ddc6e',
              letterSpacing: '0.1em',
              marginBottom: 'var(--space-5)',
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3ddc6e', display: 'inline-block' }} />
              HOW IT WORKS
            </div>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', marginBottom: 'var(--space-3)' }}>
              {'Four steps to '}
              <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#3ddc6e' }}>
                maximum yield
              </span>
            </h2>
            <p style={{ color: '#8aab92', maxWidth: 480, margin: '0 auto', lineHeight: 1.7 }}>
              {'The full loop from wallet connection to earning boosted yield on your STRK.'}
            </p>
          </div>

          {/* Steps grid */}
          <div ref={stepsRef} style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 'var(--space-4)',
          }}>
            {STEPS.map((step, i) => (
              <StepCard key={step.n} {...step} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ── MULTIPLIER TIERS ──────────────────────────────────── */}
      <section style={{ padding: 'var(--space-24) 0', background: '#070f09', position: 'relative', overflow: 'hidden' }}>
        {/* Right side glow */}
        <div style={{
          position: 'absolute', top: '50%', right: '-100px',
          width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, #d4af3708 0%, transparent 70%)',
          transform: 'translateY(-50%)',
          pointerEvents: 'none',
        }} />

        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 'var(--space-12)',
            alignItems: 'center',
          }}>
            {/* Left copy */}
            <div className="reveal-left" ref={useReveal(0.2)}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '6px 16px',
                background: '#f5a62312',
                border: '1px solid #f5a62333',
                borderRadius: 999,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                color: '#f5a623',
                letterSpacing: '0.1em',
                marginBottom: 'var(--space-5)',
              }}>
                ◈ YIELD MULTIPLIERS
              </div>

              <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 'var(--space-4)', lineHeight: 1.1 }}>
                {'The longer you '}
                <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#3ddc6e' }}>
                  stay outside,
                </span>
                <br />
                {'the more you earn'}
              </h2>

              <p style={{ color: '#8aab92', marginBottom: 'var(--space-5)', lineHeight: 1.7, maxWidth: 400 }}>
                {'Every consecutive day of valid proof grows your multiplier. Hit 30 days and unlock 3x yield plus governance voting rights.'}
              </p>

              {/* Streak equation */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 10,
                padding: 'var(--space-4) var(--space-5)',
                background: 'rgba(13,26,16,0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid #1a3d22',
                borderRadius: 'var(--radius-lg)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
              }}>
                <span style={{ color: '#4a6b52' }}>Stake</span>
                <span style={{ color: '#2d6b3a' }}>×</span>
                <span style={{ color: '#3ddc6e' }}>Streak</span>
                <span style={{ color: '#2d6b3a' }}>=</span>
                <span style={{ color: '#d4af37', fontWeight: 700 }}>Max Yield</span>
              </div>

              <p style={{ marginTop: 'var(--space-5)', fontSize: '0.82rem', color: '#4a6b52', lineHeight: 1.6 }}>
                {'⚠ Miss a single day and your streak resets to zero. The protocol has no mercy — but the yield is worth it.'}
              </p>
            </div>

            {/* Right: multiplier cards grid */}
            <div ref={multRef} style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-3)',
            }}>
              {MULTIPLIERS.map((m, i) => (
                <MultiplierCard key={m.days} {...m} index={i} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────── */}
      <section style={{ padding: 'var(--space-24) 0', background: '#040c06', position: 'relative', overflow: 'hidden' }}>
        {/* Animated background */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `
            linear-gradient(#3ddc6e06 1px, transparent 1px),
            linear-gradient(90deg, #3ddc6e06 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div className="reveal-up" ref={useReveal(0.2)} style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto' }}>
            {/* Glowing icon */}
            <div style={{
              width: 80, height: 80,
              borderRadius: 'var(--radius-xl)',
              background: 'radial-gradient(circle, #3ddc6e22, #0d2416)',
              border: '1px solid #3ddc6e44',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2rem',
              margin: '0 auto var(--space-6)',
              boxShadow: '0 0 40px #3ddc6e22',
              animation: 'glow-pulse 3s infinite',
            }}>
              🌿
            </div>

            <h2 style={{
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              marginBottom: 'var(--space-4)',
              lineHeight: 1.1,
            }}>
              {'Ready to touch grass '}
              <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#3ddc6e' }}>
                and get paid?
              </span>
            </h2>

            <p style={{
              color: '#8aab92',
              marginBottom: 'var(--space-8)',
              fontSize: '1.05rem',
              lineHeight: 1.7,
              maxWidth: 480,
              margin: '0 auto var(--space-8)',
            }}>
              {'Connect your Starknet wallet to start staking. Your first grass proof unlocks your streak and starts your multiplier journey.'}
            </p>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {isConnected ? (
                <Link to="/dashboard" className="btn btn--primary btn--lg">
                  {'Go to Dashboard →'}
                </Link>
              ) : (
                <ConnectButton size="lg" />
              )}
            </div>

            {/* Social proof */}
            <div style={{
              marginTop: 'var(--space-8)',
              display: 'flex', gap: 'var(--space-6)',
              justifyContent: 'center', flexWrap: 'wrap',
            }}>
              {[
                { icon: '⚡', text: 'Starknet Native' },
                { icon: '◉', text: 'GPS Verified'    },
                { icon: '🔓', text: 'Non-Custodial'  },
                { icon: '⬆', text: 'Up to 3x Yield' },
              ].map(item => (
                <div key={item.text} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  color: '#4a6b52',
                }}>
                  <span style={{ color: '#3ddc6e' }}>{item.icon}</span>
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid #0d1a10',
        padding: 'var(--space-8) 0',
        background: '#040c06',
      }}>
        <div className="container" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
        }}>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '1.1rem',
            color: '#3ddc6e',
            letterSpacing: '-0.02em',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            🌿 GrassFi
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.6rem',
              color: '#2d6b3a',
              fontWeight: 400,
              letterSpacing: '0.08em',
            }}>
              v1.0
            </span>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
            {[
              { label: 'GitHub',    href: '#' },
              { label: 'Discord',   href: '#' },
              { label: 'Twitter',   href: '#' },
              { label: 'Docs',      href: '#' },
            ].map(link => (
              <a key={link.label} href={link.href} style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                color: '#4a6b52',
                textDecoration: 'none',
                transition: 'color 0.2s ease',
              }}
              onMouseEnter={e => e.target.style.color = '#3ddc6e'}
              onMouseLeave={e => e.target.style.color = '#4a6b52'}
              >
                {link.label}
              </a>
            ))}
          </div>

          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.68rem',
            color: '#1a3d22',
            letterSpacing: '0.06em',
          }}>
            {'BUILT ON STARKNET \u00B7 NON-CUSTODIAL'}
          </span>
        </div>
      </footer>
    </main>
  )
}