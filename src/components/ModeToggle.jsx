import { FileSignature, ScanText } from 'lucide-react'
import { MODES } from '../constants'

/**
 * Segmented control to pick how the Tracking ID is obtained.
 * @param {{ mode: string, onChange: (m: string) => void, disabled?: boolean }} props
 */
export default function ModeToggle({ mode, onChange, disabled }) {
  const options = [
    { value: MODES.FILENAME, label: 'Use file name', Icon: FileSignature },
    { value: MODES.OCR, label: 'Scan content (OCR)', Icon: ScanText },
  ]

  return (
    <div className="modetoggle" role="tablist" aria-label="Tracking ID source">
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="tab"
          aria-selected={mode === value}
          className={`modetoggle__btn ${mode === value ? 'is-active' : ''}`}
          onClick={() => onChange(value)}
          disabled={disabled}
        >
          <Icon size={18} /> {label}
        </button>
      ))}
    </div>
  )
}
