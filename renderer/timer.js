// Modes: focus | shortBreak | longBreak
// States: IDLE | RUNNING | PAUSED
const FOCUS_MINUTES = 25;
const SHORT_BREAK_MINUTES = 5;
const LONG_BREAK_MINUTES = 15;
const POMODOROS_PER_ROUND = 4;

const CIRCUMFERENCE = 2 * Math.PI * 88; // ~552.92
const COLORS = {
  focus: '#e74c3c',
  shortBreak: '#ff9eb4',
  longBreak: '#6c5ce7'
};

let currentMode = 'focus';
let state = 'IDLE';
let totalSeconds = FOCUS_MINUTES * 60;
let remainingSeconds = totalSeconds;
let completedPomodoros = 0;
let intervalId = null;

// DOM elements
const timerDisplay = document.getElementById('timerDisplay');
const stateLabel = document.getElementById('stateLabel');
const btnStart = document.getElementById('btnStart');
const btnReset = document.getElementById('btnReset');
const progressCircle = document.getElementById('progressCircle');
const pomodoroCount = document.getElementById('pomodoroCount');
const modeBtns = document.querySelectorAll('.mode-btn');

function getModeMinutes() {
  switch (currentMode) {
    case 'focus': return FOCUS_MINUTES;
    case 'shortBreak': return SHORT_BREAK_MINUTES;
    case 'longBreak': return LONG_BREAK_MINUTES;
  }
}

function getModeLabel() {
  switch (currentMode) {
    case 'focus': return '专注';
    case 'shortBreak': return '短休息';
    case 'longBreak': return '长休息';
  }
}

function applyModeColor() {
  progressCircle.style.stroke = COLORS[currentMode];
}

function updateDisplay() {
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress = remainingSeconds / totalSeconds;
  progressCircle.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
}

function updateButton() {
  switch (state) {
    case 'IDLE':
      btnStart.textContent = `开始${getModeLabel()}`;
      btnStart.className = 'btn btn-primary';
      stateLabel.textContent = '准备开始';
      break;
    case 'RUNNING':
      btnStart.textContent = '暂停';
      btnStart.className = 'btn btn-primary';
      stateLabel.textContent = currentMode === 'focus' ? '专注中' : '休息中';
      break;
    case 'PAUSED':
      btnStart.textContent = '继续';
      btnStart.className = 'btn btn-primary';
      stateLabel.textContent = '已暂停';
      break;
  }
}

function updatePomodoroCount() {
  pomodoroCount.textContent = `第 ${completedPomodoros}/${POMODOROS_PER_ROUND} 轮`;
}

function setMode(mode) {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  currentMode = mode;
  state = 'IDLE';
  totalSeconds = getModeMinutes() * 60;
  remainingSeconds = totalSeconds;
  completedPomodoros = 0;
  pomodoroCount.textContent = `第 0/${POMODOROS_PER_ROUND} 轮`;

  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  applyModeColor();
  progressCircle.style.strokeDashoffset = '0';
  updateDisplay();
  updateButton();
}

function resetProgressRing() {
  progressCircle.style.strokeDashoffset = '0';
}

function playSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.value = 0.3;
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime + i * 0.4);
    osc.stop(ctx.currentTime + i * 0.4 + 0.3);
  }
}

function sendNotification(title, body) {
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: '../assets/icon.png' });
  }
}

function requestNotificationPermission() {
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function onTimerTick() {
  remainingSeconds--;

  if (remainingSeconds <= 0) {
    clearInterval(intervalId);
    intervalId = null;
    onTimerComplete();
  }

  updateDisplay();
}

function onTimerComplete() {
  playSound();

  if (currentMode === 'focus') {
    completedPomodoros++;
    updatePomodoroCount();
    sendNotification('番茄钟完成！', '专注时间结束，休息一下吧 🍅');

    if (completedPomodoros % POMODOROS_PER_ROUND === 0) {
      switchModeAuto('longBreak');
    } else {
      switchModeAuto('shortBreak');
    }
  } else {
    sendNotification('休息结束', '休息时间到，开始新的番茄钟！');
    switchModeAuto('focus');
  }
}

function switchModeAuto(mode) {
  currentMode = mode;
  state = 'IDLE';
  totalSeconds = getModeMinutes() * 60;
  remainingSeconds = totalSeconds;

  if (mode === 'focus' && completedPomodoros % POMODOROS_PER_ROUND === 0) {
    completedPomodoros = 0;
  }
  updatePomodoroCount();

  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  applyModeColor();
  resetProgressRing();
  updateDisplay();
  updateButton();
}

function resetToIdle() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  state = 'IDLE';
  totalSeconds = getModeMinutes() * 60;
  remainingSeconds = totalSeconds;
  completedPomodoros = 0;
  updatePomodoroCount();
  resetProgressRing();
  updateDisplay();
  updateButton();
}

// Mode buttons
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    if (mode === currentMode && state !== 'IDLE') return;
    setMode(mode);
  });
});

// Start / Pause / Resume
btnStart.addEventListener('click', () => {
  switch (state) {
    case 'IDLE':
      state = 'RUNNING';
      totalSeconds = getModeMinutes() * 60;
      remainingSeconds = totalSeconds;
      resetProgressRing();
      requestNotificationPermission();
      intervalId = setInterval(onTimerTick, 1000);
      updateButton();
      break;

    case 'RUNNING':
      state = 'PAUSED';
      clearInterval(intervalId);
      intervalId = null;
      updateButton();
      break;

    case 'PAUSED':
      state = 'RUNNING';
      intervalId = setInterval(onTimerTick, 1000);
      updateButton();
      break;
  }
});

btnReset.addEventListener('click', resetToIdle);

// Initialize
applyModeColor();
updateDisplay();
updateButton();
