// ---------------------------------------------------------------------------
// Validation helpers. Each returns a human-readable error string, or null when
// everything is fine. Keeping these pure makes them easy to test and reuse.
// ---------------------------------------------------------------------------

/**
 * Validate the list of tracking ids extracted from uploaded PDFs.
 * @param {string[]} names
 * @returns {string|null} error message or null
 */
export function validateTrackingIds(names) {
  if (!names || names.length === 0) {
    return 'Please add at least one PDF file before generating the sheet.'
  }
  return null
}

/**
 * Sanity-check that a parsed workbook looks like our template.
 * @param {import('exceljs').Workbook} workbook
 * @returns {string|null} error message or null
 */
export function validateTemplate(workbook) {
  if (!workbook || !workbook.worksheets || workbook.worksheets.length === 0) {
    return 'The Excel template could not be read or is empty.'
  }
  return null
}
