# Sunshine Electric Works — PDF / Excel Tools

A browser-based React app (Vite) with two tools:

## 1. Connection Sheet
Fills the Tracking IDs of the Connection Sheet Excel template.
- **Use file name:** Tracking ID = uploaded PDF's file name.
- **Scan content (OCR):** reads the number(s) inside images, PDFs, or Word `.docx`
  files (Tesseract.js + pdf.js + mammoth). Each detected number becomes a row.
- Editable values, auto-incrementing Sr. No, fixed Tariff/Load/TYPE.
- Optional: upload an existing `.xlsx` to **append** (numbering continues).
- **Duplicate tracking numbers are skipped** automatically.
- Private header fields (license, contractor, supervisor, firm) are filled in-app —
  not bundled in the served template.

## 2. Image → PDF
Converts uploaded images to PDFs, each compressed under **300 KB**. Download
individually or all together as a ZIP.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

All processing happens in the browser — no files are uploaded to a server.
