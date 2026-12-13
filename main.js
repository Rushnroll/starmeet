const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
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
    icon: path.join(__dirname, "icon.ico"),
    width: 1360,
    height: 840,
    minWidth: 1024,
    minHeight: 640,
    autoHideMenuBar: true,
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

if (process.platform === "win32" && app.setAppUserModelId) { app.setAppUserModelId("com.starmeet.desktop"); }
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


// === STARMEET REPLAY IPC START ===
(function () {
const { ipcMain, desktopCapturer, app } = require("electron");
const os = require("os");

function getReplayBaseDir() {
const desktopDir = path.join(os.homedir(), "Desktop");
return path.join(desktopDir, "StarReplay");
}

function formatDateFolder(d) {
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, "0");
const day = String(d.getDate()).padStart(2, "0");
return y + "-" + m + "-" + day;
}

function formatTimestamp(d) {
const hh = String(d.getHours()).padStart(2, "0");
const mm = String(d.getMinutes()).padStart(2, "0");
const ss = String(d.getSeconds()).padStart(2, "0");
return hh + "-" + mm + "-" + ss;
}

ipcMain.handle("sm-get-screens", async () => {
try {
  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: 320, height: 180 }
  });
  return sources.map((s, idx) => ({
    id: s.id,
    name: s.name || ("Ekran " + (idx + 1)),
    thumbnail: s.thumbnail ? s.thumbnail.toDataURL() : ""
  }));
} catch (err) {
  return [];
}
});

ipcMain.handle("sm-save-replay", async (_event, payload) => {
    try {
      const now = new Date();
      const dayFolder = formatDateFolder(now);
      const targetDir = path.join(getReplayBaseDir(), dayFolder);
      fs.mkdirSync(targetDir, { recursive: true });

      const baseName = "StarReplay_" + dayFolder + "_" + formatTimestamp(now);
      const webmPath = path.join(targetDir, baseName + ".webm");
      const mp4Path = path.join(targetDir, baseName + ".mp4");

      let buffer = null;
      if (payload && Array.isArray(payload.bytes)) {
        buffer = Buffer.from(payload.bytes);
      } else if (payload && payload.base64) {
        buffer = Buffer.from(String(payload.base64), "base64");
      }

      if (!buffer || buffer.length < 100) {
        return { ok: false, error: "Bos kayit verisi" };
      }

      fs.writeFileSync(webmPath, buffer);

      let ffmpegBin = "ffmpeg";
      try {
        const resolved = require("ffmpeg-static");
        if (resolved) {
          const unpacked = resolved.includes("app.asar")
            ? resolved.replace("app.asar", "app.asar.unpacked")
            : resolved;
          ffmpegBin = fs.existsSync(unpacked) ? unpacked : resolved;
        }
      } catch (_) {}

      try {
        execFileSync(ffmpegBin, [
          "-y",
          "-fflags", "+genpts",
          "-i", webmPath,
          "-r", "24",
          "-c:v", "libx264",
          "-preset", "fast",
          "-crf", "24",
          "-maxrate", "3500k",
          "-bufsize", "7000k",
          "-pix_fmt", "yuv420p",
          "-movflags", "+faststart",
          mp4Path
        ], { windowsHide: true, timeout: 180000 });

        if (fs.existsSync(mp4Path) && fs.statSync(mp4Path).size > 100) {
          try { fs.unlinkSync(webmPath); } catch (_) {}
          return { ok: true, filePath: mp4Path, folder: targetDir, bytes: fs.statSync(mp4Path).size, format: "mp4" };
        }
        return { ok: true, filePath: webmPath, folder: targetDir, bytes: buffer.length, format: "webm", mp4Error: "mp4 cikti olusmadi" };
      } catch (ffErr) {
        return {
          ok: true,
          filePath: webmPath,
          folder: targetDir,
          bytes: buffer.length,
          format: "webm",
          mp4Error: (ffErr && ffErr.message ? ffErr.message : String(ffErr)) + " | bin=" + ffmpegBin
        };
      }
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  });
})();
// === STARMEET REPLAY IPC END ===




// === STARMEET DISPLAY MEDIA START ===
(function () {
  const { app, desktopCapturer, screen, session } = require("electron");

  app.whenReady().then(() => {
    try {
      if (session && session.defaultSession && typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
        session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
          try {
            const displays = screen && typeof screen.getAllDisplays === "function" ? screen.getAllDisplays() : [];
            const sources = await desktopCapturer.getSources({
              types: ["screen"],
              thumbnailSize: { width: 1, height: 1 }
            });
            const sorted = sources.map((s, idx) => {
              const disp = displays[idx] || displays.find((d) => String(d.id) === String(s.display_id)) || null;
              return {
                source: s,
                x: disp && disp.bounds ? disp.bounds.x : idx * 1920
              };
            }).sort((a, b) => (a.x || 0) - (b.x || 0));

            const chosen = (sorted[1] && sorted[1].source) || (sorted[0] && sorted[0].source) || sources[0];
            if (chosen) {
              callback({ video: chosen });
            } else {
              callback({});
            }
          } catch (_) {
            callback({});
          }
        });
      }
    } catch (_) {}
  });
})();
// === STARMEET DISPLAY MEDIA END ===


function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  win.loadFile("index.html");
  return win;
}
