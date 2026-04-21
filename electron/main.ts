import { app, BrowserWindow, protocol, net } from 'electron';
import path from 'path';
import { pathToFileURL } from 'url';

const forcePackaged = process.env.WKC_FORCE_PACKAGED === '1';
const isDev = !app.isPackaged && !forcePackaged;
const remoteDebuggingPort = process.env.WKC_REMOTE_DEBUGGING_PORT;
const contentRoot = process.env.WKC_CONTENT_ROOT ?? path.join(process.resourcesPath, 'content');

if (remoteDebuggingPort) {
  app.commandLine.appendSwitch('remote-debugging-port', remoteDebuggingPort);
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'content',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function resolveContentFilePath(requestUrl: string): string | null {
  const { host, pathname } = new URL(requestUrl);
  const decodedSegments = [host, ...pathname.split('/')]
    .filter((segment) => segment.length > 0)
    .map((segment) => decodeURIComponent(segment));

  if (
    decodedSegments.length === 0 ||
    decodedSegments.some(
      (segment) => segment === '.' || segment === '..' || /[\\/]/.test(segment),
    )
  ) {
    return null;
  }

  return path.join(contentRoot, ...decodedSegments);
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1024,
    minHeight: 600,
    title: "The Word Keeper's Chronicle",
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    autoHideMenuBar: true,
    backgroundColor: '#1a1a2e',
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// Register custom protocol for content access in production
app.whenReady().then(() => {
  if (!isDev) {
    protocol.handle('content', (request) => {
      const filePath = resolveContentFilePath(request.url);
      if (!filePath) {
        throw new Error(`Invalid content path: ${request.url}`);
      }

      return net.fetch(pathToFileURL(filePath).toString());
    });
  }
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
