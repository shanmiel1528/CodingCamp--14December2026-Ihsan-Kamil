/* ==========================================================
   Life Dashboard - vanilla JavaScript, no frameworks.
   Sections: storage helpers, theme, greeting, focus timer,
   tasks, quick links.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Storage helpers ---------- */

  var KEYS = {
    tasks: 'lifeDashboard.tasks',
    links: 'lifeDashboard.links',
    name: 'lifeDashboard.name',
    theme: 'lifeDashboard.theme',
    duration: 'lifeDashboard.duration',
    sort: 'lifeDashboard.sort'
  };

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage full or blocked: the app keeps working in memory */
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k === 'class') node.className = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /* ---------- Theme (light / dark) ---------- */

  var themeToggle = $('theme-toggle');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  }

  var savedTheme = load(KEYS.theme, null);
  if (!savedTheme) {
    savedTheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark' : 'light';
  }
  applyTheme(savedTheme);

  themeToggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    save(KEYS.theme, next);
  });

  /* ---------- Greeting: time, date, name ---------- */

  var clockEl = $('clock');
  var dateEl = $('date');
  var greetingEl = $('greeting');
  var nameForm = $('name-form');
  var nameInput = $('name-input');
  var userName = load(KEYS.name, '');
  nameInput.value = userName;

  function greetingForHour(hour) {
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 17) return 'Good Afternoon';
    if (hour >= 17 && hour < 22) return 'Good Evening';
    return 'Good Night';
  }

  function updateClock() {
    var now = new Date();
    clockEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    dateEl.textContent = now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    var text = greetingForHour(now.getHours());
    greetingEl.textContent = userName ? text + ', ' + userName : text;
  }

  nameForm.addEventListener('submit', function (e) {
    e.preventDefault();
    userName = nameInput.value.trim();
    save(KEYS.name, userName);
    updateClock();
  });

  updateClock();
  setInterval(updateClock, 1000);

  /* ---------- Focus timer ---------- */

  var timerCard = document.querySelector('.timer');
  var timerDisplay = $('timer-display');
  var timerStatus = $('timer-status');
  var startBtn = $('timer-start');
  var stopBtn = $('timer-stop');
  var resetBtn = $('timer-reset');
  var durationForm = $('duration-form');
  var durationInput = $('duration-input');
  var durationSetBtn = $('duration-set');
  var originalTitle = document.title;

  var durationMinutes = parseInt(load(KEYS.duration, 25), 10);
  if (!(durationMinutes >= 1 && durationMinutes <= 180)) durationMinutes = 25;

  var remaining = durationMinutes * 60; // seconds
  var endTime = 0;
  var tickId = null;

  function formatTime(totalSeconds) {
    return pad(Math.floor(totalSeconds / 60)) + ':' + pad(totalSeconds % 60);
  }

  function renderTimer() {
    timerDisplay.textContent = formatTime(remaining);
    document.title = tickId !== null ? formatTime(remaining) + ' - Focus' : originalTitle;
  }

  function setRunningUI(running) {
    timerCard.classList.toggle('is-running', running);
    startBtn.disabled = running;
    durationInput.disabled = running;
    durationSetBtn.disabled = running;
  }

  function tick() {
    remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    if (remaining === 0) {
      clearInterval(tickId);
      tickId = null;
      setRunningUI(false);
      timerStatus.textContent = "Time's up! Take a short break.";
    }
    renderTimer();
  }

  function startTimer() {
    if (tickId !== null) return;
    if (remaining === 0) remaining = durationMinutes * 60;
    endTime = Date.now() + remaining * 1000;
    tickId = setInterval(tick, 250);
    timerStatus.textContent = 'Focus session running.';
    setRunningUI(true);
    renderTimer();
  }

  function stopTimer() {
    if (tickId === null) return;
    clearInterval(tickId);
    tickId = null;
    remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    timerStatus.textContent = 'Paused.';
    setRunningUI(false);
    renderTimer();
  }

  function resetTimer() {
    if (tickId !== null) {
      clearInterval(tickId);
      tickId = null;
    }
    remaining = durationMinutes * 60;
    timerStatus.textContent = '';
    setRunningUI(false);
    renderTimer();
  }

  startBtn.addEventListener('click', startTimer);
  stopBtn.addEventListener('click', stopTimer);
  resetBtn.addEventListener('click', resetTimer);

  durationForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = Number(durationInput.value);
    if (!Number.isInteger(value) || value < 1 || value > 180) {
      timerStatus.textContent = 'Enter a whole number between 1 and 180.';
      return;
    }
    durationMinutes = value;
    save(KEYS.duration, value);
    resetTimer();
    timerStatus.textContent = 'Session length set to ' + value + ' minutes.';
  });

  durationInput.value = durationMinutes;
  renderTimer();

  /* ---------- Tasks ---------- */

  var taskForm = $('task-form');
  var taskInput = $('task-input');
  var taskMessage = $('task-message');
  var taskList = $('task-list');
  var taskEmpty = $('task-empty');
  var sortSelect = $('sort-select');

  var tasks = load(KEYS.tasks, []);
  if (!Array.isArray(tasks)) tasks = [];
  var sortMode = load(KEYS.sort, 'newest');
  var editingId = null;

  sortSelect.value = sortMode;
  if (sortSelect.value !== sortMode) {
    sortMode = 'newest';
    sortSelect.value = sortMode;
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function isDuplicate(text, ignoreId) {
    var wanted = text.trim().toLowerCase();
    return tasks.some(function (t) {
      return t.id !== ignoreId && t.text.trim().toLowerCase() === wanted;
    });
  }

  function sortedTasks() {
    var list = tasks.slice(); // stored oldest first
    switch (sortMode) {
      case 'oldest':
        return list;
      case 'az':
        return list.sort(function (a, b) {
          return a.text.localeCompare(b.text, undefined, { sensitivity: 'base' });
        });
      case 'za':
        return list.sort(function (a, b) {
          return b.text.localeCompare(a.text, undefined, { sensitivity: 'base' });
        });
      case 'pending':
        return list.reverse().sort(function (a, b) {
          return Number(a.done) - Number(b.done);
        });
      default:
        return list.reverse();
    }
  }

  function saveTasks() {
    save(KEYS.tasks, tasks);
  }

  function renderTasks() {
    taskList.textContent = '';
    var list = sortedTasks();
    taskEmpty.hidden = list.length > 0;

    list.forEach(function (task) {
      var li = el('li', { 'class': 'task-item' + (task.done ? ' done' : '') });

      var checkbox = el('input', { type: 'checkbox', 'aria-label': 'Mark "' + task.text + '" as done' });
      checkbox.checked = task.done;
      checkbox.addEventListener('change', function () {
        task.done = checkbox.checked;
        saveTasks();
        renderTasks();
      });
      li.appendChild(checkbox);

      if (editingId === task.id) {
        var editInput = el('input', { type: 'text', 'class': 'task-edit', maxlength: '120', 'aria-label': 'Edit task' });
        editInput.value = task.text;

        var saveBtn = el('button', { type: 'button', 'class': 'btn btn-primary btn-small', text: 'Save' });
        var cancelBtn = el('button', { type: 'button', 'class': 'btn btn-soft btn-small', text: 'Cancel' });

        var commit = function () {
          var value = editInput.value.trim();
          if (!value) {
            taskMessage.textContent = 'A task cannot be empty.';
            editInput.focus();
            return;
          }
          if (isDuplicate(value, task.id)) {
            taskMessage.textContent = 'You already have a task with that name.';
            editInput.focus();
            return;
          }
          task.text = value;
          editingId = null;
          taskMessage.textContent = '';
          saveTasks();
          renderTasks();
        };
        var cancel = function () {
          editingId = null;
          taskMessage.textContent = '';
          renderTasks();
        };

        saveBtn.addEventListener('click', commit);
        cancelBtn.addEventListener('click', cancel);
        editInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') { cancel(); }
        });

        li.appendChild(editInput);
        li.appendChild(el('div', { 'class': 'task-actions' }, [saveBtn, cancelBtn]));
        taskList.appendChild(li);
        editInput.focus();
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
        return;
      }

      li.appendChild(el('span', { 'class': 'task-text', text: task.text }));

      var editBtn = el('button', { type: 'button', 'class': 'btn btn-soft btn-small', text: 'Edit' });
      editBtn.addEventListener('click', function () {
        editingId = task.id;
        taskMessage.textContent = '';
        renderTasks();
      });

      var deleteBtn = el('button', { type: 'button', 'class': 'btn btn-danger btn-small', text: 'Delete' });
      deleteBtn.addEventListener('click', function () {
        tasks = tasks.filter(function (t) { return t.id !== task.id; });
        if (editingId === task.id) editingId = null;
        saveTasks();
        renderTasks();
      });

      li.appendChild(el('div', { 'class': 'task-actions' }, [editBtn, deleteBtn]));
      taskList.appendChild(li);
    });
  }

  taskForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = taskInput.value.trim();
    if (!value) {
      taskMessage.textContent = 'Type a task before adding it.';
      return;
    }
    if (isDuplicate(value, null)) {
      taskMessage.textContent = 'You already have a task with that name.';
      return;
    }
    tasks.push({ id: newId(), text: value, done: false });
    taskInput.value = '';
    taskMessage.textContent = '';
    saveTasks();
    renderTasks();
    taskInput.focus();
  });

  taskInput.addEventListener('input', function () {
    taskMessage.textContent = '';
  });

  sortSelect.addEventListener('change', function () {
    sortMode = sortSelect.value;
    save(KEYS.sort, sortMode);
    renderTasks();
  });

  renderTasks();

  /* ---------- Quick links ---------- */

  var linkForm = $('link-form');
  var linkNameInput = $('link-name');
  var linkUrlInput = $('link-url');
  var linkMessage = $('link-message');
  var linkList = $('link-list');
  var linkEmpty = $('link-empty');

  var defaultLinks = [
    { id: 'default-google', name: 'Google', url: 'https://www.google.com' },
    { id: 'default-gmail', name: 'Gmail', url: 'https://mail.google.com' },
    { id: 'default-calendar', name: 'Calendar', url: 'https://calendar.google.com' }
  ];

  var links = load(KEYS.links, null);
  if (!Array.isArray(links)) {
    links = defaultLinks;
    save(KEYS.links, links);
  }

  // Only http and https are allowed, so a saved link can never run script.
  function normalizeUrl(raw) {
    var value = raw.trim();
    if (!value) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = 'https://' + value;
    try {
      var parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      if (parsed.hostname.indexOf('.') === -1 && parsed.hostname !== 'localhost') return null;
      return parsed.href;
    } catch (e) {
      return null;
    }
  }

  function renderLinks() {
    linkList.textContent = '';
    linkEmpty.hidden = links.length > 0;

    links.forEach(function (link) {
      var anchor = el('a', {
        'class': 'link-btn',
        href: link.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        title: link.url,
        text: link.name
      });

      var remove = el('button', {
        type: 'button',
        'class': 'link-remove',
        'aria-label': 'Remove ' + link.name,
        text: '\u00D7'
      });
      remove.addEventListener('click', function () {
        links = links.filter(function (l) { return l.id !== link.id; });
        save(KEYS.links, links);
        renderLinks();
      });

      linkList.appendChild(el('li', { 'class': 'link-item' }, [anchor, remove]));
    });
  }

  linkForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = linkNameInput.value.trim();
    var url = normalizeUrl(linkUrlInput.value);

    if (!name) {
      linkMessage.textContent = 'Give the link a name.';
      linkNameInput.focus();
      return;
    }
    if (!url) {
      linkMessage.textContent = 'Enter a valid web address, like github.com.';
      linkUrlInput.focus();
      return;
    }

    links.push({ id: newId(), name: name, url: url });
    save(KEYS.links, links);
    linkNameInput.value = '';
    linkUrlInput.value = '';
    linkMessage.textContent = '';
    renderLinks();
    linkNameInput.focus();
  });

  [linkNameInput, linkUrlInput].forEach(function (input) {
    input.addEventListener('input', function () {
      linkMessage.textContent = '';
    });
  });

  renderLinks();
})();
