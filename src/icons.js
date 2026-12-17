// Small outline icon set, used by the controls and as project logo fallbacks.
const paths = {
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6z',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z',
  moon: 'M20.7 14.2A9 9 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  key: 'M20 9a6 6 0 1 0-11.4 2.5L2 18v4h4v-3h3v-3h2l1.4-1.4A6 6 0 0 0 20 9zM15 8h.5',
  plus: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M19 5 5 19',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5.2 5.2',
  menu: 'M3 6h18M3 12h18M3 18h18',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  sort: 'M3 6h11M3 12h8M3 18h5M18 4v16m-4-4 4 4 4-4',
  down: 'M6 9l6 6 6-6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
  external: 'M6 18 18 6M7 6h11v11',
  github: 'M9 21v-3c-3 .9-4-.5-4.8-2M15 21v-3c0-1-.1-1.5-.6-2 3-.4 5.7-1.5 5.7-6 0-1.6-.5-2.5-1.4-3.5.3-1.2.3-2.5-.2-3.5-1.2 0-2.4.6-3.6 1.4a11 11 0 0 0-5.8 0C8 3.6 6.7 3 5.5 3 5 4 5 5.3 5.3 6.5 4.4 7.5 4 8.4 4 10c0 4.5 2.7 5.6 5.7 6-.5.5-.7 1.1-.7 2',
  frontend: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM3 9h18M7 6.5h.1m3 0h.1',
  tool: 'M21 5.8 16.8 10l-3-3L18 2.8a6 6 0 0 0-7.8 7.5l-7.1 7.1a2.5 2.5 0 1 0 3.5 3.5l7.1-7.1A6 6 0 0 0 21 5.8z',
  defi: 'M17 8c0 2-3.2 3.5-7 3.5S3 10 3 8s3.2-3.5 7-3.5S17 6 17 8zM3 8v5c0 2 3 3.5 7 3.5M17 8v3m4 4.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  stats: 'M4 20V10h3v10zM10.5 20V4h3v16zM17 20v-7h3v7z',
  dex: 'M3 8h18l-5-5M21 16H3l5 5',
  bridge: 'M2 16h20M6 21V4M18 21V4M2 11l4-4q6 10 12 0l4 4',
  game: 'M7 6h10c3 0 4 3 5 11q0 5-6-1H8q-6 6-6 1C3 9 4 6 7 6zM5 11h5m-2.5-2.5v5M16 12h.1m2-2h.1',
  nft: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  wallet: 'M21 9V6H5a2 2 0 0 1 0-4h13M3 4v15q0 2 2 2h16v-5M22 11h-6v5h6z',
  lib: 'M4 4v16m5 0V4m5 2 5 14',
  docs: 'M4 3h11l5 5v13H4zM14 3v6h6M8 13h8m-8 4h6',
  escrow: 'M12 2 4 5v6q0 6 8 11 8-5 8-11V5zM8 11l3 3 5-5',
  social: 'M3 5h18v12H9l-6 4z',
  logout: 'M10 3H3v18h7m-1-9h12m-5-5 5 5-5 5'
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', paths[name] || paths.layers);
  svg.append(path);
  return svg;
}
