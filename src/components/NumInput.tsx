interface Props {
  value: number
  onChange: (v: number) => void
  min?: number
  width?: number
  placeholder?: string
}

export function NumInput({ value, onChange, min = 0, width = 72, placeholder }: Props) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      value={Number.isFinite(value) && value !== 0 ? value : ''}
      placeholder={placeholder}
      style={{ width }}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  )
}
