/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - PHYSICAL RACK 19" & FLOORPLAN RENDERER
   Authentic Cisco 19-inch 42U Equipment Rack Elevation and Office Floorplan
   ========================================================================== */

class PhysicalViewRenderer {
  constructor(containerElement, networkEngine) {
    this.container = containerElement;
    this.engine = networkEngine;
    this.currentMode = 'rack'; // 'rack', 'rack3d', or 'office'
    this.initEvents();
  }

  initEvents() {
    document.getElementById('btn-phys-rack')?.addEventListener('click', () => {
      document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-phys-rack')?.classList.add('active');
      this.setMode('rack');
    });

    document.getElementById('btn-phys-rack-3d')?.addEventListener('click', () => {
      document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-phys-rack-3d')?.classList.add('active');
      this.setMode('rack3d');
    });

    document.getElementById('btn-phys-office')?.addEventListener('click', () => {
      document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-phys-office')?.classList.add('active');
      this.setMode('office');
    });
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    if (this.currentMode === 'rack3d') {
      this.renderRackCabinet3D();
    } else if (this.currentMode === 'rack') {
      this.renderRackCabinet();
    } else {
      this.renderOfficeFloorplan();
    }
  }

  setMode(mode) {
    this.currentMode = mode;
    this.render();
  }

  // Filter helper: Exclude end-user computers (PC, Laptop, Printer) from 19" rack
  isRackDevice(node) {
    if (!node) return false;
    const nType = (node.type || node.deviceType || node.category || '').toLowerCase();
    // Exclude end-hosts: desktop PCs, laptops, printers, iot devices
    if (nType.includes('pc') || nType.includes('laptop') || nType.includes('printer') || nType.includes('iot')) {
      return false;
    }
    // Include Routers, Switches, Servers, Firewalls
    return node.layer === 3 || node.layer === 2 || nType.includes('router') || nType.includes('switch') || nType.includes('server') || nType.includes('asa') || nType.includes('firewall');
  }

  showPortPopover(node, ifaceName, x, y) {
    return this.showPortPatchMenu(node, ifaceName, { clientX: x, clientY: y });
  }

  // =========================================================================
  // INTERACTIVE PORT PATCHING POPOVER
  // =========================================================================
  showPortPatchMenu(node, ifaceName, event) {
    document.getElementById('rack-port-popover')?.remove();

    const iface = node.interfaces[ifaceName];
    if (!iface) return;

    const isConnected = Boolean(iface.connectedTo);
    const peerNode = isConnected ? this.engine.nodes.get(iface.connectedTo.nodeId) : null;
    const peerPortName = isConnected ? iface.connectedTo.portName : null;
    const link = isConnected ? this.engine.links.find(l =>
      (l.srcNodeId === node.id && l.srcPort === ifaceName) ||
      (l.dstNodeId === node.id && l.dstPort === ifaceName)
    ) : null;

    const popover = document.createElement('div');
    popover.id = 'rack-port-popover';
    popover.className = 'rack-port-popover-box';
    popover.style.cssText = `
      position: fixed;
      z-index: 9999999;
      background: var(--blender-dark-850, #0f172a);
      border: 2px solid var(--blender-orange, #ea7600);
      border-radius: 8px;
      padding: 14px 16px;
      box-shadow: 0 16px 45px rgba(0, 0, 0, 0.45);
      width: 340px;
      color: var(--text-primary, #f8fafc);
      font-family: sans-serif;
      font-size: 11.5px;
    `;

    // Position near click
    const clickX = event.clientX;
    const clickY = event.clientY;
    const posX = Math.min(window.innerWidth - 360, Math.max(16, clickX - 170));
    const posY = Math.min(window.innerHeight - 340, Math.max(50, clickY + 12));
    popover.style.left = `${posX}px`;
    popover.style.top = `${posY}px`;

    popover.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--blender-border,#334155);padding-bottom:8px;margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:18px">🔌</span>
          <div>
            <strong style="color:var(--text-primary,#f8fafc);font-size:12px;display:block">${node.name}</strong>
            <span style="color:var(--blender-orange,#38bdf8);font-size:11px;font-family:monospace">${ifaceName}</span>
          </div>
        </div>
        <button id="btn-close-port-popover" style="background:var(--blender-dark-800,#1e293b);border:1px solid var(--blender-border,#475569);color:var(--text-secondary,#94a3b8);border-radius:3px;width:22px;height:22px;cursor:pointer;font-weight:bold;line-height:1">&times;</button>
      </div>

      <div style="background:var(--blender-dark-900,#090d16);border:1px solid var(--blender-border,#1e293b);border-radius:6px;padding:10px;margin-bottom:12px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between">
          <span style="color:#94a3b8">Estado físico:</span>
          <span style="color:${link?.isFaulted ? '#f59e0b' : (isConnected && node.powerOn ? '#4ade80' : '#ef4444')};font-weight:700">
            ${link?.isFaulted ? '✂️ DESCONECTADO (FALLA FÍSICA)' : (isConnected && node.powerOn ? '● CONECTADO (LINK UP)' : (isConnected ? '○ APAGADO' : '○ LIBRE / SIN CABLE'))}
          </span>
        </div>
        ${isConnected && peerNode ? `
          <div style="display:flex;justify-content:space-between">
            <span style="color:#94a3b8">Extremo opuesto:</span>
            <strong style="color:#f8fafc">${peerNode.name} (${peerPortName})</strong>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span style="color:#94a3b8">Tipo de Cable:</span>
            <span style="color:#cbd5e1">${link?.cableType === 'fiber' ? 'Fibra Óptica' : (link?.cableType === 'crossover' ? 'UTP Cruzado' : 'UTP Directo')}</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span style="color:#94a3b8">Longitud:</span>
            <span style="color:#ea7600;font-weight:700">${link?.lengthMeters ? `${link.lengthMeters} metros` : '15 metros'}</span>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between">
          <span style="color:#94a3b8">Dirección IP:</span>
          <span style="color:#cbd5e1;font-family:monospace">${iface.ip || 'Sin IP (Capa 2)'}</span>
        </div>
      </div>

      ${isConnected ? `
        <div style="display:flex;flex-direction:column;gap:8px">
          ${link?.isFaulted ? `
            <button id="btn-port-reconnect" style="width:100%;background:#16a34a;color:#fff;border:none;border-radius:4px;padding:7px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
              🔌 Volver a conectar Cable
            </button>
          ` : ''}
          <button id="btn-port-disconnect" style="width:100%;background:#ef4444;color:#fff;border:none;border-radius:4px;padding:7px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
            ✂️ Desconectar Cable de este Puerto
          </button>

          <div style="border-top:1px solid #1e293b;padding-top:8px">
            <label style="font-size:10.5px;color:#94a3b8;display:block;margin-bottom:4px">🔄 Mover / Parchear a otro puerto libre:</label>
            <div style="display:flex;gap:6px">
              <select id="sel-target-port" style="flex:1;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:4px 6px;font-size:11px;font-family:monospace">
                <!-- populated below -->
              </select>
              <button id="btn-port-repatch" style="background:#0284c7;color:#fff;border:none;border-radius:4px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer">Mover</button>
            </div>
          </div>
        </div>
      ` : `
        <div style="font-size:11px;color:#64748b;text-align:center;padding:6px">
          Puerto disponible para parcheo horizontal o conexiones de uplink.
        </div>
      `}

      <div style="border-top:1px solid #334155;margin-top:10px;padding-top:8px">
        <button id="btn-port-open-cisco" style="width:100%;background:#334155;color:#f8fafc;border:none;border-radius:4px;padding:6px;font-size:11px;cursor:pointer">
          ⚙️ Abrir Configuración Cisco IOS (${node.name})
        </button>
      </div>
    `;

    document.body.appendChild(popover);

    // Populate target ports dropdown: ONLY free, compatible ports on THIS SAME DEVICE
    if (isConnected) {
      const select = popover.querySelector('#sel-target-port');
      if (select) {
        select.innerHTML = '';
        const srcIsSerial = ifaceName.toLowerCase().includes('serial') || iface?.type === 'serial';
        const srcIsConsole = ifaceName.toLowerCase().includes('console') || ifaceName.toLowerCase().includes('aux');
        Object.values(node.interfaces || {}).forEach(targetIface => {
          if (targetIface.connectedTo || targetIface.name === ifaceName) return;
          const tName = targetIface.name || '';
          const dstIsSerial = tName.toLowerCase().includes('serial') || targetIface.type === 'serial';
          const dstIsConsole = tName.toLowerCase().includes('console') || tName.toLowerCase().includes('aux');
          if (srcIsSerial !== dstIsSerial) return;
          if (srcIsConsole !== dstIsConsole) return;
          const opt = document.createElement('option');
          opt.value = `${node.id}|${tName}`;
          opt.innerText = `${tName} (Disponible)`;
          select.appendChild(opt);
        });
        if (select.children.length === 0) {
          const opt = document.createElement('option');
          opt.innerText = 'No hay otros puertos compatibles libres';
          select.appendChild(opt);
          const repatchBtn = popover.querySelector('#btn-port-repatch');
          if (repatchBtn) repatchBtn.disabled = true;
        }
      }
    }

    // Event listeners
    popover.querySelector('#btn-close-port-popover')?.addEventListener('click', () => popover.remove());

    popover.querySelector('#btn-port-reconnect')?.addEventListener('click', () => {
      if (link?.isFaulted) {
        this.engine.toggleLinkFault(link.id);
        window.app?.saveUndoSnapshot?.();
      }
      popover.remove();
      this.render();
      window.app?.renderHardwareFaceplate?.(node);
      window.app?.updateDiagnosticsUI?.();
      window.app?.canvasRenderer?.render?.();
    });

    popover.querySelector('#btn-port-disconnect')?.addEventListener('click', () => {
      this.engine.disconnectLink(node.id, ifaceName);
      this.engine.updateLinkStatuses?.();
      window.app?.saveUndoSnapshot?.();
      window.app?._showToast(`✂️ Cable desconectado del puerto ${node.name} ${ifaceName}`, 'warning');
      popover.remove();
      this.render();
      window.app?.renderHardwareFaceplate?.(node);
      window.app?.updateDiagnosticsUI?.();
      window.app?.canvasRenderer?.render?.();
    });

    popover.querySelector('#btn-port-repatch')?.addEventListener('click', () => {
      const select = popover.querySelector('#sel-target-port');
      if (!select || !select.value || !select.value.includes('|')) return;
      const [targetDevId, targetPortName] = select.value.split('|');
      const peer = { ...iface.connectedTo };
      const cableType = link?.cableType || 'straight';

      const targetDev = this.engine.nodes.get(targetDevId);
      const targetIfc = targetDev?.interfaces?.[targetPortName];
      const srcIsSerial = (ifaceName.toLowerCase().includes('serial') || iface?.type === 'serial');
      const dstIsSerial = (targetPortName.toLowerCase().includes('serial') || targetIfc?.type === 'serial');
      if (srcIsSerial !== dstIsSerial) {
        window.app?._showToast?.('⚠️ Cable incompatible: no se puede conectar un enlace Ethernet/RJ-45 en un puerto Serial (o viceversa).', 'error');
        return;
      }

      this.engine.disconnectLink(node.id, ifaceName);
      this.engine.connectPorts(targetDevId, targetPortName, peer.nodeId, peer.portName, cableType);
      this.engine.updateLinkStatuses?.();
      window.app?.saveUndoSnapshot?.();
      window.app?._showToast(`🔄 Cable movido exitosamente a ${targetPortName}`, 'success');
      popover.remove();
      this.render();
      window.app?.renderHardwareFaceplate?.(node);
      window.app?.updateDiagnosticsUI?.();
      window.app?.canvasRenderer?.render?.();
    });

    popover.querySelector('#btn-port-open-cisco')?.addEventListener('click', () => {
      popover.remove();
      if (window.app) window.app.openDeviceDialog(node);
    });

    // Close on click outside
    const outsideListener = (e) => {
      if (!popover.contains(e.target)) {
        popover.remove();
        document.removeEventListener('mousedown', outsideListener);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', outsideListener), 60);
  }

  // =========================================================================
  // RENDER AUTHENTIC 19-INCH 42U SERVER RACK CABINET (2D)
  // =========================================================================
  renderRackCabinet() {
    const frame = document.createElement('div');
    frame.className = 'rack-cabinet-frame';

    // Filter: ONLY rackmount equipment (Routers, Switches, Servers)
    const rackNodes = Array.from(this.engine.nodes.values()).filter(n => this.isRackDevice(n));

    // 1. Rack Cabinet Header Bar
    const header = document.createElement('div');
    header.className = 'rack-header-unit';
    header.innerHTML = `
      <div class="rack-cabinet-title">
        <span style="font-size:18px">🗄️</span>
        <div>
          <h3>GABINETE DE TELECOMUNICACIONES (RACK 19" - 42U)</h3>
          <span class="rack-badge-specs">NORMA EIA/TIA-310-D • BASTIDOR DE DATACENTER</span>
        </div>
      </div>
      <div class="rack-telemetry">
        <div class="rack-telemetry-item">
          <span class="rack-telemetry-led"></span>
          <span>SISTEMA: <strong>OPERATIVO</strong></span>
        </div>
        <div class="rack-telemetry-item">
          <span>TEMP: <strong>21.4 °C</strong></span>
        </div>
        <div class="rack-telemetry-item">
          <span>EQUIPOS: <strong>${rackNodes.length} EN RACK</strong></span>
        </div>
      </div>
    `;
    frame.appendChild(header);

    // 2. Rack Interior with Vertical Rails and Scroll
    const body = document.createElement('div');
    body.className = 'rack-body-interior';

    // Left Rail (42U down to 1U)
    const leftRail = document.createElement('div');
    leftRail.className = 'rack-rail-column left';
    for (let u = 42; u >= 1; u--) {
      const uLbl = document.createElement('div');
      uLbl.className = 'rack-u-label';
      uLbl.innerText = `${u}U`;
      leftRail.appendChild(uLbl);
    }
    body.appendChild(leftRail);

    // Center Equipment Stack
    const centerStack = document.createElement('div');
    centerStack.className = 'rack-units-stack';

    if (rackNodes.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.style.padding = '50px 24px';
      emptyBox.style.textAlign = 'center';
      emptyBox.style.color = '#94a3b8';
      emptyBox.innerHTML = `
        <div style="font-size:42px;margin-bottom:14px">🗄️</div>
        <h4 style="color:#f8fafc;font-size:15px;margin-bottom:8px">No hay equipos de bastidor en el Gabinete 19"</h4>
        <p style="font-size:12px;color:#64748b;max-width:480px;margin:0 auto 16px auto">
          Este bastidor está reservado para <strong>Routers Cisco ISR, Switches Catalyst y Servidores UCS</strong>. Las computadoras personales, laptops e impresoras se encuentran ubicadas en el <strong>Plano de Planta (Oficinas)</strong>.
        </p>
        <div style="display:flex;justify-content:center;gap:10px">
          <button id="btn-goto-office-from-rack" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:7px 16px;font-size:11.5px;font-weight:700;cursor:pointer">
            🏢 Ir al Plano de Planta (Oficinas)
          </button>
          <button id="btn-add-switch-to-rack" style="background:#0284c7;color:#fff;border:none;border-radius:4px;padding:7px 16px;font-size:11.5px;font-weight:700;cursor:pointer">
            ➕ Instalar Switch Catalyst 2960
          </button>
        </div>
      `;

      emptyBox.querySelector('#btn-goto-office-from-rack')?.addEventListener('click', () => {
        document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('btn-phys-office')?.classList.add('active');
        this.setMode('office');
      });

      emptyBox.querySelector('#btn-add-switch-to-rack')?.addEventListener('click', () => {
        if (window.app?.addNode) {
          window.app.addNode('switch_2960', 360, 240);
          this.render();
          window.app._showToast('✅ Switch Cisco Catalyst 2960 instalado en el bastidor.', 'success');
        }
      });

      centerStack.appendChild(emptyBox);
    } else {
      let currentU = 42;

      rackNodes.forEach(node => {
        const isSel = (window.app?.selectedNode?.id === node.id);
        const nType = (node.type || node.deviceType || node.category || '').toLowerCase();
        const isSwitch = (node.category === 'switches') || nType.includes('switch');
        const isRouter = !isSwitch && ((node.category === 'routers') || nType.includes('router') || node.layer === 3);
        const isServer = nType.includes('server');
        const chassisClass = isRouter ? 'rack-type-router' : (isSwitch ? 'rack-type-switch' : 'rack-type-server');

        const chassis = document.createElement('div');
        chassis.className = `rack-chassis ${chassisClass} ${isSel ? 'active' : ''}`;
        chassis.dataset.nodeId = node.id;
        chassis.style.minHeight = (isRouter || isServer) ? '62px' : '52px';
        chassis.style.height = 'auto';

        // 1. Left Faceplate Section
        const leftSec = document.createElement('div');
        leftSec.className = 'rack-faceplate-left';
        leftSec.style.display = 'flex';
        leftSec.style.alignItems = 'center';
        leftSec.style.gap = '8px';
        leftSec.innerHTML = `
          <span class="rack-cisco-badge" style="background:${isRouter ? '#ea7600' : (isSwitch ? '#0d9488' : '#4f46e5')}">${isRouter ? 'CISCO ISR' : (isSwitch ? 'CATALYST' : 'CISCO UCS')}</span>
          <div class="rack-chassis-info">
            <span class="rack-device-name" style="font-weight:700;color:#f8fafc;font-size:11.5px">${node.name}</span>
            <span class="rack-device-model" style="font-size:9.5px;color:#94a3b8">${node.modelName || node.type.toUpperCase()} • Capa ${node.layer}</span>
          </div>
        `;
        chassis.appendChild(leftSec);

        // 2. Center Faceplate Section: Dynamic Port Faceplate (Opción 1: Auto-Generated via node.interfaces)
        const centerSec = document.createElement('div');
        centerSec.className = 'rack-faceplate-center';
        centerSec.style.display = 'flex';
        centerSec.style.alignItems = 'center';
        centerSec.style.gap = '8px';
        centerSec.style.flex = '1';
        centerSec.style.justifyContent = 'center';

        const dynamicPortsEl = this.renderDynamicFaceplatePorts(node);
        centerSec.appendChild(dynamicPortsEl);
        chassis.appendChild(centerSec);

        // 3. Right Faceplate Section: Rocker Power Switch with LED
        const rightSec = document.createElement('div');
        rightSec.className = 'rack-faceplate-right';
        rightSec.style.display = 'flex';
        rightSec.style.alignItems = 'center';
        rightSec.style.gap = '8px';

        const isBooting = (node.bootState === 'booting') || Boolean(node.booting);
        const isPowerOn = Boolean(node.powerOn) && !isBooting;
        const pwrColor = isBooting ? '#f59e0b' : (isPowerOn ? '#22c55e' : '#ef4444');
        const pwrTextColor = isBooting ? '#fcd34d' : (isPowerOn ? '#4ade80' : '#fca5a5');
        const pwrBg = isBooting ? 'rgba(245, 158, 11, 0.15)' : (isPowerOn ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)');
        const pwrLabel = isBooting ? (node.bootDots || 'ENCENDIENDO...') : (isPowerOn ? 'PWR ON' : 'OFF');

        const powerBtn = document.createElement('button');
        powerBtn.className = `rack-power-btn ${isBooting ? 'booting' : (isPowerOn ? 'on' : 'off')}`;
        powerBtn.title = 'Alternar alimentación del equipo (Power Switch)';
        powerBtn.style.cssText = `
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 114px;
          gap: 5px;
          background: ${pwrBg};
          border: 1px solid ${pwrColor};
          color: ${pwrTextColor};
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        `;
        powerBtn.innerHTML = `
          <span style="width:6px;height:6px;border-radius:50%;background:${pwrColor};box-shadow:0 0 6px ${pwrColor}"></span>
          <span>${pwrLabel}</span>
        `;
        powerBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.app?.toggleNodePower) {
            window.app.toggleNodePower(node);
            this.render();
          }
        });
        rightSec.appendChild(powerBtn);

        const cfgBtn = document.createElement('button');
        cfgBtn.style.cssText = 'background:#1e293b;border:1px solid #475569;color:#94a3b8;border-radius:3px;padding:3px 6px;font-size:10px;cursor:pointer';
        cfgBtn.title = 'Abrir consola y ajustes Cisco IOS';
        cfgBtn.innerText = '⚙️ IOS';
        cfgBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.app) window.app.openDeviceDialog(node);
        });
        rightSec.appendChild(cfgBtn);

        chassis.appendChild(rightSec);

        // Click to select
        chassis.addEventListener('click', () => {
          if (window.app) {
            window.app.onNodeSelected(node);
            this.render();
          }
        });
        chassis.addEventListener('dblclick', () => {
          if (window.app) window.app.openDeviceDialog(node);
        });

        centerStack.appendChild(chassis);
        currentU -= (isRouter || isServer ? 2 : 1);
      });

      // Fill remaining space with realistic blanking panels down to 1U
      const panelsToFill = Math.max(0, Math.min(currentU, 42));
      for (let b = 0; b < panelsToFill; b++) {
        const blank = document.createElement('div');
        blank.className = 'rack-blanking-panel';
        blank.innerText = '• • • PANEL CIEGO DE VENTILACIÓN 1U (BLANKING PANEL) • • •';
        centerStack.appendChild(blank);
      }
    }

    body.appendChild(centerStack);

    // Right Rail (42U down to 1U)
    const rightRail = document.createElement('div');
    rightRail.className = 'rack-rail-column right';
    for (let u = 42; u >= 1; u--) {
      const uLbl = document.createElement('div');
      uLbl.className = 'rack-u-label';
      uLbl.innerText = `${u}U`;
      rightRail.appendChild(uLbl);
    }
    body.appendChild(rightRail);

    frame.appendChild(body);
    this.container.appendChild(frame);
  }

  // =========================================================================
  // OPCIÓN 1: MATRIZ FRONTAL DINÁMICA AUTO-GENERADA POR INSPECCIÓN DE node.interfaces
  // =========================================================================
  renderDynamicFaceplatePorts(node) {
    const container = document.createElement('div');
    container.className = 'rack-dynamic-ports-container';
    container.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;overflow:visible;max-width:100%;padding:2px 4px;';

    const ifaceNames = Object.keys(node.interfaces || {});
    const nType = (node.type || node.deviceType || node.category || '').toLowerCase();
    const isSwitch = (node.category === 'switches') || nType.includes('switch');
    const isRouter = !isSwitch && ((node.category === 'routers') || nType.includes('router') || node.layer === 3);

    const accessPorts = [];
    const uplinkPorts = [];
    const serialPorts = [];
    const otherPorts = [];

    if (isSwitch) {
      ifaceNames.forEach(pName => {
        const lower = pName.toLowerCase();
        if (lower.startsWith('fastethernet') || lower.startsWith('fa') || lower.startsWith('ethernet') || lower.startsWith('eth')) {
          accessPorts.push(pName);
        } else if (lower.startsWith('gigabitethernet') || lower.startsWith('gi') || lower.includes('sfp') || lower.includes('tengigabit')) {
          uplinkPorts.push(pName);
        } else if (lower.startsWith('serial') || lower.startsWith('se')) {
          serialPorts.push(pName);
        } else {
          otherPorts.push(pName);
        }
      });

      // If it is a switch with only Gigabit ports (like Catalyst 3650-24TS) with >= 12 Gi ports:
      if (accessPorts.length === 0 && uplinkPorts.length >= 12) {
        const uplinksCut = (uplinkPorts.length > 24) ? 24 : (uplinkPorts.length - 2);
        const mainGi = uplinkPorts.splice(0, Math.max(1, uplinksCut));
        accessPorts.push(...mainGi);
      }
    } else {
      // Routers, Servers, Firewalls, Modems
      ifaceNames.forEach(pName => {
        const lower = pName.toLowerCase();
        if (lower.startsWith('serial') || lower.startsWith('se')) {
          serialPorts.push(pName);
        } else if (lower.includes('sfp') || lower.includes('fiber') || lower.includes('tengigabit')) {
          uplinkPorts.push(pName);
        } else if (lower.startsWith('gigabitethernet') || lower.startsWith('gi') || lower.startsWith('fastethernet') || lower.startsWith('fa') || lower.startsWith('ethernet') || lower.startsWith('eth')) {
          accessPorts.push(pName);
        } else {
          otherPorts.push(pName);
        }
      });
    }

    // Natural sort helper (e.g. FastEthernet0/1 .. FastEthernet0/24)
    const naturalSort = (arr) => arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    naturalSort(accessPorts);
    naturalSort(uplinkPorts);
    naturalSort(serialPorts);
    naturalSort(otherPorts);

    // 1. ACCESS COPPER RJ45 PORTS
    if (accessPorts.length >= 12) {
      // Full modular 2-row RJ45 matrix (12 to 48 ports)
      const matrix = document.createElement('div');
      matrix.className = 'rack-port-matrix-switch';

      const bay = document.createElement('div');
      bay.className = 'rack-rj45-bay';

      accessPorts.forEach(pName => {
        const iface = node.interfaces[pName] || { name: pName, status: 'UP', connectedTo: null };
        const isConn = Boolean(iface.connectedTo);
        const isUp = Boolean(node.powerOn && isConn && iface.status === 'UP');
        const peerNode = isConn ? this.engine.nodes.get(iface.connectedTo.nodeId) : null;
        const peerPort = isConn ? iface.connectedTo.portName : '';

        const jack = document.createElement('div');
        jack.className = `rack-rj45-jack ${isConn ? 'connected' : ''}`;
        jack.title = `Puerto ${pName} | ${isConn ? `Conectado a ${peerNode?.name || 'Equipo'} (${peerPort})` : 'Libre (Haz clic para parchear)'}`;

        jack.innerHTML = `
          <span class="jack-led ${isUp ? 'up' : (isConn ? 'down' : '')}"></span>
          <span class="jack-slot"></span>
        `;

        jack.addEventListener('click', (e) => {
          e.stopPropagation();
          this.showPortPatchMenu(node, pName, e);
        });

        bay.appendChild(jack);
      });

      matrix.appendChild(bay);
      container.appendChild(matrix);
    } else if (accessPorts.length > 0) {
      // Compact router/server LAN ports
      const routerBay = document.createElement('div');
      routerBay.style.cssText = 'display:flex;align-items:center;gap:5px;background:#090e17;padding:3px 7px;border-radius:4px;border:1px solid #1e293b;';

      accessPorts.forEach(pName => {
        const iface = node.interfaces[pName] || { name: pName, status: 'UP', connectedTo: null };
        const isConn = Boolean(iface.connectedTo);
        const isUp = Boolean(node.powerOn && isConn && iface.status === 'UP');
        const shortName = pName.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Eth');
        const peerNode = isConn ? this.engine.nodes.get(iface.connectedTo.nodeId) : null;

        const jackBox = document.createElement('div');
        jackBox.style.cssText = `display:flex;align-items:center;gap:4px;background:#020617;border:${isConn ? '1px solid #0284c7' : '1px solid #334155'};border-radius:3px;padding:2px 6px;cursor:pointer;transition:all 0.12s;`;
        jackBox.title = `Puerto ${pName} | ${isConn ? `Conectado a ${peerNode?.name || 'Equipo'}` : 'Libre'}. Clic para parchear.`;
        jackBox.innerHTML = `
          <span class="rack-rj45-jack ${isConn ? 'connected' : ''}" style="width:13px;height:12px;display:inline-flex;margin-right:2px">
            <span class="jack-led ${isUp ? 'up' : (isConn ? 'down' : '')}"></span>
            <span class="jack-slot"></span>
          </span>
          <span style="font-size:9.5px;font-family:monospace;font-weight:700;color:${isConn ? '#38bdf8' : '#cbd5e1'}">${shortName}</span>
        `;
        jackBox.addEventListener('click', (e) => {
          e.stopPropagation();
          this.showPortPatchMenu(node, pName, e);
        });
        routerBay.appendChild(jackBox);
      });

      container.appendChild(routerBay);
    }

    // 2. SFP / FIBER UPLINK BAY
    if (uplinkPorts.length > 0) {
      const sfpBay = document.createElement('div');
      sfpBay.className = 'rack-sfp-bay';
      sfpBay.title = 'Bahía de Transceptores SFP / Enlaces de Fibra Óptica (Uplinks Gigabit/10G)';

      const sfpBadge = document.createElement('span');
      sfpBadge.style.cssText = 'font-size:8px;font-family:monospace;font-weight:700;color:#38bdf8;margin-right:2px;letter-spacing:0.5px;';
      sfpBadge.innerText = 'SFP';
      sfpBay.appendChild(sfpBadge);

      uplinkPorts.forEach(gName => {
        const iface = node.interfaces[gName] || { name: gName, status: 'UP', connectedTo: null };
        const isConn = Boolean(iface.connectedTo);
        const isUp = Boolean(node.powerOn && isConn && iface.status === 'UP');
        const shortName = gName.replace('GigabitEthernet', 'Gi').replace('TenGigabitEthernet', 'Te');
        const peerNode = isConn ? this.engine.nodes.get(iface.connectedTo.nodeId) : null;

        const sfpCage = document.createElement('div');
        sfpCage.className = `rack-sfp-cage ${isConn ? 'connected' : ''}`;
        sfpCage.title = `Transceptor SFP ${gName} | ${isConn ? `Conectado a ${peerNode?.name || ''}` : 'Libre (Haz clic para parchear)'}`;

        sfpCage.innerHTML = `
          <span class="sfp-led ${isUp ? 'up' : ''}"></span>
          <span class="sfp-optical-lens"></span>
          <span style="font-size:7.5px;font-family:monospace;color:#94a3b8;margin-top:1px">${shortName}</span>
        `;

        sfpCage.addEventListener('click', (e) => {
          e.stopPropagation();
          this.showPortPatchMenu(node, gName, e);
        });

        sfpBay.appendChild(sfpCage);
      });

      container.appendChild(sfpBay);
    }

    // 3. SERIAL WAN BAY (Smart Serial / DB-60)
    if (serialPorts.length > 0) {
      const serialBay = document.createElement('div');
      serialBay.className = 'rack-serial-bay';
      serialBay.title = 'Módulo WAN Serial Cisco (EHWIC / WIC-2T / WIC-1T)';

      const serialBadge = document.createElement('span');
      serialBadge.style.cssText = 'font-size:8px;font-family:monospace;font-weight:700;color:#ea7600;margin-right:2px;letter-spacing:0.5px;';
      serialBadge.innerText = 'SERIAL';
      serialBay.appendChild(serialBadge);

      serialPorts.forEach(sName => {
        const iface = node.interfaces[sName] || { name: sName, status: 'UP', connectedTo: null };
        const isConn = Boolean(iface.connectedTo);
        const isUp = Boolean(node.powerOn && isConn && iface.status === 'UP');
        const shortName = sName.replace('Serial', 'Se');
        const peerNode = isConn ? this.engine.nodes.get(iface.connectedTo.nodeId) : null;

        const serialJack = document.createElement('div');
        serialJack.className = `rack-serial-jack ${isConn ? 'connected' : ''}`;
        serialJack.title = `Puerto Serial WAN ${sName} | ${isConn ? `Enlace WAN con ${peerNode?.name || ''}` : 'Libre (Haz clic para parchear)'}`;

        serialJack.innerHTML = `
          <span class="serial-led ${isUp ? 'up' : ''}"></span>
          <div class="serial-pinholes">
            <span class="serial-pin"></span>
            <span class="serial-pin"></span>
            <span class="serial-pin"></span>
          </div>
          <span style="font-size:8px;font-family:monospace;font-weight:700;color:${isConn ? '#38bdf8' : '#cbd5e1'}">${shortName}</span>
        `;

        serialJack.addEventListener('click', (e) => {
          e.stopPropagation();
          this.showPortPatchMenu(node, sName, e);
        });

        serialBay.appendChild(serialJack);
      });

      container.appendChild(serialBay);
    }

    // 4. INSTALLED & UNUSED EXPANSION SLOTS
    if (node.slots && Array.isArray(node.slots) && (isRouter || isSwitch)) {
      const filledSlots = node.slots.filter(s => s.module);
      filledSlots.forEach(s => {
        const modBadge = document.createElement('div');
        modBadge.className = 'rack-installed-slot';
        modBadge.style.cssText = 'display:flex;align-items:center;gap:4px;background:#0f172a;border:1px solid #ea7600;border-radius:3px;padding:2px 6px;font-size:9px;font-family:monospace;color:#fdba74;cursor:pointer;';
        modBadge.title = `Módulo instalado en ${s.name}: ${s.module}`;
        modBadge.innerHTML = `<span>🧩 ${s.name.replace('Slot', 'SLOT')}: <strong>${s.module}</strong></span>`;
        modBadge.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.app) window.app.openDeviceDialog(node);
        });
        container.appendChild(modBadge);
      });

      const emptySlots = node.slots.filter(s => !s.module);
      emptySlots.forEach(s => {
        const blank = document.createElement('div');
        blank.className = 'rack-blank-slot';
        blank.title = `Ranura de Expansión Vacía (${s.name}). Clic para instalar módulos HWIC/WIC/SFP.`;
        blank.innerHTML = `<span>⊘ ${s.name.replace('Slot', 'SLOT')}</span>`;
        blank.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.app) window.app.openDeviceDialog(node);
        });
        container.appendChild(blank);
      });
    }

    // 5. OTHER PORTS (Console, Aux, Management)
    if (otherPorts.length > 0) {
      otherPorts.forEach(oName => {
        const iface = node.interfaces[oName];
        const isConn = Boolean(iface?.connectedTo);
        const isUp = Boolean(node.powerOn && isConn && iface?.status === 'UP');

        const otherJack = document.createElement('div');
        otherJack.style.cssText = `display:flex;align-items:center;gap:3px;background:#020617;border:${isConn ? '1px solid #0284c7' : '1px solid #334155'};border-radius:3px;padding:2px 5px;cursor:pointer;`;
        otherJack.title = `Puerto ${oName}. Clic para parchear.`;
        otherJack.innerHTML = `
          <span style="width:4px;height:4px;border-radius:50%;background:${isUp ? '#22c55e' : (isConn ? '#ef4444' : '#64748b')}"></span>
          <span style="font-size:9px;font-family:monospace;color:#cbd5e1">${oName}</span>
        `;
        otherJack.addEventListener('click', (e) => {
          e.stopPropagation();
          this.showPortPatchMenu(node, oName, e);
        });
        container.appendChild(otherJack);
      });
    }

    return container;
  }

  // =========================================================================
  // RENDER OFFICE FLOORPLAN (OPCIÓN 1 - ESTILO CISCO PACKET TRACER)
  // =========================================================================
  renderOfficeFloorplan() {
    const floor = document.createElement('div');
    floor.className = 'office-floorplan-container';
    floor.style.cssText = `
      width: 100%;
      min-height: 720px;
      background: #080c14;
      border: 2px solid #1e293b;
      border-radius: 8px;
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      font-family: sans-serif;
    `;

    // 1. Top Architectural Header & Controls Bar
    const topBar = document.createElement('div');
    topBar.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      background: #0f172a;
      border-bottom: 2px solid #1e293b;
      flex-shrink: 0;
    `;

    const endHosts = Array.from(this.engine.nodes.values()).filter(n => !this.isRackDevice(n));
    const rackEquip = Array.from(this.engine.nodes.values()).filter(n => this.isRackDevice(n));

    topBar.innerHTML = `
      <div>
        <h3 style="color:#f8fafc;font-size:13.5px;margin:0;font-weight:700;letter-spacing:0.5px">
          🏢 PLANO DE PLANTA ARQUITECTÓNICO - OFICINA CORPORATIVA (180 m²)
        </h3>
        <span style="font-size:10.5px;color:#94a3b8">
          Distribución de puestos de trabajo, tomas de red RJ45 y canalizaciones al cuarto MDF
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <button id="btn-floor-open-rack" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:6px 14px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px">
          <span>🗄️</span> <span>Gabinete de Racks MDF (${rackEquip.length} Equipos)</span>
        </button>
        <button id="btn-floor-add-pc" style="background:#1e293b;border:1px solid #334155;color:#f8fafc;border-radius:4px;padding:6px 12px;font-size:11px;cursor:pointer">
          ➕ Agregar PC
        </button>
        <button id="btn-floor-add-laptop" style="background:#1e293b;border:1px solid #334155;color:#f8fafc;border-radius:4px;padding:6px 12px;font-size:11px;cursor:pointer">
          ➕ Laptop
        </button>
        <button id="btn-floor-add-printer" style="background:#1e293b;border:1px solid #334155;color:#f8fafc;border-radius:4px;padding:6px 12px;font-size:11px;cursor:pointer">
          ➕ Impresora
        </button>
      </div>
    `;

    topBar.querySelector('#btn-floor-open-rack')?.addEventListener('click', () => {
      document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-phys-rack')?.classList.add('active');
      this.setMode('rack');
    });

    topBar.querySelector('#btn-floor-add-pc')?.addEventListener('click', () => {
      if (window.app?.addNode) {
        window.app.addNode('pc', 400, 300);
        this.render();
      }
    });

    topBar.querySelector('#btn-floor-add-laptop')?.addEventListener('click', () => {
      if (window.app?.addNode) {
        window.app.addNode('laptop', 420, 320);
        this.render();
      }
    });

    topBar.querySelector('#btn-floor-add-printer')?.addEventListener('click', () => {
      if (window.app?.addNode) {
        window.app.addNode('printer', 450, 350);
        this.render();
      }
    });

    floor.appendChild(topBar);

    // 2. Blueprint Architectural Grid Area (4 Rooms Layout)
    const blueprintBody = document.createElement('div');
    blueprintBody.style.cssText = `
      flex: 1;
      padding: 16px;
      display: grid;
      grid-template-columns: 320px 1fr;
      grid-template-rows: 280px 1fr;
      gap: 16px;
      background: radial-gradient(circle at 50% 50%, #0d1527 0%, #060911 100%);
      position: relative;
      overflow-y: auto;
    `;

    // Dynamic Room Definitions generated directly from the Logical Canvas
    const rooms = [
      {
        id: 'room-datacenter',
        title: 'SALA DE TELECOMUNICACIONES (MDF)',
        subtitle: 'Armario de cableado principal y Rack 42U',
        isDatacenter: true
      }
    ];

    const assignedHostIds = new Set();
    const switchNodes = Array.from(this.engine.nodes.values()).filter(n => this.engine.isSwitchNode?.(n));

    switchNodes.forEach((sw, swIdx) => {
      const domain = this.engine.getL2DomainNodes ? this.engine.getL2DomainNodes(sw.id) : [];
      const deptHosts = domain
        .map(d => d.node)
        .filter(n => n && !this.isRackDevice(n) && !assignedHostIds.has(n.id));
      if (deptHosts.length > 0) {
        const desks = deptHosts.map((h, hIdx) => {
          assignedHostIds.add(h.id);
          const deskId = `desk-${sw.id}-${hIdx}`;
          h.officeDesk = deskId;
          return { id: deskId, label: h.name || `Equipo ${hIdx + 1}` };
        });
        rooms.push({
          id: `room-sw-${swIdx}`,
          title: `DEPARTAMENTO: ${(sw.name || 'Switch').toUpperCase()}`,
          subtitle: `${desks.length} equipo(s) conectado(s) en el lienzo lógico`,
          desks
        });
      }
    });

    const ungroupedHosts = endHosts.filter(h => !assignedHostIds.has(h.id));
    if (ungroupedHosts.length > 0) {
      const desks = ungroupedHosts.map((h, hIdx) => {
        const deskId = `desk-gen-${hIdx}`;
        h.officeDesk = deskId;
        return { id: deskId, label: h.name || `Equipo ${hIdx + 1}` };
      });
      rooms.push({
        id: 'room-general',
        title: 'ÁREA GENERAL DE EQUIPOS',
        subtitle: `${desks.length} dispositivo(s) en el lienzo lógico`,
        desks
      });
    } else if (rooms.length === 1) {
      rooms.push({
        id: 'room-empty',
        title: 'ÁREA DE TRABAJO (LIENZO VACÍO)',
        subtitle: 'Agrega PCs, Laptops, Smart TVs o Cámaras en la vista Lógica para verlos aquí',
        desks: []
      });
    }

    // Collect all desks across rooms for automatic placement
    const allDesks = [];
    rooms.forEach(r => {
      if (r.desks) {
        r.desks.forEach(d => allDesks.push({ ...d, roomId: r.id }));
      }
    });

    // Map end-host devices to desks
    const deskDeviceMap = new Map();
    endHosts.forEach((dev, idx) => {
      const assignedDesk = dev.officeDesk || (allDesks[idx] ? allDesks[idx].id : `desk-extra-${idx}`);
      dev.officeDesk = assignedDesk;
      deskDeviceMap.set(assignedDesk, dev);
    });

    // Render Rooms
    rooms.forEach(room => {
      const roomCard = document.createElement('div');
      roomCard.id = room.id;
      roomCard.style.cssText = `
        grid-area: ${room.gridPos};
        background: #0b111e;
        border: 2px solid #24344d;
        border-radius: 8px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        box-shadow: 0 8px 24px rgba(0,0,0,0.6);
        position: relative;
      `;

      // Room Header
      const rHeader = document.createElement('div');
      rHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:6px;margin-bottom:10px';
      rHeader.innerHTML = `
        <div>
          <strong style="color:#f8fafc;font-size:11.5px;letter-spacing:0.5px">${room.title}</strong>
          <span style="font-size:9.5px;color:#94a3b8;display:block">${room.subtitle}</span>
        </div>
        ${room.hasWifiAP ? `
          <span style="background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid rgba(56,189,248,0.4);border-radius:4px;padding:2px 6px;font-size:10px;font-weight:700">
            📡 Wi-Fi 5GHz
          </span>
        ` : ''}
      `;
      roomCard.appendChild(rHeader);

      // Datacenter special view
      if (room.isDatacenter) {
        const dcContent = document.createElement('div');
        dcContent.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#060a12;border:1px solid #1e293b;border-radius:6px;padding:12px;text-align:center';
        dcContent.innerHTML = `
          <div style="font-size:38px;margin-bottom:6px">🗄️</div>
          <strong style="color:#f8fafc;font-size:12px;margin-bottom:2px">GABINETE 19" PRINCIPAL (MDF)</strong>
          <span style="color:#4ade80;font-size:10.5px;margin-bottom:8px">● ${rackEquip.length} Equipos Conectados</span>
          <p style="font-size:10px;color:#64748b;margin:0 0 10px 0;max-width:240px">
            Punto de consolidación de todas las canaletas y cables estructurados UTP Cat 6A de la planta.
          </p>
          <button id="btn-dc-jump-rack" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer">
            Ver Gabinete Completo (42U)
          </button>
        `;
        dcContent.querySelector('#btn-dc-jump-rack')?.addEventListener('click', () => {
          document.querySelectorAll('#physical-view .segmented-btn').forEach(b => b.classList.remove('active'));
          document.getElementById('btn-phys-rack')?.classList.add('active');
          this.setMode('rack');
        });
        roomCard.appendChild(dcContent);
      } else {
        // Desks Grid
        const desksGrid = document.createElement('div');
        desksGrid.style.cssText = `
          flex: 1;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 10px;
          overflow-y: auto;
        `;

        room.desks.forEach(desk => {
          const dev = deskDeviceMap.get(desk.id);

          const deskEl = document.createElement('div');
          deskEl.className = 'floorplan-desk';
          deskEl.dataset.deskId = desk.id;

          // Drag and drop target
          deskEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            deskEl.style.borderColor = '#38bdf8';
            deskEl.style.background = '#1e293b';
          });
          deskEl.addEventListener('dragleave', () => {
            deskEl.style.borderColor = '#334155';
            deskEl.style.background = '#111827';
          });
          deskEl.addEventListener('drop', (e) => {
            e.preventDefault();
            deskEl.style.borderColor = '#334155';
            deskEl.style.background = '#111827';
            const devId = e.dataTransfer.getData('text/plain');
            const draggedDev = this.engine.nodes.get(devId);
            if (draggedDev) {
              // Swap or move
              if (dev) dev.officeDesk = draggedDev.officeDesk;
              draggedDev.officeDesk = desk.id;
              this.render();
              window.app?._showToast(`🖥️ ${draggedDev.name} movido a ${desk.label}`, 'info');
            }
          });

          // Desk Header
          const deskHeader = document.createElement('div');
          deskHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:center';
          deskHeader.innerHTML = `
            <span style="font-size:10px;font-weight:700;color:#94a3b8">${desk.label}</span>
            <span style="font-size:9px;color:#38bdf8;font-family:monospace">RJ45-P${desk.id.slice(-1)}</span>
          `;
          deskEl.appendChild(deskHeader);

          if (dev) {
            // Mounted Computer Card
            const card = document.createElement('div');
            card.className = 'floorplan-dev-card';
            card.draggable = true;
            card.addEventListener('dragstart', (e) => {
              e.dataTransfer.setData('text/plain', dev.id);
            });

            const nType = (dev.type || dev.deviceType || '').toLowerCase();
            const devIcon = nType.includes('laptop') ? '💻' : (nType.includes('printer') ? '🖨️' : '🖥️');
            const primaryIface = Object.values(dev.interfaces)[0] || {};
            const isConn = Boolean(primaryIface.connectedTo);
            const peerDev = isConn ? this.engine.nodes.get(primaryIface.connectedTo.nodeId) : null;

            card.innerHTML = `
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                <span style="font-size:20px">${devIcon}</span>
                <div style="flex:1">
                  <strong style="font-size:11.5px;color:#f8fafc;display:block">${dev.name}</strong>
                  <span style="font-size:10px;color:#38bdf8;font-family:monospace">${primaryIface.ip || 'Sin IP (DHCP)'}</span>
                </div>
                <button class="floor-pwr-btn" style="background:${dev.powerOn ? '#22c55e' : '#ef4444'};border:none;border-radius:50%;width:12px;height:12px;box-shadow:0 0 6px ${dev.powerOn ? '#22c55e' : '#ef4444'};cursor:pointer" title="Alternar encendido"></button>
              </div>

              <div style="font-size:9.5px;color:#94a3b8;border-top:1px solid #334155;padding-top:4px;display:flex;justify-content:space-between">
                <span>Enlace:</span>
                <strong style="color:${isConn && dev.powerOn ? '#4ade80' : '#ef4444'}">
                  ${isConn ? (peerDev?.name ? `↔ ${peerDev.name}` : 'Conectado') : 'Desconectado'}
                </strong>
              </div>
            `;

            card.querySelector('.floor-pwr-btn')?.addEventListener('click', (e) => {
              e.stopPropagation();
              if (window.app?.toggleNodePower) {
                window.app.toggleNodePower(dev);
                this.render();
              }
            });

            card.addEventListener('dblclick', () => {
              if (window.app) window.app.openDeviceDialog(dev);
            });

            deskEl.appendChild(card);
          } else {
            // Empty Desk Socket
            const emptySlot = document.createElement('div');
            emptySlot.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px 6px;border:1px dashed #334155;border-radius:4px;color:#64748b;font-size:10.5px;text-align:center';
            emptySlot.innerHTML = `
              <span style="font-size:16px;margin-bottom:4px;opacity:0.6">🪑</span>
              <span>Puesto Vacante</span>
              <span style="font-size:9px;color:#475569">Arrastra una computadora aquí</span>
            `;
            deskEl.appendChild(emptySlot);
          }

          desksGrid.appendChild(deskEl);
        });

        roomCard.appendChild(desksGrid);
      }

      blueprintBody.appendChild(roomCard);
    });

    floor.appendChild(blueprintBody);
    this.container.appendChild(floor);
  }

  // =========================================================================
  // INTERACTIVE 3D 19" 42U RACK CABINET VIEWER WITH 360° ORBIT & GLASS DOOR
  // =========================================================================
  update2DDeviceState(node) {
    if (!node || !this.container) return;
    const chassis = this.container.querySelector(`.rack-chassis[data-node-id="${node.id}"]`);
    if (!chassis) return;
    const powerBtn = chassis.querySelector('.rack-power-btn');
    if (!powerBtn) return;
    const isBooting = (node.bootState === 'booting') || Boolean(node.booting);
    const isPowerOn = Boolean(node.powerOn) && !isBooting;
    const pwrColor = isBooting ? '#f59e0b' : (isPowerOn ? '#22c55e' : '#ef4444');
    const pwrTextColor = isBooting ? '#fcd34d' : (isPowerOn ? '#4ade80' : '#fca5a5');
    const pwrBg = isBooting ? 'rgba(245, 158, 11, 0.15)' : (isPowerOn ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)');
    const pwrLabel = isBooting ? (node.bootDots || 'ENCENDIENDO...') : (isPowerOn ? 'PWR ON' : 'OFF');
    powerBtn.className = `rack-power-btn ${isBooting ? 'booting' : (isPowerOn ? 'on' : 'off')}`;
    powerBtn.style.background = pwrBg;
    powerBtn.style.borderColor = pwrColor;
    powerBtn.style.color = pwrTextColor;
    powerBtn.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:${pwrColor};box-shadow:0 0 6px ${pwrColor}"></span><span>${pwrLabel}</span>`;
  }

  renderRackCabinet3D() {
    if (this._rack3dAnimId) {
      cancelAnimationFrame(this._rack3dAnimId);
      this._rack3dAnimId = null;
    }
    if (this._rack3dRenderer) {
      try { this._rack3dRenderer.forceContextLoss?.(); } catch (_) { }
      try { this._rack3dRenderer.dispose?.(); } catch (_) { }
      this._rack3dRenderer = null;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'rack-3d-wrapper';
    wrapper.style.cssText = `
      display: flex;
      flex-direction: column;
      height: 100%;
      width: 100%;
      background: radial-gradient(circle at 50% 25%, #1e293b 0%, #060911 100%);
      position: relative;
      overflow: hidden;
      user-select: none;
    `;

    const rackNodes = Array.from(this.engine.nodes.values()).filter(n => this.isRackDevice(n));

    // 1. Top 3D Control & Telemetry Bar (Theme-adaptive for Dark & Light modes)
    const topBar = document.createElement('div');
    topBar.className = 'rack-3d-topbar';
    topBar.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 18px;
      background: var(--blender-dark-850, rgba(15, 23, 42, 0.92));
      border-bottom: 1px solid var(--blender-border, #334155);
      z-index: 50;
      flex-wrap: wrap;
      gap: 8px;
    `;

    topBar.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <button id="btn-toggle-door-3d" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(234,118,0,0.35)">
          <span>🚪</span> <span id="door-btn-label">Abrir / Ocultar Puerta</span>
        </button>
        <button id="btn-zoom-in-3d" style="background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);border:1px solid var(--blender-border,#475569);border-radius:4px;padding:5px 10px;font-size:11px;font-weight:600;cursor:pointer">🔍 + Acercar</button>
        <button id="btn-zoom-out-3d" style="background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);border:1px solid var(--blender-border,#475569);border-radius:4px;padding:5px 10px;font-size:11px;font-weight:600;cursor:pointer">🔍 - Alejar</button>
        <button id="btn-reset-cam-3d" style="background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);border:1px solid var(--blender-border,#475569);border-radius:4px;padding:5px 12px;font-size:11px;font-weight:600;cursor:pointer">
          🔄 Restablecer 3D
        </button>
        <span style="font-size:11px;color:var(--text-secondary,#cbd5e1);background:var(--blender-dark-800,rgba(255,255,255,0.05));padding:4px 10px;border-radius:4px;border:1px solid var(--blender-border,rgba(255,255,255,0.1))">
          🖱️ Clic izq: Mover plano • Clic der: Rotar 360° • Rueda: Zoom
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:14px;font-size:11px;font-family:monospace">
        <span style="color:#16a34a;display:flex;align-items:center;gap:4px">
          <span style="width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block;box-shadow:0 0 6px #22c55e"></span>
          PDU 220V: <strong>1,420W</strong>
        </span>
        <span style="color:#0284c7">🌡️ Temp: <strong>21.2 °C</strong></span>
        <span style="color:var(--text-primary,#cbd5e1)">🗄️ Equipos: <strong>${rackNodes.length} en Rack</strong></span>
      </div>
    `;
    wrapper.appendChild(topBar);

    // 2. Full-bleed 3D Blender GLB Viewport (no side list)
    const viewport = document.createElement('div');
    viewport.className = 'rack-3d-viewport';
    viewport.style.cssText = 'flex:1;position:relative;overflow:hidden;width:100%;height:100%;';

    const loadingBadge = document.createElement('div');
    loadingBadge.style.cssText = 'position:absolute;top:14px;left:14px;z-index:20;background:rgba(15,23,42,0.85);color:#38bdf8;border:1px solid rgba(56,189,248,0.35);padding:6px 12px;border-radius:6px;font-size:11px;font-family:monospace;';
    loadingBadge.textContent = '⏳ Cargando Gabinete 3D Blender (rack_19in_42u_cabinet.glb)...';
    viewport.appendChild(loadingBadge);

    wrapper.appendChild(viewport);
    this.container.appendChild(wrapper);

    // 3. Initialize Three.js WebGL Scene with Blender GLB Model
    const initThreeScene = () => {
      const THREE = window.THREE;
      const GLTFLoader = window.THREE_GLTFLoader;
      const OrbitControls = window.THREE_OrbitControls;
      if (!THREE || !GLTFLoader || !OrbitControls) {
        loadingBadge.textContent = '⚠️ Visor 3D WebGL no disponible en este entorno.';
        return;
      }

      const width = viewport.clientWidth || 720;
      const height = viewport.clientHeight || 600;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x090d16);

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 100);
      camera.position.set(0, 1.0, 1.15);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this._rack3dRenderer = renderer;
      renderer.localClippingEnabled = true;
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      viewport.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enableZoom = true;
      controls.zoomToCursor = true;
      controls.zoomSpeed = 1.25;
      controls.minDistance = 0.18;
      controls.maxDistance = 2.6;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.minPolarAngle = Math.PI * 0.12;
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE
      };
      controls.target.set(0, 1.0, 0);
      controls.update();

      scene.add(new THREE.AmbientLight(0xffffff, 1.25));
      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
      scene.add(hemi);
      const dir1 = new THREE.DirectionalLight(0xffffff, 1.9);
      dir1.position.set(4, 7, 5);
      scene.add(dir1);
      const dir2 = new THREE.DirectionalLight(0x38bdf8, 0.95);
      dir2.position.set(-4, 3, -4);
      scene.add(dir2);

      let doorMeshes = [];
      let doorOpen = false;
      let defaultCamPos = new THREE.Vector3(0, 1.0, 1.15);
      let defaultTarget = new THREE.Vector3(0, 1.0, 0);

      const onGlbReady = (gltfScene) => {
        const makeNormalizedCabinet = (offsetX = 0) => {
          const cab = gltfScene.clone(true);
          const box = new THREE.Box3().setFromObject(cab);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.4 / maxDim;
          cab.scale.setScalar(scale);
          cab.position.set(-center.x * scale + offsetX, -box.min.y * scale, -center.z * scale);
          cab.updateMatrixWorld(true);
          cab.traverse(obj => {
            if (obj.isMesh && obj.name) {
              const n = obj.name.toLowerCase();
              if (n.includes('door') || n.includes('puerta') || n.includes('glass') || n.includes('cristal')) {
                doorMeshes.push(obj);
              }
            }
          });
          scene.add(cab);
          return cab;
        };

        // Create primary cabinet and measure exact EIA inner rail bounds
        const primaryCab = makeNormalizedCabinet(0);
        const fitBox = new THREE.Box3();
        let railLBox = null;
        let railRBox = null;
        primaryCab.traverse(obj => {
          if (!obj.isMesh) return;
          const n = (obj.name || '').toLowerCase();
          if (n === 'eia_rail_front_l') railLBox = new THREE.Box3().setFromObject(obj);
          if (n === 'eia_rail_front_r') railRBox = new THREE.Box3().setFromObject(obj);
          if (n.includes('floor') || n.includes('ground') || n.includes('plane')) return;
          const tb = new THREE.Box3().setFromObject(obj);
          const ts = tb.getSize(new THREE.Vector3());
          if (ts.y < ts.x * 0.15 && Math.max(ts.x, ts.z) > 1.2) return;
          fitBox.union(tb);
        });
        if (fitBox.isEmpty()) fitBox.setFromObject(primaryCab);
        const fitSize = fitBox.getSize(new THREE.Vector3());
        const fitCenter = fitBox.getCenter(new THREE.Vector3());

        // Exact inner width between EIA_Rail_Front_L and EIA_Rail_Front_R so ZERO ears stick out
        const exactInnerW = (railLBox && railRBox)
          ? Math.max(0.14, (railRBox.min.x - railLBox.max.x) * 0.96)
          : Math.max(0.14, fitSize.x * 0.36);
        const exactInnerD = Math.max(0.14, fitSize.z * 0.48);
        const usableTopY = railLBox ? (railLBox.max.y - 0.015) : (fitBox.max.y - fitSize.y * 0.04);
        const usableBottomY = railLBox ? (railLBox.min.y + 0.04) : (fitBox.min.y + fitSize.y * 0.08);
        const cabinetSpacing = fitSize.x * 1.12;

        // Partition devices across cabinets automatically if they overflow 1 cabinet
        const rackAssignments = [];
        let cabIdx = 0;
        let cursorY = usableTopY;
        rackNodes.forEach(node => {
          const nType = (node.type || node.deviceType || node.category || '').toLowerCase();
          const isSwitch = (node.category === 'switches') || nType.includes('switch');
          const unitH = isSwitch ? Math.max(0.036, fitSize.y * 0.032) : Math.max(0.054, fitSize.y * 0.048);
          if (cursorY - unitH < usableBottomY) {
            cabIdx++;
            cursorY = usableTopY;
          }
          rackAssignments.push({ node, cabIdx, slotY: cursorY - unitH / 2, unitH });
          cursorY -= (unitH + 0.008);
        });

        const totalCabs = Math.max(1, cabIdx + 1);
        for (let c = 1; c < totalCabs; c++) {
          makeNormalizedCabinet(c * cabinetSpacing);
        }

        // Clean compact studio base directly beneath the cabinet(s) (no giant distracting grid)
        const baseW = totalCabs * cabinetSpacing + 0.45;
        const baseD = fitSize.z + 0.55;
        const studioBase = new THREE.Mesh(
          new THREE.BoxGeometry(baseW, 0.018, baseD),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.2 })
        );
        studioBase.position.set(((totalCabs - 1) * cabinetSpacing) / 2, fitBox.min.y - 0.01, fitCenter.z);
        scene.add(studioBase);

        // Clipping plane at the top of the rack cabinet so UP cables never protrude above the roof
        const rackTopClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), fitBox.max.y - 0.02);

        // Mount ALL real Blender 3D Device Models + UP Cables (external) + Inter-Device Cables (internal)
        const unitMeshes = [];
        const rackNodeIds = new Set(rackAssignments.map(a => a.node.id));
        const rackPortWorldMap = new Map();
        const allLinks = Array.isArray(this.engine?.links)
          ? this.engine.links
          : Array.from(this.engine?.links?.values?.() || []);

        const mountAllRackDevices = async () => {
          await Promise.all(rackAssignments.map(async ({ node, cabIdx: cIdx, slotY, unitH }) => {
            const unitGroup = new THREE.Group();
            unitGroup.position.set(fitCenter.x + cIdx * cabinetSpacing, slotY, fitCenter.z);
            unitGroup.userData.node = node;

            const glbFile = window.Model3DManager?.resolveGlbForNode?.(node);
            const devScene = glbFile ? await window.Model3DManager.getGlbAsync(glbFile) : null;

            if (devScene) {
              const devRoot = new THREE.Group();
              const devClone = devScene.clone(true);
              devRoot.add(devClone);
              devRoot.updateMatrixWorld(true);
              const rawBounds = new THREE.Box3().setFromObject(devRoot);
              if (window.Model3DManager?.attachInstalledModulesToModel) {
                await window.Model3DManager.attachInstalledModulesToModel(devRoot, rawBounds, node);
              }

              // IMPORTANT: Measure ONLY the device + installed modules BEFORE adding cables
              // so tall UP cables never crush uniformScale of lower devices in the rack!
              devRoot.updateMatrixWorld(true);
              const db = new THREE.Box3().setFromObject(devRoot);
              const ds = db.getSize(new THREE.Vector3());
              const devCenter = db.getCenter(new THREE.Vector3());
              const uniformScale = Math.min(
                exactInnerW / (ds.x || 1),
                unitH / (ds.y || 1),
                exactInnerD / (ds.z || 1)
              );

              // Identify links whose peer is ALSO in the rack (routed directly between rack devices)
              const skipPortNames = new Set();
              const outPortPositions = new Map();
              Object.entries(node.interfaces || {}).forEach(([pName, ifc]) => {
                if (ifc?.connectedTo?.nodeId && rackNodeIds.has(ifc.connectedTo.nodeId)) {
                  skipPortNames.add(pName);
                }
              });

              if (window.Model3DManager?.attachConnectedCablesToModel) {
                const targetRoofWorldY = fitBox.max.y - 0.025;
                const rackTopLocalY = devCenter.y + (targetRoofWorldY - slotY) / (uniformScale || 1);
                await window.Model3DManager.attachConnectedCablesToModel(
                  devRoot,
                  rawBounds,
                  node,
                  this.engine,
                  'up',
                  null,
                  rackTopLocalY,
                  { skipGlbCables: true, outPortPositions, clipPlane: rackTopClipPlane }
                );
              }

              // Apply pre-computed device scale & centering (ignoring cable extents)
              devRoot.scale.setScalar(uniformScale);
              devRoot.position.set(
                -devCenter.x * uniformScale,
                -devCenter.y * uniformScale,
                -devCenter.z * uniformScale
              );
              devRoot.traverse(o => { if (o.isMesh) o.userData.node = node; });
              unitGroup.add(devRoot);
              scene.add(unitGroup);
              unitGroup.updateMatrixWorld(true);

              // Record exact world coordinates of every port for inter-device rack patch cables
              outPortPositions.forEach((info, pName) => {
                const worldPt = devRoot.localToWorld(info.pos.clone());
                rackPortWorldMap.set(`${node.id}|${pName}`, {
                  pos: worldPt,
                  isRear: info.isRear,
                  isSerial: info.isSerial,
                  cabIdx: cIdx
                });
              });
            } else {
              const fallbackMesh = new THREE.Mesh(
                new THREE.BoxGeometry(exactInnerW, unitH, exactInnerD),
                new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
              );
              fallbackMesh.userData.node = node;
              unitGroup.add(fallbackMesh);
              scene.add(unitGroup);
            }

            unitMeshes.push(unitGroup);
          }));

          // Shared material cache by color for high FPS in Rack 3D
          const sharedCableMats = new Map();
          const getCableMat = (hex) => {
            if (!sharedCableMats.has(hex)) {
              sharedCableMats.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.15 }));
            }
            return sharedCableMats.get(hex);
          };

          // Helper to mount an authentic Blender GLB plug head scaled 1:1 with Physical 3D proportions!
          const rj45PlugTemplate = window.Model3DManager ? await window.Model3DManager.getGlbAsync('CABLE_STRAIGHT_DOWN.glb') : null;
          const serialPlugTemplate = window.Model3DManager ? await window.Model3DManager.getGlbAsync('CABLE_SERIAL_DTE_DOWN.glb') : null;
          const attachRealRackPlug = (worldPos, isRear, isSerial, tintHex) => {
            const tpl = isSerial ? serialPlugTemplate : rj45PlugTemplate;
            if (!tpl) return;
            const plug = tpl.clone(true);
            const tintMat = tintHex ? getCableMat(tintHex) : null;
            plug.traverse(o => {
              if (o.isMesh && /Cable_Tail/i.test(o.name || '')) {
                o.visible = false;
              } else if (o.isMesh && tintMat && /BootHood|SnagHood|SR_/i.test(o.name || '')) {
                o.material = tintMat;
              }
            });
            if (isRear) plug.rotation.y = Math.PI;
            plug.updateMatrixWorld(true);
            const pb = new THREE.Box3();
            plug.traverse(o => {
              if (o.isMesh && o.visible) pb.expandByObject(o);
            });
            if (pb.isEmpty()) return;
            const ps = pb.getSize(new THREE.Vector3());
            // Exact 1:1 ratio with Physical 3D (relative to device width inside rack)
            const targetW = exactInnerW * (isSerial ? 0.036 : 0.023);
            const sc = targetW / (Math.max(ps.x, 0.001));
            plug.scale.setScalar(sc);
            plug.updateMatrixWorld(true);
            const nb = new THREE.Box3();
            plug.traverse(o => {
              if (o.isMesh && o.visible) nb.expandByObject(o);
            });
            const nc = nb.getCenter(new THREE.Vector3());
            const ns = nb.getSize(new THREE.Vector3());
            const zDir = isRear ? -1 : 1;
            plug.position.set(
              worldPos.x - nc.x,
              worldPos.y - nc.y,
              worldPos.z + zDir * (ns.z * 0.42) - nc.z
            );
            scene.add(plug);
          };

          // Draw real 3D patch cables between devices mounted inside the rack (Router<->Router Serial, Router<->Switch, etc.)
          const drawnLinks = new Set();
          let interIdx = 0;
          allLinks.forEach(link => {
            if (!link || !rackNodeIds.has(link.srcNodeId) || !rackNodeIds.has(link.dstNodeId)) return;
            const key = [
              `${link.srcNodeId}|${link.srcPort}`,
              `${link.dstNodeId}|${link.dstPort}`
            ].sort().join('<>');
            if (drawnLinks.has(key)) return;
            drawnLinks.add(key);

            const endA = rackPortWorldMap.get(`${link.srcNodeId}|${link.srcPort}`);
            const endB = rackPortWorldMap.get(`${link.dstNodeId}|${link.dstPort}`);
            if (!endA || !endB) return;

            const lane = interIdx++;
            const ct = String(link.cableType || '').toLowerCase();
            const isSerial = endA.isSerial || endB.isSerial || ct.includes('serial');
            let cableColor = 0x2563eb; // Straight UTP blue
            if (isSerial) cableColor = 0xdc2626;
            else if (ct.includes('fiber')) cableColor = 0xf59e0b;
            else if (ct.includes('cross')) cableColor = 0xf97316;
            else if (ct.includes('console')) cableColor = 0x38bdf8;

            const laneZ = 0.022 + (lane % 4) * 0.003;
            const zOffA = endA.isRear ? -laneZ : laneZ;
            const zOffB = endB.isRear ? -laneZ : laneZ;
            const p0 = endA.pos.clone();
            const p1 = p0.clone().add(new THREE.Vector3(0, 0, zOffA));
            const pEnd = endB.pos.clone();
            const pPreEnd = pEnd.clone().add(new THREE.Vector3(0, 0, zOffB));

            // Side cable-management channel strictly OUTSIDE 19" device chassis (> 0.50 * exactInnerW)
            // and strictly INSIDE cabinet outer side walls (< 0.46 * fitSize.x)
            const sideChannelOffset = Math.min(
              fitSize.x * 0.455,
              Math.max(exactInnerW * 0.535, (exactInnerW * 0.50 + fitSize.x * 0.46) * 0.5)
            );
            const pts = [p0, p1];
            if (endA.isRear !== endB.isRear) {
              const cabCenterX = fitCenter.x + endA.cabIdx * cabinetSpacing;
              const useRightSide = ((p0.x + pEnd.x) * 0.5) >= cabCenterX;
              const laneSpread = (lane % 4) * 0.0022;
              const channelX = cabCenterX + (useRightSide ? (sideChannelOffset - laneSpread) : (-sideChannelOffset + laneSpread));
              const midY = (p0.y + pEnd.y) * 0.5;
              pts.push(new THREE.Vector3(channelX, p0.y, p1.z));
              pts.push(new THREE.Vector3(channelX, midY, fitCenter.z));
              pts.push(new THREE.Vector3(channelX, pEnd.y, pPreEnd.z));
            } else {
              // Same side (e.g. Rear<->Rear Serial or Front<->Front Switch): smooth outward arc
              const midX = (p1.x + pPreEnd.x) * 0.5;
              const midY = (p1.y + pPreEnd.y) * 0.5;
              const archZ = (endA.isRear ? Math.min(p1.z, pPreEnd.z) - 0.015 : Math.max(p1.z, pPreEnd.z) + 0.015);
              pts.push(new THREE.Vector3(midX, midY, archZ));
            }
            pts.push(pPreEnd, pEnd);

            const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
            const radius = isSerial ? 0.0012 : 0.00085;
            const tubeGeo = new THREE.TubeGeometry(curve, 16, radius, 5, false);
            scene.add(new THREE.Mesh(tubeGeo, getCableMat(cableColor)));

            // Authentic Blender GLB plug heads at both ends
            attachRealRackPlug(p0, endA.isRear, isSerial, cableColor);
            attachRealRackPlug(pEnd, endB.isRear, isSerial, cableColor);
          });

          // Route external cables (to PCs/Laptops/outside devices) into a neat cylindrical vertical bundle with zip-ties
          const externalByCab = new Map();
          rackAssignments.forEach(({ node, cabIdx: cIdx }) => {
            Object.entries(node.interfaces || {}).forEach(([pName, ifc]) => {
              if (!ifc?.connectedTo || rackNodeIds.has(ifc.connectedTo.nodeId)) return;
              const info = rackPortWorldMap.get(`${node.id}|${pName}`);
              if (!info) return;
              if (!externalByCab.has(cIdx)) externalByCab.set(cIdx, []);
              const link = allLinks.find(l =>
                (l.srcNodeId === node.id && l.srcPort === pName) ||
                (l.dstNodeId === node.id && l.dstPort === pName)
              );
              externalByCab.get(cIdx).push({ info, link, pName });
            });
          });

          const rackRoofY = fitBox.max.y - 0.03;
          const extSideChannelOffset = Math.min(
            fitSize.x * 0.455,
            Math.max(exactInnerW * 0.54, (exactInnerW * 0.50 + fitSize.x * 0.46) * 0.5)
          );
          externalByCab.forEach((items, cIdx) => {
            if (items.length === 0) return;
            const cabCenterX = fitCenter.x + cIdx * cabinetSpacing;
            // Place external green bundle in the left vertical cable manager (OUTSIDE 19" devices, INSIDE cabinet wall)
            const trunkX = cabCenterX - extSideChannelOffset;
            const trunkZ = fitCenter.z;
            let minTrunkY = rackRoofY;

            items.forEach((item, idx) => {
              const { info, link } = item;
              const ct = String(link?.cableType || '').toLowerCase();
              let cableColor = 0x10b981; // Green UTP to PCs/hosts
              if (info.isSerial || ct.includes('serial')) cableColor = 0xdc2626;
              else if (ct.includes('fiber')) cableColor = 0xf59e0b;
              else if (ct.includes('cross')) cableColor = 0xf97316;
              else if (ct.includes('console')) cableColor = 0x38bdf8;

              // Arrange cables tightly in concentric rings inside a cylindrical bundle
              const angle = idx * 2.39996;
              const ringR = items.length === 1 ? 0 : Math.min(0.0036, 0.0012 * Math.sqrt(idx + 1));
              const bx = trunkX + Math.cos(angle) * ringR;
              const bz = trunkZ + Math.sin(angle) * ringR;

              const p0 = info.pos.clone();
              const zOff = info.isRear ? -0.024 : 0.024;
              const p1 = p0.clone().add(new THREE.Vector3(0, 0, zOff));
              // Clear the chassis completely horizontally BEFORE turning back into the vertical bundle
              const pClearSide = new THREE.Vector3(bx, p0.y, p1.z);
              const pJoin = new THREE.Vector3(bx, p0.y + 0.015, bz);
              const pTop = new THREE.Vector3(bx, rackRoofY, bz);
              if (pJoin.y < minTrunkY) minTrunkY = pJoin.y;

              const curve = new THREE.CatmullRomCurve3([p0, p1, pClearSide, pJoin, pTop], false, 'catmullrom', 0.15);
              const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.00085, 5, false);
              scene.add(new THREE.Mesh(tubeGeo, getCableMat(cableColor)));

              // Authentic Blender GLB plug head at the port
              attachRealRackPlug(p0, info.isRear, info.isSerial, cableColor);
            });

            // Add black zip-tie bands (precintos) along the cylindrical cable bundle
            const tieRadius = Math.max(0.0028, Math.min(0.0058, 0.0022 + Math.sqrt(items.length) * 0.0010));
            const tieGeo = new THREE.TorusGeometry(tieRadius, 0.0009, 8, 20);
            const tieMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.2 });
            for (let ty = minTrunkY + 0.04; ty < rackRoofY - 0.03; ty += 0.14) {
              const tie = new THREE.Mesh(tieGeo, tieMat);
              tie.rotation.x = Math.PI / 2;
              tie.position.set(trunkX, ty, trunkZ);
              scene.add(tie);
            }
          });
        };
        mountAllRackDevices();

        this.update3DDeviceState = () => { };

        const raycaster = new THREE.Raycaster();
        const mouseVec = new THREE.Vector2();
        renderer.domElement.addEventListener('dblclick', (ev) => {
          const rect = renderer.domElement.getBoundingClientRect();
          mouseVec.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          mouseVec.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(mouseVec, camera);
          const hits = raycaster.intersectObjects(unitMeshes, true);
          const hitNode = hits.find(h => h.object?.userData?.node)?.object?.userData?.node;
          if (hitNode) {
            if (window.app?.openDeviceDialog) window.app.openDeviceDialog(hitNode);
            else window.app?.deviceDialog?.openWindow?.(hitNode);
          }
        });

        const groupCenterX = fitCenter.x + ((totalCabs - 1) * cabinetSpacing) / 2;
        defaultTarget.set(groupCenterX, fitCenter.y, fitCenter.z);
        defaultCamPos.set(groupCenterX, fitCenter.y + 0.04, fitCenter.z + 1.08 + (totalCabs - 1) * 0.45);
        controls.maxDistance = 1.9 + (totalCabs - 1) * 0.9;
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();
        loadingBadge.style.display = 'none';
      };

      if (window.__cachedRackGlbScene) {
        onGlbReady(window.__cachedRackGlbScene);
      } else {
        const loader = new GLTFLoader();
        loader.load(
          'assets/models/rack_19in_42u_cabinet.glb',
          (gltf) => {
            window.__cachedRackGlbScene = gltf.scene;
            onGlbReady(gltf.scene);
          },
          undefined,
          (err) => {
            console.error('Error loading GLB:', err);
            loadingBadge.textContent = '❌ No se pudo cargar rack_19in_42u_cabinet.glb';
          }
        );
      }

      topBar.querySelector('#btn-toggle-door-3d')?.addEventListener('click', () => {
        doorOpen = !doorOpen;
        doorMeshes.forEach(m => { m.visible = !doorOpen; });
        const lbl = topBar.querySelector('#door-btn-label');
        if (lbl) lbl.textContent = doorOpen ? 'Cerrar / Mostrar Puerta' : 'Abrir / Ocultar Puerta';
      });

      topBar.querySelector('#btn-zoom-in-3d')?.addEventListener('click', () => {
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        dir.multiplyScalar(0.8);
        if (dir.length() >= controls.minDistance) {
          camera.position.copy(controls.target).add(dir);
          controls.update();
        }
      });

      topBar.querySelector('#btn-zoom-out-3d')?.addEventListener('click', () => {
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        dir.multiplyScalar(1.25);
        if (dir.length() <= controls.maxDistance) {
          camera.position.copy(controls.target).add(dir);
          controls.update();
        }
      });

      topBar.querySelector('#btn-reset-cam-3d')?.addEventListener('click', () => {
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();
      });

      const onResize = () => {
        if (!viewport.isConnected) return;
        const w = viewport.clientWidth || 720;
        const h = viewport.clientHeight || 600;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const animate = () => {
        if (!viewport.isConnected) {
          try { renderer.forceContextLoss?.(); } catch (_) { }
          try { renderer.dispose?.(); } catch (_) { }
          if (this._rack3dRenderer === renderer) this._rack3dRenderer = null;
          window.removeEventListener('resize', onResize);
          return;
        }
        this._rack3dAnimId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();
    };

    if (window.THREE && window.THREE_GLTFLoader && window.THREE_OrbitControls) {
      initThreeScene();
    } else {
      window.addEventListener('three-ready', initThreeScene, { once: true });
    }
  }
}

window.PhysicalViewRenderer = PhysicalViewRenderer;
