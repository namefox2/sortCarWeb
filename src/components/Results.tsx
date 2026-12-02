import type { Cargo, DispatchResult } from '../types'
import { stackedCount } from '../lib/dispatch'
import { TruckLayout } from './TruckLayout'

interface Props {
  result: DispatchResult
  cargo: Cargo[]
  margin: number
  query: string
  colorOf: (id: string) => string
}

const pct = (n: number) => `${Math.round(n * 100)}%`

export function Results({ result, cargo, margin, query, colorOf }: Props) {
  const q = query.trim().toLowerCase()
  const searching = q.length > 0
  const cargoMatch = (c: Cargo) => c.name.toLowerCase().includes(q)
  const matchId = (id: string) => {
    const c = cargo.find((x) => x.id === id)
    return !!c && cargoMatch(c)
  }

  const trucks = result.trucks.map((t, i) => ({ ...t, no: i + 1 }))
  const truckLabel = (t: (typeof trucks)[number]) => `${t.no}호차(${t.vehicle.name})`

  const visibleTrucks = trucks.filter(
    (t) => !searching || t.vehicle.name.toLowerCase().includes(q) || Object.keys(t.counts).some(matchId),
  )
  const visibleCargo = cargo.filter((c) => c.qty > 0 && (!searching || cargoMatch(c) ||
    trucks.some((t) => t.counts[c.id] && t.vehicle.name.toLowerCase().includes(q))))

  // 차종별 대수
  const byType = new Map<string, number>()
  for (const t of trucks) byType.set(t.vehicle.name, (byType.get(t.vehicle.name) ?? 0) + 1)

  const stackedSlots = trucks.reduce((s, t) => s + t.placements.filter((p) => p.topId).length, 0)
  const unplacedTotal = Object.values(result.unplaced).reduce((a, b) => a + b, 0)

  return (
    <>
      <div className="stats">
        <div className="stat">
          <span>총 배차</span>
          <strong>{trucks.length}대</strong>
        </div>
        <div className="stat wide">
          <span>차량별</span>
          <strong>
            {trucks.length === 0 ? '-' : [...byType].map(([name, n]) => `${name} ${n}대`).join(' · ')}
          </strong>
        </div>
        <div className="stat">
          <span>2단 적재</span>
          <strong>{stackedSlots}자리</strong>
        </div>
        <div className={`stat ${unplacedTotal ? 'warn' : ''}`}>
          <span>적재 불가</span>
          <strong>{unplacedTotal}개</strong>
        </div>
      </div>

      <h3>물건별 배차 현황</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>물건이름</th>
              <th>크기 (가로×세로×높이)</th>
              <th>수량</th>
              <th>들어가는 최소 차량</th>
              <th>같은 물건 2단 가능 차량</th>
              <th>배정 차량</th>
            </tr>
          </thead>
          <tbody>
            {visibleCargo.map((c) => {
              const check = result.checks.find((k) => k.cargoId === c.id)
              const assigned = trucks.filter((t) => t.counts[c.id])
              const bad = result.unplaced[c.id]
              return (
                <tr key={c.id} className={searching && cargoMatch(c) ? 'hit' : ''}>
                  <td>
                    <span className="swatch" style={{ background: colorOf(c.id) }} />
                    {c.name}
                  </td>
                  <td>{c.length}×{c.width}×{c.height}</td>
                  <td>{c.qty}</td>
                  <td>{check?.minVehicle?.name ?? <span className="danger">없음</span>}</td>
                  <td>
                    {!c.stackable ? <span className="muted">미체크</span>
                      : check?.minStackVehicle?.name ?? <span className="muted">높이 초과</span>}
                  </td>
                  <td>
                    {assigned.map((t) => {
                      const stacked = stackedCount(t, c.id)
                      return (
                        <span key={t.no} className="chip">
                          {truckLabel(t)} {t.counts[c.id]}개{stacked ? ` (2단 ${stacked}개)` : ''}
                        </span>
                      )
                    })}
                    {bad ? <span className="chip danger">미배정 {bad}개</span> : null}
                  </td>
                </tr>
              )
            })}
            {visibleCargo.length === 0 && (
              <tr><td colSpan={6} className="placeholder center">{searching ? '검색 결과가 없습니다.' : '물건을 입력하세요.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h3>차량별 적재 배치도 <small className="muted">(위에서 본 모습 · 점선 = 여유 {margin}cm 제외한 적재 가능 영역)</small></h3>
      {visibleTrucks.length === 0 && <p className="placeholder">{searching ? '검색 결과가 없습니다.' : '배차 결과가 없습니다.'}</p>}
      <div className="trucks">
        {visibleTrucks.map((t) => (
          <div key={t.no} className="truck-card">
            <div className="truck-head">
              <strong>{truckLabel(t)}</strong>
              <span className="muted">{t.vehicle.length}×{t.vehicle.width}×{t.vehicle.height}cm</span>
            </div>
            <TruckLayout
              load={t} margin={margin} cargo={cargo} colorOf={colorOf}
              highlight={matchId} searching={searching}
            />
            <div className="bars">
              <Bar label="바닥" value={t.floorUsage} />
              <Bar label="부피" value={t.volumeUsage} />
              {t.vehicle.maxWeight > 0 && <Bar label="무게" value={t.totalWeight / t.vehicle.maxWeight} />}
            </div>
            <ul className="load-list">
              {Object.entries(t.counts).map(([id, n]) => {
                const c = cargo.find((x) => x.id === id)!
                const stacked = stackedCount(t, id)
                return (
                  <li key={id} className={searching && cargoMatch(c) ? 'hit' : ''}>
                    <span className="swatch" style={{ background: colorOf(id) }} />
                    {c.name} {n}개
                    {stacked > 0 && <span className="badge">2단 {stacked}</span>}
                    {stacked > 0 && n - stacked > 0 && <span className="badge light">1단 {n - stacked}</span>}
                  </li>
                )
              })}
            </ul>
            {t.totalWeight > 0 && <div className="muted small">총 무게 {t.totalWeight.toLocaleString()}kg</div>}
          </div>
        ))}
      </div>
    </>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="bar">
      <span>{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: pct(Math.min(value, 1)) }} />
      </div>
      <span>{pct(value)}</span>
    </div>
  )
}
