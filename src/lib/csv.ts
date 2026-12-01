// Tiny, dependency-free CSV export. Quotes fields that need it and triggers a
// client-side download via a Blob — no extra libraries.

function escapeCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Build CSV text from rows of [label, value] pairs or an array of objects. */
export function rowsToCSV(
  headers: string[],
  rows: (string | number)[][],
): string {
  const lines = [headers.map(escapeCell).join(",")];
  for (const r of rows) lines.push(r.map(escapeCell).join(","));
  return lines.join("\n");
}

/** Convert an array of flat objects to CSV using the given column keys. */
export function objectsToCSV<T extends Record<string, unknown>>(
  items: T[],
  columns: { key: keyof T; label: string }[],
): string {
  const headers = columns.map((c) => c.label);
  const rows = items.map((it) =>
    columns.map((c) => escapeCell(it[c.key])).join(","),
  );
  return [headers.map(escapeCell).join(","), ...rows].join("\n");
}

export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
