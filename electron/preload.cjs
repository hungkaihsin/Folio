const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktop", {
  platform: process.platform,
  print: (job) => ipcRenderer.invoke("document:print", job),
  checkUpdates: () => ipcRenderer.invoke("updates:check"),
  downloadUpdate: () => ipcRenderer.invoke("updates:download"),
  openReleases: () => ipcRenderer.invoke("updates:releases"),
  readClipboard: () => ipcRenderer.invoke("clipboard:read"),
  nativeClipboard: (action) => ipcRenderer.invoke("clipboard:edit", action),
  writeClipboard: (content) => ipcRenderer.invoke("clipboard:write", content),
  findFont: (name) => ipcRenderer.invoke("fonts:find", name),
  takePendingPdf: () => ipcRenderer.invoke("file:take-pending"),
  onPendingPdf: (callback) => {
    const handler = () => callback();
    ipcRenderer.on("file:pending", handler);
    return () => ipcRenderer.removeListener("file:pending", handler);
  },
  open: (kind = "pdf") => ipcRenderer.invoke("file:open", kind),
  save: async (bytes, name) => {
    if (!(bytes instanceof Uint8Array))
      throw new Error("Invalid PDF save data.");
    if (!(await ipcRenderer.invoke("file:save-begin", bytes.length, name)))
      return null;
    const step = 8 * 1024 * 1024;
    try {
      for (let offset = 0; offset < bytes.length; offset += step) {
        const saved = await ipcRenderer.invoke(
          "file:save-chunk",
          bytes.slice(offset, offset + step),
        );
        if (saved) return saved;
      }
      throw new Error("The PDF save did not finish.");
    } catch (error) {
      await ipcRenderer.invoke("file:save-cancel").catch(() => {});
      throw error;
    }
  },
  exportFile: (file) => ipcRenderer.invoke("file:export", file),
  language: (locale) => ipcRenderer.send("ui:language", locale),
  dirty: (value) => ipcRenderer.send("document:dirty", value === true),
  onAction: (callback) => {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on("menu:action", handler);
    return () => ipcRenderer.removeListener("menu:action", handler);
  },
});
