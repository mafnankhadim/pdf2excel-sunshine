import { useRef } from 'react'
import { RotateCcw, FileSpreadsheet, X } from 'lucide-react'
import { useExcelProcessor } from '../hooks/useExcelProcessor'
import { UPLOAD_ACCEPT, UPLOAD_HINT, MODES } from '../constants'
import ModeToggle from './ModeToggle'
import TitleInfoForm from './TitleInfoForm'
import FileUploader from './FileUploader'
import FileList from './FileList'
import PreviewTable from './PreviewTable'
import StatusBanner from './StatusBanner'
import DownloadButton from './DownloadButton'

/** The original tool: fill the Connection Sheet's Tracking IDs. */
export default function ConnectionSheetTool() {
  const {
    mode,
    setMode,
    entries,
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
  } = useExcelProcessor()

  const excelInputRef = useRef(null)
  const hasEntries = entries.length > 0

  return (
    <>
      <div className="excel-source card">
        <div className="excel-source__head">
          <FileSpreadsheet size={18} />
          <strong>Excel file</strong>
          <span className="excel-source__hint">
            {excelFile
              ? 'New rows continue after the existing data.'
              : 'Optional — leave empty to start a fresh sheet from 1.'}
          </span>
        </div>

        {excelFile ? (
          <div className="excel-source__file">
            <span title={excelFile.name}>{excelFile.name}</span>
            <button
              type="button"
              className="filelist__remove"
              onClick={() => chooseExcelFile(null)}
              disabled={isProcessing}
              aria-label="Remove Excel file"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => excelInputRef.current?.click()}
            disabled={isProcessing}
          >
            Upload existing Excel (.xlsx)
          </button>
        )}

        <input
          ref={excelInputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          hidden
          onChange={(e) => {
            if (e.target.files?.[0]) chooseExcelFile(e.target.files[0])
            e.target.value = ''
          }}
        />
      </div>

      <TitleInfoForm
        values={titleInfo}
        onChange={setTitleField}
        disabled={isProcessing}
      />

      <p className="tool-intro">
        {mode === MODES.OCR
          ? 'Scan numbers from images, PDFs, or Word files into the Connection Sheet.'
          : 'Upload PDFs to fill the Connection Sheet tracking IDs.'}
      </p>

      <ModeToggle mode={mode} onChange={setMode} disabled={isProcessing || isScanning} />

      <FileUploader
        onFiles={addFiles}
        accept={UPLOAD_ACCEPT[mode]}
        hint={UPLOAD_HINT[mode]}
        disabled={isProcessing}
      />

      <StatusBanner status={status} />

      <FileList
        entries={entries}
        onEdit={updateValue}
        onRemove={removeEntry}
        disabled={isProcessing}
      />

      <PreviewTable entries={entries} />

      <div className="actions">
        <DownloadButton
          onClick={generateAndDownload}
          disabled={!hasEntries || isScanning}
          loading={isProcessing}
        />
        {hasEntries && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={reset}
            disabled={isProcessing}
          >
            <RotateCcw size={18} /> Clear all
          </button>
        )}
      </div>
    </>
  )
}
