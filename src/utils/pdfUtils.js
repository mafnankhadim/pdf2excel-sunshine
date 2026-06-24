import { jsPDF } from 'jspdf'
import JSZip from 'jszip'

// ---------------------------------------------------------------------------
// Image -> PDF conversion with a size budget. Each image becomes its own PDF,
// compressed (downscaled + JPEG quality) until it fits under the byte limit.
// ---------------------------------------------------------------------------

export const MAX_PDF_BYTES = 300 * 1024 // 300 KB

// Reserve a little headroom for PDF structure overhead around the JPEG.
const PDF_OVERHEAD = 4 * 1024

// Candidate longest-edge sizes (px) and JPEG qualities, tried largest first so
// we keep the best quality that still fits the budget.
const MAX_DIMS = [2200, 1800, 1400, 1100, 900, 700, 500]
const QUALITIES = [0.85, 0.72, 0.6, 0.5, 0.4, 0.32, 0.25]

/** Load a File into an HTMLImageElement. */
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read this image.'))
    }
    img.src = url
  })
}

/** Draw an image onto a white-backed canvas, scaled so its longest edge <= maxDim. */
function drawToCanvas(img, maxDim) {
  const longest = Math.max(img.width, img.height)
  const scale = Math.min(1, maxDim / longest)
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // flatten transparency (PNG) to white
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  return canvas
}

/** Approximate the decoded byte size of a base64 data URL. */
function dataUrlBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || ''
  return Math.floor((base64.length * 3) / 4)
}

/** Build a single-page PDF sized exactly to the image. */
function buildPdf(canvas, jpegDataUrl) {
  const { width: w, height: h } = canvas
  const pdf = new jsPDF({
    orientation: w >= h ? 'landscape' : 'portrait',
    unit: 'px',
    format: [w, h],
  })
  pdf.addImage(jpegDataUrl, 'JPEG', 0, 0, w, h)
  return pdf.output('blob')
}

/** Swap any extension for `.pdf`. */
function toPdfName(filename) {
  return filename.replace(/\.[^.]+$/, '') + '.pdf'
}

/**
 * Convert one image File to a PDF Blob under `maxBytes` (best effort).
 * @param {File} file
 * @param {number} [maxBytes]
 * @returns {Promise<{ blob: Blob, name: string, size: number, underLimit: boolean }>}
 */
export async function imageToPdf(file, maxBytes = MAX_PDF_BYTES) {
  const img = await loadImage(file)
  const name = toPdfName(file.name)
  let smallest = null

  for (const maxDim of MAX_DIMS) {
    const canvas = drawToCanvas(img, maxDim)
    for (const quality of QUALITIES) {
      const jpeg = canvas.toDataURL('image/jpeg', quality)
      // Quick pre-check on the JPEG bytes before building the PDF.
      if (dataUrlBytes(jpeg) > maxBytes - PDF_OVERHEAD) continue

      const blob = buildPdf(canvas, jpeg)
      const candidate = { blob, name, size: blob.size, underLimit: blob.size <= maxBytes }
      if (!smallest || blob.size < smallest.size) smallest = candidate
      if (candidate.underLimit) return candidate
    }
  }

  // Nothing fit cleanly — return the smallest we produced (or a last-ditch one).
  if (smallest) return smallest
  const canvas = drawToCanvas(img, MAX_DIMS[MAX_DIMS.length - 1])
  const jpeg = canvas.toDataURL('image/jpeg', QUALITIES[QUALITIES.length - 1])
  const blob = buildPdf(canvas, jpeg)
  return { blob, name, size: blob.size, underLimit: blob.size <= maxBytes }
}

/**
 * Bundle multiple { name, blob } PDFs into a single ZIP Blob.
 * @param {Array<{ name: string, blob: Blob }>} items
 * @returns {Promise<Blob>}
 */
export async function zipPdfs(items) {
  const zip = new JSZip()
  const used = new Set()
  for (const { name, blob } of items) {
    // Avoid name collisions inside the zip.
    let finalName = name
    let n = 1
    while (used.has(finalName)) finalName = name.replace(/\.pdf$/i, `(${n++}).pdf`)
    used.add(finalName)
    // Pass an ArrayBuffer (universally supported by JSZip) rather than a Blob.
    zip.file(finalName, await blob.arrayBuffer())
  }
  return zip.generateAsync({ type: 'blob' })
}
