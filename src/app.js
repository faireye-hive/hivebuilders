import { FEED_URL, PAGE_SIZE, categories, statuses, filterProjects, readProjects } from './directory.js';
import { icon } from './icons.js';
import { setupKeychain } from './keychain.js';

const $ = selector => document.querySelector(selector);
const query = $('#query');
const grid = $('#projects');
const more = $('#more');
const categoryMenu = $('#category-menu');
const details = $('#details');
const viewer = $('#viewer');
const saved = new Set();
let projects = [];
let view = 'explore';
let category = 'all';
let page = 0;
let phase = 'loading';
let current;
let slide;
let toastTimer;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(url, text, className) {
  const node = element('a', className, text);
  node.href = url;
  node.rel = 'noopener noreferrer';
  node.target = '_blank';
  return node;
}

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function toast(text) {
  clearTimeout(toastTimer);
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 3200);
}

// Preferences are optional: browsing must still work when storage is blocked.
function get(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function set(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { toast('Storage unavailable. Changes will last only for this visit.'); }
}

function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#theme').replaceChildren(icon(dark ? 'sun' : 'moon'));
  label($('#theme'), dark ? 'Switch to light mode' : 'Switch to dark mode');
}

function layout(value) {
  grid.dataset.layout = value;
  for (const button of document.querySelectorAll('button[data-layout]')) {
    button.setAttribute('aria-pressed', button.dataset.layout === value);
  }
}

function closeMenus() {
  $('#menu').setAttribute('aria-expanded', 'false');
  $('#navigation').classList.remove('open');
  more.setAttribute('aria-expanded', 'false');
  categoryMenu.hidden = true;
}

const breakpoints = [500, 640, 820, 935, 1050].map(width => matchMedia('(min-width: ' + width + 'px)'));
function filterBar() {
  const visible = 1 + breakpoints.filter(point => point.matches).length;
  const primary = ['all', ...Object.keys(categories).slice(0, visible)];
  const options = { all: visible === 1 ? 'All' : 'All projects', ...categories };
  $('#categories').replaceChildren();
  categoryMenu.replaceChildren();
  const counts = {};
  for (const p of projects) counts[p.category] = (counts[p.category] || 0) + 1;
  for (const [key, text] of Object.entries(options)) {
    const isPrimary = primary.includes(key);
    const chip = element('button', isPrimary ? 'chip' : '');
    chip.append(icon(key === 'all' ? 'grid' : key), text);
    if (!isPrimary) chip.append(element('small', '', String(counts[key] || 0)));
    chip.dataset.category = key;
    chip.onclick = () => {
      category = key;
      closeMenus();
      if (!isPrimary) more.focus();
      refresh();
    };
    (isPrimary ? $('#categories') : categoryMenu).append(chip);
  }
}

function bookmark(button, p) {
  const active = saved.has(p.id);
  label(button, (active ? 'Remove from saved: ' : 'Save ') + p.name);
  button.setAttribute('aria-pressed', active);
  button.dataset.project = p.id;
  button.replaceChildren(icon('bookmark'));
  button.onclick = () => {
    if (saved.has(p.id)) saved.delete(p.id);
    else saved.add(p.id);
    toast(saved.has(p.id) ? 'Saved on this device' : 'Removed from saved');
    set('hb_saved', JSON.stringify([...saved]));
    if (view === 'saved') render();
    else savedCount();
    for (const other of document.querySelectorAll('[data-project]')) {
      if (other.dataset.project === p.id) bookmark(other, p);
    }
  };
}

function logo(p) {
  const badge = element('span', 'logo ' + p.category);
  badge.append(icon(p.category));
  if (p.logo) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.onload = () => { badge.classList.add('loaded'); };
    image.onerror = () => image.remove();
    image.src = p.logo;
    badge.append(image);
  }
  return badge;
}

function status(p) {
  return element('span', 'status ' + p.status, statuses[p.status]);
}

function card(p) {
  const item = element('article', 'card');
  const heading = element('h3');
  const open = element('button', 'name', p.name);
  open.onclick = () => showProject(p);
  heading.append(open);
  const save = element('button', 'square save');
  bookmark(save, p);
  const top = element('div', 'card-top');
  const identity = element('div', 'identity');
  identity.append(heading, status(p));
  top.append(logo(p), identity, save);
  const bottom = element('div', 'card-footer');
  const type = element('span', 'type');
  type.append(icon(p.category), categories[p.category]);
  bottom.append(type);
  if (p.github) {
    const source = link(p.github, '', 'source');
    label(source, 'Repository for ' + p.name);
    source.append(icon('github'));
    bottom.append(source);
  }
  if (p.url) {
    const visit = link(p.url, 'Visit', 'visit');
    visit.append(icon('external'));
    label(visit, 'Visit ' + p.name);
    bottom.append(visit);
  } else {
    const info = element('button', 'visit', 'Details');
    info.append(icon('right'));
    info.onclick = open.onclick;
    bottom.append(info);
  }
  item.append(top, element('p', 'description', p.description), bottom);
  return item;
}

function showSlide(index) {
  const slides = current.screenshots;
  slide = (index + slides.length) % slides.length;
  $('#screenshot').src = slides[slide];
  $('#screenshot').alt = current.name + ' screenshot ' + (slide + 1);
  $('#slide').textContent = (slide + 1) + ' / ' + slides.length;
  $('#back').hidden = $('#forward').hidden = slides.length === 1;
  if (!viewer.open) viewer.showModal();
}

function showProject(p) {
  current = p;
  const title = element('h2', '', p.name);
  title.id = 'project-name';
  $('#project-title').replaceChildren(logo(p), title);
  bookmark($('#save-detail'), p);
  const body = $('#project-content');
  const meta = element('div', 'meta');
  meta.append(status(p), categories[p.category]);
  if (p.author) meta.append(link('https://peakd.com/@' + p.author, '@' + p.author));
  if (p.timestamp) meta.append(new Date(p.timestamp).toLocaleDateString('en', { dateStyle: 'medium' }));
  body.replaceChildren(meta, element('p', '', p.description));
  if (p.full && p.full !== p.description) body.append(element('p', 'full', p.full));
  if (p.tags.length) body.append(element('p', 'tags', p.tags.map(tag => '#' + tag).join('  ')));
  if (p.screenshots.length) {
    const gallery = element('div', 'gallery');
    p.screenshots.forEach((url, i) => {
      const button = element('button');
      const image = element('img');
      image.alt = 'Screenshot ' + (i + 1);
      image.src = url;
      image.onerror = () => button.replaceWith(link(url, 'Open screenshot ' + (i + 1)));
      button.append(image);
      button.onclick = () => showSlide(i);
      gallery.append(button);
    });
    body.append(gallery);
  }
  const actions = element('div', 'actions');
  for (const [url, text] of [[p.url, 'Visit website'], [p.github, 'Repository'], [p.launch, 'Launch post']]) {
    if (!url) continue;
    const action = link(url, text, url === p.url ? 'button primary' : 'button');
    action.append(icon('external'));
    actions.append(action);
  }
  if (actions.childElementCount) body.append(actions);
  details.showModal();
  details.scrollTop = 0;
}

function message(title, text, action, handler) {
  const state = element('div', 'state');
  state.append(element('h3', '', title), element('p', '', text));
  if (action) {
    const button = element('button', 'button', action);
    button.onclick = handler;
    state.append(button);
  }
  grid.replaceChildren(state);
  $('#announcement').textContent = title;
}

function savedCount() {
  const count = projects.filter(p => saved.has(p.id)).length;
  $('#saved-count').textContent = count;
  $('#saved-count').hidden = !count;
}

function render() {
  const onlySaved = view === 'saved';
  savedCount();
  $('#heading').textContent = onlySaved ? 'Saved projects' : 'Explore projects';
  $('#pagination').hidden = true;
  $('#clear').hidden = !query.value;
  $('kbd').hidden = Boolean(query.value);
  for (const button of document.querySelectorAll('[data-category]')) {
    button.setAttribute('aria-pressed', category === button.dataset.category);
  }
  const extra = categoryMenu.querySelector('[aria-pressed=true]');
  more.setAttribute('aria-pressed', Boolean(extra));
  more.replaceChildren(extra ? categories[category] : 'More', icon('down'));
  if (phase === 'loading') return message('Loading projects…', 'Reading the Hive directory.');
  if (phase === 'error') return message('Couldn’t load projects', 'The Hive directory is unavailable. Try again in a moment.', 'Try again', load);
  const filtered = filterProjects(projects, {
    category, query: query.value, sort: $('#sort').value, saved: onlySaved ? saved : null
  });
  $('#count').textContent = filtered.length;
  if (!filtered.length) {
    if (!projects.length) return message('No projects yet', 'Be the first to submit a project.', 'Submit project', () => $('#submit').click());
    if (onlySaved && !projects.some(p => saved.has(p.id))) {
      return message('No saved projects', 'Use the bookmark on a project to save it on this device.', 'Explore projects', () => changeView('explore'));
    }
    return message('No matches', 'Try another search or category.', 'Clear filters', () => changeView(view));
  }
  const pages = Math.ceil(filtered.length / PAGE_SIZE);
  page = Math.min(page, pages - 1);
  $('#prev').disabled = page === 0;
  $('#next').disabled = page === pages - 1;
  $('#position').textContent = 'Page ' + (page + 1) + ' of ' + pages;
  $('#pagination').hidden = pages === 1;
  $('#announcement').textContent = filtered.length + ' projects. ' + $('#position').textContent;
  grid.replaceChildren(...filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(card));
}

function refresh() {
  page = 0;
  render();
}

function changeView(next) {
  view = next;
  category = 'all';
  query.value = '';
  $('#categories').scrollLeft = 0;
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-current', button.dataset.view === next ? 'page' : 'false');
  }
  closeMenus();
  refresh();
  $('#directory').focus({ preventScroll: true });
  $('#directory').scrollIntoView();
}

function stats() {
  const authors = new Set(projects.map(p => p.author).filter(Boolean));
  const types = new Set(projects.map(p => p.category));
  $('#stats').textContent = projects.length + ' projects · ' + authors.size +
    (authors.size === 1 ? ' contributor · ' : ' contributors · ') + types.size + ' categories';
}

async function load() {
  phase = 'loading';
  grid.setAttribute('aria-busy', 'true');
  render();
  try {
    const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Hive directory unavailable');
    const rows = readProjects(await response.json());
    projects = [...projects.filter(p => p.block === Number.MAX_SAFE_INTEGER), ...rows];
    phase = 'ready';
    stats();
  } catch {
    phase = projects.length ? 'ready' : 'error';
  }
  grid.setAttribute('aria-busy', 'false');
  filterBar();
  refresh();
}

document.querySelectorAll('[data-icon]').forEach(node => node.replaceWith(icon(node.dataset.icon)));
try {
  const stored = JSON.parse(get('hb_saved'));
  if (Array.isArray(stored)) stored.forEach(id => saved.add(id));
} catch { /* Ignore malformed local preferences. */ }
theme(get('hb_theme') === 'dark');
layout(get('hb_layout') === 'list' ? 'list' : 'grid');
$('#theme').onclick = () => {
  theme(document.documentElement.dataset.theme !== 'dark');
  set('hb_theme', document.documentElement.dataset.theme);
};
for (const button of document.querySelectorAll('[data-view]')) {
  button.onclick = () => changeView(button.dataset.view);
}
for (const button of document.querySelectorAll('button[data-layout]')) {
  button.onclick = () => {
    layout(button.dataset.layout);
    set('hb_layout', button.dataset.layout);
  };
}
$('#menu').onclick = () => {
  const open = $('#navigation').classList.toggle('open');
  $('#menu').setAttribute('aria-expanded', open);
};
more.onclick = () => {
  categoryMenu.hidden = !categoryMenu.hidden;
  more.setAttribute('aria-expanded', !categoryMenu.hidden);
};
document.addEventListener('click', event => {
  if (!event.target.closest('#menu, #more, #category-menu')) closeMenus();
  const dialog = event.target.closest('dialog');
  if (!dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.target.closest('[data-close]') || (event.target === dialog &&
    (event.clientX < rect.left || event.clientX > rect.right ||
     event.clientY < rect.top || event.clientY > rect.bottom))) dialog.close();
});
document.addEventListener('keydown', event => {
  if (viewer.open) {
    if (event.key === 'ArrowLeft') showSlide(slide - 1);
    if (event.key === 'ArrowRight') showSlide(slide + 1);
  }
  if ($('dialog[open]')) return;
  if (event.key === 'Escape') {
    if (!categoryMenu.hidden) more.focus();
    if ($('#navigation').classList.contains('open')) $('#menu').focus();
    closeMenus();
  }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && event.target !== query) {
    event.preventDefault();
    query.focus();
  }
});
for (const point of breakpoints) {
  point.onchange = () => { closeMenus(); filterBar(); render(); };
}
query.oninput = refresh;
$('#search').onsubmit = event => {
  event.preventDefault();
  $('#directory').scrollIntoView();
};
$('#clear').onclick = () => { query.value = ''; query.focus(); refresh(); };
$('#sort').onchange = refresh;
$('#back').onclick = () => showSlide(slide - 1);
$('#forward').onclick = () => showSlide(slide + 1);
$('#prev').onclick = () => { page--; render(); $('#directory').scrollIntoView(); };
$('#next').onclick = () => { page++; render(); $('#directory').scrollIntoView(); };

setupKeychain({ get, set, toast, onProject(project) {
  projects.unshift(project);
  phase = 'ready';
  stats();
  filterBar();
  $('#sort').value = 'newest';
  changeView('explore');
} });
load();
