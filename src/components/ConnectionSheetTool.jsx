import { useRef } from 'react'
import { RotateCcw, X, CheckCircle2 } from 'lucide-react'
import { useExcelProcessor } from '../hooks/useExcelProcessor'
import { UPLOAD_ACCEPT, UPLOAD_HINT, MODES } from '../constants'
import Section from './Section'
import ModeToggle from './ModeToggle'
import TitleInfoForm from './TitleInfoForm'
import FileUploader from './FileUploader'
import FileList from './FileList'
import PreviewTable from './PreviewTable'
import StatusBanner from './StatusBanner'
import DownloadButton from './DownloadButton'

/** Fill the Connection Sheet's Tracking IDs — guided step-by-step flow. */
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
  const readyCount = entries.filter((e) => e.value.trim()).length
  const hasEntries = entries.length > 0

  return (
    <>
      <Section
        step={1}
        title="Header details"
        subtitle="Private — fill in or leave blank to keep an existing sheet's header."
      >
        <TitleInfoForm values={titleInfo} onChange={setTitleField} disabled={isProcessing} />
      </Section>

      <Section
        step={2}
        title="Excel file"
        subtitle={
          excelFile
            ? 'New rows continue after the existing data; duplicates are skipped.'
            : 'Optional — leave empty to start a fresh sheet numbered from 1.'
        }
      >
        {excelFile ? (
          <div className="excel-source__file">
            <span title={excelFile.name}>
              <CheckCircle2 size={16} /> {excelFile.name}
            </span>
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
            className="btn btn--ghost"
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
      </Section>

      <Section
        step={3}
        title="Add documents"
        subtitle={
          mode === MODES.OCR
            ? 'Scan numbers from images, PDFs, or Word files.'
            : 'Each PDF file name becomes a tracking ID.'
        }
      >
        <ModeToggle mode={mode} onChange={setMode} disabled={isProcessing || isScanning} />
        <FileUploader
          onFiles={addFiles}
          accept={UPLOAD_ACCEPT[mode]}
          hint={UPLOAD_HINT[mode]}
          disabled={isProcessing}
        />
        <StatusBanner status={status} />
      </Section>

      <Section
        step={4}
        title="Review & generate"
        subtitle="Edit any value, remove rows, then download. Duplicates are skipped automatically."
      >
        {hasEntries ? (
          <>
            <FileList
              entries={entries}
              onEdit={updateValue}
              onRemove={removeEntry}
              disabled={isProcessing}
            />
            <PreviewTable entries={entries} />
          </>
        ) : (
          <p className="empty">No documents added yet. Add files in step 3 to see them here.</p>
        )}
      </Section>

      <div className="actionbar">
        <div className="actionbar__summary">
          <strong>{readyCount}</strong> tracking ID{readyCount === 1 ? '' : 's'} ready
          {isScanning && <span className="actionbar__hint"> · scanning…</span>}
        </div>
        <div className="actionbar__buttons">
          {hasEntries && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={reset}
              disabled={isProcessing}
            >
              <RotateCcw size={18} /> Clear
            </button>
          )}
          <DownloadButton
            onClick={generateAndDownload}
            disabled={readyCount === 0 || isScanning}
            loading={isProcessing}
          />
        </div>
      </div>
    </>
  )
}
