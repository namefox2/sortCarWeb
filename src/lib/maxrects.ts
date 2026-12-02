export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** 빈 공간 선택 기준: 짧은 변 여유 최소 / 면적 여유 최소 / 안쪽·왼쪽부터 */
export type Heuristic = 'bssf' | 'baf' | 'bl'

/** 2차원 바닥 배치 (MaxRects, 90° 회전 허용) */
export class MaxRects {
  private free: Rect[]
  private heuristic: Heuristic

  constructor(width: number, height: number, heuristic: Heuristic = 'bssf') {
    this.free = [{ x: 0, y: 0, w: width, h: height }]
    this.heuristic = heuristic
  }

  insert(w: number, h: number): (Rect & { rotated: boolean }) | null {
    let best: (Rect & { rotated: boolean }) | null = null
    let bestShort = Infinity
    let bestLong = Infinity

    for (const f of this.free) {
      for (const [ww, hh, rotated] of [[w, h, false], [h, w, true]] as const) {
        if (ww <= f.w && hh <= f.h) {
          let short: number
          let long: number
          if (this.heuristic === 'baf') {
            short = f.w * f.h - ww * hh
            long = Math.min(f.w - ww, f.h - hh)
          } else if (this.heuristic === 'bl') {
            short = f.x + ww
            long = f.y
          } else {
            short = Math.min(f.w - ww, f.h - hh)
            long = Math.max(f.w - ww, f.h - hh)
          }
          if (short < bestShort || (short === bestShort && long < bestLong)) {
            best = { x: f.x, y: f.y, w: ww, h: hh, rotated }
            bestShort = short
            bestLong = long
          }
        }
      }
    }
    if (best) this.place(best)
    return best
  }

  private place(r: Rect) {
    const next: Rect[] = []
    for (const f of this.free) {
      if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) {
        next.push(f)
        continue
      }
      if (r.x > f.x) next.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h })
      if (r.x + r.w < f.x + f.w) next.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h })
      if (r.y > f.y) next.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y })
      if (r.y + r.h < f.y + f.h) next.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h })
    }
    // 다른 빈 공간에 완전히 포함되는 공간 제거
    this.free = next.filter(
      (a, i) =>
        !next.some(
          (b, j) =>
            i !== j &&
            a.x >= b.x && a.y >= b.y &&
            a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
            (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h),
        ),
    )
  }
}
