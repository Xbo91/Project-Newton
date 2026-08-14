const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  togglePin: () => ipcRenderer.invoke('window:toggle-pin'),
  toggleExpand: () => ipcRenderer.invoke('window:toggle-expand'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  getWindowState: () => ipcRenderer.invoke('window:get-state'),
  setWindowHeight: (height) => ipcRenderer.invoke('window:set-height', height),
  sendOverlayAction: (action) => ipcRenderer.send('overlay:send-action', action),
  clearOverlay: () => ipcRenderer.send('overlay:send-clear'),
  moveSystemMouse: (coords) => ipcRenderer.invoke('system:mouse-move', coords),
  clickSystemMouse: (coords) => ipcRenderer.invoke('system:mouse-click', coords),
  captureScreen: () => ipcRenderer.invoke('system:capture-screen'),
});
