const path = require('path');
const { app, BrowserWindow, session, desktopCapturer, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');

app.setAppUserModelId('com.starmeet.app');

const APP_URL = 'https://starmeet-kwly.vercel.app';
const ALLOWED_PERMISSIONS = new Set(['media', 'display-capture', 'clipboard-sanitized-write']);

let mainWindow = null;

function configureMediaPermissions() {
  const defaultSession = session.defaultSession;

  defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return ALLOWED_PERMISSIONS.has(permission);
  });

  defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });

  defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen', 'window'] });
      if (sources.length > 0) {
        const stream = { video: sources[0] };
        if (request.audioRequested) {
          stream.audio = 'loopback';
        }
        callback(stream);
      } else {
        callback(null);
      }
    } catch (_) {
      callback(null);
    }
  });
}

function configureAutoUpdater() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle(`StarMeet — Güncelleme indiriliyor (v${info.version})...`);
    }
  });

  autoUpdater.on('update-downloaded', async (info) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle(`StarMeet — Güncelleme Hazır (v${info.version})`);
    }

    const dialogOpts = {
      type: 'info',
      buttons: ['Yeniden Başlat ve Güncelle', 'Daha Sonra'],
      defaultId: 0,
      cancelId: 1,
      title: 'StarMeet Güncellemesi Hazır',
      message: `StarMeet v${info.version} indirildi.`,
      detail: 'Yeni sürümü uygulamak için uygulamayı şimdi yeniden başlatmak ister misiniz?'
    };

    try {
      const result = mainWindow && !mainWindow.isDestroyed()
        ? await dialog.showMessageBox(mainWindow, dialogOpts)
        : await dialog.showMessageBox(dialogOpts);

      if (result.response === 0) {
        autoUpdater.quitAndInstall();
      }
    } catch (_) {}
  });

  autoUpdater.on('error', () => {
    // Güncelleme sunucusuna erişilemezse sessizce devam et
  });

  autoUpdater.checkForUpdatesAndNotify().catch(() => {});
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 860,
    backgroundColor: '#070b14',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(APP_URL);
}

app.whenReady().then(() => {
  configureMediaPermissions();
  createMainWindow();
  configureAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
