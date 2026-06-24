import { useState, useRef, useCallback } from 'react'
import { saveAs } from 'file-saver'
import { isImage } from '../utils/fileUtils'
import { imageToPdf, zipPdfs, MAX_PDF_BYTES } from '../utils/pdfUtils'

/**
 * Manages the Image -> PDF tool: upload many images, convert each to a
 * sub-300KB PDF, download individually or all together as a ZIP.
 *
 * item = { key, name, blob, size, status: 'converting'|'done'|'warn'|'error' }
 */
export function useImagePdf() {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState({ type: 'idle', message: '' })
  const [isBusy, setIsBusy] = useState(false)

  const keyRef = useRef(0)
  const nextKey = () => `p${++keyRef.current}`

  const addImages = useCallback((fileList) => {
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return

    const images = incoming.filter(isImage)
    const ignored = incoming.length - images.length
    if (images.length === 0) {
      setStatus({ type: 'error', message: 'Please upload image files (PNG, JPG…).' })
      return
    }

    const placeholders = images.map((f) => ({
      key: nextKey(),
      name: f.name,
      blob: null,
      size: 0,
      status: 'converting',
    }))
    setItems((prev) => [...prev, ...placeholders])

    const parts = [`Converting ${images.length} image(s)…`]
    if (ignored) parts.push(`${ignored} non-image ignored.`)
    setStatus({ type: 'info', message: parts.join(' ') })

    ;(async () => {
      setIsBusy(true)
      for (let i = 0; i < images.length; i++) {
        const { key } = placeholders[i]
        try {
          const res = await imageToPdf(images[i])
          setItems((prev) =>
            prev.map((it) =>
              it.key === key
                ? {
                    ...it,
                    name: res.name,
                    blob: res.blob,
                    size: res.size,
                    status: res.underLimit ? 'done' : 'warn',
                  }
                : it
            )
          )
        } catch (err) {
          console.error(err)
          setItems((prev) =>
            prev.map((it) => (it.key === key ? { ...it, status: 'error' } : it))
          )
        }
      }
      setIsBusy(false)
      setStatus({ type: 'success', message: `Converted ${images.length} image(s) to PDF.` })
    })()
  }, [])

  const downloadOne = useCallback((item) => {
    if (item?.blob) saveAs(item.blob, item.name)
  }, [])

  const downloadAll = useCallback(async () => {
    const ready = items.filter((it) => it.blob)
    if (ready.length === 0) return
    if (ready.length === 1) {
      saveAs(ready[0].blob, ready[0].name)
    } else {
      const zip = await zipPdfs(ready)
      saveAs(zip, 'images-to-pdf.zip')
    }
    // Reset for the next batch (keep the success message visible).
    setItems([])
    setStatus({
      type: 'success',
      message: `Downloaded ${ready.length} PDF(s). Ready for the next batch.`,
    })
  }, [items])

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((it) => it.key !== key))
  }, [])

  const reset = useCallback(() => {
    setItems([])
    setStatus({ type: 'idle', message: '' })
  }, [])

  const readyCount = items.filter((it) => it.blob).length

  return {
    items,
    status,
    isBusy,
    readyCount,
    maxBytes: MAX_PDF_BYTES,
    addImages,
    downloadOne,
    downloadAll,
    removeItem,
    reset,
  }
}
