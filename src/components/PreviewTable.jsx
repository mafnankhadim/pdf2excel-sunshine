import { FIXED_VALUES } from '../constants'

/**
 * Shows exactly what will be written into the sheet before download.
 * Only entries with a non-empty Tracking ID are included (matches output).
 * @param {{ entries: Array<{key:string,value:string}> }} props
 */
export default function PreviewTable({ entries }) {
  const rows = entries.filter((e) => e.value.trim())
  if (rows.length === 0) return null

  return (
    <div className="card">
      <h3 className="card__title">Preview ({rows.length} rows)</h3>
      <div className="table-wrap">
        <table className="preview">
          <thead>
            <tr>
              <th>Sr. No</th>
              <th>Tracking ID</th>
              <th>Tariff</th>
              <th>Load</th>
              <th>TYPE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((entry, i) => (
              <tr key={entry.key}>
                <td>{i + 1}</td>
                <td>{entry.value.trim()}</td>
                <td>{FIXED_VALUES.TARIFF}</td>
                <td>{FIXED_VALUES.LOAD}</td>
                <td>{FIXED_VALUES.TYPE}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
