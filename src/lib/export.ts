import type { Cargo, DispatchResult } from '../types'
import { stackedCount } from './dispatch'

const cell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export const today = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 배차 결과를 엑셀에서 바로 열 수 있는 CSV(UTF-8 BOM)로 다운로드 */
export function downloadCsv(result: DispatchResult, cargo: Cargo[], margin: number) {
  const name = (id?: string) => cargo.find((c) => c.id === id)?.name ?? ''
  const rows: (string | number)[][] = []

  rows.push(['배차 결과', today(), `여유 공간 ${margin}cm`])
  rows.push([])
  rows.push(['호차', '차종', '적재함(L×W×H cm)', '화물명', '화물 크기(L×W×H cm)', '수량', '2단 적재 수량', '1단 수량', '무게(kg)'])
  result.trucks.forEach((t, i) => {
    for (const [id, n] of Object.entries(t.counts)) {
      const c = cargo.find((x) => x.id === id)!
      const st = stackedCount(t, id)
      rows.push([
        `${i + 1}호차`, t.vehicle.name,
        `${t.vehicle.length}×${t.vehicle.width}×${t.vehicle.height}`,
        c.name, `${c.length}×${c.width}×${c.height}`,
        n, st, n - st, c.weight * n,
      ])
    }
  })

  const unplaced = Object.entries(result.unplaced)
  if (unplaced.length) {
    rows.push([])
    rows.push(['적재 불가 화물', '수량'])
    for (const [id, n] of unplaced) rows.push([name(id), n])
  }

  rows.push([])
  rows.push(['차량별 요약'])
  rows.push(['호차', '차종', '바닥 사용률', '부피 사용률', '총 무게(kg)', '2단 자리 수'])
  result.trucks.forEach((t, i) =>
    rows.push([
      `${i + 1}호차`, t.vehicle.name,
      `${Math.round(t.floorUsage * 100)}%`, `${Math.round(t.volumeUsage * 100)}%`,
      t.totalWeight, t.placements.filter((p) => p.topId).length,
    ]),
  )

  const stacks = result.trucks.flatMap((t, i) =>
    t.placements.filter((p) => p.topId).map((p) => [`${i + 1}호차`, name(p.cargoId), name(p.topId)]),
  )
  if (stacks.length) {
    rows.push([])
    rows.push(['2단 적재 상세'])
    rows.push(['호차', '하단 화물', '상단 화물'])
    rows.push(...stacks)
  }

  const csv = '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `dispatch_${today()}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
