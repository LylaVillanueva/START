const STORAGE_KEY = 'start-app-v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const pad = n => String(n).padStart(2, '0');
const keyOf = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const shiftKey = (key, days) => { const d = fromKey(key); d.setDate(d.getDate() + days); return keyOf(d); };
const today = () => keyOf();
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const SPENDING_CATEGORIES = ['Want', 'Need / dependent', 'Social media', 'Other'];

/* ---------- state ---------- */
let store;
try { store = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { store = {}; }
if (!store.tasks || typeof store.tasks !== 'object' || Array.isArray(store.tasks)) store.tasks = {};
if (!Array.isArray(store.expenses)) store.expenses = [];
store.expenses = store.expenses.filter(expense => expense && typeof expense === 'object' && Number.isFinite(Number(expense.amount)) && expense.date).map(expense => ({ ...expense, amount: Number(expense.amount), id: String(expense.id || uid()), name: String(expense.name || 'Expense'), category: String(expense.category || 'Other'), paymentMethod: String(expense.paymentMethod || (expense.category === 'Social media' ? 'Timer' : 'Not specified')), createdAt: String(expense.createdAt || `${expense.date}T12:00:00.000Z`) }));
if (!Array.isArray(store.rewards)) store.rewards = [];
store.rewards = store.rewards.filter(reward => reward && typeof reward === 'object' && Number.isFinite(Number(reward.cost)) && reward.name).map(reward => ({ ...reward, id: String(reward.id || uid()), name: String(reward.name), description: String(reward.description || ''), cost: Math.round(Number(reward.cost) * 100) / 100, redeemed: Boolean(reward.redeemed) }));
if (!Array.isArray(store.ideas)) store.ideas = [];
store.ideas = store.ideas.filter(idea => idea && typeof idea === 'object' && idea.title).map(idea => ({ ...idea, id: String(idea.id || uid()), title: String(idea.title), description: String(idea.description || ''), image: typeof idea.image === 'string' && idea.image.startsWith('data:image/') ? idea.image : '', date: String(idea.date || today()), createdAt: String(idea.createdAt || `${idea.date || today()}T12:00:00.000Z`), awarded: Boolean(idea.awarded) }));
if (!Number.isFinite(store.monthlyBudget)) store.monthlyBudget = 0;
if (!store.categoryBudgets || typeof store.categoryBudgets !== 'object' || Array.isArray(store.categoryBudgets)) store.categoryBudgets = {};
if (!store.pointDeductionByCategory || typeof store.pointDeductionByCategory !== 'object' || Array.isArray(store.pointDeductionByCategory)) store.pointDeductionByCategory = {};
SPENDING_CATEGORIES.forEach(category => {
  if (!Number.isFinite(Number(store.categoryBudgets[category]))) store.categoryBudgets[category] = 0;
  if (typeof store.pointDeductionByCategory[category] !== 'boolean') store.pointDeductionByCategory[category] = true;
});
if (![1, 2, 5, 10].includes(store.socialRate)) store.socialRate = 1;
if (!store.socialSession || !Number.isFinite(store.socialSession.startedAt) || ![1, 2, 5, 10].includes(store.socialSession.rate)) store.socialSession = null;
if (store.socialSession) store.socialSession.chargedMinutes = Math.max(0, Math.floor(Number(store.socialSession.chargedMinutes) || 0));
if (!Number.isFinite(store.balanceAdjustment)) store.balanceAdjustment = 0;
const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    const warning = document.querySelector('#storage-warning');
    if (warning) warning.hidden = true;
    return true;
  } catch {
    const warning = document.querySelector('#storage-warning');
    if (warning) warning.hidden = false;
    return false;
  }
};

const ui = { selected: today(), weekOffset: 0, open: null, page: 'plan', spendFilter: store.spendFilter || 'All', spendingDate: null, spendingMonth: today().slice(0, 7), chat: [] };
const IDEA_POINTS = 5;
const DAILY_IDEA_LIMIT = 3;

const tasksFor = key => (Array.isArray(store.tasks[key]) ? store.tasks[key] : []);
const xpOf = task => (Number.isFinite(task.xp) ? task.xp : task.priority ? 20 : 10);
const roundMoney = amount => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
const money = amount => roundMoney(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function stats(key) {
  const list = tasksFor(key);
  const done = list.filter(t => t.done).length;
  return { total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}
if (!Array.isArray(store.earnings)) store.earnings = [];
store.earnings = store.earnings.filter(entry => entry && entry.date && Number(entry.amount) > 0).map(entry => ({ ...entry, id: String(entry.id || uid()), taskId: String(entry.taskId || ''), type: String(entry.type || 'task'), name: String(entry.name || 'Task completed'), amount: Number(entry.amount), date: String(entry.date), createdAt: String(entry.createdAt || `${entry.date}T12:00:00.000Z`) }));
if (!store.earnings.length) {
  const olderTaskHistory = Array.isArray(store.history) ? store.history.filter(entry => entry.type === 'task' && Number(entry.amount) > 0 && entry.date) : [];
  if (olderTaskHistory.length) {
    store.earnings = olderTaskHistory.map(entry => ({ id: String(entry.id || uid()), taskId: String(entry.taskId || ''), type: 'task', name: String(entry.label || 'Task completed'), amount: Number(entry.amount), date: String(entry.date), createdAt: new Date(Number(entry.timestamp) || Date.parse(entry.date)).toISOString() }));
  } else {
    Object.entries(store.tasks).forEach(([date, list]) => {
      if (!Array.isArray(list)) return;
      list.filter(task => task.done).forEach(task => store.earnings.push({ id: uid(), taskId: String(task.id || ''), type: 'task', name: String(task.name || 'Task completed'), amount: Number.isFinite(task.completedXp) ? task.completedXp : xpOf(task), date, createdAt: new Date(Number(task.doneAt) || Date.parse(`${date}T12:00:00`)).toISOString() }));
    });
  }
}
const earnedTotal = () => store.earnings.reduce((sum, entry) => sum + entry.amount, 0);
if (Number.isFinite(store.lifetimePointsEarned) && store.lifetimePointsEarned > earnedTotal()) {
  const remainder = roundMoney(store.lifetimePointsEarned - earnedTotal());
  if (remainder > 0) store.earnings.push({ id: uid(), taskId: '', type: 'legacy', name: 'Earlier points earned', amount: remainder, date: today(), createdAt: new Date().toISOString() });
}
store.lifetimePointsEarned = Math.max(Number(store.lifetimePointsEarned) || 0, earnedTotal());
Object.values(store.tasks).forEach(list => {
  if (!Array.isArray(list)) return;
  list.forEach(task => { if (task.done) { if (!Number.isFinite(task.completedXp)) task.completedXp = xpOf(task); task.everEarned = true; } });
});
function xpByDay() {
  const totals = new Map();
  store.earnings.forEach(entry => totals.set(entry.date, (totals.get(entry.date) || 0) + entry.amount));
  return [...totals].map(([date, xp]) => ({ date, xp })).sort((a, b) => b.date.localeCompare(a.date));
}
const totalXp = earnedTotal;
const totalSpent = () => store.expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
const totalPointDeductions = () => store.expenses.reduce((sum, expense) => sum + (expense.deductPoints === false ? 0 : Number(expense.amount || 0)), 0);
const availablePoints = () => roundMoney(totalXp() - totalPointDeductions() + (Number(store.balanceAdjustment) || 0));
if (!store.migratedPointLedger) {
  if (!store.expenses.length && Array.isArray(store.history)) {
    store.expenses = store.history.filter(entry => Number(entry.amount) < 0 && entry.date).map(entry => ({ id: String(entry.id || uid()), name: String(entry.label || 'Earlier spending'), category: String(entry.category || (entry.type === 'redeem' ? 'Want' : 'Other')), amount: Math.abs(Number(entry.amount)), date: entry.date, createdAt: new Date(Number(entry.timestamp) || Date.parse(entry.date)).toISOString() }));
  }
  if (Number.isFinite(Number(store.balance))) store.balanceAdjustment = roundMoney(Number(store.balance) - (totalXp() - totalPointDeductions()));
  if (Array.isArray(store.redeemed)) store.rewards.forEach(reward => { if (store.redeemed.includes(reward.id)) reward.redeemed = true; });
  store.migratedPointLedger = true;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch { /* Keep using the in-memory copy when storage is full. */ }
}
if (!['All', 'Want', 'Need / dependent', 'Other'].includes(store.spendFilter)) store.spendFilter = 'All';
ui.spendFilter = store.spendFilter;

/* ---------- graphics ---------- */
const STAR = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path d="M50 2 L58.5 41.5 L98 50 L58.5 58.5 L50 98 L41.5 58.5 L2 50 L41.5 41.5Z" fill="#ec6b86"/>
  <path d="M50 2 L50 50 L41.5 41.5Z M98 50 L50 50 L58.5 41.5Z M50 98 L50 50 L58.5 58.5Z M2 50 L50 50 L41.5 58.5Z" fill="#c9405f" opacity=".45"/>
  <path d="M50 20 L54.5 45.5 L80 50 L54.5 54.5 L50 80 L45.5 54.5 L20 50 L45.5 45.5Z" fill="none" stroke="#f7b3c0" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M50 43 L56 50 L50 57 L44 50Z" fill="#fff"/>
</svg>`;
const STAR_BADGE = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#ec6b86"/><path d="M20 6 L23 17 L34 20 L23 23 L20 34 L17 23 L6 20 L17 17Z" fill="#fff"/></svg>`;

function donut(pct, { label = false } = {}) {
  const r = 36, c = 2 * Math.PI * r, len = (c * pct) / 100;
  return `<div class="donut"><svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="${r}" class="donut-track"/>
    <circle cx="50" cy="50" r="${r}" class="donut-fill" stroke-dasharray="${len} ${c}" transform="rotate(-90 50 50)"/>
    ${label ? `<text x="50" y="51" class="donut-label">${pct}%</text>` : ''}
  </svg><span class="donut-arrow" aria-hidden="true">→</span></div>`;
}

/* ---------- rows ---------- */
function taskRow(task, date, { readonly = false } = {}) {
  const name = esc(task.name);
  const description = typeof task.description === 'string' ? task.description.trim() : '';
  const shownPoints = task.done && Number.isFinite(task.completedXp) ? task.completedXp : xpOf(task);
  return `<li class="task ${task.done ? 'done' : ''} ${readonly ? 'readonly' : ''}" data-id="${esc(task.id)}" data-date="${date}">
    <label class="check"><input type="checkbox" ${task.done ? 'checked' : ''} ${readonly ? 'disabled' : ''} aria-label="${name}"><span class="box"></span></label>
    <span class="task-detail">${readonly ? `<span class="task-name">${name}</span>` : `<button type="button" class="task-name" data-edit aria-label="Edit ${name}">${name}</button>`}${description ? `<span class="task-description">${esc(description)}</span>` : ''}</span><span class="task-points">${shownPoints} pts</span>
  </li>`;
}
const addRow = kind => `<li class="task"><button type="button" class="add-more" data-add="${kind}"><span class="plus">+</span>Add more</button></li>`;

function dayWord(key) {
  if (key === today()) return 'TODAY';
  if (key === shiftKey(today(), 1)) return 'TOMORROW';
  return fromKey(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase();
}

/* ---------- render ---------- */
function renderDashboard() {
  const key = today();
  $('#date-label').textContent = new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase();
  renderBalanceLabels();

  const list = tasksFor(key);
  const group = items => items.length
    ? items.map(t => taskRow(t, key)).join('')
    : `<li class="empty-note">nothing yet · <button type="button" data-open-activities>add one</button></li>`;
  $('#dash-priority').innerHTML = group(list.filter(t => t.priority));
  $('#dash-todo').innerHTML = group(list.filter(t => !t.priority));
  $('#dash-donut').innerHTML = donut(stats(key).pct, { label: true });
}

function weekDates() {
  const start = fromKey(today());
  start.setDate(start.getDate() - start.getDay() + ui.weekOffset * 7);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return keyOf(d); });
}

function renderActivities() {
  const dates = weekDates();
  const formatRange = key => fromKey(key).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
  $('#week-range').textContent = ui.weekOffset === 0 ? 'This week' : `${formatRange(dates[0])} – ${formatRange(dates[6])}`;
  $('#week').innerHTML = dates.map(key => {
    const d = fromKey(key);
    const label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return `<button type="button" class="day ${key === ui.selected ? 'selected' : ''} ${key === today() ? 'is-today' : ''}" data-day="${key}" aria-pressed="${key === ui.selected}" aria-label="${label}">
      <span class="dow">${'SMTWTFS'[d.getDay()]}</span><span class="num">${d.getDate()}</span></button>`;
  }).join('');
  const note = $('#week-note');
  note.hidden = ui.weekOffset === 0;
  if (ui.weekOffset) {
    const fmt = k => fromKey(k).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    note.textContent = `${fmt(dates[0])} – ${fmt(dates[6])} · back to this week`;
  }

  const key = ui.selected;
  const isPast = key < today();
  const isToday = key === today();
  const s = stats(key);
  $('#sheet-donut').innerHTML = donut(s.pct);

  let msg;
  if (!s.total) msg = isPast ? 'no tasks that day,<br>resting counts too!' : 'add a task<br>to get going!';
  else if (isPast) msg = `${s.pct} % accomplish,<br>you did great!`;
  else if (s.pct === 100) msg = '100 % accomplish,<br>you did it!';
  else msg = `${s.pct} % accomplish,<br>keep going!`;
  $('#accomplish').innerHTML = msg;

  const list = tasksFor(key);
  if (isPast) {
    const done = list.filter(t => t.done);
    const when = key === shiftKey(today(), -1) ? 'yesterday' : `on ${fromKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    $('#sheet-lists').innerHTML = `<h3 class="list-title">Complete task ${when}!</h3>
      <ul class="task-list">${done.map(t => taskRow(t, key, { readonly: true })).join('') || '<li class="empty-note">nothing checked off that day</li>'}</ul>`;
  } else {
    const dayName = isToday ? 'Today' : fromKey(key).toLocaleDateString('en-US', { weekday: 'long' });
    $('#sheet-lists').innerHTML = `
      <h3 class="list-title">Priority ${dayName}!</h3>
      <ul class="task-list">${list.filter(t => t.priority).map(t => taskRow(t, key)).join('')}${addRow('priority')}</ul>
      <h3 class="list-title">TO DO List!</h3>
      <ul class="task-list">${list.filter(t => !t.priority).map(t => taskRow(t, key)).join('')}${addRow('todo')}</ul>`;
  }
}

function renderXp() {
  const events = store.earnings.map(entry => ({ date: entry.date, time: entry.createdAt || entry.date, label: entry.name, amount: entry.amount, kind: entry.type === 'idea' ? 'IDEA BONUS' : entry.type === 'task' ? 'TASK COMPLETE' : 'POINTS EARNED' }));
  store.expenses.forEach(expense => events.push({ date: expense.date, time: expense.createdAt || expense.date, label: expense.name, amount: -expense.amount, kind: expense.category }));
  events.sort((a, b) => b.time.localeCompare(a.time));
  $('#xp-list').innerHTML = events.length
    ? events.map(event => `<li class="expense-row"><span class="expense-info"><span class="expense-name">${esc(event.label)}</span><span class="expense-meta">${fromKey(event.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })} · ${esc(event.kind)}</span></span><span class="${event.amount < 0 ? 'expense-amount' : ''}">${event.amount > 0 ? '+' : '−'}${money(Math.abs(event.amount))} pts</span></li>`).join('')
    : '<li class="empty-note">Finish a task to earn your first points.</li>';
}

function renderIdeas() {
  const ideas = [...store.ideas].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const rewardedToday = store.earnings.filter(entry => entry.type === 'idea' && entry.date === today()).length;
  const rewardsLeft = Math.max(0, DAILY_IDEA_LIMIT - rewardedToday);
  $('#idea-award-status').textContent = rewardsLeft ? `You’ve earned ${rewardedToday} of ${DAILY_IDEA_LIMIT} idea bonuses today. Your next ${rewardsLeft} idea${rewardsLeft === 1 ? '' : 's'} earn ${IDEA_POINTS} points each.` : `You’ve earned today’s ${DAILY_IDEA_LIMIT} idea bonuses. Keep saving ideas; your bonus resets tomorrow.`;
  $('#idea-count').textContent = `${ideas.length} saved`;
  $('#idea-list').innerHTML = ideas.length ? ideas.map(idea => `<article class="idea-card"><div class="idea-card-top"><span class="idea-date">${fromKey(idea.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</span><span class="idea-points ${idea.awarded ? 'earned' : ''}">${idea.awarded ? `+${IDEA_POINTS} pts` : 'SAVED'}</span></div>${idea.image ? `<img class="idea-photo" src="${esc(idea.image)}" alt="Photo for ${esc(idea.title)}" loading="lazy">` : ''}<h3>${esc(idea.title)}</h3>${idea.description ? `<p>${esc(idea.description)}</p>` : ''}<button class="idea-delete" type="button" data-delete-idea="${esc(idea.id)}" aria-label="Delete idea ${esc(idea.title)}">Remove idea</button></article>`).join('') : '<div class="idea-empty"><span>✧</span><h3>A note to your future self.</h3><p>Put the idea here before it gets away. Your first idea today earns 5 points.</p></div>';
}

function renderBalanceLabels() {
  const balance = money(availablePoints());
  $('#xp-total').textContent = balance;
  $('#xp-total-2').textContent = balance;
  $('#budget-balance').textContent = balance;
}

function renderBudgetSummary() {
  const month = today().slice(0, 7);
  const spent = roundMoney(store.expenses.filter(expense => expense.date.startsWith(month)).reduce((sum, expense) => sum + expense.amount, 0));
  $('#budget-balance').textContent = money(availablePoints());
  $('#month-spent').textContent = money(spent);
  $('#month-limit-label').textContent = money(store.monthlyBudget);
  $('#month-track-fill').style.width = `${store.monthlyBudget ? Math.min(100, spent / store.monthlyBudget * 100) : 0}%`;
  $('#budget-status').textContent = !store.monthlyBudget ? 'Set a monthly budget to start tracking.' : spent > store.monthlyBudget ? `You’re ₱${money(spent - store.monthlyBudget)} over budget.` : `₱${money(store.monthlyBudget - spent)} left this month.`;
  $('#category-breakdown').innerHTML = `<p class="breakdown-label">CATEGORY LIMITS · POINT RULES</p><p class="category-settings-hint">Budget spending is tracked separately. Choose which new purchases also reduce your points.</p>${SPENDING_CATEGORIES.map(category => {
    const categorySpent = roundMoney(store.expenses.filter(expense => expense.date.startsWith(month) && expense.category === category).reduce((sum, expense) => sum + expense.amount, 0));
    const cap = Number(store.categoryBudgets[category]) || 0;
    const pct = cap ? Math.min(100, categorySpent / cap * 100) : 0;
    const limitLabel = cap ? `₱${money(categorySpent)} of ₱${money(cap)}` : `₱${money(categorySpent)} spent · no category limit`;
    return `<article class="budget-category"><div class="budget-category-top"><strong>${esc(category)}</strong><span>${limitLabel}</span></div>${cap ? `<div class="breakdown-track"><i style="width:${pct}%"></i></div><p class="category-limit-status">${categorySpent > cap ? `₱${money(categorySpent - cap)} over this category limit` : `₱${money(cap - categorySpent)} remaining`}</p>` : ''}<label class="category-limit-input">Monthly category limit <span>₱</span><input type="number" min="0" step="0.01" placeholder="No limit" value="${cap || ''}" data-category-budget="${esc(category)}"></label><label class="deduct-setting"><input type="checkbox" data-deduct-category="${esc(category)}" ${store.pointDeductionByCategory[category] ? 'checked' : ''}><span>New purchases also reduce points</span></label></article>`;
  }).join('')}`;
}

function renderSpendingList() {
  const recent = [...store.expenses].filter(expense => expense.category !== 'Social media' && (!ui.spendingDate || expense.date === ui.spendingDate) && (ui.spendFilter === 'All' || expense.category === ui.spendFilter)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  $$('[data-filter]').forEach(button => button.classList.toggle('active', button.dataset.filter === ui.spendFilter));
  $('#spending-date-label').textContent = ui.spendingDate ? `Showing spending for ${fromKey(ui.spendingDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}` : 'Showing all dates';
  $('#spending-list').innerHTML = recent.length ? recent.map(expense => `<li class="expense-row"><span class="expense-info"><span class="expense-name">${esc(expense.name)}</span><span class="expense-meta">${fromKey(expense.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })} · ${esc(expense.category)} · ${esc(expense.paymentMethod || 'Not specified')} · ${new Date(expense.createdAt).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })} · ${expense.deductPoints === false ? 'budget only' : 'reduced points'}</span></span><span class="expense-amount">−₱${money(expense.amount)}</span><button class="undo-expense" type="button" data-undo="${esc(expense.id)}" aria-label="Undo ${esc(expense.name)}">Undo</button></li>`).join('') : '<li class="empty-note">No regular purchases on this date. Social timer charges are included in Budget category totals.</li>';
}

function renderBudget() {
  renderBudgetSummary();
  $('#month-limit').value = store.monthlyBudget || '';
}

function renderSpendingPage() {
  $('#social-rate').value = String(store.socialSession?.rate || store.socialRate);
  renderSession();
  renderSpendingCalendar();
  renderSpendingList();
  if (!$('#spend-datetime').value) $('#spend-datetime').value = toLocalDateTimeValue(new Date());
}

function toLocalDateTimeValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function renderSpendingCalendar() {
  const [year, month] = ui.spendingMonth.split('-').map(Number);
  const firstDay = new Date(year, month - 1, 1, 12);
  const offset = firstDay.getDay();
  const days = new Date(year, month, 0).getDate();
  const monthPrefix = `${year}-${pad(month)}`;
  const activeDates = new Set(store.expenses.filter(expense => expense.category !== 'Social media').map(expense => expense.date));
  $('#spend-month-label').textContent = firstDay.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  $('#spend-calendar').innerHTML = ['S','M','T','W','T','F','S'].map(day => `<span class="calendar-weekday" role="columnheader">${day}</span>`).join('') + Array.from({ length: offset }, () => '<span class="calendar-blank" aria-hidden="true"></span>').join('') + Array.from({ length: days }, (_, index) => {
    const date = `${monthPrefix}-${pad(index + 1)}`;
    const hasSpending = activeDates.has(date);
    const selected = ui.spendingDate === date;
    return `<button type="button" class="calendar-day ${hasSpending ? 'has-spending' : ''} ${selected ? 'selected' : ''}" data-spend-date="${date}" aria-label="${fromKey(date).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}${hasSpending ? ', spending logged' : ''}" aria-pressed="${selected}">${index + 1}${hasSpending ? '<i></i>' : ''}</button>`;
  }).join('');
}

function renderSession() {
  const session = store.socialSession;
  $('#session-toggle').textContent = session ? 'Stop and save this session' : 'Start session';
  $('#session-toggle').classList.toggle('is-active', Boolean(session));
  $('#social-rate').disabled = Boolean(session);
  if (!session) {
    $('#session-clock').textContent = '00:00';
    $('#session-status').textContent = 'No active session';
    return;
  }
  const elapsed = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));
  $('#session-clock').textContent = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  $('#session-status').textContent = store.pointDeductionByCategory['Social media'] === false ? `₱${money(session.chargedMinutes * session.rate)} tracked so far · point deduction is off in Budget` : `₱${money(session.chargedMinutes * session.rate)} deducted so far · ${session.rate} point${session.rate === 1 ? '' : 's'} per minute`;
}

function chargeSocialSession() {
  const session = store.socialSession;
  if (!session) return false;
  const elapsedMinutes = Math.floor(Math.max(0, Date.now() - session.startedAt) / 60000);
  const newMinutes = Math.max(0, elapsedMinutes - (session.chargedMinutes || 0));
  if (!newMinutes) return false;
  const amount = roundMoney(newMinutes * session.rate);
  const now = new Date();
  store.expenses.push({ id: uid(), name: `Social media session · ${newMinutes} min`, category: 'Social media', paymentMethod: 'Timer', amount, deductPoints: store.pointDeductionByCategory['Social media'] !== false, date: today(), createdAt: now.toISOString() });
  session.chargedMinutes = elapsedMinutes;
  save();
  return true;
}

function renderRewards() {
  const rewards = store.rewards;
  const preview = $('#plan-goal-preview');
  if (!rewards.length) {
    $('#goal-list').innerHTML = '<p class="goal-empty">No goals yet. Add one above to give your points something fun to work toward.</p>';
    preview.innerHTML = '<p class="goal-empty plan-goal-empty">Add something you want and we’ll keep your progress here.</p>';
    return;
  }
  const featuredId = rewards.some(goal => goal.id === store.featuredGoalId) ? store.featuredGoalId : rewards[0].id;
  const balance = Math.max(0, availablePoints());
  const cardMarkup = goal => {
    const featured = goal.id === featuredId;
    const progress = featured ? (goal.redeemed ? 100 : Math.min(100, balance / goal.cost * 100)) : 0;
    const ready = balance >= goal.cost && !goal.redeemed;
    return `<article class="goal-card ${featured ? 'featured' : ''} ${goal.redeemed ? 'redeemed' : ''}"><div class="goal-card-top"><span class="goal-tag">${goal.redeemed ? 'GOT IT' : featured ? 'YOUR NEXT WANT' : 'SAVING GOAL'}</span><button type="button" class="goal-feature" data-feature="${esc(goal.id)}" aria-label="${featured ? 'Featured goal' : 'Feature this goal'}">${featured ? '★' : '☆'}</button></div><h4>${esc(goal.name)}</h4>${goal.description ? `<p class="goal-description">${esc(goal.description)}</p>` : ''}<p class="goal-cost">₱${money(goal.cost)}</p>${featured ? `<div class="goal-progress"><span style="width:${progress}%"></span></div><p class="goal-progress-caption">${goal.redeemed ? 'You did it! Add a new goal to keep going.' : ready ? 'You’ve got enough points for this!' : `₱${money(Math.max(0, goal.cost - balance))} to go`}</p>` : ''}<div class="goal-actions"><button type="button" class="goal-claim" data-claim="${esc(goal.id)}" ${ready ? '' : 'disabled'}>${goal.redeemed ? 'Purchased' : ready ? 'I bought it · deduct points' : 'Keep saving'}</button><button type="button" class="goal-delete" data-delete-goal="${esc(goal.id)}" aria-label="Remove ${esc(goal.name)}">×</button></div></article>`;
  };
  const featuredGoal = rewards.find(goal => goal.id === featuredId);
  const progress = featuredGoal.redeemed ? 100 : Math.min(100, balance / featuredGoal.cost * 100);
  $('#goal-list').innerHTML = [...rewards].sort((a, b) => Number(b.id === featuredId) - Number(a.id === featuredId)).map(cardMarkup).join('');
  preview.innerHTML = `<article class="plan-goal-preview ${featuredGoal.redeemed ? 'redeemed' : ''}"><div class="plan-goal-name-row"><h3>${esc(featuredGoal.name)}</h3><span>₱${money(featuredGoal.cost)}</span></div>${featuredGoal.description ? `<p class="goal-description">${esc(featuredGoal.description)}</p>` : ''}<div class="goal-progress"><span style="width:${progress}%"></span></div><p class="goal-progress-caption">${featuredGoal.redeemed ? 'You reached this goal!' : `₱${money(Math.max(0, featuredGoal.cost - balance))} to go · ${Math.round(progress)}%`}</p></article>`;
}

const TROPHIES = [
  { name: 'First Step', rank: 'ROOKIE', points: 10, color: 'rookie' },
  { name: 'Bronze', rank: 'BRONZE', points: 50, color: 'bronze' },
  { name: 'Silver', rank: 'SILVER', points: 150, color: 'silver' },
  { name: 'Gold', rank: 'GOLD', points: 300, color: 'gold' },
  { name: 'Platinum', rank: 'PLATINUM', points: 600, color: 'platinum' },
  { name: 'Diamond', rank: 'DIAMOND', points: 1000, color: 'diamond' },
  { name: 'Epic', rank: 'EPIC', points: 1500, color: 'epic' },
  { name: 'Mythic', rank: 'MYTHIC', points: 2500, color: 'mythic' }
];
function renderTrophies() {
  const lifetime = Math.max(0, Number(store.lifetimePointsEarned) || 0);
  const pointCount = value => Math.round(value).toLocaleString('en-PH');
  $('#lifetime-total').textContent = pointCount(lifetime);
  const nextIndex = TROPHIES.findIndex(trophy => lifetime < trophy.points);
  const next = nextIndex === -1 ? null : TROPHIES[nextIndex];
  const previous = nextIndex <= 0 ? 0 : TROPHIES[nextIndex - 1].points;
  $('#next-trophy').textContent = next ? `${pointCount(next.points - lifetime)} points to ${next.rank}` : 'Top rank reached · keep earning!';
  $('#trophy-track-fill').style.width = next ? `${Math.min(100, (lifetime - previous) / (next.points - previous) * 100)}%` : '100%';
  $('#trophy-grid').innerHTML = TROPHIES.map(trophy => {
    const unlocked = lifetime >= trophy.points;
    return `<article class="trophy-card ${unlocked ? 'unlocked' : 'locked'} ${trophy.color}"><div class="trophy-art">${STAR}</div><span class="trophy-rank">${trophy.rank}</span><h3>${trophy.name}</h3><p>${unlocked ? `Unlocked at ${trophy.points} points` : `Unlock at ${trophy.points} points`}</p><span class="trophy-state">${unlocked ? '✓ UNLOCKED' : '🔒 LOCKED'}</span></article>`;
  }).join('');
}

function renderAssistantMessages() {
  $('#assistant-messages').innerHTML = ui.chat.map(message => `<div class="chat-message ${message.role}"><span>${message.role === 'assistant' ? 'START' : 'YOU'}</span><p>${esc(message.text)}</p></div>`).join('');
  const log = $('#assistant-messages');
  log.scrollTop = log.scrollHeight;
}

function assistantReply(message) {
  const text = message.trim();
  const q = text.toLowerCase();
  const addTask = text.match(/^(?:add|create)\s+(?:a\s+)?task(?:\s*[:\-]\s*|\s+)(.{2,90})$/i);
  if (addTask) {
    const name = addTask[1].trim().replace(/[?.!]+$/, '');
    if (name.length >= 2) {
      const list = store.tasks[today()] || (store.tasks[today()] = []);
      list.push({ id: uid(), name, description: '', priority: false, xp: 10, done: false });
      save(); render();
      return `Added “${name}” to today’s To Do list for 10 points. You can edit it from Plan.`;
    }
  }
  if (/\b(point|points|balance|wallet|money|earned)\b/.test(q)) {
    return `You have ₱${money(availablePoints())} available. You’ve earned ${money(totalXp())} points so far and logged ₱${money(totalSpent())} in spending. Points stay yours once earned; logged spending lowers your balance.`;
  }
  if (/\b(budget|spend|spent|expense|expenses|limit)\b/.test(q)) {
    const month = today().slice(0, 7);
    const spent = roundMoney(store.expenses.filter(expense => expense.date.startsWith(month)).reduce((sum, expense) => sum + expense.amount, 0));
    if (!store.monthlyBudget) return `You’ve logged ₱${money(spent)} in spending this month. Set a monthly limit in Budget to see how much you have left.`;
    const left = roundMoney(store.monthlyBudget - spent);
    return `You’ve spent ₱${money(spent)} of your ₱${money(store.monthlyBudget)} monthly limit. ${left >= 0 ? `That leaves ₱${money(left)}.` : `You’re ₱${money(Math.abs(left))} over your limit.`} Log each purchase in Spending to update your points automatically.`;
  }
  if (/\b(idea|ideas|creative|brainstorm|inspiration)\b/.test(q)) {
    const todayIdeas = store.earnings.filter(entry => entry.type === 'idea' && entry.date === today()).length;
    const remaining = Math.max(0, DAILY_IDEA_LIMIT - todayIdeas);
    return remaining ? `Try this: what small frustration do you notice in your everyday routine, and what could make it easier? Save your idea in Idea Garden for ${IDEA_POINTS} points. You can earn that bonus on ${remaining} more idea${remaining === 1 ? '' : 's'} today.` : `Keep collecting ideas in Idea Garden. You’ve earned today’s ${DAILY_IDEA_LIMIT} idea bonuses; your next idea bonus is available tomorrow.`;
  }
  if (/\b(trophy|trophies|rank|epic|mythic|unlock)\b/.test(q)) {
    const total = Number(store.lifetimePointsEarned) || 0;
    const next = TROPHIES.find(trophy => total < trophy.points);
    return next ? `You’ve earned ${Math.round(total)} lifetime points. Your next rank is ${next.rank}; earn ${Math.ceil(next.points - total)} more points to unlock it. Spending points won’t remove a trophy.` : `You’ve reached the top rank with ${Math.round(total)} lifetime points. Keep earning to grow your balance; your trophies stay unlocked.`;
  }
  if (/\b(goal|goals|saving|save for|want)\b/.test(q)) {
    const goal = store.rewards.find(item => item.id === store.featuredGoalId) || store.rewards[0];
    if (!goal) return 'Add something you want to save for from Plan → Manage goals. I’ll highlight your progress toward the featured goal.';
    const remaining = Math.max(0, roundMoney(goal.cost - Math.max(0, availablePoints())));
    return remaining ? `Your featured goal is “${goal.name}” at ₱${money(goal.cost)}. You need ₱${money(remaining)} more points to reach it.` : `You have enough points for “${goal.name}.” When you buy it, mark it as purchased to log the spending.`;
  }
  if (/\b(task|tasks|plan|today|priority|prioritize|lazy|start)\b/.test(q)) {
    const openTasks = tasksFor(today()).filter(task => !task.done);
    const priority = openTasks.filter(task => task.priority);
    if (!openTasks.length) return 'Your list is clear. Add one small next step from Plan, or use the Ideas tab to capture something you want to try.';
    const first = priority[0] || openTasks[0];
    return `You have ${openTasks.length} unfinished task${openTasks.length === 1 ? '' : 's'} today${priority.length ? `, including ${priority.length} priority` : ''}. A good place to start is “${first.name}.” You can also tell me “add task: …” and I’ll put a 10-point task on today’s list.`;
  }
  if (/\b(social|scroll|screen time)\b/.test(q)) return 'Start the social-media timer from Plan when you begin scrolling. It tracks your selected rate for each full minute; Budget settings control whether that category also reduces points. I can’t see which apps you open.';
  return 'I can help with START only: your daily plan, tasks, earned points, spending, savings goals, ideas, and trophy ranks. Try one of the suggested questions above.';
}

function askStart(message) {
  const text = message.trim();
  if (!text) return;
  ui.chat.push({ role: 'user', text });
  renderAssistantMessages();
  ui.chat.push({ role: 'assistant', text: assistantReply(text) });
  renderAssistantMessages();
}

function renderAvatar() {
  const src = typeof store.avatar === 'string' && store.avatar.startsWith('data:image/') ? store.avatar : '';
  $('#avatar-button').innerHTML = src ? `<img src="${esc(src)}" alt="">` : STAR_BADGE;
}

function render() {
  renderDashboard();
  renderActivities();
  renderXp();
  renderBudget();
  renderSpendingPage();
  renderRewards();
  renderTrophies();
  renderIdeas();
}

/* ---------- actions ---------- */
function toggleTask(date, id, done, anchor) {
  const task = tasksFor(date).find(t => t.id === id);
  if (!task || task.done === done) return;
  task.done = done;
  if (done) {
    task.doneAt = Date.now();
    if (!Number.isFinite(task.completedXp)) task.completedXp = xpOf(task);
    if (!task.everEarned) {
      const now = new Date();
      store.earnings.push({ id: uid(), taskId: String(task.id), type: 'task', name: task.name, amount: task.completedXp, date, createdAt: now.toISOString() });
      store.lifetimePointsEarned = earnedTotal();
      task.everEarned = true;
    }
  } else delete task.doneAt;
  save();
  if (done) celebrate(anchor, Number.isFinite(task.completedXp) ? task.completedXp : xpOf(task));
  render();
}

function celebrate(anchor, xp) {
  if (!anchor) return;
  const phone = $('#phone');
  const a = anchor.getBoundingClientRect();
  const p = phone.getBoundingClientRect();
  const burst = document.createElement('div');
  burst.className = 'burst';
  burst.style.left = `${a.left - p.left + a.width / 2}px`;
  burst.style.top = `${a.top - p.top + a.height / 2}px`;
  burst.innerHTML = `<span class="s s1">${STAR_BADGE}</span><span class="s s2">${STAR_BADGE}</span><span class="s s3">${STAR_BADGE}</span><span class="burst-xp">+${xp} pts</span>`;
  phone.append(burst);
  setTimeout(() => burst.remove(), 1200);
}

/* sheets */
function openSheet(id) {
  closeSheet();
  ui.open = id;
  $('#scrim').classList.add('show');
  const sheet = $(`#${id}`);
  sheet.scrollTop = 0;
  sheet.classList.add('open');
  $('.page-view.active-page').inert = true;
  if (id === 'assistant-sheet') {
    if (!ui.chat.length) ui.chat.push({ role: 'assistant', text: 'Hi! I’m your START guide. Ask about today’s plan, your points, budget, ideas, goals, or trophies.' });
    renderAssistantMessages();
    $('#assistant-input').focus();
  }
}
function closeSheet() {
  if (!ui.open) return;
  $(`#${ui.open}`).classList.remove('open');
  $('#scrim').classList.remove('show');
  $('.page-view.active-page').inert = false;
  ui.open = null;
}
function openActivities() {
  ui.selected = today();
  ui.weekOffset = 0;
  renderActivities();
  openSheet('activities-sheet');
}
function shiftWeek(delta) {
  ui.weekOffset += delta;
  ui.selected = shiftKey(ui.selected, delta * 7);
  renderActivities();
}

/* changename / add modal */
const modal = $('#modal');
let modalCtx = null;
function openModal(ctx) {
  modalCtx = ctx;
  const input = $('#modal-input');
  if (ctx.mode === 'edit') {
    $('#modal-title').textContent = 'Change the task name!';
    input.value = ctx.task.name;
    input.placeholder = ctx.task.name;
    $('#modal-description').value = ctx.task.description || '';
    $('#task-points').value = String(xpOf(ctx.task));
    $('#task-priority').checked = Boolean(ctx.task.priority);
  } else {
    $('#modal-title').textContent = `ADD a task for ${dayWord(ctx.date)}!`;
    input.value = '';
    input.placeholder = ctx.kind === 'priority' ? 'a priority task' : 'something to do';
    $('#modal-description').value = '';
    $('#task-points').value = ctx.kind === 'priority' ? '20' : '10';
    $('#task-priority').checked = ctx.kind === 'priority';
  }
  $('#modal-delete').hidden = ctx.mode !== 'edit';
  modal.showModal();
  input.focus();
  input.select();
}
$('#modal-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#modal-input').value.trim();
  if (!name) { $('#modal-input').focus(); return; }
  if (modalCtx.mode === 'edit') {
    modalCtx.task.name = name;
    modalCtx.task.description = $('#modal-description').value.trim();
    modalCtx.task.xp = Number($('#task-points').value);
    modalCtx.task.priority = $('#task-priority').checked;
  } else {
    const list = store.tasks[modalCtx.date] || (store.tasks[modalCtx.date] = []);
    const priority = $('#task-priority').checked;
    list.push({ id: uid(), name, description: $('#modal-description').value.trim(), priority, xp: Number($('#task-points').value), done: false });
  }
  save();
  modal.close();
  render();
});
$('#modal-cancel').addEventListener('click', () => modal.close());
$('#modal-delete').addEventListener('click', () => {
  if (modalCtx?.mode !== 'edit') return;
  store.tasks[modalCtx.date] = tasksFor(modalCtx.date).filter(t => t.id !== modalCtx.task.id);
  save();
  modal.close();
  render();
});
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });

/* ---------- events ---------- */
const phone = $('#phone');

function activateNav(name) {
  $$('.nav-item').forEach(button => {
    const active = button.dataset.nav === name;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
}

function switchPage(name) {
  closeSheet();
  ui.page = name;
  const pageId = { plan: 'dashboard', budget: 'budget-sheet', spending: 'spending-sheet', ideas: 'ideas-sheet' }[name] || 'dashboard';
  $$('.page-view').forEach(page => {
    const active = page.id === pageId;
    page.classList.toggle('active-page', active);
    page.inert = !active;
    page.setAttribute('aria-hidden', String(!active));
    if (active) page.scrollTop = 0;
  });
  activateNav(name);
  $('#page-title').textContent = ({ plan: 'SUMMARY', budget: 'MY BUDGET', spending: 'SPENDING', ideas: 'IDEA GARDEN' })[name] || 'SUMMARY';
  $('#date-label').textContent = new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase();
  if (name === 'spending') renderSpendingPage();
  if (name === 'ideas') renderIdeas();
}

phone.addEventListener('change', event => {
  const box = event.target.closest('.task input[type="checkbox"]');
  if (!box) return;
  const row = box.closest('.task');
  toggleTask(row.dataset.date, row.dataset.id, box.checked, box.nextElementSibling);
});

phone.addEventListener('click', event => {
  const edit = event.target.closest('[data-edit]');
  if (edit) {
    const row = edit.closest('.task');
    const task = tasksFor(row.dataset.date).find(t => t.id === row.dataset.id);
    if (task) openModal({ mode: 'edit', task, date: row.dataset.date });
    return;
  }
  const add = event.target.closest('[data-add]');
  if (add) { openModal({ mode: 'add', kind: add.dataset.add, date: ui.selected }); return; }
  const day = event.target.closest('[data-day]');
  if (day) { ui.selected = day.dataset.day; renderActivities(); return; }
  if (event.target.closest('[data-open-activities]')) openActivities();
});

$('#start-button').addEventListener('click', () => {
  const start = $('#start-screen');
  store.hasStarted = true;
  save();
  start.classList.add('leaving');
  setTimeout(() => start.classList.add('gone'), 450);
});
$('#xp-card').addEventListener('click', () => openSheet('xp-sheet'));
$('#quick-add-task').addEventListener('click', () => openModal({ mode: 'add', kind: 'todo', date: today() }));
$('#progress-tile').addEventListener('click', openActivities);
$('#reward-tile').addEventListener('click', () => openSheet('reward-sheet'));
$('#assistant-open').addEventListener('click', () => openSheet('assistant-sheet'));
$('#idea-quick-add').addEventListener('click', () => { switchPage('ideas'); $('#idea-title').focus(); });
$('#goals-open').addEventListener('click', () => openSheet('goals-sheet'));
$('#scrim').addEventListener('click', closeSheet);
$('#week-note').addEventListener('click', () => { ui.weekOffset = 0; ui.selected = today(); renderActivities(); });
$('#prev-week').addEventListener('click', () => shiftWeek(-1));
$('#next-week').addEventListener('click', () => shiftWeek(1));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.open) closeSheet(); });

$$('.nav-item').forEach(button => button.addEventListener('click', () => {
  switchPage(button.dataset.nav);
}));

$('#idea-form').addEventListener('submit', async event => {
  event.preventDefault();
  const title = $('#idea-title').value.trim();
  const description = $('#idea-description').value.trim();
  if (!title) { $('#idea-title').focus(); return; }
  const imageFile = $('#idea-image').files[0];
  const saveButton = event.submitter || $('button[type="submit"]', event.target);
  if (saveButton) saveButton.disabled = true;
  let image = '';
  if (imageFile) {
    try { image = await compressIdeaImage(imageFile); }
    catch { $('#idea-image-message').textContent = 'That photo could not be added. Try a different image.'; if (saveButton) saveButton.disabled = false; return; }
  }
  if (saveButton) saveButton.disabled = false;
  const date = today();
  const rewardedToday = store.earnings.filter(entry => entry.type === 'idea' && entry.date === date).length;
  const awarded = rewardedToday < DAILY_IDEA_LIMIT;
  const createdAt = new Date().toISOString();
  const idea = { id: uid(), title, description, image, date, createdAt, awarded };
  store.ideas.push(idea);
  if (awarded) {
    store.earnings.push({ id: uid(), taskId: '', type: 'idea', name: `Idea: ${title}`, amount: IDEA_POINTS, date, createdAt });
    store.lifetimePointsEarned = earnedTotal();
  }
  save(); event.target.reset(); $('#idea-image-preview').hidden = true; $('#idea-image-preview').removeAttribute('src'); $('#idea-image-message').textContent = ''; render(); $('#idea-title').focus();
});
function compressIdeaImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) { reject(new Error('Image compression unavailable')); return; }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.68));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
$('#idea-image').addEventListener('change', event => {
  const file = event.target.files[0];
  const preview = $('#idea-image-preview');
  $('#idea-image-message').textContent = '';
  if (!file) { preview.hidden = true; preview.removeAttribute('src'); return; }
  const reader = new FileReader();
  reader.onload = () => { preview.src = String(reader.result); preview.hidden = false; };
  reader.readAsDataURL(file);
});
$('#idea-list').addEventListener('click', event => {
  const remove = event.target.closest('[data-delete-idea]');
  if (!remove) return;
  store.ideas = store.ideas.filter(idea => idea.id !== remove.dataset.deleteIdea);
  save(); renderIdeas();
});

$('#assistant-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#assistant-input');
  const message = input.value.trim();
  if (!message) return;
  input.value = '';
  askStart(message);
  input.focus();
});
$('.chat-prompts').addEventListener('click', event => {
  const prompt = event.target.closest('[data-prompt]');
  if (prompt) askStart(prompt.dataset.prompt);
});

$('#budget-limit-form').addEventListener('submit', event => {
  event.preventDefault();
  const amount = roundMoney(Number($('#month-limit').value));
  if (!Number.isFinite(amount) || amount <= 0) return;
  store.monthlyBudget = amount;
  save(); render();
});
$('#category-breakdown').addEventListener('change', event => {
  const budgetInput = event.target.closest('[data-category-budget]');
  const deductionToggle = event.target.closest('[data-deduct-category]');
  if (budgetInput) {
    const amount = roundMoney(Number(budgetInput.value));
    store.categoryBudgets[budgetInput.dataset.categoryBudget] = Number.isFinite(amount) && amount > 0 ? amount : 0;
  }
  if (deductionToggle) store.pointDeductionByCategory[deductionToggle.dataset.deductCategory] = deductionToggle.checked;
  if (budgetInput || deductionToggle) { save(); render(); }
});

$('#spend-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#spend-name').value.trim();
  const amount = roundMoney(Number($('#spend-amount').value));
  if (!name || !Number.isFinite(amount) || amount <= 0) return;
  const purchasedAt = new Date($('#spend-datetime').value);
  if (!Number.isFinite(purchasedAt.getTime())) { $('#spend-datetime').focus(); return; }
  const date = keyOf(purchasedAt);
  const category = $('#spend-category').value;
  store.expenses.push({ id: uid(), name, category, paymentMethod: $('#spend-method').value, amount, deductPoints: store.pointDeductionByCategory[category] !== false, date, createdAt: purchasedAt.toISOString() });
  ui.spendingMonth = date.slice(0, 7);
  ui.spendingDate = date;
  save(); event.target.reset(); render(); $('#spend-name').focus();
});

$('#spend-calendar').addEventListener('click', event => {
  const day = event.target.closest('[data-spend-date]');
  if (!day) return;
  ui.spendingDate = ui.spendingDate === day.dataset.spendDate ? null : day.dataset.spendDate;
  renderSpendingCalendar(); renderSpendingList();
});
$('#clear-spend-date').addEventListener('click', () => { ui.spendingDate = null; renderSpendingCalendar(); renderSpendingList(); });
function moveSpendingMonth(delta) {
  const [year, month] = ui.spendingMonth.split('-').map(Number);
  const next = new Date(year, month - 1 + delta, 1, 12);
  ui.spendingMonth = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
  ui.spendingDate = null;
  renderSpendingCalendar();
  renderSpendingList();
}
$('#spend-month-prev').addEventListener('click', () => moveSpendingMonth(-1));
$('#spend-month-next').addEventListener('click', () => moveSpendingMonth(1));

$('#spending-list').addEventListener('click', event => {
  const button = event.target.closest('[data-undo]');
  if (!button) return;
  const undone = store.expenses.find(expense => expense.id === button.dataset.undo);
  if (undone?.rewardId) {
    const reward = store.rewards.find(item => item.id === undone.rewardId);
    if (reward) reward.redeemed = false;
  }
  store.expenses = store.expenses.filter(expense => expense.id !== button.dataset.undo);
  save(); render();
});

$('#social-rate').addEventListener('change', event => {
  store.socialRate = Number(event.target.value);
  save();
});
$('#session-toggle').addEventListener('click', () => {
  if (store.socialSession) {
    chargeSocialSession();
    store.socialSession = null;
  } else {
    store.socialSession = { startedAt: Date.now(), chargedMinutes: 0, rate: store.socialRate };
  }
  save(); render();
});

$('#reward-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#reward-name').value.trim();
  const cost = roundMoney(Number($('#reward-cost').value));
  if (!name || !Number.isFinite(cost) || cost <= 0) return;
  const description = $('#reward-description').value.trim();
  store.rewards.push({ id: uid(), name, description, cost, redeemed: false });
  save(); event.target.reset(); renderRewards(); $('#reward-name').focus();
});
$('#goal-list').addEventListener('click', event => {
  const feature = event.target.closest('[data-feature]');
  if (feature) { store.featuredGoalId = feature.dataset.feature; save(); renderRewards(); return; }
  const claim = event.target.closest('[data-claim]');
  if (claim) {
    const reward = store.rewards.find(item => item.id === claim.dataset.claim);
    if (!reward || reward.redeemed || availablePoints() < reward.cost) return;
    reward.redeemed = true;
    const now = new Date();
    store.expenses.push({ id: uid(), name: `Reward: ${reward.name}`, category: 'Want', paymentMethod: 'Points', amount: reward.cost, deductPoints: store.pointDeductionByCategory.Want !== false, rewardId: reward.id, date: today(), createdAt: now.toISOString() });
    save(); render();
    return;
  }
  const remove = event.target.closest('[data-delete-goal]');
  if (remove) {
    store.rewards = store.rewards.filter(item => item.id !== remove.dataset.deleteGoal);
    if (store.featuredGoalId === remove.dataset.deleteGoal) store.featuredGoalId = store.rewards[0]?.id;
    save(); renderRewards();
  }
});

$$('.sheet-close').forEach(button => button.addEventListener('click', closeSheet));
$('#modal-close').addEventListener('click', () => modal.close());
$$('[data-jump]').forEach(button => button.addEventListener('click', () => {
  const target = document.querySelector(`#${button.dataset.jump}`);
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}));
$('#spend-filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  ui.spendFilter = button.dataset.filter;
  store.spendFilter = ui.spendFilter;
  save(); renderSpendingList();
});

/* swipe the week row left/right to change weeks */
let weekStartX = null;
$('#week').addEventListener('pointerdown', event => { weekStartX = event.clientX; });
$('#week').addEventListener('pointerup', event => {
  if (weekStartX === null) return;
  const dx = event.clientX - weekStartX;
  weekStartX = null;
  if (Math.abs(dx) < 45) return;
  shiftWeek(dx < 0 ? 1 : -1);
});

/* swipe a sheet down to close it */
$$('.sheet').forEach(sheet => {
  let startY = null, dy = 0;
  sheet.addEventListener('touchstart', event => { startY = sheet.scrollTop <= 0 ? event.touches[0].clientY : null; dy = 0; }, { passive: true });
  sheet.addEventListener('touchmove', event => {
    if (startY === null) return;
    dy = Math.max(0, event.touches[0].clientY - startY);
    if (dy > 0) { sheet.classList.add('dragging'); sheet.style.transform = `translateY(${dy}px)`; }
  }, { passive: true });
  sheet.addEventListener('touchend', () => {
    if (startY === null) return;
    sheet.classList.remove('dragging');
    sheet.style.transform = '';
    if (dy > 90) closeSheet();
    startY = null;
  });
});

/* avatar photo */
$('#avatar-button').addEventListener('click', () => $('#avatar-input').click());
$('#avatar-input').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const side = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 160;
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
    URL.revokeObjectURL(url);
    store.avatar = canvas.toDataURL('image/jpeg', 0.85);
    try { save(); } catch { delete store.avatar; }
    renderAvatar();
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
});

/* stars */
$$('[data-star]').forEach(el => { el.innerHTML = STAR; });

/* refresh when coming back to the app (e.g. the next day) */
let lastDay = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  chargeSocialSession();
  if (today() !== lastDay) { lastDay = today(); ui.selected = today(); ui.weekOffset = 0; }
  render();
});
window.addEventListener('pagehide', () => {
  if (!store.socialSession) return;
  chargeSocialSession();
  store.socialSession = null;
  save();
});

setInterval(() => {
  if (!store.socialSession) return;
  const charged = chargeSocialSession();
  renderSession();
  if (charged) {
    renderBalanceLabels();
    renderBudgetSummary();
    renderXp();
    renderSpendingCalendar();
    renderSpendingList();
    renderRewards();
  }
}, 10000);

renderAvatar();
if (store.hasStarted) $('#start-screen').classList.add('gone');
activateNav('plan');
render();
