import type { Cargo, Vehicle } from '../types'

type Cell = string | number | boolean | Date | null | undefined
type Kind = 'text' | 'number' | 'bool'

interface Field<T> {
  key: keyof T & string
  header: string
  aliases: string[]
  kind: Kind
}

// 엑셀 열 정의: header = 내보낼 때 열 이름, aliases = 가져올 때 인식하는 열 이름
export const CARGO_FIELDS: Field<Cargo>[] = [
  { key: 'name', header: '물건이름', aliases: ['물건이름', '물건명', '물건', '화물명', '화물', '품명', '품목', '이름', 'name'], kind: 'text' },
  { key: 'length', header: '가로', aliases: ['가로', '길이', 'l', 'length'], kind: 'number' },
  { key: 'width', header: '세로', aliases: ['세로', '폭', 'w', 'width'], kind: 'number' },
  { key: 'height', header: '높이', aliases: ['높이', 'h', 'height'], kind: 'number' },
  { key: 'weight', header: '무게(kg)', aliases: ['무게', '중량', 'kg', 'weight'], kind: 'number' },
  { key: 'qty', header: '수량', aliases: ['수량', '개수', 'qty', 'ea'], kind: 'number' },
  { key: 'stackable', header: '2단적재', aliases: ['2단적재', '2단', '2단적재가능', '적층', '적층가능', 'stackable'], kind: 'bool' },
]

export const VEHICLE_FIELDS: Field<Vehicle>[] = [
  { key: 'name', header: '차량번호', aliases: ['차량번호', '차번', '차량', '차량명', '차종', '이름', 'name'], kind: 'text' },
  { key: 'length', header: '가로', aliases: ['가로', '길이', 'l', 'length'], kind: 'number' },
  { key: 'width', header: '세로', aliases: ['세로', '폭', 'w', 'width'], kind: 'number' },
  { key: 'height', header: '높이', aliases: ['높이', 'h', 'height'], kind: 'number' },
  { key: 'maxWeight', header: '최대적재(kg)', aliases: ['최대적재', '적재중량', '최대중량', '적재량', '톤수', 'maxweight'], kind: 'number' },
]

/** "가로(cm)", " 가 로 " → "가로" */
const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/\s+/g, '')

const toText = (v: Cell) =>
  v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim()

const toNumber = (v: Cell) => {
  if (typeof v === 'number') return v
  const n = parseFloat(toText(v).replace(/,/g, '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}

const TRUE_WORDS = ['o', 'y', 'yes', 'true', '1', 'v', '✓', '✔', '○', '●', 'ㅇ', '예', '가능', '네']
const toBool = (v: Cell) => (typeof v === 'boolean' ? v : TRUE_WORDS.includes(norm(v)))

export interface ImportResult<T> {
  items: T[]
  skipped: number
  extraColumns: string[]
  missing: string[]
}

/** 시트 데이터(2차원 배열)를 필드 정의에 따라 객체 목록으로 변환 */
function parseRows<T extends { id: string; extra?: Record<string, string> }>(
  rows: Cell[][],
  fields: Field<T>[],
  make: (i: number) => T,
): ImportResult<T> {
  // 처음 10줄 안에서 인식되는 열 이름이 2개 이상인 줄을 머리글로 사용
  let headerRow = -1
  let colMap: (Field<T> | null)[] = []
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const map = rows[r].map((h) => fields.find((f) => f.aliases.includes(norm(h))) ?? null)
    if (map.filter(Boolean).length >= 2) {
      headerRow = r
      colMap = map
      break
    }
  }
  if (headerRow < 0) throw new Error('머리글(예: 물건이름 / 가로 / 세로 / 높이) 줄을 찾지 못했습니다.')

  const header = rows[headerRow]
  const extraIdx = header
    .map((h, i) => ({ h: toText(h), i }))
    .filter(({ h, i }) => h && !colMap[i])
  const missing = fields
    .filter((f) => ['length', 'width', 'height'].includes(f.key) && !colMap.includes(f))
    .map((f) => f.header)

  const items: T[] = []
  let skipped = 0
  for (const row of rows.slice(headerRow + 1)) {
    if (!row || row.every((c) => toText(c) === '')) continue
    const item = make(items.length) as Record<string, unknown>
    colMap.forEach((f, i) => {
      if (!f) return
      const v = row[i]
      if (f.kind === 'number') {
        if (toText(v) !== '') item[f.key] = toNumber(v)
      } else if (f.kind === 'bool') item[f.key] = toBool(v)
      else if (toText(v)) item[f.key] = toText(v)
    })
    const extra: Record<string, string> = {}
    for (const { h, i } of extraIdx) if (toText(row[i])) extra[h] = toText(row[i])
    if (Object.keys(extra).length) item.extra = extra

    const t = item as unknown as { length: number; width: number; height: number }
    if (!(t.length > 0 && t.width > 0 && t.height > 0)) {
      skipped++
      continue
    }
    items.push(item as unknown as T)
  }
  return { items, skipped, extraColumns: extraIdx.map((e) => e.h), missing }
}

/** 간단한 CSV 파서 (따옴표 지원) */
function parseCsv(text: string): Cell[][] {
  const rows: Cell[][] = []
  let row: string[] = []
  let cur = ''
  let quoted = false
  text = text.replace(/^﻿/, '')
  const delim = (text.split('\n')[0].match(/\t/g)?.length ?? 0) > (text.split('\n')[0].match(/,/g)?.length ?? 0) ? '\t' : ','
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === delim) { row.push(cur); cur = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cur); rows.push(row); row = []; cur = ''
    } else cur += ch
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return rows
}

async function readFileRows(file: File): Promise<Cell[][]> {
  if (/\.(csv|txt|tsv)$/i.test(file.name)) return parseCsv(await file.text())
  if (/\.xls$/i.test(file.name)) throw new Error('.xls(구버전) 파일은 지원하지 않습니다. 엑셀에서 .xlsx로 저장한 뒤 올려 주세요.')
  const { readSheet } = await import('read-excel-file/browser')
  return (await readSheet(file)) as Cell[][]
}

const newId = () => crypto.randomUUID()

export async function importCargo(file: File) {
  return parseRows<Cargo>(await readFileRows(file), CARGO_FIELDS, (i) => ({
    id: newId(), name: `물건 ${i + 1}`, length: 0, width: 0, height: 0, weight: 0, qty: 1, stackable: false,
  }))
}

export async function importVehicles(file: File) {
  return parseRows<Vehicle>(await readFileRows(file), VEHICLE_FIELDS, (i) => ({
    id: newId(), name: `차량 ${i + 1}`, length: 0, width: 0, height: 0, maxWeight: 0, enabled: true,
  }))
}

/** 목록에 들어 있는 추가 열 이름 (처음 나온 순서) */
export function extraColumnsOf(items: { extra?: Record<string, string> }[]) {
  const cols: string[] = []
  for (const it of items) for (const k of Object.keys(it.extra ?? {})) if (!cols.includes(k)) cols.push(k)
  return cols
}

type SheetRows = (string | number | null)[][]

export async function downloadXlsx(sheets: { name: string; rows: SheetRows; widths?: number[] }[], fileName: string) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  await writeXlsxFile(
    sheets.map((s) => ({
      sheet: s.name,
      columns: s.widths?.map((width) => ({ width })),
      data: s.rows.map((r, i) =>
        r.map((v) => (v == null ? null : i === 0 ? { value: v, fontWeight: 'bold' as const } : v)),
      ),
    })),
    { fontFamily: '맑은 고딕' },
  ).toFile(fileName)
}

function listRows<T extends { extra?: Record<string, string> }>(items: T[], fields: Field<T>[]): SheetRows {
  const extras = extraColumnsOf(items)
  return [
    [...fields.map((f) => f.header), ...extras],
    ...items.map((it) => [
      ...fields.map((f) => {
        const v = it[f.key] as unknown
        if (f.kind === 'bool') return v ? 'O' : ''
        if (f.kind === 'number') return (v as number) || null
        return String(v ?? '')
      }),
      ...extras.map((k) => it.extra?.[k] ?? ''),
    ]),
  ]
}

export const exportCargo = (cargo: Cargo[], fileName: string) =>
  downloadXlsx([{ name: '물건', rows: listRows(cargo, CARGO_FIELDS), widths: [20, 8, 8, 8, 10, 8, 9] }], fileName)

export const exportVehicles = (vehicles: Vehicle[], fileName: string) =>
  downloadXlsx([{ name: '차량', rows: listRows(vehicles, VEHICLE_FIELDS), widths: [16, 8, 8, 8, 13] }], fileName)
