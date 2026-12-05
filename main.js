
// STARMEET_LOW_CPU_FLAGS
if (app && typeof app.commandLine !== "undefined" && typeof app.commandLine.appendSwitch === "function") {
  app.commandLine.appendSwitch("enable-gpu-rasterization");
  app.commandLine.appendSwitch("enable-zero-copy");
  app.commandLine.appendSwitch("ignore-gpu-blocklist");
  app.commandLine.appendSwitch("js-flags", "--max-old-space-size=512");
}

const { app, BrowserWindow, session, desktopCapturer, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');

app.setAppUserModelId('com.starmeet.app');

// GPU Donanım Hızlandırma ve Zero-Copy Video Bayrakları
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('enable-accelerated-video-decode');
app.commandLine.appendSwitch('enable-accelerated-video-encode');
app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport,VaapiVideoDecoder,MediaFoundationD3D11VideoCapture');

let mainWin = null;

function compareVersions(remote, local) {
  const r = String(remote || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const l = String(local || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(r.length, l.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return 1;
    if (rv < lv) return -1;
  }
  return 0;
}

function fetchLatestRelease() {
  return new Promise((resolve) => {
    const req = https.get(
      'https://api.github.com/repos/Rushnroll/starmeet/releases/latest',
      { headers: { 'User-Agent': 'StarMeet-Desktop-Updater', 'Accept': 'application/vnd.github+json' } },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            if (res.statusCode !== 200) return resolve(null);
            const data = JSON.parse(raw);
            const exeAsset = (data.assets || []).find((a) => a.name && a.name.toLowerCase().endsWith('.exe'));
            resolve({
              tag: data.tag_name || '',
              title: data.name || data.tag_name || 'Yeni Sürüm',
              notes: data.body || 'Performans iyileştirmeleri ve hata düzeltmeleri içerir.',
              downloadUrl: exeAsset ? exeAsset.browser_download_url : 'https://github.com/Rushnroll/starmeet/releases/latest/download/StarMeet-Setup.exe'
            });
          } catch (_) {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(8000, () => { req.destroy(); resolve(null); });
  });
}

function downloadAndInstall(url, destPath, onProgress, hops = 0) {
  return new Promise((resolve, reject) => {
    if (hops > 10) return reject(new Error('Çok fazla yönlendirme'));
    const client = url.startsWith('https') ? https : http;
    client.get(url, { headers: { 'User-Agent': 'StarMeet-Desktop-Updater' } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        return resolve(downloadAndInstall(res.headers.location, destPath, onProgress, hops + 1));
      }
      if (res.statusCode !== 200) {
        return reject(new Error('İndirme hatası: HTTP ' + res.statusCode));
      }
      const total = parseInt(res.headers['content-length'] || '0', 10);
      let received = 0;
      const file = fs.createWriteStream(destPath);
      res.on('data', (chunk) => {
        received += chunk.length;
        if (total > 0 && onProgress) {
          onProgress(Math.min(100, Math.round((received / total) * 100)));
        }
      });
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(destPath));
      });
      file.on('error', (err) => reject(err));
    }).on('error', (err) => reject(err));
  });
}

async function checkForUpdatesAndNotifyUI() {
  if (!mainWin || mainWin.isDestroyed()) return;
  const latest = await fetchLatestRelease();
  if (!latest || !latest.tag) return;
  const current = app.getVersion();
  if (compareVersions(latest.tag, current) > 0) {
    mainWin.webContents.send('sm-update-status', {
      status: 'available',
      currentVersion: current,
      latestVersion: latest.tag.replace(/^v/i, ''),
      title: latest.title,
      notes: latest.notes,
      downloadUrl: latest.downloadUrl
    });
  }
}

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1440,
    height: 860,
    backgroundColor: '#070b14',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  const allowedPermissions = ['media', 'display-capture', 'mediaKeySystem', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write'];
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowedPermissions.includes(permission));
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(allowedPermissions.includes(permission)));

  if (session.defaultSession.setDisplayMediaRequestHandler) {
    session.defaultSession.setDisplayMediaRequestHandler((_req, cb) => {
      desktopCapturer.getSources({ types: ['screen', 'window'] }).then((sources) => {
        cb(sources && sources.length > 0 ? { video: sources[0] } : {});
      }).catch(() => cb({}));
    });
  }

  mainWin.webContents.on('did-finish-load', () => {
    setTimeout(checkForUpdatesAndNotifyUI, 1500);
  });

  mainWin.loadURL('https://starmeet-kwly.vercel.app');
}

ipcMain.handle('sm-get-version', () => app.getVersion());
ipcMain.handle('sm-check-update', () => checkForUpdatesAndNotifyUI());
ipcMain.handle('sm-open-external', (_e, url) => shell.openExternal(url));
ipcMain.handle('sm-start-update', async (_e, downloadUrl) => {
  try {
    const targetFile = path.join(app.getPath('temp'), 'StarMeet-Setup-Update.exe');
    if (fs.existsSync(targetFile)) fs.unlinkSync(targetFile);
    await downloadAndInstall(downloadUrl, targetFile, (percent) => {
      if (mainWin && !mainWin.isDestroyed()) {
        mainWin.webContents.send('sm-update-status', { status: 'downloading', percent });
      }
    });
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send('sm-update-status', { status: 'installing' });
    }
    await shell.openPath(targetFile);
    setTimeout(() => app.quit(), 900);
    return { ok: true };
  } catch (err) {
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send('sm-update-status', { status: 'error', message: err.message });
    }
    return { ok: false, error: err.message };
  }
});


// STARMEET_GPU_PERF_FLAGS
if (app && typeof app.commandLine !== "undefined" && typeof app.commandLine.appendSwitch === "function") {
  app.commandLine.appendSwitch("enable-gpu-rasterization");
  app.commandLine.appendSwitch("enable-zero-copy");
  app.commandLine.appendSwitch("ignore-gpu-blocklist");
  app.commandLine.appendSwitch("disable-renderer-backgrounding");
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('browser-window-created', (_, win) => { win.webContents.on('did-finish-load', () => { win.webContents.executeJavaScript('window.__STARMEET_EXE_VERSION__ = ' + JSON.stringify(app.getVersion()) + ';').catch(() => {}); }); });
