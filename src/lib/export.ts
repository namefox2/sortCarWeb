import type { Cargo, DispatchResult } from '../types'
import { stackedCount } from './dispatch'
import { downloadXlsx } from './excel'

export const today = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

type Rows = (string | number | null)[][]

/** 배차 결과를 엑셀(.xlsx, 시트 여러 개)로 다운로드 */
export function downloadResult(result: DispatchResult, cargo: Cargo[], margin: number) {
  const name = (id?: string) => cargo.find((c) => c.id === id)?.name ?? ''
  const truckNo = (i: number) => `${i + 1}호차`

  const detail: Rows = [
    ['호차', '차량번호', '적재함(가로×세로×높이)', '물건이름', '물건 크기(가로×세로×높이)', '수량', '2단 적재', '1단', '무게(kg)'],
  ]
  result.trucks.forEach((t, i) => {
    for (const [id, n] of Object.entries(t.counts)) {
      const c = cargo.find((x) => x.id === id)!
      const st = stackedCount(t, id)
      detail.push([
        truckNo(i), t.vehicle.name,
        `${t.vehicle.length}×${t.vehicle.width}×${t.vehicle.height}`,
        c.name, `${c.length}×${c.width}×${c.height}`,
        n, st, n - st, c.weight * n || null,
      ])
    }
  })
  for (const [id, n] of Object.entries(result.unplaced)) {
    const c = cargo.find((x) => x.id === id)!
    detail.push(['적재 불가', '', '', c.name, `${c.length}×${c.width}×${c.height}`, n, null, null, null])
  }

  const summary: Rows = [
    ['호차', '차량번호', '바닥 사용률', '부피 사용률', '총 무게(kg)', '2단 자리 수', '실은 물건 수'],
    ...result.trucks.map((t, i) => [
      truckNo(i), t.vehicle.name,
      `${Math.round(t.floorUsage * 100)}%`, `${Math.round(t.volumeUsage * 100)}%`,
      t.totalWeight, t.placements.filter((p) => p.topId).length,
      Object.values(t.counts).reduce((a, b) => a + b, 0),
    ]),
    [],
    ['출력일', today()],
    ['여유 공간(cm)', margin],
  ]

  const stacks: Rows = [
    ['호차', '하단 물건', '상단 물건'],
    ...result.trucks.flatMap((t, i) =>
      t.placements.filter((p) => p.topId).map((p) => [truckNo(i), name(p.cargoId), name(p.topId)]),
    ),
  ]

  return downloadXlsx(
    [
      { name: '배차결과', rows: detail, widths: [10, 14, 20, 18, 22, 7, 9, 7, 10] },
      { name: '차량별요약', rows: summary, widths: [14, 14, 12, 12, 12, 12, 12] },
      { name: '2단적재상세', rows: stacks, widths: [10, 18, 18] },
    ],
    `dispatch_${today()}.xlsx`,
  )
}
