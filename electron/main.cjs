const { app, BrowserWindow, WebContentsView, ipcMain, session, Menu, nativeTheme, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const { webURL, addressURL, privatePartition } = require('./policy.cjs');
const { readTheme, saveTheme, validTheme } = require('./settings.cjs');
let theme = 'dark';
const CHROME_HEIGHT = 102;
const { createDownloads } = require('./downloads.cjs');
let downloadPanel = false, downloadPanelWidth = 0;
function setDownloadsPanel(open) {
  downloadPanel = open;
  publish();
}
const downloads = createDownloads({ publish, revealPanel: () => setDownloadsPanel(true), downloadsPath: () => app.getPath('downloads'), shell });
const chromeURL = pathToFileURL(path.join(__dirname, '../dist/index.html')).href;
let win, tabs = [], activeId, browsingSession, clearing = false, message = '';
function active() { return tabs.find(tab => tab.id === activeId); }
function snapshot() {
  return { tabs: tabs.map(({ id, title, url, loading, error, view }) => ({ id, title, url, loading, error,
    back: view?.webContents.navigationHistory.canGoBack() ?? false,
    forward: view?.webContents.navigationHistory.canGoForward() ?? false })), activeId, clearing, message, theme, downloads: downloads.list(), downloadPanel };
}
function publish() { if (win && !win.isDestroyed()) win.webContents.send('nemo:state', snapshot()); }
function bounds() {
  if (!win || win.isDestroyed()) return;
  const [width, height] = win.getContentSize();
  const size = { x: 0, y: CHROME_HEIGHT, width: width - downloadPanelWidth, height: Math.max(0, height - CHROME_HEIGHT - 28) };
  for (const tab of tabs) if (tab.view && tab.id === activeId && (tab.width !== size.width || tab.height !== size.height)) {
    tab.view.setBounds(size); tab.width = size.width; tab.height = size.height;
  }
  // Reveal the next surface before hiding the old one, avoiding an empty frame.
  const next = active();
  if (next?.view && !next.visible) { next.view.setVisible(true); next.visible = true; }
  for (const tab of tabs) if (tab.view && tab.id !== activeId && tab.visible) {
    tab.view.setVisible(false); tab.visible = false;
  }
}
function makeSession() {
  const ses = session.fromPartition(privatePartition(), { cache: false });
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  ses.setDevicePermissionHandler(() => false);
  ses.setDisplayMediaRequestHandler((_request, callback) => callback({}));
  downloads.attach(ses);
  return ses;
}
function shortcut(input) {
  if (!(input.meta || input.control) || input.type !== 'keyDown') return false;
  const key = input.key.toLowerCase();
  if (key === 'l') { win.webContents.focus(); win.webContents.send('nemo:focus-address'); }
  else if (key === 't') newTab();
  else if (key === 'w') closeTab(activeId);
  else if (key === 'r') active()?.view?.webContents.reload();
  else return false;
  return true;
}
function newTab() {
  if (tabs.length >= 30) { message = 'Close a tab before opening another.'; publish(); return; }
  const tab = { id: randomUUID(), title: 'New voyage', url: '', loading: false, error: '' };
  tabs.push(tab); activeId = tab.id; message = ''; bounds(); publish();
  win.webContents.focus(); win.webContents.send('nemo:focus-address');
  return tab;
}
function closeTab(id) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  if (tab.view) { win.contentView.removeChildView(tab.view); tab.view.webContents.close(); }
  if (!tabs.length) newTab();
  else if (activeId === id) activeId = tabs[Math.min(index, tabs.length - 1)].id;
  bounds(); publish();
}
function attach(tab) {
  const view = new WebContentsView({ webPreferences: { session: browsingSession, sandbox: true,
    contextIsolation: true, nodeIntegration: false, webSecurity: true, allowRunningInsecureContent: false,
    navigateOnDragDrop: false, safeDialogs: true, spellcheck: false } });
  view.setBackgroundColor(theme === 'light' ? '#edf3f8' : '#0b1725');
  view.setVisible(false); tab.visible = false;
  tab.view = view; win.contentView.addChildView(view);
  const wc = view.webContents;
  wc.setWindowOpenHandler(() => { message = 'Pop-up blocked. Open the address in a new tab to continue.'; publish(); return { action: 'deny' }; });
  const guard = (event, url) => { if (!webURL(url)) { event.preventDefault(); tab.error = 'Blocked an unsupported address.'; publish(); } };
  wc.on('will-navigate', guard); wc.on('will-redirect', guard);
  wc.on('will-attach-webview', event => event.preventDefault());
  wc.on('before-input-event', (event, input) => { if (shortcut(input)) event.preventDefault(); });
  wc.on('did-start-loading', () => { tab.loading = true; tab.error = ''; publish(); });
  wc.on('did-stop-loading', () => { tab.loading = false; publish(); });
  wc.on('page-title-updated', (_event, title) => { tab.title = title.slice(0, 150) || 'Untitled'; publish(); });
  const location = (_event, url, isMainFrame = true) => { if (isMainFrame && webURL(url)) { tab.url = url; publish(); } };
  wc.on('did-navigate', location); wc.on('did-navigate-in-page', location);
  wc.on('did-fail-load', (_event, code, _description, _url, main) => {
    if (main && code !== -3) { tab.loading = false; tab.error = 'This page could not load. Check the address or your connection.'; publish(); }
  });
  wc.on('render-process-gone', () => { tab.loading = false; tab.error = 'This tab stopped responding. Reload to try again.'; publish(); });
  bounds(); return wc;
}
async function navigate(input) {
  const url = addressURL(input); const tab = active();
  if (!tab) return;
  tab.url = url; tab.error = ''; message = ''; publish();
  const wc = tab.view?.webContents ?? attach(tab);
  await wc.loadURL(url).catch(() => {});
  if (!wc.isDestroyed()) { wc.focus(); publish(); }
}
async function clearSession() {
  if (clearing) return;
  clearing = true; publish();
  const oldSession = browsingSession;
  downloads.clear();
  for (const tab of tabs) if (tab.view) { win.contentView.removeChildView(tab.view); tab.view.webContents.close(); }
  tabs = []; browsingSession = makeSession(); newTab();
  try {
    await oldSession.closeAllConnections();
    await oldSession.clearStorageData();
    await oldSession.clearCache();
    message = 'A fresh private session is ready.';
  } finally { clearing = false; publish(); }
}
function trusted(event) {
  return win && !win.isDestroyed() && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && event.senderFrame.url === chromeURL;
}
ipcMain.handle('nemo:state', event => { if (!trusted(event)) throw new Error('Untrusted caller'); return snapshot(); });
ipcMain.handle('nemo:command', async (event, payload) => {
  if (!trusted(event)) throw new Error('Untrusted caller');
  if (!payload || typeof payload.action !== 'string') throw new Error('Invalid command');
  if (clearing) return;
  const { action, value } = payload;
  try {
    if (action === 'downloadWidth') {
      const width = Number(value);
      if (!Number.isFinite(width) || width < 0 || width > 340) return;
      downloadPanelWidth = Math.round(width); bounds();
    }
    else if (action === 'downloads') setDownloadsPanel(value === 'open');
    else if (['downloadCancel', 'downloadOpen', 'downloadReveal'].includes(action) && typeof value === 'string') {
      await downloads.action({ downloadCancel: 'cancel', downloadOpen: 'open', downloadReveal: 'reveal' }[action], value);
    }
    else if (action === 'theme') {
      if (!validTheme(value)) throw new Error('Unsupported theme');
      saveTheme(path.join(app.getPath('userData'), 'nemo-settings.json'), value);
      theme = value; nativeTheme.themeSource = value;
      win.setBackgroundColor(theme === 'light' ? '#edf3f8' : '#0b1725');
      publish();
    }
    else if (action === 'navigate') await navigate(value);
    else if (action === 'new') newTab();
    else if (action === 'select' && tabs.some(tab => tab.id === value)) { activeId = value; bounds(); publish(); }
    else if (action === 'close' && typeof value === 'string') closeTab(value);
    else if (action === 'reload') active()?.view?.webContents.reload();
    else if (action === 'stop') active()?.view?.webContents.stop();
    else if (action === 'back' && active()?.view?.webContents.navigationHistory.canGoBack()) active().view.webContents.navigationHistory.goBack();
    else if (action === 'forward' && active()?.view?.webContents.navigationHistory.canGoForward()) active().view.webContents.navigationHistory.goForward();
    else if (action === 'clear') await clearSession();
  } catch (error) { message = error.message; publish(); }
});
function createWindow() {
  downloadPanel = false; downloadPanelWidth = 0; browsingSession = makeSession(); tabs = [];
  win = new BrowserWindow({ width: 1280, height: 850, minWidth: 760, minHeight: 520, backgroundColor: theme === 'light' ? '#edf3f8' : '#0b1725',
    trafficLightPosition: { x: 14, y: 20 }, title: 'Nemo', icon: path.join(__dirname, '../public/brand/nemo-icon.png'), titleBarStyle: 'hiddenInset', webPreferences: { preload: path.join(__dirname, 'preload.cjs'),
      partition: privatePartition(), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('before-input-event', (event, input) => { if (shortcut(input)) event.preventDefault(); });
  win.on('resize', bounds);
  win.on('closed', () => {
    const oldSession = browsingSession;
    downloads.clear();
    for (const tab of tabs) tab.view?.webContents.close();
    tabs = []; win = null;
    void oldSession.closeAllConnections().then(() => oldSession.clearStorageData()).then(() => oldSession.clearCache()).catch(() => {});
  });
  win.loadURL(chromeURL); newTab();
}
app.whenReady().then(() => {
  theme = readTheme(path.join(app.getPath('userData'), 'nemo-settings.json'));
  nativeTheme.themeSource = theme;
  if (process.platform === 'darwin') app.dock.setIcon(path.join(__dirname, '../public/brand/nemo-icon.png'));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Nemo', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'zoom' }] },
  ]));
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
