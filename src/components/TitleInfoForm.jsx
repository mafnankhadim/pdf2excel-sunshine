import { Lock } from 'lucide-react'
import { TITLE_FIELDS } from '../constants'

/**
 * Editable header/title-block fields (license, contractor, supervisor, firm).
 * Kept private (not bundled in the served template). Blank fields are left
 * untouched so an uploaded file's existing header is preserved.
 * @param {{
 *   values: Record<string,string>,
 *   onChange: (key: string, value: string) => void,
 *   disabled?: boolean
 * }} props
 */
export default function TitleInfoForm({ values, onChange, disabled }) {
  return (
    <div className="card">
      <h3 className="card__title">
        <Lock size={15} /> Header details (private)
      </h3>
      <div className="titleform">
        {TITLE_FIELDS.map((f) => (
          <label key={f.key} className="titleform__field">
            <span className="titleform__label">{f.label}</span>
            <span className="titleform__input">
              {f.prefix && (
                <span className="titleform__prefix" title="Fixed label (added automatically)">
                  {f.prefix}
                </span>
              )}
              <input
                type="text"
                value={values[f.key] || ''}
                placeholder={f.placeholder}
                onChange={(e) => onChange(f.key, e.target.value)}
                disabled={disabled}
              />
            </span>
          </label>
        ))}
      </div>
      <p className="titleform__note">
        Leave a field blank to keep an uploaded file's existing value (or to
        leave it empty). These are not saved or shared with other users.
      </p>
    </div>
  )
}
