const { app, BrowserWindow, session, desktopCapturer, dialog } = require('electron');
const path = require('path');

app.setAppUserModelId('com.starmeet.app');

// GPU Donanım Hızlandırma ve Zero-Copy Video Bayrakları
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('enable-accelerated-video-decode');
app.commandLine.appendSwitch('enable-accelerated-video-encode');
app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport,VaapiVideoDecoder,MediaFoundationD3D11VideoCapture');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 860,
    backgroundColor: '#070b14',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  const allowedPermissions = ['media', 'display-capture', 'mediaKeySystem', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write'];

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    return allowedPermissions.includes(permission);
  });

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(allowedPermissions.includes(permission));
  });

  if (session.defaultSession.setDisplayMediaRequestHandler) {
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
      desktopCapturer.getSources({ types: ['screen', 'window'] }).then((sources) => {
        if (sources && sources.length > 0) {
          callback({ video: sources[0] });
        } else {
          callback({});
        }
      }).catch(() => callback({}));
    });
  }

  win.loadURL('https://starmeet-kwly.vercel.app');
}

app.whenReady().then(() => {
  createWindow();
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.checkForUpdatesAndNotify();
      autoUpdater.on('update-downloaded', () => {
        dialog.showMessageBox({
          type: 'info',
          title: 'StarMeet Güncellemesi Hazır',
          message: 'Yeni sürüm (v1.0.1+) indirildi. Şimdi yeniden başlatıp güncellemek ister misiniz?',
          buttons: ['Şimdi Güncelle', 'Sonra']
        }).then((res) => {
          if (res.response === 0) autoUpdater.quitAndInstall();
        });
      });
    } catch (_) {}
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
