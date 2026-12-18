import { useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { AgentForce } from '@/services/macro/types'

interface TugOfWarCharactersProps {
  agents: AgentForce[]
  netScore: number
}

type Mood = 'happy' | 'sad' | 'neutral'

// Inclinação 3D interativa (CSS perspective, sem libs): descanso levemente
// "de cima" por padrão; segue o mouse dentro desses limites (graus).
const REST_TILT_X = 10
const MAX_TILT_X_DELTA = 5
const MAX_TILT_Y = 8
const prefersReducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A profundidade de verdade vem daqui: a cena não é 1 plano só girando (o
// que parece "chapado"), e sim 4 camadas em Z diferentes dentro do mesmo
// espaço 3D (preserve-3d) — ao girar, cada camada varre um arco diferente
// (paralaxe), exatamente como objetos a distâncias diferentes de um eixo
// de rotação.
const LAYER_Z = { ground: -22, body: -7, head: 8, label: 20 }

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

interface CharacterGeometry {
  id: string
  color: string
  mood: Mood
  label: string
  labelX: number
  headCx: number
  headCy: number
  shoulder: { x: number; y: number }
  hip: { x: number; y: number }
  frontFoot: { x: number; y: number }
  backFoot: { x: number; y: number }
  handLeft: { x: number; y: number }
  handRight: { x: number; y: number }
}

/** Geometria de uma figura em palito puxando a corda: o aperto de mão fica fixo na corda (x, ROPE_Y); o resto do corpo se inclina para o lado contrário ao centro — mais, se esse lado estiver ganhando agora. */
function computeCharacterGeometry(agent: AgentForce, x: number, mood: Mood): CharacterGeometry {
  const awayDir = agent.direction // -1 = inclina p/ esquerda, +1 = inclina p/ direita
  const lean = mood === 'happy' ? 1.3 : mood === 'sad' ? 0.6 : 1

  return {
    id: agent.id,
    color: TEAM_COLOR[agent.direction],
    mood,
    label: agent.label,
    labelX: x,
    headCx: x + awayDir * 16 * lean,
    headCy: 56,
    shoulder: { x: x + awayDir * 11 * lean, y: 72 },
    hip: { x: x + awayDir * 3 * lean, y: 114 },
    frontFoot: { x: x - awayDir * 16 * lean, y: 182 },
    backFoot: { x: x + awayDir * 22 * lean, y: 180 },
    handLeft: { x: x - 5, y: ROPE_Y },
    handRight: { x: x + 5, y: ROPE_Y },
  }
}

function CharacterBody({ g }: { g: CharacterGeometry }) {
  return (
    <g>
      <line x1={g.hip.x} y1={g.hip.y} x2={g.frontFoot.x} y2={g.frontFoot.y} stroke={g.color} strokeWidth={3} strokeLinecap="round" />
      <line x1={g.hip.x} y1={g.hip.y} x2={g.backFoot.x} y2={g.backFoot.y} stroke={g.color} strokeWidth={3} strokeLinecap="round" />
      <line x1={g.shoulder.x} y1={g.shoulder.y} x2={g.hip.x} y2={g.hip.y} stroke={g.color} strokeWidth={3.5} strokeLinecap="round" />
      <line x1={g.shoulder.x} y1={g.shoulder.y} x2={g.handLeft.x} y2={g.handLeft.y} stroke={g.color} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={g.shoulder.x} y1={g.shoulder.y} x2={g.handRight.x} y2={g.handRight.y} stroke={g.color} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  )
}

function CharacterHead({ g }: { g: CharacterGeometry }) {
  return (
    <g>
      <circle cx={g.headCx} cy={g.headCy} r={12} fill={g.color} />
      <circle cx={g.headCx - 4} cy={g.headCy - 3} r={1.6} className="fill-page" />
      <circle cx={g.headCx + 4} cy={g.headCy - 3} r={1.6} className="fill-page" />
      <path
        d={mouthPath(g.headCx, g.headCy, g.mood)}
        fill="none"
        className={g.mood === 'happy' ? 'stroke-status-good' : g.mood === 'sad' ? 'stroke-status-critical' : 'stroke-page'}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </g>
  )
}

function CharacterLabel({ g }: { g: CharacterGeometry }) {
  return (
    <text x={g.labelX} y={38} textAnchor="middle" className="fill-ink-secondary text-[13px] font-medium">
      {g.label}
    </text>
  )
}

/** Um `<svg>` por camada de profundidade, todos empilhados e alinhados ao mesmo viewBox — só o translateZ (aplicado por fora) difere entre eles. */
function Layer({ z, children }: { z: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
      className="absolute inset-0 h-full w-full overflow-visible"
      style={{ transform: `translateZ(${z}px)` }}
      aria-hidden="true"
    >
      {children}
    </svg>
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

  const geometries = [
    ...leftAgents.map((agent, i) => computeCharacterGeometry(agent, leftX[i], leftMood)),
    ...rightAgents.map((agent, i) => computeCharacterGeometry(agent, rightX[i], rightMood)),
  ]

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
    <div className="[perspective:1300px]" onPointerMove={handlePointerMove} onPointerLeave={handlePointerLeave}>
      <div
        role="img"
        aria-label={`Cabo de guerra: time Estímulo (${TEAM_BANNER[leftMood].text.replace('🏆 ', '').toLowerCase()}) vs. time Aperto (${TEAM_BANNER[rightMood].text.replace('🏆 ', '').toLowerCase()})`}
        className="relative [transform-style:preserve-3d]"
        style={{
          aspectRatio: `${STAGE_WIDTH} / ${STAGE_HEIGHT}`,
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: `transform ${isFollowing ? 60 : 400}ms ${isFollowing ? 'linear' : 'ease-out'}`,
          boxShadow: `${-tilt.ry * 2}px ${18 + (tilt.rx - REST_TILT_X) * 1.6}px 40px rgba(0,0,0,0.5)`,
        }}
      >
        <Layer z={LAYER_Z.ground}>
          <defs>
            {/* userSpaceOnUse: o padrão objectBoundingBox não pinta numa <line> horizontal, cuja bounding box tem altura zero. */}
            <linearGradient id="tugOfWarRope" gradientUnits="userSpaceOnUse" x1={ROPE_X_MIN} x2={ROPE_X_MAX} y1={ROPE_Y} y2={ROPE_Y}>
              <stop offset="0%" stopColor="#3987e5" stopOpacity={0.7} />
              <stop offset="50%" stopColor="#2c2c2a" stopOpacity={1} />
              <stop offset="100%" stopColor="#e66767" stopOpacity={0.7} />
            </linearGradient>
            <radialGradient id="tugOfWarShadow">
              <stop offset="0%" stopColor="#000000" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </radialGradient>
          </defs>

          {geometries.map((g) => (
            <ellipse key={g.id} cx={g.labelX} cy={186} rx={26} ry={8} fill="url(#tugOfWarShadow)" />
          ))}
          <line x1={ROPE_X_MIN} y1={ROPE_Y} x2={ROPE_X_MAX} y2={ROPE_Y} stroke="url(#tugOfWarRope)" strokeWidth={5} strokeLinecap="round" />
          <circle cx={knotCx} cy={ROPE_Y} r={11} className="fill-ink-primary stroke-surface" strokeWidth={4} />
        </Layer>

        <Layer z={LAYER_Z.body}>
          {geometries.map((g) => (
            <CharacterBody key={g.id} g={g} />
          ))}
        </Layer>

        <Layer z={LAYER_Z.head}>
          {geometries.map((g) => (
            <CharacterHead key={g.id} g={g} />
          ))}
        </Layer>

        <Layer z={LAYER_Z.label}>
          <TeamBanner x={LEFT_ZONE.bannerX} mood={leftMood} />
          <TeamBanner x={RIGHT_ZONE.bannerX} mood={rightMood} />
          {geometries.map((g) => (
            <CharacterLabel key={g.id} g={g} />
          ))}
        </Layer>
      </div>
    </div>
  )
}
