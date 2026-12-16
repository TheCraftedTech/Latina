// Zeigt ein Tabellenmodell an. renderCell kann einzelne Zellen ersetzen (Übungen, Arbeitsblätter).
import { h, latin } from './dom.js';

export function tableElement(model, { renderCell, prose = false, caption = true } = {}) {
  return h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      { class: prose ? 'grammar prose' : 'grammar' },
      caption && model.title
        ? h('caption', {}, model.title, model.subtitle ? h('small', {}, model.subtitle) : null)
        : null,
      h(
        'thead',
        {},
        h('tr', {}, h('th', { scope: 'col' }, model.corner), model.columns.map((c) => h('th', { scope: 'col' }, c)))
      ),
      h(
        'tbody',
        {},
        model.rows.map((row, r) =>
          h(
            'tr',
            {},
            h('th', { scope: 'row' }, row.label),
            row.cells.map((cell, c) =>
              h('td', {}, renderCell ? renderCell(cell, r, c) : prose ? cell.text : latin(cell))
            )
          )
        )
      )
    )
  );
}
