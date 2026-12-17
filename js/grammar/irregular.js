// Die ausgeschriebenen Tabellen der unregelmäßigen Wörter als Tabellenmodelle (ohne DOM).

/** „fer|unt“ → Form mit hervorgehobener Endung. */
export function cellOf(packed) {
  const [start, ending] = packed.split('|');
  if (ending === undefined) return { text: packed };
  return { text: start + ending, segments: [{ text: start, kind: 'stem' }, { text: ending, kind: 'ending' }] };
}

export const tableModel = ({ title, corner, columns, rows }) => ({
  title,
  corner,
  columns,
  rows: rows.map(([label, ...cells]) => ({ label, cells: cells.map(cellOf) }))
});
