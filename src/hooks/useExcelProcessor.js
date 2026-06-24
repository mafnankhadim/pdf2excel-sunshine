import { useState, useRef, useEffect, useCallback } from 'react'
import { MODES } from '../constants'
import { partitionFiles, stripPdfExtension } from '../utils/fileUtils'
import { scanFile, terminateOcr } from '../utils/ocrUtils'
import {
  loadWorkbook,
  fillTrackingIds,
  applyTitleInfo,
  getExistingTrackingIds,
  downloadWorkbook,
} from '../utils/excelUtils'
import { validateTrackingIds, validateTemplate } from '../utils/validators'

// Normalize a tracking value for case-insensitive duplicate comparison.
const norm = (v) => String(v ?? '').trim().toLowerCase()

/**
 * An entry = one row to be written.
 * { key, fileName, value, status: 'ready'|'scanning'|'done'|'error', error? }
 */
export function useExcelProcessor() {
  const [mode, setModeState] = useState(MODES.FILENAME)
  const [entries, setEntries] = useState([])
  const [rejected, setRejected] = useState([])
  const [excelFile, setExcelFile] = useState(null) // optional file to append to
  const [existingIds, setExistingIds] = useState(() => new Set()) // IDs already in uploaded Excel
  const [titleInfo, setTitleInfo] = useState({}) // editable header fields
  const [status, setStatus] = useState({ type: 'idle', message: '' })
  const [isProcessing, setIsProcessing] = useState(false)

  const keyCounter = useRef(0)
  const nextKey = () => `e${++keyCounter.current}`

  // Mirror entries in a ref so async OCR de-dup can read the latest list.
  const entriesRef = useRef(entries)
  useEffect(() => {
    entriesRef.current = entries
  }, [entries])

  // Switching mode clears the list (file-name vs OCR entries aren't compatible).
  const setMode = useCallback((newMode) => {
    if (newMode === mode) return
    setModeState(newMode)
    setEntries([])
    setRejected([])
    setStatus({ type: 'idle', message: '' })
    terminateOcr()
  }, [mode])

  // Sequentially scan a batch of files. A file may contain MANY numbers, so its
  // placeholder entry is replaced by one entry per UNIQUE number found.
  const runOcrQueue = useCallback(async (files, queued) => {
    let added = 0
    let dup = 0

    // Running set of everything already used: the uploaded Excel's IDs plus
    // the values already listed (so duplicates within/across files are skipped).
    const seen = new Set(existingIds)
    for (const e of entriesRef.current) if (e.value) seen.add(norm(e.value))

    for (let i = 0; i < files.length; i++) {
      const { key, fileName } = queued[i]
      try {
        const numbers = await scanFile(files[i])
        const fresh = []
        for (const value of numbers) {
          if (!value) continue
          const n = norm(value)
          if (seen.has(n)) {
            dup++
            continue
          }
          seen.add(n)
          fresh.push(value)
          added++
        }
        setEntries((prev) => {
          const idx = prev.findIndex((e) => e.key === key)
          if (idx === -1) return prev
          let made
          if (numbers.length === 0) {
            made = [
              {
                key,
                fileName,
                value: '',
                status: 'error',
                error: 'No number detected — type it manually.',
              },
            ]
          } else if (fresh.length === 0) {
            made = [] // every number was a duplicate — drop the placeholder
          } else {
            made = fresh.map((value) => ({
              key: nextKey(),
              fileName,
              value,
              status: 'done',
            }))
          }
          return [...prev.slice(0, idx), ...made, ...prev.slice(idx + 1)]
        })
      } catch (err) {
        console.error(err)
        setEntries((prev) =>
          prev.map((e) =>
            e.key === key
              ? { ...e, status: 'error', error: 'Could not scan this file.' }
              : e
          )
        )
      }
    }

    setStatus({
      type: 'success',
      message: `Scan complete — added ${added} number(s)${
        dup ? `, skipped ${dup} duplicate(s)` : ''
      }.`,
    })
  }, [existingIds])

  // Add newly selected/dropped files.
  const addFiles = useCallback(
    (fileList) => {
      const incoming = Array.from(fileList || [])
      if (incoming.length === 0) return

      const { accepted, rejected: bad } = partitionFiles(incoming, mode)
      setRejected(bad)

      if (mode === MODES.FILENAME) {
        // Tracking ID = file name (minus .pdf). Skip duplicates of existing
        // entries AND of IDs already in the uploaded Excel file.
        setEntries((prev) => {
          const seen = new Set(existingIds)
          prev.forEach((e) => seen.add(norm(e.value)))
          const next = [...prev]
          let dupes = 0
          for (const file of accepted) {
            const value = stripPdfExtension(file.name)
            if (!value) continue
            if (seen.has(norm(value))) {
              dupes++
              continue
            }
            seen.add(norm(value))
            next.push({ key: nextKey(), fileName: file.name, value, status: 'ready' })
          }
          const parts = [`${next.length} file(s) ready.`]
          if (dupes) parts.push(`${dupes} duplicate(s) skipped.`)
          if (bad.length) parts.push(`${bad.length} non-PDF ignored.`)
          setStatus({ type: 'info', message: parts.join(' ') })
          return next
        })
      } else {
        // OCR mode: one entry per file, scanned asynchronously.
        const queued = accepted.map((file) => ({
          key: nextKey(),
          fileName: file.name,
          value: '',
          status: 'scanning',
        }))
        setEntries((prev) => [...prev, ...queued])
        const parts = [`Scanning ${queued.length} file(s)…`]
        if (bad.length) parts.push(`${bad.length} unsupported file(s) ignored.`)
        setStatus({ type: 'info', message: parts.join(' ') })
        runOcrQueue(accepted, queued)
      }
    },
    [mode, runOcrQueue, existingIds]
  )

  // Choose (or clear) the optional Excel file to append to. When set, we read
  // its existing tracking IDs so new duplicates can be skipped.
  const chooseExcelFile = useCallback(async (file) => {
    setExcelFile(file)
    if (!file) {
      setExistingIds(new Set())
      return
    }
    try {
      const workbook = await loadWorkbook(file)
      const ids = getExistingTrackingIds(workbook)
      setExistingIds(ids)
      setStatus({
        type: 'info',
        message: `Loaded "${file.name}" — ${ids.size} existing tracking ID(s). New rows continue after it; duplicates are skipped.`,
      })
    } catch (err) {
      console.error(err)
      setExistingIds(new Set())
      setStatus({ type: 'error', message: 'Could not read that Excel file.' })
    }
  }, [])

  const updateValue = useCallback((key, value) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.key === key
          ? { ...e, value, status: e.status === 'error' && value ? 'done' : e.status }
          : e
      )
    )
  }, [])

  const removeEntry = useCallback((key) => {
    setEntries((prev) => prev.filter((e) => e.key !== key))
  }, [])

  const setTitleField = useCallback((key, value) => {
    setTitleInfo((prev) => ({ ...prev, [key]: value }))
  }, [])

  const reset = useCallback(() => {
    setEntries([])
    setRejected([])
    setExcelFile(null)
    setExistingIds(new Set())
    setTitleInfo({})
    setStatus({ type: 'idle', message: '' })
  }, [])

  const generateAndDownload = useCallback(async () => {
    if (entries.some((e) => e.status === 'scanning')) {
      setStatus({ type: 'info', message: 'Please wait for scanning to finish.' })
      return
    }

    const values = entries.map((e) => e.value.trim()).filter(Boolean)
    const validationError = validateTrackingIds(values)
    if (validationError) {
      setStatus({ type: 'error', message: validationError })
      return
    }

    setIsProcessing(true)
    setStatus({ type: 'info', message: 'Generating Excel file…' })

    try {
      const workbook = await loadWorkbook(excelFile)
      const templateError = validateTemplate(workbook)
      if (templateError) throw new Error(templateError)

      applyTitleInfo(workbook, titleInfo)
      const written = fillTrackingIds(workbook, values)
      await downloadWorkbook(workbook)

      const skipped = values.length - written

      // Reset for the next batch (keep the success message visible).
      setEntries([])
      setRejected([])
      setExcelFile(null)
      setExistingIds(new Set())
      setTitleInfo({})
      setStatus({
        type: 'success',
        message: `Done! Inserted ${written} tracking ID(s)${
          skipped > 0 ? `, skipped ${skipped} duplicate(s)` : ''
        }. Your download has started.`,
      })
    } catch (err) {
      console.error(err)
      setStatus({
        type: 'error',
        message: err?.message || 'Something went wrong while generating the file.',
      })
    } finally {
      setIsProcessing(false)
    }
  }, [entries, excelFile, titleInfo])

  const isScanning = entries.some((e) => e.status === 'scanning')

  return {
    mode,
    setMode,
    entries,
    rejected,
    excelFile,
    chooseExcelFile,
    titleInfo,
    setTitleField,
    status,
    isProcessing,
    isScanning,
    addFiles,
    updateValue,
    removeEntry,
    reset,
    generateAndDownload,
  }
}
