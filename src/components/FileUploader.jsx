import { useRef, useState } from 'react'
import { UploadCloud } from 'lucide-react'

/**
 * Drag-and-drop + click-to-browse file picker.
 * @param {{
 *   onFiles: (files: FileList|File[]) => void,
 *   accept: string,
 *   hint: string,
 *   disabled?: boolean
 * }} props
 */
export default function FileUploader({ onFiles, accept, hint, disabled }) {
  const inputRef = useRef(null)
  const [dragActive, setDragActive] = useState(false)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    if (disabled) return
    onFiles(e.dataTransfer.files)
  }

  const handleChange = (e) => {
    onFiles(e.target.files)
    e.target.value = '' // allow re-selecting the same files
  }

  return (
    <div
      className={`dropzone ${dragActive ? 'dropzone--active' : ''} ${
        disabled ? 'dropzone--disabled' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragActive(true)
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label="Upload files"
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          inputRef.current?.click()
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        hidden
        onChange={handleChange}
        disabled={disabled}
      />
      <div className="dropzone__icon">
        <UploadCloud size={48} strokeWidth={1.5} />
      </div>
      <p className="dropzone__title">
        Drag &amp; drop files here, or click to browse
      </p>
      <p className="dropzone__hint">{hint}</p>
    </div>
  )
}
