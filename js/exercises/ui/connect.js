// Zwei Spalten; Paare werden durch Antippen verbunden und mit Linien gezeigt.
import { h } from '../../ui/dom.js';

const NS = 'http://www.w3.org/2000/svg';

export function createConnect(question, onChange) {
  const links = new Map(); // links -> rechts (Texte)
  let selected = null;
  let locked = false;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'connect-lines');
  svg.setAttribute('aria-hidden', 'true');

  const button = (side, text, latinSide) =>
    h(
      'button',
      {
        type: 'button',
        class: latinSide ? 'connect-item latin' : 'connect-item',
        'data-side': side,
        'data-text': text,
        'aria-pressed': 'false',
        onclick: () => tap(side, text)
      },
      h('span', { class: 'connect-badge', 'aria-hidden': 'true' }),
      text
    );

  const left = question.left.map((text) => button('left', text, question.leftLatin));
  const right = question.right.map((text) => button('right', text, question.rightLatin));
  const element = h(
    'div',
    { class: 'connect' },
    h('div', { class: 'connect-column' }, left),
    h('div', { class: 'connect-column' }, right)
  );
  element.append(svg);

  const partnerOfRight = (text) => [...links].find(([, r]) => r === text)?.[0];

  function tap(side, text) {
    if (locked) return;
    if (selected && selected.side !== side) {
      const [l, r] = side === 'right' ? [selected.text, text] : [text, selected.text];
      links.delete(partnerOfRight(r));
      links.set(l, r);
      selected = null;
    } else if (selected && selected.text === text) {
      selected = null;
    } else {
      // Ein verbundenes Kärtchen erneut antippen löst die Verbindung.
      if (side === 'left') links.delete(text);
      else links.delete(partnerOfRight(text));
      selected = { side, text };
    }
    draw();
    onChange?.(links.size === question.pairs.length);
  }

  function draw() {
    const box = element.getBoundingClientRect();
    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${box.width || 1} ${box.height || 1}`);
    const keys = [...links.keys()];
    for (const item of [...left, ...right]) {
      const { side, text } = item.dataset;
      const key = side === 'left' ? (links.has(text) ? text : undefined) : partnerOfRight(text);
      const number = key === undefined ? '' : keys.indexOf(key) + 1;
      item.querySelector('.connect-badge').textContent = number;
      item.dataset.link = number;
      item.setAttribute('aria-pressed', String(selected?.side === side && selected.text === text));
    }
    for (const [l, r] of links) {
      const a = left.find((b) => b.dataset.text === l);
      const b = right.find((item) => item.dataset.text === r);
      const from = a.getBoundingClientRect();
      const to = b.getBoundingClientRect();
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', from.right - box.left);
      line.setAttribute('y1', from.top + from.height / 2 - box.top);
      line.setAttribute('x2', to.left - box.left);
      line.setAttribute('y2', to.top + to.height / 2 - box.top);
      line.setAttribute('class', a.dataset.state ? `line-${a.dataset.state}` : 'line-open');
      svg.append(line);
    }
  }

  const observer = new ResizeObserver(draw);
  observer.observe(element);

  return {
    element,
    check({ reveal = false } = {}) {
      locked = true;
      selected = null;
      const solution = new Map(question.pairs.map((p) => [p.left, p.right]));
      let right_ = 0;
      const given = new Map(links);
      if (!reveal) right_ = [...given].filter(([l, r]) => solution.get(l) === r).length;
      // Danach zeigt die Ansicht die richtige Zuordnung; Fehler bleiben rot markiert.
      links.clear();
      for (const l of question.left) links.set(l, solution.get(l));
      for (const item of left) {
        const ok = !reveal && given.get(item.dataset.text) === solution.get(item.dataset.text);
        item.dataset.state = ok ? 'right' : 'wrong';
        item.classList.add(ok ? 'is-right' : 'is-wrong');
        item.disabled = true;
        const partner = right.find((b) => b.dataset.text === solution.get(item.dataset.text));
        partner.classList.add(ok ? 'is-right' : 'is-wrong');
        partner.disabled = true;
      }
      draw();
      return { right: right_, total: question.pairs.length };
    }
  };
}
