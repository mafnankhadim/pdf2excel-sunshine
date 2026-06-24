import { Download, Loader2 } from 'lucide-react'

/**
 * Primary action button. Disabled until there is at least one file.
 * @param {{ onClick: () => void, disabled?: boolean, loading?: boolean }} props
 */
export default function DownloadButton({ onClick, disabled, loading }) {
  return (
    <button
      type="button"
      className="btn btn--primary"
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <>
          <Loader2 size={18} className="spin" /> Generating…
        </>
      ) : (
        <>
          <Download size={18} /> Generate &amp; Download Excel
        </>
      )}
    </button>
  )
}
