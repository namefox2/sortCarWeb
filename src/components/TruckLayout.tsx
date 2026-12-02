import type { Cargo, TruckLoad } from '../types'

interface Props {
  load: TruckLoad
  margin: number
  cargo: Cargo[]
  colorOf: (id: string) => string
  highlight: (id: string) => boolean
  searching: boolean
}

/** 적재함 위에서 본 배치도 (왼쪽 = 적재함 안쪽) */
export function TruckLayout({ load, margin, cargo, colorOf, highlight, searching }: Props) {
  const L = load.vehicle.length
  const W = load.vehicle.width
  const off = margin / 2
  const nameOf = (id: string) => cargo.find((c) => c.id === id)?.name ?? ''

  return (
    <svg className="layout-svg" viewBox={`-4 -4 ${L + 8} ${W + 8}`} preserveAspectRatio="xMidYMid meet">
      <rect x={0} y={0} width={L} height={W} fill="#f8fafc" stroke="#52606d" strokeWidth={3} />
      <rect
        x={off} y={off} width={L - margin} height={W - margin}
        fill="none" stroke="#9aa5b1" strokeDasharray="8 6" strokeWidth={1.5}
      />
      {load.placements.map((p, i) => {
        const on = highlight(p.cargoId)
        const fs = Math.min(p.w, p.h) / 4.5
        return (
          <g key={i} opacity={searching && !on ? 0.25 : 1}>
            <rect
              x={off + p.x} y={off + p.y} width={p.w} height={p.h}
              fill={colorOf(p.cargoId)}
              stroke={searching && on ? '#d64545' : '#323f4b'}
              strokeWidth={searching && on ? 4 : 1.5}
            />
            {p.layers === 2 && (
              <rect
                x={off + p.x + 6} y={off + p.y + 6} width={p.w - 12} height={p.h - 12}
                fill="none" stroke="#323f4b" strokeWidth={1.5} strokeDasharray="5 4"
              />
            )}
            <text
              x={off + p.x + p.w / 2} y={off + p.y + p.h / 2}
              fontSize={fs} textAnchor="middle" dominantBaseline="middle" fill="#1f2933"
            >
              <tspan x={off + p.x + p.w / 2} dy={p.layers === 2 ? -fs * 0.55 : 0}>{nameOf(p.cargoId)}</tspan>
              {p.layers === 2 && (
                <tspan x={off + p.x + p.w / 2} dy={fs * 1.1} fontWeight={700}>2단</tspan>
              )}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
