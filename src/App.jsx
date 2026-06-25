import { useState } from 'react'
import { FileSpreadsheet, Image } from 'lucide-react'
import ConnectionSheetTool from './components/ConnectionSheetTool'
import ImageToPdf from './components/ImageToPdf'
import logo from './image/logo.jpeg'

const TOOLS = {
  SHEET: 'sheet',
  IMAGE_PDF: 'image-pdf',
}

export default function App() {
  const [tool, setTool] = useState(TOOLS.SHEET)

  const tabs = [
    { id: TOOLS.SHEET, label: 'Connection Sheet', Icon: FileSpreadsheet },
    { id: TOOLS.IMAGE_PDF, label: 'Image → PDF', Icon: Image },
  ]

  return (
    <div className="page">
      <header className="header">
        <div className="header__bar">
          <img src={logo} alt="Sunshine Electric Works logo" className="header__logo" />
          <div className="header__titles">
            <h1>Sunshine Electric Works</h1>
            <p className="header__tagline">Government Electrical Contractor</p>
          </div>
        </div>
      </header>

      <div className="toolnav-wrap">
        <nav className="toolnav" role="tablist" aria-label="Tools">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tool === id}
              className={`toolnav__btn ${tool === id ? 'is-active' : ''}`}
              onClick={() => setTool(id)}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
      </div>

      <main className="container">
        {tool === TOOLS.SHEET ? <ConnectionSheetTool /> : <ImageToPdf />}
      </main>

      <footer className="footer">
        <small>🔒 Files are processed in your browser — nothing is uploaded.</small>
      </footer>
    </div>
  )
}
