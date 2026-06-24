// ---------------------------------------------------------------------------
// Central configuration for the CONNECTION SHEET template.
// If the template layout changes, this is the ONLY file you should need to edit.
// ---------------------------------------------------------------------------

// Path to the bundled template (lives in /public, served from the web root).
export const TEMPLATE_URL = '/template.xlsx'

// File the user downloads.
export const OUTPUT_FILENAME = 'CONNECTION SHEET.xlsx'

// Two ways to obtain a Tracking ID.
export const MODES = {
  FILENAME: 'filename', // use the PDF file name
  OCR: 'ocr', // scan the number inside an image/PDF
}

// Only PDFs are accepted in file-name mode.
export const ACCEPTED_FILE_EXT = '.pdf'
export const ACCEPTED_MIME = 'application/pdf'

// Image types accepted in OCR mode (alongside PDFs).
export const ACCEPTED_IMAGE_EXT = [
  '.png',
  '.jpg',
  '.jpeg',
  '.bmp',
  '.webp',
  '.gif',
  '.tiff',
]

// Word document types accepted in OCR mode (text is read directly, not OCR'd).
export const ACCEPTED_DOC_EXT = ['.docx', '.doc']
const WORD_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

// `accept` attribute + hint text per mode, used by the uploader.
export const UPLOAD_ACCEPT = {
  [MODES.FILENAME]: `${ACCEPTED_FILE_EXT},${ACCEPTED_MIME}`,
  [MODES.OCR]: `application/pdf,image/*,.doc,.docx,${WORD_MIME}`,
}
export const UPLOAD_HINT = {
  [MODES.FILENAME]: 'Only .pdf files are accepted',
  [MODES.OCR]: 'Upload images, PDFs, or Word (.docx) files to scan',
}

// 1-based Excel row where the first data row lives (row 6 in the template:
// rows 1-3 = title block, row 4-5 = table header).
export const DATA_START_ROW = 6

// Column letters in the template table.
export const COLUMNS = {
  SR_NO: 'A',       // auto-incrementing serial number (number)
  TRACKING_ID: 'B', // PDF filename without extension (text)
  TARIFF: 'C',      // fixed
  LOAD: 'D',        // fixed
  TYPE: 'E',        // fixed
}

// Fixed values written to every generated row.
export const FIXED_VALUES = {
  TARIFF: 'A1',
  LOAD: 2,
  TYPE: 'New',
}

// Editable header / title-block fields. These are NOT bundled in the template
// (kept private); the user fills them per-generation. Each maps to a cell.
// A filled field overwrites; a blank field leaves the existing value untouched.
// `prefix` is the HARDCODED label text written into the cell before the user's
// value (labels are not secret; only the values the user types are). A blank
// value leaves the cell untouched.
export const TITLE_FIELDS = [
  { key: 'licenseNo1', label: 'License No (line 1)', prefix: 'LICINECE NO:', placeholder: 'License number', cell: 'A1' },
  { key: 'contractorName', label: 'Contractor Name', prefix: 'CONTRACTOR NAME- ', placeholder: 'Contractor name', cell: 'C1' },
  { key: 'licenseNo2', label: 'License No (line 2)', prefix: 'LICINECE NO ', placeholder: 'License number', cell: 'A2' },
  { key: 'supervisorName', label: 'Supervisor Name', prefix: 'SUPERVIOR NAME - ', placeholder: 'Supervisor name', cell: 'C2' },
  { key: 'companyName', label: 'Company / Firm Name', prefix: '', placeholder: 'Company / firm name', cell: 'C3' },
]
