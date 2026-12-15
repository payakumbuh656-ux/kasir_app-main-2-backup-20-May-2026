const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!app.isPackaged) {
    mainWindow.loadURL("http://localhost:3000");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist-react/index.html"));
  }
}

ipcMain.handle("ping", async () => {
  return "pong";
});

ipcMain.handle("system:platform", async () => {
  return process.platform;
});

ipcMain.handle("printer:getPrinters", async () => {
  console.log("Main Window URL:", mainWindow.webContents.getURL());

  const printers = await mainWindow.webContents.getPrintersAsync();

  console.log("Jumlah printer:", printers.length);
  console.log(printers);

  return printers;
});

// Silent receipt print: render the receipt in a hidden window and send it straight to the printer.
ipcMain.handle("printer:printReceipt", async (_event, job) => {
  const win = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(String(job?.html ?? "")));
    return await new Promise((resolve) => {
      win.webContents.print(
        { silent: true, printBackground: false, deviceName: job?.deviceName || undefined, margins: { marginType: "none" } },
        (success, failureReason) => resolve({ ok: success, error: success ? undefined : failureReason })
      );
    });
  } catch (error) {
    return { ok: false, error: String(error?.message ?? error) };
  } finally {
    setTimeout(() => !win.isDestroyed() && win.destroy(), 1000);
  }
});

ipcMain.handle("updater:check", async () => {
  console.log("IPC updater:check dipanggil");

  const result = await autoUpdater.checkForUpdates();

  console.log("HASIL checkForUpdates:", result);

  return result;
});

ipcMain.handle("updater:download", async () => {
  return autoUpdater.downloadUpdate();
});

ipcMain.handle("updater:install", async () => {
  autoUpdater.quitAndInstall();
  return true;
});

app.whenReady().then(() => {
  createWindow();

  autoUpdater.checkForUpdatesAndNotify();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

autoUpdater.on("checking-for-update", () => {
  console.log("Checking for update...");

  mainWindow?.webContents.send("updater:checking");
});

autoUpdater.on("update-available", (info) => {
  console.log("Update available:", info.version);

  mainWindow?.webContents.send(
    "updater:update-available",
    info
  );
});

autoUpdater.on("update-not-available", (info) => {
  console.log("Already latest version:", info.version);

  mainWindow?.webContents.send(
    "updater:no-update",
    info
  );
});

autoUpdater.on("download-progress", (progress) => {
  console.log(
    `Downloading ${progress.percent.toFixed(1)}%`
  );

  mainWindow?.webContents.send(
    "updater:progress",
    progress
  );
});

autoUpdater.on("update-downloaded", (info) => {
  console.log("Update downloaded:", info.version);

  if (mainWindow) {
    mainWindow.webContents.send("updater:update-downloaded", info);
  }
});

autoUpdater.on("error", (err) => {
  console.error("AutoUpdater Error:", err);

  mainWindow?.webContents.send(
    "updater:error",
    err.message
  );
});
