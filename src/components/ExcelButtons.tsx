import { useRef, useState } from 'react'
import type { ImportResult } from '../lib/excel'

interface Props<T> {
  label: string
  current: T[]
  disabled?: boolean
  onImport: (file: File) => Promise<ImportResult<T>>
  onApply: (items: T[]) => void
  onExport: () => Promise<void>
}

export function ExcelButtons<T>({ label, current, disabled, onImport, onApply, onExport }: Props<T>) {
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const handleFile = async (file: File) => {
    try {
      const r = await onImport(file)
      if (r.items.length === 0) {
        setMsg('')
        alert(`불러올 ${label}이 없습니다. 가로·세로·높이 값이 있는지 확인해 주세요.`)
        return
      }
      let replace = true
      if (current.length > 0) {
        replace = confirm(
          `${label} ${r.items.length}개를 불러왔습니다.\n\n` +
            `[확인] 기존 ${current.length}개를 지우고 바꾸기\n[취소] 기존 목록 뒤에 추가`,
        )
      }
      onApply(replace ? r.items : [...current, ...r.items])
      const notes = [
        `${r.items.length}개 불러옴`,
        r.skipped ? `크기 없는 ${r.skipped}줄 건너뜀` : '',
        r.missing.length ? `없는 열: ${r.missing.join(', ')}` : '',
        r.extraColumns.length ? `추가 열: ${r.extraColumns.join(', ')}` : '',
      ].filter(Boolean)
      setMsg(notes.join(' · '))
    } catch (e) {
      setMsg('')
      alert(`엑셀을 읽지 못했습니다.\n${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <div className="row" style={{ marginTop: 0 }}>
      {msg && <span className="muted small">{msg}</span>}
      <input
        ref={input}
        type="file"
        accept=".xlsx,.csv,.tsv,.txt"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleFile(f)
          e.target.value = ''
        }}
      />
      <button
        className="btn-outline"
        disabled={disabled}
        title={disabled ? '고정을 풀어야 가져올 수 있습니다' : undefined}
        onClick={() => input.current?.click()}
      >
        📂 엑셀 가져오기
      </button>
      <button
        className="btn-outline"
        onClick={() => onExport().catch((e) => alert(`엑셀 저장 실패: ${e instanceof Error ? e.message : e}`))}
      >
        ⬇ {current.length ? '엑셀 내보내기' : '빈 양식 받기'}
      </button>
    </div>
  )
}
