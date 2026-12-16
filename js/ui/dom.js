// Kleine Helfer, um DOM-Knoten ohne innerHTML zu bauen.

export function h(tag, attrs, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'class') element.className = value;
    else if (key === 'value' || key === 'checked' || key === 'disabled') element[key] = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  append(element, children);
  return element;
}

export function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : String(child));
  }
  return parent;
}

export function clear(element, ...children) {
  element.replaceChildren();
  return append(element, children);
}

/** Lateinische Form mit farbig markierten Bestandteilen. */
export function latin(form) {
  if (typeof form === 'string') return h('span', { class: 'latin', lang: 'la' }, form);
  if (!form.segments) return h('span', { class: 'latin', lang: 'la' }, form.text);
  return h(
    'span',
    { class: 'latin', lang: 'la' },
    form.segments.map((s) => (s.kind === 'stem' ? s.text : h('span', { class: `seg-${s.kind}` }, s.text)))
  );
}

/**
 * Gruppe von Umschalt-Chips. Bei multiple=false genau eine Auswahl,
 * bei multiple=true mindestens eine.
 */
export function chipGroup({ options, selected, multiple = false, label, className = 'chips', onChange }) {
  let current = multiple ? [...selected] : selected;
  const isOn = (value) => (multiple ? current.includes(value) : current === value);
  const buttons = options.map((option) =>
    h(
      'button',
      {
        type: 'button',
        class: 'chip',
        'data-value': option.value,
        'aria-pressed': String(isOn(option.value)),
        onclick: () => {
          if (!multiple) current = option.value;
          else if (!isOn(option.value)) current = [...current, option.value];
          else if (current.length > 1) current = current.filter((v) => v !== option.value);
          buttons.forEach((b) => b.setAttribute('aria-pressed', String(isOn(b.dataset.value))));
          onChange(current);
        }
      },
      option.label
    )
  );
  return h('div', { class: className, role: 'group', 'aria-label': label }, buttons);
}

export const pageHead = (title, intro) =>
  h('header', { class: 'page-head' }, h('h1', {}, title), intro ? h('p', {}, intro) : null);
