import { X, FileText, Loader2, AlertTriangle } from 'lucide-react'

/**
 * Lists entries with an editable Tracking ID, scan status, and a remove button.
 * @param {{
 *   entries: Array<{key:string,fileName:string,value:string,status:string,error?:string}>,
 *   onEdit: (key: string, value: string) => void,
 *   onRemove: (key: string) => void,
 *   disabled?: boolean
 * }} props
 */
export default function FileList({ entries, onEdit, onRemove, disabled }) {
  if (entries.length === 0) return null

  return (
    <div className="card">
      <h3 className="card__title">Files ({entries.length})</h3>
      <ul className="filelist">
        {entries.map((entry) => (
          <li key={entry.key} className="filelist__item">
            <span className="filelist__name" title={entry.fileName}>
              <FileText size={16} /> {entry.fileName}
            </span>

            <span className="filelist__value">
              {entry.status === 'scanning' ? (
                <span className="filelist__scanning">
                  <Loader2 size={14} className="spin" /> scanning…
                </span>
              ) : (
                <input
                  type="text"
                  className={`filelist__input ${
                    entry.status === 'error' ? 'is-error' : ''
                  }`}
                  value={entry.value}
                  placeholder="Tracking ID"
                  onChange={(e) => onEdit(entry.key, e.target.value)}
                  disabled={disabled}
                  aria-label={`Tracking ID for ${entry.fileName}`}
                />
              )}
              {entry.status === 'error' && entry.error && (
                <span className="filelist__error" title={entry.error}>
                  <AlertTriangle size={13} /> {entry.error}
                </span>
              )}
            </span>

            <button
              type="button"
              className="filelist__remove"
              onClick={() => onRemove(entry.key)}
              disabled={disabled}
              aria-label={`Remove ${entry.fileName}`}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
