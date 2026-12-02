import type { Cargo, CargoCheck, DispatchResult, Placement, TruckLoad, Vehicle } from '../types'
import { MaxRects, type Heuristic } from './maxrects'

type Counts = Record<string, number>

interface Usable {
  L: number
  W: number
  H: number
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

/** 이 차량에서 2단 적재가 가능한지 */
const canStack = (c: Cargo, u: Usable) => c.stackable && c.height * 2 <= u.H

const total = (counts: Counts) => Object.values(counts).reduce((a, b) => a + b, 0)

const SORTS: ((c: Cargo) => number)[] = [
  (c) => c.length * c.width,
  (c) => Math.max(c.length, c.width),
  (c) => Math.min(c.length, c.width),
  (c) => c.length + c.width,
]
const HEURISTICS: Heuristic[] = ['bssf', 'baf', 'bl']

type Unit = { c: Cargo; layers: 1 | 2 }

function tryPack(units: Unit[], u: Usable, v: Vehicle, h: Heuristic) {
  const mr = new MaxRects(u.L, u.W, h)
  const placements: Placement[] = []
  const counts: Counts = {}
  let weight = 0
  let vol = 0

  for (const unit of units) {
    let layers = unit.layers
    if (weight + unit.c.weight * layers > weightLimit(v)) {
      if (layers === 2 && weight + unit.c.weight <= weightLimit(v)) layers = 1
      else continue
    }
    const pos = mr.insert(unit.c.length, unit.c.width)
    if (!pos) continue
    placements.push({ cargoId: unit.c.id, ...pos, layers })
    counts[unit.c.id] = (counts[unit.c.id] ?? 0) + layers
    weight += unit.c.weight * layers
    vol += unit.c.length * unit.c.width * unit.c.height * layers
  }
  return { placements, counts, weight, vol }
}

/** 남은 화물을 한 차량에 최대한 싣기 */
function packVehicle(v: Vehicle, cargo: Cargo[], remaining: Counts, margin: number): TruckLoad {
  const u = usable(v, margin)
  const units: Unit[] = []

  for (const c of cargo) {
    const n = remaining[c.id] ?? 0
    if (n <= 0 || !fitsSingle(c, u, v)) continue
    if (canStack(c, u)) {
      for (let i = 0; i < Math.floor(n / 2); i++) units.push({ c, layers: 2 })
      if (n % 2) units.push({ c, layers: 1 })
    } else {
      for (let i = 0; i < n; i++) units.push({ c, layers: 1 })
    }
  }
  // 정렬 순서 × 배치 기준 조합을 모두 시도해서 가장 많이 싣는 배치를 채택
  let best: { placements: Placement[]; counts: Counts; weight: number; vol: number } | null = null
  for (const sortKey of SORTS) {
    const ordered = [...units].sort((a, b) => sortKey(b.c) - sortKey(a.c) || b.layers - a.layers)
    for (const h of HEURISTICS) {
      const r = tryPack(ordered, u, v, h)
      if (!best || r.vol > best.vol) best = r
    }
  }
  const { placements, counts, weight } = best!

  const floor = placements.reduce((s, p) => s + p.w * p.h, 0)
  const volume = placements.reduce((s, p) => {
    const c = cargo.find((x) => x.id === p.cargoId)!
    return s + p.w * p.h * c.height * p.layers
  }, 0)

  return {
    vehicle: v,
    placements,
    counts,
    totalWeight: weight,
    floorUsage: floor / (u.L * u.W),
    volumeUsage: volume / (u.L * u.W * u.H),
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
  const checks: CargoCheck[] = cargo.map((c) => ({
    cargoId: c.id,
    minVehicle: vehicles.find((v) => fitsSingle(c, usable(v, margin), v)) ?? null,
    minStackVehicle: c.stackable
      ? (vehicles.find((v) => fitsSingle(c, usable(v, margin), v) && canStack(c, usable(v, margin))) ?? null)
      : null,
  }))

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
