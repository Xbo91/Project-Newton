const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayAPI', {
  onDrawAction: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('overlay:draw-action', handler);
    return () => ipcRenderer.removeListener('overlay:draw-action', handler);
  },
  onClearCanvas: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('overlay:clear', handler);
    return () => ipcRenderer.removeListener('overlay:clear', handler);
  },
  onMoveTeachingCursor: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('overlay:move-teaching-cursor', handler);
    return () => ipcRenderer.removeListener('overlay:move-teaching-cursor', handler);
  },
  setClickThrough: (ignore) => {
    ipcRenderer.send('overlay:set-clickthrough', ignore);
  },
});
