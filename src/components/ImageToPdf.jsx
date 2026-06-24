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
import FileUploader from './FileUploader'
import StatusBanner from './StatusBanner'

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

/** Tool: convert images to compressed (<300KB) PDFs, download one or all. */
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

  return (
    <>
      <p className="tool-intro">
        Convert images to PDF — each compressed under {Math.round(maxBytes / 1024)} KB.
        Upload several and download them one by one or all together.
      </p>

      <FileUploader
        onFiles={addImages}
        accept="image/*"
        hint="Upload images (PNG, JPG…) to convert to PDF"
        disabled={isBusy}
      />

      <StatusBanner status={status} />

      {hasItems && (
        <div className="card">
          <h3 className="card__title">Images ({items.length})</h3>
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
        </div>
      )}

      <div className="actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={downloadAll}
          disabled={readyCount === 0 || isBusy}
        >
          <DownloadCloud size={18} />
          {readyCount > 1
            ? `Download all (${readyCount}) as ZIP`
            : 'Download all'}
        </button>
        {hasItems && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={reset}
            disabled={isBusy}
          >
            <RotateCcw size={18} /> Clear all
          </button>
        )}
      </div>
    </>
  )
}
