import { useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { AgentForce } from '@/services/macro/types'

interface TugOfWarCharactersProps {
  agents: AgentForce[]
  netScore: number
}

type Mood = 'happy' | 'sad' | 'neutral'

// Inclinação 3D leve (CSS perspective, sem libs): descanso levemente "de
// cima" por padrão; segue o mouse dentro desses limites (graus).
const REST_TILT_X = 10
const MAX_TILT_X_DELTA = 6
const MAX_TILT_Y = 10
const prefersReducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const STAGE_WIDTH = 760
const STAGE_HEIGHT = 232
const ROPE_Y = 130
const ROPE_X_MIN = 30
const ROPE_X_MAX = 730
const LEFT_ZONE = { min: 70, max: 330, bannerX: 200 }
const RIGHT_ZONE = { min: 430, max: 690, bannerX: 560 }

// Cores dos times espelham o gradiente Estímulo→Aperto do cabo de guerra
// original (chart-1 azul / chart-8 vermelho), para ligar visualmente time e
// lado; a expressão facial (mood) é um sinal independente de quem está
// ganhando agora.
const TEAM_COLOR: Record<-1 | 1, string> = {
  '-1': '#3987e5',
  '1': '#e66767',
}

function clampPct(netScore: number): number {
  return Math.min(100, Math.max(0, (netScore + 100) / 2))
}

/** Distribui `n` posições igualmente dentro de [min, max] (1 posição vai pro centro). */
function distribute(n: number, min: number, max: number): number[] {
  if (n <= 0) return []
  if (n === 1) return [(min + max) / 2]
  const step = (max - min) / (n - 1)
  return Array.from({ length: n }, (_, i) => min + i * step)
}

function moodFor(direction: -1 | 1, netScore: number): Mood {
  if (Math.abs(netScore) < 5) return 'neutral'
  const winningDirection = netScore < 0 ? -1 : 1
  return direction === winningDirection ? 'happy' : 'sad'
}

function mouthPath(hx: number, hy: number, mood: Mood): string {
  if (mood === 'happy') return `M ${hx - 5} ${hy + 3} Q ${hx} ${hy + 9} ${hx + 5} ${hy + 3}`
  if (mood === 'sad') return `M ${hx - 5} ${hy + 7} Q ${hx} ${hy + 2} ${hx + 5} ${hy + 7}`
  return `M ${hx - 5} ${hy + 5} L ${hx + 5} ${hy + 5}`
}

const TEAM_BANNER: Record<Mood, { text: string; className: string }> = {
  happy: { text: '🏆 GANHANDO', className: 'fill-status-good' },
  sad: { text: 'PERDENDO', className: 'fill-status-critical' },
  neutral: { text: 'EMPATE TÉCNICO', className: 'fill-status-warning' },
}

/** Rótulo explícito por time (não por boneco): a carinha já sugere quem está ganhando, mas nomear em texto remove qualquer ambiguidade. */
function TeamBanner({ x, mood }: { x: number; mood: Mood }) {
  const banner = TEAM_BANNER[mood]
  return (
    <text x={x} y={16} textAnchor="middle" className={`text-[15px] font-bold ${banner.className}`}>
      {banner.text}
    </text>
  )
}

interface CharacterProps {
  agent: AgentForce
  x: number
  mood: Mood
}

/** Figura em palito puxando a corda: o aperto de mão fica fixo na corda (x, ROPE_Y); o resto do corpo se inclina para o lado contrário ao centro — mais, se esse lado estiver ganhando agora. */
function Character({ agent, x, mood }: CharacterProps) {
  const awayDir = agent.direction // -1 = inclina p/ esquerda, +1 = inclina p/ direita
  const lean = mood === 'happy' ? 1.3 : mood === 'sad' ? 0.6 : 1
  const color = TEAM_COLOR[agent.direction]

  const headCx = x + awayDir * 16 * lean
  const headCy = 56
  const shoulder = { x: x + awayDir * 11 * lean, y: 72 }
  const hip = { x: x + awayDir * 3 * lean, y: 114 }
  const frontFoot = { x: x - awayDir * 16 * lean, y: 182 }
  const backFoot = { x: x + awayDir * 22 * lean, y: 180 }
  const handLeft = { x: x - 5, y: ROPE_Y }
  const handRight = { x: x + 5, y: ROPE_Y }

  return (
    <g>
      <text x={x} y={38} textAnchor="middle" className="fill-ink-secondary text-[13px] font-medium">
        {agent.label}
      </text>

      <line x1={hip.x} y1={hip.y} x2={frontFoot.x} y2={frontFoot.y} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <line x1={hip.x} y1={hip.y} x2={backFoot.x} y2={backFoot.y} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <line x1={shoulder.x} y1={shoulder.y} x2={hip.x} y2={hip.y} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <line x1={shoulder.x} y1={shoulder.y} x2={handLeft.x} y2={handLeft.y} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={shoulder.x} y1={shoulder.y} x2={handRight.x} y2={handRight.y} stroke={color} strokeWidth={2.5} strokeLinecap="round" />

      <circle cx={headCx} cy={headCy} r={12} fill={color} />
      <circle cx={headCx - 4} cy={headCy - 3} r={1.6} className="fill-page" />
      <circle cx={headCx + 4} cy={headCy - 3} r={1.6} className="fill-page" />
      <path
        d={mouthPath(headCx, headCy, mood)}
        fill="none"
        className={mood === 'happy' ? 'stroke-status-good' : mood === 'sad' ? 'stroke-status-critical' : 'stroke-page'}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </g>
  )
}

/** Ilustração do cabo de guerra: cada agente puxa a corda para seu lado (direction); quem está do lado que o placar líquido favorece agora puxa com cara feliz, o outro lado com cara triste. */
export function TugOfWarCharacters({ agents, netScore }: TugOfWarCharactersProps) {
  const leftAgents = agents.filter((a) => a.direction === -1)
  const rightAgents = agents.filter((a) => a.direction === 1)
  const leftX = distribute(leftAgents.length, LEFT_ZONE.min, LEFT_ZONE.max)
  const rightX = distribute(rightAgents.length, RIGHT_ZONE.min, RIGHT_ZONE.max)
  const knotCx = ROPE_X_MIN + (clampPct(netScore) / 100) * (ROPE_X_MAX - ROPE_X_MIN)
  const leftMood = moodFor(-1, netScore)
  const rightMood = moodFor(1, netScore)

  const [tilt, setTilt] = useState({ rx: prefersReducedMotion ? 0 : REST_TILT_X, ry: 0 })
  const [isFollowing, setIsFollowing] = useState(false)

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    setIsFollowing(true)
    setTilt({ ry: (px - 0.5) * 2 * MAX_TILT_Y, rx: REST_TILT_X - (py - 0.5) * 2 * MAX_TILT_X_DELTA })
  }

  function handlePointerLeave() {
    setIsFollowing(false)
    setTilt({ rx: prefersReducedMotion ? 0 : REST_TILT_X, ry: 0 })
  }

  return (
    <div className="[perspective:1100px]" onPointerMove={handlePointerMove} onPointerLeave={handlePointerLeave}>
      <div
        className="[transform-style:preserve-3d]"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: `transform ${isFollowing ? 60 : 400}ms ${isFollowing ? 'linear' : 'ease-out'}`,
          boxShadow: `${-tilt.ry * 1.4}px ${14 + (tilt.rx - REST_TILT_X) * 1.2}px 28px rgba(0,0,0,0.45)`,
        }}
      >
        <svg
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Cabo de guerra: time Estímulo (${TEAM_BANNER[leftMood].text.replace('🏆 ', '').toLowerCase()}) vs. time Aperto (${TEAM_BANNER[rightMood].text.replace('🏆 ', '').toLowerCase()})`}
        >
          <defs>
            {/* userSpaceOnUse: o padrão objectBoundingBox não pinta numa <line> horizontal, cuja bounding box tem altura zero. */}
            <linearGradient id="tugOfWarRope" gradientUnits="userSpaceOnUse" x1={ROPE_X_MIN} x2={ROPE_X_MAX} y1={ROPE_Y} y2={ROPE_Y}>
              <stop offset="0%" stopColor="#3987e5" stopOpacity={0.7} />
              <stop offset="50%" stopColor="#2c2c2a" stopOpacity={1} />
              <stop offset="100%" stopColor="#e66767" stopOpacity={0.7} />
            </linearGradient>
          </defs>

          <line x1={ROPE_X_MIN} y1={ROPE_Y} x2={ROPE_X_MAX} y2={ROPE_Y} stroke="url(#tugOfWarRope)" strokeWidth={5} strokeLinecap="round" />
          <circle cx={knotCx} cy={ROPE_Y} r={11} className="fill-ink-primary stroke-surface" strokeWidth={4} />

          <TeamBanner x={LEFT_ZONE.bannerX} mood={leftMood} />
          <TeamBanner x={RIGHT_ZONE.bannerX} mood={rightMood} />

          {leftAgents.map((agent, i) => (
            <Character key={agent.id} agent={agent} x={leftX[i]} mood={leftMood} />
          ))}
          {rightAgents.map((agent, i) => (
            <Character key={agent.id} agent={agent} x={rightX[i]} mood={rightMood} />
          ))}
        </svg>
      </div>
    </div>
  )
}
