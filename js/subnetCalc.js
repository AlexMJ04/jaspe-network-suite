/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - CALCULADORA & ASISTENTE VISUAL DE SUBREDES
   Diseño Oficial Latia 0.x Dark Theme para Estudiantes Cisco CCNA / CCNP
   ========================================================================== */

class SubnetCalculator {
  static ipToInt(ip) {
    if (!ip || typeof ip !== 'string') return null;
    const parts = ip.trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some(p => isNaN(p) || p < 0 || p > 255)) return null;
    return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  }

  static intToIp(intVal) {
    return [
      (intVal >>> 24) & 255,
      (intVal >>> 16) & 255,
      (intVal >>> 8) & 255,
      intVal & 255
    ].join('.');
  }

  static intToBinary(intVal) {
    let bin = (intVal >>> 0).toString(2).padStart(32, '0');
    return `${bin.substring(0, 8)}.${bin.substring(8, 16)}.${bin.substring(16, 24)}.${bin.substring(24, 32)}`;
  }

  static calculate(ipStr, cidr) {
    const ipInt = this.ipToInt(ipStr);
    if (ipInt === null) return null;

    const prefix = Math.max(1, Math.min(32, parseInt(cidr, 10)));
    const maskInt = prefix === 0 ? 0 : (prefix === 32 ? 0xFFFFFFFF : ((0xFFFFFFFF << (32 - prefix)) >>> 0));
    const wildcardInt = (~maskInt) >>> 0;

    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;

    const firstUsableInt = (prefix >= 31) ? networkInt : (networkInt + 1);
    const lastUsableInt = (prefix >= 31) ? broadcastInt : (broadcastInt - 1);
    const gatewayInt = firstUsableInt; // Gateway predeterminado de la subred (interfaz del router)
    // Según la teoría de redes: el Primer Host Asignable para equipos es un bit más a la dirección de gateway (Gateway + 1):
    const firstHostInt = (prefix >= 31) ? networkInt : (gatewayInt + 1 <= lastUsableInt ? gatewayInt + 1 : gatewayInt);

    const totalHosts = Math.pow(2, 32 - prefix);
    const usableHosts = (prefix >= 31) ? (prefix === 31 ? 2 : 1) : Math.max(0, totalHosts - 2);

    const firstOctet = (ipInt >>> 24) & 255;
    let ipClass = 'C';
    if (firstOctet < 128) ipClass = 'A';
    else if (firstOctet < 192) ipClass = 'B';
    else if (firstOctet < 224) ipClass = 'C';
    else if (firstOctet < 240) ipClass = 'D (Multicast)';
    else ipClass = 'E (Experimental)';

    const isPrivate = (firstOctet === 10) ||
      (firstOctet === 172 && ((ipInt >>> 16) & 255) >= 16 && ((ipInt >>> 16) & 255) <= 31) ||
      (firstOctet === 192 && ((ipInt >>> 16) & 255) === 168);

    return {
      ip: ipStr,
      prefix,
      networkIp: this.intToIp(networkInt),
      broadcastIp: this.intToIp(broadcastInt),
      maskIp: this.intToIp(maskInt),
      wildcardIp: this.intToIp(wildcardInt),
      firstUsable: this.intToIp(firstHostInt),
      firstHostIp: this.intToIp(firstHostInt),
      lastUsable: this.intToIp(lastUsableInt),
      gatewayIp: this.intToIp(gatewayInt),
      usableHosts,
      totalHosts,
      ipClass,
      isPrivate: isPrivate ? 'Privada (RFC 1918)' : 'Pública en Internet',
      binaryIp: this.intToBinary(ipInt),
      binaryMask: this.intToBinary(maskInt)
    };
  }

  static calculateVLSM(baseIpStr, basePrefix, departments) {
    const baseNum = this.ipToInt(baseIpStr);
    const prefix = Math.max(8, Math.min(30, parseInt(basePrefix, 10) || 24));
    const baseMask = (0xFFFFFFFF << (32 - prefix)) >>> 0;
    const baseNet = (baseNum & baseMask) >>> 0;
    const baseBroadcast = (baseNet | (~baseMask >>> 0)) >>> 0;

    // Sort descending by required hosts (VLSM golden rule)
    const sorted = (departments || [])
      .map((d, idx) => ({ ...d, origIdx: idx, reqHosts: Math.max(1, parseInt(d.hosts, 10) || 2) }))
      .sort((a, b) => b.reqHosts - a.reqHosts);

    let cursor = baseNet;
    const allocations = [];
    for (const dept of sorted) {
      let hBits = 2;
      while ((Math.pow(2, hBits) - 2) < dept.reqHosts && hBits < 24) hBits++;
      const subPrefix = 32 - hBits;
      const blockSize = Math.pow(2, hBits);
      // Align cursor to blockSize boundary
      if ((cursor % blockSize) !== 0) {
        cursor = Math.ceil(cursor / blockSize) * blockSize;
      }
      const netInt = cursor >>> 0;
      const bcastInt = (netInt + blockSize - 1) >>> 0;
      const overflow = bcastInt > baseBroadcast;
      const maskInt = (0xFFFFFFFF << (32 - subPrefix)) >>> 0;
      allocations.push({
        name: dept.name || `Subred ${allocations.length + 1}`,
        routerPort: dept.routerPort || '',
        reqHosts: dept.reqHosts,
        usableHosts: blockSize - 2,
        prefix: subPrefix,
        networkIp: this.intToIp(netInt),
        maskIp: this.intToIp(maskInt),
        gatewayIp: this.intToIp((netInt + 1) >>> 0),
        firstHostAfterGw: this.intToIp((netInt + 2) >>> 0),
        lastUsable: this.intToIp((bcastInt - 1) >>> 0),
        broadcastIp: this.intToIp(bcastInt),
        netInt,
        bcastInt,
        overflow
      });
      cursor = bcastInt + 1;
    }
    return {
      baseNetwork: `${this.intToIp(baseNet)}/${prefix}`,
      allocations,
      hasOverflow: allocations.some(a => a.overflow)
    };
  }

  static renderUI(container, appInstance) {
    if (!container) return;

    container.innerHTML = `
      <div class="subnet-calc-layout" style="display:flex;flex-direction:column;gap:12px;background:var(--blender-dark-850,#181818);padding:16px;border-radius:6px;color:var(--text-primary,#eeeeee);min-height:440px">
        <div style="display:flex;gap:8px;border-bottom:1px solid var(--blender-border,#383838);padding-bottom:8px">
          <button class="calc-mode-tab active" data-mode="vlsm" style="padding:6px 14px;border-radius:4px;border:1px solid var(--blender-orange,#ea7600);background:var(--blender-orange,#ea7600);color:#fff;font-size:11.5px;font-weight:700;cursor:pointer">Diseñador VLSM Multi-Departamento</button>
          <button class="calc-mode-tab" data-mode="single" style="padding:6px 14px;border-radius:4px;border:1px solid var(--blender-border,#383838);background:transparent;color:var(--text-primary,#ccc);font-size:11.5px;font-weight:600;cursor:pointer">Calculadora Subred Única</button>
        </div>

        <!-- MODO 1: DISEÑADOR VLSM MULTI-DEPARTAMENTO -->
        <div class="calc-pane-vlsm" style="display:flex;flex-direction:column;gap:10px">
          <div style="display:grid;grid-template-columns:1.1fr 0.8fr 1.2fr;gap:10px;background:var(--blender-dark-800,#242424);padding:10px 12px;border:1px solid var(--blender-border,#383838);border-radius:4px">
            <div>
              <label style="font-size:10.5px;font-weight:700;color:var(--blender-orange,#ea7600);display:block;margin-bottom:4px">RED BASE IPv4:</label>
              <input type="text" class="vlsm-base-ip" value="192.168.50.0" style="width:100%;font-family:monospace;font-size:12.5px;padding:5px 8px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#fff);border-radius:3px">
            </div>
            <div>
              <label style="font-size:10.5px;font-weight:700;color:var(--blender-orange,#ea7600);display:block;margin-bottom:4px">PREFIJO BASE:</label>
              <select class="vlsm-base-cidr" style="width:100%;font-family:monospace;font-size:12px;height:31px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#fff);border-radius:3px">
                ${[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26].map(p => `<option value="${p}" ${p === 24 ? 'selected' : ''}>/${p} (${(Math.pow(2, 32 - p) - 2).toLocaleString()} hosts)</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size:10.5px;font-weight:700;color:#0284c7;display:block;margin-bottom:4px">ROUTER DESTINO:</label>
              <select class="vlsm-router-select" style="width:100%;font-family:monospace;font-size:12px;height:31px;background:var(--blender-dark-900,#141414);border:1px solid #0284c7;color:var(--text-primary,#fff);border-radius:3px"></select>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <span style="font-size:11px;color:var(--text-secondary,#94a3b8)">Define los departamentos y sus hosts requeridos (se ordenan automáticamente de mayor a menor):</span>
            <div style="display:flex;gap:6px">
              <button class="btn-vlsm-autodetect" style="padding:4px 10px;border-radius:4px;border:1px solid #0284c7;background:rgba(2,132,199,0.15);color:#38bdf8;font-size:11px;font-weight:700;cursor:pointer">⚡ Autodetectar Puertos del Router</button>
              <button class="btn-vlsm-add-dept" style="padding:4px 10px;border-radius:4px;border:1px solid #22c55e;background:rgba(34,197,94,0.15);color:#22c55e;font-size:11px;font-weight:700;cursor:pointer">+ Agregar Departamento</button>
            </div>
          </div>

          <div class="vlsm-depts-list" style="display:flex;flex-direction:column;gap:6px;max-height:130px;overflow-y:auto"></div>

          <div class="vlsm-table-container" style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-radius:4px;padding:8px;overflow-x:auto"></div>

          <div style="display:flex;justify-content:flex-end;border-top:1px solid var(--blender-border,#383838);padding-top:8px">
            <button class="btn-apply-vlsm" style="font-weight:700;background:#ea7600;border:none;padding:7px 18px;border-radius:4px;color:#fff;cursor:pointer">
              Aplicar VLSM por Departamento a la Topología
            </button>
          </div>
        </div>

        <!-- MODO 2: SUBRED ÚNICA -->
        <div class="calc-pane-single hidden" style="display:none;flex-direction:column;gap:12px">
        <!-- ENCABEZADO DE ENTRADA -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:var(--blender-dark-800,#242424);padding:12px 14px;border:1px solid var(--blender-border,#383838);border-radius:4px">
          <div>
            <label style="font-size:11px;font-weight:700;color:#ea7600;display:block;margin-bottom:4px">DIRECCIÓN IPv4 BASE:</label>
            <input type="text" class="calc-ip-input" value="192.168.1.0" placeholder="192.168.1.0" style="width:100%;font-family:monospace;font-size:13px;padding:6px 10px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#ffffff);border-radius:3px">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#ea7600;display:block;margin-bottom:4px">MÁSCARA DE LONGITUD VARIABLE (CIDR):</label>
            <select class="calc-cidr-select" style="width:100%;font-family:monospace;font-size:12px;height:34px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#ffffff);border-radius:3px">
              ${[...Array(25).keys()].map(i => {
      const p = i + 8;
      const hosts = Math.pow(2, 32 - p) - (p >= 31 ? 0 : 2);
      const sel = (p === 24) ? 'selected' : '';
      return `<option value="${p}" ${sel}>/${p} • ${hosts.toLocaleString()} hosts útiles (${SubnetCalculator.intToIp(((0xFFFFFFFF << (32 - p)) >>> 0))})</option>`;
    }).join('')}
            </select>
          </div>
        </div>

        <!-- SELECCIÓN DE ROUTER PRINCIPAL (GATEWAY DE SUBRED) -->
        <div style="background:var(--blender-dark-800,#242424);padding:10px 14px;border:1px solid var(--blender-border,#383838);border-left:3px solid #38bdf8;border-radius:4px;display:flex;align-items:center;gap:12px">
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700;color:#38bdf8;display:block;margin-bottom:4px">ROUTER PRINCIPAL (GATEWAY PREDETERMINADO):</label>
            <select class="calc-router-select" style="width:100%;font-family:monospace;font-size:12px;height:32px;background:var(--blender-dark-900,#141414);border:1px solid #38bdf8;color:var(--text-primary,#ffffff);border-radius:3px;padding:4px 8px">
            </select>
          </div>
          <div style="font-size:10px;color:var(--text-secondary,#94a3b8);max-width:260px;line-height:1.3">
            La subred y el Gateway calculado se asignarán a la interfaz LAN principal (.1) y a sus hosts directos. Para varios departamentos usa el Diseñador VLSM.
          </div>
        </div>

        <!-- 9 TARJETAS DE RESULTADOS (INCLUYENDO GATEWAY) -->
        <div class="calc-cards-container" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:8px"></div>

        <!-- DESGLOSE BINARIO DE 32 BITS -->
        <div class="calc-binary-container" style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-radius:4px;padding:10px 14px"></div>

        <!-- PIE DE ACCIONES -->
        <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--blender-border,#383838);padding-top:10px">
          <span style="font-size:11px;color:var(--text-secondary,#94a3b8)">Norma Cisco: El Gateway (.1) conecta la subred local con el resto de la topología.</span>
          <button class="btn-apply-subnet" style="font-weight:700;background:#ea7600;border:none;padding:7px 18px;border-radius:4px;color:#fff;cursor:pointer">
            Asignar Subred y Gateway a la Topología
          </button>
        </div>
        </div>
      </div>
    `;

    const ipInp = container.querySelector('.calc-ip-input');
    const cidrSel = container.querySelector('.calc-cidr-select');
    const cards = container.querySelector('.calc-cards-container');
    const routerSel = container.querySelector('.calc-router-select');
    const binBox = container.querySelector('.calc-binary-container');
    const applyBtn = container.querySelector('.btn-apply-subnet');

    const vlsmBaseIp = container.querySelector('.vlsm-base-ip');
    const vlsmBaseCidr = container.querySelector('.vlsm-base-cidr');
    const vlsmRouterSel = container.querySelector('.vlsm-router-select');
    const vlsmDeptsBox = container.querySelector('.vlsm-depts-list');
    const vlsmTableBox = container.querySelector('.vlsm-table-container');

    container.querySelectorAll('.calc-mode-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.mode;
        container.querySelectorAll('.calc-mode-tab').forEach(b => {
          const active = b.dataset.mode === mode;
          b.style.background = active ? 'var(--blender-orange,#ea7600)' : 'transparent';
          b.style.borderColor = active ? 'var(--blender-orange,#ea7600)' : 'var(--blender-border,#383838)';
          b.style.color = active ? '#fff' : 'var(--text-primary,#ccc)';
        });
        const paneVlsm = container.querySelector('.calc-pane-vlsm');
        const paneSingle = container.querySelector('.calc-pane-single');
        if (paneVlsm) {
          paneVlsm.classList.toggle('hidden', mode !== 'vlsm');
          paneVlsm.style.display = mode === 'vlsm' ? 'flex' : 'none';
        }
        if (paneSingle) {
          paneSingle.classList.toggle('hidden', mode !== 'single');
          paneSingle.style.display = mode === 'single' ? 'flex' : 'none';
        }
      });
    });

    const populateRouters = () => {
      const nodes = appInstance?.engine?.nodes ? Array.from(appInstance.engine.nodes.values()) : [];
      const routers = nodes.filter(n => {
        const cat = (n.category || '').toLowerCase();
        const t = (n.type || '').toLowerCase();
        const m = (n.modelName || '').toLowerCase();
        return cat === 'routers' || cat === 'wireless' || t.includes('router') || t.includes('wrt') || t.includes('ap') || t.includes('gateway') || m.includes('router');
      });
      const opts = routers.length === 0
        ? '<option value="">(No hay routers en la escena)</option>'
        : routers.map((r, idx) => `<option value="${r.id}" ${idx === 0 ? 'selected' : ''}>${r.name} (${r.modelName || r.type})</option>`).join('');
      if (routerSel) routerSel.innerHTML = opts;
      if (vlsmRouterSel) vlsmRouterSel.innerHTML = opts;
    };
    populateRouters();

    let vlsmDepts = [
      { name: 'Campus', hosts: 62, routerPort: '' },
      { name: 'Académica', hosts: 30, routerPort: '' },
      { name: 'Administración', hosts: 14, routerPort: '' },
      { name: 'IoT', hosts: 6, routerPort: '' }
    ];

    const getDirectPeer = (routerNode, portName) => {
      const eng = appInstance?.engine;
      if (!eng || !routerNode) return null;
      const conn = routerNode.interfaces?.[portName]?.connectedTo;
      if (!conn || !conn.nodeId) return null;
      const peerNode = eng.nodes?.get(conn.nodeId) || null;
      const peerPort = conn.portName || '';
      const peerIface = peerNode?.interfaces?.[peerPort] || null;
      return peerNode ? { peerNode, peerPort, peerIface } : null;
    };

    const getRouterPorts = () => {
      const r = vlsmRouterSel?.value ? appInstance?.engine?.nodes?.get(vlsmRouterSel.value) : null;
      if (!r) return [];
      return Object.keys(r.interfaces || {}).map(p => {
        const ifc = r.interfaces[p];
        const isSerial = p.toLowerCase().startsWith('serial') || p.toLowerCase().startsWith('se');
        const peer = ifc?.connectedTo ? getDirectPeer(r, p) : null;
        let label = p;
        if (peer?.peerNode) {
          const tag = isSerial || appInstance?.engine?.isRouterNode?.(peer.peerNode) ? ' (WAN)' : '';
          label = `${p} → ${peer.peerNode.name}${tag}`;
        }
        return { port: p, label, isSerial, peer };
      });
    };

    const renderVlsm = () => {
      const ports = getRouterPorts();
      vlsmDeptsBox.innerHTML = vlsmDepts.map((d, idx) => `
        <div style="display:grid;grid-template-columns:1.3fr 0.7fr 1.2fr auto;gap:6px;align-items:center">
          <input type="text" class="vlsm-d-name" data-idx="${idx}" value="${d.name}" placeholder="Departamento" style="padding:4px 8px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#fff);border-radius:3px;font-size:11.5px">
          <input type="number" min="1" class="vlsm-d-hosts" data-idx="${idx}" value="${d.hosts}" placeholder="Hosts" style="padding:4px 8px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#fff);border-radius:3px;font-size:11.5px;font-family:monospace">
          <select class="vlsm-d-port" data-idx="${idx}" style="padding:4px 6px;background:var(--blender-dark-900,#141414);border:1px solid var(--blender-border,#383838);color:var(--text-primary,#fff);border-radius:3px;font-size:11px;font-family:monospace">
            <option value="">(Auto puerto conectado)</option>
            ${ports.map(pObj => `<option value="${pObj.port}" ${d.routerPort === pObj.port ? 'selected' : ''}>${pObj.label}</option>`).join('')}
          </select>
          <button class="btn-vlsm-del" data-idx="${idx}" style="padding:4px 8px;border:1px solid #ef4444;background:transparent;color:#ef4444;border-radius:3px;cursor:pointer;font-size:11px">✕</button>
        </div>
      `).join('');

      vlsmDeptsBox.querySelectorAll('.vlsm-d-name').forEach(el => el.addEventListener('input', e => {
        vlsmDepts[Number(e.target.dataset.idx)].name = e.target.value;
        updateVlsmTable();
      }));
      vlsmDeptsBox.querySelectorAll('.vlsm-d-hosts').forEach(el => el.addEventListener('input', e => {
        vlsmDepts[Number(e.target.dataset.idx)].hosts = parseInt(e.target.value, 10) || 1;
        updateVlsmTable();
      }));
      vlsmDeptsBox.querySelectorAll('.vlsm-d-port').forEach(el => el.addEventListener('change', e => {
        vlsmDepts[Number(e.target.dataset.idx)].routerPort = e.target.value;
        updateVlsmTable();
      }));
      vlsmDeptsBox.querySelectorAll('.btn-vlsm-del').forEach(el => el.addEventListener('click', e => {
        vlsmDepts.splice(Number(e.target.dataset.idx), 1);
        renderVlsm();
      }));
      updateVlsmTable();
    };

    const updateVlsmTable = () => {
      const plan = this.calculateVLSM(vlsmBaseIp.value.trim(), vlsmBaseCidr.value, vlsmDepts);
      vlsmTableBox.innerHTML = `
        <table style="width:100%;border-collapse:collapse;font-size:11px;font-family:monospace">
          <thead>
            <tr style="border-bottom:1px solid var(--blender-border,#383838);color:var(--blender-orange,#ea7600);text-align:left">
              <th style="padding:4px 6px">Depto</th>
              <th style="padding:4px 6px">Req/Cap</th>
              <th style="padding:4px 6px">Red / CIDR</th>
              <th style="padding:4px 6px">Máscara</th>
              <th style="padding:4px 6px">Gateway (.1)</th>
              <th style="padding:4px 6px">Último Host</th>
              <th style="padding:4px 6px">Broadcast</th>
              <th style="padding:4px 6px">Puerto</th>
            </tr>
          </thead>
          <tbody>
            ${plan.allocations.map(a => `
              <tr style="border-bottom:1px solid var(--blender-border-subtle,#2a2a2a);color:${a.overflow ? '#ef4444' : 'var(--text-primary,#e2e8f0)'}">
                <td style="padding:4px 6px;font-family:sans-serif;font-weight:700">${a.name}</td>
                <td style="padding:4px 6px">${a.reqHosts} / ${a.usableHosts}</td>
                <td style="padding:4px 6px;color:#38bdf8">${a.networkIp}/${a.prefix}</td>
                <td style="padding:4px 6px">${a.maskIp}</td>
                <td style="padding:4px 6px;color:#22c55e;font-weight:700">${a.gatewayIp}</td>
                <td style="padding:4px 6px">${a.lastUsable}</td>
                <td style="padding:4px 6px;color:#f59e0b">${a.broadcastIp}</td>
                <td style="padding:4px 6px">${a.routerPort || 'Auto'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ${plan.hasOverflow ? '<div style="color:#ef4444;font-size:11px;margin-top:6px">⚠️ Algunas subredes exceden la red base; amplía el prefijo base (ej. /23 o /22).</div>' : ''}
      `;
    };

    vlsmBaseIp?.addEventListener('input', updateVlsmTable);
    vlsmBaseCidr?.addEventListener('change', updateVlsmTable);
    vlsmRouterSel?.addEventListener('change', renderVlsm);
    container.querySelector('.btn-vlsm-add-dept')?.addEventListener('click', () => {
      vlsmDepts.push({ name: `Subred ${vlsmDepts.length + 1}`, hosts: 10, routerPort: '' });
      renderVlsm();
    });

    container.querySelector('.btn-vlsm-autodetect')?.addEventListener('click', () => {
      const eng = appInstance?.engine;
      const r = vlsmRouterSel?.value ? eng?.nodes?.get(vlsmRouterSel.value) : null;
      if (!r || !eng) return;
      const connectedPorts = Object.values(r.interfaces || {}).filter(ifc => ifc.connectedTo);
      if (connectedPorts.length === 0) {
        appInstance._showToast?.('El router seleccionado no tiene puertos conectados.', 'warning');
        return;
      }
      vlsmDepts = connectedPorts.map((ifc, idx) => {
        const isSerial = ifc.name.toLowerCase().startsWith('serial') || ifc.name.toLowerCase().startsWith('se');
        const peer = getDirectPeer(r, ifc.name);
        if (isSerial || (peer?.peerNode && eng.isRouterNode?.(peer.peerNode))) {
          const wanName = peer?.peerNode ? `WAN (${r.name} ↔ ${peer.peerNode.name})` : `WAN ${ifc.name}`;
          return { name: wanName, hosts: 2, routerPort: ifc.name };
        }
        const domain = eng.getL2DomainNodes(r.id, ifc.name, ifc.vlanId || ifc.vlan || 1);
        const endHosts = domain.filter(d => d.node.id !== r.id && !eng.isRouterNode(d.node) && !eng.isSwitchNode(d.node));
        const hostsCount = Math.max(2, endHosts.length);
        const sw = domain.find(d => eng.isSwitchNode(d.node));
        const deptName = peer?.peerNode?.name || sw?.node?.name || `Depto_${idx + 1}`;
        return { name: deptName, hosts: hostsCount, routerPort: ifc.name };
      });
      renderVlsm();
    });

    container.querySelector('.btn-apply-vlsm')?.addEventListener('click', () => {
      const eng = appInstance?.engine;
      const r = vlsmRouterSel?.value ? eng?.nodes?.get(vlsmRouterSel.value) : null;
      if (!eng || !r) {
        appInstance?._showToast?.('Selecciona un Router destino para aplicar el VLSM.', 'warning');
        return;
      }
      const plan = this.calculateVLSM(vlsmBaseIp.value.trim(), vlsmBaseCidr.value, vlsmDepts);
      if (plan.hasOverflow) {
        appInstance?._showToast?.('No se puede aplicar: hay subredes fuera de la red base.', 'error');
        return;
      }

      const allConnectedPorts = Object.values(r.interfaces || {}).filter(i => i.connectedTo).map(i => i.name);
      let usedPorts = new Set();
      let totalAssigned = 0;

      appInstance.saveUndoSnapshot?.();
      plan.allocations.forEach(alloc => {
        let portName = alloc.routerPort;
        if (!portName || !r.interfaces[portName]) {
          portName = allConnectedPorts.find(p => !usedPorts.has(p));
        }
        if (!portName || !r.interfaces[portName]) return;
        usedPorts.add(portName);

        // 1. Set Router interface IP & VLSM mask (.1)
        const rIfc = r.interfaces[portName];
        rIfc.ip = alloc.gatewayIp;
        rIfc.subnet = alloc.maskIp;
        rIfc.mask = alloc.maskIp;
        rIfc.gateway = '';
        rIfc.status = 'UP';
        totalAssigned++;

        const isSerial = portName.toLowerCase().startsWith('serial') || portName.toLowerCase().startsWith('se');
        const peer = getDirectPeer(r, portName);
        if (isSerial || (peer?.peerNode && eng.isRouterNode?.(peer.peerNode))) {
          // WAN Point-to-Point link between routers: assign .2 to peer router interface
          if (peer?.peerIface) {
            const peerIpInt = (alloc.netInt + 2) >>> 0;
            if (peerIpInt < alloc.bcastInt) {
              peer.peerIface.ip = SubnetCalculator.intToIp(peerIpInt);
              peer.peerIface.subnet = alloc.maskIp;
              peer.peerIface.mask = alloc.maskIp;
              peer.peerIface.gateway = '';
              peer.peerIface.status = 'UP';
              totalAssigned++;
            }
          }
          return;
        }

        // 2. Collect ONLY nodes in the L2 domain behind THIS specific router port
        const domain = eng.getL2DomainNodes(r.id, portName, rIfc.vlanId || rIfc.vlan || 1);
        const endpoints = [];
        const seenNodeIds = new Set([r.id]);
        domain.forEach(d => {
          if (!seenNodeIds.has(d.node.id) && !eng.isRouterNode(d.node)) {
            seenNodeIds.add(d.node.id);
            endpoints.push(d);
          }
        });

        let hostOffset = 2; // .1 is Gateway
        endpoints.forEach(ep => {
          const candInt = (alloc.netInt + hostOffset) >>> 0;
          if (candInt >= alloc.bcastInt) return; // Respect subnet host limit
          hostOffset++;
          const ipStr = SubnetCalculator.intToIp(candInt);
          ep.iface.ip = ipStr;
          ep.iface.subnet = alloc.maskIp;
          ep.iface.mask = alloc.maskIp;
          ep.iface.gateway = alloc.gatewayIp;
          ep.iface.status = 'UP';
          ep.node.defaultGateway = alloc.gatewayIp;
          totalAssigned++;
        });
      });

      appInstance.canvasRenderer?.render();
      appInstance.updateDiagnosticsUI?.();
      appInstance.updateOutlinerUI?.();
      appInstance._showToast?.(`✅ VLSM aplicado por departamento en ${r.name}: ${usedPorts.size} subredes, ${totalAssigned} interfaces configuradas.`, 'success');
    });

    renderVlsm();

    const updateCalc = () => {
      const res = this.calculate(ipInp.value.trim(), cidrSel.value);
      if (!res) return;

      cards.innerHTML = `
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #38bdf8;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">ID de Red</span>
          <strong style="font-size:13px;color:#0284c7;font-family:monospace">${res.networkIp} /${res.prefix}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #22c55e;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Máscara Decimal</span>
          <strong style="font-size:13px;color:#16a34a;font-family:monospace">${res.maskIp}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #10b981;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Puerta de Enlace (Gateway)</span>
          <strong style="font-size:13px;color:#059669;font-family:monospace">${res.gatewayIp}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #f59e0b;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Primer Host Útil</span>
          <strong style="font-size:13px;color:#d97706;font-family:monospace">${res.firstHostIp}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #f59e0b;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Último Host Útil</span>
          <strong style="font-size:13px;color:#d97706;font-family:monospace">${res.lastUsable}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #ef4444;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Broadcast</span>
          <strong style="font-size:13px;color:#dc2626;font-family:monospace">${res.broadcastIp}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #a855f7;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Hosts Útiles</span>
          <strong style="font-size:13px;color:var(--text-primary,#e2e8f0);font-family:monospace">${res.usableHosts.toLocaleString()}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #06b6d4;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Wildcard OSPF</span>
          <strong style="font-size:13px;color:#0891b2;font-family:monospace">${res.wildcardIp}</strong>
        </div>
        <div style="background:var(--blender-dark-800,#242424);border:1px solid var(--blender-border,#383838);border-left:3px solid #94a3b8;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:var(--text-secondary,#94a3b8);font-weight:500;display:block;margin-bottom:4px">Clase & Alcance</span>
          <strong style="font-size:12px;color:var(--text-primary,#cbd5e1)">Clase ${res.ipClass} • ${res.isPrivate}</strong>
        </div>
      `;

      const ipBits = res.binaryIp.replace(/\./g, '');
      let bitsHtml = '';
      for (let i = 0; i < 32; i++) {
        const isNet = (i < res.prefix);
        const bitVal = ipBits[i];
        bitsHtml += `<span style="display:inline-block;width:15px;text-align:center;padding:2px 0;background:${isNet ? '#ea7600' : '#265787'};color:#fff;border-radius:2px;font-family:monospace;font-size:11px;font-weight:700;margin:1px">${bitVal}</span>`;
        if ((i + 1) % 8 === 0 && i < 31) {
          bitsHtml += '<span style="color:#64748b;font-weight:700;margin:0 4px">.</span>';
        }
      }

      binBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:700;margin-bottom:6px">
          <span style="color:#f8fafc">DESGLOSE BINARIO DE 32 BITS:</span>
          <div>
            <span style="color:#ea7600;margin-right:12px">■ ${res.prefix} Bits de Red (Subred)</span>
            <span style="color:#38bdf8">■ ${32 - res.prefix} Bits de Host</span>
          </div>
        </div>
        <div style="overflow-x:auto;padding-bottom:2px">${bitsHtml}</div>
      `;
    };

    ipInp?.addEventListener('input', updateCalc);
    cidrSel?.addEventListener('change', updateCalc);
    updateCalc();

    applyBtn?.addEventListener('click', () => {
      const res = this.calculate(ipInp.value.trim(), cidrSel.value);
      if (!res || !appInstance?.engine) return;

      const targetRouterId = routerSel?.value;
      const targetRouter = targetRouterId ? appInstance.engine.nodes.get(targetRouterId) : null;

      let targetNodes = [];
      if (targetRouter) {
        // BFS traversal starting from targetRouter: collect all reachable nodes without crossing other routers
        const visited = new Set();
        const queue = [targetRouter.id];
        visited.add(targetRouter.id);

        const links = appInstance.engine.links || [];
        const adj = new Map();
        links.forEach(l => {
          if (!adj.has(l.srcNodeId)) adj.set(l.srcNodeId, []);
          if (!adj.has(l.dstNodeId)) adj.set(l.dstNodeId, []);
          adj.get(l.srcNodeId).push(l.dstNodeId);
          adj.get(l.dstNodeId).push(l.srcNodeId);
        });

        while (queue.length > 0) {
          const curId = queue.shift();
          const neighbors = adj.get(curId) || [];
          for (const nbrId of neighbors) {
            if (!visited.has(nbrId)) {
              const nbrNode = appInstance.engine.nodes.get(nbrId);
              // Do NOT cross boundaries into other routers
              const isOtherRouter = nbrNode && (nbrNode.category === 'routers' || (nbrNode.type && nbrNode.type.includes('router')));
              if (isOtherRouter && nbrId !== targetRouter.id) {
                continue;
              }
              visited.add(nbrId);
              queue.push(nbrId);
            }
          }
        }
        targetNodes = Array.from(visited).map(id => appInstance.engine.nodes.get(id)).filter(Boolean);
      } else {
        targetNodes = Array.from(appInstance.engine.nodes.values());
      }

      let assigned = 0;
      let hostCount = 1;

      // 1. Assign Gateway IP (res.gatewayIp) to the target router itself
      if (targetRouter) {
        const rIfaces = Object.keys(targetRouter.interfaces || {});
        const primaryIf = rIfaces.find(name => name.includes('0/0') || name.toLowerCase().includes('wlan') || name.toLowerCase().includes('lan')) || rIfaces[0];
        if (primaryIf && targetRouter.interfaces[primaryIf]) {
          targetRouter.interfaces[primaryIf].ip = res.gatewayIp;
          targetRouter.interfaces[primaryIf].subnet = res.maskIp;
          targetRouter.interfaces[primaryIf].gateway = ''; // Router is its own gateway
          assigned++;
        }
      }

      // 2. Assign consecutive IPs and default gateway exclusively to L3/host/SVI interfaces (skip L2 switch physical ports)
      const otherNodes = targetNodes.filter(n => n.id !== targetRouter?.id);
      otherNodes.forEach(n => {
        const isL2Switch = (n.category === 'switches' || n.layer === 2 || (n.type || '').toLowerCase().includes('switch')) && n.layer !== 3;
        Object.keys(n.interfaces || {}).forEach(ifName => {
          if (isL2Switch && !ifName.toLowerCase().startsWith('vlan')) return;
          if (hostCount < res.usableHosts && !(res.prefix === 31 && hostCount >= 2)) {
            hostCount++;
            const nextIpInt = SubnetCalculator.ipToInt(res.networkIp) + hostCount;
            n.interfaces[ifName].ip = SubnetCalculator.intToIp(nextIpInt);
            n.interfaces[ifName].subnet = res.maskIp;
            n.interfaces[ifName].mask = res.maskIp;
            n.interfaces[ifName].gateway = res.gatewayIp;
            assigned++;
          }
        });
      });

      appInstance.saveUndoSnapshot?.();
      appInstance.canvasRenderer?.render();
      appInstance.updateDiagnosticsUI?.();
      const scopeMsg = targetRouter ? `a la red de ${targetRouter.name}` : `a ${assigned} interfaces de la escena`;
      appInstance._showToast?.(`Subred ${res.networkIp}/${res.prefix} y Gateway ${res.gatewayIp} asignados ${scopeMsg} (${assigned} interfaces).`, 'success');
    });
  }
}

if (typeof window !== 'undefined') {
  window.SubnetCalculator = SubnetCalculator;
}
