export const CUSTOM_JSON_ID = 'hivebuilds_silva';
export const FEED_URL = 'https://rpc.mahdiyari.info/hafsql/operations/custom_json/' + CUSTOM_JSON_ID + '?limit=100';
export const PAGE_SIZE = 20;

export const categories = {
  frontend: 'Frontends', tool: 'Tools', defi: 'DeFi', stats: 'Analytics',
  dex: 'Exchanges', bridge: 'Bridges', game: 'Games', nft: 'NFTs',
  social: 'Social', wallet: 'Wallets', dapp: 'dApps', lib: 'Libraries',
  docs: 'Docs', explorer: 'Explorers', escrow: 'Escrow', search: 'Search',
  bet: 'Betting', other: 'Other'
};
export const statuses = { live: 'Live', beta: 'Beta', dev: 'In development', deprecated: 'Deprecated' };

// Keep in sync with img-src in index.html. No wildcards, redirects are also subject to CSP.
const imageHosts = new Set([
  'images.hive.blog', 'i.ecency.com', 'i.imgur.com', 'imgur.com', 'ipfs.io',
  'pinata.cloud', 'cloudflare-ipfs.com', '3speak.tv', 'img.3speak.tv', 'files.peakd.com',
  'hivesearcher.com', 'nftshowroom.com', 'v4v.app', 'img.leopedia.io',
  'www.hive-swap.com', 'hivestats.io'
]);

export function safeUrl(raw, image = false) {
  if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) return '';
  try {
    const url = new URL(raw);
    if (url.username || url.password) return '';
    if (image && (url.protocol !== 'https:' || url.port || !imageHosts.has(url.hostname))) return '';
    return url.href;
  } catch {
    return '';
  }
}

export function validUsername(name) {
  return typeof name === 'string' && /^[a-z0-9.-]{3,16}$/.test(name);
}

// Older submissions escaped some characters before storing them on Hive.
// Decode as text only. Render all data through textContent, never as markup.
const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#x2F;': '/' };
function plain(value, length) {
  if (typeof value !== 'string') return '';
  return value.replace(/&(?:amp|lt|gt|quot|#x27|#x2F);/g, key => entities[key])
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, length);
}

function tags(value) {
  const raw = Array.isArray(value) ? value.join(',') : String(value || '');
  return raw.split(',').map(tag => tag.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30))
    .filter(Boolean).slice(0, 8);
}

export function parseProject(row) {
  if (!row || (row.custom_id && row.custom_id !== CUSTOM_JSON_ID)) return null;
  const operation = row.value || row.op?.[1] || row;
  let data = row.json ?? operation.json;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return null; }
  }
  const name = plain(data?.name, 80);
  const description = plain(data?.description, 160);
  if (!name || !description) return null;
  const account = row.required_posting_auths?.[0] || operation.required_posting_auths?.[0]
    || row.required_auths?.[0] || operation.required_auths?.[0] || data.author;
  const author = validUsername(account) ? account : '';
  const category = String(data.category).toLowerCase();
  const status = String(data.status).toLowerCase();
  const block = Number(row.block_num || row.block) || 0;
  const id = String(row.id || row.trx_id || row.transaction_id || [block, author, name].join(':'));
  const timestamp = Date.parse(row.timestamp);
  return {
    id, author, block, name, description,
    timestamp: Number.isFinite(timestamp) ? timestamp : null,
    category: Object.hasOwn(categories, category) ? category : 'other',
    status: Object.hasOwn(statuses, status) ? status : 'live',
    full: plain(data.full_description || data.fullDesc, 800),
    url: safeUrl(data.url || data.website),
    github: safeUrl(data.github),
    launch: safeUrl(data.launch_post || data.launchPost),
    logo: safeUrl(data.logo || data.icon, true),
    tags: tags(data.tags),
    screenshots: Array.isArray(data.screenshots)
      ? data.screenshots.map(url => safeUrl(url, true)).filter(Boolean).slice(0, 4) : []
  };
}

export function readProjects(data) {
  const rows = Array.isArray(data) ? data : data?.data ?? data?.result;
  if (!Array.isArray(rows)) throw new Error('Unexpected Hive response');
  const unique = new Map();
  for (const row of rows) {
    const project = parseProject(row);
    if (project) unique.set(project.id, project);
  }
  return [...unique.values()];
}

export function filterProjects(projects, { category, query, sort, saved }) {
  const term = query.trim().toLowerCase();
  return projects.filter(p => {
    if (saved && !saved.has(p.id)) return false;
    if (category !== 'all' && category !== p.category) return false;
    return !term || [p.name, p.description, '@' + p.author, categories[p.category], ...p.tags]
      .some(value => value.toLowerCase().includes(term));
  }).sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'en');
    const order = a.block - b.block || a.timestamp - b.timestamp;
    return sort === 'oldest' ? order : -order;
  });
}

export function makePayload(fields) {
  const name = fields.name.trim();
  const description = fields.description.trim();
  const { category, status } = fields;
  if (!name || !description || !Object.hasOwn(categories, category) || !Object.hasOwn(statuses, status)) {
    throw new Error('Add a project name, short description, category, and status.');
  }
  const checked = (value, image = false) => {
    if (!value.trim()) return '';
    const link = safeUrl(value, image);
    if (!link) throw new Error(image
      ? 'Use an HTTPS image link from an approved host.'
      : 'Enter a valid HTTP or HTTPS link without credentials.');
    return link;
  };
  const screenshots = fields.screenshots.split(',').map(url => checked(url, true)).filter(Boolean);
  if (screenshots.length > 4) throw new Error('Add up to four screenshots.');
  return {
    name: name.slice(0, 80), description: description.slice(0, 160),
    full_description: fields.full_description.trim().slice(0, 800),
    logo: checked(fields.logo, true), launch_post: checked(fields.launch_post), category, status,
    url: checked(fields.url), github: checked(fields.github), tags: tags(fields.tags),
    screenshots, app: 'hivebuilds/1.0'
  };
}
