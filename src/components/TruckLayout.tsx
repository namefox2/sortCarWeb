import type { Cargo, Placement, TruckLoad } from '../types'

interface Props {
  load: TruckLoad
  margin: number
  cargo: Cargo[]
  colorOf: (id: string) => string
  highlight: (id: string) => boolean
  searching: boolean
}

/** 상단 화물을 하단 자리 안에 그릴 크기 (하단보다 같거나 작음) */
function topSize(p: Placement, top: Cargo) {
  const fits = top.length <= p.w && top.width <= p.h
  const [w, h] = fits ? [top.length, top.width] : [top.width, top.length]
  const inset = 6
  return { w: Math.min(w, p.w - inset * 2), h: Math.min(h, p.h - inset * 2) }
}

/** 적재함 위에서 본 배치도 */
export function TruckLayout({ load, margin, cargo, colorOf, highlight, searching }: Props) {
  const L = load.vehicle.length
  const W = load.vehicle.width
  const off = margin / 2
  const find = (id?: string) => cargo.find((c) => c.id === id)

  return (
    <svg className="layout-svg" viewBox={`-4 -4 ${L + 8} ${W + 8}`} preserveAspectRatio="xMidYMid meet">
      <rect x={0} y={0} width={L} height={W} fill="#f8fafc" stroke="#52606d" strokeWidth={3} />
      <rect
        x={off} y={off} width={L - margin} height={W - margin}
        fill="none" stroke="#9aa5b1" strokeDasharray="8 6" strokeWidth={1.5}
      />
      {load.placements.map((p, i) => {
        const bottom = find(p.cargoId)
        const top = find(p.topId)
        const on = highlight(p.cargoId) || (!!p.topId && highlight(p.topId))
        const cx = off + p.x + p.w / 2
        const cy = off + p.y + p.h / 2
        const ts = top ? topSize(p, top) : null
        const lines: string[] = !top
          ? [bottom?.name ?? '']
          : top.id === bottom?.id
            ? [top.name, '2단']
            : [`상 ${top.name}`, `하 ${bottom?.name ?? ''}`]
        // 글자가 칸을 넘지 않도록 가장 긴 줄 기준으로 크기 조절
        const maxChars = Math.max(...lines.map((t) => t.length), 1)
        const fs = Math.min(p.h / (lines.length * 1.6 + 0.6), (p.w * 0.9) / maxChars, 26)

        return (
          <g key={i} opacity={searching && !on ? 0.25 : 1}>
            <title>{top ? `하단: ${bottom?.name} / 상단: ${top.name}` : bottom?.name}</title>
            <rect
              x={off + p.x} y={off + p.y} width={p.w} height={p.h}
              fill={colorOf(p.cargoId)}
              stroke={searching && on ? '#d64545' : '#323f4b'}
              strokeWidth={searching && on ? 4 : 1.5}
            />
            {top && ts && (
              <rect
                x={cx - ts.w / 2} y={cy - ts.h / 2} width={ts.w} height={ts.h}
                fill={colorOf(top.id)} stroke="#323f4b" strokeWidth={1.5} strokeDasharray="5 4"
              />
            )}
            <text x={cx} y={cy} fontSize={fs} textAnchor="middle" dominantBaseline="middle" fill="#1f2933">
              {lines.map((t, k) => (
                <tspan
                  key={k} x={cx}
                  dy={k === 0 ? (-(lines.length - 1) * fs * 0.55) : fs * 1.1}
                  fontWeight={top && k === 0 ? 700 : 400}
                >
                  {t}
                </tspan>
              ))}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
