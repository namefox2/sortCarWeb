/** 차량 (적재함 내측 치수, cm / kg) */
export interface Vehicle {
  id: string
  name: string
  length: number
  width: number
  height: number
  maxWeight: number
  enabled: boolean
  /** 엑셀의 추가 열 (열 이름 → 값) */
  extra?: Record<string, string>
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
  /** 엑셀의 추가 열 (열 이름 → 값) */
  extra?: Record<string, string>
}

/** 차량 바닥에 놓인 한 자리: 하단 화물(cargoId) + 선택적으로 그 위에 쌓은 상단 화물(topId) */
export interface Placement {
  cargoId: string
  topId?: string
  x: number
  y: number
  w: number
  h: number
  rotated: boolean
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
