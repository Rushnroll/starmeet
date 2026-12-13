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
  const candidates = [
    path.join(__dirname, "index.html"),
    path.join(process.cwd(), "index.html")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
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
      nodeIntegration: true,
      contextIsolation: false,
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