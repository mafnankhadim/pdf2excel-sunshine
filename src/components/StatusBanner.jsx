import { CheckCircle2, AlertCircle, Info } from 'lucide-react'

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

/**
 * Single place where status / error messages are rendered.
 * @param {{ status: { type: string, message: string } }} props
 */
export default function StatusBanner({ status }) {
  if (!status || status.type === 'idle' || !status.message) return null

  const Icon = ICONS[status.type] || Info

  return (
    <div className={`banner banner--${status.type}`} role="status">
      <Icon size={18} />
      <span>{status.message}</span>
    </div>
  )
}
