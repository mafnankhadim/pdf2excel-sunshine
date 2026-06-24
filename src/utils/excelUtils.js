import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import {
  TEMPLATE_URL,
  OUTPUT_FILENAME,
  DATA_START_ROW,
  COLUMNS,
  FIXED_VALUES,
  TITLE_FIELDS,
} from '../constants'

// ---------------------------------------------------------------------------
// All Excel interaction lives here, powered by ExcelJS.
//
// Unlike the community `xlsx` build, ExcelJS preserves the template's full
// styling on write (fonts, bold, sizes, borders, fills, merged cells). We also
// CLONE the formatting of the template's sample data row (row 6) onto every new
// row, so a 50-file batch looks identical to the hand-made first row.
// ---------------------------------------------------------------------------

/**
 * Load the base workbook to write into:
 * - if `file` is given (user-uploaded .xlsx), continue THAT file;
 * - otherwise fetch the bundled template from /public.
 * @param {File} [file] optional user-uploaded Excel file
 * @returns {Promise<ExcelJS.Workbook>}
 */
export async function loadWorkbook(file) {
  const workbook = new ExcelJS.Workbook()
  if (file) {
    await workbook.xlsx.load(await file.arrayBuffer())
    return workbook
  }
  const res = await fetch(TEMPLATE_URL)
  if (!res.ok) {
    throw new Error(`Could not load the template file (HTTP ${res.status}).`)
  }
  await workbook.xlsx.load(await res.arrayBuffer())
  return workbook
}

/**
 * Write the header/title-block fields the user filled in. Only non-empty fields
 * are written (overwrite); blank fields leave the cell untouched so an uploaded
 * file's existing header is preserved. Cell styling is kept by ExcelJS.
 * @param {ExcelJS.Workbook} workbook
 * @param {Record<string,string>} titleInfo keyed by TITLE_FIELDS[].key
 * @returns {ExcelJS.Workbook}
 */
export function applyTitleInfo(workbook, titleInfo) {
  if (!titleInfo) return workbook
  const sheet = workbook.worksheets[0]
  for (const { key, cell, prefix } of TITLE_FIELDS) {
    const value = (titleInfo[key] || '').trim()
    // Prepend the hardcoded label to the user's value.
    if (value) sheet.getCell(cell).value = (prefix || '') + value
  }
  return workbook
}

/**
 * Collect the tracking IDs already present in the sheet, normalized
 * (trimmed + lower-cased) for case-insensitive duplicate checks.
 * @param {ExcelJS.Workbook} workbook
 * @returns {Set<string>}
 */
export function getExistingTrackingIds(workbook) {
  const sheet = workbook.worksheets[0]
  const ids = new Set()
  for (let r = DATA_START_ROW; r <= sheet.rowCount; r++) {
    const t = cellText(sheet.getRow(r).getCell(COLUMNS.TRACKING_ID)).trim()
    if (t) ids.add(t.toLowerCase())
  }
  return ids
}

/**
 * Read a cell as a plain string ('' when empty). Handles ExcelJS rich-text /
 * formula result objects.
 */
function cellText(cell) {
  const v = cell.value
  if (v === null || v === undefined) return ''
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map((t) => t.text).join('')
    if (v.text !== undefined) return String(v.text)
    if (v.result !== undefined) return String(v.result)
    return ''
  }
  return String(v)
}

/**
 * Find where to start appending: scans data rows for the last one that has a
 * Tracking ID, and continues the Sr. No from there.
 * - empty sheet (no tracking IDs yet) -> start at row 6, Sr. No 1
 * - existing data (…81) -> start on the next row, Sr. No 82
 * @param {ExcelJS.Worksheet} sheet
 * @returns {{ startRow: number, startSrNo: number, styleRowNum: number }}
 */
function findAppendPosition(sheet) {
  let lastDataRow = 0
  let lastSrNo = 0
  let filledCount = 0

  const maxRow = sheet.rowCount
  for (let r = DATA_START_ROW; r <= maxRow; r++) {
    const row = sheet.getRow(r)
    if (cellText(row.getCell(COLUMNS.TRACKING_ID)).trim() === '') continue

    filledCount++
    lastDataRow = r
    const sr = Number(cellText(row.getCell(COLUMNS.SR_NO)))
    if (Number.isFinite(sr)) lastSrNo = sr
  }

  if (lastDataRow === 0) {
    return { startRow: DATA_START_ROW, startSrNo: 1, styleRowNum: DATA_START_ROW }
  }
  return {
    startRow: lastDataRow + 1,
    startSrNo: (lastSrNo > 0 ? lastSrNo : filledCount) + 1,
    styleRowNum: lastDataRow, // match the formatting of existing data
  }
}

/**
 * Append one data row per tracking id into the first worksheet, continuing the
 * Sr. No and cloning the style of the last existing (or sample) data row.
 *
 * Each row: [Sr.No (continues), Tracking ID (text), Tariff, Load, TYPE].
 *
 * @param {ExcelJS.Workbook} workbook
 * @param {string[]} trackingIds
 * @returns {ExcelJS.Workbook}
 */
export function fillTrackingIds(workbook, trackingIds) {
  const sheet = workbook.worksheets[0]

  // Final-guard de-duplication: skip any id already in the sheet or repeated
  // within this batch (case-insensitive). Returns the number actually written.
  const seen = getExistingTrackingIds(workbook)
  const unique = []
  for (const id of trackingIds) {
    const norm = String(id).trim().toLowerCase()
    if (!norm || seen.has(norm)) continue
    seen.add(norm)
    unique.push(id)
  }

  const { startRow, startSrNo, styleRowNum } = findAppendPosition(sheet)
  const styleRow = sheet.getRow(styleRowNum)

  unique.forEach((id, index) => {
    const excelRow = startRow + index
    const row = sheet.getRow(excelRow)

    // Copy the reference row's height + per-cell style so new rows match.
    if (excelRow !== styleRowNum) {
      row.height = styleRow.height
    }

    setCell(row, COLUMNS.SR_NO, styleRow, startSrNo + index) // Sr. No (continues)
    setCell(row, COLUMNS.TRACKING_ID, styleRow, String(id), true) // text
    setCell(row, COLUMNS.TARIFF, styleRow, FIXED_VALUES.TARIFF)
    setCell(row, COLUMNS.LOAD, styleRow, FIXED_VALUES.LOAD)
    setCell(row, COLUMNS.TYPE, styleRow, FIXED_VALUES.TYPE)

    row.commit()
  })

  return unique.length
}

/**
 * Generate the .xlsx binary and trigger a browser download.
 * @param {ExcelJS.Workbook} workbook
 */
export async function downloadWorkbook(workbook) {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  saveAs(blob, OUTPUT_FILENAME)
}

// --- internal helpers ------------------------------------------------------

/**
 * Set a cell's value while preserving/cloning the sample row's style.
 * @param {ExcelJS.Row} row target row
 * @param {string} col column letter, e.g. 'B'
 * @param {ExcelJS.Row} styleRow row to copy formatting from
 * @param {string|number} value
 * @param {boolean} [asText=false] force the cell to be stored as text so
 *   numeric-looking ids keep leading zeros (e.g. 007654)
 */
function setCell(row, col, styleRow, value, asText = false) {
  const cell = row.getCell(col)

  // Clone style from the matching cell in the sample row.
  const sourceStyle = styleRow.getCell(col).style
  if (sourceStyle) {
    cell.style = JSON.parse(JSON.stringify(sourceStyle))
  }

  if (asText) {
    cell.numFmt = '@' // text format
    cell.value = String(value)
  } else {
    cell.value = value
  }
}
