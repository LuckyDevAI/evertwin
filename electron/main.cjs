// Electron main process for Gemello AGI Desktop
const { app, BrowserWindow, shell, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');

const PRODUCTION_URL = 'https://gemellodigitale.io';
// Set USE_REMOTE=1 to load the live site instead of the bundled build
const useRemote = process.env.USE_REMOTE === '1';

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0f172a',
    title: 'Gemello AGI',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  if (useRemote) {
    mainWindow.loadURL(PRODUCTION_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  // Open external links in the default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Minimal menu (mostly hidden; keep DevTools accessible)
function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') app.dock?.setIcon(path.join(__dirname, 'icon.png'));
  ipcMain.on('gemello:set-badge', (event, count) => {
    if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame) return;
    const url = new URL(event.senderFrame.url);
    if (url.protocol !== 'file:' && url.origin !== PRODUCTION_URL) return;
    if (!Number.isSafeInteger(count) || count < 0) return;
    app.setBadgeCount(count);
    if (process.platform === 'win32') {
      if (!count) { mainWindow.setOverlayIcon(null, ''); return; }
      // Electron nativeImage accepts PNG, not SVG. Only bundled artwork.
      const image = nativeImage.createFromPath(path.join(__dirname, 'badges', `${Math.min(count, 100)}.png`));
      mainWindow.setOverlayIcon(image, `${count} notifiche non lette`);
    }
  });
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
