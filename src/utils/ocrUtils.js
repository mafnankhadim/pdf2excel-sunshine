import { createWorker } from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth/mammoth.browser'
import { isPdf, isWord } from './fileUtils'

// pdf.js needs a web worker; Vite resolves this URL at build time.
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// ---------------------------------------------------------------------------
// Client-side scanning with Tesseract.js (images), pdf.js (PDFs) and mammoth
// (Word). A single file can list MANY tracking numbers (one per line), so every
// scan returns an ARRAY of numbers — each becomes its own row in the sheet.
//
// NOTE: handwriting accuracy is limited — scanned values are editable in the
// UI so the user can correct mistakes before generating the Excel file.
// ---------------------------------------------------------------------------

let workerPromise = null

/** Lazily create one reusable Tesseract worker, restricted to digits. */
function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const worker = await createWorker('eng')
      await worker.setParameters({ tessedit_char_whitelist: '0123456789' })
      return worker
    })()
  }
  return workerPromise
}

/** Tear down the worker (called on reset) to free memory. */
export async function terminateOcr() {
  if (workerPromise) {
    const worker = await workerPromise.catch(() => null)
    if (worker) await worker.terminate()
    workerPromise = null
  }
}

/**
 * Pull EVERY number out of raw text — each run of digits is one tracking id.
 * @param {string} text
 * @returns {string[]} e.g. ['12312132132', '12156453212', …]
 */
export function extractNumbers(text) {
  return text.match(/\d+/g) || []
}

/** Run OCR on an image source (File, Blob, canvas…) and return raw text. */
async function recognize(source) {
  const worker = await getWorker()
  const { data } = await worker.recognize(source)
  return data?.text || ''
}

/**
 * Scan a PDF: read the embedded text layer of every page first (fast + exact
 * for digital PDFs); if no numbers are found anywhere, render each page and OCR
 * it (scanned PDFs). Returns all numbers across all pages.
 * @param {File} file
 * @returns {Promise<string[]>}
 */
async function scanPdf(file) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise

  // 1) Embedded text layer across all pages.
  let text = ''
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    text += ' ' + content.items.map((i) => i.str).join(' ')
  }
  const fromText = extractNumbers(text)
  if (fromText.length) return fromText

  // 2) Fallback: render each page to a canvas and OCR it.
  const numbers = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvasContext: canvas.getContext('2d'), viewport })
      .promise
    numbers.push(...extractNumbers(await recognize(canvas)))
  }
  return numbers
}

/**
 * Read a Word (.docx) document's text directly and return every number in it.
 * Legacy .doc binaries are not supported by mammoth and will throw.
 * @param {File} file
 * @returns {Promise<string[]>}
 */
async function scanWord(file) {
  const arrayBuffer = await file.arrayBuffer()
  const { value } = await mammoth.extractRawText({ arrayBuffer })
  return extractNumbers(value || '')
}

/**
 * Scan a single file (image, PDF, or Word doc) and return ALL numbers found.
 * @param {File} file
 * @returns {Promise<string[]>}
 */
export async function scanFile(file) {
  if (isPdf(file)) return scanPdf(file)
  if (isWord(file)) return scanWord(file)
  return extractNumbers(await recognize(file))
}
