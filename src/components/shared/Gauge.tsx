import type { ThresholdBand } from '@/services/macro/rules'

interface GaugeProps {
  value: number
  min: number
  max: number
  bands: ThresholdBand[]
  valueLabel: string
}

const BAND_BG: Record<ThresholdBand['level'], string> = {
  green: 'bg-status-good/70',
  amber: 'bg-status-warning/70',
  red: 'bg-status-critical/70',
}

function clampPct(value: number, min: number, max: number): number {
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

/** Medidor horizontal: faixas coloridas proporcionais aos limiares de `bands` + marcador na posição de `value`. */
export function Gauge({ value, min, max, bands, valueLabel }: GaugeProps) {
  const markerPct = clampPct(value, min, max)

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-4 w-full overflow-visible rounded-full bg-surface-3">
        <div className="absolute inset-0 flex overflow-hidden rounded-full">
          {bands.map((band, index) => {
            const bandMin = band.min ?? min
            const bandMax = band.max ?? max
            const widthPct = clampPct(bandMax, min, max) - clampPct(bandMin, min, max)
            return <div key={index} className={BAND_BG[band.level]} style={{ width: `${widthPct}%` }} />
          })}
        </div>
        <div
          className="absolute top-1/2 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-primary shadow-[0_0_0_2px_rgba(0,0,0,0.6)]"
          style={{ left: `${markerPct}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="flex justify-between text-xs text-ink-muted">
        <span>{min}</span>
        <span className="font-semibold text-ink-primary">{valueLabel}</span>
        <span>{max}+</span>
      </div>
    </div>
  )
}
