/**
 * CiscoDeviceDialogManager.js
 * 
 * Multi-Window Desktop Window Manager for Cisco Packet Tracer
 * - Independent floating windows for each opened device (multiple devices simultaneously open).
 * - Draggable by window header, with min/max/close controls and z-index focus layering.
 * - Single active interface highlight bug fixed across all device windows.
 * - Complete isolation of CLI consoles, Desktop OS apps, Config GUI, Services, Wi-Fi Web GUI, and IoT.
 */

class CiscoDeviceWindowInstance {
  constructor(manager, app, node, overlayEl) {
    this.manager = manager;
    this.app = app;
    this.node = node;
    this.overlay = overlayEl;
    this.box = overlayEl.querySelector('.modal-box');
    this.selectedInterface = null;
    this.cliHistoryIndex = -1;
    this.activeTab = 'physical';

    // Register instance early so renderHardwareFaceplate can find this window during init
    this.manager.windows.set(this.node.id, this);

    this.init();
  }

  get(name) {
    return this.box.querySelector('[data-field="' + name + '"]') ||
      this.box.querySelector('#' + name + '-' + this.node.id) ||
      this.box.querySelector('#' + name) ||
      this.overlay.querySelector('[data-field="' + name + '"]');
  }

  getAll(selector) {
    return this.box.querySelectorAll(selector);
  }

  show() {
    this.overlay.classList.remove('hidden');
    this.overlay.style.display = '';
    this.box.classList.remove('minimized');
    this.box.style.display = '';
    const taskbar = document.getElementById('pt-minimized-taskbar');
    if (taskbar) {
      const pill = taskbar.querySelector('.minimized-window-bar[data-overlay-id="' + this.overlay.id + '"]');
      if (pill) pill.remove();
    }
    this.syncReadOnlyObserverState();
  }

  isReadOnlyMode() {
    const collab = window.collaborationEngine;
    const collabLocked = Boolean(
      collab?.activeCollabRoom &&
      collab?.enforcedRoomPermissions &&
      !collab.canUserPerform('canAddNodes') &&
      !collab.canUserPerform('canMoveNodes') &&
      !collab.canUserPerform('canConnectCables')
    );
    return Boolean(this.app?.canvasRenderer?.isReadOnly || this.app?.canvasRenderer?.isLockedByBroadcast || collabLocked);
  }

  syncReadOnlyObserverState() {
    const ro = this.isReadOnlyMode();
    this.box.querySelectorAll('input, select, textarea, button').forEach(el => {
      // Always allow window controls and tab switching
      if (el.closest('.device-dialog-header') || el.closest('.modal-header') || el.classList.contains('dev-dialog-tab')) {
        return;
      }
      if (ro) {
        if (el.dataset.wasDisabledBeforeRo === undefined) {
          el.dataset.wasDisabledBeforeRo = el.disabled ? '1' : '0';
        }
        el.disabled = true;
      } else if (el.dataset.wasDisabledBeforeRo !== undefined) {
        el.disabled = el.dataset.wasDisabledBeforeRo === '1';
        delete el.dataset.wasDisabledBeforeRo;
      }
    });
  }

  hide() {
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
  }

  destroy() {
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.overlay.remove();
    const taskbar = document.getElementById('pt-minimized-taskbar');
    if (taskbar) {
      const pill = taskbar.querySelector('.minimized-window-bar[data-overlay-id="' + this.overlay.id + '"]');
      if (pill) pill.remove();
    }
  }

  bringToFront() {
    this.app.bringToFront(this.overlay);
  }

  minimize() {
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
    this.box.classList.add('minimized');
    this.box.style.display = 'none';
    this.app._createMinimizedDockItem(this.overlay, this.box);
  }

  toggleMaximize() {
    this.box.classList.toggle('maximized');
    this.box.classList.remove('minimized');
    if (this.box.classList.contains('maximized')) {
      this.box.dataset.prevLeft = this.box.style.left;
      this.box.dataset.prevTop = this.box.style.top;
      this.box.dataset.prevWidth = this.box.style.width;
      this.box.dataset.prevHeight = this.box.style.height;
      this.box.style.position = 'fixed';
      this.box.style.left = '10px';
      this.box.style.top = '10px';
      this.box.style.setProperty('width', 'calc(100vw - 20px)', 'important');
      this.box.style.setProperty('height', 'calc(100vh - 40px)', 'important');
    } else {
      this.box.style.left = this.box.dataset.prevLeft || '';
      this.box.style.top = this.box.dataset.prevTop || '';
      this.box.style.setProperty('width', this.box.dataset.prevWidth || '860px', 'important');
      this.box.style.setProperty('height', this.box.dataset.prevHeight || '650px', 'important');
    }
  }

  setPosition(x, y) {
    this.box.style.position = 'fixed';
    this.box.style.left = x + 'px';
    this.box.style.top = y + 'px';
    this.box.style.margin = '0';
    this.box.style.transform = 'none';
  }

  updateTitle() {
    const titleEl = this.get('device-dialog-name');
    if (titleEl) {
      const model = (this.node.modelName || '').trim();
      const name = (this.node.name || '').trim();
      if (!model || model.toLowerCase() === name.toLowerCase() || name.toLowerCase().includes(model.toLowerCase())) {
        titleEl.innerText = name || model || 'Dispositivo Cisco';
      } else {
        titleEl.innerText = `${model} - ${name}`;
      }
    }
    const iconEl = this.get('device-dialog-icon');
    if (iconEl) {
      iconEl.innerHTML = (typeof getDeviceVectorSVG === 'function')
        ? getDeviceVectorSVG(this.node.type, this.node.name, this.node.color, 24)
        : (this.node.icon || '🌐');
    }
  }

  init() {
    this.updateTitle();
    this.setupWindowControls();
    this.setupTabs();
    this.setupPhysical();
    this.setupConfig();
    this.setupCli();
    this.setupServices();
    this.setupGui();
    this.setupIoT();
    this.syncReadOnlyObserverState();
    this.box.addEventListener('change', () => {
      if (!this.app?.canvasRenderer?.isModificationBlocked?.()) {
        window.collaborationEngine?.pushLocalTopologyChange?.();
      }
    });
  }

  setupWindowControls() {
    this.box.addEventListener('mousedown', () => {
      this.bringToFront();
    });

    if (window.makeWindowResizable) {
      window.makeWindowResizable(this.box, { minWidth: 540, minHeight: 400 });
    }

    const closeBtn = this.box.querySelector('.win-btn-close') || this.box.querySelector('.modal-close');
    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hide();
    });

    this.box.querySelector('.win-btn-min')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.minimize();
    });

    this.box.querySelector('.win-btn-max')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMaximize();
    });

    const header = this.box.querySelector('.device-dialog-header') || this.box.querySelector('.modal-header');
    if (header) {
      let isDragging = false;
      let startX, startY, origX, origY;

      header.addEventListener('mousedown', (e) => {
        if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
        if (this.box.classList.contains('maximized')) return;

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;

        const rect = this.box.getBoundingClientRect();
        origX = rect.left;
        origY = rect.top;

        this.box.style.position = 'fixed';
        this.box.style.left = origX + 'px';
        this.box.style.top = origY + 'px';
        this.box.style.margin = '0';
        this.box.style.transform = 'none';

        const onMouseMove = (ev) => {
          if (!isDragging) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          this.box.style.left = Math.max(10, Math.min(window.innerWidth - 80, origX + dx)) + 'px';
          this.box.style.top = Math.max(36, Math.min(window.innerHeight - 50, origY + dy)) + 'px';
        };

        const onMouseUp = () => {
          isDragging = false;
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      });
    }
  }

  setupTabs() {
    const info = this.manager.getCategoryInfo(this.node);

    const cliTabBtn = this.box.querySelector('.dev-dialog-tab[data-devtab="cli"]');
    if (cliTabBtn) {
      const showCli = info.isRouter || info.isSwitch || info.isSecurity || info.isIoTMicrocontroller;
      cliTabBtn.classList.toggle('hidden', !showCli);
    }

    const desktopTabBtn = this.get('devtab-btn-desktop');
    if (desktopTabBtn) {
      const showDesktop = info.isHost || info.isServer || info.isSniffer || info.isVoIP;
      desktopTabBtn.classList.toggle('hidden', !showDesktop);
      if (showDesktop) {
        if (info.isSniffer) desktopTabBtn.innerText = 'Sniffer Capture';
        else if (info.isVoIP) desktopTabBtn.innerText = 'VoIP Phone';
        else if (info.isMobile) desktopTabBtn.innerText = (this.node.type === 'tablet' ? 'Tablet OS' : 'Smartphone OS');
        else desktopTabBtn.innerText = 'Desktop (Escritorio OS)';
      }
    }

    this.get('devtab-btn-services')?.classList.toggle('hidden', !(info.isServer || info.isCellular));
    this.get('devtab-btn-gui')?.classList.toggle('hidden', !info.isWirelessRouter);
    this.get('devtab-btn-iot')?.classList.toggle('hidden', !(info.isIoT || info.isIoTMicrocontroller));

    const attrTabBtn = this.get('devtab-btn-attributes');
    if (attrTabBtn) {
      attrTabBtn.classList.remove('hidden');
    }

    this.getAll('.dev-dialog-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.switchTab(tab.dataset.devtab);
      });
    });
  }

  switchTab(targetTab) {
    this.activeTab = targetTab;
    this.getAll('.dev-dialog-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.devtab === targetTab);
    });

    this.getAll('.dev-dialog-pane').forEach(p => {
      const match = (p.dataset.devpane === targetTab) ||
        (p.id === 'devpane-' + targetTab) ||
        (p.id === 'devpane-' + targetTab + '-' + this.node.id);
      p.classList.toggle('active', match);
      p.style.display = match ? 'flex' : 'none';
    });

    if (targetTab === 'desktop') {
      this.renderDesktop();
    } else if (targetTab === 'physical') {
      this.renderPhysical();
    } else if (targetTab === 'cli') {
      this.get('dialog-cli-input')?.focus();
    } else if (targetTab === 'attributes') {
      this.renderAttributes();
    } else if (targetTab === 'gui') {
      const guiPane = this.get('devpane-gui');
      if (guiPane) {
        guiPane.style.setProperty('display', 'flex', 'important');
        guiPane.style.setProperty('flex-direction', 'column', 'important');
        guiPane.style.setProperty('width', '100%', 'important');
        guiPane.style.setProperty('height', '100%', 'important');
        guiPane.style.setProperty('box-sizing', 'border-box', 'important');
        const inner = guiPane.firstElementChild;
        if (inner) {
          inner.style.setProperty('width', '100%', 'important');
          inner.style.setProperty('flex', '1', 'important');
          inner.style.setProperty('min-width', '0', 'important');
          inner.style.setProperty('box-sizing', 'border-box', 'important');
        }
      }
    }
  }

  logIosCommand(commandText) {
    if (!this.iosCommandsHistory) {
      const host = this.node.cliState?.hostname || this.node.name || 'Router';
      this.iosCommandsHistory = [
        '!',
        '! Cisco IOS Software CLI Synchronizer',
        '! Current Device: ' + host,
        host + '#configure terminal',
        'Enter configuration commands, one per line. End with CNTL/Z.'
      ];
    }
    const lines = commandText.split('\n');
    lines.forEach(l => {
      if (l.trim()) this.iosCommandsHistory.push(l);
    });
    const outEl = this.get('cfg-ios-commands-output');
    if (outEl) {
      const host = this.node.cliState?.hostname || this.node.name || 'Router';
      outEl.textContent = this.iosCommandsHistory.slice(-25).join('\n') + '\n' + host + '(config)#';
      outEl.scrollTop = outEl.scrollHeight;
    }
  }

  setupDeviceClock() {
    const clockEl = this.get('cfg-device-clock');
    if (!clockEl) return;
    const formatClock = () => {
      const now = new Date();
      const pad = (v) => String(v).padStart(2, '0');
      const timeStr = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${timeStr} ${days[now.getUTCDay()]} ${months[now.getUTCMonth()]} ${now.getUTCDate()} ${now.getUTCFullYear()} UTC`;
    };
    clockEl.value = formatClock();
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.clockInterval = setInterval(() => {
      if (clockEl.isConnected) {
        clockEl.value = formatClock();
      } else {
        clearInterval(this.clockInterval);
      }
    }, 1000);
  }

  renderAttributes() {
    const fieldsContainer = this.get('attributes-grid-fields');
    if (!fieldsContainer) return;
    const info = this.manager.getCategoryInfo(this.node);
    const n = this.node;

    if (!n.serialNumber) {
      const hash = Math.abs((n.id || 'cisco').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 0));
      n.serialNumber = 'FOC' + (hash % 8999999 + 1000000) + 'X';
    }
    if (!n.assetTag) {
      n.assetTag = 'INV-CISCO-' + String(n.id).slice(-4).padStart(4, '0').toUpperCase();
    }
    if (!n.rackLocation) {
      n.rackLocation = 'Rack Principal - Bahía U' + (Math.abs(n.serialNumber.charCodeAt(3) % 24) + 1);
    }
    if (!n.iosVersion) {
      if (info.isSwitch) {
        n.iosVersion = 'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.2(2)E9';
      } else if (info.isRouter) {
        n.iosVersion = 'Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.7(3)M2, RELEASE SOFTWARE (fc2)';
      } else if (info.isServer) {
        n.iosVersion = 'Red Hat Enterprise Linux Server release 9.2 (Plow) / Kernel 5.14';
      } else if (info.isIoT || info.isIoTMicrocontroller) {
        n.iosVersion = 'Cisco Embedded IoT OS v3.4.1 (MicroPython RTOS Engine)';
      } else {
        n.iosVersion = 'Generic Cisco IOS Platform Emulator 2026';
      }
    }
    if (!n.powerWatts) {
      n.powerWatts = info.isSwitch ? '45W (100-240VAC)' : (info.isRouter ? '60W (100-240VAC)' : (info.isServer ? '350W Redundant PSU' : (info.isIoT ? '5W (12VDC)' : '180W ATX')));
    }
    if (!n.mtbf) {
      n.mtbf = '240,000 Horas (MTBF Telcordia SR-332)';
    }

    const firstIface = Object.values(n.interfaces || {})[0] || {};
    const baseMac = firstIface.mac || '0001.C7D4.1A00';

    fieldsContainer.innerHTML = `
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Modelo de Hardware:</label>
        <input type="text" class="text-input" readonly value="${n.modelName || n.name}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#38bdf8;font-size:11px;font-weight:700;border-radius:3px;">
      </div>
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Número de Serie (Serial Number):</label>
        <input type="text" class="text-input" readonly value="${n.serialNumber}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#f8fafc;font-family:monospace;font-size:11px;border-radius:3px;">
      </div>
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">ID Seguimiento Inventario (Asset Tag):</label>
        <input type="text" id="attr-field-assettag" value="${n.assetTag}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#22c55e;font-family:monospace;font-size:11px;border-radius:3px;">
      </div>
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Ubicación Física (Rack / Sala):</label>
        <input type="text" id="attr-field-location" value="${n.rackLocation}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#f8fafc;font-size:11px;border-radius:3px;">
      </div>
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Dirección MAC Base:</label>
        <input type="text" readonly value="${baseMac}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#94a3b8;font-family:monospace;font-size:11px;border-radius:3px;">
      </div>
      <div>
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Consumo Eléctrico / MTBF:</label>
        <input type="text" readonly value="${n.powerWatts} | ${n.mtbf}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#f8fafc;font-size:11px;border-radius:3px;">
      </div>
      <div style="grid-column: span 2;">
        <label style="font-size:10px;color:#94a3b8;display:block;margin-bottom:2px">Versión de Firmware / Cisco IOS Release:</label>
        <input type="text" readonly value="${n.iosVersion}" style="width:100%;padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#cbd5e1;font-family:monospace;font-size:10.5px;border-radius:3px;">
      </div>
    `;

    const notesEl = this.get('attr-device-notes');
    if (notesEl) {
      notesEl.value = n.notes || '';
    }

    const btnSave = this.get('btn-save-attributes');
    if (btnSave && !btnSave._bound) {
      btnSave._bound = true;
      btnSave.addEventListener('click', () => {
        n.assetTag = this.get('attr-field-assettag')?.value.trim() || n.assetTag;
        n.rackLocation = this.get('attr-field-location')?.value.trim() || n.rackLocation;
        if (notesEl) n.notes = notesEl.value;
        this.app.saveUndoSnapshot();
        this.app._showToast('Atributos de ' + n.name + ' guardados con éxito.', 'success');
      });
    }
  }

  setupPhysical() {
    const powerBtn = this.get('btn-hw-power-toggle');
    if (powerBtn) {
      this.updatePowerButtonState(powerBtn);
      powerBtn.addEventListener('click', () => {
        if (this.isReadOnlyMode()) {
          this.app?._showToast?.('Modo solo lectura: no tienes permisos para encender/apagar equipos.', 'warning');
          return;
        }
        this.app.toggleNodePower?.(this.node);
        this.updatePowerButtonState(powerBtn);
        const fp = this.get('hw-faceplate-graphic');
        if (fp?.querySelector('.phys3d-stage, .phys3d-canvas-host')) {
          fp._applyPowerSwitchAnim?.();
        } else {
          this.renderPhysical();
        }
      });
    }
    this.renderPhysical();
  }

  updatePowerButtonState(powerBtn) {
    if (!powerBtn) return;
    if (this.node.bootState === 'booting') {
      const dots = this.node.bootDots || 'Encendiendo...';
      powerBtn.classList.remove('active');
      powerBtn.innerText = `⏳ ${dots}`;
      powerBtn.style.setProperty('background-color', 'rgba(234, 179, 8, 0.28)', 'important');
      powerBtn.style.setProperty('border-color', '#eab308', 'important');
      powerBtn.style.setProperty('color', '#fef08a', 'important');
      return;
    }
    powerBtn.classList.toggle('active', Boolean(this.node.powerOn));
    powerBtn.innerText = this.node.powerOn ? '⚡ ON / ENCENDIDO' : '🔌 OFF / APAGADO';
    if (this.node.powerOn) {
      powerBtn.style.setProperty('background-color', 'rgba(78, 180, 93, 0.25)', 'important');
      powerBtn.style.setProperty('border-color', 'var(--blender-green)', 'important');
      powerBtn.style.setProperty('color', '#a7f3d0', 'important');
    } else {
      powerBtn.style.setProperty('background-color', 'rgba(211, 60, 60, 0.25)', 'important');
      powerBtn.style.setProperty('border-color', 'var(--blender-red)', 'important');
      powerBtn.style.setProperty('color', '#fca5a5', 'important');
    }
  }

  renderPhysical() {
    const faceplate = this.get('hw-faceplate-graphic');
    const modulesContainer = this.get('hw-modules-list-container');
    if (faceplate && this.app.renderHardwareFaceplate) {
      this.app.renderHardwareFaceplate(this.node, faceplate, modulesContainer);
    }
  }

  setupConfig() {
    const info = this.manager.getCategoryInfo(this.node);
    const host = this.node.cliState?.hostname || this.node.name || 'Router';

    this.get('cfg-sec-routing')?.classList.toggle('hidden', !info.isRouter);
    this.get('cfg-sec-switching')?.classList.toggle('hidden', !info.isSwitch);

    this.getAll('.cfg-nav-item').forEach(btn => {
      if (btn.dataset.cfgview !== 'interface') {
        btn.addEventListener('click', () => {
          this.activateCfgSubview(btn.dataset.cfgview);
        });
      }
    });

    this.populateInterfaceNavList();
    this.activateCfgSubview('settings');

    // Live clock setup
    this.setupDeviceClock();

    // Top pin (Always on Top)
    const topChk = this.get('cfg-chk-always-on-top');
    if (topChk) {
      topChk.checked = Boolean(this.isAlwaysOnTop);
      topChk.addEventListener('change', () => {
        this.isAlwaysOnTop = topChk.checked;
        if (this.isAlwaysOnTop) {
          this.overlay.style.zIndex = '999999';
          this.box.style.boxShadow = '0 0 20px rgba(234, 118, 0, 0.4)';
          this.app._showToast(this.node.name + ': Modo Siempre al Frente (Top) activado.', 'info');
        } else {
          this.overlay.style.zIndex = '';
          this.box.style.boxShadow = '';
        }
      });
    }

    // Copy IOS commands button
    this.get('btn-cfg-copy-ios')?.addEventListener('click', () => {
      const text = (this.iosCommandsHistory || []).join('\n');
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.app._showToast('Comandos Cisco IOS copiados al portapapeles.', 'success');
        }).catch(() => {
          this.app._showToast('Error al copiar comandos IOS.', 'warning');
        });
      }
    });

    const dispNameEl = this.get('cfg-display-name');
    const hostEl = this.get('cfg-hostname');
    const gwEl = this.get('cfg-gateway');
    const dnsEl = this.get('cfg-dns-server');

    if (dispNameEl) dispNameEl.value = this.node.name || '';
    if (hostEl) hostEl.value = host;
    if (gwEl) gwEl.value = this.node.defaultGateway || '';
    if (dnsEl) dnsEl.value = this.node.dnsServer || '';

    // NVRAM Save & Erase
    this.get('btn-cfg-save-startup')?.addEventListener('click', () => {
      this.logIosCommand(`${host}#copy running-config startup-config\nDestination filename [startup-config]? \nBuilding configuration...\n[OK]`);
      this.app._showToast('💾 [OK] Configuración guardada en NVRAM de ' + this.node.name + ' (startup-config)', 'success');
    });

    this.get('btn-cfg-erase-startup')?.addEventListener('click', () => {
      this.logIosCommand(`${host}#erase startup-config\nErasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete`);
      this.app._showToast('🗑️ [OK] NVRAM startup-config borrada en ' + this.node.name, 'warning');
    });

    // Startup Load & Export
    this.get('btn-cfg-load-startup')?.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.cfg,.txt';
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (re) => {
          this.logIosCommand(`${host}#copy usbflash0:${file.name} startup-config\n[OK] ${file.size} bytes copied`);
          this.app._showToast('Archivo startup-config cargado exitosamente desde ' + file.name, 'success');
        };
        reader.readAsText(file);
      };
      input.click();
    });

    this.get('btn-cfg-export-startup')?.addEventListener('click', () => {
      const cfg = this.app.engine?.getRunningConfig ? this.app.engine.getRunningConfig(this.node.id) : `! Startup config for ${this.node.name}\nhostname ${host}\nend\n`;
      const blob = new Blob([cfg], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${host}_startup-config.cfg`;
      a.click();
      this.logIosCommand(`${host}#copy startup-config tftp://backup/${host}_startup-config.cfg\n[OK] Export completed`);
      this.app._showToast('Archivo startup-config exportado: ' + host + '_startup-config.cfg', 'success');
    });

    // Running Config Export & Merge
    this.get('btn-show-runconfig-modal')?.addEventListener('click', () => {
      const cfg = this.app.engine?.getRunningConfig ? this.app.engine.getRunningConfig(this.node.id) : `! Running config for ${this.node.name}\nhostname ${host}\nend\n`;
      const blob = new Blob([cfg], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${host}_running-config.cfg`;
      a.click();
      this.logIosCommand(`${host}#show running-config\nBuilding configuration...\n[OK] Running config exported`);
      this.app._showToast('Archivo running-config exportado: ' + host + '_running-config.cfg', 'success');
    });

    this.get('btn-cfg-merge-running')?.addEventListener('click', async () => {
      const mergeText = await window.jaspeModal.prompt('Pegue los comandos Cisco IOS a combinar con running-config de ' + host + ':', '', 'Combinar Running-Config');
      if (mergeText && mergeText.trim()) {
        this.logIosCommand(mergeText.trim());
        this.app._showToast('Comandos combinados en running-config de ' + host, 'success');
      }
    });

    // Save Global Config
    this.get('btn-save-cfg-gui')?.addEventListener('click', () => {
      if (this.isReadOnlyMode()) {
        this.app?._showToast?.('Modo solo lectura: no tienes permisos para guardar cambios de configuración.', 'warning');
        return;
      }
      this.app.saveUndoSnapshot();
      const oldHost = this.node.cliState?.hostname || this.node.name;
      if (dispNameEl) this.node.name = dispNameEl.value.trim() || this.node.name;
      if (hostEl) {
        this.node.cliState = this.node.cliState || {};
        this.node.cliState.hostname = hostEl.value.trim() || this.node.name;
      }
      if (gwEl) this.node.defaultGateway = gwEl.value.trim();
      if (dnsEl) this.node.dnsServer = dnsEl.value.trim();

      const newHost = this.node.cliState?.hostname || this.node.name;
      if (newHost !== oldHost) {
        this.logIosCommand(`${oldHost}(config)#hostname ${newHost}`);
      }
      if (gwEl && gwEl.value.trim()) {
        this.logIosCommand(`${newHost}(config)#ip default-gateway ${gwEl.value.trim()}`);
      }
      if (dnsEl && dnsEl.value.trim()) {
        this.logIosCommand(`${newHost}(config)#ip name-server ${dnsEl.value.trim()}`);
      }

      this.updateTitle();
      this.app.updateDiagnosticsUI?.();
      this.app.updatePropertiesUI?.(this.node);
      this.app.updateOutlinerUI?.();
      this.app.canvasRenderer?.render();
      this.app._showToast('💾 Configuración global guardada en ' + this.node.name + '.', 'success');
    });

    // Algorithm Settings Setup
    const backoffSel = this.get('algo-backoff-type');
    const retriesInp = this.get('algo-max-retries');
    const slotTimeInp = this.get('algo-slot-time');
    const macAgingInp = this.get('algo-mac-aging');
    const arpTimeoutInp = this.get('algo-arp-timeout');

    this.node.algorithmSettings = this.node.algorithmSettings || {
      backoff: 'csma_cd',
      retries: 16,
      slotTime: 512,
      macAging: 300,
      arpTimeout: 14400
    };

    if (backoffSel) backoffSel.value = this.node.algorithmSettings.backoff;
    if (retriesInp) retriesInp.value = this.node.algorithmSettings.retries;
    if (slotTimeInp) slotTimeInp.value = this.node.algorithmSettings.slotTime;
    if (macAgingInp) macAgingInp.value = this.node.algorithmSettings.macAging;
    if (arpTimeoutInp) arpTimeoutInp.value = this.node.algorithmSettings.arpTimeout;

    this.get('btn-save-algo-settings')?.addEventListener('click', () => {
      this.node.algorithmSettings = {
        backoff: backoffSel?.value || 'csma_cd',
        retries: parseInt(retriesInp?.value) || 16,
        slotTime: parseInt(slotTimeInp?.value) || 512,
        macAging: parseInt(macAgingInp?.value) || 300,
        arpTimeout: parseInt(arpTimeoutInp?.value) || 14400
      };
      this.logIosCommand(`${host}(config)#mac address-table aging-time ${this.node.algorithmSettings.macAging}`);
      this.logIosCommand(`${host}(config)#arp timeout ${this.node.algorithmSettings.arpTimeout}`);
      this.app.saveUndoSnapshot();
      this.app._showToast('Parámetros de algoritmos guardados en ' + this.node.name, 'success');
    });

    if (info.isRouter) {
      this.bindStaticRouting();
      this.bindRipRouting();
      this.renderStaticRoutes();
      this.renderRipNetworks();
    }
    if (info.isSwitch) {
      this.bindVlanDatabase();
      this.renderVlanDatabase();
    }

    this.bindInterfaceSettings();
  }

  populateInterfaceNavList() {
    const navList = this.get('cfg-iface-nav-list');
    const ifaceSel = this.get('cfg-interface-select');
    if (!navList) return;
    navList.innerHTML = '';

    const ifaceKeys = Object.keys(this.node.interfaces || {});
    if (ifaceSel) {
      ifaceSel.innerHTML = ifaceKeys.map(k => '<option value="' + k + '">' + k + '</option>').join('');
    }

    ifaceKeys.forEach((ifaceName) => {
      const item = document.createElement('div');
      item.className = 'cfg-nav-item';
      item.dataset.cfgview = 'interface';
      item.dataset.iface = ifaceName;
      item.style.padding = '6px 14px';
      item.style.fontSize = '11px';
      item.style.cursor = 'pointer';
      item.style.color = '#cbd5e1';
      item.style.borderRadius = '2px';
      item.style.transition = 'all 0.15s ease';
      item.innerHTML = ifaceName;

      item.addEventListener('click', () => {
        this.selectedInterface = ifaceName;
        this.activateCfgSubview('interface', ifaceName);
        this.loadInterfaceData(ifaceName);
      });

      navList.appendChild(item);
    });

    if (ifaceKeys.length > 0 && !this.selectedInterface) {
      this.selectedInterface = ifaceKeys[0];
    }
  }

  /**
   * Activates configuration subviews with SINGLE interface active highlight fix!
   * Only the selected interface receives active blue styling when interface view is open.
   */
  activateCfgSubview(viewName, ifaceName = null) {
    if (ifaceName) {
      this.selectedInterface = ifaceName;
    }
    const currentIface = this.selectedInterface;

    this.getAll('.cfg-nav-item').forEach(b => {
      let isMatch = false;
      if (b.dataset.cfgview === 'interface') {
        // ONLY the single selected interface receives active highlight!
        isMatch = (viewName === 'interface' && b.dataset.iface === currentIface);
      } else {
        isMatch = (b.dataset.cfgview === viewName);
      }

      b.classList.toggle('active', isMatch);
      if (isMatch) {
        b.style.background = 'rgba(56,189,248,0.2)';
        b.style.borderLeft = '3px solid #38bdf8';
        b.style.color = '#f8fafc';
        b.style.fontWeight = '700';
      } else {
        b.style.background = 'transparent';
        b.style.borderLeft = '3px solid transparent';
        b.style.color = '#cbd5e1';
        b.style.fontWeight = 'normal';
      }
    });

    this.getAll('.cfg-subview').forEach(v => v.classList.add('hidden'));
    const target = this.get('cfg-view-' + viewName);
    if (target) target.classList.remove('hidden');
  }

  loadInterfaceData(ifaceName) {
    const iface = this.node.interfaces?.[ifaceName];
    if (!iface) return;

    const titleEl = this.get('cfg-iface-current-title');
    if (titleEl) titleEl.innerText = ifaceName + ' (' + this.node.name + ')';

    const toggle = this.get('cfg-port-status-toggle');
    if (toggle) toggle.checked = (iface.status === 'UP');

    const macEl = this.get('cfg-iface-mac');
    if (macEl) macEl.value = iface.mac || ('0001.C7D4.' + Math.floor(Math.random() * 8999 + 1000));

    const bwEl = this.get('cfg-iface-bandwidth');
    if (bwEl) bwEl.value = iface.bandwidth || 'auto';

    const dupEl = this.get('cfg-iface-duplex');
    if (dupEl) dupEl.value = iface.duplex || 'auto';

    const statusLabel = this.get('cfg-port-status-label');
    if (statusLabel) {
      const isUp = (iface.status === 'UP');
      statusLabel.innerText = isUp ? 'Port Status: On' : 'Port Status: Off';
      statusLabel.style.color = isUp ? '#22c55e' : '#ef4444';
    }

    // IPv6 Fields
    const ipv6El = this.get('cfg-ipv6-address');
    const ipv6PrefixEl = this.get('cfg-ipv6-prefix');
    const ipv6LinkLocalEl = this.get('cfg-ipv6-linklocal');
    const ipv6AutoChk = this.get('cfg-ipv6-autoconfig');
    const txRingEl = this.get('cfg-iface-txring');

    if (ipv6El) ipv6El.value = iface.ipv6 || '';
    if (ipv6PrefixEl) ipv6PrefixEl.value = iface.ipv6Prefix || '64';
    if (ipv6LinkLocalEl) ipv6LinkLocalEl.value = iface.ipv6LinkLocal || ('FE80::' + Math.floor(Math.random() * 899 + 100));
    if (ipv6AutoChk) ipv6AutoChk.checked = Boolean(iface.ipv6AutoConfig);
    if (txRingEl) txRingEl.value = iface.txRingLimit || 10;

    const info = this.manager.getCategoryInfo(this.node);
    const ipSec = this.get('cfg-iface-ip-section');
    const swSec = this.get('cfg-iface-switchport-section');

    if (info.isSwitch) {
      if (ipSec) ipSec.classList.add('hidden');
      if (swSec) swSec.classList.remove('hidden');

      const mode = iface.switchportMode || 'access';
      const modeSel = this.get('cfg-switchport-mode');
      if (modeSel) modeSel.value = mode;

      this.get('cfg-wrap-access-vlan')?.classList.toggle('hidden', mode === 'trunk');
      this.get('cfg-wrap-trunk-native')?.classList.toggle('hidden', mode !== 'trunk');

      const vlanSel = this.get('cfg-switchport-vlan');
      if (vlanSel) vlanSel.value = iface.vlan || 1;

      const trunkNatSel = this.get('cfg-trunk-native-vlan');
      if (trunkNatSel) trunkNatSel.value = iface.nativeVlan || 1;
    } else {
      if (ipSec) ipSec.classList.remove('hidden');
      if (swSec) swSec.classList.add('hidden');

      const ipEl = this.get('cfg-ip-address');
      const maskEl = this.get('cfg-subnet-mask');
      if (ipEl) ipEl.value = iface.ip || '';
      if (maskEl) maskEl.value = iface.subnet || iface.mask || '255.255.255.0';

      const isDhcp = Boolean(iface.dhcpEnabled);
      const radioDhcp = this.box.querySelector('input[name="cfg-iface-ip-mode-' + this.node.id + '"][value="dhcp"]') || this.box.querySelector('input[data-original-name="cfg-iface-ip-mode"][value="dhcp"]');
      const radioStatic = this.box.querySelector('input[name="cfg-iface-ip-mode-' + this.node.id + '"][value="static"]') || this.box.querySelector('input[data-original-name="cfg-iface-ip-mode"][value="static"]');
      if (radioDhcp) radioDhcp.checked = isDhcp;
      if (radioStatic) radioStatic.checked = !isDhcp;
    }
  }

  bindInterfaceSettings() {
    const modeSel = this.get('cfg-switchport-mode');
    modeSel?.addEventListener('change', (e) => {
      const isTrunk = (e.target.value === 'trunk');
      this.get('cfg-wrap-access-vlan')?.classList.toggle('hidden', isTrunk);
      this.get('cfg-wrap-trunk-native')?.classList.toggle('hidden', !isTrunk);
    });

    this.get('btn-save-cfg-iface')?.addEventListener('click', () => {
      if (!this.selectedInterface) return;
      const iface = this.node.interfaces[this.selectedInterface];
      if (!iface) return;

      const portStatus = this.get('cfg-port-status-toggle')?.checked;
      iface.status = portStatus ? 'UP' : 'DOWN';
      iface.bandwidth = this.get('cfg-iface-bandwidth')?.value || 'auto';
      iface.duplex = this.get('cfg-iface-duplex')?.value || 'auto';

      const info = this.manager.getCategoryInfo(this.node);
      if (info.isSwitch) {
        iface.switchportMode = this.get('cfg-switchport-mode')?.value || 'access';
        if (iface.switchportMode === 'access') {
          iface.vlan = parseInt(this.get('cfg-switchport-vlan')?.value) || 1;
        } else {
          iface.nativeVlan = parseInt(this.get('cfg-trunk-native-vlan')?.value) || 1;
        }
      } else {
        iface.ip = this.get('cfg-ip-address')?.value.trim() || '';
        iface.subnet = this.get('cfg-subnet-mask')?.value.trim() || '255.255.255.0';
        iface.mask = iface.subnet;
      }

      iface.ipv6 = this.get('cfg-ipv6-address')?.value.trim() || '';
      iface.ipv6Prefix = this.get('cfg-ipv6-prefix')?.value.trim() || '64';
      iface.ipv6LinkLocal = this.get('cfg-ipv6-linklocal')?.value.trim() || '';
      iface.ipv6AutoConfig = Boolean(this.get('cfg-ipv6-autoconfig')?.checked);
      iface.txRingLimit = parseInt(this.get('cfg-iface-txring')?.value) || 10;

      const host = this.node.cliState?.hostname || this.node.name || 'Router';
      this.logIosCommand(`${host}(config)#interface ${this.selectedInterface}`);
      if (portStatus) {
        this.logIosCommand(`${host}(config-if)#no shutdown`);
      } else {
        this.logIosCommand(`${host}(config-if)#shutdown`);
      }
      if (iface.ip) {
        this.logIosCommand(`${host}(config-if)#ip address ${iface.ip} ${iface.subnet || '255.255.255.0'}`);
      }
      if (iface.ipv6) {
        this.logIosCommand(`${host}(config-if)#ipv6 address ${iface.ipv6}/${iface.ipv6Prefix}`);
      }
      if (iface.bandwidth && iface.bandwidth !== 'auto') {
        this.logIosCommand(`${host}(config-if)#speed ${iface.bandwidth}`);
      }
      if (iface.duplex && iface.duplex !== 'auto') {
        this.logIosCommand(`${host}(config-if)#duplex ${iface.duplex}`);
      }

      this.app.saveUndoSnapshot();
      this.app.updateDiagnosticsUI?.();
      this.app.updatePropertiesUI?.(this.node);
      this.app.canvasRenderer?.render();
      this.app._showToast('⚡ Configuración de ' + this.selectedInterface + ' guardada en ' + this.node.name + '.', 'success');
    });
  }

  bindStaticRouting() {
    this.get('btn-add-static-route')?.addEventListener('click', () => {
      const net = this.get('cfg-static-net')?.value.trim();
      const mask = this.get('cfg-static-mask')?.value.trim() || '255.255.255.0';
      const nexthop = this.get('cfg-static-nexthop')?.value.trim();

      if (!net || !nexthop) {
        this.app._showToast('⚠️ Ingrese red destino y siguiente salto.', 'warning');
        return;
      }

      this.node.routingTable = this.node.routingTable || [];
      this.node.routingTable.push({ destination: net, mask: mask, nextHop: nexthop, interface: 'Auto', proto: 'S', adminDist: 1 });
      const host = this.node.cliState?.hostname || this.node.name || 'Router';
      this.logIosCommand(`${host}(config)#ip route ${net} ${mask} ${nexthop}`);
      this.app.saveUndoSnapshot();
      this.renderStaticRoutes();

      const netInp = this.get('cfg-static-net');
      const hopInp = this.get('cfg-static-nexthop');
      if (netInp) netInp.value = '';
      if (hopInp) hopInp.value = '';
      this.app._showToast('📍 Ruta estática a ' + net + ' añadida.', 'success');
    });
  }

  renderStaticRoutes() {
    const tbody = this.get('cfg-static-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const routes = this.node.routingTable || [];

    if (routes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="padding: 10px; text-align: center; color: #64748b;">No hay rutas estáticas configuradas</td></tr>';
      return;
    }

    routes.forEach((r, idx) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
      tr.innerHTML = `
        <td style="padding: 6px 8px; font-family: monospace; color: #38bdf8;">${r.destination}</td>
        <td style="padding: 6px 8px; font-family: monospace; color: #cbd5e1;">${r.mask}</td>
        <td style="padding: 6px 8px; font-family: monospace; color: #22c55e;">${r.nextHop}</td>
        <td style="padding: 6px 8px;">
          <button class="btn-del-static-route" data-idx="${idx}" style="background: #dc2626; border: none; padding: 2px 8px; border-radius: 3px; color: #fff; cursor: pointer; font-size: 10px;">Borrar</button>
        </td>
      `;
      tr.querySelector('.btn-del-static-route')?.addEventListener('click', () => {
        this.node.routingTable.splice(idx, 1);
        this.app.saveUndoSnapshot();
        this.renderStaticRoutes();
        this.app._showToast('Ruta estática ' + r.destination + ' eliminada', 'info');
      });
      tbody.appendChild(tr);
    });
  }

  bindRipRouting() {
    this.get('btn-add-rip-net')?.addEventListener('click', () => {
      const net = this.get('cfg-rip-net')?.value.trim();
      if (!net) {
        this.app._showToast('⚠️ Ingrese una dirección de red para RIP.', 'warning');
        return;
      }
      this.node.ripConfig = this.node.ripConfig || { networks: [] };
      if (!this.node.ripConfig.networks.includes(net)) {
        this.node.ripConfig.networks.push(net);
      }
      const host = this.node.cliState?.hostname || this.node.name || 'Router';
      this.logIosCommand(`${host}(config)#router rip\n${host}(config-router)#version 2\n${host}(config-router)#network ${net}`);
      this.app.saveUndoSnapshot();
      this.renderRipNetworks();
      const ripInp = this.get('cfg-rip-net');
      if (ripInp) ripInp.value = '';
      this.app._showToast('🔄 Red RIP ' + net + ' publicada.', 'success');
    });
  }

  renderRipNetworks() {
    const tbody = this.get('cfg-rip-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const networks = this.node.ripConfig?.networks || [];

    if (networks.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" style="padding: 10px; text-align: center; color: #64748b;">No hay redes RIP configuradas</td></tr>';
      return;
    }

    networks.forEach((net, idx) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
      tr.innerHTML = `
        <td style="padding: 6px 8px; font-family: monospace; color: #38bdf8;">${net}</td>
        <td style="padding: 6px 8px;">
          <button class="btn-del-rip-net" data-idx="${idx}" style="background: #dc2626; border: none; padding: 2px 8px; border-radius: 3px; color: #fff; cursor: pointer; font-size: 10px;">Borrar</button>
        </td>
      `;
      tr.querySelector('.btn-del-rip-net')?.addEventListener('click', () => {
        networks.splice(idx, 1);
        this.app.saveUndoSnapshot();
        this.renderRipNetworks();
        this.app._showToast('Red RIP ' + net + ' eliminada', 'info');
      });
      tbody.appendChild(tr);
    });
  }

  bindVlanDatabase() {
    this.get('btn-add-vlan')?.addEventListener('click', () => {
      const vlanId = parseInt(this.get('cfg-vlan-num')?.value);
      let vlanName = this.get('cfg-vlan-name')?.value.trim();

      if (isNaN(vlanId) || vlanId < 1 || vlanId > 4094) {
        this.app._showToast('⚠️ El ID de VLAN debe estar entre 1 y 4094.', 'warning');
        return;
      }

      this.node.vlanDatabase = this.node.vlanDatabase || [{ id: 1, name: 'default' }];
      if (this.node.vlanDatabase.some(v => v.id === vlanId)) {
        this.app._showToast('⚠️ La VLAN ' + vlanId + ' ya existe en la base de datos.', 'warning');
        return;
      }

      if (!vlanName) {
        vlanName = 'VLAN' + String(vlanId).padStart(4, '0');
      }

      this.node.vlanDatabase.push({ id: vlanId, name: vlanName });
      this.app.saveUndoSnapshot();
      this.renderVlanDatabase();
      const vNum = this.get('cfg-vlan-num');
      const vNam = this.get('cfg-vlan-name');
      if (vNum) vNum.value = '';
      if (vNam) vNam.value = '';
      this.app._showToast('🏷️ VLAN ' + vlanId + ' (' + vlanName + ') añadida a la base de datos.', 'success');
    });
  }

  renderVlanDatabase() {
    const tbody = this.get('cfg-vlan-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    this.node.vlanDatabase = this.node.vlanDatabase || [{ id: 1, name: 'default' }];

    this.node.vlanDatabase.forEach(v => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
      tr.innerHTML = `
        <td style="padding: 6px 8px; font-weight: 700; color: #38bdf8;">${v.id}</td>
        <td style="padding: 6px 8px; color: #f8fafc;">${v.name}</td>
        <td style="padding: 6px 8px; color: #22c55e;">active</td>
        <td style="padding: 6px 8px;">
          ${v.id === 1 ? '<span style="color:#64748b; font-size:10px;">Default</span>' : `<button class="btn-del-vlan" data-id="${v.id}" style="background: #dc2626; border: none; padding: 2px 8px; border-radius: 3px; color: #fff; cursor: pointer; font-size: 10px;">Borrar</button>`}
        </td>
      `;
      if (v.id !== 1) {
        tr.querySelector('.btn-del-vlan')?.addEventListener('click', () => {
          this.node.vlanDatabase = this.node.vlanDatabase.filter(item => item.id !== v.id);
          this.app.saveUndoSnapshot();
          this.renderVlanDatabase();
          this.app._showToast('VLAN ' + v.id + ' eliminada.', 'info');
        });
      }
      tbody.appendChild(tr);
    });

    this.updateInterfaceVlanDropdowns();
  }

  updateInterfaceVlanDropdowns() {
    const vlanSel = this.get('cfg-switchport-vlan');
    const trunkNativeSel = this.get('cfg-trunk-native-vlan');
    const optionsHtml = (this.node.vlanDatabase || [{ id: 1, name: 'default' }])
      .map(v => '<option value="' + v.id + '">' + v.id + ' - ' + v.name + '</option>')
      .join('');

    if (vlanSel) vlanSel.innerHTML = optionsHtml;
    if (trunkNativeSel) trunkNativeSel.innerHTML = optionsHtml;
  }

  setupCli() {
    const screen = this.get('dialog-cli-screen');
    const promptEl = this.get('dialog-cli-prompt');
    const cliInp = this.get('dialog-cli-input');
    const cliSend = this.get('btn-dialog-cli-send');
    const cliClear = this.get('btn-dialog-cli-clear');

    const info = this.manager.getCategoryInfo(this.node);
    if (!this.node.cliScreenBuffer) {
      const isRouter = info.isRouter;
      const isSwitch = info.isSwitch;
      this.node.cliScreenBuffer = isRouter
        ? '<div class="cli-line sys-msg">Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)</div><div class="cli-line sys-msg">Technical Support: http://www.cisco.com/techsupport</div><div class="cli-line sys-msg">Router ' + this.node.name + ' ready. Press RETURN to get started!</div>'
        : (isSwitch
          ? '<div class="cli-line sys-msg">Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4, RELEASE SOFTWARE (fc1)</div><div class="cli-line sys-msg">Technical Support: http://www.cisco.com/techsupport</div><div class="cli-line sys-msg">Switch ' + this.node.name + ' ready. Press RETURN to get started!</div>'
          : '<div class="cli-line sys-msg">Cisco Packet Tracer Host Shell [Version 8.2]</div><div class="cli-line sys-msg">(c) Dispositivo Terminal ' + this.node.name + '. Escribe "help" o "ipconfig".</div>');
    }

    if (!this.node.cliHistory) this.node.cliHistory = [];

    if (screen) {
      screen.innerHTML = this.node.cliScreenBuffer;
      screen.scrollTop = screen.scrollHeight;
    }
    if (promptEl) {
      promptEl.innerText = this.app.cliEngine ? this.app.cliEngine.getPromptSymbol(this.node) : 'Router>';
    }

    const topbarSpan = this.box.querySelector('#devpane-cli .cli-topbar span') || this.box.querySelector('.cli-topbar span');
    if (topbarSpan) {
      topbarSpan.innerText = 'Cisco IOS Software - ' + (this.node.modelName || this.node.name) + ' (' + this.node.name + ')';
    }

    const handleCLISubmit = () => {
      if (this.isReadOnlyMode()) {
        this.app?._showToast?.('Modo solo lectura: la consola CLI está bloqueada.', 'warning');
        return;
      }
      const val = cliInp?.value.trim();
      if (!val) return;
      this.node.cliHistory.push(val);
      this.cliHistoryIndex = this.node.cliHistory.length;
      cliInp.value = '';

      const promptText = promptEl ? promptEl.innerText : '>';
      const cmdHtml = '<div class="cli-line cmd-entered">' + promptText + ' ' + val + '</div>';
      if (screen) screen.innerHTML += cmdHtml;

      const res = this.app.cliEngine.executeCommand(this.node.id, val);
      if (res.progressivePing && res.progressivePing.mode === 'ios' && screen) {
        const hdrLines = res.output.slice(0, Math.max(0, res.output.length - 2));
        let hdrHtml = '';
        hdrLines.forEach(l => { hdrHtml += '<div class="cli-line">' + l + '</div>'; });
        const streamDiv = document.createElement('div');
        streamDiv.className = 'cli-line';
        screen.innerHTML += hdrHtml;
        screen.appendChild(streamDiv);
        screen.scrollTop = screen.scrollHeight;

        const syms = res.progressivePing.symbols || [];
        let idx = 0;
        const timer = setInterval(() => {
          if (idx < syms.length) {
            streamDiv.textContent += syms[idx++];
            screen.scrollTop = screen.scrollHeight;
          } else {
            clearInterval(timer);
            const statHtml = '<div class="cli-line">' + res.progressivePing.statsLine + '</div>';
            screen.innerHTML += statHtml;
            screen.scrollTop = screen.scrollHeight;
            this.node.cliScreenBuffer = (this.node.cliScreenBuffer || '') + cmdHtml + hdrHtml + '<div class="cli-line">' + syms.join('') + '</div>' + statHtml;
          }
        }, 420);
      } else {
        let outputHtml = '';
        res.output.forEach(l => {
          outputHtml += '<div class="cli-line">' + l + '</div>';
        });
        if (screen) {
          screen.innerHTML += outputHtml;
          screen.scrollTop = screen.scrollHeight;
        }
        this.node.cliScreenBuffer = (this.node.cliScreenBuffer || '') + cmdHtml + outputHtml;
      }
      if (promptEl) promptEl.innerText = res.prompt;

      this.updateTitle();
      this.app.canvasRenderer?.render();
      this.app.updateOutlinerUI?.();
      this.app.updateSceneStats?.();
      this.app.updateDiagnosticsUI?.();
    };

    cliSend?.addEventListener('click', handleCLISubmit);
    cliClear?.addEventListener('click', () => {
      this.node.cliScreenBuffer = '';
      if (screen) screen.innerHTML = '';
    });

    cliInp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        handleCLISubmit();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const currentVal = cliInp.value;
        const completions = this.app.cliEngine.getCompletions(this.node, currentVal);
        if (completions.length === 1) {
          const parts = currentVal.trim().split(/\s+/);
          parts[parts.length - 1] = completions[0];
          cliInp.value = parts.join(' ') + ' ';
        } else if (completions.length > 1) {
          const promptText = promptEl ? promptEl.innerText : '>';
          const cmdLine = '<div class="cli-line cmd-entered">' + promptText + ' ' + currentVal + '</div>';
          const compLine = '<div class="cli-line" style="color:#f59e0b">' + completions.join('   ') + '</div>';
          if (screen) {
            screen.innerHTML += cmdLine + compLine;
            screen.scrollTop = screen.scrollHeight;
          }
          this.node.cliScreenBuffer = (this.node.cliScreenBuffer || '') + cmdLine + compLine;
        }
      } else if (e.key === '?') {
        e.preventDefault();
        const currentVal = cliInp.value;
        const helpRes = this.app.cliEngine.getContextualHelp(this.node, currentVal);
        const promptText = promptEl ? promptEl.innerText : '>';
        const cmdLine = '<div class="cli-line cmd-entered">' + promptText + ' ' + currentVal + '?</div>';
        let helpHtml = '';
        helpRes.forEach(h => {
          helpHtml += '<div class="cli-line" style="color:#94a3b8;font-size:11.5px">' + h + '</div>';
        });
        if (screen) {
          screen.innerHTML += cmdLine + helpHtml;
          screen.scrollTop = screen.scrollHeight;
        }
        this.node.cliScreenBuffer = (this.node.cliScreenBuffer || '') + cmdLine + helpHtml;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const hist = this.node.cliHistory || [];
        if (hist.length > 0 && this.cliHistoryIndex > 0) {
          this.cliHistoryIndex--;
          cliInp.value = hist[this.cliHistoryIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const hist = this.node.cliHistory || [];
        if (this.cliHistoryIndex < hist.length - 1) {
          this.cliHistoryIndex++;
          cliInp.value = hist[this.cliHistoryIndex] || '';
        } else {
          this.cliHistoryIndex = hist.length;
          cliInp.value = '';
        }
      }
    });
  }

  renderDesktop() {
    const pane = this.get('devpane-desktop');
    if (!pane) return;
    this.manager.renderDesktopOS(this.node, pane, this);
  }

  setupServices() {
    const info = this.manager.getCategoryInfo(this.node);
    if (!info.isServer) return;

    this.getAll('.srv-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const srv = btn.dataset.srv;
        this.getAll('.srv-nav-item').forEach(b => {
          const isActive = b.dataset.srv === srv;
          b.classList.toggle('active', isActive);
          b.style.background = isActive ? 'rgba(56,189,248,0.2)' : 'transparent';
          b.style.borderLeft = isActive ? '3px solid #38bdf8' : 'none';
          b.style.color = isActive ? '#f8fafc' : '#cbd5e1';
        });

        this.getAll('.srv-subview').forEach(v => v.classList.add('hidden'));
        this.get('srv-view-' + srv)?.classList.remove('hidden');
      });
    });

    this.node.services = this.node.services || {};
    this.node.services.http = this.node.services.http || {
      enabled: true,
      content: '<!DOCTYPE html>\\n<html>\\n<head><title>Portal Cisco Packet Tracer</title></head>\\n<body style="background:#0f172a;color:#fff;font-family:sans-serif;padding:20px;text-align:center">\\n  <h1 style="color:#ea7600">Bienvenido al Servidor Web Corporativo</h1>\\n  <p>Servidor activo en JASPE PT.</p>\\n</body>\\n</html>'
    };
    const httpContentEl = this.get('srv-http-content');
    if (httpContentEl) httpContentEl.value = this.node.services.http.content;

    this.get('btn-save-srv-http')?.addEventListener('click', () => {
      this.node.services.http.content = this.get('srv-http-content')?.value || '';
      const onRadio = this.box.querySelector('input[name="srv-http-toggle-' + this.node.id + '"][value="on"]') || this.box.querySelector('input[data-original-name="srv-http-toggle"][value="on"]');
      this.node.services.http.enabled = Boolean(onRadio?.checked);
      this.app.saveUndoSnapshot();
      this.app._showToast('🌐 Página web index.html guardada en el Servidor Web (' + this.node.name + ')', 'success');
    });

    this.node.services.dhcp = this.node.services.dhcp || {
      enabled: true,
      poolName: 'serverPool',
      gateway: '192.168.1.1',
      dns: '192.168.1.100',
      startIp: '192.168.1.100',
      mask: '255.255.255.0',
      maxUsers: 50
    };
    if (this.get('srv-dhcp-pool')) this.get('srv-dhcp-pool').value = this.node.services.dhcp.poolName;
    if (this.get('srv-dhcp-gateway')) this.get('srv-dhcp-gateway').value = this.node.services.dhcp.gateway;
    if (this.get('srv-dhcp-dns')) this.get('srv-dhcp-dns').value = this.node.services.dhcp.dns;
    if (this.get('srv-dhcp-start')) this.get('srv-dhcp-start').value = this.node.services.dhcp.startIp;
    if (this.get('srv-dhcp-mask')) this.get('srv-dhcp-mask').value = this.node.services.dhcp.mask;
    if (this.get('srv-dhcp-max')) this.get('srv-dhcp-max').value = this.node.services.dhcp.maxUsers;

    this.get('btn-save-srv-dhcp')?.addEventListener('click', () => {
      const onRadio = this.box.querySelector('input[name="srv-dhcp-toggle-' + this.node.id + '"][value="on"]') || this.box.querySelector('input[data-original-name="srv-dhcp-toggle"][value="on"]');
      const prevLeases = this.node.services?.dhcp?.leases || [];
      this.node.services.dhcp = {
        enabled: Boolean(onRadio?.checked),
        poolName: this.get('srv-dhcp-pool')?.value || 'serverPool',
        gateway: this.get('srv-dhcp-gateway')?.value || '192.168.1.1',
        dns: this.get('srv-dhcp-dns')?.value || '192.168.1.100',
        startIp: this.get('srv-dhcp-start')?.value || '192.168.1.100',
        mask: this.get('srv-dhcp-mask')?.value || '255.255.255.0',
        maxUsers: parseInt(this.get('srv-dhcp-max')?.value) || 50,
        leases: prevLeases
      };
      this.app.saveUndoSnapshot();
      this.app._showToast('📡 Parámetros DHCP Server guardados en ' + this.node.name, 'success');
      renderDhcpLeases();
    });

    // Render Active DHCP Leases
    const renderDhcpLeases = () => {
      const tbody = this.get('srv-dhcp-leases-tbody');
      if (!tbody) return;
      tbody.innerHTML = '';
      const leases = this.node.services?.dhcp?.leases || [];
      if (leases.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="padding:8px;text-align:center;color:#64748b">No hay concesiones activas actualmente</td></tr>';
        return;
      }
      leases.forEach(l => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
        tr.innerHTML = `
          <td style="padding:4px 6px;color:#38bdf8;font-weight:700">${l.ip}</td>
          <td style="padding:4px 6px;color:#cbd5e1">${l.mac}</td>
          <td style="padding:4px 6px;color:#f8fafc">${l.hostname}</td>
          <td style="padding:4px 6px;color:#22c55e">${l.leaseRemaining || '23h 59m'}</td>
          <td style="padding:4px 6px">
            <button class="btn-revoke-lease" data-ip="${l.ip}" style="background:#dc2626;border:none;padding:2px 8px;border-radius:3px;color:#fff;cursor:pointer;font-size:10px">Revocar</button>
          </td>
        `;
        tr.querySelector('.btn-revoke-lease')?.addEventListener('click', () => {
          this.app?.engine?.revokeDHCPLease(this.node.id, l.ip);
          renderDhcpLeases();
          this.app?._showToast(`Concesión DHCP para ${l.ip} (${l.hostname}) revocada.`, 'info');
        });
        tbody.appendChild(tr);
      });
    };

    renderDhcpLeases();
    this.get('btn-refresh-srv-dhcp-leases')?.addEventListener('click', renderDhcpLeases);


    this.node.services.dns = this.node.services.dns || {
      enabled: true,
      records: { 'cisco.com': '192.168.1.100', 'jaspe.net': '192.168.1.101' }
    };
    this.renderDnsTable();

    this.get('btn-add-srv-dns')?.addEventListener('click', () => {
      const domain = this.get('srv-dns-name')?.value.trim();
      const ip = this.get('srv-dns-ip')?.value.trim();
      if (!domain || !ip) {
        this.app._showToast('⚠️ Ingrese nombre de dominio y dirección IP.', 'warning');
        return;
      }
      this.node.services.dns.records[domain] = ip;
      this.app.saveUndoSnapshot();
      this.renderDnsTable();
      const nameInp = this.get('srv-dns-name');
      const ipInp = this.get('srv-dns-ip');
      if (nameInp) nameInp.value = '';
      if (ipInp) ipInp.value = '';
      this.app._showToast('Registro DNS ' + domain + ' -> ' + ip + ' guardado', 'success');
    });
  }

  renderDnsTable() {
    const tbody = this.get('srv-dns-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const records = this.node.services?.dns?.records || {};
    const entries = Object.entries(records);

    if (entries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="padding: 10px; text-align: center; color: #64748b;">No hay registros DNS registrados</td></tr>';
      return;
    }

    entries.forEach(([name, ip]) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
      tr.innerHTML = `
        <td style="padding: 6px 8px; color: #38bdf8; font-weight: 600;">${name}</td>
        <td style="padding: 6px 8px; color: #94a3b8;">A Record</td>
        <td style="padding: 6px 8px; font-family: monospace; color: #22c55e;">${ip}</td>
        <td style="padding: 6px 8px;">
          <button class="btn-del-dns-rec" data-domain="${name}" style="background: #dc2626; border: none; padding: 2px 8px; border-radius: 3px; color: #fff; cursor: pointer; font-size: 10px;">Borrar</button>
        </td>
      `;
      tr.querySelector('.btn-del-dns-rec')?.addEventListener('click', () => {
        delete this.node.services.dns.records[name];
        this.app.saveUndoSnapshot();
        this.renderDnsTable();
        this.app._showToast('Registro DNS ' + name + ' eliminado', 'info');
      });
      tbody.appendChild(tr);
    });
  }

  setupGui() {
    const info = this.manager.getCategoryInfo(this.node);
    if (!info.isWirelessRouter) return;

    const badge = this.get('gui-router-model-badge');
    if (badge) badge.innerText = this.node.modelName || 'Wi-Fi 6 Router';

    const lanIp = this.node.lanIp || (Object.values(this.node.interfaces)[0]?.ip) || '192.168.1.1';
    const lanMask = this.node.lanMask || '255.255.255.0';
    const wanIp = this.node.wanIp || '10.0.0.1';

    if (this.get('gui-lan-ip')) this.get('gui-lan-ip').value = lanIp;
    if (this.get('gui-lan-mask')) this.get('gui-lan-mask').value = lanMask;
    if (this.get('gui-wan-ip')) this.get('gui-wan-ip').value = wanIp;

    this.node.wifiConfig = this.node.wifiConfig || {
      ssid: this.node.ssid || 'Jaspe_WiFi6',
      channel: 6,
      security: 'wpa2',
      pass: 'cisco123'
    };

    if (this.get('gui-wifi-ssid')) this.get('gui-wifi-ssid').value = this.node.wifiConfig.ssid;
    if (this.get('gui-wifi-channel')) this.get('gui-wifi-channel').value = this.node.wifiConfig.channel;
    if (this.get('gui-wifi-security')) this.get('gui-wifi-security').value = this.node.wifiConfig.security;
    if (this.get('gui-wifi-pass')) this.get('gui-wifi-pass').value = this.node.wifiConfig.pass;

    const tabButtons = this.getAll('.gui-tab-btn, .gui-nav-tab');
    tabButtons.forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const tab = tabBtn.dataset.guitab;
        tabButtons.forEach(b => {
          const isActive = b.dataset.guitab === tab;
          b.classList.toggle('active', isActive);
          b.style.background = isActive ? '#ea7600' : 'transparent';
          b.style.color = isActive ? '#ffffff' : '#cbd5e1';
          b.style.fontWeight = isActive ? '700' : '600';
        });

        this.getAll('.gui-subview, .gui-view-page').forEach(v => {
          v.classList.add('hidden');
          v.style.display = 'none';
        });
        const activeSubView = this.get('gui-view-' + tab);
        if (activeSubView) {
          activeSubView.classList.remove('hidden');
          activeSubView.style.display = 'block';
        }

        if (tab === 'status') {
          this.renderGuiStatus();
        }
      });
    });

    this.get('btn-save-gui-setup')?.addEventListener('click', () => {
      this.node.lanIp = this.get('gui-lan-ip')?.value || '192.168.1.1';
      this.node.lanMask = this.get('gui-lan-mask')?.value || '255.255.255.0';
      this.node.wanIp = this.get('gui-wan-ip')?.value || '10.0.0.1';
      if (this.node.interfaces && Object.values(this.node.interfaces)[0]) {
        Object.values(this.node.interfaces)[0].ip = this.node.lanIp;
        Object.values(this.node.interfaces)[0].subnet = this.node.lanMask;
      }
      this.app.saveUndoSnapshot();
      this.app.updateDiagnosticsUI?.();
      this.app._showToast('⚙️ Parámetros de Red LAN/WAN guardados en ' + this.node.name, 'success');
    });

    this.get('btn-save-gui-wireless')?.addEventListener('click', () => {
      this.node.wifiConfig = {
        ssid: this.get('gui-wifi-ssid')?.value || 'Jaspe_WiFi6',
        channel: parseInt(this.get('gui-wifi-channel')?.value) || 6,
        security: this.get('gui-wifi-security')?.value || 'wpa2',
        pass: this.get('gui-wifi-pass')?.value || 'cisco123'
      };
      this.node.ssid = this.node.wifiConfig.ssid;
      this.app.saveUndoSnapshot();
      this.app.canvasRenderer?.render();
      this.app._showToast('📶 Red Wi-Fi "' + this.node.wifiConfig.ssid + '" guardada en ' + this.node.name, 'success');
    });

    this.get('btn-save-gui-security')?.addEventListener('click', () => {
      this.app.saveUndoSnapshot();
      this.app._showToast('🛡️ Políticas de Seguridad y Firewall SPI guardadas en ' + this.node.name, 'success');
    });
  }

  renderGuiStatus() {
    const el = this.get('gui-status-info');
    if (!el) return;
    el.innerHTML = `
      <div style="background:#022c22;padding:12px;border-radius:4px;border:1px solid #059669;margin-bottom:12px">
        <h5 style="color:#34d399;margin:0 0 6px">Internet Connection (WAN)</h5>
        <div>Connection Type: DHCP Auto</div>
        <div>WAN IP: ${this.node.wanIp || '10.0.0.1'}</div>
        <div>Subnet Mask: 255.255.255.0</div>
        <div>Default Gateway: 10.0.0.254</div>
      </div>
      <div style="background:#022c22;padding:12px;border-radius:4px;border:1px solid #059669;margin-bottom:12px">
        <h5 style="color:#34d399;margin:0 0 6px">Local Network (LAN)</h5>
        <div>Router IP: ${this.node.lanIp || '192.168.1.1'}</div>
        <div>Subnet Mask: ${this.node.lanMask || '255.255.255.0'}</div>
        <div>DHCP Server: Enabled</div>
        <div>Start IP Address: 192.168.1.100</div>
      </div>
      <div style="background:#022c22;padding:12px;border-radius:4px;border:1px solid #059669">
        <h5 style="color:#34d399;margin:0 0 6px">Wireless 2.4GHz & 5GHz (Wi-Fi 6)</h5>
        <div>SSID: ${this.node.wifiConfig?.ssid || 'Jaspe_WiFi6'}</div>
        <div>Channel: ${this.node.wifiConfig?.channel || 6}</div>
        <div>Security Mode: ${(this.node.wifiConfig?.security || 'wpa2').toUpperCase()}</div>
      </div>
    `;
  }

  setupIoT() {
    const info = this.manager.getCategoryInfo(this.node);
    if (!info.isIoT && !info.isIoTMicrocontroller) return;

    const iotPane = this.get('devpane-iot');
    if (!iotPane) return;

    const t = (this.node.type || '').toLowerCase();
    const node = this.node;

    node.iotState = node.iotState || {
      isOn: false,
      lockState: true,
      openState: false,
      fanSpeed: 0,
      temperature: 24,
      targetTemp: 22,
      hvacMode: 'auto',
      humidity: 55,
      brightness: 100,
      motionActive: false,
      smokePpm: 15,
      alarmLevel: 0,
      sirenOn: false,
      strobeOn: false,
      valveOpen: false,
      flowRate: 0,
      trafficPhase: 'cycle',
      batterySoc: 92,
      solarPower: 380,
      windRpm: 450,
      energyKwh: 142.5,
      garagePos: 0,
      mcuPins: {
        D0: { mode: 'OUTPUT', val: 0 },
        D1: { mode: 'OUTPUT', val: 0 },
        D2: { mode: 'INPUT', val: 0 },
        D3: { mode: 'INPUT', val: 0 },
        D4: { mode: 'OUTPUT', val: 0 },
        D5: { mode: 'OUTPUT', val: 0 },
        D6: { mode: 'INPUT', val: 0 },
        D7: { mode: 'INPUT', val: 0 },
        D8: { mode: 'OUTPUT', val: 0 },
        D9: { mode: 'OUTPUT', val: 0 },
        A0: { val: 420 },
        A1: { val: 512 },
        A2: { val: 128 },
        A3: { val: 0 },
        A4: { val: 780 },
        A5: { val: 1023 }
      }
    };

    const s = node.iotState;
    let customControlsHtml = '';

    // Specialized widgets based on IoT device type
    if (t.includes('tv') || t.includes('smart_tv')) {
      const firstIfc = Object.values(node.interfaces || {})[0] || {};
      const tvIp = firstIfc.ip || 'Sin IP (DHCP / Config)';
      const tvOnline = Boolean(s.isOn && node.powerOn);
      const ch = s.tvChannel || 1;
      const appName = s.tvApp || 'YouTube / Streaming LAN';
      customControlsHtml = `
        <div style="background:var(--blender-dark-800,#1e293b);padding:14px;border-radius:8px;border:1px solid var(--blender-border,#334155);margin-bottom:12px">
          <div style="background:#090d16;border:4px solid #334155;border-radius:8px;padding:18px;text-align:center;color:#f8fafc;margin-bottom:12px;min-height:130px;display:flex;flex-direction:column;justify-content:center;gap:6px">
            ${tvOnline ? `
              <div style="font-size:11px;color:#38bdf8;font-weight:700;letter-spacing:0.6px">SMART TV OS • CANAL ${ch} • ${appName}</div>
              <div style="font-size:18px;font-weight:800;color:#4ade80">📺 Pantalla Activa</div>
              <div style="font-size:11.5px;color:#cbd5e1">Red: ${tvIp} • Enlace: ${firstIfc.connectedTo ? 'Conectado' : 'Sin enlace'}</div>
            ` : `
              <div style="font-size:15px;font-weight:700;color:#64748b">📺 Smart TV en Standby (Apagada)</div>
              <div style="font-size:11px;color:#475569">Pulsa «Encender TV» para iniciar el sistema Smart TV</div>
            `}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between">
            <button id="btn-tv-power" style="padding:6px 14px;border-radius:4px;border:none;font-weight:700;cursor:pointer;background:${s.isOn ? '#dc2626' : '#16a34a'};color:#fff;font-size:11.5px">
              ${s.isOn ? '⏻ Apagar TV' : '⏻ Encender TV'}
            </button>
            <div style="display:flex;gap:6px">
              <button id="btn-tv-ch-prev" style="padding:5px 10px;border-radius:4px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#fff);cursor:pointer;font-size:11px">CH -</button>
              <button id="btn-tv-ch-next" style="padding:5px 10px;border-radius:4px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#fff);cursor:pointer;font-size:11px">CH +</button>
              <select id="sel-tv-app" style="padding:4px 8px;border-radius:4px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#fff);font-size:11px">
                <option value="YouTube / Streaming LAN" ${appName === 'YouTube / Streaming LAN' ? 'selected' : ''}>Streaming LAN</option>
                <option value="Navegador Web HTTP" ${appName === 'Navegador Web HTTP' ? 'selected' : ''}>Navegador HTTP</option>
                <option value="HDMI 1" ${appName === 'HDMI 1' ? 'selected' : ''}>HDMI 1</option>
              </select>
            </div>
          </div>
        </div>
      `;
      setTimeout(() => {
        iotPane.querySelector('#btn-tv-power')?.addEventListener('click', () => { s.isOn = !s.isOn; this.setupIoT(); });
        iotPane.querySelector('#btn-tv-ch-prev')?.addEventListener('click', () => { s.tvChannel = Math.max(1, (s.tvChannel || 1) - 1); this.setupIoT(); });
        iotPane.querySelector('#btn-tv-ch-next')?.addEventListener('click', () => { s.tvChannel = (s.tvChannel || 1) + 1; this.setupIoT(); });
        iotPane.querySelector('#sel-tv-app')?.addEventListener('change', (e) => { s.tvApp = e.target.value; this.setupIoT(); });
      }, 0);
    } else if (info.isIoTMicrocontroller) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:12px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="font-size:11px;font-weight:700;color:#ea7600">PINES DIGITALES GPIO (D0 - D9)</span>
            <span style="font-size:10px;color:#94a3b8">Lógica TTL 0V - 5V</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:6px">
            ${['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'].map(p => `
              <div style="background:#1e293b;padding:6px;border-radius:3px;border:1px solid #334155;text-align:center">
                <div style="font-size:10px;font-weight:700;color:#38bdf8">${p} (${s.mcuPins[p].mode})</div>
                <div style="font-size:11px;font-weight:800;color:${s.mcuPins[p].val ? '#22c55e' : '#64748b'};margin:3px 0">${s.mcuPins[p].val ? 'HIGH (1)' : 'LOW (0)'}</div>
                <button class="btn-toggle-mcu-pin" data-pin="${p}" style="background:${s.mcuPins[p].val ? '#22c55e' : '#334155'};border:none;padding:2px 8px;border-radius:2px;color:#fff;font-size:9.5px;cursor:pointer">Toggle</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="background:#0f172a;padding:12px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="font-size:11px;font-weight:700;color:#38bdf8">ENTRADAS ANALÓGICAS ADC (A0 - A5)</span>
            <span style="font-size:10px;color:#94a3b8">Resolución 10-bit (0 - 1023)</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(6, 1fr);gap:6px">
            ${['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map(p => `
              <div style="background:#1e293b;padding:6px;border-radius:3px;border:1px solid #334155;text-align:center">
                <div style="font-size:10px;font-weight:700;color:#ea7600">${p}</div>
                <div style="font-size:11px;font-weight:700;color:#f8fafc;margin:2px 0">${s.mcuPins[p].val}</div>
                <div style="font-size:9px;color:#94a3b8">${((s.mcuPins[p].val / 1023) * 5.0).toFixed(2)}V</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="background:#0f172a;padding:12px;border-radius:4px;border:1px solid #334155">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span style="font-size:11px;font-weight:700;color:#cbd5e1">MicroPython Terminal / Script Runner</span>
            <button id="btn-run-mcu-script" style="background:#22c55e;border:none;padding:3px 10px;border-radius:3px;color:#fff;font-weight:700;font-size:10px;cursor:pointer">Ejecutar Código</button>
          </div>
          <textarea id="mcu-script-code" style="width:100%;height:65px;background:#090d16;border:1px solid #334155;color:#38bdf8;font-family:monospace;font-size:10.5px;padding:6px;border-radius:3px;resize:none"># Control automático de actuadores GPIO
def loop():
    if analogRead(A0) > 500:
        digitalWrite(D0, HIGH)
print("MCU-PT Activo en bucle principal.")</textarea>
        </div>
      `;
    } else if (t.includes('door') || t.includes('window')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">CONTROL DE CERRADURA & HOJA</h5>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div style="background:#1e293b;padding:10px;border-radius:4px;border:1px solid #334155">
              <span style="font-size:10px;color:#94a3b8;display:block;margin-bottom:4px">Cerradura Magnética / RFID:</span>
              <button id="btn-iot-lock-toggle" style="width:100%;background:${s.lockState ? '#dc2626' : '#22c55e'};border:none;padding:7px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
                ${s.lockState ? 'BLOQUEADA (LOCKED)' : 'DESBLOQUEADA (UNLOCKED)'}
              </button>
            </div>
            <div style="background:#1e293b;padding:10px;border-radius:4px;border:1px solid #334155">
              <span style="font-size:10px;color:#94a3b8;display:block;margin-bottom:4px">Estado Físico de Hoja:</span>
              <button id="btn-iot-open-toggle" style="width:100%;background:${s.openState ? '#ea7600' : '#475569'};border:none;padding:7px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
                ${s.openState ? 'ABIERTA' : 'CERRADA'}
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (t.includes('garage')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">CONTROL DE MOTOR DE PORTÓN SECCIONAL</h5>
          <div style="display:flex;gap:10px;margin-bottom:10px">
            <button id="btn-garage-up" style="flex:1;background:#22c55e;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">▲ Abrir Portón</button>
            <button id="btn-garage-stop" style="flex:1;background:#eab308;border:none;padding:8px;border-radius:3px;color:#000;font-weight:700;font-size:11px;cursor:pointer">■ Detener</button>
            <button id="btn-garage-down" style="flex:1;background:#dc2626;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">▼ Cerrar Portón</button>
          </div>
          <div>
            <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:4px">
              <span>Apertura del Portón:</span>
              <strong id="garage-pos-label" style="color:#38bdf8">${s.garagePos}%</strong>
            </label>
            <input type="range" id="garage-pos-slider" min="0" max="100" value="${s.garagePos}" style="width:100%;accent-color:#38bdf8">
          </div>
        </div>
      `;
    } else if (t.includes('fan')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">SELECTOR DE VELOCIDAD DE VENTILADOR</h5>
          <div style="display:flex;gap:8px;margin-bottom:12px">
            ${[0, 1, 2, 3].map(sp => `
              <button class="btn-fan-speed" data-speed="${sp}" style="flex:1;background:${s.fanSpeed === sp ? '#ea7600' : '#1e293b'};border:1px solid ${s.fanSpeed === sp ? '#ea7600' : '#475569'};padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
                ${sp === 0 ? '0 (Off)' : sp === 1 ? '1 (Baja)' : sp === 2 ? '2 (Media)' : '3 (Alta)'}
              </button>
            `).join('')}
          </div>
          <div style="background:#1e293b;padding:8px 12px;border-radius:3px;display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:11px;color:#cbd5e1">Tacómetro del Motor:</span>
            <strong id="fan-rpm-label" style="font-size:13px;color:#22c55e;font-family:monospace">${s.fanSpeed * 450} RPM</strong>
          </div>
        </div>
      `;
    } else if (t.includes('thermostat')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">TERMOSTATO INTELIGENTE HVAC</h5>
          <div style="display:flex;gap:8px;margin-bottom:12px">
            ${['off', 'auto', 'cool', 'heat'].map(m => `
              <button class="btn-hvac-mode" data-mode="${m}" style="flex:1;background:${s.hvacMode === m ? '#ea7600' : '#1e293b'};border:1px solid ${s.hvacMode === m ? '#ea7600' : '#475569'};padding:6px;border-radius:3px;color:#fff;font-weight:700;font-size:10.5px;cursor:pointer;text-transform:uppercase">${m}</button>
            `).join('')}
          </div>
          <div style="margin-bottom:10px">
            <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:4px">
              <span>Temperatura Objetivo (Setpoint):</span>
              <strong id="thermo-target-val" style="color:#ea7600;font-size:12px">${s.targetTemp} °C</strong>
            </label>
            <input type="range" id="thermo-target-slider" min="16" max="32" step="0.5" value="${s.targetTemp}" style="width:100%;accent-color:#ea7600">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#1e293b;padding:8px 12px;border-radius:3px">
            <div>
              <span style="font-size:10px;color:#94a3b8;display:block">Temp. Ambiente:</span>
              <strong style="color:#38bdf8;font-size:12px">${s.temperature} °C</strong>
            </div>
            <div>
              <span style="font-size:10px;color:#94a3b8;display:block">Relé de Clima:</span>
              <strong style="color:${s.hvacMode !== 'off' ? '#22c55e' : '#64748b'};font-size:12px">${s.hvacMode !== 'off' ? 'ACTIVO' : 'STANDBY'}</strong>
            </div>
          </div>
        </div>
      `;
    } else if (t.includes('lamp') || t.includes('light')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">CONTROL DE ATENUACIÓN (DIMMER) & LUZ</h5>
          <div style="margin-bottom:10px">
            <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:4px">
              <span>Nivel de Brillo (Luminosidad):</span>
              <strong id="lamp-dimmer-val" style="color:#f59e0b;font-size:12px">${s.brightness}%</strong>
            </label>
            <input type="range" id="lamp-dimmer-slider" min="0" max="100" value="${s.brightness}" style="width:100%;accent-color:#f59e0b">
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:8px 12px;border-radius:3px">
            <span style="font-size:11px;color:#cbd5e1">Sensor Crepuscular Automático:</span>
            <label style="font-size:11px;color:#22c55e;cursor:pointer"><input type="checkbox" id="lamp-auto-crepuscular" checked> Habilitado</label>
          </div>
        </div>
      `;
    } else if (t.includes('motion')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">DETECTOR DE MOVIMIENTO PIR INFRARROJO</h5>
          <div style="background:#1e293b;padding:12px;border-radius:4px;text-align:center;margin-bottom:12px">
            <div id="motion-status-display" style="font-size:14px;font-weight:800;color:${s.motionActive ? '#22c55e' : '#64748b'}">
              ${s.motionActive ? '¡MOVIMIENTO DETECTADO!' : 'ÁREA SIN MOVIMIENTO (EN ESPERA)'}
            </div>
          </div>
          <button id="btn-trigger-motion-pulse" style="width:100%;background:#ea7600;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
            🚶 Simular Presencia / Movimiento (Pulso 5s)
          </button>
        </div>
      `;
    } else if (t.includes('smoke')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">DETECTOR DE HUMO & GAS</h5>
          <div style="margin-bottom:10px">
            <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:4px">
              <span>Densidad de Humo en Cámara:</span>
              <strong id="smoke-ppm-val" style="color:${s.smokePpm > 100 ? '#ef4444' : '#22c55e'};font-size:12px">${s.smokePpm} PPM</strong>
            </label>
            <input type="range" id="smoke-ppm-slider" min="0" max="500" value="${s.smokePpm}" style="width:100%;accent-color:#ef4444">
          </div>
          <button id="btn-test-smoke-alarm" style="width:100%;background:#dc2626;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
            🚨 Disparar Alarma de Humo (Test)
          </button>
        </div>
      `;
    } else if (t.includes('siren')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">SIRENA DE ALARMA 110dB & ESTROBOSCÓPICO</h5>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <button id="btn-siren-sound-toggle" style="background:${s.sirenOn ? '#dc2626' : '#1e293b'};border:1px solid #475569;padding:10px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
              🔊 Sirena Sonora: ${s.sirenOn ? 'ON' : 'OFF'}
            </button>
            <button id="btn-siren-strobe-toggle" style="background:${s.strobeOn ? '#eab308' : '#1e293b'};border:1px solid #475569;padding:10px;border-radius:3px;color:${s.strobeOn ? '#000' : '#fff'};font-weight:700;font-size:11px;cursor:pointer">
              ⚡ Flash Estroboscópico: ${s.strobeOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      `;
    } else if (t.includes('valve') || t.includes('sprinkler')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">CONTROL DE VÁLVULA DE AGUA / RIEGO</h5>
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">
            <button id="btn-valve-toggle" style="flex:1;background:${s.valveOpen ? '#22c55e' : '#dc2626'};border:none;padding:9px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
              ${s.valveOpen ? '💧 VÁLVULA ABIERTA' : '🚫 VÁLVULA CERRADA'}
            </button>
            <div style="flex:1;background:#1e293b;padding:8px 12px;border-radius:3px;text-align:center">
              <span style="font-size:10px;color:#94a3b8;display:block">Caudal Medido:</span>
              <strong id="valve-flow-label" style="color:#38bdf8;font-size:13px">${s.valveOpen ? '18.5 L/min' : '0.0 L/min'}</strong>
            </div>
          </div>
        </div>
      `;
    } else if (t.includes('battery') || t.includes('solar') || t.includes('wind') || t.includes('power')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">TELEMETRÍA ENERGÉTICA EN TIEMPO REAL</h5>
          <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:8px">
            <div style="background:#1e293b;padding:8px;border-radius:3px;text-align:center">
              <span style="font-size:9.5px;color:#94a3b8;display:block">Batería SoC:</span>
              <strong style="color:#22c55e;font-size:12px">${s.batterySoc}%</strong>
            </div>
            <div style="background:#1e293b;padding:8px;border-radius:3px;text-align:center">
              <span style="font-size:9.5px;color:#94a3b8;display:block">Potencia Solar:</span>
              <strong style="color:#f59e0b;font-size:12px">${s.solarPower} W</strong>
            </div>
            <div style="background:#1e293b;padding:8px;border-radius:3px;text-align:center">
              <span style="font-size:9.5px;color:#94a3b8;display:block">Turbina Eólica:</span>
              <strong style="color:#38bdf8;font-size:12px">${s.windRpm} RPM</strong>
            </div>
            <div style="background:#1e293b;padding:8px;border-radius:3px;text-align:center">
              <span style="font-size:9.5px;color:#94a3b8;display:block">Energía Total:</span>
              <strong style="color:#a855f7;font-size:12px">${s.energyKwh} kWh</strong>
            </div>
          </div>
        </div>
      `;
    } else if (t.includes('traffic')) {
      customControlsHtml = `
        <div style="background:#0f172a;padding:14px;border-radius:4px;border:1px solid #334155;margin-bottom:12px">
          <h5 style="font-size:11px;color:#38bdf8;margin:0 0 10px;font-weight:700">SECUENCIADOR DE SEMÁFORO INTELIGENTE</h5>
          <div style="display:flex;gap:8px">
            <button class="btn-traffic-phase" data-phase="green" style="flex:1;background:#22c55e;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">VERDE</button>
            <button class="btn-traffic-phase" data-phase="yellow" style="flex:1;background:#eab308;border:none;padding:8px;border-radius:3px;color:#000;font-weight:700;font-size:11px;cursor:pointer">ÁMBAR</button>
            <button class="btn-traffic-phase" data-phase="red" style="flex:1;background:#dc2626;border:none;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">ROJO</button>
            <button class="btn-traffic-phase" data-phase="cycle" style="flex:1;background:#1e293b;border:1px solid #475569;padding:8px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">CICLO AUTO</button>
          </div>
        </div>
      `;
    }

    iotPane.innerHTML = `
      <div style="padding:14px;background:#181d24;border:1px solid rgba(255,255,255,0.08);border-radius:4px;display:flex;flex-direction:column;gap:12px;height:100%;overflow-y:auto;box-sizing:border-box">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:10px">
          <div>
            <h4 style="font-size:13px;color:#ea7600;margin:0 0 2px;font-weight:700">${node.name}</h4>
            <span style="font-size:10.5px;color:#94a3b8">${node.modelName || 'Dispositivo IoT Inteligente'} - Cisco IoT Engine</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#22c55e">
            <span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block"></span>
            <span>ONLINE</span>
          </div>
        </div>

        ${customControlsHtml}

        <!-- General Sensor Simulation (Temperature & Humidity) -->
        <div style="background:#0f172a;padding:12px;border-radius:4px;border:1px solid #334155;margin-bottom:10px">
          <span style="font-size:10.5px;color:#94a3b8;font-weight:700;display:block;margin-bottom:8px">SIMULACIÓN DE CONDICIONES AMBIENTALES</span>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div>
              <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:3px">
                <span>Temperatura Ambiente:</span>
                <strong id="iot-temp-display" style="color:#f59e0b">${s.temperature} °C</strong>
              </label>
              <input type="range" id="iot-temp-range" min="-10" max="50" step="0.5" value="${s.temperature}" style="width:100%;accent-color:#f59e0b">
            </div>
            <div>
              <label style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:3px">
                <span>Humedad Relativa:</span>
                <strong id="iot-hum-display" style="color:#38bdf8">${s.humidity} %</strong>
              </label>
              <input type="range" id="iot-hum-range" min="0" max="100" value="${s.humidity}" style="width:100%;accent-color:#38bdf8">
            </div>
          </div>
        </div>

        <!-- IoT Registration Server Config -->
        <div style="background:#0f172a;padding:10px 12px;border-radius:4px;border:1px solid #334155;display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:10.5px;color:#94a3b8">Servidor de Registro IoT:</span>
            <select id="iot-server-sel" style="padding:3px 8px;background:#1e293b;border:1px solid #334155;color:#fff;font-size:11px;border-radius:3px">
              <option value="home_gateway">Home Gateway (Inalámbrico)</option>
              <option value="remote_server">Servidor Remoto (IP Dedicada)</option>
              <option value="none" selected>Ninguno (Autónomo)</option>
            </select>
          </div>
          <button id="btn-save-iot-server" style="background:#ea7600;border:none;padding:5px 14px;border-radius:3px;color:#fff;font-weight:700;font-size:10.5px;cursor:pointer">Guardar</button>
        </div>
      </div>
    `;

    // Bind events
    iotPane.querySelectorAll('.btn-toggle-mcu-pin').forEach(btn => {
      btn.addEventListener('click', () => {
        const pin = btn.dataset.pin;
        s.mcuPins[pin].val = s.mcuPins[pin].val ? 0 : 1;
        this.setupIoT();
        this.app.canvasRenderer?.render();
      });
    });

    iotPane.querySelector('#btn-run-mcu-script')?.addEventListener('click', () => {
      this.app._showToast('Script MicroPython ejecutado en ' + node.name + ' [OK]', 'success');
    });

    iotPane.querySelector('#btn-iot-lock-toggle')?.addEventListener('click', () => {
      s.lockState = !s.lockState;
      this.setupIoT();
      this.app.canvasRenderer?.render();
      this.app._showToast(node.name + ': Cerradura ' + (s.lockState ? 'Bloqueada' : 'Desbloqueada'), 'info');
    });

    iotPane.querySelector('#btn-iot-open-toggle')?.addEventListener('click', () => {
      s.openState = !s.openState;
      this.setupIoT();
      this.app.canvasRenderer?.render();
      this.app._showToast(node.name + ': Hoja ' + (s.openState ? 'Abierta' : 'Cerrada'), 'info');
    });

    iotPane.querySelector('#garage-pos-slider')?.addEventListener('input', (e) => {
      s.garagePos = parseInt(e.target.value);
      const lbl = iotPane.querySelector('#garage-pos-label');
      if (lbl) lbl.innerText = s.garagePos + '%';
    });

    iotPane.querySelector('#btn-garage-up')?.addEventListener('click', () => {
      s.garagePos = 100;
      this.setupIoT();
      this.app._showToast(node.name + ': Portón Abierto al 100%', 'success');
    });

    iotPane.querySelector('#btn-garage-down')?.addEventListener('click', () => {
      s.garagePos = 0;
      this.setupIoT();
      this.app._showToast(node.name + ': Portón Cerrado al 0%', 'info');
    });

    iotPane.querySelectorAll('.btn-fan-speed').forEach(b => {
      b.addEventListener('click', () => {
        s.fanSpeed = parseInt(b.dataset.speed);
        this.setupIoT();
        this.app.canvasRenderer?.render();
      });
    });

    iotPane.querySelectorAll('.btn-hvac-mode').forEach(b => {
      b.addEventListener('click', () => {
        s.hvacMode = b.dataset.mode;
        this.setupIoT();
      });
    });

    iotPane.querySelector('#thermo-target-slider')?.addEventListener('input', (e) => {
      s.targetTemp = parseFloat(e.target.value);
      const lbl = iotPane.querySelector('#thermo-target-val');
      if (lbl) lbl.innerText = s.targetTemp + ' °C';
    });

    iotPane.querySelector('#lamp-dimmer-slider')?.addEventListener('input', (e) => {
      s.brightness = parseInt(e.target.value);
      const lbl = iotPane.querySelector('#lamp-dimmer-val');
      if (lbl) lbl.innerText = s.brightness + '%';
    });

    iotPane.querySelector('#btn-trigger-motion-pulse')?.addEventListener('click', () => {
      s.motionActive = true;
      this.setupIoT();
      this.app._showToast('🚶 Pulso PIR simulado: Movimiento detectado en ' + node.name, 'warning');
      setTimeout(() => {
        s.motionActive = false;
        if (this.activeTab === 'iot') this.setupIoT();
      }, 5000);
    });

    iotPane.querySelector('#smoke-ppm-slider')?.addEventListener('input', (e) => {
      s.smokePpm = parseInt(e.target.value);
      const lbl = iotPane.querySelector('#smoke-ppm-val');
      if (lbl) {
        lbl.innerText = s.smokePpm + ' PPM';
        lbl.style.color = s.smokePpm > 100 ? '#ef4444' : '#22c55e';
      }
    });

    iotPane.querySelector('#btn-test-smoke-alarm')?.addEventListener('click', () => {
      s.smokePpm = 350;
      this.setupIoT();
      this.app._showToast('🚨 ALERTA: Densidad de humo peligrosa disparada en ' + node.name, 'danger');
    });

    iotPane.querySelector('#btn-siren-sound-toggle')?.addEventListener('click', () => {
      s.sirenOn = !s.sirenOn;
      this.setupIoT();
    });

    iotPane.querySelector('#btn-siren-strobe-toggle')?.addEventListener('click', () => {
      s.strobeOn = !s.strobeOn;
      this.setupIoT();
    });

    iotPane.querySelector('#btn-valve-toggle')?.addEventListener('click', () => {
      s.valveOpen = !s.valveOpen;
      this.setupIoT();
    });

    iotPane.querySelectorAll('.btn-traffic-phase').forEach(b => {
      b.addEventListener('click', () => {
        s.trafficPhase = b.dataset.phase;
        this.app._showToast('Semáforo: Fase ' + s.trafficPhase.toUpperCase() + ' activada.', 'info');
      });
    });

    iotPane.querySelector('#iot-temp-range')?.addEventListener('input', (e) => {
      s.temperature = parseFloat(e.target.value);
      const lbl = iotPane.querySelector('#iot-temp-display');
      if (lbl) lbl.innerText = s.temperature + ' °C';
    });

    iotPane.querySelector('#iot-hum-range')?.addEventListener('input', (e) => {
      s.humidity = parseInt(e.target.value);
      const lbl = iotPane.querySelector('#iot-hum-display');
      if (lbl) lbl.innerText = s.humidity + ' %';
    });

    iotPane.querySelector('#btn-save-iot-server')?.addEventListener('click', () => {
      node.iotServerType = iotPane.querySelector('#iot-server-sel')?.value || 'none';
      this.app.saveUndoSnapshot();
      this.app._showToast('Ajustes de servidor IoT guardados en ' + node.name, 'success');
    });
  }
}

class CiscoDeviceDialogManager {
  constructor(app) {
    this.app = app;
    this.windows = new Map();
    this.windowCount = 0;
    this.currentNode = null;
    this.selectedInterface = null;
  }

  init() {
    const template = document.getElementById('modal-cisco-device');
    if (template) {
      template.classList.add('hidden');
      template.style.display = 'none';
    }
  }

  getCategoryInfo(node) {
    if (!node) {
      return { isRouter: false, isSwitch: false, isServer: false, isWirelessRouter: false, isIoT: false, isIoTMicrocontroller: false, isHost: false, isMobile: false, isSniffer: false, isVoIP: false, isCellular: false, isSecurity: false, isHubOrRepeater: false };
    }
    const t = (node.type || '').toLowerCase();
    const m = (node.modelName || '').toLowerCase();
    const n = (node.name || '').toLowerCase();
    const c = (node.category || '').toLowerCase();

    const isIoTMicrocontroller = (t === 'iot_mcu' || t === 'iot_sbc' || m.includes('mcu') || m.includes('sbc') || m.includes('microcontrolador'));
    const isIoT = !isIoTMicrocontroller && (c === 'iot' || t.startsWith('iot_') || t.includes('sensor') || t.includes('actuator') || t === 'smart_light' || t === 'siren' || t === 'relay' || m.includes('iot') || m.includes('sensor') || m.includes('actuador') || m.includes('domótica') || m.includes('domotica'));
    const isSniffer = (t === 'sniffer_pt' || m.includes('sniffer') || n.includes('sniffer'));
    const isVoIP = (t === 'voip_ata' || t === 'analog_phone' || t === 'ipphone' || t === 'ip_phone' || m.includes('7960') || m.includes('spa112') || m.includes('voip') || m.includes('teléfono') || m.includes('telefono'));
    const isCellular = (t === 'cell_tower' || t === 'co_server' || m.includes('cell tower') || m.includes('central office') || m.includes('torre celular'));
    const isSecurity = (t === 'asa_5505' || t === 'meraki_mx64' || m.includes('asa 5505') || m.includes('meraki mx64'));
    const isHubOrRepeater = (t === 'hub' || t === 'repeater_pt' || t === 'coaxial_splitter' || m.includes('repeater') || m.includes('splitter'));
    const isMobile = (t === 'smartphone' || t === 'tablet' || m.includes('phone') || m.includes('tablet') || n.includes('phone') || n.includes('tablet'));
    const isServer = !isCellular && (t === 'server' || t === 'meraki_server' || (t.includes('server') && !t.includes('co_') && !t.includes('iot')) || m.includes('server') || n.includes('servidor') || c === 'servers');
    const isWirelessRouter = !isIoT && !isIoTMicrocontroller && (t.includes('wireless_router') || t.includes('home_gateway') || t.includes('homerouter') || (c === 'wireless' && (t.includes('router') || m.includes('router') || m.includes('mr80x') || m.includes('wrt') || m.includes('mr70x') || m.includes('tenda'))) || m.includes('mr80x') || m.includes('wrt300n') || m.includes('router tenda') || m.includes('tp-link') || m.includes('wifi') || n.includes('wifi'));
    const isSwitch = !isSecurity && (c === 'switches' || t.includes('switch') || m.includes('switch') || m.includes('2960') || m.includes('3560') || m.includes('3650') || m.includes('ie2000') || t === 'bridge_pt');
    const isRouter = !isWirelessRouter && !isIoT && !isIoTMicrocontroller && !isSecurity && (c === 'routers' || t.includes('router') || m.includes('1941') || m.includes('2901') || m.includes('2911') || m.includes('4321') || m.includes('4331') || m.includes('829') || m.includes('1240') || m.includes('1841') || m.includes('2811') || m.includes('isr'));
    const isHost = (t === 'pc' || t === 'laptop' || t.includes('host') || t.includes('workstation') || t.includes('computadora') || t.includes('ordenador') || isMobile || t === 'printer' || t === 'cctv_camera' || t === 'smart_tv' || c === 'hosts') && !isServer && !isIoT && !isIoTMicrocontroller && !isSniffer && !isVoIP;

    return { isRouter, isSwitch, isServer, isWirelessRouter, isIoT, isIoTMicrocontroller, isHost, isMobile, isSniffer, isVoIP, isCellular, isSecurity, isHubOrRepeater };
  }

  serializeNode(node) {
    if (!node) return null;
    return {
      id: node.id,
      name: node.name,
      type: node.type,
      modelName: node.modelName,
      category: node.category,
      icon: node.icon,
      color: node.color,
      powerOn: node.powerOn !== false,
      defaultGateway: node.defaultGateway || '',
      dnsServer: node.dnsServer || '',
      cliState: node.cliState || { hostname: node.name, mode: 'user', history: [] },
      cliHistory: node.cliHistory || [],
      interfaces: (node.interfaces || []).map(i => ({
        id: i.id,
        name: i.name,
        type: i.type,
        ip: i.ip || '',
        mask: i.mask || '',
        ipv6: i.ipv6 || '',
        mac: i.mac || '',
        up: i.up !== false,
        duplex: i.duplex || 'Auto',
        speed: i.speed || 'Auto',
        bandwidth: i.bandwidth || 100000,
        txPackets: i.txPackets || 0,
        rxPackets: i.rxPackets || 0
      })),
      installedModules: node.installedModules || [],
      services: node.services || {},
      routing: node.routing || {},
      vlanDatabase: node.vlanDatabase || {},
      wirelessConfig: node.wirelessConfig || {},
      iotConfig: node.iotConfig || {}
    };
  }

  openDialog(node, initialTab = null) {
    return this.openInAppWindow(node, initialTab);
  }

  openWindow(node, initialTab = null) {
    return this.openInAppWindow(node, initialTab);
  }

  openInAppWindow(node, initialTab = null) {
    if (!node) return;
    this.currentNode = node;

    if (this.windows.has(node.id)) {
      const existing = this.windows.get(node.id);
      existing.show();
      existing.bringToFront();
      if (initialTab) {
        existing.switchTab(initialTab);
      } else if (existing.activeTab === 'physical') {
        existing.renderPhysical();
      }
      return existing;
    }

    const template = document.getElementById('modal-cisco-device');
    if (!template) return;

    // Reset template physical elements to clean state before cloning, so no device pollutes the template
    const tmplFaceplate = template.querySelector('#hw-faceplate-graphic');
    if (tmplFaceplate) tmplFaceplate.innerHTML = '';
    const tmplModules = template.querySelector('#hw-modules-list-container');
    if (tmplModules) tmplModules.innerHTML = '';

    const overlay = template.cloneNode(true);
    overlay.id = 'modal-device-' + node.id;
    overlay.dataset.nodeId = node.id;
    overlay.classList.remove('hidden');
    overlay.style.display = '';

    overlay.querySelectorAll('[id]').forEach(el => {
      el.dataset.field = el.id;
      el.id = el.id + '-' + node.id;
    });
    overlay.querySelectorAll('input[type="radio"]').forEach(r => {
      if (r.name) {
        r.dataset.originalName = r.name;
        r.name = r.name + '-' + node.id;
      }
    });

    document.body.appendChild(overlay);

    const winInst = new CiscoDeviceWindowInstance(this, this.app, node, overlay);

    const count = this.windowCount++;
    const baseLeft = Math.max(80, Math.min(window.innerWidth - 860, 140 + (count % 8) * 35));
    const baseTop = Math.max(60, Math.min(window.innerHeight - 620, 70 + (count % 8) * 35));
    winInst.setPosition(baseLeft, baseTop);

    winInst.show();
    winInst.bringToFront();

    if (initialTab) {
      winInst.switchTab(initialTab);
    } else {
      const info = this.getCategoryInfo(node);
      if (info.isIoT || info.isIoTMicrocontroller) {
        winInst.switchTab('iot');
      } else if (info.isHost || info.isServer || info.isSniffer || info.isVoIP) {
        winInst.switchTab('desktop');
      } else if (info.isWirelessRouter) {
        winInst.switchTab('gui');
      } else if (info.isRouter || info.isSwitch || info.isSecurity) {
        winInst.switchTab('physical');
      } else {
        winInst.switchTab('config');
      }
    }

    this.windows.set(node.id, winInst);
    return winInst;
  }

  closeWindow(nodeId) {
    const win = this.windows.get(nodeId);
    if (win) {
      win.hide();
    }
  }

  destroyWindow(nodeId) {
    const win = this.windows.get(nodeId);
    if (win) {
      win.destroy();
      this.windows.delete(nodeId);
    }
  }

  closeAllWindows() {
    this.windows.forEach(w => w.hide());
  }

  syncAllWindowsReadOnlyState() {
    this.windows.forEach(w => {
      try { w.syncReadOnlyObserverState?.(); } catch { }
    });
  }

  setupForDevice(node) {
    return this.openWindow(node);
  }

  renderDesktopOS(node, pane, winInst) {
    if (!pane || !node) return;

    const info = this.getCategoryInfo(node);
    const isMobile = info.isMobile;
    const t = (node.type || '').toLowerCase();
    const isSmartTV = t === 'smart_tv' || t === 'smarttv' || t.includes('smart_tv');
    const isCamera = t === 'cctv_camera' || t === 'camera' || t.includes('cctv') || t.includes('camara');

    const ifaceKey = Object.keys(node.interfaces)[0] || 'FastEthernet0';
    const firstIface = node.interfaces[ifaceKey] || {};
    const ipStr = firstIface.ip || '0.0.0.0';
    const gwStr = firstIface.gateway || node.defaultGateway || '0.0.0.0';
    const isConnected = Object.values(node.interfaces || {}).some(i => i.connectedTo || i.up);

    const apps = this.getDesktopAppSuite();

    if (isSmartTV) {
      const tvApps = apps.filter(a => ['browser', 'ipconfig', 'wireless', 'cmd', 'iperf', 'sniffer'].includes(a.key));
      pane.innerHTML = `
        <div class="desktop-modern-shell pt-smarttv-shell" style="height:100%;position:relative">
          <div class="pt-smarttv-bezel">
            <div class="pt-smarttv-topbar">
              <div class="pt-smarttv-brand">
                <span>📺</span>
                <strong>${node.name}</strong>
                <span class="pt-os-tag">Smart TV OS 4K</span>
              </div>
              <div class="pt-smarttv-status">
                <span class="desktop-os-badge">IP: ${ipStr} | GW: ${gwStr}</span>
                <span class="pt-link-pill ${isConnected ? 'online' : 'offline'}">${isConnected ? '● En Línea' : '○ Sin Red'}</span>
                <span class="pt-clock">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>

            <div class="pt-smarttv-body">
              <div class="pt-smarttv-hero">
                <div>
                  <div class="pt-smarttv-hero-kicker">CENTRO MULTIMEDIA & RED LAN/WI-FI</div>
                  <h4>${isConnected ? 'Conectado a la Red Local' : 'Sin Conexión a Internet / LAN'}</h4>
                  <p>Puerto activo: <strong>${ifaceKey}</strong> • DNS: <strong>${node.dnsServer || 'Auto'}</strong></p>
                </div>
                <div class="pt-smarttv-inputs">
                  <button type="button" class="pt-tv-input-btn active" data-input="SMART HOME">🏠 Smart Home</button>
                  <button type="button" class="pt-tv-input-btn" data-input="HDMI 1">🔌 HDMI 1</button>
                  <button type="button" class="pt-tv-input-btn" data-input="DLNA / IPTV">📡 IPTV</button>
                </div>
              </div>

              <div class="pt-smarttv-section-title">Aplicaciones de Red y Diagnóstico</div>
              <div class="pt-smarttv-apps-row">
                ${tvApps.map(app => `
                  <div class="cpt-desktop-card pt-smarttv-card" data-cptapp="${app.key}" title="${app.title} - ${app.desc}">
                    <div class="cpt-app-svg-wrapper">${this.getAppVectorSVG(app.key, 38)}</div>
                    <div class="cpt-app-title">${app.title}</div>
                    <div class="cpt-app-desc">${app.desc}</div>
                  </div>
                `).join('')}
              </div>

              <div class="pt-smarttv-section-title">Canales & Streaming (Vista Previa)</div>
              <div class="pt-smarttv-channels">
                <div class="pt-tv-channel-card" data-cptapp="browser"><strong>🌐 Jaspe Stream 4K</strong><span>Abrir Navegador Web</span></div>
                <div class="pt-tv-channel-card" data-cptapp="iperf"><strong>📊 Test Ancho de Banda</strong><span>Medir Throughput</span></div>
                <div class="pt-tv-channel-card" data-cptapp="ipconfig"><strong>⚙️ Ajustes de Red TV</strong><span>IPv4 / DHCP / DNS</span></div>
                <div class="pt-tv-channel-card" data-cptapp="cmd"><strong>🖥️ Consola Ping</strong><span>Probar Conectividad</span></div>
              </div>
            </div>
          </div>
          <div class="desktop-app-window-container hidden" style="position:absolute;inset:0;background:var(--blender-dark-850,rgba(15,23,42,0.98));z-index:20;padding:12px"></div>
        </div>
      `;

      pane.querySelectorAll('.pt-tv-input-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pane.querySelectorAll('.pt-tv-input-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
    } else if (isCamera) {
      const camApps = apps.filter(a => ['ipconfig', 'cmd', 'browser', 'nmap', 'sniffer', 'traffic'].includes(a.key));
      pane.innerHTML = `
        <div class="desktop-modern-shell pt-cctv-shell" style="height:100%;position:relative">
          <div class="pt-cctv-topbar">
            <div class="pt-cctv-brand">
              <span>📹</span>
              <strong>${node.name}</strong>
              <span class="pt-os-tag">IP-Cam PoE v5.8</span>
            </div>
            <div class="pt-cctv-status">
              <span class="desktop-os-badge">IP: ${ipStr} | GW: ${gwStr}</span>
              <span class="pt-link-pill ${isConnected ? 'online' : 'offline'}">${isConnected ? '⚡ PoE Link UP' : '○ Sin Enlace'}</span>
            </div>
          </div>

          <div class="pt-cctv-workspace">
            <div class="pt-cctv-viewport-panel">
              <div class="pt-cctv-feed" data-mode="color">
                <div class="pt-cctv-feed-hud-top">
                  <span>● REC • CAM-01 (${node.name})</span>
                  <span>1920x1080 • 30 FPS • H.265</span>
                </div>
                <div class="pt-cctv-reticle">
                  <div class="pt-cctv-crosshair">+</div>
                  <div class="pt-cctv-ptz-label">${isConnected ? 'TRANSMISIÓN RTSP EN VIVO' : 'ESPERANDO ENLACE ETHERNET / PoE'}</div>
                </div>
                <div class="pt-cctv-feed-hud-bottom">
                  <span>Puerto: ${ifaceKey}</span>
                  <span>${new Date().toLocaleString()}</span>
                </div>
              </div>
              <div class="pt-cctv-controls">
                <button type="button" class="pt-cctv-ctrl-btn active" data-cam-mode="color">☀️ Día (Color)</button>
                <button type="button" class="pt-cctv-ctrl-btn" data-cam-mode="ir">🌙 Visión Nocturna IR</button>
                <span class="pt-cctv-ptz-status">PTZ: Centro (0°, 0°)</span>
              </div>
            </div>

            <div class="pt-cctv-tools-panel">
              <div class="pt-smarttv-section-title" style="margin-top:0">Configuración & Red de Cámara</div>
              <div class="pt-cctv-apps-grid">
                ${camApps.map(app => `
                  <div class="cpt-desktop-card pt-cctv-card" data-cptapp="${app.key}" title="${app.title} - ${app.desc}">
                    <div class="cpt-app-svg-wrapper">${this.getAppVectorSVG(app.key, 32)}</div>
                    <div class="cpt-app-title">${app.title}</div>
                    <div class="cpt-app-desc">${app.desc}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="desktop-app-window-container hidden" style="position:absolute;inset:0;background:var(--blender-dark-850,rgba(15,23,42,0.98));z-index:20;padding:12px"></div>
        </div>
      `;

      const feedEl = pane.querySelector('.pt-cctv-feed');
      pane.querySelectorAll('.pt-cctv-ctrl-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pane.querySelectorAll('.pt-cctv-ctrl-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          if (feedEl) feedEl.dataset.mode = btn.dataset.camMode || 'color';
        });
      });
    } else {
      pane.innerHTML = `
      <div class="desktop-modern-shell" style="height:100%;position:relative">
        ${isMobile ? `
          <!-- MOBILE OS CASING FOR TABLET & SMARTPHONE -->
          <div class="pt-mobile-container">
            <div class="pt-mobile-device-frame ${node.type === 'tablet' ? 'tablet-frame' : ''}">
              <div class="pt-mobile-notch-area">
                <div class="pt-mobile-speaker"></div>
                <div class="pt-mobile-camera-lens"></div>
              </div>
              
              <div class="pt-mobile-status-bar">
                <div class="pt-mobile-status-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                <div class="pt-mobile-status-icons">
                  <span style="font-size:9px;font-weight:700;color:#38bdf8">Cisco 5G</span>
                  <span>📶</span>
                  <span>📡</span>
                  <span style="color:#4ade80">98% 🔋</span>
                </div>
              </div>

              <div class="pt-mobile-screen-body" style="padding:10px;height:calc(100% - 50px);overflow-y:auto">
                <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);padding:8px 12px;border-radius:12px;margin-bottom:12px;text-align:center">
                  <div style="font-size:22px;font-weight:700;color:#fff">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  <div style="font-size:10px;color:#94a3b8">${node.name} • ${ipStr}</div>
                </div>

                <div class="desktop-apps-grid" style="grid-template-columns:repeat(4,1fr);gap:10px;padding:4px">
                  ${apps.map(app => `
                    <div class="cpt-desktop-card" data-cptapp="${app.key}" title="${app.title} - ${app.desc}">
                      <div class="cpt-app-svg-wrapper">${this.getAppVectorSVG(app.key, 34)}</div>
                      <div class="cpt-app-title" style="font-size:9.5px">${app.title}</div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- Mobile Bottom Home Bar -->
              <div style="height:18px;display:flex;justify-content:center;align-items:center;background:rgba(0,0,0,0.5)">
                <div style="width:70px;height:4px;background:#94a3b8;border-radius:2px"></div>
              </div>
            </div>
          </div>
        ` : `
          <!-- 1:1 AUTHENTIC CISCO PACKET TRACER DESKTOP OS FOR WORKSTATIONS -->
          <div class="desktop-os-topbar">
            <div class="desktop-os-hostinfo">
              <span style="font-weight:700;color:var(--text-primary,#f8fafc)">💻 ${node.name}</span>
              <span style="color:var(--text-secondary,#64748b)">•</span>
              <span style="color:var(--text-secondary,#94a3b8);font-size:10px">${(node.type || 'PC').toUpperCase()} Virtual OS 15.4</span>
              <div class="desktop-os-badge">IP: ${ipStr} | GW: ${gwStr}</div>
            </div>
            <div class="desktop-os-search-box">
              <span style="font-size:10px">🔍</span>
              <input type="text" class="desktop-os-search-input cpt-app-search-input" placeholder="Buscar aplicación...">
            </div>
          </div>

          <div class="desktop-apps-grid cpt-desktop-grid">
            ${apps.map(app => `
              <div class="cpt-desktop-card" data-cptapp="${app.key}" title="${app.title} - ${app.desc}">
                <div class="cpt-app-svg-wrapper">${this.getAppVectorSVG(app.key, 42)}</div>
                <div class="cpt-app-title">${app.title}</div>
                <div class="cpt-app-desc">${app.desc}</div>
              </div>
            `).join('')}
          </div>
        `}

        <!-- Dynamic Subwindow Container for Opened Desktop Apps -->
        <div class="desktop-app-window-container hidden" style="position:absolute;inset:0;background:var(--blender-dark-850,rgba(15,23,42,0.98));z-index:20;padding:12px"></div>
      </div>
    `;
    }

    const shell = pane.querySelector('.desktop-modern-shell');
    const container = pane.querySelector('.desktop-app-window-container');

    const searchInput = pane.querySelector('.cpt-app-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase().trim();
        pane.querySelectorAll('.cpt-desktop-card').forEach(card => {
          const text = card.innerText.toLowerCase();
          card.style.display = text.includes(q) ? 'flex' : 'none';
        });
      });
    }

    pane.querySelectorAll('[data-cptapp]').forEach(card => {
      card.addEventListener('click', () => {
        const appKey = card.dataset.cptapp;
        this.openDesktopSubwindow(appKey, node, shell, container, winInst);
      });
    });
  }

  openDesktopSubwindow(appKey, node, shell, container, winInst) {
    if (!container || !shell) return;
    const apps = this.getDesktopAppSuite();
    const appInfo = apps.find(a => a.key === appKey) || { title: 'Aplicación', desc: '' };

    container.classList.remove('hidden');

    container.innerHTML = `
      <div class="desktop-subwindow" style="height:100%;display:flex;flex-direction:column">
        <div class="desktop-subwindow-header">
          <div class="desktop-subwindow-title">
            <span style="display:inline-flex;align-items:center">${this.getAppVectorSVG(appKey, 20)}</span>
            <span>${appInfo.title} - ${node.name}</span>
          </div>
          <div class="desktop-subwindow-controls">
            <button class="desktop-subwindow-btn" title="Minimizar">_</button>
            <button class="desktop-subwindow-btn" title="Maximizar">□</button>
            <button class="desktop-subwindow-close btn-close-cpt-subwindow" title="Cerrar y volver al escritorio">✕</button>
          </div>
        </div>
        <div class="desktop-subwindow-body cpt-subwindow-body" style="flex:1;overflow-y:auto;padding:14px;background:#0f172a">
          <!-- Rendered dynamically -->
        </div>
      </div>
    `;

    container.querySelector('.btn-close-cpt-subwindow')?.addEventListener('click', () => {
      container.classList.add('hidden');
      container.innerHTML = '';
    });

    const body = container.querySelector('.cpt-subwindow-body');
    if (!body) return;

    if (appKey === 'sniffer') {
      this._renderSubwindowSniffer(body, node);
    } else if (appKey === 'ipconfig') {
      this._renderSubwindowIPConfig(body, node);
    } else if (appKey === 'cmd') {
      this._renderSubwindowCMD(body, node);
    } else if (appKey === 'browser') {
      this._renderSubwindowBrowser(body, node);
    } else if (appKey === 'wireless') {
      this._renderSubwindowWireless(body, node);
    } else if (appKey === 'terminal') {
      this._renderSubwindowTerminal(body, node);
    } else if (appKey === 'editor') {
      this._renderSubwindowEditor(body, node);
    } else if (appKey === 'email') {
      this._renderSubwindowEmail(body, node);
    } else if (appKey === 'iot') {
      this._renderSubwindowIoT(body, node);
    } else if (appKey === 'traffic') {
      this._renderSubwindowTraffic(body, node);
    } else if (appKey === 'phone') {
      this._renderSubwindowPhone(body, node);
    } else if (appKey === 'vpn') {
      this._renderSubwindowVPN(body, node);
    } else if (appKey === 'firewall') {
      this._renderSubwindowFirewall(body, node);
    } else if (appKey === 'bluetooth') {
      this._renderSubwindowBluetooth(body, node);
    } else if (appKey === 'dialup') {
      this._renderSubwindowDialup(body, node);
    } else if (appKey === 'mib') {
      this._renderSubwindowMIB(body, node);
    } else if (appKey === 'userapps') {
      this._renderSubwindowUserApps(body, node);
    } else if (appKey === 'iperf') {
      this._renderSubwindowIperf(body, node);
    } else if (appKey === 'nmap') {
      this._renderSubwindowNmap(body, node);
    }
  }

  getAppVectorSVG(appKey, size = 36) {
    switch (appKey) {
      case 'sniffer':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="4" y="8" width="40" height="32" rx="6" fill="#0f172a" stroke="#0284c7" stroke-width="2.5"/>
          <path d="M12 24h6l4-8 6 16 4-8h6" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="38" cy="14" r="2" fill="#ef4444"/>
        </svg>`;
      case 'ipconfig':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="4" y="8" width="40" height="32" rx="6" fill="#1e293b" stroke="#0284c7" stroke-width="2.5"/>
          <rect x="10" y="14" width="28" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
          <circle cx="16" cy="20" r="2.5" fill="#38bdf8"/>
          <circle cx="24" cy="20" r="2.5" fill="#38bdf8"/>
          <circle cx="32" cy="20" r="2.5" fill="#22c55e"/>
          <path d="M12 32h24M18 36h12" stroke="#ea580c" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
      case 'cmd':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="4" y="8" width="40" height="32" rx="6" fill="#090d16" stroke="#334155" stroke-width="2.5"/>
          <rect x="4" y="8" width="40" height="10" rx="6" fill="#1e293b"/>
          <circle cx="10" cy="13" r="2" fill="#ef4444"/>
          <circle cx="16" cy="13" r="2" fill="#eab308"/>
          <circle cx="22" cy="13" r="2" fill="#22c55e"/>
          <path d="M12 26l6 5-6 5M22 36h10" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
      case 'browser':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="18" fill="#0c4a6e" stroke="#0284c7" stroke-width="2.5"/>
          <ellipse cx="24" cy="24" rx="8" ry="18" stroke="#38bdf8" stroke-width="2"/>
          <path d="M6 24h36M8 15h32M8 33h32" stroke="#38bdf8" stroke-width="1.8"/>
          <circle cx="36" cy="12" r="5" fill="#ea580c"/>
        </svg>`;
      case 'wifi':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="8" y="18" width="32" height="22" rx="5" fill="#1e293b" stroke="#16a34a" stroke-width="2.5"/>
          <circle cx="24" cy="29" r="3" fill="#22c55e"/>
          <path d="M17 22a10 10 0 0 1 14 0M12 17a17 17 0 0 1 24 0M7 12a24 24 0 0 1 34 0" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="34" y1="18" x2="38" y2="6" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
      case 'terminal':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="8" width="36" height="28" rx="5" fill="#18181b" stroke="#f59e0b" stroke-width="2.5"/>
          <rect x="10" y="12" width="28" height="20" rx="3" fill="#0a0a0c"/>
          <path d="M14 20h8M14 24h14M14 28h6" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>
          <path d="M16 36l-4 6h24l-4-6" fill="#27272a" stroke="#71717a" stroke-width="2"/>
        </svg>`;
      case 'dialup':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="16" width="36" height="20" rx="4" fill="#1e293b" stroke="#6366f1" stroke-width="2.5"/>
          <circle cx="14" cy="26" r="2.5" fill="#818cf8"/>
          <circle cx="22" cy="26" r="2.5" fill="#818cf8"/>
          <circle cx="30" cy="26" r="2.5" fill="#22c55e"/>
          <path d="M10 12c4-4 12-4 16 0M34 16c2-3 6-3 8 0" stroke="#a5b4fc" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case 'vpn':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <path d="M24 6l16 6v12c0 10-7 16-16 18-9-2-16-8-16-18V12l16-6z" fill="#312e81" stroke="#818cf8" stroke-width="2.5"/>
          <circle cx="24" cy="22" r="4.5" fill="#fbbf24"/>
          <path d="M24 26.5v7M21 30.5h6" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
      case 'traffic':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="8" width="36" height="32" rx="6" fill="#1e1b4b" stroke="#c084fc" stroke-width="2.5"/>
          <path d="M10 24h6l4-10 6 20 4-10h8" stroke="#e879f9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="26" cy="34" r="2" fill="#38bdf8"/>
        </svg>`;
      case 'mib':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="18" y="6" width="12" height="8" rx="2" fill="#0f766e" stroke="#2dd4bf" stroke-width="2"/>
          <path d="M24 14v8M14 22h20M14 22v6M34 22v6" stroke="#2dd4bf" stroke-width="2"/>
          <rect x="8" y="28" width="12" height="8" rx="2" fill="#134e4a" stroke="#2dd4bf" stroke-width="2"/>
          <rect x="28" y="28" width="12" height="8" rx="2" fill="#134e4a" stroke="#2dd4bf" stroke-width="2"/>
        </svg>`;
      case 'cisco_phone':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="8" y="6" width="32" height="36" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
          <rect x="12" y="10" width="24" height="12" rx="2" fill="#0284c7"/>
          <circle cx="16" cy="27" r="1.8" fill="#94a3b8"/><circle cx="24" cy="27" r="1.8" fill="#94a3b8"/><circle cx="32" cy="27" r="1.8" fill="#94a3b8"/>
          <circle cx="16" cy="33" r="1.8" fill="#94a3b8"/><circle cx="24" cy="33" r="1.8" fill="#94a3b8"/><circle cx="32" cy="33" r="1.8" fill="#94a3b8"/>
        </svg>`;
      case 'email':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="10" width="36" height="28" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="2.5"/>
          <path d="M8 12l16 14L40 12" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="34" cy="26" r="5" fill="#f59e0b"/>
          <text x="34" y="28" font-size="7" fill="#000" font-weight="bold" text-anchor="middle">@</text>
        </svg>`;
      case 'editor':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <path d="M12 6h16l10 10v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill="#475569" stroke="#cbd5e1" stroke-width="2.5"/>
          <path d="M28 6v10h10" stroke="#cbd5e1" stroke-width="2.5"/>
          <line x1="14" y1="22" x2="32" y2="22" stroke="#f1f5f9" stroke-width="2" stroke-linecap="round"/>
          <line x1="14" y1="28" x2="30" y2="28" stroke="#f1f5f9" stroke-width="2" stroke-linecap="round"/>
          <line x1="14" y1="34" x2="24" y2="34" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case 'iot':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <path d="M24 6l16 12v22a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V18l16-12z" fill="#065f46" stroke="#34d399" stroke-width="2.5"/>
          <circle cx="24" cy="26" r="6" fill="#10b981"/>
          <path d="M18 20a9 9 0 0 1 12 0M15 16a14 14 0 0 1 18 0" stroke="#6ee7b7" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case 'firewall':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="8" width="36" height="32" rx="4" fill="#991b1b" stroke="#f87171" stroke-width="2.5"/>
          <path d="M6 18h36M6 28h36M18 8v10M30 8v10M12 18v10M24 18v10M36 18v10M18 28v12M30 28v12" stroke="#fca5a5" stroke-width="2"/>
        </svg>`;
      case 'bluetooth':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="18" fill="#1e1b4b" stroke="#6366f1" stroke-width="2.5"/>
          <path d="M17 17l14 14-7 7V10l7 7-14 14" stroke="#818cf8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
      case 'iperf':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <path d="M8 36a18 18 0 1 1 32 0" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>
          <path d="M14 34a12 12 0 1 1 20 0" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="2 3"/>
          <line x1="24" y1="26" x2="33" y2="15" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
          <circle cx="24" cy="26" r="4" fill="#38bdf8"/>
          <path d="M12 38h24" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case 'nmap':
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <path d="M24 4L8 11v13c0 10.5 6.8 20.3 16 23 9.2-2.7 16-12.5 16-23V11L24 4z" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
          <circle cx="24" cy="22" r="9" stroke="#0ea5e9" stroke-width="2" stroke-dasharray="2 2"/>
          <circle cx="24" cy="22" r="4" fill="#38bdf8"/>
          <path d="M24 13v18M15 22h18" stroke="#38bdf8" stroke-width="1.8"/>
        </svg>`;
      case 'userapps':
      default:
        return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="8" width="36" height="32" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
          <path d="M16 18l-5 6 5 6M32 18l5 6-5 6M26 16l-4 16" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    }
  }

  getDesktopAppSuite() {
    return [
      { key: 'sniffer', title: 'Packet Sniffer Analizador', desc: 'Captura y Análisis de Tramas L2/L3 en Vivo', cat: 'tools' },
      { key: 'ipconfig', title: 'Configuración IP', desc: 'IPv4, IPv6, Gateway & DNS', cat: 'network' },
      { key: 'cmd', title: 'Command Prompt', desc: 'Ping, Tracert, Arp & Ipconfig', cat: 'terminal' },
      { key: 'browser', title: 'Navegador Web', desc: 'Cliente HTTP / HTTPS', cat: 'network' },
      { key: 'wifi', title: 'PC Wireless', desc: 'Site Survey & Conexión Wi-Fi', cat: 'network' },
      { key: 'terminal', title: 'Terminal Serie', desc: 'Consola COM1 RS-232 a IOS', cat: 'terminal' },
      { key: 'dialup', title: 'Módem Telefónico', desc: 'Marcación Dial-up & PPP', cat: 'network' },
      { key: 'vpn', title: 'Cliente VPN', desc: 'Túneles Seguros IPsec / SSL', cat: 'security' },
      { key: 'nmap', title: 'Nmap Scanner', desc: 'Auditoría de Seguridad y Puertos', cat: 'security' },
      { key: 'iperf', title: 'Iperf SpeedTest', desc: 'Prueba de Ancho de Banda y Rendimiento', cat: 'tools' },
      { key: 'traffic', title: 'Generador Tráfico', desc: 'Pruebas de Paquetes UDP/ICMP', cat: 'tools' },
      { key: 'mib', title: 'Navegador MIB', desc: 'Árbol Jerárquico SNMP OID', cat: 'tools' },
      { key: 'cisco_phone', title: 'IP Communicator', desc: 'Teléfono Softphone VoIP Cisco', cat: 'voice' },
      { key: 'email', title: 'Correo Electrónico', desc: 'Cliente POP3 & SMTP', cat: 'network' },
      { key: 'editor', title: 'Editor de Texto', desc: 'Bloc de Notas & Scripts', cat: 'tools' },
      { key: 'iot', title: 'Monitor IoT', desc: 'Sensores & Actuadores en Vivo', cat: 'iot' },
      { key: 'firewall', title: 'Cortafuegos IPv4/v6', desc: 'Filtro de Tráfico & Puertos', cat: 'security' },
      { key: 'bluetooth', title: 'Bluetooth Inalámbrico', desc: 'Emparejamiento de Dispositivos', cat: 'wireless' },
      { key: 'userapps', title: 'User Apps', desc: 'Scripts & Procesos de Usuario', cat: 'tools' }
    ];
  }


  _renderSubwindowSniffer(body, node) {
    node.snifferPackets = node.snifferPackets || [
      { num: 1, time: '0.000', src: '192.168.1.10', dst: '192.168.1.1', proto: 'ARP', len: 42, info: 'Who has 192.168.1.1? Tell 192.168.1.10' },
      { num: 2, time: '0.002', src: '192.168.1.1', dst: '192.168.1.10', proto: 'ARP', len: 42, info: '192.168.1.1 is at 0001.C7D4.1A01' },
      { num: 3, time: '0.015', src: '192.168.1.10', dst: '192.168.1.1', proto: 'ICMP', len: 74, info: 'Echo (ping) request  id=0x0001, seq=1/256, ttl=128' },
      { num: 4, time: '0.017', src: '192.168.1.1', dst: '192.168.1.10', proto: 'ICMP', len: 74, info: 'Echo (ping) reply    id=0x0001, seq=1/256, ttl=255' },
      { num: 5, time: '0.120', src: '192.168.1.10', dst: '192.168.1.100', proto: 'DNS', len: 68, info: 'Standard query 0x1a2b A cisco.com' },
      { num: 6, time: '0.125', src: '192.168.1.100', dst: '192.168.1.10', proto: 'DNS', len: 84, info: 'Standard query response 0x1a2b A 198.51.100.1' },
      { num: 7, time: '0.140', src: '192.168.1.10', dst: '198.51.100.1', proto: 'TCP', len: 66, info: '52410 → 80 [SYN] Seq=0 Win=64240 Len=0' },
      { num: 8, time: '0.143', src: '198.51.100.1', dst: '192.168.1.10', proto: 'TCP', len: 66, info: '80 → 52410 [SYN, ACK] Seq=0 Ack=1 Win=65535 Len=0' }
    ];

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#090d16;border:1px solid #1e293b;border-radius:4px;overflow:hidden">
        <!-- Sniffer Toolbar -->
        <div style="background:#0f172a;padding:8px 12px;border-bottom:1px solid #1e293b;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:center;gap:8px">
            <button id="btn-sniffer-toggle" style="background:#22c55e;border:none;padding:5px 14px;border-radius:3px;color:#fff;font-weight:700;font-size:11px;cursor:pointer">
              ● Capturando Tráfico
            </button>
            <button id="btn-sniffer-clear" style="background:#334155;border:none;padding:5px 12px;border-radius:3px;color:#cbd5e1;font-size:11px;cursor:pointer">
              Limpiar Buffer
            </button>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:10px;color:#94a3b8">Filtro Protocolo:</span>
            <select id="sniffer-proto-filter" style="padding:3px 6px;background:#1e293b;border:1px solid #475569;color:#fff;font-size:10.5px;border-radius:3px">
              <option value="ALL">Todos los Protocolos</option>
              <option value="ICMP">ICMP (Ping / Echo)</option>
              <option value="ARP">ARP (Resolución MAC)</option>
              <option value="TCP">TCP (HTTP, SSH, FTP)</option>
              <option value="DNS">DNS (Consultas de Dominio)</option>
            </select>
          </div>
        </div>

        <!-- Packet Capture Table -->
        <div style="flex:1;overflow-y:auto;background:#060a10">
          <table style="width:100%;border-collapse:collapse;font-size:10.5px;font-family:monospace;text-align:left">
            <thead style="background:#0d131f;color:#94a3b8;position:sticky;top:0;border-bottom:1px solid #1e293b">
              <tr>
                <th style="padding:5px 8px;width:35px">No.</th>
                <th style="padding:5px 8px;width:60px">Tiempo</th>
                <th style="padding:5px 8px;width:110px">Origen</th>
                <th style="padding:5px 8px;width:110px">Destino</th>
                <th style="padding:5px 8px;width:55px">Proto</th>
                <th style="padding:5px 8px;width:40px">Len</th>
                <th style="padding:5px 8px">Información de Trama</th>
              </tr>
            </thead>
            <tbody id="sniffer-packet-tbody">
              <!-- Dynamically populated -->
            </tbody>
          </table>
        </div>

        <!-- Frame Inspector Bottom Area -->
        <div style="height:90px;background:#0d131f;border-top:1px solid #1e293b;padding:8px 12px;font-family:monospace;font-size:10px;color:#94a3b8;overflow-y:auto">
          <div style="color:#38bdf8;font-weight:700;margin-bottom:2px">▸ Frame 3: 74 bytes on wire (592 bits), 74 bytes captured on interface Port0</div>
          <div style="color:#cbd5e1">▸ Ethernet II, Src: Cisco_d4:1a:01 (00:01:c7:d4:1a:01), Dst: Broadcast (ff:ff:ff:ff:ff:ff)</div>
          <div style="color:#f59e0b">▸ Internet Protocol Version 4, Src: 192.168.1.10, Dst: 192.168.1.1</div>
          <div style="color:#22c55e">▸ Internet Control Message Protocol (Echo request, id 0x0001, seq 1, ttl 128)</div>
        </div>
      </div>
    `;

    const renderTable = (filter = 'ALL') => {
      const tbody = body.querySelector('#sniffer-packet-tbody');
      if (!tbody) return;
      tbody.innerHTML = '';
      const list = node.snifferPackets.filter(p => filter === 'ALL' || p.proto === filter);
      list.forEach(p => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid rgba(255,255,255,0.04)';
        tr.style.cursor = 'pointer';
        const protoColor = p.proto === 'ICMP' ? '#38bdf8' : (p.proto === 'ARP' ? '#f59e0b' : (p.proto === 'DNS' ? '#a855f7' : '#22c55e'));
        tr.innerHTML = `
          <td style="padding:4px 8px;color:#64748b">${p.num}</td>
          <td style="padding:4px 8px;color:#94a3b8">${p.time}</td>
          <td style="padding:4px 8px;color:#cbd5e1">${p.src}</td>
          <td style="padding:4px 8px;color:#cbd5e1">${p.dst}</td>
          <td style="padding:4px 8px;font-weight:700;color:${protoColor}">${p.proto}</td>
          <td style="padding:4px 8px;color:#64748b">${p.len}</td>
          <td style="padding:4px 8px;color:#e2e8f0">${p.info}</td>
        `;
        tbody.appendChild(tr);
      });
    };

    renderTable();

    body.querySelector('#sniffer-proto-filter')?.addEventListener('change', (e) => {
      renderTable(e.target.value);
    });

    body.querySelector('#btn-sniffer-clear')?.addEventListener('click', () => {
      node.snifferPackets = [];
      renderTable();
      this.app._showToast('Buffer del Sniffer vaciado.', 'info');
    });

    let isCapturing = true;
    body.querySelector('#btn-sniffer-toggle')?.addEventListener('click', (e) => {
      isCapturing = !isCapturing;
      e.target.style.background = isCapturing ? '#22c55e' : '#dc2626';
      e.target.innerText = isCapturing ? '● Capturando Tráfico' : '■ Captura Detenida';
    });
  }

  _renderSubwindowIPConfig(body, node) {
    const ports = Object.keys(node.interfaces);
    const activePort = ports[0] || 'FastEthernet0';
    const iface = node.interfaces[activePort] || {};

    body.innerHTML = `
      <div class="ipconfig-box" style="background:var(--blender-dark-800,#111827);border:1px solid var(--blender-border,#374151);border-radius:6px;padding:16px;color:var(--text-primary,#f3f4f6)">
        <div style="display:flex;align-items:center;margin-bottom:14px;border-bottom:1px solid var(--blender-border-subtle,rgba(255,255,255,0.08));padding-bottom:10px">
          <label style="width:140px;font-size:12px;color:var(--text-secondary,#94a3b8);font-weight:600">Interfaz de Red:</label>
          <select id="sub-ip-port-select" class="select-input" style="flex:1;background:var(--blender-dark-900,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-primary,#f8fafc);padding:6px 10px;border-radius:4px">
            ${ports.map(p => `<option value="${p}" ${p === activePort ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>

        <div style="font-size:12px;font-weight:700;color:#0284c7;margin-bottom:8px">Configuración IPv4</div>
        <div class="ipconfig-radio-group" style="display:flex;gap:20px;margin-bottom:12px">
          <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer">
            <input type="radio" name="sub-ip-dhcp-toggle" value="dhcp" ${iface.dhcpEnabled ? 'checked' : ''}> DHCP
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer">
            <input type="radio" name="sub-ip-dhcp-toggle" value="static" ${!iface.dhcpEnabled ? 'checked' : ''}> Static (Estática)
          </label>
        </div>

        <div style="display:grid;grid-template-columns:140px 1fr;gap:8px;margin-bottom:16px;align-items:center">
          <label style="font-size:11px;color:var(--text-secondary,#94a3b8)">Dirección IP:</label>
          <input type="text" id="sub-ip-val" value="${iface.ip || '192.168.1.10'}" style="background:var(--blender-dark-900,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-primary,#fff);padding:6px 10px;border-radius:4px;font-family:monospace">

          <label style="font-size:11px;color:var(--text-secondary,#94a3b8)">Máscara de Subred:</label>
          <input type="text" id="sub-ip-mask" value="${iface.subnet || iface.mask || '255.255.255.0'}" style="background:var(--blender-dark-900,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-primary,#fff);padding:6px 10px;border-radius:4px;font-family:monospace">

          <label style="font-size:11px;color:var(--text-secondary,#94a3b8)">Gateway Predeterminado:</label>
          <input type="text" id="sub-ip-gw" value="${iface.gateway || '192.168.1.1'}" style="background:var(--blender-dark-900,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-primary,#fff);padding:6px 10px;border-radius:4px;font-family:monospace">

          <label style="font-size:11px;color:var(--text-secondary,#94a3b8)">Servidor DNS:</label>
          <input type="text" id="sub-ip-dns" value="${iface.dns || '8.8.8.8'}" style="background:var(--blender-dark-900,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-primary,#fff);padding:6px 10px;border-radius:4px;font-family:monospace">
        </div>

        <div style="font-size:12px;font-weight:700;color:#0284c7;margin-bottom:8px;border-top:1px solid var(--blender-border-subtle,rgba(255,255,255,0.08));padding-top:12px">Configuración IPv6</div>
        <div style="display:flex;gap:20px;margin-bottom:12px">
          <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer">
            <input type="radio" name="sub-ipv6-toggle" value="auto" checked> Auto Config
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer">
            <input type="radio" name="sub-ipv6-toggle" value="static"> Static
          </label>
        </div>
        <div style="display:grid;grid-template-columns:140px 1fr;gap:8px;align-items:center">
          <label style="font-size:11px;color:#94a3b8">Dirección IPv6:</label>
          <input type="text" id="sub-ipv6-val" value="${iface.ipv6 || '2001:DB8:ACAD:1::10/64'}" style="background:#1e293b;border:1px solid #475569;color:#fff;padding:6px 10px;border-radius:4px;font-family:monospace">
        </div>

        <div id="sub-ip-feedback" style="margin-top:12px;font-size:11px;font-weight:600;color:#22c55e">Estado: Interfaz configurada correctamente.</div>
      </div>
    `;

    const saveChanges = () => {
      const port = (body.querySelector('#' + 'sub-ip-port-select') || document.getElementById('sub-ip-port-select'))?.value;
      if (!port || !node.interfaces[port]) return;
      node.interfaces[port].ip = (body.querySelector('#' + 'sub-ip-val') || document.getElementById('sub-ip-val'))?.value.trim();
      node.interfaces[port].subnet = (body.querySelector('#' + 'sub-ip-mask') || document.getElementById('sub-ip-mask'))?.value.trim();
      node.interfaces[port].mask = (body.querySelector('#' + 'sub-ip-mask') || document.getElementById('sub-ip-mask'))?.value.trim();
      node.interfaces[port].gateway = (body.querySelector('#' + 'sub-ip-gw') || document.getElementById('sub-ip-gw'))?.value.trim();
      node.interfaces[port].dns = (body.querySelector('#' + 'sub-ip-dns') || document.getElementById('sub-ip-dns'))?.value.trim();
      if (this.app) {
        this.app.updateDiagnosticsUI?.();
        this.app.updateOutlinerUI?.();
      }
      const fb = (body.querySelector('#' + 'sub-ip-feedback') || document.getElementById('sub-ip-feedback'));
      if (fb) {
        fb.innerText = '✓ Parámetros IP guardados y sincronizados en la simulación.';
        fb.style.color = '#22c55e';
      }
    };

    ['sub-ip-val', 'sub-ip-mask', 'sub-ip-gw', 'sub-ip-dns'].forEach(id => {
      (body.querySelector('#' + id) || document.getElementById(id))?.addEventListener('input', saveChanges);
    });

    const portSelectEl = body.querySelector('#sub-ip-port-select');
    portSelectEl?.addEventListener('change', () => {
      const pName = portSelectEl.value;
      const selIf = node.interfaces[pName];
      if (!selIf) return;
      const ipEl = body.querySelector('#sub-ip-val');
      const maskEl = body.querySelector('#sub-ip-mask');
      const gwEl = body.querySelector('#sub-ip-gw');
      const dnsEl = body.querySelector('#sub-ip-dns');
      if (ipEl) ipEl.value = selIf.ip || '';
      if (maskEl) maskEl.value = selIf.subnet || selIf.mask || '255.255.255.0';
      if (gwEl) gwEl.value = selIf.gateway || '';
      if (dnsEl) dnsEl.value = selIf.dns || '';
      const rDhcp = body.querySelector('input[name="sub-ip-dhcp-toggle"][value="dhcp"]');
      const rStat = body.querySelector('input[name="sub-ip-dhcp-toggle"][value="static"]');
      if (rDhcp && rStat) {
        rDhcp.checked = Boolean(selIf.dhcpEnabled);
        rStat.checked = !selIf.dhcpEnabled;
      }
    });

    body.querySelectorAll('input[name="sub-ip-dhcp-toggle"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (e.target.value === 'static') {
          const ifaceKey = body.querySelector('#sub-ip-port-select')?.value || activePort;
          if (node.interfaces[ifaceKey]) node.interfaces[ifaceKey].dhcpEnabled = false;
          return;
        }
        if (e.target.value === 'dhcp') {
          const fb = body.querySelector('#sub-ip-feedback') || document.getElementById('sub-ip-feedback');
          if (fb) { fb.innerText = '⏳ Solicitando dirección IP vía DHCP (DISCOVER/OFFER/REQUEST/ACK)...'; fb.style.color = '#38bdf8'; }
          setTimeout(() => {
            const engine = window.app?.engine || this.app?.engine;
            const lease = engine?.requestDHCP ? engine.requestDHCP(node.id) : null;
            if (lease) {
              body.querySelector('#sub-ip-val').value = lease.ip;
              body.querySelector('#sub-ip-mask').value = lease.subnet;
              body.querySelector('#sub-ip-gw').value = lease.gateway;
              body.querySelector('#sub-ip-dns').value = lease.dns;
              const ifaceKey = body.querySelector('#sub-ip-port-select')?.value || activePort;
              if (node.interfaces[ifaceKey]) node.interfaces[ifaceKey].dhcpEnabled = true;
              node.defaultGateway = lease.gateway;
              node.dnsServer = lease.dns;
              saveChanges();
              if (fb) { fb.innerText = `✓ DHCP Request Successful (Lease IP: ${lease.ip} Msk: ${lease.subnet})`; fb.style.color = '#22c55e'; }
              window.app?._showToast(`✓ IP concedida vía DHCP: ${lease.ip}`, 'success');
            } else {
              const r1 = 1 + Math.floor(Math.random() * 254);
              const r2 = 1 + Math.floor(Math.random() * 254);
              const apipaIp = `169.254.${r1}.${r2}`;
              (body.querySelector('#' + 'sub-ip-val') || document.getElementById('sub-ip-val')).value = apipaIp;
              (body.querySelector('#' + 'sub-ip-mask') || document.getElementById('sub-ip-mask')).value = '255.255.0.0';
              (body.querySelector('#' + 'sub-ip-gw') || document.getElementById('sub-ip-gw')).value = '0.0.0.0';
              (body.querySelector('#' + 'sub-ip-dns') || document.getElementById('sub-ip-dns')).value = '0.0.0.0';
              const ifaceKey = (body.querySelector('#' + 'sub-ip-port-select') || document.getElementById('sub-ip-port-select'))?.value || activePort;
              if (node.interfaces[ifaceKey]) node.interfaces[ifaceKey].dhcpEnabled = true;
              saveChanges();
              if (fb) { fb.innerText = `⚠️ DHCP failed. APIPA is being used (${apipaIp}).`; fb.style.color = '#f59e0b'; }
              window.app?._showToast(`⚠️ Servidor DHCP no respondió. Concedida APIPA ${apipaIp}`, 'warning');
            }
          }, 400);
        }
      });
    });
  }

  // 2. COMMAND PROMPT (CMD) SUBWINDOW
  _renderSubwindowCMD(body, node) {
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#090d16;border:1px solid #1e293b;border-radius:6px;overflow:hidden;font-family:monospace">
        <div id="cpt-cmd-screen" style="flex:1;padding:12px;color:#22c55e;font-size:12px;overflow-y:auto;line-height:1.45">
          <div>Símbolo del sistema [Jaspe Network OS v8.2]</div>
          <div>(c) Jaspe Network Suite. Todos los derechos reservados.</div>
          <div style="margin-top:8px">Escribe 'help' para ver los comandos de red disponibles.</div>
          <br>
        </div>
        <div style="display:flex;align-items:center;background:#030712;padding:6px 12px;border-top:1px solid #1f2937">
          <span style="color:#22c55e;font-weight:700;margin-right:6px">C:\\></span>
          <input type="text" id="cpt-cmd-input" style="flex:1;background:transparent;border:none;outline:none;color:#f8fafc;font-family:monospace;font-size:12px" autofocus placeholder="Escribe ipconfig, ping, tracert, arp -a...">
        </div>
      </div>
    `;

    const input = (body.querySelector('#' + 'cpt-cmd-input') || document.getElementById('cpt-cmd-input'));
    const screen = (body.querySelector('#' + 'cpt-cmd-screen') || document.getElementById('cpt-cmd-screen'));
    input?.focus();

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const raw = input.value.trim();
        input.value = '';
        if (!raw) return;

        screen.innerHTML += `<div><span style="color:#22c55e">C:\\></span> ${raw}</div>`;
        const parts = raw.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts[1] || '';

        if (cmd === 'help') {
          screen.innerHTML += `
            <div style="color:#94a3b8">Comandos disponibles en el Símbolo del sistema:</div>
            <div style="color:#f1f5f9;margin-left:12px">
              <strong>ipconfig</strong> / <strong>ipconfig /all</strong> / <strong>/release</strong> / <strong>/renew</strong><br>
              <strong>ping &lt;ip&gt;</strong> - Envía 4 paquetes ICMP reales salto a salto<br>
              <strong>tracert &lt;ip&gt;</strong> - Traza la ruta IP real a través de routers<br>
              <strong>arp -a</strong> - Muestra la tabla ARP local del dispositivo<br>
              <strong>nmap &lt;ip&gt; [-sS] [-sV]</strong> - Escaneo de puertos de red<br>
              <strong>cls</strong> - Limpia la pantalla de la consola
            </div><br>
          `;
        } else if (cmd === 'cls') {
          screen.innerHTML = '<div>Símbolo del sistema [Jaspe Network OS v8.2]</div><br>';
        } else if (cmd === 'ipconfig') {
          const subOpt = (parts[1] || '').toLowerCase();
          const engine = window.app?.engine || this.app?.engine;
          if (subOpt === '/release') {
            Object.values(node.interfaces || {}).forEach(ifc => {
              if (ifc.dhcpEnabled) { ifc.ip = '0.0.0.0'; ifc.gateway = ''; ifc.dns = ''; }
            });
            screen.innerHTML += '<div style="color:#f59e0b">Dirección IP liberada (0.0.0.0).</div><br>';
          } else if (subOpt === '/renew') {
            const lease = engine?.requestDHCP ? engine.requestDHCP(node.id) : null;
            const firstIf = Object.values(node.interfaces || {})[0];
            if (lease && firstIf) {
              firstIf.ip = lease.ip; firstIf.subnet = lease.subnet; firstIf.mask = lease.subnet;
              firstIf.gateway = lease.gateway; firstIf.dns = lease.dns; firstIf.dhcpEnabled = true;
              node.defaultGateway = lease.gateway; node.dnsServer = lease.dns;
              screen.innerHTML += `<div style="color:#22c55e">DHCP renovado: IP ${lease.ip}, Máscara ${lease.subnet}, Gateway ${lease.gateway}, DNS ${lease.dns}</div><br>`;
            } else {
              screen.innerHTML += '<div style="color:#ef4444">Error al renovar DHCP: no se pudo contactar al servidor DHCP.</div><br>';
            }
          } else {
            Object.keys(node.interfaces).forEach(ifaceName => {
              const iface = node.interfaces[ifaceName];
              screen.innerHTML += `
                <div style="color:#38bdf8;margin-top:6px">Adaptador Ethernet ${ifaceName}:</div>
                <div style="margin-left:16px;color:#e2e8f0">
                  Dirección IPv4. . . . . . . . . . : ${iface.ip || '0.0.0.0'}<br>
                  Máscara de subred . . . . . . . . : ${iface.subnet || iface.mask || '255.255.255.0'}<br>
                  Puerta de enlace predeterminada . : ${iface.gateway || node.defaultGateway || '0.0.0.0'}<br>
                  ${subOpt === '/all' ? 'Dirección física (MAC) . . . . . : ' + (iface.mac || '0001.42A3.89B1') + '<br>DHCP habilitado . . . . . . . . . : ' + (iface.dhcpEnabled ? 'Sí' : 'No') + '<br>Servidor DNS . . . . . . . . . . : ' + (iface.dns || node.dnsServer || '0.0.0.0') + '<br>' : ''}
                </div>
              `;
            });
            screen.innerHTML += '<br>';
          }
        } else if (cmd === 'ping') {
          if (!arg) {
            screen.innerHTML += '<div style="color:#ef4444">Uso: ping &lt;dirección_ip&gt;</div><br>';
          } else {
            const engine = window.app?.engine || this.app?.engine;
            screen.innerHTML += `<div>Haciendo ping a ${arg} con 32 bytes de datos:</div>`;
            screen.scrollTop = screen.scrollHeight;

            let seq = 0;
            let received = 0;
            const rtts = [];
            const interval = setInterval(() => {
              seq++;
              const probe = engine?.probeSingleICMP ? engine.probeSingleICMP(node.id, arg, { arpFirstDrop: seq === 1 }) : { success: false, msg: 'Motor no disponible.' };
              if (probe.success) {
                received++;
                rtts.push(probe.rttMs || 2);
                screen.innerHTML += `<div>Respuesta desde ${arg}: bytes=32 tiempo=${probe.rttMs || 2}ms TTL=${probe.ttl || 128}</div>`;
              } else if (probe.reason === 'NO_ROUTE' || probe.reason === 'NO_GATEWAY') {
                const myIp = Object.values(node.interfaces || {})[0]?.ip || '127.0.0.1';
                screen.innerHTML += `<div style="color:#f59e0b">Respuesta desde ${myIp}: Host de destino inaccesible (${probe.msg}).</div>`;
              } else {
                screen.innerHTML += `<div style="color:#f59e0b">Tiempo de espera agotado para esta solicitud.</div>`;
              }
              screen.scrollTop = screen.scrollHeight;

              if (seq >= 4) {
                clearInterval(interval);
                const lost = 4 - received;
                const lossPct = Math.round((lost / 4) * 100);
                screen.innerHTML += `
                <br><div>Estadísticas de ping para ${arg}:</div>
                <div style="margin-left:16px">Paquetes: enviados = 4, recibidos = ${received}, perdidos = ${lost} (${lossPct}% perdidos)</div>
              `;
                if (received > 0) {
                  const minR = Math.min(...rtts);
                  const maxR = Math.max(...rtts);
                  const avgR = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
                  screen.innerHTML += `
                  <div style="margin-left:16px">Tiempos aproximados de ida y vuelta en milisegundos:</div>
                  <div style="margin-left:24px">Mínimo = ${minR}ms, Máximo = ${maxR}ms, Media = ${avgR}ms</div><br>
                `;
                } else {
                  screen.innerHTML += '<div style="color:#ef4444;margin-left:16px;margin-top:4px">Fallo de comunicación: verifique interfaces, máscara VLSM, gateway o tablas de enrutamiento.</div><br>';
                }
                screen.scrollTop = screen.scrollHeight;
                window.app?.renderFlowGraph?.();
              }
            }, 700);
          }
        } else if (cmd === 'tracert' || cmd === 'traceroute') {
          if (!arg) {
            screen.innerHTML += '<div style="color:#ef4444">Uso: tracert &lt;dirección_ip&gt;</div><br>';
          } else {
            const engine = window.app?.engine || this.app?.engine;
            screen.innerHTML += `<div>Traza a la dirección ${arg} sobre un máximo de 30 saltos:</div>`;
            screen.scrollTop = screen.scrollHeight;
            const res = engine?.resolveL3Route ? engine.resolveL3Route(node.id, arg) : { success: false, traceHops: [] };
            const hops = [...(res.traceHops || [])];
            if (res.success && res.targetIface && res.targetNode.id !== node.id) {
              hops.push({ name: res.targetNode.name, ip: res.targetIface.ip });
            }
            let idx = 0;
            const hopInterval = setInterval(() => {
              if (idx < hops.length) {
                const h = hops[idx];
                const rtt1 = Math.max(1, (idx + 1) * 2);
                screen.innerHTML += `<div>  ${String(idx + 1).padStart(2, ' ')}    ${rtt1} ms    ${rtt1 + 1} ms    ${rtt1} ms  ${h.name} [${h.ip}]</div>`;
                idx++;
                screen.scrollTop = screen.scrollHeight;
              } else {
                clearInterval(hopInterval);
                if (res.success) {
                  screen.innerHTML += '<div style="color:#22c55e;margin-top:4px">Traza completa.</div><br>';
                } else {
                  screen.innerHTML += `<div>  ${String(idx + 1).padStart(2, ' ')}     *        *        *     ${res.msg || 'Tiempo de espera agotado para esta solicitud.'}</div><br>`;
                }
                screen.scrollTop = screen.scrollHeight;
              }
            }, 350);
          }
        } else if (cmd === 'pathping') {
          screen.innerHTML += `<div>Calculando estadísticas de salto para ${arg || '192.168.1.1'}...</div>`;
          const engine = window.app?.engine || this.app?.engine;
          const res = engine?.resolveL3Route ? engine.resolveL3Route(node.id, arg) : { success: false };
          setTimeout(() => {
            if (res.success) {
              screen.innerHTML += `<div style="color:#22c55e;margin-top:4px">PathPing completado hacia ${arg}: 0% de pérdida (${(res.traceHops?.length || 0) + 1} saltos).</div><br>`;
            } else {
              screen.innerHTML += `<div style="color:#ef4444;margin-top:4px">PathPing fallido: ${res.msg || '100% de paquetes perdidos.'}</div><br>`;
            }
            screen.scrollTop = screen.scrollHeight;
          }, 400);
        } else if (cmd === 'arp') {
          const ifc = Object.values(node.interfaces || {})[0] || {};
          screen.innerHTML += `
            <div style="color:#38bdf8">Interfaz: ${ifc.ip || '0.0.0.0'} --- 0x2 (MAC: ${ifc.mac || '0050.7966.0001'})</div>
            <div style="color:#94a3b8">  Dirección de Internet      Dirección física      Tipo</div>
        `;
          if (node.arpTable instanceof Map && node.arpTable.size > 0) {
            node.arpTable.forEach((entry, ip) => {
              const macStr = (typeof entry === 'object' && entry !== null) ? (entry.mac || '0050.7966.0001') : String(entry);
              screen.innerHTML += `<div style="color:#e2e8f0">  ${ip.padEnd(25, ' ')} ${macStr.padEnd(20, ' ')} dinámico</div>`;
            });
          } else {
            screen.innerHTML += '<div style="color:#94a3b8">  No se encontraron entradas ARP en caché.</div>';
          }
          screen.innerHTML += '<br>';
          screen.scrollTop = screen.scrollHeight;
        } else if (cmd === 'nmap') {
          const targetIp = (parts[1] && !parts[1].startsWith('-')) ? parts[1] : (parts[2] || '192.168.1.1');
          const isSyn = raw.includes('-sS');
          const isVersion = raw.includes('-sV') || raw.includes('-A');
          screen.innerHTML += `<div>Starting Nmap 7.94 ( https://nmap.org ) at ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}</div>`;
          screen.innerHTML += `<div>Initiating ${isSyn ? 'SYN Stealth' : 'TCP Connect'} Scan against ${targetIp}...</div>`;
          screen.scrollTop = screen.scrollHeight;

          setTimeout(() => {
            const report = (window.app?.runNmapScan)
              ? window.app.runNmapScan(node, targetIp, isVersion ? 'service' : (isSyn ? 'syn' : 'quick'))
              : null;

            if (report && report.rawText) {
              screen.innerHTML += `<div style="white-space:pre-wrap;margin-top:4px;color:#f8fafc">${report.rawText}</div><br>`;
            } else {
              screen.innerHTML += `<div style="color:#ef4444">Note: Host ${targetIp} seems down.</div><br>`;
            }
            screen.scrollTop = screen.scrollHeight;
          }, 300);
        } else {
          screen.innerHTML += `<div style="color:#ef4444">'${cmd}' no se reconoce como un comando interno o externo, programa o archivo por lotes ejecutable.</div><br>`;
        }
        screen.scrollTop = screen.scrollHeight;
      }
    });
  }

  // 3. WEB BROWSER SUBWINDOW
  _renderSubwindowBrowser(body, node) {
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;border:1px solid #334155;border-radius:6px;overflow:hidden">
        <div style="display:flex;gap:6px;background:#1e293b;padding:8px;align-items:center;border-bottom:1px solid #334155">
          <button style="background:#334155;border:none;color:#fff;padding:4px 8px;border-radius:3px;cursor:pointer">◀</button>
          <button style="background:#334155;border:none;color:#fff;padding:4px 8px;border-radius:3px;cursor:pointer">▶</button>
          <button style="background:#334155;border:none;color:#fff;padding:4px 8px;border-radius:3px;cursor:pointer">↻</button>
          <span style="font-size:11px;color:#94a3b8;margin-left:4px">URL:</span>
          <input type="text" id="sub-browser-url" value="http://192.168.1.1" style="flex:1;background:#0f172a;border:1px solid #475569;color:#38bdf8;padding:4px 10px;border-radius:4px;font-family:monospace;font-size:11px">
          <button id="sub-browser-btn-go" style="background:#0284c7;border:none;color:#fff;padding:4px 12px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">IR / GO</button>
        </div>
        <div id="sub-browser-screen" style="flex:1;background:#ffffff;color:#1e293b;padding:20px;overflow-y:auto;font-family:sans-serif">
          <div style="border-bottom:2px solid #0284c7;padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
            <div>
              <h2 style="margin:0;color:#0f172a;font-size:20px">Cisco Packet Tracer Web Server</h2>
              <div style="color:#64748b;font-size:12px">Portal de Red Local • Bienvenido a JASPE PT</div>
            </div>
            <div style="background:#0284c7;color:#fff;font-weight:700;padding:4px 10px;border-radius:4px;font-size:11px">HTTP 200 OK</div>
          </div>
          <p style="font-size:13px;line-height:1.6;color:#334155">
            Has establecido conexión exitosa con el servidor HTTP simulado en la topología. Puedes navegar a direcciones IP de servidores web, routers Wi-Fi o páginas corporativas de la red.
          </p>
          <div style="background:#f1f5f9;border-left:4px solid #0284c7;padding:10px 14px;border-radius:0 4px 4px 0;margin:16px 0">
            <strong>Enlaces Rápidos de Simulación:</strong>
            <ul style="margin:6px 0 0;padding-left:20px;font-size:12px;color:#0284c7">
              <li><a href="#" style="color:#0284c7">http://192.168.1.1 (Router Wi-Fi Setup GUI)</a></li>
              <li><a href="#" style="color:#0284c7">http://192.168.1.254 (Portal Corporativo de Archivos)</a></li>
            </ul>
          </div>
        </div>
      </div>
    `;

    const btnGo = (body.querySelector('#' + 'sub-browser-btn-go') || document.getElementById('sub-browser-btn-go'));
    const urlInput = (body.querySelector('#' + 'sub-browser-url') || document.getElementById('sub-browser-url'));
    const screen = (body.querySelector('#' + 'sub-browser-screen') || document.getElementById('sub-browser-screen'));

    btnGo?.addEventListener('click', () => {
      let raw = urlInput.value.trim();
      if (!raw) return;
      if (!raw.startsWith('http://') && !raw.startsWith('https://')) raw = 'http://' + raw;
      let hostname = raw.replace(/^https?:\/\//, '').split('/')[0].split(':')[0];

      const engine = window.app?.engine || this.app?.engine;
      let targetIp = hostname;
      let isDomain = !/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);

      // DNS Resolution if domain name entered (supports object map & array records + real reachability)
      if (isDomain && engine) {
        let resolvedIp = null;
        let dnsServerNode = null;
        const clientDnsIp = Object.values(node.interfaces || {}).find(i => i.dns)?.dns || node.dnsServer || '';

        for (const n of engine.nodes.values()) {
          if (n.services?.dns?.enabled && n.services.dns.records) {
            if (clientDnsIp) {
              const hasDnsIp = Object.values(n.interfaces || {}).some(i => i.ip === clientDnsIp);
              if (!hasDnsIp) continue;
            }
            const recs = n.services.dns.records;
            let foundIp = null;
            if (Array.isArray(recs)) {
              const match = recs.find(r => (r.name || '').toLowerCase() === hostname.toLowerCase());
              if (match && match.ip) foundIp = match.ip;
            } else if (typeof recs === 'object') {
              const key = Object.keys(recs).find(k => k.toLowerCase() === hostname.toLowerCase());
              if (key) foundIp = recs[key];
            }
            if (foundIp) {
              // Verify L2/L3 reachability to DNS server
              const dnsIp = Object.values(n.interfaces || {}).find(i => i.ip)?.ip;
              const dnsRoute = dnsIp ? engine.resolveL3Route(node.id, dnsIp, { skipHistory: true }) : { success: false };
              if (dnsRoute.success) {
                resolvedIp = foundIp;
                dnsServerNode = n;
                break;
              }
            }
          }
        }

        if (resolvedIp) {
          targetIp = resolvedIp;
          if (engine.packetHistory) {
            engine.packetHistory.unshift(
              { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: node.id, dstNodeId: dnsServerNode.id, srcIp: Object.values(node.interfaces || {})[0]?.ip || '0.0.0.0', dstIp: Object.values(dnsServerNode.interfaces || {})[0]?.ip || '8.8.8.8', protocol: 'DNS', type: 'DNS', status: 'DELIVERED', info: `Standard query A ${hostname}` },
              { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: dnsServerNode.id, dstNodeId: node.id, srcIp: Object.values(dnsServerNode.interfaces || {})[0]?.ip || '8.8.8.8', dstIp: Object.values(node.interfaces || {})[0]?.ip || '0.0.0.0', protocol: 'DNS', type: 'DNS', status: 'DELIVERED', info: `Standard query response A ${hostname} -> ${resolvedIp}` }
            );
            window.app?.updatePacketInspectorUI?.();
            window.app?.renderFlowGraph?.();
          }
        } else {
          screen.innerHTML = `
          <div style="background:#fff;color:#0f172a;padding:30px;font-family:Segoe UI,sans-serif">
            <h2 style="color:#dc2626;margin:0 0 10px;font-size:18px">Host Name Unresolved</h2>
            <div style="color:#64748b;font-size:13px;line-height:1.5">
              Error en la resolución DNS: No se pudo resolver <strong>${hostname}</strong>.<br>
              Verifica que el servidor DNS esté encendido, alcanzable en la red, con DNS habilitado y con el registro A correspondiente.
            </div>
          </div>
        `;
          return;
        }
      }

      // HTTP / Real L2/L3 Reachability check
      const httpRoute = engine?.resolveL3Route ? engine.resolveL3Route(node.id, targetIp, { skipHistory: true }) : { success: false };
      const srvNode = httpRoute.targetNode || null;
      if (!httpRoute.success || !srvNode) {
        screen.innerHTML = `
        <div style="background:#fff;color:#0f172a;padding:30px;font-family:Segoe UI,sans-serif">
          <h2 style="color:#dc2626;margin:0 0 10px;font-size:18px">Request Time Out</h2>
          <div style="color:#64748b;font-size:13px;line-height:1.5">
            No se pudo establecer conexión con <strong>${targetIp}</strong>. ${httpRoute.msg || 'El host no responde o no hay ruta.'}
          </div>
        </div>
      `;
        return;
      }

      if (srvNode.services?.http?.enabled === false) {
        screen.innerHTML = `
        <div style="background:#fff;color:#0f172a;padding:30px;font-family:Segoe UI,sans-serif">
          <h2 style="color:#dc2626;margin:0 0 10px;font-size:18px">Connection Refused (Puerto 80 cerrado)</h2>
          <div style="color:#64748b;font-size:13px;line-height:1.5">
            El servicio HTTP está desactivado en <strong>${srvNode.name} (${targetIp})</strong>.
          </div>
        </div>
      `;
        return;
      }

      // Log HTTP & TCP traffic
      if (engine && engine.packetHistory) {
        const myIp = httpRoute.srcIface?.ip || Object.values(node.interfaces || {})[0]?.ip || '0.0.0.0';
        engine.packetHistory.unshift(
          { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: node.id, dstNodeId: srvNode.id, srcIp: myIp, dstIp: targetIp, protocol: 'TCP', type: 'TCP', status: 'DELIVERED', info: `54120 -> 80 [SYN] Seq=0 Win=64240` },
          { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: srvNode.id, dstNodeId: node.id, srcIp: targetIp, dstIp: myIp, protocol: 'TCP', type: 'TCP', status: 'DELIVERED', info: `80 -> 54120 [SYN, ACK] Seq=0 Ack=1 Win=65535` },
          { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: node.id, dstNodeId: srvNode.id, srcIp: myIp, dstIp: targetIp, protocol: 'TCP', type: 'TCP', status: 'DELIVERED', info: `GET / HTTP/1.1 (Host: ${hostname})` },
          { id: engine.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: srvNode.id, dstNodeId: node.id, srcIp: targetIp, dstIp: myIp, protocol: 'HTTP', type: 'HTTP', status: 'DELIVERED', info: `HTTP/1.1 200 OK (text/html)` }
        );
        window.app?.updatePacketInspectorUI?.();
        window.app?.renderFlowGraph?.();
      }

      // Render real server index.html content (supports .content and .html)
      const rawWeb = srvNode?.services?.http?.content || srvNode?.services?.http?.html || `
      <div style="font-family:sans-serif;padding:24px;text-align:center">
        <h1 style="color:#0284c7;margin:0 0 10px">Servidor Web (${srvNode.name})</h1>
        <p style="color:#475569;font-size:14px">Conexión HTTP 200 OK con <strong>${hostname} (${targetIp})</strong>.</p>
      </div>
    `;

      // Render inside sandboxed iframe srcdoc so custom HTML works safely without XSS into host UI
      screen.innerHTML = '';
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', '');
      frame.style.cssText = 'width:100%;height:100%;border:none;background:#ffffff;';
      frame.srcdoc = rawWeb;
      screen.appendChild(frame);
    });
  }

  // 4. PC WIRELESS SUBWINDOW (SITE SURVEY & CONNECT)
  _renderSubwindowWireless(body, node) {
    const aps = Array.from(this.app?.engine?.nodes?.values() || []).filter(n => {
      const cat = (n.category || '').toLowerCase();
      const t = (n.type || '').toLowerCase();
      return cat === 'wireless' || t.includes('wifi') || t.includes('router') || t.includes('ap');
    });

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#111827;border:1px solid #334155;border-radius:6px;padding:14px;color:#f3f4f6">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:10px;margin-bottom:12px">
          <div>
            <h4 style="margin:0;font-size:13px;color:#4ade80">Cisco Wireless Network Adapter (Wireless0)</h4>
            <div style="font-size:10px;color:#94a3b8">Estado: Tarjeta de red inalámbrica activa • 802.11ax / ac / n</div>
          </div>
          <button id="btn-scan-wifi" style="background:#16a34a;border:none;color:#fff;padding:6px 14px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">🔍 Escanear Redes (Scan)</button>
        </div>

        <div style="font-size:11px;font-weight:600;color:#94a3b8;margin-bottom:6px">Redes Inalámbricas Disponibles en el Entorno (Site Survey):</div>
        <div id="sub-wifi-list" style="flex:1;background:#090d16;border:1px solid #1f2937;border-radius:4px;overflow-y:auto;padding:6px">
          ${aps.length > 0 ? aps.map((ap, idx) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(255,255,255,0.03);border-bottom:1px solid rgba(255,255,255,0.05);border-radius:4px;margin-bottom:4px">
              <div>
                <div style="font-size:12px;font-weight:700;color:#f8fafc">📶 ${ap.name}</div>
                <div style="font-size:10px;color:#94a3b8">Canal: ${1 + (idx * 5) % 11} • Seguridad: WPA2-Personal (AES) • ${ap.type}</div>
              </div>
              <div style="display:flex;align-items:center;gap:12px">
                <span style="color:#22c55e;font-size:11px;font-weight:700">9${9 - idx * 4}% Señal</span>
                <button class="btn-connect-wifi-ap" data-apid="${ap.id}" style="background:#0284c7;border:none;color:#fff;padding:4px 10px;border-radius:3px;font-size:10px;font-weight:700;cursor:pointer">Conectar</button>
              </div>
            </div>
          `).join('') : '<div style="color:#94a3b8;padding:16px;text-align:center">No se detectaron puntos de acceso Wi-Fi cercanos. Agrega un router inalámbrico en la topología.</div>'}
        </div>
      </div>
    `;

    body.querySelectorAll('.btn-connect-wifi-ap').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const apId = e.target.dataset.apid;
        const apNode = this.app?.engine?.nodes?.get(apId);
        if (apNode) {
          e.target.innerText = '✓ Conectado';
          e.target.style.background = '#16a34a';
          if (node.interfaces['Wireless0']) {
            node.interfaces['Wireless0'].connectedTo = apId;
            node.interfaces['Wireless0'].ssid = apNode.name;
          }
          if (this.app) this.app.soundEngine?.playDevicePlace?.();
        }
      });
    });
  }

  // 5. TERMINAL SUBWINDOW (RS-232 COM1 CONSOLE)
  _renderSubwindowTerminal(body, node) {
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#18181b;border:1px solid #f59e0b;border-radius:6px;overflow:hidden">
        <div style="padding:10px 14px;background:#27272a;border-bottom:1px solid #3f3f46;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;font-weight:700;color:#fbbf24">Puerto Serie COM1: 9600-8-N-1 (Cisco IOS Console)</span>
          <span style="font-size:10px;color:#a1a1aa">Conexión de Consola Activa</span>
        </div>
        <div style="flex:1;background:#000;padding:12px;color:#fbbf24;font-family:monospace;font-size:12px;overflow-y:auto">
          <div>Conectando a la consola de administración Cisco IOS...</div>
          <div>Línea de consola 0 lista para configuración de red.</div>
          <br>
          <div>Router> enable</div>
          <div>Router# show ip interface brief</div>
          <div style="color:#22c55e">Interface              IP-Address      OK? Method Status                Protocol</div>
          <div style="color:#22c55e">GigabitEthernet0/0     192.168.1.1     YES manual up                    up</div>
          <div style="color:#22c55e">GigabitEthernet0/1     unassigned      YES unset  administratively down down</div>
          <br>
          <div style="color:#fbbf24">Router# <span style="animation:blink 1s infinite">_</span></div>
        </div>
      </div>
    `;
  }

  // 6. TEXT EDITOR SUBWINDOW
  _renderSubwindowEditor(body, node) {
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#0f172a;border:1px solid #334155;border-radius:6px;overflow:hidden">
        <div style="display:flex;gap:8px;padding:6px 10px;background:#1e293b;border-bottom:1px solid #334155;align-items:center">
          <button style="background:#334155;border:none;color:#fff;padding:3px 8px;border-radius:3px;font-size:11px;cursor:pointer">Nuevo</button>
          <button style="background:#334155;border:none;color:#fff;padding:3px 8px;border-radius:3px;font-size:11px;cursor:pointer">Abrir</button>
          <button id="btn-save-note" style="background:#0284c7;border:none;color:#fff;padding:3px 10px;border-radius:3px;font-size:11px;cursor:pointer;font-weight:700">Guardar</button>
          <span style="font-size:11px;color:#94a3b8;margin-left:auto">Documento: notas_red.txt</span>
        </div>
        <textarea id="sub-editor-text" style="flex:1;background:#090d16;color:#f8fafc;border:none;outline:none;padding:14px;font-family:monospace;font-size:12px;resize:none" placeholder="Escribe notas de configuración, scripts de routers o bitácora de red..."># Bitácora de Configuración de Red - ${node.name}
Subred: 192.168.1.0/24
Gateway: 192.168.1.1
VLAN Asignada: VLAN 10 (Datos Corporativos)</textarea>
      </div>
    `;
    (body.querySelector('#' + 'btn-save-note') || document.getElementById('btn-save-note'))?.addEventListener('click', () => {
      window.jaspeModal.alert('Documento guardado localmente en la memoria del dispositivo ' + node.name, 'Documento Guardado');
    });
  }

  // 7. EMAIL CLIENT SUBWINDOW
  _renderSubwindowEmail(body, node) {
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#0f172a;border:1px solid #1e3a8a;border-radius:6px;padding:14px;color:#f8fafc">
        <div style="display:flex;gap:12px;margin-bottom:12px;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:8px">
          <button style="background:#1d4ed8;border:none;color:#fff;padding:6px 12px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">✉ Redactar</button>
          <button style="background:#1e293b;border:none;color:#cbd5e1;padding:6px 12px;border-radius:4px;font-size:11px;cursor:pointer">📥 Bandeja de Entrada (1)</button>
          <button style="background:#1e293b;border:none;color:#cbd5e1;padding:6px 12px;border-radius:4px;font-size:11px;cursor:pointer">⚙ Configurar Cuenta</button>
        </div>
        <div style="flex:1;background:#090d16;border:1px solid #1f2937;border-radius:4px;padding:10px;font-size:12px">
          <div style="border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:6px;margin-bottom:8px">
            <strong>De:</strong> admin@cisco.corp | <strong>Asunto:</strong> Notificación de Topología Jaspe Packet Tracer
          </div>
          <p style="color:#94a3b8;line-height:1.5;margin:0">
            Estimado administrador, el dispositivo ${node.name} ha sido verificado con conectividad de red y servicios de correo electrónico SMTP/POP3 activos.
          </p>
        </div>
      </div>
    `;
  }

  // 8. IOT MONITOR SUBWINDOW
  _renderSubwindowIoT(body, node) {
    const iotNodes = Array.from(this.app?.engine?.nodes?.values() || []).filter(n => {
      const t = (n.type || '').toLowerCase();
      const m = (n.modelName || '').toLowerCase();
      return t.includes('sensor') || t.includes('actuator') || t.includes('iot') || m.includes('sensor') || m.includes('siren');
    });

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#064e3b;border:1px solid #059669;border-radius:6px;padding:14px;color:#f8fafc">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:8px;margin-bottom:12px">
          <div>
            <h4 style="margin:0;font-size:13px;color:#6ee7b7">Cisco IoT Home / Industrial Telemetry Server</h4>
            <div style="font-size:10px;color:#a7f3d0">Servidor IoT: 127.0.0.1 • Estado: Conectado y Monitoreando</div>
          </div>
        </div>
        <div style="flex:1;background:#022c22;border:1px solid #047857;border-radius:4px;overflow-y:auto;padding:8px">
          ${iotNodes.length > 0 ? iotNodes.map(dev => `
            <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);padding:8px 12px;border-radius:4px;margin-bottom:6px">
              <div>
                <strong style="font-size:12px;color:#f8fafc">${dev.name}</strong>
                <div style="font-size:10px;color:#a7f3d0">Tipo: ${dev.type} • Telemetría: ${dev.iotState?.value || '24°C / Normal'}</div>
              </div>
              <button style="background:#059669;border:none;color:#fff;padding:4px 10px;border-radius:3px;font-size:11px;font-weight:700;cursor:pointer">Accionar</button>
            </div>
          `).join('') : '<div style="color:#a7f3d0;padding:16px;text-align:center">No se han conectado sensores ni actuadores IoT en la red actual.</div>'}
        </div>
      </div>
    `;
  }

  // 9. TRAFFIC GENERATOR SUBWINDOW
  _renderSubwindowTraffic(body, node) {
    body.innerHTML = `
      <div style="background:#1e1b4b;border:1px solid #4338ca;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 12px;color:#c084fc;font-size:13px">Generador de Tráfico de Red (Traffic Generator)</h4>
        <div style="display:grid;grid-template-columns:140px 1fr;gap:10px;align-items:center;font-size:11px">
          <label style="color:#cbd5e1">Protocolo:</label>
          <select style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px">
            <option>ICMP Ping (Echo Request)</option>
            <option>UDP Datagram</option>
            <option>TCP SYN Burst</option>
          </select>
          <label style="color:#cbd5e1">IP Destino:</label>
          <input type="text" value="192.168.1.1" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px;font-family:monospace">
          <label style="color:#cbd5e1">Tamaño Paquete (Bytes):</label>
          <input type="number" value="64" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px">
          <label style="color:#cbd5e1">Frecuencia (paquetes/seg):</label>
          <input type="number" value="10" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px">
        </div>
        <div style="margin-top:16px;display:flex;gap:10px">
          <button style="background:#7c3aed;border:none;color:#fff;padding:6px 16px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">▶ Iniciar Envío</button>
          <button style="background:#374151;border:none;color:#fff;padding:6px 16px;border-radius:4px;font-size:11px;cursor:pointer">■ Detener</button>
        </div>
      </div>
    `;
  }

  // 10. CISCO IP COMMUNICATOR (SOFTPHONE) SUBWINDOW
  _renderSubwindowPhone(body, node) {
    body.innerHTML = `
      <div style="display:flex;justify-content:center;height:100%;background:#090d16;padding:10px">
        <div style="width:240px;background:#1e293b;border:2px solid #475569;border-radius:12px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,0.6)">
          <div style="background:#0284c7;color:#fff;border-radius:6px;padding:8px;text-align:center;font-size:11px;font-family:monospace;margin-bottom:12px">
            <div style="font-weight:700">Cisco IP Communicator</div>
            <div style="font-size:9px;color:#bae6fd">Ext: 1001 • Línea Lista</div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px">
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(n => `
              <button style="background:#334155;border:1px solid #475569;color:#f8fafc;padding:10px;border-radius:6px;font-size:14px;font-weight:700;cursor:pointer">${n}</button>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px">
            <button style="flex:1;background:#16a34a;border:none;color:#fff;padding:8px;border-radius:6px;font-weight:700;cursor:pointer">Llamar</button>
            <button style="flex:1;background:#dc2626;border:none;color:#fff;padding:8px;border-radius:6px;font-weight:700;cursor:pointer">Colgar</button>
          </div>
        </div>
      </div>
    `;
  }

  // 11. VPN CLIENT SUBWINDOW
  _renderSubwindowVPN(body, node) {
    body.innerHTML = `
      <div style="background:#1e1b4b;border:1px solid #4338ca;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 12px;color:#818cf8;font-size:13px">Cisco AnyConnect / IPsec VPN Client</h4>
        <div style="display:grid;grid-template-columns:140px 1fr;gap:10px;align-items:center;font-size:11px">
          <label style="color:#cbd5e1">Nombre de Grupo VPN:</label>
          <input type="text" value="CiscoCorporateVPN" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px">
          <label style="color:#cbd5e1">Contraseña de Grupo:</label>
          <input type="password" value="••••••••" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px">
          <label style="color:#cbd5e1">IP Servidor VPN (Concentrador):</label>
          <input type="text" value="200.100.50.1" style="background:#0f172a;border:1px solid #6366f1;color:#fff;padding:5px 8px;border-radius:4px;font-family:monospace">
        </div>
        <button style="margin-top:16px;background:#4f46e5;border:none;color:#fff;padding:6px 18px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">Conectar Túnel Seguro</button>
      </div>
    `;
  }

  // 12. FIREWALL SUBWINDOW
  _renderSubwindowFirewall(body, node) {
    body.innerHTML = `
      <div style="background:#1f2937;border:1px solid #374151;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 8px;color:#f87171;font-size:13px">Filtro de Cortafuegos IPv4 / IPv6 (Firewall Rules)</h4>
        <div style="font-size:11px;color:#9ca3af;margin-bottom:12px">Reglas de inspección de estado y lista de control de acceso por puerto.</div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;text-align:left">
          <tr style="background:#111827;color:#9ca3af">
            <th style="padding:6px">Acción</th>
            <th style="padding:6px">Protocolo</th>
            <th style="padding:6px">IP Remota</th>
            <th style="padding:6px">Puerto</th>
          </tr>
          <tr style="border-bottom:1px solid #374151">
            <td style="padding:6px;color:#22c55e;font-weight:700">PERMIT</td>
            <td style="padding:6px">TCP</td>
            <td style="padding:6px">Cualquiera</td>
            <td style="padding:6px">80, 443 (Web)</td>
          </tr>
          <tr style="border-bottom:1px solid #374151">
            <td style="padding:6px;color:#22c55e;font-weight:700">PERMIT</td>
            <td style="padding:6px">ICMP</td>
            <td style="padding:6px">192.168.1.0/24</td>
            <td style="padding:6px">Echo Request</td>
          </tr>
          <tr>
            <td style="padding:6px;color:#ef4444;font-weight:700">DENY</td>
            <td style="padding:6px">IP</td>
            <td style="padding:6px">Cualquiera</td>
            <td style="padding:6px">Todos los puertos</td>
          </tr>
        </table>
      </div>
    `;
  }

  // 13. BLUETOOTH SUBWINDOW
  _renderSubwindowBluetooth(body, node) {
    body.innerHTML = `
      <div style="background:#1e1b4b;border:1px solid #4338ca;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 8px;color:#818cf8;font-size:13px">Bluetooth Wireless Manager</h4>
        <div style="font-size:11px;color:#cbd5e1;margin-bottom:14px">Estado: Bluetooth 5.2 Activo • Visible para dispositivos cercanos</div>
        <button style="background:#6366f1;border:none;color:#fff;padding:6px 14px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer;margin-bottom:12px">Buscar Dispositivos</button>
        <div style="background:#0f172a;border:1px solid #312e81;border-radius:4px;padding:8px;font-size:11px;color:#94a3b8">
          ✓ Cisco Wireless Headset (Emparejado)
        </div>
      </div>
    `;
  }

  // 14. DIAL-UP SUBWINDOW
  _renderSubwindowDialup(body, node) {
    body.innerHTML = `
      <div style="background:#1e293b;border:1px solid #334155;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 12px;color:#60a5fa;font-size:13px">Módem Telefónico Dial-up (Línea Conmutada PSTN)</h4>
        <div style="display:grid;grid-template-columns:140px 1fr;gap:10px;align-items:center;font-size:11px">
          <label style="color:#94a3b8">Número Telefónico:</label>
          <input type="text" value="555-0199" style="background:#0f172a;border:1px solid #475569;color:#fff;padding:5px 8px;border-radius:4px;font-family:monospace">
          <label style="color:#94a3b8">Usuario PPP:</label>
          <input type="text" value="cisco_user" style="background:#0f172a;border:1px solid #475569;color:#fff;padding:5px 8px;border-radius:4px">
        </div>
        <button style="margin-top:16px;background:#0284c7;border:none;color:#fff;padding:6px 16px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">Marcar Línea</button>
      </div>
    `;
  }

  // 15. MIB BROWSER (SNMP) SUBWINDOW
  _renderSubwindowMIB(body, node) {
    body.innerHTML = `
      <div style="background:#042f2e;border:1px solid #0d9488;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 8px;color:#2dd4bf;font-size:13px">Navegador SNMP MIB (Management Information Base)</h4>
        <div style="font-family:monospace;font-size:11px;color:#99f6e4;line-height:1.6">
          <div>📁 .iso.org.dod.internet (1.3.6.1)</div>
          <div style="margin-left:14px">📁 mgmt (1.3.6.1.2)</div>
          <div style="margin-left:28px">📁 mib-2 (1.3.6.1.2.1)</div>
          <div style="margin-left:42px">📄 system.sysDescr.0: "Cisco IOS Software, C2900 Software"</div>
          <div style="margin-left:42px">📄 system.sysUpTime.0: "01:42:18.44"</div>
          <div style="margin-left:42px">📄 ip.ipInReceives.0: "4820 packets"</div>
        </div>
      </div>
    `;
  }

  // 16. USER APPS SUBWINDOW
  _renderSubwindowUserApps(body, node) {
    body.innerHTML = `
      <div style="background:#1e293b;border:1px solid #475569;border-radius:6px;padding:16px;color:#f8fafc;height:100%;overflow-y:auto">
        <h4 style="margin:0 0 8px;color:#f59e0b;font-size:13px">Aplicaciones de Usuario & Scripts Socket</h4>
        <p style="font-size:11px;color:#cbd5e1;line-height:1.5">
          Permite ejecutar clientes socket TCP/UDP personalizados, automatizaciones Python y pruebas de carga orientadas al host ${node.name}.
        </p>
        <button style="background:#d97706;border:none;color:#fff;padding:6px 14px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">Ejecutar Script de Demostración</button>
      </div>
    `;
  }

  // 17. NMAP SCANNER SUBWINDOW
  _renderSubwindowNmap(body, node) {
    const defaultTarget = node.defaultGateway || '192.168.1.1';
    body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:#090d16;border:1px solid #1e293b;border-radius:6px;overflow:hidden">
      <div style="background:#0f172a;padding:10px 14px;border-bottom:1px solid #1e293b;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:11px;font-weight:700;color:#94a3b8">IP Destino:</span>
          <input type="text" id="nmap-subwin-target" value="${defaultTarget}" style="background:#1e293b;border:1px solid #334155;border-radius:4px;padding:4px 8px;color:#f8fafc;font-family:monospace;font-size:12px;width:130px">
          <span style="font-size:11px;font-weight:700;color:#94a3b8">Perfil:</span>
          <select id="nmap-subwin-profile" style="background:#1e293b;border:1px solid #334155;border-radius:4px;padding:4px 8px;color:#f8fafc;font-size:11px">
            <option value="syn">SYN Stealth (-sS)</option>
            <option value="service">Detección de Servicios (-sV)</option>
            <option value="intense">Escaneo Completo (-T4 -A)</option>
            <option value="quick">Escaneo Rápido (-F)</option>
          </select>
          <button id="nmap-subwin-btn-scan" style="background:#0284c7;border:none;border-radius:4px;padding:5px 12px;color:#fff;font-size:11px;font-weight:700;cursor:pointer">
            ⚡ Escanear
          </button>
        </div>
        <button id="nmap-subwin-btn-open-global" style="background:#1e293b;border:1px solid #0284c7;border-radius:4px;padding:4px 10px;color:#38bdf8;font-size:11px;cursor:pointer">
          🔍 Abrir Nmap Flotante Global
        </button>
      </div>
      <div style="display:flex;background:#0d1527;border-bottom:1px solid #1e293b">
        <button id="nmap-subwin-tab-term" style="background:#1e293b;color:#38bdf8;border:none;padding:6px 14px;font-size:11px;font-weight:700;cursor:pointer">Terminal Nmap</button>
        <button id="nmap-subwin-tab-matrix" style="background:transparent;color:#94a3b8;border:none;padding:6px 14px;font-size:11px;cursor:pointer">Matriz de Puertos</button>
      </div>
      <div style="flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column">
        <pre id="nmap-subwin-term" style="flex:1;margin:0;background:#030712;padding:12px;border-radius:4px;color:#22c55e;font-family:monospace;font-size:11px;white-space:pre-wrap;overflow:auto">Jaspe Nmap Suite 7.94 para ${node.name}
Selecciona una IP destino y haz clic en 'Escanear'.</pre>
        <div id="nmap-subwin-matrix" class="hidden" style="flex:1;overflow:auto">
          <table style="width:100%;border-collapse:collapse;font-size:11px">
            <thead>
              <tr style="background:#1e293b;color:#94a3b8;text-align:left">
                <th style="padding:6px">Puerto</th>
                <th style="padding:6px">Estado</th>
                <th style="padding:6px">Servicio</th>
                <th style="padding:6px">Versión</th>
                <th style="padding:6px">Riesgo</th>
              </tr>
            </thead>
            <tbody id="nmap-subwin-tbody">
              <tr><td colspan="5" style="text-align:center;padding:12px;color:#64748b">Sin escaneo ejecutado aún.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

    const btnScan = body.querySelector('#nmap-subwin-btn-scan');
    const btnGlobal = body.querySelector('#nmap-subwin-btn-open-global');
    const targetInp = body.querySelector('#nmap-subwin-target');
    const profSel = body.querySelector('#nmap-subwin-profile');
    const termEl = body.querySelector('#nmap-subwin-term');
    const matrixEl = body.querySelector('#nmap-subwin-matrix');
    const tbodyEl = body.querySelector('#nmap-subwin-tbody');
    const tabTerm = body.querySelector('#nmap-subwin-tab-term');
    const tabMatrix = body.querySelector('#nmap-subwin-tab-matrix');

    tabTerm?.addEventListener('click', () => {
      tabTerm.style.background = '#1e293b'; tabTerm.style.color = '#38bdf8';
      tabMatrix.style.background = 'transparent'; tabMatrix.style.color = '#94a3b8';
      termEl.classList.remove('hidden'); matrixEl.classList.add('hidden');
    });

    tabMatrix?.addEventListener('click', () => {
      tabMatrix.style.background = '#1e293b'; tabMatrix.style.color = '#38bdf8';
      tabTerm.style.background = 'transparent'; tabTerm.style.color = '#94a3b8';
      matrixEl.classList.remove('hidden'); termEl.classList.add('hidden');
    });

    btnGlobal?.addEventListener('click', () => {
      const tgt = targetInp?.value.trim();
      window.app?.openNmapScannerModal(tgt);
    });

    btnScan?.addEventListener('click', () => {
      const tgt = targetInp?.value.trim() || '192.168.1.1';
      const prof = profSel?.value || 'syn';
      btnScan.disabled = true;
      btnScan.innerText = '⏳ Escaneando...';
      termEl.innerText = `[${node.name}] Iniciando escaneo Nmap hacia ${tgt}...\n`;

      setTimeout(() => {
        btnScan.disabled = false;
        btnScan.innerText = '⚡ Escanear';
        const res = window.app?.runNmapScan(node, tgt, prof);
        if (res) {
          termEl.innerText = res.rawText;
          if (res.ports.length === 0) {
            tbodyEl.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:12px;color:#ef4444">No se detectaron puertos abiertos.</td></tr>';
          } else {
            tbodyEl.innerHTML = res.ports.map(p => {
              const riskColor = p.risk === 'Alto' ? '#ef4444' : (p.risk === 'Medio' ? '#f59e0b' : '#22c55e');
              return `<tr style="border-bottom:1px solid #1e293b">
              <td style="padding:6px;color:#38bdf8;font-weight:700">${p.port}</td>
              <td style="padding:6px;color:#22c55e">${p.state}</td>
              <td style="padding:6px;color:#f8fafc">${p.service}</td>
              <td style="padding:6px;color:#cbd5e1">${p.version}</td>
              <td style="padding:6px;color:${riskColor};font-weight:700">${p.risk}</td>
            </tr>`;
            }).join('');
          }
        }
      }, 400);
    });
  }



  // 18. IPERF SPEEDTEST BENCHMARK SUBWINDOW
  _renderSubwindowIperf(body, node) {
    const engine = window.app?.engine || this.app?.engine;
    const allNodes = engine ? Array.from(engine.nodes.values()).filter(n => n.id !== node.id) : [];

    // Pick default target IP
    let defaultTargetIp = node.defaultGateway || '192.168.1.1';
    const serverNode = allNodes.find(n => n.category === 'server' || (n.type || '').toLowerCase().includes('server'));
    if (serverNode) {
      const srvIface = Object.values(serverNode.interfaces || {})[0];
      if (srvIface?.ip) defaultTargetIp = srvIface.ip;
    }

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;background:#090d16;border:1px solid #1e293b;border-radius:6px;overflow:hidden">
        <!-- Control Header -->
        <div style="background:#0f172a;padding:10px 14px;border-bottom:1px solid #1e293b;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:11px;font-weight:700;color:#94a3b8">Servidor Destino:</span>
            <input type="text" id="iperf-target-ip" value="${defaultTargetIp}" style="background:#1e293b;border:1px solid #334155;border-radius:4px;padding:4px 8px;color:#38bdf8;font-family:monospace;font-size:12px;width:130px">
            
            <span style="font-size:11px;font-weight:700;color:#94a3b8">Protocolo:</span>
            <select id="iperf-protocol" style="background:#1e293b;border:1px solid #334155;border-radius:4px;padding:4px 8px;color:#f8fafc;font-size:11px">
              <option value="tcp">TCP (Flujo Fiable & Throughput)</option>
              <option value="udp">UDP (Jitter, Pérdida & Datagramas)</option>
            </select>

            <span style="font-size:11px;font-weight:700;color:#94a3b8">Duración:</span>
            <select id="iperf-duration" style="background:#1e293b;border:1px solid #334155;border-radius:4px;padding:4px 8px;color:#f8fafc;font-size:11px">
              <option value="5">5 Segundos</option>
              <option value="10" selected>10 Segundos</option>
              <option value="20">20 Segundos</option>
            </select>

            <button id="btn-iperf-start" style="background:#0284c7;border:none;border-radius:4px;padding:5px 14px;color:#fff;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px">
              ⚡ Iniciar Benchmark
            </button>
            <button id="btn-iperf-stop" disabled style="background:#334155;border:none;border-radius:4px;padding:5px 12px;color:#94a3b8;font-size:11px;cursor:not-allowed">
              ⏹ Detener
            </button>
          </div>
          <span style="font-size:10.5px;color:#22c55e;font-weight:600">✓ Visualización de Tráfico en Tiempo Real</span>
        </div>

        <!-- Metric Gauges Cards -->
        <div style="background:#0b1329;padding:10px 14px;border-bottom:1px solid #1e293b;display:grid;grid-template-columns:repeat(4, 1fr);gap:10px">
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 12px">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;font-weight:700">Throughput Actual</div>
            <div id="iperf-metric-speed" style="font-size:18px;font-weight:800;color:#38bdf8;font-family:monospace;margin-top:2px">0.00 Mbps</div>
            <div style="height:4px;background:#1e293b;border-radius:2px;margin-top:6px;overflow:hidden">
              <div id="iperf-bar-speed" style="height:100%;width:0%;background:#38bdf8;transition:width 0.3s"></div>
            </div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 12px">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;font-weight:700">Latencia RTT</div>
            <div id="iperf-metric-rtt" style="font-size:18px;font-weight:800;color:#22c55e;font-family:monospace;margin-top:2px">-- ms</div>
            <div style="font-size:10px;color:#64748b;margin-top:4px">Round-Trip Time</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 12px">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;font-weight:700">Jitter</div>
            <div id="iperf-metric-jitter" style="font-size:18px;font-weight:800;color:#f59e0b;font-family:monospace;margin-top:2px">-- ms</div>
            <div style="font-size:10px;color:#64748b;margin-top:4px">Variación temporal</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 12px">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;font-weight:700">Pérdida de Paquetes</div>
            <div id="iperf-metric-loss" style="font-size:18px;font-weight:800;color:#a855f7;font-family:monospace;margin-top:2px">0.0%</div>
            <div id="iperf-metric-lost-count" style="font-size:10px;color:#64748b;margin-top:4px">0 / 0 datagramas</div>
          </div>
        </div>

        <!-- Terminal Console View -->
        <div style="flex:1;overflow:hidden;padding:12px;background:#030712;display:flex;flex-direction:column">
          <pre id="iperf-terminal" style="flex:1;margin:0;background:#090d16;border:1px solid #1e293b;padding:12px;border-radius:4px;color:#22c55e;font-family:Consolas,monospace;font-size:11.5px;line-height:1.45;white-space:pre-wrap;overflow-y:auto">Jaspe iPerf v3.9.1 Network Speed & Bandwidth Tester
Nodo Emisor: ${node.name} (IP: ${Object.values(node.interfaces || {})[0]?.ip || 'Sin IP'})
Listo para iniciar prueba de estrés y medición de ancho de banda.
Haz clic en '⚡ Iniciar Benchmark' para medir el canal de extremo a extremo.</pre>
        </div>
      </div>
    `;

    const btnStart = body.querySelector('#btn-iperf-start');
    const btnStop = body.querySelector('#btn-iperf-stop');
    const inputTgt = body.querySelector('#iperf-target-ip');
    const selProto = body.querySelector('#iperf-protocol');
    const selDur = body.querySelector('#iperf-duration');
    const term = body.querySelector('#iperf-terminal');

    const mSpeed = body.querySelector('#iperf-metric-speed');
    const bSpeed = body.querySelector('#iperf-bar-speed');
    const mRtt = body.querySelector('#iperf-metric-rtt');
    const mJitter = body.querySelector('#iperf-metric-jitter');
    const mLoss = body.querySelector('#iperf-metric-loss');
    const mLostCount = body.querySelector('#iperf-metric-lost-count');

    let runningInterval = null;
    let activePathLinks = [];

    const cleanupTest = () => {
      if (runningInterval) {
        clearInterval(runningInterval);
        runningInterval = null;
      }
      activePathLinks.forEach(l => { if (l) l.trafficLoad = 0; });
      activePathLinks = [];
      window.app?.canvas?.draw();
      if (btnStart) {
        btnStart.disabled = false;
        btnStart.style.opacity = '1';
        btnStart.style.cursor = 'pointer';
      }
      if (btnStop) {
        btnStop.disabled = true;
        btnStop.style.background = '#334155';
        btnStop.style.color = '#94a3b8';
        btnStop.style.cursor = 'not-allowed';
      }
    };

    btnStop?.addEventListener('click', () => {
      if (term) term.innerText += '\n[iperf] Benchmark detenido por el usuario.\n';
      cleanupTest();
    });

    btnStart?.addEventListener('click', () => {
      const targetIp = inputTgt?.value.trim() || defaultTargetIp;
      const proto = selProto?.value.toUpperCase() || 'TCP';
      const durationSec = parseInt(selDur?.value) || 10;

      let destNode = null;
      if (engine) {
        for (const n of engine.nodes.values()) {
          if (n.id !== node.id) {
            for (const iface of Object.values(n.interfaces || {})) {
              if (iface.ip === targetIp) {
                destNode = n;
                break;
              }
            }
          }
          if (destNode) break;
        }
      }

      let path = null;
      if (destNode && engine) {
        path = engine.findPath(node.id, destNode.id);
      }

      btnStart.disabled = true;
      btnStart.style.opacity = '0.5';
      btnStart.style.cursor = 'not-allowed';
      btnStop.disabled = false;
      btnStop.style.background = '#dc2626';
      btnStop.style.color = '#fff';
      btnStop.style.cursor = 'pointer';

      const localIp = Object.values(node.interfaces || {})[0]?.ip || '192.168.1.10';
      const port = proto === 'TCP' ? 5201 : 5201;

      term.innerText = `------------------------------------------------------------
Client connecting to ${targetIp}, ${proto} port ${port}
Local socket: ${localIp}:54210 -> Remote: ${targetIp}:${port}
------------------------------------------------------------
[ ID] Interval           Transfer     Bandwidth        Jitter   Lost/Total Datagrams\n`;

      if (!path) {
        term.innerText += `[  3] connect failed: Network is unreachable (Enlace físico cortado o ruta inaccesible hacia ${targetIp})\n`;
        mSpeed.innerText = '0.00 Mbps';
        bSpeed.style.width = '0%';
        mRtt.innerText = '-- ms';
        mJitter.innerText = '-- ms';
        mLoss.innerText = '100.0%';
        mLostCount.innerText = 'Falla de Enlace';
        cleanupTest();
        return;
      }

      activePathLinks = [];
      if (engine && engine.links) {
        if (destNode) {
          const nodePath = engine.findPath(node.id, destNode.id);
          if (nodePath && nodePath.length > 1) {
            for (let i = 0; i < nodePath.length - 1; i++) {
              const u = nodePath[i], v = nodePath[i + 1];
              const l = engine.links.find(lk => (lk.srcNodeId === u && lk.dstNodeId === v) || (lk.srcNodeId === v && lk.dstNodeId === u));
              if (l) {
                l.trafficLoad = 94;
                activePathLinks.push(l);
              }
            }
          }
        }
        if (activePathLinks.length === 0 && engine.links.length > 0) {
          engine.links.forEach(l => {
            if (l.srcNodeId === node.id || l.dstNodeId === node.id) {
              l.trafficLoad = 94;
              activePathLinks.push(l);
            }
          });
        }
      }
      window.app?.canvas?.draw();

      let currentSec = 0;
      let totalBytes = 0;
      let totalLost = 0;
      let totalDatagrams = 0;

      const baseSpeed = 94.4;
      const baseRtt = 1.15;
      const baseJitter = 0.12;

      runningInterval = setInterval(() => {
        currentSec++;
        // Real-time dynamic Layer 1 check: did user cut the cable mid-test?
        const livePath = engine ? engine.findPath(node.id, destNode.id) : null;
        if (!livePath) {
          term.innerText += `[  3] connection reset by peer / physical link severed (Falla física en cable detectada)\n`;
          mSpeed.innerText = '0.00 Mbps';
          bSpeed.style.width = '0%';
          mRtt.innerText = '-- ms';
          mJitter.innerText = '-- ms';
          mLoss.innerText = '100.0%';
          mLostCount.innerText = 'Enlace Cortado';
          cleanupTest();
          return;
        }
        const jitterVariance = (Math.random() * 0.08 - 0.04);
        const currentSpeed = (baseSpeed + (Math.random() * 2.4 - 1.2)).toFixed(1);
        const currentRtt = (baseRtt + Math.random() * 0.4).toFixed(2);
        const currentJitter = Math.max(0.04, baseJitter + jitterVariance).toFixed(3);
        const bytesThisSec = Math.round((currentSpeed * 1000000 / 8));
        totalBytes += bytesThisSec;

        const datagramsThisSec = Math.round(bytesThisSec / 1470);
        totalDatagrams += datagramsThisSec;
        const lostThisSec = proto === 'UDP' && Math.random() < 0.15 ? Math.floor(Math.random() * 3) : 0;
        totalLost += lostThisSec;

        const mbytesSec = (bytesThisSec / (1024 * 1024)).toFixed(2);

        const secStr = `${(currentSec - 1).toFixed(1)}-${currentSec.toFixed(1)} sec`;
        if (proto === 'TCP') {
          term.innerText += `[  3]  ${secStr.padEnd(16)} ${mbytesSec} MBytes   ${currentSpeed} Mbits/sec\n`;
        } else {
          const lossPct = ((totalLost / Math.max(1, totalDatagrams)) * 100).toFixed(1);
          term.innerText += `[  3]  ${secStr.padEnd(16)} ${mbytesSec} MBytes   ${currentSpeed} Mbits/sec   ${currentJitter} ms   ${lostThisSec}/${datagramsThisSec} (${lossPct}%)\n`;
        }
        term.scrollTop = term.scrollHeight;

        mSpeed.innerText = `${currentSpeed} Mbps`;
        bSpeed.style.width = `${Math.min(100, (currentSpeed / 100) * 100)}%`;
        mRtt.innerText = `${currentRtt} ms`;
        mJitter.innerText = `${currentJitter} ms`;
        const lossPercent = ((totalLost / Math.max(1, totalDatagrams)) * 100).toFixed(1);
        mLoss.innerText = `${lossPercent}%`;
        mLostCount.innerText = `${totalLost} / ${totalDatagrams} datagramas`;

        if (engine && engine.packetHistory) {
          engine.packetHistory.unshift({
            num: engine.packetHistory.length + 1,
            time: new Date().toLocaleTimeString(),
            srcNodeId: node.id,
            dstNodeId: destNode ? destNode.id : null,
            srcIp: localIp,
            dstIp: targetIp,
            protocol: proto,
            type: proto,
            status: 'DELIVERED',
            info: `iPerf3 Benchmark: ${currentSpeed} Mbits/sec, RTT=${currentRtt}ms`
          });
          window.app?.updatePacketInspectorUI?.();
          window.app?.renderFlowGraph?.();
        }

        if (currentSec >= durationSec) {
          const avgSpeed = (totalBytes * 8 / (durationSec * 1000000)).toFixed(1);
          const totalMBytes = (totalBytes / (1024 * 1024)).toFixed(1);
          term.innerText += `- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
[ ID] Interval           Transfer     Bandwidth        Jitter   Lost/Total Datagrams
[  3]  0.0-${durationSec.toFixed(1)} sec   ${totalMBytes} MBytes   ${avgSpeed} Mbits/sec   receiver
[iperf] Benchmark finalizado exitosamente. Canal de comunicación óptimo.\n`;
          term.scrollTop = term.scrollHeight;
          window.app?._showToast(`✓ iPerf Benchmark finalizado: ${avgSpeed} Mbps hacia ${targetIp}`, 'success');
          cleanupTest();
        }
      }, 1000);
    });
  }

}

window.CiscoDeviceDialogManager = CiscoDeviceDialogManager;
window.CiscoDeviceWindowInstance = CiscoDeviceWindowInstance;
