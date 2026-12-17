// Eigene Strich-Icons (24×24).

const PATHS = {
  grammar: 'M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 2 2.8M6 3a2 2 0 0 0-2 2v12M8 8h7M8 12h7',
  exercise: 'M4 6l2 2 3-4M12 6h8M4 13l2 2 3-4M12 13h8M4 20h5M12 20h8',
  games: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
  classroom: 'M3 4h18v12H3zM12 16v2M8 21l4-3 4 3M7 8h6M7 12h10',
  worksheet: 'M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z',
  progress: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  check: 'M4 12.5l5 5L20 6.5',
  cross: 'M6 6l12 12M18 6L6 18',
  next: 'M4 12h16M13 5l7 7-7 7',
  back: 'M20 12H4M11 5l-7 7 7 7',
  refresh: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  play: 'M7 4l13 8-13 8z',
  dice: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01',
  cards: 'M4 7h10v13H4zM8 4h12v13h-3',
  rope: 'M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4M12 8v8',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  share: 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  wall: 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M15 4v16',
  search: 'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l6 6',
  boxes: 'M3 13h7v8H3zM14 13h7v8h-7zM8 3h8v6H8z',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0'
};

const NS = 'http://www.w3.org/2000/svg';

export function icon(name) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', name === 'check' || name === 'cross' ? '3' : '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
