import { exportVehicles, extraColumnsOf, importVehicles } from '../lib/excel'
import type { Vehicle } from '../types'
import { ExcelButtons } from './ExcelButtons'
import { ExtraCells } from './ExtraCells'
import { NumInput } from './NumInput'

interface Props {
  vehicles: Vehicle[]
  onChange: (v: Vehicle[]) => void
  locked: boolean
  onLockedChange: (locked: boolean) => void
}

export function VehicleTable({ vehicles, onChange, locked, onLockedChange }: Props) {
  const extras = extraColumnsOf(vehicles)
  const update = (id: string, patch: Partial<Vehicle>) =>
    onChange(vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)))

  const add = () =>
    onChange([
      ...vehicles,
      { id: crypto.randomUUID(), name: `차량 ${vehicles.length + 1}`, length: 0, width: 0, height: 0, maxWeight: 0, enabled: true },
    ])

  const head = (
    <div className="card-head">
      <h2>① 차량 적재함 {locked && <span className="lock-badge">🔒 고정됨</span>}</h2>
      <div className="row" style={{ marginTop: 0 }}>
        <ExcelButtons
          label="차량"
          current={vehicles}
          disabled={locked}
          onImport={importVehicles}
          onApply={onChange}
          onExport={() => exportVehicles(vehicles, 'vehicles.xlsx')}
        />
        <button
          className={locked ? 'btn-outline' : ''}
          disabled={!locked && vehicles.length === 0}
          onClick={() => onLockedChange(!locked)}
        >
          {locked ? '🔓 수정하기' : '🔒 고정하기'}
        </button>
      </div>
    </div>
  )

  if (locked) {
    return (
      <>
        {head}
        <div className="vehicle-chips">
          {vehicles.map((v) => (
            <label key={v.id} className={`vehicle-chip ${v.enabled ? '' : 'off'}`} title="체크를 끄면 이번 배차에서 제외">
              <input type="checkbox" checked={v.enabled} onChange={(e) => update(v.id, { enabled: e.target.checked })} />
              <strong>{v.name}</strong>
              <span className="muted">
                {v.length}×{v.width}×{v.height}cm{v.maxWeight ? ` · ${v.maxWeight.toLocaleString()}kg` : ''}
              </span>
            </label>
          ))}
        </div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          차량 정보가 고정되어 있습니다. 체크로 이번 배차에 쓸 차량만 고를 수 있습니다.
        </p>
      </>
    )
  }

  return (
    <>
      {head}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>사용</th>
              <th>차량번호</th>
              <th>가로(cm)</th>
              <th>세로(cm)</th>
              <th>높이(cm)</th>
              <th>최대적재(kg)</th>
              {extras.map((k) => <th key={k}>{k}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className={v.enabled ? '' : 'disabled'}>
                <td className="center">
                  <input type="checkbox" checked={v.enabled} onChange={(e) => update(v.id, { enabled: e.target.checked })} />
                </td>
                <td>
                  <input value={v.name} style={{ width: 100 }} onChange={(e) => update(v.id, { name: e.target.value })} />
                </td>
                <td><NumInput value={v.length} onChange={(n) => update(v.id, { length: n })} /></td>
                <td><NumInput value={v.width} onChange={(n) => update(v.id, { width: n })} /></td>
                <td><NumInput value={v.height} onChange={(n) => update(v.id, { height: n })} /></td>
                <td><NumInput value={v.maxWeight} width={88} placeholder="제한없음" onChange={(n) => update(v.id, { maxWeight: n })} /></td>
                <ExtraCells cols={extras} extra={v.extra} onChange={(extra) => update(v.id, { extra })} />
                <td>
                  <button className="btn-text" onClick={() => onChange(vehicles.filter((x) => x.id !== v.id))}>삭제</button>
                </td>
              </tr>
            ))}
            {vehicles.length === 0 && (
              <tr>
                <td colSpan={7 + extras.length} className="placeholder center">
                  차량(적재함 내측 치수)을 추가하거나 엑셀로 가져오세요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button onClick={add}>+ 차량 추가</button>
        <span className="muted small">입력이 끝나면 🔒 고정하기를 눌러 두세요.</span>
      </div>
    </>
  )
}
