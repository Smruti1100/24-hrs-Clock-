const timeEl = document.getElementById('time');
const dateEl = document.getElementById('date');
const clockContainer = document.getElementById('clock-container');
const bgLayer = document.getElementById('bg-layer');
const controls = document.getElementById('controls');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const wakeLockBtn = document.getElementById('wakelock-btn');
const bgUpload = document.getElementById('bg-upload');
const resetBgBtn = document.getElementById('reset-bg-btn');

let wakeLock = null;
let wakeLockDesired = true;
let currentBgUrl = null;
let hideControlsTimer = null;

// --- 1. 24-Hour Clock & Date ---
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  timeEl.innerHTML = `${hh}:${mm}<span id="seconds">${ss}</span>`;
  dateEl.textContent = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}
setInterval(updateClock, 1000);
updateClock();

// --- 2. AMOLED Burn-In Protection (Shift 2-4px every 60s) ---
function shiftPixels() {
  const x = Math.floor(Math.random() * 9) - 4; // -4px to +4px
  const y = Math.floor(Math.random() * 9) - 4;
  clockContainer.style.transform = `translate(${x}px, ${y}px)`;
}
setInterval(shiftPixels, 60000);

// --- 3. Tap Anywhere to Show/Hide Controls ---
document.body.addEventListener('click', (e) => {
  if (controls.contains(e.target)) return;
  controls.classList.toggle('hidden');
  clearTimeout(hideControlsTimer);
  if (!controls.classList.contains('hidden')) {
    hideControlsTimer = setTimeout(() => controls.classList.add('hidden'), 6000);
  }
});

// --- 4. Fullscreen & Landscape Lock ---
fullscreenBtn.addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
      fullscreenBtn.textContent = 'Exit Fullscreen';
    } else {
      await document.exitFullscreen();
      fullscreenBtn.textContent = 'Fullscreen';
    }
  } catch (err) {
    console.warn('Fullscreen error:', err);
  }
});

// --- 5. Screen Wake Lock API ---
async function requestWakeLock() {
  if (!('wakeLock' in navigator)) {
    wakeLockBtn.textContent = 'Wake Lock: N/A';
    return;
  }
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLockBtn.textContent = 'Wake Lock: ON';
    wakeLock.addEventListener('release', () => {
      wakeLockBtn.textContent = 'Wake Lock: OFF';
    });
  } catch (err) {
    wakeLockBtn.textContent = 'Wake Lock: OFF';
  }
}

wakeLockBtn.addEventListener('click', async () => {
  if (wakeLock) {
    wakeLockDesired = false;
    await wakeLock.release();
    wakeLock = null;
  } else {
    wakeLockDesired = true;
    await requestWakeLock();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wakeLockDesired) {
    requestWakeLock();
  }
});
requestWakeLock();

// --- 6. IndexedDB for High-Res Custom Backgrounds ---
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('DeskClockDB', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('settings');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBackground(blob) {
  const db = await openDB();
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put(blob, 'bgImage');
}

async function loadBackground() {
  const db = await openDB();
  const tx = db.transaction('settings', 'readonly');
  const req = tx.objectStore('settings').get('bgImage');
  req.onsuccess = () => {
    if (req.result) applyBackground(req.result);
  };
}

async function clearBackground() {
  const db = await openDB();
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').delete('bgImage');
  if (currentBgUrl) URL.revokeObjectURL(currentBgUrl);
  bgLayer.style.backgroundImage = 'none';
}

function applyBackground(blob) {
  if (currentBgUrl) URL.revokeObjectURL(currentBgUrl);
  currentBgUrl = URL.createObjectURL(blob);
  bgLayer.style.backgroundImage = `url("${currentBgUrl}")`;
}

bgUpload.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  applyBackground(file);
  await saveBackground(file);
});

resetBgBtn.addEventListener('click', clearBackground);
loadBackground();

// --- 7. Register Service Worker for Offline Use ---
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((err) => {
    console.warn('SW registration failed:', err);
  });
}