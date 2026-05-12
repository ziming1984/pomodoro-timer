const COLORS = {
  focus: '#FF6347',
  shortBreak: '#27AE60',
  longBreak: '#3498DB'
};

const DURATIONS = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15
};

let currentMode = 'focus';
let isRunning = false;
let soundEnabled = true;

function formatDisplay(seconds) {
  const mins = Math.floor(seconds / 60);
  return mins.toString();
}

function updateDisplay(state) {
  const timerDisplay = document.getElementById('timerDisplay');
  const timerCircle = document.getElementById('timerCircle');
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const statsValue = document.getElementById('statsValue');

  timerDisplay.textContent = formatDisplay(state.remainingSeconds);
  statsValue.textContent = state.completedPomodoros;

  currentMode = state.currentMode;
  isRunning = state.isRunning;

  timerCircle.style.borderColor = COLORS[currentMode];
  timerDisplay.style.color = COLORS[currentMode];

  if (isRunning) {
    timerCircle.classList.add('running');
    startBtn.style.display = 'none';
    pauseBtn.style.display = 'inline-block';
  } else {
    timerCircle.classList.remove('running');
    startBtn.style.display = 'inline-block';
    pauseBtn.style.display = 'none';
  }
}

function updateModeTab(mode) {
  const tabs = document.querySelectorAll('.mode-tab');
  tabs.forEach(tab => {
    if (tab.dataset.mode === mode) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });
}

async function init() {
  const state = await window.electronAPI.getState();
  updateDisplay(state);

  document.getElementById('startBtn').addEventListener('click', async () => {
    await window.electronAPI.startTimer();
  });

  document.getElementById('pauseBtn').addEventListener('click', async () => {
    await window.electronAPI.pauseTimer();
  });

  document.getElementById('resetBtn').addEventListener('click', async () => {
    await window.electronAPI.resetTimer();
  });

  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', async () => {
      const mode = tab.dataset.mode;
      updateModeTab(mode);
      await window.electronAPI.switchMode(mode);
    });
  });

  const soundSwitch = document.getElementById('soundSwitch');
  soundSwitch.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundSwitch.classList.toggle('off', !soundEnabled);
    window.electronAPI.setSoundEnabled(soundEnabled);
  });

  window.electronAPI.onUpdateDisplay(async () => {
    const state = await window.electronAPI.getState();
    updateDisplay(state);
  });

  window.electronAPI.onTimerComplete(async (count) => {
    const state = await window.electronAPI.getState();
    updateDisplay(state);
  });

  window.electronAPI.onModeChanged((mode) => {
    updateModeTab(mode);
  });
}

init();
