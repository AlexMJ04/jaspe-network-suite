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

  static renderUI(container, appInstance) {
    if (!container) return;

    container.innerHTML = `
      <div class="subnet-calc-layout" style="display:flex;flex-direction:column;gap:12px;background:#181818;padding:16px;border-radius:6px;color:#eeeeee;min-height:420px">
        
        <!-- ENCABEZADO DE ENTRADA -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#242424;padding:12px 14px;border:1px solid #383838;border-radius:4px">
          <div>
            <label style="font-size:11px;font-weight:700;color:#ea7600;display:block;margin-bottom:4px">DIRECCIÓN IPv4 BASE:</label>
            <input type="text" class="calc-ip-input" value="192.168.1.0" placeholder="192.168.1.0" style="width:100%;font-family:monospace;font-size:13px;padding:6px 10px;background:#141414;border:1px solid #383838;color:#ffffff;border-radius:3px">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#ea7600;display:block;margin-bottom:4px">MÁSCARA DE LONGITUD VARIABLE (CIDR):</label>
            <select class="calc-cidr-select" style="width:100%;font-family:monospace;font-size:12px;height:34px;background:#141414;border:1px solid #383838;color:#ffffff;border-radius:3px">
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
        <div style="background:#242424;padding:10px 14px;border:1px solid #383838;border-left:3px solid #38bdf8;border-radius:4px;display:flex;align-items:center;gap:12px">
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700;color:#38bdf8;display:block;margin-bottom:4px">ROUTER PRINCIPAL (GATEWAY PREDETERMINADO):</label>
            <select class="calc-router-select" style="width:100%;font-family:monospace;font-size:12px;height:32px;background:#141414;border:1px solid #38bdf8;color:#ffffff;border-radius:3px;padding:4px 8px">
            </select>
          </div>
          <div style="font-size:10px;color:#94a3b8;max-width:260px;line-height:1.3">
            La subred y el Gateway calculado se asignarán al router seleccionado (.1) y a todos los hosts interconectados a su dominio de broadcast.
          </div>
        </div>

        <!-- 9 TARJETAS DE RESULTADOS (INCLUYENDO GATEWAY) -->
        <div class="calc-cards-container" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:8px"></div>

        <!-- DESGLOSE BINARIO DE 32 BITS -->
        <div class="calc-binary-container" style="background:#242424;border:1px solid #383838;border-radius:4px;padding:10px 14px"></div>

        <!-- PIE DE ACCIONES -->
        <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid #383838;padding-top:10px">
          <span style="font-size:11px;color:#94a3b8">Norma Cisco: El Gateway (.1) conecta la subred local con el resto de la topología corporativa.</span>
          <button class="btn-apply-subnet" style="font-weight:700;background:#ea7600;border:none;padding:7px 18px;border-radius:4px;color:#fff;cursor:pointer">
            Asignar Subred y Gateway a la Topología
          </button>
        </div>
      </div>
    `;

    const ipInp = container.querySelector('.calc-ip-input');
    const cidrSel = container.querySelector('.calc-cidr-select');
    const cards = container.querySelector('.calc-cards-container');
    const routerSel = container.querySelector('.calc-router-select');
    const binBox = container.querySelector('.calc-binary-container');
    const applyBtn = container.querySelector('.btn-apply-subnet');

    const populateRouters = () => {
      if (!routerSel || !appInstance?.engine?.nodes) return;
      const nodes = Array.from(appInstance.engine.nodes.values());
      const routers = nodes.filter(n => {
        const cat = (n.category || '').toLowerCase();
        const t = (n.type || '').toLowerCase();
        const m = (n.modelName || '').toLowerCase();
        return cat === 'routers' || cat === 'wireless' || t.includes('router') || t.includes('wrt') || t.includes('ap') || t.includes('gateway') || m.includes('router') || m.includes('switch');
      });

      if (routers.length === 0) {
        routerSel.innerHTML = '<option value="">(No hay routers en la escena - Asignación directa a interfaces)</option>';
      } else {
        routerSel.innerHTML = routers.map((r, idx) => {
          const model = r.modelName || r.type;
          return `<option value="${r.id}" ${idx === 0 ? 'selected' : ''}>${r.name} (${model})</option>`;
        }).join('');
      }
    };
    populateRouters();

    const updateCalc = () => {
      const res = this.calculate(ipInp.value.trim(), cidrSel.value);
      if (!res) return;

      cards.innerHTML = `
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #38bdf8;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">ID de Red</span>
          <strong style="font-size:13px;color:#38bdf8;font-family:monospace">${res.networkIp} /${res.prefix}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #22c55e;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Máscara Decimal</span>
          <strong style="font-size:13px;color:#22c55e;font-family:monospace">${res.maskIp}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #10b981;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Puerta de Enlace (Gateway)</span>
          <strong style="font-size:13px;color:#10b981;font-family:monospace">${res.gatewayIp}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #f59e0b;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Primer Host Útil</span>
          <strong style="font-size:13px;color:#f59e0b;font-family:monospace">${res.firstHostIp}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #f59e0b;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Último Host Útil</span>
          <strong style="font-size:13px;color:#f59e0b;font-family:monospace">${res.lastUsable}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #ef4444;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Broadcast</span>
          <strong style="font-size:13px;color:#ef4444;font-family:monospace">${res.broadcastIp}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #a855f7;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Hosts Útiles</span>
          <strong style="font-size:13px;color:#e2e8f0;font-family:monospace">${res.usableHosts.toLocaleString()}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #06b6d4;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Wildcard OSPF</span>
          <strong style="font-size:13px;color:#06b6d4;font-family:monospace">${res.wildcardIp}</strong>
        </div>
        <div style="background:#242424;border:1px solid #383838;border-left:3px solid #94a3b8;padding:10px 12px;border-radius:4px">
          <span style="font-size:11.5px;color:#94a3b8;font-weight:500;display:block;margin-bottom:4px">Clase & Alcance</span>
          <strong style="font-size:12px;color:#cbd5e1">Clase ${res.ipClass} • ${res.isPrivate}</strong>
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
