import type { Cargo, CargoCheck, DispatchResult, Placement, TruckLoad, Vehicle } from '../types'
import { MaxRects, type Heuristic } from './maxrects'

type Counts = Record<string, number>

interface Usable {
  L: number
  W: number
  H: number
}

/** 바닥 한 자리: 하단 화물 + (선택) 상단 화물 */
interface Unit {
  bottom: Cargo
  top?: Cargo
}

/** 최대적재 0 = 무게 제한 없음 */
const weightLimit = (v: Vehicle) => (v.maxWeight > 0 ? v.maxWeight : Infinity)

const usable = (v: Vehicle, margin: number): Usable => ({
  L: v.length - margin,
  W: v.width - margin,
  H: v.height - margin,
})

/** 화물 1개가 차량에 (바닥 치수 + 높이 + 무게) 들어가는지 */
const fitsSingle = (c: Cargo, u: Usable, v: Vehicle) =>
  c.height <= u.H &&
  Math.min(c.length, c.width) <= Math.min(u.L, u.W) &&
  Math.max(c.length, c.width) <= Math.max(u.L, u.W) &&
  c.weight <= weightLimit(v)

/** top을 bottom 위에 쌓을 수 있는지: 둘 다 2단 체크, 윗면이 아랫면 안에 들어가고, 높이 합이 적재 높이 이내 */
const canStackOn = (top: Cargo, bottom: Cargo, u: Usable) =>
  top.stackable &&
  bottom.stackable &&
  top.height + bottom.height <= u.H &&
  ((top.length <= bottom.length && top.width <= bottom.width) ||
    (top.width <= bottom.length && top.length <= bottom.width))

const area = (c: Cargo) => c.length * c.width
const total = (counts: Counts) => Object.values(counts).reduce((a, b) => a + b, 0)
const unitWeight = (u: Unit) => u.bottom.weight + (u.top?.weight ?? 0)
const unitVolume = (u: Unit) =>
  area(u.bottom) * u.bottom.height + (u.top ? area(u.top) * u.top.height : 0)

/**
 * 화물 낱개 목록을 2단 묶음으로 짝짓기.
 * 바닥 면적이 큰 화물부터 하단으로 두고, 그 위에 올릴 수 있는 것 중 가장 큰 화물을 상단으로 고름.
 */
function makeUnits(pieces: Cargo[], u: Usable): Unit[] {
  const sorted = [...pieces].sort((a, b) => area(b) - area(a) || b.height - a.height)
  const used = new Array(sorted.length).fill(false)
  const units: Unit[] = []

  for (let i = 0; i < sorted.length; i++) {
    if (used[i]) continue
    used[i] = true
    const bottom = sorted[i]
    let bestJ = -1
    if (bottom.stackable) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (used[j] || !canStackOn(sorted[j], bottom, u)) continue
        if (bestJ < 0 || area(sorted[j]) > area(sorted[bestJ])) bestJ = j
        if (area(sorted[j]) === area(bottom)) break // 같은 크기면 더 좋은 짝은 없음
      }
    }
    if (bestJ >= 0) {
      used[bestJ] = true
      units.push({ bottom, top: sorted[bestJ] })
    } else {
      units.push({ bottom })
    }
  }
  return units
}

const SORTS: ((u: Unit) => number)[] = [
  (u) => area(u.bottom),
  (u) => Math.max(u.bottom.length, u.bottom.width),
  (u) => Math.min(u.bottom.length, u.bottom.width),
  (u) => u.bottom.length + u.bottom.width,
]
const HEURISTICS: Heuristic[] = ['bssf', 'baf', 'bl']

function tryPack(units: Unit[], u: Usable, v: Vehicle, h: Heuristic) {
  const mr = new MaxRects(u.L, u.W, h)
  const placements: Placement[] = []
  const counts: Counts = {}
  let weight = 0
  let vol = 0

  for (const unit0 of units) {
    let unit = unit0
    if (weight + unitWeight(unit) > weightLimit(v)) {
      // 무게 초과 시 상단을 빼고 하단만 실어 봄
      if (unit.top && weight + unit.bottom.weight <= weightLimit(v)) unit = { bottom: unit.bottom }
      else continue
    }
    const pos = mr.insert(unit.bottom.length, unit.bottom.width)
    if (!pos) continue
    placements.push({ cargoId: unit.bottom.id, topId: unit.top?.id, ...pos })
    counts[unit.bottom.id] = (counts[unit.bottom.id] ?? 0) + 1
    if (unit.top) counts[unit.top.id] = (counts[unit.top.id] ?? 0) + 1
    weight += unitWeight(unit)
    vol += unitVolume(unit)
  }
  return { placements, counts, weight, vol }
}

/** 남은 화물을 한 차량에 최대한 싣기 */
function packVehicle(v: Vehicle, cargo: Cargo[], remaining: Counts, margin: number): TruckLoad {
  const u = usable(v, margin)
  const pieces: Cargo[] = []
  for (const c of cargo) {
    const n = remaining[c.id] ?? 0
    if (n <= 0 || !fitsSingle(c, u, v)) continue
    for (let i = 0; i < n; i++) pieces.push(c)
  }
  const units = makeUnits(pieces, u)

  // 정렬 순서 × 배치 기준 조합을 모두 시도해서 가장 많이 싣는 배치를 채택
  let best: ReturnType<typeof tryPack> | null = null
  for (const sortKey of SORTS) {
    const ordered = [...units].sort((a, b) => sortKey(b) - sortKey(a) || (b.top ? 1 : 0) - (a.top ? 1 : 0))
    for (const h of HEURISTICS) {
      const r = tryPack(ordered, u, v, h)
      if (!best || r.vol > best.vol) best = r
    }
  }
  const { placements, counts, weight, vol } = best!
  const floor = placements.reduce((s, p) => s + p.w * p.h, 0)

  return {
    vehicle: v,
    placements,
    counts,
    totalWeight: weight,
    floorUsage: floor / (u.L * u.W),
    volumeUsage: vol / (u.L * u.W * u.H),
  }
}

const packedAll = (load: TruckLoad, remaining: Counts) =>
  Object.entries(remaining).every(([id, n]) => (load.counts[id] ?? 0) >= n)

const loadedVolume = (load: TruckLoad, cargo: Cargo[]) =>
  Object.entries(load.counts).reduce((s, [id, n]) => {
    const c = cargo.find((x) => x.id === id)!
    return s + c.length * c.width * c.height * n
  }, 0)

export function dispatch(cargoIn: Cargo[], vehiclesIn: Vehicle[], margin: number): DispatchResult {
  const cargo = cargoIn.filter((c) => c.qty > 0 && c.length > 0 && c.width > 0 && c.height > 0)
  const vehicles = vehiclesIn
    .filter((v) => v.enabled && v.length > margin && v.width > margin && v.height > margin)
    .sort((a, b) => a.length * a.width * a.height - b.length * b.width * b.height || a.maxWeight - b.maxWeight)

  // 1. 화물별 크기 체크
  const checks: CargoCheck[] = cargo.map((c) => {
    const ok = (v: Vehicle) => fitsSingle(c, usable(v, margin), v)
    return {
      cargoId: c.id,
      minVehicle: vehicles.find(ok) ?? null,
      minStackVehicle: c.stackable
        ? (vehicles.find((v) => ok(v) && canStackOn(c, c, usable(v, margin))) ?? null)
        : null,
    }
  })

  const unplaced: Counts = {}
  const remaining: Counts = {}
  for (const c of cargo) {
    if (checks.find((k) => k.cargoId === c.id)!.minVehicle) remaining[c.id] = c.qty
    else unplaced[c.id] = c.qty
  }

  // 2. 배차: 남은 화물을 한 번에 실을 수 있는 가장 작은 차량을 찾고,
  //    없으면 가장 많이 싣는 차량을 쓴 뒤 같은 짐이 들어가는 더 작은 차량으로 교체
  const trucks: TruckLoad[] = []
  for (let guard = 0; total(remaining) > 0 && guard < 200; guard++) {
    let chosen: TruckLoad | null = null

    for (const v of vehicles) {
      const load = packVehicle(v, cargo, remaining, margin)
      if (packedAll(load, remaining)) {
        chosen = load
        break
      }
    }

    if (!chosen) {
      let best: TruckLoad | null = null
      let bestVol = 0
      for (const v of vehicles) {
        const load = packVehicle(v, cargo, remaining, margin)
        const vol = loadedVolume(load, cargo)
        if (vol > bestVol) {
          best = load
          bestVol = vol
        }
      }
      if (!best) break
      chosen = best
      for (const v of vehicles) {
        if (v === best.vehicle) break
        const load = packVehicle(v, cargo, best.counts, margin)
        if (packedAll(load, best.counts)) {
          chosen = load
          break
        }
      }
    }

    trucks.push(chosen)
    for (const [id, n] of Object.entries(chosen.counts)) remaining[id] -= n
  }

  for (const [id, n] of Object.entries(remaining)) if (n > 0) unplaced[id] = (unplaced[id] ?? 0) + n

  return { trucks, checks, unplaced }
}

/** 트럭 안에서 해당 화물이 2단 묶음(하단 또는 상단)에 들어간 개수 */
export const stackedCount = (load: TruckLoad, cargoId: string) =>
  load.placements.reduce(
    (s, p) => s + (p.topId ? (p.cargoId === cargoId ? 1 : 0) + (p.topId === cargoId ? 1 : 0) : 0),
    0,
  )
