const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  startTimer: () => ipcRenderer.invoke('start-timer'),
  pauseTimer: () => ipcRenderer.invoke('pause-timer'),
  resetTimer: () => ipcRenderer.invoke('reset-timer'),
  switchMode: (mode) => ipcRenderer.invoke('switch-mode', mode),
  getState: () => ipcRenderer.invoke('get-state'),
  setSoundEnabled: (enabled) => ipcRenderer.invoke('set-sound-enabled', enabled),

  onUpdateDisplay: (callback) => {
    ipcRenderer.on('update-display', callback);
  },
  onTimerComplete: (callback) => {
    ipcRenderer.on('timer-complete', (event, count) => callback(count));
  },
  onModeChanged: (callback) => {
    ipcRenderer.on('mode-changed', (event, mode) => callback(mode));
  }
});
