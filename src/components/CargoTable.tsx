import type { Cargo } from '../types'
import { NumInput } from './NumInput'

interface Props {
  cargo: Cargo[]
  onChange: (c: Cargo[]) => void
  query: string
}

export function CargoTable({ cargo, onChange, query }: Props) {
  const q = query.trim().toLowerCase()
  const shown = q ? cargo.filter((c) => c.name.toLowerCase().includes(q)) : cargo

  const update = (id: string, patch: Partial<Cargo>) =>
    onChange(cargo.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const add = () =>
    onChange([
      ...cargo,
      {
        id: crypto.randomUUID(),
        name: `화물 ${cargo.length + 1}`,
        length: 0,
        width: 0,
        height: 0,
        weight: 0,
        qty: 1,
        stackable: false,
      },
    ])

  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>화물명</th>
              <th>길이(cm)</th>
              <th>폭(cm)</th>
              <th>높이(cm)</th>
              <th>무게(kg/개)</th>
              <th>수량</th>
              <th>2단 적재</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td>
                  <input value={c.name} style={{ width: 120 }} onChange={(e) => update(c.id, { name: e.target.value })} />
                </td>
                <td><NumInput value={c.length} onChange={(v) => update(c.id, { length: v })} /></td>
                <td><NumInput value={c.width} onChange={(v) => update(c.id, { width: v })} /></td>
                <td><NumInput value={c.height} onChange={(v) => update(c.id, { height: v })} /></td>
                <td><NumInput value={c.weight} placeholder="선택" onChange={(v) => update(c.id, { weight: v })} /></td>
                <td><NumInput value={c.qty} width={56} onChange={(v) => update(c.id, { qty: Math.floor(v) })} /></td>
                <td className="center">
                  <input type="checkbox" checked={c.stackable} onChange={(e) => update(c.id, { stackable: e.target.checked })} />
                </td>
                <td>
                  <button className="btn-text" onClick={() => onChange(cargo.filter((x) => x.id !== c.id))}>삭제</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="placeholder center">{q ? '검색 결과가 없습니다.' : '화물을 추가하세요.'}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button onClick={add}>+ 화물 추가</button>
        {q && <span className="muted small">검색 중: {shown.length} / {cargo.length}종 표시</span>}
        {cargo.length > 0 && (
          <button className="btn-text" onClick={() => confirm('화물을 모두 삭제할까요?') && onChange([])}>전체 삭제</button>
        )}
      </div>
    </>
  )
}
