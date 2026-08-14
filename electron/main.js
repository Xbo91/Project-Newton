const { app, BrowserWindow, ipcMain, screen, desktopCapturer } = require('electron');
const path = require('path');

let mainWindow = null;
let overlayWindow = null;
let isPinned = true;
let isExpanded = false;

function createMainWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: workWidth, height: workHeight } = primaryDisplay.workAreaSize;

  const defaultWidth = 840;
  const defaultHeight = 72; // Pure single-line prompt bar height

  mainWindow = new BrowserWindow({
    width: defaultWidth,
    height: defaultHeight,
    x: Math.round((workWidth - defaultWidth) / 2),
    y: Math.round(workHeight - defaultHeight - 20),
    frame: false,
    transparent: true,
    alwaysOnTop: isPinned,
    resizable: true,
    hasShadow: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createOverlayWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.bounds;

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    enableLargerThanScreen: true,
    resizable: false,
    focusable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'overlayPreload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Enable click-through so user can interact with underlying applications
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });

  const isDev = !app.isPackaged;
  if (isDev) {
    overlayWindow.loadURL('http://localhost:5173/overlay.html');
  } else {
    overlayWindow.loadFile(path.join(__dirname, '../dist/overlay.html'));
  }

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

// IPC Handlers: Main Prompt Bar
ipcMain.handle('window:toggle-pin', () => {
  if (!mainWindow) return false;
  isPinned = !isPinned;
  mainWindow.setAlwaysOnTop(isPinned, 'floating');
  return isPinned;
});

ipcMain.handle('window:toggle-expand', () => {
  if (!mainWindow) return isExpanded;
  isExpanded = !isExpanded;
  if (isExpanded) {
    mainWindow.setSize(840, 440, true);
  } else {
    mainWindow.setSize(840, 72, true);
  }
  return isExpanded;
});

ipcMain.handle('window:set-height', (event, newHeight) => {
  if (!mainWindow) return;
  const [currentWidth, currentHeight] = mainWindow.getSize();
  const [currentX, currentY] = mainWindow.getPosition();

  if (currentHeight === newHeight) return;

  // Shift Y coordinate upwards so bottom of window stays anchored
  const heightDiff = newHeight - currentHeight;
  const newY = currentY - heightDiff;

  mainWindow.setBounds({
    x: currentX,
    y: newY,
    width: currentWidth,
    height: newHeight,
  }, true);
});

ipcMain.handle('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('window:close', () => {
  if (overlayWindow) overlayWindow.close();
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('window:get-state', () => {
  return { isPinned, isExpanded };
});

// IPC Handler: Desktop Screen Capture for Multimodal AI Vision
ipcMain.handle('system:capture-screen', async () => {
  try {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.size;
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 960, height: Math.round((960 / width) * height) }
    });

    if (sources.length > 0) {
      const resized = sources[0].thumbnail.resize({ width: 800 });
      return resized.toDataURL('image/jpeg', 0.55);
    }
    return null;
  } catch (err) {
    console.error('Desktop screen capture error:', err);
    return null;
  }
});

// IPC Handlers: Overlay Canvas & Cursor Action Router
ipcMain.on('overlay:send-action', (event, action) => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('overlay:draw-action', action);
  }
});

ipcMain.on('overlay:send-clear', () => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('overlay:clear');
  }
});

ipcMain.on('overlay:set-clickthrough', (event, ignore) => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.setIgnoreMouseEvents(ignore, { forward: true });
  }
});

// IPC Handlers: System Mouse Cursor & Software Automation
ipcMain.handle('system:mouse-move', async (event, { x, y, duration = 600 }) => {
  // Move virtual teaching pointer on overlay canvas first
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('overlay:move-teaching-cursor', { x, y, duration });
  }
  return { success: true, targetX: x, targetY: y };
});

ipcMain.handle('system:mouse-click', async (event, { x, y, button = 'left' }) => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('overlay:move-teaching-cursor', { x, y, pulse: true });
  }
  return { success: true, clickedX: x, clickedY: y, button };
});

app.whenReady().then(() => {
  createOverlayWindow();
  createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createOverlayWindow();
    createMainWindow();
  }
});
