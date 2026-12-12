// ==========================================
// 1. 24-HOUR CLOCK
// ==========================================
const timeEl = document.getElementById('time');
const dateEl = document.getElementById('date');

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  timeEl.textContent = `${hh}:${mm}:${ss}`;

  const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
  dateEl.textContent = now.toLocaleDateString(undefined, options);
}

updateClock();
setInterval(updateClock, 1000);

// ==========================================
// 2. CONTROLS BAR, FULLSCREEN, WAKE LOCK & BG
// ==========================================
const controls = document.getElementById('controls');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const wakelockBtn = document.getElementById('wakelock-btn');
const bgImageInput = document.getElementById('bg-image-input');
const bgColorInput = document.getElementById('bg-color-input');
const resetBgBtn = document.getElementById('reset-bg-btn');

let hideTimer;

function showControls() {
  controls.classList.remove('hidden');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    controls.classList.add('hidden');
  }, 4500);
}

// Tap anywhere on the clock screen to toggle controls
document.body.addEventListener('click', () => {
  if (controls.classList.contains('hidden')) {
    showControls();
  } else {
    controls.classList.add('hidden');
  }
});

// Prevent clicks inside the controls bar from immediately hiding it
controls.addEventListener('click', (e) => {
  e.stopPropagation();
  showControls();
});

// Fullscreen toggle
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
});

// Screen Wake Lock
let wakeLock = null;

wakelockBtn.addEventListener('click', async () => {
  if (!('wakeLock' in navigator)) {
    alert('Wake Lock is not supported in this browser.');
    return;
  }

  if (wakeLock) {
    await wakeLock.release();
    wakeLock = null;
    wakelockBtn.textContent = 'Wake Lock: OFF';
    wakelockBtn.classList.remove('active');
  } else {
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakelockBtn.textContent = 'Wake Lock: ON';
      wakelockBtn.classList.add('active');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
        wakelockBtn.textContent = 'Wake Lock: OFF';
        wakelockBtn.classList.remove('active');
      });
    } catch {
      alert('Could not activate Wake Lock.');
    }
  }
});

// Custom Background Image & Color (saved in localStorage)
function loadSavedBackground() {
  const savedImg = localStorage.getItem('clockBgImage');
  const savedColor = localStorage.getItem('clockBgColor');
  if (savedImg) {
    document.body.style.backgroundImage = `url(${savedImg})`;
  } else if (savedColor) {
    document.body.style.backgroundImage = 'none';
    document.body.style.backgroundColor = savedColor;
    bgColorInput.value = savedColor;
  }
}

bgImageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.body.style.backgroundImage = `url(${reader.result})`;
    try {
      localStorage.setItem('clockBgImage', reader.result);
    } catch {
      // Image too large for localStorage; still applies for current session
    }
  };
  reader.readAsDataURL(file);
});

bgColorInput.addEventListener('input', (e) => {
  document.body.style.backgroundImage = 'none';
  document.body.style.backgroundColor = e.target.value;
  localStorage.removeItem('clockBgImage');
  localStorage.setItem('clockBgColor', e.target.value);
});

resetBgBtn.addEventListener('click', () => {
  document.body.style.backgroundImage = 'none';
  document.body.style.backgroundColor = '#000000';
  bgColorInput.value = '#000000';
  localStorage.removeItem('clockBgImage');
  localStorage.removeItem('clockBgColor');
});

loadSavedBackground();

// ==========================================
// 3. FLOATING TASKS & REMINDERS MODAL
// ==========================================
const todoToggleBtn = document.getElementById('todo-toggle-btn');
const todoModal = document.getElementById('todo-modal');
const modalContent = document.querySelector('.modal-content');
const closeModalBtn = document.getElementById('close-modal-btn');

const taskInput = document.getElementById('task-input');
const timeInput = document.getElementById('time-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const emptyMsg = document.getElementById('empty-msg');

// Open/Close Modal
todoToggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  todoModal.classList.remove('hidden');
  controls.classList.add('hidden');
});

closeModalBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  todoModal.classList.add('hidden');
});

todoModal.addEventListener('click', (e) => {
  e.stopPropagation();
  if (e.target === todoModal) {
    todoModal.classList.add('hidden');
  }
});

modalContent.addEventListener('click', (e) => {
  e.stopPropagation();
});

// Task State
let tasks = JSON.parse(localStorage.getItem('clockTasks')) || [];

function saveTasks() {
  localStorage.setItem('clockTasks', JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = '';
  emptyMsg.classList.toggle('hidden', tasks.length > 0);

  const pending = tasks.filter((t) => !t.done).length;
  taskCount.textContent = `${pending} pending`;

  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item ${task.done ? 'done' : ''} ${task.reminded ? 'due' : ''}`;

    const left = document.createElement('div');
    left.className = 'task-left';
    left.addEventListener('click', () => {
      task.done = !task.done;
      task.reminded = false;
      saveTasks();
      renderTasks();
    });

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    left.appendChild(checkbox);
    left.appendChild(span);
    li.appendChild(left);

    if (task.time) {
      const badge = document.createElement('span');
      badge.className = 'reminder-badge';
      badge.textContent = task.time;
      li.appendChild(badge);
    }

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.innerHTML = '&times;';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });
    li.appendChild(delBtn);

    taskList.appendChild(li);
  });
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  tasks.unshift({
    id: Date.now(),
    text,
    time: timeInput.value,
    done: false,
    reminded: false
  });

  saveTasks();
  renderTasks();
  taskInput.value = '';
  timeInput.value = '';
  taskInput.focus();
}

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

// Check Reminders every 10 seconds
function checkReminders() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${hh}:${mm}`;

  let updated = false;
  tasks.forEach((task) => {
    if (task.time === currentTime && !task.done && !task.reminded) {
      task.reminded = true;
      updated = true;
      alert(`Reminder: ${task.text}`);
    }
  });

  if (updated) {
    saveTasks();
    renderTasks();
  }
}

setInterval(checkReminders, 10000);
renderTasks();

// ==========================================
// 4. SERVICE WORKER REGISTRATION
// ==========================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}