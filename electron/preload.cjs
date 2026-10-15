const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gemelloDesktop', {
  setBadge(count) {
    if (Number.isSafeInteger(count) && count >= 0) ipcRenderer.send('gemello:set-badge', count);
  },
});