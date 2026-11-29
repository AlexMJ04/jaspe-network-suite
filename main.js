const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const dgram = require('dgram');
const os = require('os');
const { startJaspeServer } = require('./server');

let mainWindow = null;
const deviceWindows = new Map(); // nodeId -> BrowserWindow
let blueprintWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    title: 'Jaspe Packet Tracer GOD Edition - Latia 0.x',
    backgroundColor: '#0b0f19',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
      enableRemoteModule: true,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // Open external links in user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Custom Application Menu
  const template = [
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Nuevo Proyecto',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow.webContents.send('menu-action', 'new')
        },
        {
          label: 'Abrir Topología...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
              title: 'Abrir Topología de Red',
              filters: [
                { name: 'Archivos de Red Jaspe (*.json, *.pkt)', extensions: ['json', 'pkt'] },
                { name: 'Todos los archivos', extensions: ['*'] }
              ],
              properties: ['openFile']
            });
            if (!canceled && filePaths.length > 0) {
              const content = fs.readFileSync(filePaths[0], 'utf-8');
              mainWindow.webContents.send('file-opened', { path: filePaths[0], content });
            }
          }
        },
        {
          label: 'Guardar Topología',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow.webContents.send('menu-action', 'save')
        },
        { type: 'separator' },
        {
          label: 'Salir',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit()
        }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'forceReload', label: 'Forzar Recarga' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Tamaño Original' },
        { role: 'zoomIn', label: 'Aumentar Zoom' },
        { role: 'zoomOut', label: 'Reducir Zoom' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla Completa' },
        {
          label: 'Herramientas de Desarrollador',
          accelerator: 'F12',
          click: () => mainWindow.webContents.toggleDevTools()
        }
      ]
    },
    {
      label: 'Simulación',
      submenu: [
        {
          label: 'Reproducir / Pausar Simulación',
          accelerator: 'Space',
          click: () => mainWindow.webContents.send('menu-action', 'toggle-sim')
        },
        {
          label: 'Avanzar un Paso',
          accelerator: 'CmdOrCtrl+Right',
          click: () => mainWindow.webContents.send('menu-action', 'step-sim')
        },
        {
          label: 'Restablecer Simulación',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow.webContents.send('menu-action', 'reset-sim')
        }
      ]
    },
    {
      label: 'Herramientas',
      submenu: [
        {
          label: 'Calibrar y Configurar Plano Arquitectónico...',
          accelerator: 'CmdOrCtrl+B',
          click: () => mainWindow.webContents.send('menu-action', 'open-blueprint')
        }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Acerca de Jaspe Packet Tracer GOD Edition',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Acerca de Jaspe Packet Tracer GOD Edition',
              message: 'Jaspe Packet Tracer GOD Edition Pro Plus Extra Con Salsa de Queso',
              detail: 'Versión: 8.5 LTS Desktop\nTema Visual: Latia 0.x Dark Slate\nArquitectura: Multi-Ventanas Nativas de Windows\n149 Dispositivos Cisco Certificados.',
              icon: path.join(__dirname, 'assets', 'icon.ico')
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  mainWindow.on('closed', () => {
    mainWindow = null;
    // Close all dependent windows when main window closes
    deviceWindows.forEach((win) => {
      if (win && !win.isDestroyed()) win.close();
    });
    deviceWindows.clear();
    if (blueprintWindow && !blueprintWindow.isDestroyed()) {
      blueprintWindow.close();
      blueprintWindow = null;
    }
  });
}

// =============================================================================
// NATIVE MULTI-WINDOW MANAGEMENT (CISCO DEVICE WINDOWS & BLUEPRINT WINDOW)
// =============================================================================

function openDeviceWindow(nodeId, nodeTitle, initialTab) {
  if (deviceWindows.has(nodeId)) {
    const existing = deviceWindows.get(nodeId);
    if (existing && !existing.isDestroyed()) {
      if (existing.isMinimized()) existing.restore();
      existing.show();
      existing.focus();
      if (initialTab) {
        existing.webContents.send('switch-device-tab', initialTab);
      }
      return;
    }
  }

  const devWin = new BrowserWindow({
    width: 980,
    height: 740,
    minWidth: 720,
    minHeight: 520,
    title: nodeTitle || 'Dispositivo Cisco - Jaspe Packet Tracer',
    backgroundColor: '#0b0f19',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
      enableRemoteModule: true
    }
  });

  deviceWindows.set(nodeId, devWin);

  devWin.loadFile(path.join(__dirname, 'device-window.html'), {
    query: { nodeId, initialTab: initialTab || 'physical' }
  });

  devWin.on('closed', () => {
    deviceWindows.delete(nodeId);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('device-window-closed', { nodeId });
    }
  });
}

function openBlueprintWindow() {
  if (blueprintWindow && !blueprintWindow.isDestroyed()) {
    if (blueprintWindow.isMinimized()) blueprintWindow.restore();
    blueprintWindow.show();
    blueprintWindow.focus();
    return;
  }

  blueprintWindow = new BrowserWindow({
    width: 580,
    height: 740,
    minWidth: 480,
    minHeight: 520,
    title: 'Calibración y Escala del Plano Arquitectónico - Jaspe Packet Tracer',
    backgroundColor: '#0b0f19',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
      enableRemoteModule: true
    }
  });

  blueprintWindow.loadFile(path.join(__dirname, 'blueprint-window.html'));

  blueprintWindow.on('closed', () => {
    blueprintWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('blueprint-window-closed');
    }
  });
}

// IPC Triggers from Renderer
ipcMain.on('open-device-window', (event, { nodeId, nodeTitle, initialTab }) => {
  openDeviceWindow(nodeId, nodeTitle, initialTab);
});

ipcMain.on('open-blueprint-window', () => {
  openBlueprintWindow();
});

// IPC Relays: Device Window Initialization & Synchronization
ipcMain.on('request-device-init', (event, { nodeId }) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('get-node-for-window', {
      nodeId,
      targetWindowId: event.sender.id
    });
  }
});

ipcMain.on('node-data-response', (event, { targetWindowId, nodeData }) => {
  const targetWin = BrowserWindow.fromId(targetWindowId);
  if (targetWin && !targetWin.isDestroyed()) {
    targetWin.webContents.send('init-device-data', nodeData);
  }
});

ipcMain.on('device-action', (event, data) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('execute-device-action', {
      ...data,
      senderWindowId: event.sender.id
    });
  }
});

ipcMain.on('sync-device-state', (event, data) => {
  if (data && data.targetWindowId) {
    const targetWin = BrowserWindow.fromId(data.targetWindowId);
    if (targetWin && !targetWin.isDestroyed()) {
      targetWin.webContents.send('update-device-state', data);
    }
  } else if (data && data.nodeId && deviceWindows.has(data.nodeId)) {
    const targetWin = deviceWindows.get(data.nodeId);
    if (targetWin && !targetWin.isDestroyed()) {
      targetWin.webContents.send('update-device-state', data);
    }
  }
});

// IPC Relays: Blueprint Window Initialization & Synchronization
ipcMain.on('request-blueprint-init', (event) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('get-blueprint-for-window', {
      targetWindowId: event.sender.id
    });
  }
});

ipcMain.on('blueprint-data-response', (event, { targetWindowId, data }) => {
  const targetWin = BrowserWindow.fromId(targetWindowId);
  if (targetWin && !targetWin.isDestroyed()) {
    targetWin.webContents.send('init-blueprint-data', data);
  }
});

ipcMain.on('blueprint-action', (event, data) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('execute-blueprint-action', data);
  }
});

// =============================================================================
// LAN AUTO-DISCOVERY (UDP BROADCAST), EMBEDDED MASTER SERVER & OAUTH HANDOFF
// =============================================================================
function getBroadcastAddresses() {
  const addrs = new Set(['255.255.255.255', '127.0.0.1']);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal && net.address && net.netmask) {
        const ipParts = net.address.split('.').map(Number);
        const maskParts = net.netmask.split('.').map(Number);
        const bcast = ipParts.map((p, i) => (p | (~maskParts[i] & 255))).join('.');
        addrs.add(bcast);
      }
    }
  }
  return Array.from(addrs);
}

ipcMain.handle('discover-lan-server', async () => {
  return new Promise((resolve) => {
    const client = dgram.createSocket('udp4');
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { client.close(); } catch (e) {}
      resolve(res);
    };

    client.on('error', () => finish({ found: false }));
    client.on('message', (msg, rinfo) => {
      try {
        const parsed = JSON.parse(msg.toString('utf8'));
        if (parsed && parsed.service === 'JASPE_NETWORK_SUITE_LAN') {
          const hostIp = parsed.ip || rinfo.address || '127.0.0.1';
          const port = parsed.port || 8080;
          finish({
            found: true,
            url: `http://${hostIp}:${port}`,
            ip: hostIp,
            port,
            masterClaimed: Boolean(parsed.masterClaimed)
          });
        }
      } catch (e) {}
    });

    client.bind(() => {
      try { client.setBroadcast(true); } catch (e) {}
      const payload = Buffer.from('JASPE_LAN_DISCOVER');
      for (const addr of getBroadcastAddresses()) {
        try { client.send(payload, 41234, addr); } catch (e) {}
      }
    });

    setTimeout(() => finish({ found: false }), 950);
  });
});

ipcMain.handle('ensure-master-server', async () => {
  try {
    const info = await startJaspeServer();
    return {
      success: true,
      url: `http://${info.lanIp || '127.0.0.1'}:${info.port || 8080}`,
      localUrl: `http://localhost:${info.port || 8080}`
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('open-external-oauth', async (event, url) => {
  if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
    return { success: true };
  }
  return { success: false };
});

// Single Instance Lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
