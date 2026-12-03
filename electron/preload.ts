import { contextBridge, ipcRenderer } from "electron";

const apiBaseArg = process.argv.find((a) => a.startsWith("--makina-api-base="));
const apiBase = apiBaseArg ? apiBaseArg.slice("--makina-api-base=".length) : "";

contextBridge.exposeInMainWorld("makinaVideo", {
  isElectron: true,
  apiBase,
  openExternal: (url: string) => ipcRenderer.invoke("shell:external", url),
});
