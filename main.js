const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store();

let mainWindow = null;
let tray = null;
let timer = null;
let remainingSeconds = 25 * 60;
let isRunning = false;
let currentMode = 'focus';
let soundEnabled = true;

const DURATIONS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

const COLORS = {
  focus: '#FF6347',
  shortBreak: '#27AE60',
  longBreak: '#3498DB'
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 380,
    height: 580,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'icon.png');
  let trayIcon;

  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      trayIcon = nativeImage.createFromBuffer(Buffer.alloc(1));
    }
  } catch {
    trayIcon = nativeImage.createFromBuffer(Buffer.alloc(1));
  }

  tray = new Tray(trayIcon.resize({ width: 16, height: 16 }));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('番茄时钟');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

function showNotification(title, body) {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
}

function playSound() {
  if (!soundEnabled) return;
  try {
    const soundPath = path.join(__dirname, 'assets', 'notify.wav');
    const { exec } = require('child_process');
    if (process.platform === 'darwin') {
      exec(`afplay "${soundPath}"`);
    } else if (process.platform === 'win32') {
      exec(`powershell -c (New-Object System.Media.SoundPlayer "${soundPath}").PlaySync()`);
    }
  } catch (e) {
    console.log('Sound play failed:', e);
  }
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;

  timer = setInterval(() => {
    remainingSeconds--;

    if (remainingSeconds <= 0) {
      clearInterval(timer);
      isRunning = false;
      remainingSeconds = 0;

      const completedPomodoros = (store.get('completedPomodoros') || 0) + 1;
      store.set('completedPomodoros', completedPomodoros);

      showNotification('时间到！', '休息一下吧');
      playSound();

      mainWindow.webContents.send('update-display');
      mainWindow.webContents.send('timer-complete', completedPomodoros);

      if (currentMode === 'focus') {
        const pomodorosToday = store.get('completedPomodoros');
        if (pomodorosToday % 4 === 0) {
          switchMode('longBreak');
        } else {
          switchMode('shortBreak');
        }
      } else {
        switchMode('focus');
      }
    } else {
      mainWindow.webContents.send('update-display');
    }
  }, 1000);

  mainWindow.webContents.send('update-display');
}

function pauseTimer() {
  clearInterval(timer);
  isRunning = false;
  mainWindow.webContents.send('update-display');
}

function resetTimer() {
  pauseTimer();
  remainingSeconds = DURATIONS[currentMode];
  mainWindow.webContents.send('update-display');
}

function switchMode(mode) {
  pauseTimer();
  currentMode = mode;
  remainingSeconds = DURATIONS[mode];
  mainWindow.webContents.send('update-display');
  mainWindow.webContents.send('mode-changed', mode);
}

function checkDate() {
  const savedDate = store.get('date', '');
  const today = new Date().toDateString();

  if (savedDate !== today) {
    store.set('date', today);
    store.set('completedPomodoros', 0);
  }
}

// IPC Handlers
ipcMain.handle('start-timer', () => startTimer());
ipcMain.handle('pause-timer', () => pauseTimer());
ipcMain.handle('reset-timer', () => resetTimer());
ipcMain.handle('switch-mode', (event, mode) => switchMode(mode));
ipcMain.handle('get-state', () => ({
  remainingSeconds,
  isRunning,
  currentMode,
  completedPomodoros: store.get('completedPomodoros') || 0
}));
ipcMain.handle('set-sound-enabled', (event, enabled) => {
  soundEnabled = enabled;
});

app.whenReady().then(() => {
  checkDate();
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (timer) clearInterval(timer);
});
