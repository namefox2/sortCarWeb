import type { Vehicle } from '../types'
import { NumInput } from './NumInput'

interface Props {
  vehicles: Vehicle[]
  onChange: (v: Vehicle[]) => void
}

export function VehicleTable({ vehicles, onChange }: Props) {
  const update = (id: string, patch: Partial<Vehicle>) =>
    onChange(vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)))

  const add = () =>
    onChange([
      ...vehicles,
      { id: crypto.randomUUID(), name: `차량 ${vehicles.length + 1}`, length: 0, width: 0, height: 0, maxWeight: 0, enabled: true },
    ])

  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>사용</th>
              <th>차종</th>
              <th>길이(cm)</th>
              <th>폭(cm)</th>
              <th>높이(cm)</th>
              <th>최대적재(kg)</th>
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
                  <input value={v.name} style={{ width: 90 }} onChange={(e) => update(v.id, { name: e.target.value })} />
                </td>
                <td><NumInput value={v.length} onChange={(n) => update(v.id, { length: n })} /></td>
                <td><NumInput value={v.width} onChange={(n) => update(v.id, { width: n })} /></td>
                <td><NumInput value={v.height} onChange={(n) => update(v.id, { height: n })} /></td>
                <td><NumInput value={v.maxWeight} width={88} placeholder="제한없음" onChange={(n) => update(v.id, { maxWeight: n })} /></td>
                <td>
                  <button className="btn-text" onClick={() => onChange(vehicles.filter((x) => x.id !== v.id))}>삭제</button>
                </td>
              </tr>
            ))}
            {vehicles.length === 0 && (
              <tr>
                <td colSpan={7} className="placeholder center">차량(적재함 내측 치수)을 추가하세요.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button onClick={add}>+ 차량 추가</button>
      </div>
    </>
  )
}
