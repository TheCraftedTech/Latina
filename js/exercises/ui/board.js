// Kärtchen auf Felder legen: antippen (Kärtchen, dann Feld – oder umgekehrt) oder ziehen.
import { h, clear } from '../../ui/dom.js';

const DRAG_THRESHOLD = 8;

export function createBoard({ slots, tiles, tilesLatin = false, onChange }) {
  const bank = h('div', { class: 'bank', role: 'group', 'aria-label': 'Kärtchen' });
  const items = tiles.map((text, id) => ({ id, text, slot: null }));
  const fields = slots.map((slot, index) => ({ ...slot, index, item: null }));
  let selected = null;
  let active = null;
  let locked = false;
  let suppressClick = false;

  const tileClass = tilesLatin ? 'tile latin' : 'tile';

  function draw() {
    const free = items.filter((item) => item.slot === null);
    clear(
      bank,
      free.map((item) => {
        const button = h(
          'button',
          {
            type: 'button',
            class: tileClass,
            'aria-pressed': String(selected === item),
            onclick: () => tapTile(item),
            onpointerdown: (event) => startDrag(event, item)
          },
          item.text
        );
        return button;
      }),
      free.length ? null : h('span', { class: 'bank-empty' }, 'Alle Kärtchen liegen.')
    );
    for (const field of fields) {
      field.element.textContent = field.item?.text ?? '';
      field.element.classList.toggle('filled', Boolean(field.item));
      field.element.classList.toggle('active', active === field);
      field.element.setAttribute('aria-label', `${field.name}: ${field.item?.text ?? 'leer'}`);
    }
  }

  function changed() {
    draw();
    onChange?.(fields.every((f) => f.item));
  }

  function place(item, field) {
    if (field.item) field.item.slot = null;
    if (item.slot !== null) fields[item.slot].item = null;
    item.slot = field.index;
    field.item = item;
    selected = null;
    active = null;
    changed();
  }

  function remove(field) {
    field.item.slot = null;
    field.item = null;
    changed();
  }

  function tapTile(item) {
    if (locked || suppressClick) return;
    if (active) return place(item, active);
    selected = selected === item ? null : item;
    draw();
  }

  function tapField(field) {
    if (locked || suppressClick) return;
    if (selected) return place(selected, field);
    if (field.item) return remove(field);
    active = active === field ? null : field;
    draw();
  }

  function startDrag(event, item) {
    if (locked || event.button !== 0) return;
    const start = { x: event.clientX, y: event.clientY };
    let ghost = null;

    const move = (e) => {
      if (!ghost) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_THRESHOLD) return;
        ghost = h('div', { class: `${tileClass} drag-ghost` }, item.text);
        document.body.append(ghost);
      }
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
    };
    const end = (e) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (!ghost) return;
      ghost.remove();
      // Nach dem Ziehen folgt oft noch ein Klick, der nichts auslösen soll.
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      if (e.type === 'pointercancel') return;
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
      const field = fields.find((f) => f.element === target);
      if (field) place(item, field);
      else if (item.slot !== null) remove(fields[item.slot]);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  for (const field of fields) {
    field.element.dataset.slot = String(field.index);
    field.element.addEventListener('click', () => tapField(field));
    field.element.addEventListener('pointerdown', (event) => {
      if (field.item) startDrag(event, field.item);
    });
  }
  draw();

  return {
    bank,
    /** Markiert jedes Feld und liefert die Zahl der richtigen. */
    check({ reveal = false } = {}) {
      locked = true;
      selected = null;
      active = null;
      draw();
      let right = 0;
      for (const field of fields) {
        const ok = !reveal && field.item?.text === field.expected;
        if (ok) right += 1;
        field.element.classList.add(ok ? 'is-right' : 'is-wrong');
        field.element.disabled = true;
        if (!ok) {
          clear(
            field.element,
            field.item && !reveal ? h('s', {}, field.item.text) : null,
            h('b', {}, field.expected)
          );
        }
      }
      bank.hidden = true;
      return { right, total: fields.length };
    }
  };
}
