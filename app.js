(() => {
  'use strict';

  const STORAGE_KEY = 'focusboard_v1';

  const el = {
    themeToggle: document.getElementById('themeToggle'),
    themeLabel: document.getElementById('themeLabel'),
    exportBtn: document.getElementById('exportBtn'),
    importInput: document.getElementById('importInput'),
    sampleBtn: document.getElementById('sampleBtn'),
    statTodo: document.getElementById('statTodo'),
    statDoing: document.getElementById('statDoing'),
    statDone: document.getElementById('statDone'),
    statDue: document.getElementById('statDue'),
    formTitle: document.getElementById('formTitle'),
    taskForm: document.getElementById('taskForm'),
    taskTitle: document.getElementById('taskTitle'),
    taskProject: document.getElementById('taskProject'),
    projectSuggestions: document.getElementById('projectSuggestions'),
    taskPriority: document.getElementById('taskPriority'),
    taskDue: document.getElementById('taskDue'),
    taskStatus: document.getElementById('taskStatus'),
    taskNotes: document.getElementById('taskNotes'),
    saveTaskBtn: document.getElementById('saveTaskBtn'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    formError: document.getElementById('formError'),
    boardViewBtn: document.getElementById('boardViewBtn'),
    listViewBtn: document.getElementById('listViewBtn'),
    boardView: document.getElementById('boardView'),
    listView: document.getElementById('listView'),
    filterSearch: document.getElementById('filterSearch'),
    filterProject: document.getElementById('filterProject'),
    filterPriority: document.getElementById('filterPriority'),
    filterSort: document.getElementById('filterSort'),
    colTodo: document.getElementById('colTodo'),
    colDoing: document.getElementById('colDoing'),
    colDone: document.getElementById('colDone'),
    countTodo: document.getElementById('countTodo'),
    countDoing: document.getElementById('countDoing'),
    countDone: document.getElementById('countDone'),
    taskTableBody: document.getElementById('taskTableBody'),
    tasksSub: document.getElementById('tasksSub'),
    projectList: document.getElementById('projectList'),
    scratchpad: document.getElementById('scratchpad'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerStatus: document.getElementById('timerStatus'),
    timerStartBtn: document.getElementById('timerStartBtn'),
    timerResetBtn: document.getElementById('timerResetBtn'),
    timerModes: Array.from(document.querySelectorAll('.timer-mode'))
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  const saved = loadState();
  const state = {
    theme: saved && saved.theme === 'light' ? 'light' : 'dark',
    tasks: Array.isArray(saved && saved.tasks) ? saved.tasks.filter(validTask) : [],
    view: saved && saved.view === 'list' ? 'list' : 'board',
    scratchpad: saved && typeof saved.scratchpad === 'string' ? saved.scratchpad : '',
    editingId: null,
    timer: {
      modeMinutes: 25,
      remainingSeconds: 25 * 60,
      running: false,
      intervalId: null
    }
  };

  function validTask(t) {
    return t && typeof t.id === 'string' && typeof t.title === 'string' &&
      ['todo','doing','done'].includes(t.status) &&
      ['low','medium','high'].includes(t.priority);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        tasks: state.tasks,
        view: state.view,
        scratchpad: state.scratchpad
      }));
    } catch (e) {}
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
    const [y,m,d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function isDueSoon(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
    const today = new Date(); today.setHours(0,0,0,0);
    const [y,m,d] = iso.split('-').map(Number);
    const due = new Date(y, m - 1, d);
    const diff = (due - today) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
  }

  function isOverdue(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
    const today = new Date(); today.setHours(0,0,0,0);
    const [y,m,d] = iso.split('-').map(Number);
    const due = new Date(y, m - 1, d);
    return due < today;
  }

  // ---------- Theme ----------
  function renderTheme() {
    document.body.classList.toggle('theme-light', state.theme === 'light');
    const isLight = state.theme === 'light';
    el.themeToggle.setAttribute('aria-pressed', String(isLight));
    el.themeLabel.textContent = isLight ? 'Dark mode' : 'Light mode';
  }

  // ---------- Tasks ----------
  function clearForm() {
    state.editingId = null;
    el.taskForm.reset();
    el.taskPriority.value = 'medium';
    el.taskStatus.value = 'todo';
    el.formError.textContent = '';
    el.formTitle.textContent = 'Add task';
    el.saveTaskBtn.textContent = 'Add task';
    el.cancelEditBtn.style.display = 'none';
  }

  function startEdit(id) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    state.editingId = id;
    el.taskTitle.value = t.title;
    el.taskProject.value = t.project || '';
    el.taskPriority.value = t.priority;
    el.taskDue.value = t.dueDate || '';
    el.taskStatus.value = t.status;
    el.taskNotes.value = t.notes || '';
    el.formError.textContent = '';
    el.formTitle.textContent = 'Edit task';
    el.saveTaskBtn.textContent = 'Save changes';
    el.cancelEditBtn.style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    el.taskTitle.focus();
  }

  function handleSubmit(e) {
    e.preventDefault();
    el.formError.textContent = '';

    const title = el.taskTitle.value.trim();
    const project = el.taskProject.value.trim();
    const priority = el.taskPriority.value;
    const dueDate = el.taskDue.value;
    const status = el.taskStatus.value;
    const notes = el.taskNotes.value.trim();

    if (!title) { el.formError.textContent = 'Enter a task name.'; return; }

    if (state.editingId) {
      const t = state.tasks.find(x => x.id === state.editingId);
      if (t) {
        t.title = title;
        t.project = project;
        t.priority = priority;
        t.dueDate = dueDate;
        t.status = status;
        t.notes = notes;
        t.updatedAt = Date.now();
      }
    } else {
      state.tasks.push({
        id: uid(),
        title,
        project,
        priority,
        dueDate,
        status,
        notes,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    }

    saveState();
    clearForm();
    render();
  }

  function deleteTask(id) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    if (!window.confirm('Delete "' + t.title + '"?')) return;
    state.tasks = state.tasks.filter(x => x.id !== id);
    if (state.editingId === id) clearForm();
    saveState();
    render();
  }

  function moveTask(id, status) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    t.status = status;
    t.updatedAt = Date.now();
    saveState();
    render();
  }

  // ---------- Filters / sort ----------
  function getFilteredTasks() {
    const q = el.filterSearch.value.trim().toLowerCase();
    const project = el.filterProject.value;
    const priority = el.filterPriority.value;
    const sort = el.filterSort.value;

    let items = state.tasks.filter(t => {
      if (q) {
        const hay = (t.title + ' ' + (t.project || '') + ' ' + (t.notes || '')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (project !== 'all' && (t.project || '') !== project) return false;
      if (priority !== 'all' && t.priority !== priority) return false;
      return true;
    });

    items.sort((a, b) => {
      if (sort === 'due') {
        if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (sort === 'priority') {
        const rank = { high: 0, medium: 1, low: 2 };
        if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
        return b.createdAt - a.createdAt;
      }
      return b.createdAt - a.createdAt;
    });

    return items;
  }

  // ---------- Render ----------
  function render() {
    const filtered = getFilteredTasks();
    renderStats();
    renderProjectOptions();
    renderProjectList();
    renderTasksSub(filtered.length);
    renderBoard(filtered);
    renderList(filtered);
    renderView();
  }

  function renderStats() {
    const todo = state.tasks.filter(t => t.status === 'todo').length;
    const doing = state.tasks.filter(t => t.status === 'doing').length;
    const done = state.tasks.filter(t => t.status === 'done').length;
    const dueSoon = state.tasks.filter(t => t.status !== 'done' && (isDueSoon(t.dueDate) || isOverdue(t.dueDate))).length;
    el.statTodo.textContent = String(todo);
    el.statDoing.textContent = String(doing);
    el.statDone.textContent = String(done);
    el.statDue.textContent = String(dueSoon);
  }

  function getProjects() {
    return Array.from(new Set(state.tasks.map(t => (t.project || '').trim()).filter(Boolean))).sort((a,b) => a.localeCompare(b));
  }

  function renderProjectOptions() {
    const projects = getProjects();
    const current = el.filterProject.value || 'all';
    el.filterProject.innerHTML = '<option value="all">All projects</option>' +
      projects.map(p => '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>').join('');
    if ([...el.filterProject.options].some(o => o.value === current)) el.filterProject.value = current;

    el.projectSuggestions.innerHTML = projects.map(p => '<option value="' + escapeHtml(p) + '"></option>').join('');
  }

  function renderProjectList() {
    const projects = getProjects();
    if (projects.length === 0) {
      el.projectList.innerHTML = '<p class="muted-note">Projects will appear here when you add them to tasks.</p>';
      return;
    }
    el.projectList.innerHTML = projects.map(p => {
      const count = state.tasks.filter(t => (t.project || '') === p && t.status !== 'done').length;
      const total = state.tasks.filter(t => (t.project || '') === p).length;
      return '<div class="project-row">' +
        '<span class="project-name">' + escapeHtml(p) + '</span>' +
        '<span class="project-count">' + count + ' open / ' + total + ' total</span>' +
      '</div>';
    }).join('');
  }

  function renderTasksSub(count) {
    const total = state.tasks.length;
    if (total === 0) el.tasksSub.textContent = 'No tasks yet.';
    else if (count === total) el.tasksSub.textContent = total + ' task' + (total === 1 ? '' : 's') + '.';
    else el.tasksSub.textContent = 'Showing ' + count + ' of ' + total + ' tasks.';
  }

  function renderView() {
    const isBoard = state.view === 'board';
    el.boardView.style.display = isBoard ? '' : 'none';
    el.listView.style.display = isBoard ? 'none' : '';
    el.boardViewBtn.classList.toggle('active', isBoard);
    el.listViewBtn.classList.toggle('active', !isBoard);
    el.boardViewBtn.setAttribute('aria-pressed', String(isBoard));
    el.listViewBtn.setAttribute('aria-pressed', String(!isBoard));
  }

  function renderBoard(tasks) {
    const cols = {
      todo: tasks.filter(t => t.status === 'todo'),
      doing: tasks.filter(t => t.status === 'doing'),
      done: tasks.filter(t => t.status === 'done')
    };

    el.countTodo.textContent = String(cols.todo.length);
    el.countDoing.textContent = String(cols.doing.length);
    el.countDone.textContent = String(cols.done.length);

    el.colTodo.innerHTML = cols.todo.length ? cols.todo.map(taskCard).join('') : '<p class="empty-col">No tasks here.</p>';
    el.colDoing.innerHTML = cols.doing.length ? cols.doing.map(taskCard).join('') : '<p class="empty-col">No tasks here.</p>';
    el.colDone.innerHTML = cols.done.length ? cols.done.map(taskCard).join('') : '<p class="empty-col">Nothing finished yet.</p>';

    bindTaskActions(el.boardView);
  }

  function taskCard(t) {
    const due = t.dueDate ? formatDate(t.dueDate) : '';
    const overdue = t.status !== 'done' && isOverdue(t.dueDate);
    const soon = t.status !== 'done' && isDueSoon(t.dueDate);
    const dueLabel = due ? (overdue ? 'Overdue: ' + due : (soon ? 'Due soon: ' + due : 'Due ' + due)) : '';

    const metaParts = [];
    if (t.project) metaParts.push('<span>' + escapeHtml(t.project) + '</span>');
    if (dueLabel) metaParts.push('<span>' + escapeHtml(dueLabel) + '</span>');

    const moveButtons = [];
    if (t.status !== 'todo') moveButtons.push('<button type="button" class="card-btn" data-move="' + t.id + '" data-status="todo">To do</button>');
    if (t.status !== 'doing') moveButtons.push('<button type="button" class="card-btn" data-move="' + t.id + '" data-status="doing">In progress</button>');
    if (t.status !== 'done') moveButtons.push('<button type="button" class="card-btn" data-move="' + t.id + '" data-status="done">Done</button>');

    return '<article class="task-card">' +
      '<div class="task-card-top">' +
        '<p class="task-title">' + escapeHtml(t.title) + '</p>' +
        '<span class="task-priority ' + t.priority + '">' + escapeHtml(t.priority) + '</span>' +
      '</div>' +
      (metaParts.length ? '<div class="task-meta">' + metaParts.join('') + '</div>' : '') +
      (t.notes ? '<p class="task-notes">' + escapeHtml(t.notes) + '</p>' : '') +
      '<div class="task-actions">' +
        moveButtons.join('') +
        '<button type="button" class="card-btn" data-edit="' + t.id + '">Edit</button>' +
        '<button type="button" class="card-btn delete" data-delete="' + t.id + '">Delete</button>' +
      '</div>' +
    '</article>';
  }

  function renderList(tasks) {
    if (tasks.length === 0) {
      el.taskTableBody.innerHTML = '<tr class="empty-row"><td colspan="6">No tasks match this view.</td></tr>';
      return;
    }
    el.taskTableBody.innerHTML = tasks.map(t => {
      return '<tr>' +
        '<td>' + escapeHtml(t.title) + (t.notes ? '<span class="desc-note">' + escapeHtml(t.notes) + '</span>' : '') + '</td>' +
        '<td>' + escapeHtml(t.project || '—') + '</td>' +
        '<td>' + escapeHtml(t.priority) + '</td>' +
        '<td>' + escapeHtml(t.dueDate ? formatDate(t.dueDate) : '—') + '</td>' +
        '<td><span class="status-pill">' + escapeHtml(statusLabel(t.status)) + '</span></td>' +
        '<td><div class="row-actions">' +
          '<button type="button" class="table-btn" data-edit="' + t.id + '">Edit</button>' +
          '<button type="button" class="table-btn delete" data-delete="' + t.id + '">Delete</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
    bindTaskActions(el.listView);
  }

  function statusLabel(status) {
    if (status === 'doing') return 'In progress';
    if (status === 'done') return 'Done';
    return 'To do';
  }

  function bindTaskActions(container) {
    container.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => startEdit(btn.getAttribute('data-edit')));
    });
    container.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', () => deleteTask(btn.getAttribute('data-delete')));
    });
    container.querySelectorAll('[data-move]').forEach(btn => {
      btn.addEventListener('click', () => moveTask(btn.getAttribute('data-move'), btn.getAttribute('data-status')));
    });
  }

  // ---------- Export/import/sample ----------
  function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      tasks: state.tasks,
      scratchpad: state.scratchpad
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'focusboard.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function importJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const data = JSON.parse(text);
      const tasks = Array.isArray(data.tasks) ? data.tasks.filter(validTask) : [];
      if (tasks.length === 0 && !data.scratchpad) {
        window.alert('No valid FocusBoard data found in that file.');
        return;
      }
      if (state.tasks.length > 0 && !window.confirm('Replace your current board with the imported data?')) return;
      state.tasks = tasks;
      state.scratchpad = typeof data.scratchpad === 'string' ? data.scratchpad : '';
      el.scratchpad.value = state.scratchpad;
      saveState();
      render();
    } catch (err) {
      window.alert('Could not import that JSON file.');
    } finally {
      event.target.value = '';
    }
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  function loadSample() {
    if (state.tasks.length > 0 && !window.confirm('Replace current tasks with sample data?')) return;
    const today = new Date();
    const iso = (offset) => {
      const d = new Date(today);
      d.setDate(d.getDate() + offset);
      const pad = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    };
    state.tasks = [
      { id: uid(), title: 'Plan study schedule', project: 'School', priority: 'high', dueDate: iso(1), status: 'todo', notes: 'Block out exam review sessions.', createdAt: 1, updatedAt: 1 },
      { id: uid(), title: 'Read chapter 4', project: 'School', priority: 'medium', dueDate: iso(2), status: 'doing', notes: '', createdAt: 2, updatedAt: 2 },
      { id: uid(), title: 'Send project update email', project: 'Work', priority: 'medium', dueDate: iso(0), status: 'todo', notes: 'Include timeline and next steps.', createdAt: 3, updatedAt: 3 },
      { id: uid(), title: 'Gym session', project: 'Personal', priority: 'low', dueDate: iso(3), status: 'todo', notes: '', createdAt: 4, updatedAt: 4 },
      { id: uid(), title: 'Buy groceries', project: 'Personal', priority: 'low', dueDate: iso(-1), status: 'done', notes: '', createdAt: 5, updatedAt: 5 }
    ];
    state.scratchpad = 'Ideas:\n- Break big tasks into smaller steps\n- Start with the hardest thing first';
    el.scratchpad.value = state.scratchpad;
    saveState();
    render();
  }

  // ---------- Timer ----------
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderTimer() {
    el.timerDisplay.textContent = formatTime(state.timer.remainingSeconds);
    el.timerStartBtn.textContent = state.timer.running ? 'Pause' : 'Start';
  }

  function setTimerMode(minutes) {
    stopTimer();
    state.timer.modeMinutes = minutes;
    state.timer.remainingSeconds = minutes * 60;
    el.timerStatus.textContent = 'Ready when you are.';
    el.timerModes.forEach(btn => {
      const m = Number(btn.getAttribute('data-minutes'));
      btn.classList.toggle('active', m === minutes);
    });
    renderTimer();
  }

  function tickTimer() {
    if (state.timer.remainingSeconds > 0) {
      state.timer.remainingSeconds -= 1;
      renderTimer();
      if (state.timer.remainingSeconds === 0) {
        stopTimer();
        el.timerStatus.textContent = 'Time’s up. Take a break or start another round.';
      }
    }
  }

  function startTimer() {
    if (state.timer.running) {
      stopTimer();
      el.timerStatus.textContent = 'Paused.';
      return;
    }
    if (state.timer.remainingSeconds <= 0) {
      state.timer.remainingSeconds = state.timer.modeMinutes * 60;
    }
    state.timer.running = true;
    el.timerStatus.textContent = 'Focus time is running.';
    renderTimer();
    state.timer.intervalId = window.setInterval(tickTimer, 1000);
  }

  function stopTimer() {
    state.timer.running = false;
    if (state.timer.intervalId) {
      window.clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
    renderTimer();
  }

  function resetTimer() {
    stopTimer();
    state.timer.remainingSeconds = state.timer.modeMinutes * 60;
    el.timerStatus.textContent = 'Ready when you are.';
    renderTimer();
  }

  // ---------- Events ----------
  function bindEvents() {
    el.themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      renderTheme();
      saveState();
    });

    el.taskForm.addEventListener('submit', handleSubmit);
    el.cancelEditBtn.addEventListener('click', clearForm);

    el.boardViewBtn.addEventListener('click', () => { state.view = 'board'; saveState(); renderView(); });
    el.listViewBtn.addEventListener('click', () => { state.view = 'list'; saveState(); renderView(); });

    [el.filterSearch, el.filterProject, el.filterPriority, el.filterSort].forEach(c => {
      c.addEventListener('input', render);
      c.addEventListener('change', render);
    });

    el.exportBtn.addEventListener('click', exportJson);
    el.importInput.addEventListener('change', importJson);
    el.sampleBtn.addEventListener('click', loadSample);

    el.scratchpad.addEventListener('input', () => {
      state.scratchpad = el.scratchpad.value;
      saveState();
    });

    el.timerModes.forEach(btn => {
      btn.addEventListener('click', () => setTimerMode(Number(btn.getAttribute('data-minutes'))));
    });
    el.timerStartBtn.addEventListener('click', startTimer);
    el.timerResetBtn.addEventListener('click', resetTimer);
  }

  function init() {
    el.scratchpad.value = state.scratchpad;
    renderTheme();
    bindEvents();
    render();
    renderTimer();
    registerServiceWorker();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
