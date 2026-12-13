const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('starmeetDesktop', {
  getVersion: () => ipcRenderer.invoke('sm-get-version'),
  checkUpdate: () => ipcRenderer.invoke('sm-check-update'),
  startUpdate: (downloadUrl) => ipcRenderer.invoke('sm-start-update', downloadUrl),
  openExternal: (url) => ipcRenderer.invoke('sm-open-external', url),
  onUpdateStatus: (cb) => ipcRenderer.on('sm-update-status', (_event, data) => cb(data)),
getScreens: () => ipcRenderer.invoke('sm-get-screens'),
saveReplay: (payload) => ipcRenderer.invoke('sm-save-replay', payload)
});
