interface Props {
  cols: string[]
  extra?: Record<string, string>
  disabled?: boolean
  onChange: (extra: Record<string, string>) => void
}

/** 엑셀에서 들어온 추가 열을 편집 가능한 칸으로 표시 */
export function ExtraCells({ cols, extra, disabled, onChange }: Props) {
  return (
    <>
      {cols.map((k) => (
        <td key={k}>
          <input
            value={extra?.[k] ?? ''}
            disabled={disabled}
            style={{ width: 90 }}
            onChange={(e) => onChange({ ...extra, [k]: e.target.value })}
          />
        </td>
      ))}
    </>
  )
}
