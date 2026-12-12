// Authentic Device Window Runner for Independent Native Windows in Jaspe Packet Tracer
const { ipcRenderer } = require('electron');

let currentNode = null;
let activeTab = 'physical';
let selectedPortName = null;
let currentZoom = 1.0;
let cliHistory = [];
let cliHistoryIndex = -1;

const urlParams = new URLSearchParams(window.location.search);
const nodeId = urlParams.get('nodeId');
const initialTab = urlParams.get('initialTab') || 'physical';

// Request node state on startup
if (nodeId) {
  ipcRenderer.send('request-device-init', { nodeId });
}

// Receive initial node data
ipcRenderer.on('init-device-data', (event, nodeData) => {
  currentNode = nodeData;

  const model = (currentNode.modelName || '').trim();
  const name = (currentNode.name || '').trim();
  const cleanTitle = (!model || model.toLowerCase() === name.toLowerCase() || name.toLowerCase().includes(model.toLowerCase()))
    ? (name || model || 'Dispositivo Cisco')
    : `${model} - ${name}`;

  document.title = cleanTitle;

  const headerTitle = document.getElementById('device-dialog-name');
  if (headerTitle) headerTitle.innerText = cleanTitle;

  const headerIcon = document.getElementById('device-dialog-icon');
  if (headerIcon) {
    if (typeof getDeviceVectorSVG === 'function') {
      headerIcon.innerHTML = getDeviceVectorSVG(currentNode.type, currentNode.name, '#ea7600', 22);
    } else {
      headerIcon.innerText = '🌐';
    }
  }

  setupTabsVisibility();
  setupTabEvents();
  renderPhysical();
  renderConfig();
  renderCli();
  renderAttributes();
  renderDesktop();
  renderIoT();

  switchTab(initialTab);
});

// Real-time state synchronization from main simulation
ipcRenderer.on('update-device-state', (event, data) => {
  if (!currentNode) return;

  if (data.action === 'power-response') {
    currentNode.powerOn = Boolean(data.powerOn);
    if (data.interfaces) currentNode.interfaces = data.interfaces;
    if (data.faceplateHtml) currentNode.faceplateHtml = data.faceplateHtml;
    if (data.modulesHtml) currentNode.modulesHtml = data.modulesHtml;
    updatePowerBtn(currentNode.powerOn);
    updatePhysicalFaceplate();
  } else if (data.action === 'faceplate-updated') {
    if (data.slots) currentNode.slots = data.slots;
    if (data.interfaces) currentNode.interfaces = data.interfaces;
    if (data.faceplateHtml) currentNode.faceplateHtml = data.faceplateHtml;
    if (data.modulesHtml) currentNode.modulesHtml = data.modulesHtml;
    updatePhysicalFaceplate();
    renderConfig();
  } else if (data.action === 'cli-response') {
    const screen = document.getElementById('dialog-cli-screen');
    const promptEl = document.getElementById('dialog-cli-prompt');
    if (screen && data.screenBuffer) {
      screen.innerHTML = data.screenBuffer;
      screen.scrollTop = screen.scrollHeight;
    }
    if (promptEl && data.prompt) {
      promptEl.innerText = data.prompt;
    }
  }
});

// ==========================================
// TABS SETUP & STRICT ISOLATION
// ==========================================
function setupTabsVisibility() {
  if (!currentNode) return;
  const isHost = currentNode.category === 'hosts' || currentNode.type === 'pc' || currentNode.type === 'server' || currentNode.type === 'sniffer_pt' || (currentNode.type || '').includes('laptop');
  const isServer = currentNode.type === 'server' || (currentNode.name || '').toLowerCase().includes('server');
  const isWireless = (currentNode.category || '').includes('wireless') || (currentNode.type || '').includes('router_wireless') || (currentNode.type || '').includes('home_router');
  const isIoT = currentNode.category === 'iot' || currentNode.type === 'iot_mcu' || currentNode.type === 'iot_thermostat';

  const tabDesktop = document.getElementById('devtab-btn-desktop');
  if (tabDesktop) tabDesktop.classList.toggle('hidden', !isHost);

  const tabServices = document.getElementById('devtab-btn-services');
  if (tabServices) tabServices.classList.toggle('hidden', !isServer);

  const tabGui = document.getElementById('devtab-btn-gui');
  if (tabGui) tabGui.classList.toggle('hidden', !isWireless);

  const tabIoT = document.getElementById('devtab-btn-iot');
  if (tabIoT) tabIoT.classList.toggle('hidden', !isIoT);

  const tabAttr = document.getElementById('devtab-btn-attributes');
  if (tabAttr) tabAttr.classList.remove('hidden');
}

function setupTabEvents() {
  document.querySelectorAll('.dev-dialog-tab').forEach(btn => {
    btn.onclick = () => {
      const tabKey = btn.dataset.devtab;
      if (tabKey) switchTab(tabKey);
    };
  });
}

function switchTab(tabKey) {
  activeTab = tabKey;

  // Update tabs highlight
  document.querySelectorAll('.dev-dialog-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.devtab === tabKey);
  });

  // STRICT PANE DISPLAY SWITCHING - Only ONE pane is visible at a time
  document.querySelectorAll('.dev-dialog-pane').forEach(p => {
    const isTarget = (p.id === `devpane-${tabKey}`) || (p.dataset.devpane === tabKey);
    p.classList.toggle('active', isTarget);
    p.style.setProperty('display', isTarget ? 'flex' : 'none', 'important');
  });

  if (tabKey === 'cli') {
    const input = document.getElementById('dialog-cli-input');
    input?.focus();
  } else if (tabKey === 'desktop') {
    renderDesktop();
  } else if (tabKey === 'attributes') {
    renderAttributes();
  } else if (tabKey === 'physical') {
    updatePhysicalFaceplate();
  }
}

// ==========================================
// 1. PHYSICAL PANE
// ==========================================
function renderPhysical() {
  if (!currentNode) return;
  const pwrBtn = document.getElementById('btn-hw-power-toggle');
  if (pwrBtn) {
    updatePowerBtn(Boolean(currentNode.powerOn));
    pwrBtn.onclick = () => {
      currentNode.powerOn = !currentNode.powerOn;
      updatePowerBtn(currentNode.powerOn);
      ipcRenderer.send('device-action', {
        nodeId: currentNode.id,
        action: 'power-toggle'
      });
    };
  }

  // Zoom controls
  const zoomLabel = document.querySelector('.hw-zoom-label');
  if (zoomLabel && !document.getElementById('btn-zoom-in')) {
    zoomLabel.innerHTML = `
      <div style="display:inline-flex; align-items:center; gap:6px;">
        <button id="btn-zoom-in" style="background:rgba(255,255,255,0.08); border:1px solid #334155; color:#cbd5e1; font-weight:700; border-radius:3px; padding:2px 7px; cursor:pointer; font-size:11px;">+</button>
        <button id="btn-zoom-out" style="background:rgba(255,255,255,0.08); border:1px solid #334155; color:#cbd5e1; font-weight:700; border-radius:3px; padding:2px 7px; cursor:pointer; font-size:11px;">−</button>
        <button id="btn-zoom-reset" style="background:rgba(255,255,255,0.08); border:1px solid #334155; color:#cbd5e1; font-weight:700; border-radius:3px; padding:2px 7px; cursor:pointer; font-size:10px;">100%</button>
        <span id="hw-zoom-val" style="margin-left:4px; font-family:monospace;">Zoom: 100%</span>
      </div>
    `;

    document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
      currentZoom = Math.min(2.5, currentZoom + 0.15);
      applyZoom();
    });
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
      currentZoom = Math.max(0.4, currentZoom - 0.15);
      applyZoom();
    });
    document.getElementById('btn-zoom-reset')?.addEventListener('click', () => {
      currentZoom = 1.0;
      applyZoom();
    });
  }

  const applyZoom = () => {
    const fp = document.getElementById('hw-faceplate-graphic');
    if (fp) fp.style.transform = `scale(${currentZoom})`;
    const valEl = document.getElementById('hw-zoom-val');
    if (valEl) valEl.innerText = `Zoom: ${Math.round(currentZoom * 100)}%`;
  };

  updatePhysicalFaceplate();
}

function updatePhysicalFaceplate() {
  if (!currentNode) return;
  const fp = document.getElementById('hw-faceplate-graphic');
  const mc = document.getElementById('hw-modules-list-container');

  if (fp && currentNode.faceplateHtml) {
    fp.innerHTML = currentNode.faceplateHtml;
    bindFaceplateSlots(fp);
  }

  if (mc && currentNode.modulesHtml) {
    mc.innerHTML = currentNode.modulesHtml;
    bindModuleCatalog(mc);
  }
}

function bindFaceplateSlots(fpContainer) {
  fpContainer.querySelectorAll('.modular-slot-cell, .chassis-empty-slot, [data-slot-id]').forEach(slotEl => {
    slotEl.onclick = (e) => {
      e.stopPropagation();
      const slotId = parseInt(slotEl.dataset.slotId);
      if (isNaN(slotId)) return;
      if (currentNode.powerOn) {
        (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.('Debes apagar el dispositivo (Power Switch: OFF) antes de retirar o insertar módulos.', 'Equipo Encendido');
        return;
      }
      ipcRenderer.send('device-action', {
        nodeId: currentNode.id,
        action: 'remove-module',
        payload: { slotId }
      });
    };
  });
}

function bindModuleCatalog(mcContainer) {
  mcContainer.querySelectorAll('.btn-install-mod, .module-catalog-card, [data-mod-key]').forEach(el => {
    const btn = el.classList.contains('btn-install-mod') ? el : el.querySelector('.btn-install-mod');
    const modKey = el.dataset.modKey || btn?.dataset.modKey;
    if (btn && modKey) {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (currentNode.powerOn) {
          (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.('Debes apagar el dispositivo (Power Switch: OFF) antes de instalar módulos.', 'Equipo Encendido');
          return;
        }
        ipcRenderer.send('device-action', {
          nodeId: currentNode.id,
          action: 'insert-module',
          payload: { moduleKey: modKey }
        });
      };
    }
  });
}

function updatePowerBtn(isOn) {
  const pwrBtn = document.getElementById('btn-hw-power-toggle');
  if (!pwrBtn) return;
  pwrBtn.classList.toggle('active', isOn);
  if (isOn) {
    pwrBtn.style.background = '#064e3b';
    pwrBtn.style.borderColor = '#10b981';
    pwrBtn.style.color = '#34d399';
    pwrBtn.innerText = 'ON / ENCENDIDO';
  } else {
    pwrBtn.style.background = '#450a0a';
    pwrBtn.style.borderColor = '#ef4444';
    pwrBtn.style.color = '#f87171';
    pwrBtn.innerText = 'OFF / APAGADO';
  }
}

// ==========================================
// 2. CONFIG PANE
// ==========================================
function renderConfig() {
  if (!currentNode) return;
  const nameInp = document.getElementById('cfg-display-name');
  const hostInp = document.getElementById('cfg-hostname');
  const gwInp = document.getElementById('cfg-gateway');
  const dnsInp = document.getElementById('cfg-dns-server');

  if (nameInp) nameInp.value = currentNode.name || '';
  if (hostInp) hostInp.value = currentNode.cliState?.hostname || currentNode.name || '';
  if (gwInp) gwInp.value = currentNode.defaultGateway || '';
  if (dnsInp) dnsInp.value = currentNode.dnsServer || '';

  // Save Global Config Button
  const btnSaveCfg = document.getElementById('btn-save-cfg-gui');
  if (btnSaveCfg) {
    btnSaveCfg.onclick = () => {
      ipcRenderer.send('device-action', {
        nodeId: currentNode.id,
        action: 'save-config',
        payload: {
          name: nameInp?.value.trim() || currentNode.name,
          hostname: hostInp?.value.trim() || currentNode.name,
          defaultGateway: gwInp?.value.trim() || '',
          dnsServer: dnsInp?.value.trim() || ''
        }
      });
      (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.('Configuración guardada en ' + currentNode.name, 'Configuración Guardada');
    };
  }

  // Populate Interface List
  const listEl = document.getElementById('cfg-iface-nav-list');
  const ifaces = Object.values(currentNode.interfaces || {});
  if (listEl) {
    listEl.innerHTML = '';
    ifaces.forEach((i, idx) => {
      const b = document.createElement('button');
      b.className = 'cfg-subnav-btn' + (idx === 0 ? ' active' : '');
      b.style.cssText = 'text-align:left; padding:6px 12px; background:transparent; border:none; color:#cbd5e1; font-size:11px; cursor:pointer; font-family:monospace; display:flex; justify-content:space-between; align-items:center; width:100%;';
      b.innerHTML = `
        <span>${i.name}</span>
        <span style="font-size:9px; color:${i.status === 'UP' ? '#22c55e' : '#64748b'}; font-weight:700;">${i.status || 'DOWN'}</span>
      `;
      b.onclick = () => {
        listEl.querySelectorAll('.cfg-subnav-btn').forEach(btn => {
          btn.classList.remove('active');
          btn.style.background = 'transparent';
        });
        b.classList.add('active');
        b.style.background = 'rgba(56,189,248,0.12)';
        selectInterface(i);
      };
      listEl.appendChild(b);
    });

    if (ifaces.length > 0) {
      selectInterface(ifaces[0]);
    }
  }

  // Subnav switching: Settings vs Routing
  document.querySelectorAll('.cfg-nav-group button').forEach(btn => {
    btn.onclick = () => {
      const isSettings = btn.dataset.view === 'settings' || btn.innerText.includes('Settings');
      document.getElementById('cfg-view-settings')?.classList.toggle('hidden', !isSettings);
      document.getElementById('cfg-view-interface')?.classList.toggle('hidden', isSettings);
    };
  });
}

function selectInterface(iface) {
  if (!iface) return;
  selectedPortName = iface.name;

  document.getElementById('cfg-view-settings')?.classList.add('hidden');
  const ifaceView = document.getElementById('cfg-view-interface');
  if (ifaceView) ifaceView.classList.remove('hidden');

  const titleEl = document.getElementById('cfg-iface-current-title');
  const chkOn = document.getElementById('cfg-port-status-toggle');
  const ipInp = document.getElementById('cfg-ip-address');
  const maskInp = document.getElementById('cfg-subnet-mask');
  const macInp = document.getElementById('cfg-iface-mac');

  if (titleEl) titleEl.innerText = `${iface.name} - Configuración de Puerto`;
  if (chkOn) chkOn.checked = iface.status === 'UP';
  if (ipInp) ipInp.value = iface.ip || '';
  if (maskInp) maskInp.value = iface.mask || '255.255.255.0';
  if (macInp) macInp.value = iface.mac || '00:1A:2B:3C:4D:5E';

  const btnSaveIface = document.getElementById('btn-save-cfg-iface');
  if (btnSaveIface) {
    btnSaveIface.onclick = () => {
      ipcRenderer.send('device-action', {
        nodeId: currentNode.id,
        action: 'save-interface',
        payload: {
          portName: selectedPortName,
          ip: ipInp?.value.trim() || '',
          mask: maskInp?.value.trim() || '255.255.255.0',
          status: chkOn?.checked ? 'UP' : 'DOWN'
        }
      });

      // Update IOS Live Output preview
      const iosPre = document.getElementById('cfg-ios-commands-output');
      if (iosPre) {
        const host = currentNode.cliState?.hostname || currentNode.name || 'Router';
        iosPre.textContent = `! Generated Cisco IOS Configuration\n${host}#configure terminal\n${host}(config)#interface ${selectedPortName}\n${host}(config-if)#ip address ${ipInp?.value || '0.0.0.0'} ${maskInp?.value || '255.255.255.0'}\n${host}(config-if)#${chkOn?.checked ? 'no shutdown' : 'shutdown'}\n${host}(config-if)#end\n${host}#`;
      }
    };
  }
}

// ==========================================
// 3. CLI PANE
// ==========================================
function renderCli() {
  if (!currentNode) return;
  const screen = document.getElementById('dialog-cli-screen');
  const promptEl = document.getElementById('dialog-cli-prompt');
  const input = document.getElementById('dialog-cli-input');
  const sendBtn = document.getElementById('btn-dialog-cli-send');
  const clearBtn = document.getElementById('btn-dialog-cli-clear');

  const host = currentNode.cliState?.hostname || currentNode.name || 'Router';
  if (promptEl) promptEl.innerText = currentNode.cliPrompt || `${host}>`;

  if (screen) {
    if (!screen.innerHTML.trim()) {
      screen.innerHTML = `
<div class="cli-line banner">Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.7(3)M2</div>
<div class="cli-line banner">Technical Support: http://www.cisco.com/techsupport</div>
<div class="cli-line banner">Copyright (c) 1986-2026 by Cisco Systems, Inc.</div>
<div class="cli-line banner">Compiled Sat 15-Jan-26 14:22 by prod_rel_team</div>
<br>
<div class="cli-line prompt-initial">Press RETURN to get started!</div>
      `;
    }
  }

  const sendCommand = () => {
    if (!input) return;
    const cmd = input.value.trim();
    if (cmd) {
      cliHistory.push(cmd);
      cliHistoryIndex = cliHistory.length;
    }
    input.value = '';

    ipcRenderer.send('device-action', {
      nodeId: currentNode.id,
      action: 'cli-command',
      payload: { cmd }
    });
  };

  if (input) {
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        sendCommand();
      } else if (e.key === 'ArrowUp') {
        if (cliHistory.length > 0 && cliHistoryIndex > 0) {
          cliHistoryIndex--;
          input.value = cliHistory[cliHistoryIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        if (cliHistoryIndex < cliHistory.length - 1) {
          cliHistoryIndex++;
          input.value = cliHistory[cliHistoryIndex] || '';
        } else {
          cliHistoryIndex = cliHistory.length;
          input.value = '';
        }
      }
    };
  }

  if (sendBtn) sendBtn.onclick = sendCommand;

  if (clearBtn && screen) {
    clearBtn.onclick = () => {
      screen.innerHTML = '';
      input?.focus();
    };
  }
}

// ==========================================
// 4. ATTRIBUTES PANE
// ==========================================
function renderAttributes() {
  if (!currentNode) return;
  const grid = document.getElementById('attributes-grid-fields');
  if (grid) {
    grid.innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Modelo de Hardware:</label>
          <input type="text" readonly value="${currentNode.modelName || currentNode.name}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#38bdf8; font-size:11px; font-weight:700; border-radius:4px;">
        </div>
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Número de Serie (Serial Number):</label>
          <input type="text" readonly value="${currentNode.serialNumber || 'FOC2438L' + (currentNode.id || '01')}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#f8fafc; font-family:monospace; font-size:11px; border-radius:4px;">
        </div>
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">ID Seguimiento Inventario (Asset Tag):</label>
          <input type="text" id="attr-standalone-assettag" value="${currentNode.assetTag || 'CISCO-AST-9021'}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#22c55e; font-family:monospace; font-size:11px; border-radius:4px;">
        </div>
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Ubicación Física (Rack / Sala):</label>
          <input type="text" id="attr-standalone-location" value="${currentNode.rackLocation || 'Rack Principal / U-14'}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#f8fafc; font-size:11px; border-radius:4px;">
        </div>
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Dirección MAC Base:</label>
          <input type="text" readonly value="${Object.values(currentNode.interfaces || {})[0]?.mac || '00:1A:2B:3C:4D:5E'}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#94a3b8; font-family:monospace; font-size:11px; border-radius:4px;">
        </div>
        <div>
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Consumo Eléctrico / MTBF:</label>
          <input type="text" readonly value="${currentNode.powerWatts || 60}W (MTBF: 350,000 hrs)" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#f8fafc; font-size:11px; border-radius:4px;">
        </div>
        <div style="grid-column: span 2;">
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Versión de Firmware / Cisco IOS Release:</label>
          <input type="text" readonly value="${currentNode.iosVersion || 'Cisco IOS 15.7(3)M2 Advanced Enterprise'}" style="width:100%; padding:5px 8px; background:#0f172a; border:1px solid #334155; color:#cbd5e1; font-family:monospace; font-size:11px; border-radius:4px;">
        </div>
        <div style="grid-column: span 2;">
          <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Notas Administrativas / Descripción Técnica:</label>
          <textarea id="attr-standalone-notes" rows="3" style="width:100%; padding:6px 8px; background:#0f172a; border:1px solid #334155; color:#cbd5e1; font-size:11px; border-radius:4px; box-sizing:border-box;">${currentNode.notes || ''}</textarea>
        </div>
      </div>
    `;
  }

  const saveBtn = document.getElementById('btn-save-attributes');
  if (saveBtn) {
    saveBtn.onclick = () => {
      ipcRenderer.send('device-action', {
        nodeId: currentNode.id,
        action: 'save-attributes',
        payload: {
          assetTag: document.getElementById('attr-standalone-assettag')?.value || '',
          rackLocation: document.getElementById('attr-standalone-location')?.value || '',
          notes: document.getElementById('attr-standalone-notes')?.value || ''
        }
      });
      (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.('Atributos de ' + currentNode.name + ' guardados con éxito.', 'Atributos Guardados');
    };
  }
}

// ==========================================
// 5. DESKTOP PANE (17 CISCO APPS)
// ==========================================
function renderDesktop() {
  const pane = document.getElementById('devpane-desktop');
  if (!pane) return;

  const apps = [
    { id: 'ipcfg', name: 'IP Configuration', icon: '🌐' },
    { id: 'cmd', name: 'Command Prompt', icon: '💻' },
    { id: 'browser', name: 'Web Browser', icon: '🌍' },
    { id: 'terminal', name: 'Terminal', icon: '⌨️' },
    { id: 'wireless', name: 'PC Wireless', icon: '📶' },
    { id: 'vpn', name: 'VPN', icon: '🔒' },
    { id: 'traffic', name: 'Traffic Generator', icon: '📊' },
    { id: 'mib', name: 'MIB Browser', icon: '📋' },
    { id: 'phone', name: 'Cisco IP Communicator', icon: '📞' },
    { id: 'email', name: 'Email Client', icon: '✉️' },
    { id: 'pppoe', name: 'PPPoE Dialer', icon: '🔌' },
    { id: 'textedit', name: 'Text Editor', icon: '📝' },
    { id: 'services', name: 'Software Manager', icon: '💾' },
    { id: 'bluetooth', name: 'Bluetooth', icon: '📡' },
    { id: 'sniffer', name: 'Sniffer Packet Analyzer', icon: '🔬' },
    { id: 'iotmon', name: 'IoT Monitor', icon: '🎛️' },
    { id: 'dialup', name: 'Dial-up', icon: '📠' }
  ];

  pane.innerHTML = `
    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:14px; padding:10px;">
      ${apps.map(a => `
        <div class="cisco-desktop-app-card" data-appid="${a.id}" style="background:#121824; border:1px solid #222f46; border-radius:6px; padding:14px 10px; display:flex; flex-direction:column; align-items:center; gap:8px; cursor:pointer; text-align:center; transition:all 0.15s ease;">
          <span style="font-size:26px;">${a.icon}</span>
          <span style="font-size:11px; font-weight:600; color:#f8fafc;">${a.name}</span>
        </div>
      `).join('')}
    </div>
  `;

  pane.querySelectorAll('.cisco-desktop-app-card').forEach(c => {
    c.onmouseenter = () => { c.style.background = '#1e293b'; c.style.borderColor = '#ea7600'; };
    c.onmouseleave = () => { c.style.background = '#121824'; c.style.borderColor = '#222f46'; };
    c.onclick = () => {
      const appName = c.querySelector('span:last-child').innerText;
      if (c.dataset.appid === 'ipcfg') {
        switchTab('config');
      } else if (c.dataset.appid === 'cmd' || c.dataset.appid === 'terminal') {
        switchTab('cli');
      } else {
        (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.(`Iniciando aplicación: ${appName} en ${currentNode.name}...`, 'Aplicación');
      }
    };
  });
}

// ==========================================
// 6. IOT PANE
// ==========================================
function renderIoT() {
  const saveBtn = document.getElementById('btn-save-iot-cfg');
  if (saveBtn) {
    saveBtn.onclick = () => {
      (window.jaspeModal?.alert || window.opener?.jaspeModal?.alert)?.('Configuración IoT guardada.', 'IoT Guardado');
    };
  }
}
