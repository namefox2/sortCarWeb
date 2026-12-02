import { useMemo, useState } from 'react'
import { CargoTable } from './components/CargoTable'
import { NumInput } from './components/NumInput'
import { Results } from './components/Results'
import { VehicleTable } from './components/VehicleTable'
import { DEFAULT_MARGIN } from './defaults'
import { cargoColor } from './lib/colors'
import { dispatch } from './lib/dispatch'
import { downloadResult, today } from './lib/export'
import { useLocalState } from './lib/useLocalState'
import type { Cargo, Vehicle } from './types'

function App() {
  const [vehicles, setVehicles] = useLocalState<Vehicle[]>('sortcar.vehicles', [])
  const [cargo, setCargo] = useLocalState<Cargo[]>('sortcar.cargo', [])
  const [vehiclesLocked, setVehiclesLocked] = useLocalState<boolean>('sortcar.vehiclesLocked', false)
  const [margin, setMargin] = useLocalState<number>('sortcar.margin', DEFAULT_MARGIN)
  const [query, setQuery] = useState('')

  const result = useMemo(() => dispatch(cargo, vehicles, margin), [cargo, vehicles, margin])
  const colorOf = (id: string) => cargoColor(Math.max(0, cargo.findIndex((c) => c.id === id)))

  return (
    <div className="layout">
      <header className="header">
        <h1>🚚 차량 크기별 물류 배차</h1>
        <div className="search">
          <input
            type="search"
            placeholder="물건이름 · 차량번호 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </header>

      <main className="main">
        <div className="inputs">
          <section className="card">
            <VehicleTable
              vehicles={vehicles}
              onChange={setVehicles}
              locked={vehiclesLocked}
              onLockedChange={setVehiclesLocked}
            />
            <label className="margin">
              여유 공간
              <NumInput value={margin} width={56} onChange={setMargin} /> cm
              <span className="muted small">(적재함 가로·세로·높이에서 각각 뺌)</span>
            </label>
          </section>

          <section className="card">
            <CargoTable cargo={cargo} onChange={setCargo} query={query} />
          </section>
        </div>

        <section className="card result-card">
          <div className="card-head">
            <h2>③ 배차 결과</h2>
            <span className="print-only muted">출력일 {today()} · 여유 공간 {margin}cm</span>
            <div className="row no-print" style={{ marginTop: 0 }}>
              {query && <span className="muted small">“{query}” 검색 결과</span>}
              <button disabled={result.trucks.length === 0} onClick={() => window.print()}>🖨 인쇄 / PDF</button>
              <button
                disabled={result.trucks.length === 0 && Object.keys(result.unplaced).length === 0}
                onClick={() => downloadResult(result, cargo, margin)}
              >
                ⬇ 결과 엑셀
              </button>
            </div>
          </div>
          {vehicles.filter((v) => v.enabled).length === 0 ? (
            <p className="placeholder">차량을 먼저 입력하세요.</p>
          ) : (
            <Results result={result} cargo={cargo} margin={margin} query={query} colorOf={colorOf} />
          )}
        </section>
      </main>

      <footer className="footer">입력한 내용은 이 브라우저에 자동 저장됩니다.</footer>
    </div>
  )
}

export default App
