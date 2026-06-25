/**
 * A numbered "step" card used to give the tools a clear, guided flow.
 * @param {{
 *   step?: number|string,
 *   title: string,
 *   subtitle?: string,
 *   right?: React.ReactNode,   // optional control shown on the right of the head
 *   children: React.ReactNode
 * }} props
 */
export default function Section({ step, title, subtitle, right, children }) {
  return (
    <section className="section">
      <div className="section__head">
        {step != null && <span className="section__num">{step}</span>}
        <div className="section__heading">
          <h2 className="section__title">{title}</h2>
          {subtitle && <p className="section__sub">{subtitle}</p>}
        </div>
        {right && <div className="section__right">{right}</div>}
      </div>
      <div className="section__body">{children}</div>
    </section>
  )
}
