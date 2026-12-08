// Builds CSV text for the participant export.

function cell(value) {
  let text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  // Excel runs cells starting with these as formulas ("CSV injection").
  // A leading quote makes it treat them as plain text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n');
