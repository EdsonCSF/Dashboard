const byId = id => document.getElementById(id);
const grid = byId('systems');
const search = byId('searchInput');
const category = byId('category');
const status = byId('status');
const theme = byId('themeSelect');
const addDialog = byId('addDialog');

const systemDetails = {
  'escala de folgas': ['fa-cube', '', 'Gestão de equipes e turnos', 'Trabalho'],
  'extração e volumetria': ['fa-cubes', 'purple', 'Processamento e análise de dados', 'Trabalho'],
  'gmanhwa app': ['fa-book-open', 'orange', 'Leitor e gerenciamento de manhwas', 'Entretenimento'],
  'servidor gmanhwa': ['fa-server', 'rose', 'Serviços e gerenciamento do sistema', 'Servidores'],
  'servidor publico': ['fa-cloud-arrow-up', 'green', 'Acesso e serviços compartilhados', 'Servidores'],
  'meleka animes': ['fa-tv', 'purple', 'Animes e novidades', 'Entretenimento'],
  'meleka cinema': ['fa-film', 'orange', 'Filmes e notícias', 'Entretenimento'],
  'meleka games': ['fa-gamepad', 'rose', 'Acesso aos jogos', 'Entretenimento'],
  'controle quilometragem': ['fa-gauge-high', 'green', 'Controle de quilometragem', 'Trabalho']
};

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

const custom = readList('hub-custom-systems');
const favorites = new Set(readList('hub-favorites'));
let order = readList('hub-order');
let catalog = [];
let mode = 'all';
let dragged = null;
let loadState = 'loading';

function safeAddress(value) {
  try {
    const address = new URL(value, location.href);
    return ['http:', 'https:'].includes(address.protocol) ? address.href : '';
  } catch {
    return '';
  }
}

function icon(name, style = 'solid') {
  const element = document.createElement('i');
  element.className = 'fa-' + style + ' ' + name;
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function iconTile(name) {
  const tile = document.createElement('div');
  tile.className = 'tile-icon';
  tile.append(icon(name));
  return tile;
}

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function listSystems() {
  const systems = [...catalog, ...custom];
  const positions = new Map(order.map((key, index) => [key, index]));
  return systems.sort((a, b) => (positions.get(a.arquivo) ?? Infinity) - (positions.get(b.arquivo) ?? Infinity));
}

function createCard(system) {
  const key = system.arquivo;
  const name = system.nome;
  const wheaton = key === 'extracao_volumetria.html';
  const [glyph, color, description, group] = systemDetails[name.toLowerCase()]
    ?? ['fa-cube', '', system.description || '', 'Outros'];
  const card = document.createElement('article');
  card.className = ('card ' + color).trim();
  card.dataset.category = group;
  card.draggable = true;
  const title = document.createElement('h2');
  if (wheaton) {
    const brand = document.createElement('span');
    brand.className = 'wheaton';
    brand.textContent = 'Wheaton';
    title.append(brand, ' ');
  }
  title.append(name);
  const details = document.createElement('p');
  details.textContent = description;
  details.hidden = !description;
  const access = document.createElement('a');
  access.className = 'access';
  access.href = safeAddress(key);
  access.target = '_blank';
  access.rel = 'noopener noreferrer';
  access.draggable = false;
  access.setAttribute('aria-label', 'Acessar ' + name);
  access.append('Acessar', icon('fa-arrow-up-right-from-square'));
  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'favorite';
  const selected = favorites.has(key);
  star.setAttribute('aria-pressed', selected);
  star.setAttribute('aria-label', 'Favoritar ' + name);
  star.append(icon('fa-star', selected ? 'solid' : 'regular'));
  star.addEventListener('click', () => {
    if (favorites.has(key)) favorites.delete(key);
    else favorites.add(key);
    localStorage.setItem('hub-favorites', JSON.stringify([...favorites]));
    if (mode === 'favorites') {
      render();
      (grid.querySelector('.favorite') ?? document.querySelector('[data-mode="favorites"]')).focus();
    } else {
      const active = favorites.has(key);
      star.setAttribute('aria-pressed', active);
      star.replaceChildren(icon('fa-star', active ? 'solid' : 'regular'));
    }
  });
  card.append(iconTile(glyph), star, title, details, access);
  card.addEventListener('dragstart', event => {
    dragged = key;
    event.dataTransfer.setData('text/plain', key);
    event.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => { if (dragged === key) card.classList.add('dragging'); });
  });
  card.addEventListener('dragend', () => {
    dragged = null;
    card.classList.remove('dragging');
  });
  card.addEventListener('dragover', event => { if (dragged) event.preventDefault(); });
  card.addEventListener('drop', event => {
    if (!dragged || dragged === key) return;
    event.preventDefault();
    order = listSystems().map(item => item.arquivo);
    const target = order.indexOf(key);
    order.splice(order.indexOf(dragged), 1);
    order.splice(target, 0, dragged);
    localStorage.setItem('hub-order', JSON.stringify(order));
    dragged = null;
    render();
  });
  return card;
}

function createAddCard() {
  const card = document.createElement('article');
  card.className = 'card add-card';
  card.innerHTML = '<h2>Adicionar Sistema</h2><p>Inclua um novo sistema no Hub</p><button type="button" class="add-button">Adicionar</button>';
  card.prepend(iconTile('fa-plus'));
  card.querySelector('button').addEventListener('click', () => addDialog.showModal());
  return card;
}

function render() {
  const query = normalize(search.value.trim());
  const cards = listSystems()
    .filter(item => safeAddress(item.arquivo) && (mode === 'all' || favorites.has(item.arquivo)))
    .map(createCard)
    .filter(card => (!category.value || card.dataset.category === category.value)
      && normalize(card.querySelector('h2').textContent + ' ' + card.querySelector('p').textContent).includes(query));
  grid.replaceChildren(...cards);
  if (mode === 'all' && !query && !category.value) {
    grid.append(createAddCard());
  }
  status.textContent = {
    loading: 'Carregando sistemas…',
    error: 'Não foi possível carregar o catálogo. Atualize a página para tentar novamente.',
    ready: cards.length ? '' : 'Nenhum sistema encontrado.'
  }[loadState];
  status.hidden = !status.textContent;
}

function setTheme(value) {
  document.body.dataset.theme = value;
  theme.value = value;
  const dark = value === 'dark';
  const toggle = byId('themeToggle');
  toggle.querySelector('i').className = 'fa-solid ' + (dark ? 'fa-sun' : 'fa-moon');
  toggle.querySelector('span').textContent = dark ? 'Modo Claro' : 'Modo Escuro';
}

function changeTheme(value) {
  localStorage.setItem('theme', value);
  setTheme(value);
}

function toggleCategories() {
  const panel = byId('categories');
  panel.hidden = !panel.hidden;
  for (const id of ['filterToggle', 'navCategories']) {
    byId(id).setAttribute('aria-expanded', !panel.hidden);
  }
  if (!panel.hidden) category.focus();
}

for (const group of [...new Set([...Object.values(systemDetails).map(details => details[3]), 'Outros'])].sort()) {
  category.add(new Option(group, group));
}

setTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');
byId('themeToggle').addEventListener('click', () => changeTheme(theme.value === 'dark' ? 'light' : 'dark'));
theme.addEventListener('change', () => changeTheme(theme.value));
byId('focusSearch').addEventListener('click', () => search.focus());
byId('filterToggle').addEventListener('click', toggleCategories);
byId('navCategories').addEventListener('click', toggleCategories);
byId('openSettings').addEventListener('click', () => byId('settingsDialog').showModal());
search.addEventListener('input', render);
category.addEventListener('change', render);

for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    category.value = '';
    for (const tab of document.querySelectorAll('[data-mode]')) {
      tab.setAttribute('aria-pressed', tab === button);
    }
    render();
  });
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

const form = byId('addForm');
form.elements.arquivo.addEventListener('input', event => event.target.setCustomValidity(''));
form.elements.nome.addEventListener('input', event => event.target.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const system = Object.fromEntries(new FormData(form));
  system.nome = system.nome.trim();
  if (!system.nome) {
    form.elements.nome.setCustomValidity('Informe o nome do sistema.');
    form.reportValidity();
    return;
  }
  system.arquivo = safeAddress(system.arquivo.trim());
  if (!system.arquivo || listSystems().some(item => safeAddress(item.arquivo) === system.arquivo)) {
    form.elements.arquivo.setCustomValidity('Informe um endereço HTTP(S) ou caminho válido que ainda não esteja cadastrado.');
    form.reportValidity();
    return;
  }
  custom.push(system);
  localStorage.setItem('hub-custom-systems', JSON.stringify(custom));
  form.reset();
  addDialog.close();
  render();
});

fetch('Sistemas.json')
  .then(response => {
    if (!response.ok) throw new Error('Falha ao carregar Sistemas.json');
    return response.json();
  })
  .then(data => {
    catalog = data;
    loadState = 'ready';
    render();
  })
  .catch(error => {
    console.error(error);
    loadState = 'error';
    render();
  });
