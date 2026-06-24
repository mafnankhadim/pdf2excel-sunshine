import { MODES, ACCEPTED_IMAGE_EXT, ACCEPTED_DOC_EXT } from '../constants'

/**
 * Remove the trailing ".pdf" extension (case-insensitive) and trim whitespace.
 * Only the LAST extension is stripped, so "v1.2.final.pdf" -> "v1.2.final".
 *
 * @param {string} filename e.g. "123456.pdf"
 * @returns {string} e.g. "123456"
 */
export function stripPdfExtension(filename) {
  return filename.replace(/\.pdf$/i, '').trim()
}

/**
 * True when a file is a PDF (by MIME or extension).
 * @param {File} file
 */
export function isPdf(file) {
  return (
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  )
}

/**
 * True when a file is a supported image (by MIME or extension).
 * @param {File} file
 */
export function isImage(file) {
  const lower = file.name.toLowerCase()
  return (
    file.type.startsWith('image/') ||
    ACCEPTED_IMAGE_EXT.some((ext) => lower.endsWith(ext))
  )
}

/**
 * True when a file is a Word document (by MIME or extension).
 * @param {File} file
 */
export function isWord(file) {
  const lower = file.name.toLowerCase()
  return (
    file.type.includes('wordprocessingml') ||
    file.type === 'application/msword' ||
    ACCEPTED_DOC_EXT.some((ext) => lower.endsWith(ext))
  )
}

/**
 * Split files into accepted / rejected based on the active mode.
 * - file-name mode: PDFs only
 * - OCR mode: images, PDFs, or Word documents
 *
 * @param {File[]} files
 * @param {string} mode one of MODES
 * @returns {{ accepted: File[], rejected: File[] }}
 */
export function partitionFiles(files, mode) {
  const accepted = []
  const rejected = []

  for (const file of files) {
    const ok =
      mode === MODES.OCR
        ? isPdf(file) || isImage(file) || isWord(file)
        : isPdf(file)
    if (ok) accepted.push(file)
    else rejected.push(file)
  }

  return { accepted, rejected }
}
