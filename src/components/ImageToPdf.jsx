import {
  RotateCcw,
  Download,
  DownloadCloud,
  Loader2,
  FileText,
  X,
  AlertTriangle,
} from 'lucide-react'
import { useImagePdf } from '../hooks/useImagePdf'
import Section from './Section'
import FileUploader from './FileUploader'
import StatusBanner from './StatusBanner'

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

/** Convert images to compressed (<300KB) PDFs — guided step-by-step flow. */
export default function ImageToPdf() {
  const {
    items,
    status,
    isBusy,
    readyCount,
    maxBytes,
    addImages,
    downloadOne,
    downloadAll,
    removeItem,
    reset,
  } = useImagePdf()

  const hasItems = items.length > 0
  const limitKb = Math.round(maxBytes / 1024)

  return (
    <>
      <Section
        step={1}
        title="Upload images"
        subtitle={`Each image becomes its own PDF, compressed under ${limitKb} KB.`}
      >
        <FileUploader
          onFiles={addImages}
          accept="image/*"
          hint="Upload images (PNG, JPG…) to convert to PDF"
          disabled={isBusy}
        />
        <StatusBanner status={status} />
      </Section>

      <Section
        step={2}
        title="Your PDFs"
        subtitle="Download each one, or grab them all together as a ZIP."
      >
        {hasItems ? (
          <ul className="filelist">
            {items.map((item) => (
              <li key={item.key} className="filelist__item">
                <span className="filelist__name" title={item.name}>
                  <FileText size={16} /> {item.name}
                </span>

                <span className="pdfitem__meta">
                  {item.status === 'converting' && (
                    <span className="filelist__scanning">
                      <Loader2 size={14} className="spin" /> converting…
                    </span>
                  )}
                  {(item.status === 'done' || item.status === 'warn') && (
                    <>
                      <span
                        className={`pdfitem__size ${
                          item.status === 'warn' ? 'is-warn' : ''
                        }`}
                        title={
                          item.status === 'warn'
                            ? 'Could not get below the size limit — this is the smallest possible.'
                            : ''
                        }
                      >
                        {item.status === 'warn' && <AlertTriangle size={13} />}
                        {kb(item.size)}
                      </span>
                      <button
                        type="button"
                        className="btn btn--small"
                        onClick={() => downloadOne(item)}
                      >
                        <Download size={15} /> PDF
                      </button>
                    </>
                  )}
                  {item.status === 'error' && (
                    <span className="filelist__error">
                      <AlertTriangle size={13} /> failed
                    </span>
                  )}
                </span>

                <button
                  type="button"
                  className="filelist__remove"
                  onClick={() => removeItem(item.key)}
                  disabled={isBusy}
                  aria-label={`Remove ${item.name}`}
                >
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No images yet. Upload some in step 1 to convert them.</p>
        )}
      </Section>

      <div className="actionbar">
        <div className="actionbar__summary">
          <strong>{readyCount}</strong> PDF{readyCount === 1 ? '' : 's'} ready
          {isBusy && <span className="actionbar__hint"> · converting…</span>}
        </div>
        <div className="actionbar__buttons">
          {hasItems && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={reset}
              disabled={isBusy}
            >
              <RotateCcw size={18} /> Clear
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary"
            onClick={downloadAll}
            disabled={readyCount === 0 || isBusy}
          >
            <DownloadCloud size={18} />
            {readyCount > 1 ? `Download all (${readyCount}) ZIP` : 'Download'}
          </button>
        </div>
      </div>
    </>
  )
}
