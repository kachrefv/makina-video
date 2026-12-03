import { BrowserWindow, app, dialog, ipcMain, net, protocol, shell } from "electron";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { handleApiRequest } from "./api";
import { startDevApiServer } from "./dev-api-server";

const DEV_URL = process.env.VIDEO_DEV_URL;

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let win: BrowserWindow | null = null;
let devServer: { url: string; close: () => Promise<void> } | null = null;

function isOwnPage(url: string): boolean {
  if (url.startsWith("app://video/")) return true;
  return !!DEV_URL && url.startsWith(new URL(DEV_URL).origin + "/");
}

function getIcon(): string | undefined {
  const p1 = path.join(__dirname, "../resources/icon.ico");
  if (existsSync(p1)) return p1;
  const p2 = path.join(process.resourcesPath, "icon.ico");
  if (existsSync(p2)) return p2;
  return undefined;
}

function serveRenderer() {
  const outDir = path.resolve(app.getAppPath(), "out");

  protocol.handle("app", async (request) => {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApiRequest(request);
    }

    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    let file = path.resolve(outDir, `.${path.sep}${rel}`);

    if (file !== outDir && !file.startsWith(outDir + path.sep)) {
      return new Response("Forbidden", { status: 403 });
    }
    if (!path.extname(file) && existsSync(`${file}.html`)) {
      file = `${file}.html`;
    } else if (existsSync(file) && existsSync(path.join(file, "index.html"))) {
      file = path.join(file, "index.html");
    }
    if (!existsSync(file)) {
      file = path.join(outDir, "404.html");
    }

    return net.fetch(pathToFileURL(file).toString());
  });
}

async function createWindow() {
  const apiBase = devServer?.url ?? "";
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#050506",
    title: "Makina Video",
    icon: getIcon(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      additionalArguments: [`--makina-api-base=${apiBase}`],
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (isOwnPage(url)) return;
    event.preventDefault();
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
  });

  win.webContents.on("render-process-gone", (_e, details) => {
    if (details.reason !== "clean-exit" && win && !win.isDestroyed()) {
      win.webContents.reload();
    }
  });

  await win.loadURL(DEV_URL ?? "app://video/");
}

function registerIpc() {
  ipcMain.handle("shell:external", (_e, url: string) => {
    if (typeof url === "string" && /^https?:\/\//.test(url)) {
      return shell.openExternal(url);
    }
  });
}

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app
    .whenReady()
    .then(async () => {
      if (DEV_URL) {
        devServer = await startDevApiServer();
      } else {
        serveRenderer();
      }
      registerIpc();
      await createWindow();
    })
    .catch((err) => {
      dialog.showErrorBox(
        "Makina Video",
        `Le démarrage a échoué : ${err instanceof Error ? err.message : String(err)}`
      );
      app.exit(1);
    });
}

app.on("window-all-closed", () => {
  void devServer?.close();
  app.quit();
});
