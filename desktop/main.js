// Ashen Realms desktop wrapper: opens the game in its own window. The game itself lives in app/index.html.
const { app, BrowserWindow, shell, Menu } = require("electron");
const path = require("path");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
if (!app.requestSingleInstanceLock()) app.quit();

const LIVE_URL = "https://bcope2009-hub.github.io/Ashen-Realms-Online/";
let win;
function create() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600, backgroundColor: "#120f0d", title: "Ashen Realms", autoHideMenuBar: true, show: false,
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  win.once("ready-to-show", () => win.show());
  // The game is loaded from the live website, so every update reaches players without a new download.
  // If the site cannot be reached (offline, or the page is wrong), the copy bundled inside the app is used instead.
  const bundled = () => win.loadFile(path.join(__dirname, "app", "index.html"));
  let fellBack = false;
  const fallBack = () => { if (!fellBack) { fellBack = true; bundled(); } };
  win.webContents.on("did-fail-load", (e, code, desc, url, isMain) => { if (isMain && code !== -3) fallBack(); });
  win.webContents.on("dom-ready", () => { if (win.webContents.getURL().startsWith("https:")) win.webContents.executeJavaScript('!!document.getElementById("game")').then(ok => { if (!ok) fallBack(); }).catch(() => {}); });
  win.loadURL(LIVE_URL).catch(() => {});
  // F11 toggles fullscreen. Links to websites open in the normal browser.
  win.webContents.on("before-input-event", (e, i) => { if (i.type === "keyDown" && i.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:") && !url.startsWith(LIVE_URL)) { e.preventDefault(); if (/^https:/.test(url)) shell.openExternal(url); } });
}
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create);
app.on("window-all-closed", () => app.quit());
