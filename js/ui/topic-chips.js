// Themenauswahl: Der spätere Stoff steht hinter „Mehr Themen“, damit die Seite überschaubar bleibt.
import { h, chipGroup } from './dom.js';
import { topicById } from '../exercises/catalog.js';

export function topicChips({ topics, ...props }) {
  const group = chipGroup({ ...props, className: 'topic-grid', options: topics.map((t) => ({ value: t.id, label: t.title })) });
  const advanced = [...group.children].filter((button) => topicById(button.dataset.value)?.advanced);
  if (!advanced.length) return group;
  advanced.forEach((button) => button.classList.add('is-advanced'));

  // Ist schon späterer Stoff gewählt, steht er gleich offen da.
  let open = [props.selected].flat().some((id) => topicById(id)?.advanced);
  const toggle = h('button', { type: 'button', class: 'chip more-topics', onclick: () => { open = !open; update(); } });
  function update() {
    group.classList.toggle('show-advanced', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Weniger Themen' : `Mehr Themen (${advanced.length})`;
  }
  group.append(toggle);
  update();
  return group;
}
