/* =============================================
   LIFE DASHBOARD — app.js
   Features: Greeting, Clock, Focus Timer,
   To-Do (add/edit/delete/done/sort/no-dup),
   Quick Links, Light/Dark mode, Custom name
   ============================================= */

'use strict';

/* ── Helpers ─────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const qs = (sel) => document.querySelector(sel);

function saveLS(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}
function loadLS(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

/* ── Toast ───────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ══════════════════════════════════════════════
   1. THEME  (Light / Dark mode)
══════════════════════════════════════════════ */
const themeToggle = $('themeToggle');
const themeIcon   = $('themeIcon');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  saveLS('theme', theme);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// Init theme
applyTheme(loadLS('theme') || 'light');

/* ══════════════════════════════════════════════
   2. GREETING & CLOCK
══════════════════════════════════════════════ */
const greetingLabel = $('greetingLabel');
const greetingName  = $('greetingName');
const userNameSpan  = $('userName');
const dateTimeEl    = $('dateTime');
const editNameBtn   = $('editNameBtn');
const nameModal     = $('nameModal');
const nameInput     = $('nameInput');
const saveNameBtn   = $('saveNameBtn');
const cancelNameBtn = $('cancelNameBtn');

function getGreeting(hour) {
  if (hour >= 5  && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

function updateClock() {
  const now    = new Date();
  const hour   = now.getHours();
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  greetingLabel.textContent = getGreeting(hour);

  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  dateTimeEl.textContent = `${timeStr}  ·  ${dateStr}`;
}

function loadUserName() {
  const name = loadLS('userName') || 'Friend';
  userNameSpan.textContent = name;
}

editNameBtn.addEventListener('click', () => {
  nameInput.value = loadLS('userName') || '';
  nameModal.classList.add('open');
  setTimeout(() => nameInput.focus(), 100);
});

saveNameBtn.addEventListener('click', saveName);
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveName(); });
cancelNameBtn.addEventListener('click', () => nameModal.classList.remove('open'));
nameModal.addEventListener('click', (e) => { if (e.target === nameModal) nameModal.classList.remove('open'); });

function saveName() {
  const val = nameInput.value.trim();
  if (!val) return showToast('Please enter a name.');
  saveLS('userName', val);
  userNameSpan.textContent = val;
  nameModal.classList.remove('open');
  showToast(`Hello, ${val}! 👋`);
}

// Init clock
loadUserName();
updateClock();
setInterval(updateClock, 1000);
$('footerYear').textContent = new Date().getFullYear();

/* ══════════════════════════════════════════════
   3. FOCUS TIMER
══════════════════════════════════════════════ */
const timerDisplay     = $('timerDisplay');
const timerProgressBar = $('timerProgressBar');
const startBtn         = $('startBtn');
const stopBtn          = $('stopBtn');
const resetBtn         = $('resetBtn');

const DEFAULT_MINUTES = 25;
let totalSeconds   = DEFAULT_MINUTES * 60;
let remainSeconds  = totalSeconds;
let timerInterval  = null;
let timerRunning   = false;

function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(remainSeconds);
  const pct = ((totalSeconds - remainSeconds) / totalSeconds) * 100;
  timerProgressBar.style.width = `${100 - pct}%`;
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerDisplay.classList.add('running');
  timerDisplay.classList.remove('done');
  timerInterval = setInterval(() => {
    if (remainSeconds <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      timerDisplay.classList.remove('running');
      timerDisplay.classList.add('done');
      showToast('⏱ Focus session complete! Take a break.');
      return;
    }
    remainSeconds--;
    updateTimerUI();
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  timerDisplay.classList.remove('running');
}

function resetTimer() {
  stopTimer();
  remainSeconds = totalSeconds;
  timerDisplay.classList.remove('done');
  updateTimerUI();
}

startBtn.addEventListener('click', startTimer);
stopBtn.addEventListener('click', stopTimer);
resetBtn.addEventListener('click', resetTimer);

updateTimerUI();

/* ══════════════════════════════════════════════
   4. TO-DO LIST
══════════════════════════════════════════════ */
const todoInput   = $('todoInput');
const addTodoBtn  = $('addTodoBtn');
const todoList    = $('todoList');
const todoEmpty   = $('todoEmpty');
const sortSelect  = $('sortSelect');
const filterBtns  = document.querySelectorAll('.filter-btn');

// Edit modal
const editModal     = $('editModal');
const editTaskInput = $('editTaskInput');
const saveEditBtn   = $('saveEditBtn');
const cancelEditBtn = $('cancelEditBtn');

let todos        = loadLS('todos', []);
let currentFilter = 'all';
let editingId     = null;

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function saveTodos() { saveLS('todos', todos); }

function getFilteredSorted() {
  let list = [...todos];

  // Filter
  if (currentFilter === 'active') list = list.filter(t => !t.done);
  if (currentFilter === 'done')   list = list.filter(t => t.done);

  // Sort
  const sort = sortSelect.value;
  if (sort === 'az')   list.sort((a, b) => a.text.localeCompare(b.text));
  if (sort === 'za')   list.sort((a, b) => b.text.localeCompare(a.text));
  if (sort === 'done') list.sort((a, b) => Number(a.done) - Number(b.done));

  return list;
}

function renderTodos() {
  todoList.innerHTML = '';
  const list = getFilteredSorted();

  if (list.length === 0) {
    todoEmpty.style.display = 'block';
    return;
  }
  todoEmpty.style.display = 'none';

  list.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;
    li.innerHTML = `
      <input type="checkbox" class="todo-check" ${todo.done ? 'checked' : ''} title="Mark done" />
      <span class="todo-text">${escapeHtml(todo.text)}</span>
      <div class="todo-actions">
        <button class="todo-btn edit" title="Edit">✎</button>
        <button class="todo-btn delete" title="Delete">✕</button>
      </div>
    `;

    li.querySelector('.todo-check').addEventListener('change', () => toggleTodo(todo.id));
    li.querySelector('.edit').addEventListener('click', () => openEditModal(todo.id));
    li.querySelector('.delete').addEventListener('click', () => deleteTodo(todo.id));

    todoList.appendChild(li);
  });
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function addTodo() {
  const text = todoInput.value.trim();
  if (!text) return showToast('Please type a task first.');

  // Prevent duplicate (case-insensitive)
  const dup = todos.some(t => t.text.toLowerCase() === text.toLowerCase());
  if (dup) {
    showToast('⚠️ This task already exists!');
    todoInput.select();
    return;
  }

  todos.unshift({ id: genId(), text, done: false });
  saveTodos();
  renderTodos();
  todoInput.value = '';
  todoInput.focus();
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (t) { t.done = !t.done; saveTodos(); renderTodos(); }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
  showToast('Task deleted.');
}

function openEditModal(id) {
  const t = todos.find(t => t.id === id);
  if (!t) return;
  editingId = id;
  editTaskInput.value = t.text;
  editModal.classList.add('open');
  setTimeout(() => editTaskInput.focus(), 100);
}

function saveEdit() {
  const text = editTaskInput.value.trim();
  if (!text) return showToast('Task cannot be empty.');

  // Prevent duplicate on edit (exclude self)
  const dup = todos.some(t => t.id !== editingId && t.text.toLowerCase() === text.toLowerCase());
  if (dup) {
    showToast('⚠️ A task with this name already exists!');
    return;
  }

  const t = todos.find(t => t.id === editingId);
  if (t) { t.text = text; saveTodos(); renderTodos(); }
  editModal.classList.remove('open');
  editingId = null;
}

saveEditBtn.addEventListener('click', saveEdit);
editTaskInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveEdit(); });
cancelEditBtn.addEventListener('click', () => { editModal.classList.remove('open'); editingId = null; });
editModal.addEventListener('click', (e) => { if (e.target === editModal) { editModal.classList.remove('open'); editingId = null; } });

addTodoBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTodo(); });
sortSelect.addEventListener('change', renderTodos);

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTodos();
  });
});

renderTodos();

/* ══════════════════════════════════════════════
   5. QUICK LINKS
══════════════════════════════════════════════ */
const linksGrid    = $('linksGrid');
const linksEmpty   = $('linksEmpty');
const addLinkBtn   = $('addLinkBtn');
const linkModal    = $('linkModal');
const linkNameInput = $('linkNameInput');
const linkUrlInput  = $('linkUrlInput');
const saveLinkBtn   = $('saveLinkBtn');
const cancelLinkBtn = $('cancelLinkBtn');

let links = loadLS('quickLinks', []);

function saveLinks() { saveLS('quickLinks', links); }

function getFavicon(url) {
  try {
    const domain = new URL(url).origin;
    return `https://www.google.com/s2/favicons?sz=32&domain=${domain}`;
  } catch { return null; }
}

function renderLinks() {
  linksGrid.innerHTML = '';
  if (links.length === 0) {
    linksEmpty.style.display = 'block';
    return;
  }
  linksEmpty.style.display = 'none';

  links.forEach((link, index) => {
    const a = document.createElement('a');
    a.className = 'link-item';
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const favicon = getFavicon(link.url);
    a.innerHTML = `
      ${favicon ? `<img class="link-favicon" src="${favicon}" alt="" onerror="this.style.display='none'" />` : ''}
      <span class="link-label">${escapeHtml(link.name)}</span>
      <button class="link-delete" title="Remove" data-index="${index}">✕</button>
    `;

    a.querySelector('.link-delete').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteLink(index);
    });

    linksGrid.appendChild(a);
  });
}

function deleteLink(index) {
  links.splice(index, 1);
  saveLinks();
  renderLinks();
  showToast('Link removed.');
}

function openLinkModal() {
  linkNameInput.value = '';
  linkUrlInput.value  = '';
  linkModal.classList.add('open');
  setTimeout(() => linkNameInput.focus(), 100);
}

function saveLink() {
  const name = linkNameInput.value.trim();
  let   url  = linkUrlInput.value.trim();

  if (!name) return showToast('Please enter a label.');
  if (!url)  return showToast('Please enter a URL.');

  // Auto-prepend https://
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  try { new URL(url); } catch { return showToast('Please enter a valid URL.'); }

  links.push({ name, url });
  saveLinks();
  renderLinks();
  linkModal.classList.remove('open');
  showToast(`Link "${name}" added!`);
}

addLinkBtn.addEventListener('click', openLinkModal);
saveLinkBtn.addEventListener('click', saveLink);
cancelLinkBtn.addEventListener('click', () => linkModal.classList.remove('open'));
linkModal.addEventListener('click', (e) => { if (e.target === linkModal) linkModal.classList.remove('open'); });
linkUrlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveLink(); });

renderLinks();
