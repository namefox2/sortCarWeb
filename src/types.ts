/** 차량 (적재함 내측 치수, cm / kg) */
export interface Vehicle {
  id: string
  name: string
  length: number
  width: number
  height: number
  maxWeight: number
  enabled: boolean
}

/** 화물 한 종류 (치수 cm, 무게 kg/개) */
export interface Cargo {
  id: string
  name: string
  length: number
  width: number
  height: number
  weight: number
  qty: number
  stackable: boolean
}

/** 차량 바닥에 놓인 한 자리 (1단 또는 2단) */
export interface Placement {
  cargoId: string
  x: number
  y: number
  w: number
  h: number
  rotated: boolean
  layers: 1 | 2
}

export interface TruckLoad {
  vehicle: Vehicle
  placements: Placement[]
  counts: Record<string, number>
  totalWeight: number
  floorUsage: number
  volumeUsage: number
}

export interface CargoCheck {
  cargoId: string
  minVehicle: Vehicle | null
  minStackVehicle: Vehicle | null
}

export interface DispatchResult {
  trucks: TruckLoad[]
  checks: CargoCheck[]
  unplaced: Record<string, number>
}
