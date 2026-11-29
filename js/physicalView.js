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
      z-index: 999999;
      background: #0f172a;
      border: 2px solid #ea7600;
      border-radius: 8px;
      padding: 14px 16px;
      box-shadow: 0 16px 45px rgba(0, 0, 0, 0.95);
      width: 340px;
      color: #f8fafc;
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
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:8px;margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:18px">🔌</span>
          <div>
            <strong style="color:#f8fafc;font-size:12px;display:block">${node.name}</strong>
            <span style="color:#38bdf8;font-size:11px;font-family:monospace">${ifaceName}</span>
          </div>
        </div>
        <button id="btn-close-port-popover" style="background:#1e293b;border:1px solid #475569;color:#94a3b8;border-radius:3px;width:22px;height:22px;cursor:pointer;font-weight:bold;line-height:1">&times;</button>
      </div>

      <div style="background:#090d16;border:1px solid #1e293b;border-radius:6px;padding:10px;margin-bottom:12px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between">
          <span style="color:#94a3b8">Estado físico:</span>
          <span style="color:${isConnected && node.powerOn ? '#4ade80' : '#ef4444'};font-weight:700">
            ${isConnected && node.powerOn ? '● CONECTADO (LINK UP)' : (isConnected ? '○ APAGADO' : '○ LIBRE / SIN CABLE')}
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

    // Populate target ports dropdown
    if (isConnected) {
      const select = popover.querySelector('#sel-target-port');
      if (select) {
        select.innerHTML = '';
        this.engine.nodes.forEach(targetDev => {
          Object.values(targetDev.interfaces).forEach(targetIface => {
            if (!targetIface.connectedTo && !(targetDev.id === node.id && targetIface.name === ifaceName)) {
              const opt = document.createElement('option');
              opt.value = `${targetDev.id}|${targetIface.name}`;
              opt.innerText = `${targetDev.name} - ${targetIface.name}`;
              select.appendChild(opt);
            }
          });
        });
        if (select.children.length === 0) {
          const opt = document.createElement('option');
          opt.innerText = 'No hay puertos libres en la red';
          select.appendChild(opt);
          const repatchBtn = popover.querySelector('#btn-port-repatch');
          if (repatchBtn) repatchBtn.disabled = true;
        }
      }
    }

    // Event listeners
    popover.querySelector('#btn-close-port-popover')?.addEventListener('click', () => popover.remove());

    popover.querySelector('#btn-port-disconnect')?.addEventListener('click', () => {
      this.engine.disconnectLink(node.id, ifaceName);
      window.app?.saveUndoSnapshot?.();
      window.app?._showToast(`✂️ Cable desconectado del puerto ${node.name} ${ifaceName}`, 'warning');
      popover.remove();
      this.render();
      window.app?.canvasRenderer?.render?.();
    });

    popover.querySelector('#btn-port-repatch')?.addEventListener('click', () => {
      const select = popover.querySelector('#sel-target-port');
      if (!select || !select.value || !select.value.includes('|')) return;
      const [targetDevId, targetPortName] = select.value.split('|');
      const peer = { ...iface.connectedTo };
      const cableType = link?.cableType || 'straight';

      this.engine.disconnectLink(node.id, ifaceName);
      this.engine.connectPorts(targetDevId, targetPortName, peer.nodeId, peer.portName, cableType);
      window.app?.saveUndoSnapshot?.();
      const targetDev = this.engine.nodes.get(targetDevId);
      window.app?._showToast(`🔄 Cable parcheado exitosamente a ${targetDev?.name || ''} ${targetPortName}`, 'success');
      popover.remove();
      this.render();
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
        chassis.style.minHeight = (isRouter || isServer) ? '62px' : '52px';
        chassis.style.height = (isRouter || isServer) ? '62px' : '52px';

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

        const powerBtn = document.createElement('button');
        powerBtn.className = `rack-power-btn ${node.powerOn ? 'on' : 'off'}`;
        powerBtn.title = 'Alternar alimentación del equipo (Power Switch)';
        powerBtn.style.cssText = `
          display: flex;
          align-items: center;
          gap: 5px;
          background: ${node.powerOn ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)'};
          border: 1px solid ${node.powerOn ? '#22c55e' : '#ef4444'};
          color: ${node.powerOn ? '#4ade80' : '#fca5a5'};
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
        `;
        powerBtn.innerHTML = `
          <span style="width:6px;height:6px;border-radius:50%;background:${node.powerOn ? '#22c55e' : '#ef4444'};box-shadow:0 0 6px ${node.powerOn ? '#22c55e' : '#ef4444'}"></span>
          <span>${node.powerOn ? 'PWR ON' : 'OFF'}</span>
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
    container.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:nowrap;overflow-x:auto;max-width:700px;padding:2px 4px;';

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

    // 4. UNUSED EXPANSION SLOTS (Blank Plates)
    if (node.slots && Array.isArray(node.slots)) {
      const emptySlots = node.slots.filter(s => !s.module);
      if (emptySlots.length > 0 && (isRouter || isSwitch)) {
        const blank = document.createElement('div');
        blank.className = 'rack-blank-slot';
        blank.title = `Ranura de Expansión Vacía (${emptySlots[0].name}). Doble clic en el chasis para instalar módulos HWIC/WIC/SFP.`;
        blank.innerHTML = `<span>⊘ ${emptySlots[0].name.replace('Slot', 'SLOT')}</span>`;
        blank.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.app) window.app.openDeviceDialog(node);
        });
        container.appendChild(blank);
      }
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

    // Room Definitions
    const rooms = [
      {
        id: 'room-datacenter',
        title: 'SALA DE TELECOMUNICACIONES (MDF)',
        subtitle: 'Armario de cableado principal & Rack 42U',
        gridPos: '1 / 1 / 2 / 2',
        isDatacenter: true
      },
      {
        id: 'room-executive',
        title: 'OFICINA DE DIRECCIÓN / GERENCIA',
        subtitle: 'Tomas de red ejecutivas RJ45-DIR-01 / 02',
        gridPos: '1 / 2 / 2 / 3',
        desks: [
          { id: 'desk-dir-1', label: 'Escritorio Gerente General' },
          { id: 'desk-dir-2', label: 'Credenza Ejecutiva' }
        ]
      },
      {
        id: 'room-conference',
        title: 'SALA DE CONFERENCIAS & CAPACITACIÓN TI',
        subtitle: 'Mesa de juntas y Access Point Wi-Fi de techo',
        gridPos: '2 / 1 / 3 / 2',
        hasWifiAP: true,
        desks: [
          { id: 'desk-conf-1', label: 'Puesto Conferencia 1' },
          { id: 'desk-conf-2', label: 'Puesto Conferencia 2' }
        ]
      },
      {
        id: 'room-openoffice',
        title: 'ÁREA DE TRABAJO & CUBÍCULOS (OPEN OFFICE)',
        subtitle: '6 Puestos de trabajo modulares con rosetas de pared RJ45',
        gridPos: '2 / 2 / 3 / 3',
        desks: [
          { id: 'desk-cub-1', label: 'Cubículo 1 (Contabilidad)' },
          { id: 'desk-cub-2', label: 'Cubículo 2 (Ventas)' },
          { id: 'desk-cub-3', label: 'Cubículo 3 (Operaciones)' },
          { id: 'desk-cub-4', label: 'Cubículo 4 (Atención al Cliente)' },
          { id: 'desk-cub-5', label: 'Cubículo 5 (Sistemas TI)' },
          { id: 'desk-cub-6', label: 'Cubículo 6 (Desarrollo)' }
        ]
      }
    ];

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
  renderRackCabinet3D() {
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

    // Filter: ONLY rackmount equipment (Routers, Switches, Servers)
    const rackNodes = Array.from(this.engine.nodes.values()).filter(n => this.isRackDevice(n));

    // 1. Top 3D Control & Telemetry Bar
    const topBar = document.createElement('div');
    topBar.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 18px;
      background: rgba(15, 23, 42, 0.85);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid #334155;
      z-index: 50;
    `;

    topBar.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <button id="btn-toggle-door-3d" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:6px 14px;font-size:11.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(234,118,0,0.35);transition:all 0.15s">
          <span style="font-size:14px">🚪</span> <span id="door-btn-label">Abrir Puerta de Cristal</span>
        </button>
        <button id="btn-reset-cam-3d" style="background:#334155;color:#94a3b8;border:none;border-radius:4px;padding:6px 12px;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px">
          🔄 Restablecer Ángulo 3D
        </button>
        <span style="font-size:11px;color:#cbd5e1;background:rgba(255,255,255,0.05);padding:4px 10px;border-radius:4px;border:1px solid rgba(255,255,255,0.1)">
          🖱️ <strong>Arrastra con el ratón</strong> para rotar 360° • <strong>Rueda</strong> para Zoom
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:14px;font-size:11px;font-family:monospace">
        <span style="color:#4ade80;display:flex;align-items:center;gap:4px">
          <span style="width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block;box-shadow:0 0 6px #22c55e"></span>
          PDU 220V: <strong>1,420W</strong>
        </span>
        <span style="color:#38bdf8">🌡️ Temp: <strong>21.2 °C</strong></span>
        <span style="color:#f59e0b">💨 Fans: <strong>4,800 RPM</strong></span>
        <span style="color:#cbd5e1">🗄️ Equipos: <strong>${rackNodes.length} en Rack</strong></span>
      </div>
    `;
    wrapper.appendChild(topBar);

    // 2. 3D Viewport
    const viewport = document.createElement('div');
    viewport.className = 'rack-3d-viewport';
    viewport.style.cssText = `
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1300px;
      cursor: grab;
      position: relative;
    `;

    // Camera variables
    let rotX = 8;
    let rotY = -15;
    let zoom = 0.95;
    let isDragging = false;
    let lastX = 0, lastY = 0;
    let doorOpen = false;

    // 3D Scene Root
    const scene = document.createElement('div');
    scene.className = 'rack-3d-scene';
    scene.style.cssText = `
      width: 480px;
      height: 680px;
      position: relative;
      transform-style: preserve-3d;
      transition: none;
    `;

    const updateCamera = () => {
      scene.style.transform = `scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    };
    updateCamera();

    // Mouse orbit handlers
    viewport.addEventListener('mousedown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      viewport.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.45;
      rotX = Math.max(-45, Math.min(45, rotX - dy * 0.45));
      updateCamera();
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      viewport.style.cursor = 'grab';
    });

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoom = Math.max(0.60, Math.min(1.6, zoom - e.deltaY * 0.0012));
      updateCamera();
    }, { passive: false });

    topBar.querySelector('#btn-reset-cam-3d')?.addEventListener('click', () => {
      rotX = 8;
      rotY = -15;
      zoom = 0.95;
      updateCamera();
    });

    // 3. 3D Cabinet Chassis (Outer Frame)
    const cabinetChassis = document.createElement('div');
    cabinetChassis.style.width = '100%';
    cabinetChassis.style.height = '100%';
    cabinetChassis.style.position = 'absolute';
    cabinetChassis.style.transformStyle = 'preserve-3d';

    // Left Panel
    const leftPanel = document.createElement('div');
    leftPanel.style.position = 'absolute';
    leftPanel.style.width = '420px';
    leftPanel.style.height = '100%';
    leftPanel.style.left = '-210px';
    leftPanel.style.background = 'linear-gradient(90deg, #090d16 0%, #161e2e 100%)';
    leftPanel.style.border = '2px solid #334155';
    leftPanel.style.transformOrigin = 'right center';
    leftPanel.style.transform = 'rotateY(90deg) translateZ(240px)';
    leftPanel.style.boxShadow = 'inset 0 0 40px rgba(0,0,0,0.8)';
    cabinetChassis.appendChild(leftPanel);

    // Right Panel
    const rightPanel = document.createElement('div');
    rightPanel.style.position = 'absolute';
    rightPanel.style.width = '420px';
    rightPanel.style.height = '100%';
    rightPanel.style.right = '-210px';
    rightPanel.style.background = 'linear-gradient(90deg, #161e2e 0%, #090d16 100%)';
    rightPanel.style.border = '2px solid #334155';
    rightPanel.style.transformOrigin = 'left center';
    rightPanel.style.transform = 'rotateY(-90deg) translateZ(240px)';
    rightPanel.style.boxShadow = 'inset 0 0 40px rgba(0,0,0,0.8)';
    cabinetChassis.appendChild(rightPanel);

    // Back Panel
    const backPanel = document.createElement('div');
    backPanel.style.position = 'absolute';
    backPanel.style.width = '100%';
    backPanel.style.height = '100%';
    backPanel.style.background = '#090d16';
    backPanel.style.border = '2px solid #1e293b';
    backPanel.style.transform = 'translateZ(-210px)';
    cabinetChassis.appendChild(backPanel);

    // Top Panel (With 4 Animated Exhaust Fans)
    const topPanel = document.createElement('div');
    topPanel.style.position = 'absolute';
    topPanel.style.width = '100%';
    topPanel.style.height = '420px';
    topPanel.style.top = '-210px';
    topPanel.style.background = '#111827';
    topPanel.style.border = '2px solid #334155';
    topPanel.style.transformOrigin = 'bottom center';
    topPanel.style.transform = 'rotateX(90deg) translateZ(240px)';
    topPanel.style.display = 'grid';
    topPanel.style.gridTemplateColumns = '1fr 1fr';
    topPanel.style.gridTemplateRows = '1fr 1fr';
    topPanel.style.gap = '16px';
    topPanel.style.padding = '24px';
    for (let f = 0; f < 4; f++) {
      const fan = document.createElement('div');
      fan.style.border = '2px solid #475569';
      fan.style.borderRadius = '50%';
      fan.style.background = 'radial-gradient(circle, #0284c7 10%, #0f172a 70%)';
      fan.style.boxShadow = '0 0 10px rgba(2, 132, 199, 0.4)';
      topPanel.appendChild(fan);
    }
    cabinetChassis.appendChild(topPanel);

    // Front Tinted Glass Door (Hinged on Left)
    const glassDoor = document.createElement('div');
    glassDoor.id = 'rack-3d-glass-door';
    glassDoor.style.position = 'absolute';
    glassDoor.style.width = '100%';
    glassDoor.style.height = '100%';
    glassDoor.style.left = '0';
    glassDoor.style.top = '0';
    glassDoor.style.background = 'linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, rgba(15, 23, 42, 0.75) 50%, rgba(56, 189, 248, 0.1) 100%)';
    glassDoor.style.border = '4px solid #475569';
    glassDoor.style.borderRadius = '4px';
    glassDoor.style.boxShadow = 'inset 0 0 20px rgba(56, 189, 248, 0.3), 0 0 15px rgba(0,0,0,0.6)';
    glassDoor.style.transformOrigin = 'left center';
    glassDoor.style.transform = 'translateZ(210px) rotateY(0deg)';
    glassDoor.style.transition = 'transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1)';
    glassDoor.style.zIndex = '30';
    glassDoor.style.cursor = 'pointer';

    // Metal handle
    const doorHandle = document.createElement('div');
    doorHandle.style.position = 'absolute';
    doorHandle.style.right = '12px';
    doorHandle.style.top = '45%';
    doorHandle.style.width = '8px';
    doorHandle.style.height = '70px';
    doorHandle.style.background = 'linear-gradient(180deg, #cbd5e1 0%, #64748b 100%)';
    doorHandle.style.borderRadius = '3px';
    doorHandle.style.boxShadow = '0 2px 8px rgba(0,0,0,0.8)';
    glassDoor.appendChild(doorHandle);

    cabinetChassis.appendChild(glassDoor);

    const toggleDoor = () => {
      doorOpen = !doorOpen;
      glassDoor.style.transform = doorOpen 
        ? 'translateZ(210px) rotateY(-110deg)' 
        : 'translateZ(210px) rotateY(0deg)';
      const btnLabel = topBar.querySelector('#door-btn-label');
      if (btnLabel) btnLabel.innerText = doorOpen ? 'Cerrar Puerta de Cristal' : 'Abrir Puerta de Cristal';
    };

    topBar.querySelector('#btn-toggle-door-3d')?.addEventListener('click', toggleDoor);
    glassDoor.addEventListener('dblclick', toggleDoor);

    // Front Rails
    const railsContainer = document.createElement('div');
    railsContainer.style.position = 'absolute';
    railsContainer.style.width = '100%';
    railsContainer.style.height = '100%';
    railsContainer.style.transform = 'translateZ(190px)';
    railsContainer.style.display = 'flex';
    railsContainer.style.justifyContent = 'space-between';
    railsContainer.style.pointerEvents = 'none';

    const leftRail = document.createElement('div');
    leftRail.style.width = '24px';
    leftRail.style.height = '100%';
    leftRail.style.background = '#1e293b';
    leftRail.style.borderRight = '1px solid #475569';
    railsContainer.appendChild(leftRail);

    const rightRail = document.createElement('div');
    rightRail.style.width = '24px';
    rightRail.style.height = '100%';
    rightRail.style.background = '#1e293b';
    rightRail.style.borderLeft = '1px solid #475569';
    railsContainer.appendChild(rightRail);

    cabinetChassis.appendChild(railsContainer);

    // 4. Mounted Equipment Stack inside 3D Rack
    const equipmentStack = document.createElement('div');
    equipmentStack.style.position = 'absolute';
    equipmentStack.style.width = '432px';
    equipmentStack.style.height = '620px';
    equipmentStack.style.left = '24px';
    equipmentStack.style.top = '30px';
    equipmentStack.style.transform = 'translateZ(185px)';
    equipmentStack.style.display = 'flex';
    equipmentStack.style.flexDirection = 'column';
    equipmentStack.style.gap = '6px';
    equipmentStack.style.overflowY = 'auto';
    equipmentStack.style.padding = '8px 4px';

    if (rackNodes.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.style.padding = '60px 20px';
      emptyMsg.style.textAlign = 'center';
      emptyMsg.style.color = '#94a3b8';
      emptyMsg.innerHTML = `
        <div style="font-size:42px;margin-bottom:12px">🗄️</div>
        <h4 style="color:#f8fafc;font-size:15px;margin:0 0 6px 0">Gabinete 3D Vacío</h4>
        <p style="font-size:12px;color:#64748b">Coloca Switches Catalyst, Routers ISR o Servidores UCS en la topología para verlos montados aquí en 3D.</p>
      `;
      equipmentStack.appendChild(emptyMsg);
    } else {
      rackNodes.forEach(node => {
        const nType = (node.type || node.deviceType || node.category || '').toLowerCase();
        const isSwitch = (node.category === 'switches') || nType.includes('switch');
        const isRouter = !isSwitch && ((node.category === 'routers') || nType.includes('router') || node.layer === 3);
        const isServer = nType.includes('server');

        const unit = document.createElement('div');
        unit.className = 'rack-3d-unit';
        unit.style.height = (isRouter || isServer) ? '54px' : '44px';
        unit.style.background = isRouter 
          ? 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)' 
          : (isSwitch ? 'linear-gradient(180deg, #134e4a 0%, #042f2e 100%)' : 'linear-gradient(180deg, #1e1b4b 0%, #0f0f23 100%)');
        unit.style.border = '1px solid ' + (isRouter ? '#475569' : (isSwitch ? '#14b8a6' : '#6366f1'));
        unit.style.borderRadius = '3px';
        unit.style.padding = '4px 10px';
        unit.style.display = 'flex';
        unit.style.alignItems = 'center';
        unit.style.justifyContent = 'space-between';
        unit.style.boxShadow = '0 3px 10px rgba(0,0,0,0.6)';
        unit.style.cursor = 'pointer';
        unit.style.transition = 'all 0.15s';
        unit.title = 'Doble clic: Abrir configuración Cisco IOS';

        unit.addEventListener('mouseenter', () => {
          unit.style.borderColor = '#ea7600';
          unit.style.boxShadow = '0 0 12px rgba(234, 118, 0, 0.6)';
        });
        unit.addEventListener('mouseleave', () => {
          unit.style.borderColor = (isRouter ? '#475569' : (isSwitch ? '#14b8a6' : '#6366f1'));
          unit.style.boxShadow = '0 3px 10px rgba(0,0,0,0.6)';
        });
        unit.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          if (window.app) window.app.openDeviceDialog(node);
        });

        // Left elements
        const leftBox = document.createElement('div');
        leftBox.style.display = 'flex';
        leftBox.style.alignItems = 'center';
        leftBox.style.gap = '8px';

        const badge = document.createElement('span');
        badge.innerText = isRouter ? 'CISCO ISR' : (isSwitch ? 'CATALYST' : 'CISCO UCS');
        badge.style.fontSize = '8.5px';
        badge.style.fontWeight = '800';
        badge.style.padding = '1px 5px';
        badge.style.borderRadius = '2px';
        badge.style.background = isRouter ? '#ea7600' : (isSwitch ? '#0d9488' : '#4f46e5');
        badge.style.color = '#fff';
        leftBox.appendChild(badge);

        const nameBox = document.createElement('div');
        nameBox.innerHTML = `<strong style="color:#f8fafc;font-size:11.5px;display:block">${node.name || 'Dispositivo'}</strong><span style="color:#94a3b8;font-size:9.5px">${node.modelName || node.type || 'Cisco Hardware'}</span>`;
        leftBox.appendChild(nameBox);
        unit.appendChild(leftBox);

        // Center: Port matrix and blinking LEDs
        const centerPorts = document.createElement('div');
        centerPorts.style.display = 'flex';
        centerPorts.style.alignItems = 'center';
        centerPorts.style.gap = '3px';

        const portCount = isSwitch ? 12 : (isRouter ? 4 : 2);
        for (let p = 0; p < portCount; p++) {
          const portPill = document.createElement('div');
          portPill.style.width = '14px';
          portPill.style.height = '14px';
          portPill.style.background = '#020617';
          portPill.style.border = '1px solid #334155';
          portPill.style.borderRadius = '2px';
          portPill.style.position = 'relative';

          // Activity LED on top
          const led = document.createElement('span');
          led.style.position = 'absolute';
          led.style.top = '-2px';
          led.style.left = '4px';
          led.style.width = '5px';
          led.style.height = '3px';
          led.style.borderRadius = '1px';
          const isAct = node.powerOn && (p < 3);
          led.style.background = isAct ? '#22c55e' : '#475569';
          if (isAct) {
            led.style.boxShadow = '0 0 4px #22c55e';
          }
          portPill.appendChild(led);
          centerPorts.appendChild(portPill);
        }
        unit.appendChild(centerPorts);

        // Right: Power & Status
        const statusBox = document.createElement('div');
        statusBox.style.display = 'flex';
        statusBox.style.alignItems = 'center';
        statusBox.style.gap = '6px';
        statusBox.innerHTML = `
          <span style="font-size:10px;color:${node.powerOn ? '#4ade80' : '#ef4444'}">${node.powerOn ? '● PWR ON' : '○ OFF'}</span>
          <span style="font-size:9.5px;color:#94a3b8;font-family:monospace">${(Math.random() * 5 + 18).toFixed(1)}°C</span>
        `;
        unit.appendChild(statusBox);

        equipmentStack.appendChild(unit);
      });
    }

    cabinetChassis.appendChild(equipmentStack);
    scene.appendChild(cabinetChassis);
    viewport.appendChild(scene);
    wrapper.appendChild(viewport);
    this.container.appendChild(wrapper);
  }
}

window.PhysicalViewRenderer = PhysicalViewRenderer;
