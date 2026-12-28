/**
 * Lightweight RFC-4180 CSV parser for bulk student onboarding (no extra dep).
 * Supports quoted fields and CRLF/LF line endings.
 */
export function parseCsv(input: string): { headers: string[]; rows: Record<string, string>[] } {
  const cleaned = input.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { headers: [], rows: [] };

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i] ?? '';
    const next = cleaned[i + 1] ?? '';

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    matrix.push(row);
  }

  const headerRow = matrix[0] ?? [];
  const headers = headerRow.map((h) => h.trim().toLowerCase());
  const rows = matrix.slice(1).map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) obj[header] = cells[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows };
}
