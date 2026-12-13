const fs = require("fs");
const path = require("path");
const { app, BrowserWindow, ipcMain } = require("electron");

app.commandLine.appendSwitch("js-flags", "--max-old-space-size=512");

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let gameModeEnabled = false;

function resolveEntryHtml() {
  return fs.existsSync(path.join(__dirname, "index.html")) ? path.join(__dirname, "index.html") : path.join(process.cwd(), "index.html");
}

function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    return mainWindow;
  }

  const preloadCandidate = path.join(__dirname, "preload.js");
  const hasPreload = fs.existsSync(preloadCandidate);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    show: true,
    autoHideMenuBar: true,
    backgroundColor: "#0b1020",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: hasPreload ? preloadCandidate : undefined
    }
  });

  const entryHtml = resolveEntryHtml();
  mainWindow.loadFile(entryHtml).catch((err) => {
    console.error("[StarMeet] loadFile hatasi:", err);
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    console.error("[StarMeet] did-fail-load:", { errorCode, errorDescription, validatedURL });
  });

  mainWindow.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      console.warn(`[Renderer L${level}] ${message} (${sourceId}:${line})`);
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

ipcMain.handle("starmeet:set-game-mode", (_event, enabled) => {
  gameModeEnabled = Boolean(enabled);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("starmeet:game-mode-changed", {
      enabled: gameModeEnabled,
      profile: gameModeEnabled
        ? { width: 1280, height: 720, frameRate: 30, label: "720p/30fps Oyun Modu" }
        : { width: 1920, height: 1080, frameRate: 60, label: "Standart Mod" }
    });
  }
  return { enabled: gameModeEnabled };
});

ipcMain.handle("starmeet:get-app-info", () => ({
  version: app.getVersion(),
  isPackaged: app.isPackaged,
  gameModeEnabled
}));

app.on("second-instance", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  } else {
    createWindow();
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// === STARMEET AUTO UPDATER START ===
(function () {
const { ipcMain, BrowserWindow } = require("electron");
let autoUpdater = null;
try {
({ autoUpdater } = require("electron-updater"));
} catch (_) {}

if (!autoUpdater) return;

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

function broadcastUpdateStatus(payload) {
BrowserWindow.getAllWindows().forEach((win) => {
  if (win && !win.isDestroyed() && win.webContents) {
    win.webContents.send("sm-update-status", payload);
  }
});
}

autoUpdater.on("checking-for-update", () => {
broadcastUpdateStatus({ state: "checking", message: "Güncelleme kontrol ediliyor..." });
});

autoUpdater.on("update-available", (info) => {
broadcastUpdateStatus({
  state: "available",
  version: info && info.version ? info.version : "",
  message: "Yeni sürüm bulundu: v" + (info && info.version ? info.version : "")
});
});

autoUpdater.on("update-not-available", (info) => {
broadcastUpdateStatus({
  state: "not-available",
  version: info && info.version ? info.version : "",
  message: "Uygulama güncel."
});
});

autoUpdater.on("download-progress", (progress) => {
const pct = progress && typeof progress.percent === "number" ? Math.round(progress.percent) : 0;
broadcastUpdateStatus({
  state: "downloading",
  percent: pct,
  message: "Güncelleme indiriliyor... %" + pct
});
});

autoUpdater.on("update-downloaded", (info) => {
broadcastUpdateStatus({
  state: "downloaded",
  version: info && info.version ? info.version : "",
  message: "Güncelleme indirildi, kuruluyor..."
});
setTimeout(() => {
  try {
    autoUpdater.quitAndInstall(false, true);
  } catch (_) {}
}, 400);
});

autoUpdater.on("error", (err) => {
broadcastUpdateStatus({
  state: "error",
  message: "Güncelleme hatası: " + (err && err.message ? err.message : "Bağlantı kurulamadı")
});
});

ipcMain.handle("sm-check-update", async () => {
try {
  const res = await autoUpdater.checkForUpdates();
  return { ok: true, version: res && res.updateInfo ? res.updateInfo.version : null };
} catch (err) {
  return { ok: false, error: err && err.message ? err.message : String(err) };
}
});

ipcMain.handle("sm-start-update", async () => {
    try {
      await autoUpdater.checkForUpdates();
      const dl = await autoUpdater.downloadUpdate();
      return { ok: true, downloaded: Array.isArray(dl) ? dl.length : 1 };
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      broadcastUpdateStatus({ state: "error", message: msg });
      return { ok: false, error: msg };
    }
  });
})();
// === STARMEET AUTO UPDATER END ===
