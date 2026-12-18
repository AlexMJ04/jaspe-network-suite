/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - EXPORT & IMPORT MODULE
   ========================================================================== */

class ExportImportManager {
  static exportToJSON(engine) {
    const bpMgr = window.app?.canvasRenderer?.blueprintManager;
    const bzMgr = window.app?.budgetAndZones || window.budgetAndZones;
    const data = {
      version: 'Latia 0.x',
      app: 'JASPE PT',
      timestamp: new Date().toISOString(),
      nodes: Array.from(engine.nodes.values()),
      links: engine.links,
      conduits: engine.conduits ? Array.from(engine.conduits.values()) : [],
      notes: Array.isArray(engine.notes) ? engine.notes : [],
      emiSources: engine.emiSources ? Array.from(engine.emiSources.values()) : [],
      blueprint: bpMgr?.serializeForSync ? bpMgr.serializeForSync() : null,
      cadZones: Array.isArray(bzMgr?.zones) ? bzMgr.zones : [],
      canvasTexts: window.canvasTextAndTables?.texts || [],
      canvasTables: window.canvasTextAndTables?.tables || []
    };
    return JSON.stringify(data, (k, v) => {
      if (v instanceof Map) return { __type: 'Map', entries: Array.from(v.entries()) };
      if (v instanceof Set) return { __type: 'Set', values: Array.from(v.values()) };
      return v;
    }, 2);
  }

  static exportToYAML(engine) {
    let yaml = `# Jaspe Packet Tracer Topology Export\nversion: "2026.1"\nnodes:\n`;
    engine.nodes.forEach(node => {
      yaml += `  - name: "${node.name}"\n    type: "${node.type}"\n    layer: ${node.layer}\n    interfaces:\n`;
      Object.values(node.interfaces).forEach(i => {
        if (i.ip) yaml += `      - port: "${i.name}"\n        ip: "${i.ip}"\n        subnet: "${i.subnet}"\n`;
      });
    });
    yaml += `links:\n`;
    engine.links.forEach(l => {
      yaml += `  - src: "${l.srcNodeId}:${l.srcPort}"\n    dst: "${l.dstNodeId}:${l.dstPort}"\n    cable: "${l.cableType}"\n`;
    });
    return yaml;
  }

  static exportToSVG(engine) {
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" style="background:#080c14">\n`;

    // Links
    engine.links.forEach(l => {
      const src = engine.nodes.get(l.srcNodeId);
      const dst = engine.nodes.get(l.dstNodeId);
      if (src && dst) {
        svg += `  <line x1="${src.x}" y1="${src.y}" x2="${dst.x}" y2="${dst.y}" stroke="#3b82f6" stroke-width="3"/>\n`;
      }
    });

    // Nodes
    engine.nodes.forEach(n => {
      svg += `  <g transform="translate(${n.x},${n.y})">\n`;
      svg += `    <circle r="22" fill="#1e293b" stroke="${n.color}" stroke-width="2"/>\n`;
      svg += `    <text y="34" fill="#ffffff" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">${n.name}</text>\n`;
      svg += `  </g>\n`;
    });

    svg += `</svg>`;
    return svg;
  }

  static importFromJSON(engine, jsonString) {
    try {
      let data = JSON.parse(jsonString, (k, v) => {
        if (v && typeof v === 'object' && v.__type === 'Map' && Array.isArray(v.entries)) return new Map(v.entries);
        if (v && typeof v === 'object' && v.__type === 'Set' && Array.isArray(v.values)) return new Set(v.values);
        return v;
      });
      if (data && (data.format === 'JASPE_JPT_v1' || data.format === 'JASPE_HASP_v1') && data.topology) {
        data = data.topology;
      }
      if (!data.nodes || !Array.isArray(data.nodes)) {
        throw new Error('Formato JSON inválido: no contiene lista de nodos.');
      }
      engine.nodes.clear();
      engine.links = [];
      engine.packetQueue = [];
      engine.packetHistory = [];
      if (engine.notes) engine.notes = [];
      if (engine.conduits) engine.conduits.clear();

      data.nodes.forEach(n => {
        const toMap = (val) => (val instanceof Map ? val : new Map(val && typeof val === 'object' ? Object.entries(val) : []));
        const toSet = (val) => (val instanceof Set ? val : new Set(Array.isArray(val) ? val : []));
        n.macTable = toMap(n.macTable);
        n.arpTable = toMap(n.arpTable);
        n.accessLists = toMap(n.accessLists);
        n.hsrpConfig = toMap(n.hsrpConfig);
        n.vrrpConfig = toMap(n.vrrpConfig);
        n.etherChannels = toMap(n.etherChannels);
        n.portSecurityConfig = toMap(n.portSecurityConfig);
        n.serialConfig = toMap(n.serialConfig);
        n.tunnels = toMap(n.tunnels);
        if (n.natConfig) {
          n.natConfig.insideIfaces = toSet(n.natConfig.insideIfaces);
          n.natConfig.outsideIfaces = toSet(n.natConfig.outsideIfaces);
          n.natConfig.pools = toMap(n.natConfig.pools);
        }
        if (n.dhcpSnooping) n.dhcpSnooping.trustedPorts = toSet(n.dhcpSnooping.trustedPorts);
        if (n.arpInspection) n.arpInspection.vlans = toSet(n.arpInspection.vlans);
        if (n.cryptoConfig) n.cryptoConfig.transformSets = toMap(n.cryptoConfig.transformSets);

        // Reconstruct missing expansion slots & installed modules from existing interfaces
        // so loaded topologies always show HWIC-2T, HWIC-4ESW, WIC-1T, etc. in Physical & Rack 3D!
        const tLower = String(n.type || '').toLowerCase();
        const isRouter = n.category === 'routers' || tLower.includes('router');
        const isSwitch = n.category === 'switches' || tLower.includes('switch');
        const isPC = tLower === 'pc' || tLower.includes('desktop');
        if (!Array.isArray(n.slots) || n.slots.length === 0) {
          if (isRouter) {
            n.slots = [
              { slotId: 0, name: 'Slot 0 (EHWIC 0)', module: null, moduleName: null, interfaces: [] },
              { slotId: 1, name: 'Slot 1 (EHWIC 1)', module: null, moduleName: null, interfaces: [] },
              { slotId: 2, name: 'Slot 2 (EHWIC 2)', module: null, moduleName: null, interfaces: [] },
              { slotId: 3, name: 'Slot 3 (EHWIC 3)', module: null, moduleName: null, interfaces: [] }
            ];
          } else if (isSwitch) {
            n.slots = [
              { slotId: 0, name: 'Uplink Bay 1 (SFP 1)', module: null, moduleName: null, interfaces: [] },
              { slotId: 1, name: 'Uplink Bay 2 (SFP 2)', module: null, moduleName: null, interfaces: [] }
            ];
          } else if (isPC) {
            n.slots = [
              { slotId: 0, name: 'Slot 0 (PCIe 0)', module: null, moduleName: null, interfaces: [] },
              { slotId: 1, name: 'Slot 1 (PCIe 1)', module: null, moduleName: null, interfaces: [] },
              { slotId: 2, name: 'Slot 2 (PCIe 2)', module: null, moduleName: null, interfaces: [] }
            ];
          }
        }
        if (isRouter && Array.isArray(n.slots)) {
          const ifaceKeys = Object.keys(n.interfaces || {});
          for (let sIdx = 0; sIdx < n.slots.length; sIdx++) {
            const slot = n.slots[sIdx];
            if (!slot) continue;
            const slotSerials = ifaceKeys.filter(k => new RegExp(`^Serial0\\/${sIdx}\\/\\d+$`, 'i').test(k)).sort();
            const slotFa = ifaceKeys.filter(k => new RegExp(`^FastEthernet0\\/${sIdx}\\/\\d+$`, 'i').test(k)).sort();
            const slotGe = ifaceKeys.filter(k => new RegExp(`^GigabitEthernet0\\/${sIdx}\\/\\d+$`, 'i').test(k)).sort();
            if (!slot.module) {
              if (slotSerials.length >= 2) {
                slot.module = 'HWIC-2T';
                slot.moduleName = 'HWIC-2T (2-Port Serial WAN)';
                slot.interfaces = slotSerials;
                slot._addedPorts = slotSerials;
              } else if (slotSerials.length === 1) {
                slot.module = 'WIC-1T';
                slot.moduleName = 'WIC-1T (1-Port Serial WAN)';
                slot.interfaces = slotSerials;
                slot._addedPorts = slotSerials;
              } else if (slotFa.length >= 2) {
                slot.module = 'HWIC-4ESW';
                slot.moduleName = 'HWIC-4ESW (4-Port FastEthernet Switch)';
                slot.interfaces = slotFa;
                slot._addedPorts = slotFa;
              } else if (slotGe.length >= 1) {
                slot.module = 'HWIC-1GE-SFP';
                slot.moduleName = 'HWIC-1GE-SFP (Gigabit SFP)';
                slot.interfaces = slotGe;
                slot._addedPorts = slotGe;
              }
            } else if ((!slot._addedPorts || slot._addedPorts.length === 0) && (!slot.interfaces || slot.interfaces.length === 0)) {
              const matched = [...slotSerials, ...slotFa, ...slotGe];
              if (matched.length > 0) {
                slot.interfaces = matched;
                slot._addedPorts = matched;
              }
            }
          }
        }
        engine.nodes.set(n.id, n);
      });
      window.Model3DManager?.warmSnapshotsForNodes?.(engine.nodes.values());

      if (data.links && Array.isArray(data.links)) {
        engine.links = data.links;
      }

      if (data.notes && Array.isArray(data.notes)) {
        engine.notes = data.notes;
      }

      if (data.conduits && Array.isArray(data.conduits) && engine.conduits) {
        data.conduits.forEach(c => {
          if (c && c.id) engine.conduits.set(c.id, c);
        });
      }

      if (data.emiSources && Array.isArray(data.emiSources) && engine.emiSources) {
        engine.emiSources.clear();
        data.emiSources.forEach(e => {
          if (e && e.id) engine.emiSources.set(e.id, e);
        });
      }

      const bpMgr = window.app?.canvasRenderer?.blueprintManager;
      if (bpMgr && typeof bpMgr.applySyncedState === 'function') {
        bpMgr.applySyncedState(data.blueprint || null);
      }

      const bzMgr = window.app?.budgetAndZones || window.budgetAndZones;
      if (bzMgr && Array.isArray(data.cadZones)) {
        bzMgr.zones = data.cadZones;
      }

      if (window.canvasTextAndTables && typeof window.canvasTextAndTables.applySynced === 'function') {
        window.canvasTextAndTables.applySynced(data.canvasTexts || [], data.canvasTables || []);
      }

      engine.runDiagnostics();
      return { success: true, count: data.nodes.length };
    } catch (err) {
      console.error(err);
      return { success: false, error: err.message };
    }
  }

  static async downloadFile(filename, text, mimeType = 'application/json') {
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const ext = filename.split('.').pop();
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: 'Archivo de Red / Topología',
            accept: { [mimeType]: ['.' + ext] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(text);
        await writable.close();
        return true;
      } catch (err) {
        if (err.name === 'AbortError') return false; // Usuario canceló en el explorador
        console.warn('showSaveFilePicker fallback:', err);
      }
    }

    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
    return true;
  }

  static exportCiscoIOS(engine, targetId = 'all') {
    if (!engine || !engine.nodes) return '! No hay topología activa para exportar.';

    if (targetId && targetId !== 'all') {
      const node = engine.nodes.get(targetId);
      if (!node) return `! Error: Dispositivo con ID ${targetId} no encontrado.`;
      return ExportImportManager.exportSingleDeviceIOS(node);
    }

    // Consolidated Batch Deployment Package
    const now = new Date().toLocaleString();
    let out = `! #####################################################################
! # JASPE PT (Latia 0.x) - TOPOLOGY PROVISIONING PACKAGE             #
! # Total Dispositivos: ${engine.nodes.size}                                          #
! # Generado: ${now}                                #
! # Sintaxis Oficial Cisco IOS 15.x / Catalyst / ISR Router           #
! # Listo para despliegue batch en consola PuTTY / TeraTerm / Telnet  #
! #####################################################################\n\n`;

    const nodesArr = Array.from(engine.nodes.values());
    // Sort routers first, then switches, then servers, then hosts
    const order = { 'router': 1, 'switch': 2, 'server': 3, 'pc': 4, 'laptop': 5, 'wireless': 6 };
    nodesArr.sort((a, b) => (order[a.category] || 9) - (order[b.category] || 9));

    nodesArr.forEach(node => {
      out += ExportImportManager.exportSingleDeviceIOS(node);
      out += '\n\n! ' + '='.repeat(68) + '\n\n';
    });

    return out;
  }

  static exportSingleDeviceIOS(node) {
    const isRouter = node.category === 'router' || (node.type || '').toLowerCase().includes('router');
    const isSwitch = node.category === 'switch' || (node.type || '').toLowerCase().includes('switch');
    const isHost = !isRouter && !isSwitch;

    if (isRouter) {
      return ExportImportManager._generateRouterIOS(node);
    } else if (isSwitch) {
      return ExportImportManager._generateSwitchIOS(node);
    } else {
      return ExportImportManager._generateHostSummary(node);
    }
  }

  static _generateRouterIOS(node) {
    let ifacesConfig = '';
    const ifaces = node.interfaces || {};
    for (const [name, iface] of Object.entries(ifaces)) {
      ifacesConfig += `!\ninterface ${name}\n`;
      if (iface.ip && iface.subnet) {
        ifacesConfig += ` ip address ${iface.ip} ${iface.subnet}\n`;
      } else {
        ifacesConfig += ` no ip address\n`;
      }
      ifacesConfig += ` duplex auto\n speed auto\n`;
      ifacesConfig += iface.up !== false ? ` no shutdown\n` : ` shutdown\n`;
    }

    let routingConfig = '';
    if (node.routing) {
      if (node.routing.ospf && node.routing.ospf.enabled) {
        routingConfig += `!\nrouter ospf ${node.routing.ospf.processId || 1}\n`;
        (node.routing.ospf.networks || []).forEach(net => {
          routingConfig += ` network ${net.ip} ${net.wildcard} area ${net.area || 0}\n`;
        });
      }
      if (node.routing.rip && node.routing.rip.enabled) {
        routingConfig += `!\nrouter rip\n version 2\n no auto-summary\n`;
        (node.routing.rip.networks || []).forEach(net => {
          routingConfig += ` network ${net}\n`;
        });
      }
      if (node.routing.staticRoutes && node.routing.staticRoutes.length > 0) {
        node.routing.staticRoutes.forEach(r => {
          routingConfig += `ip route ${r.prefix} ${r.mask} ${r.nextHop}\n`;
        });
      }
    }

    return `! =====================================================================
! CISCO IOS CONFIGURATION: ${node.name} (Router ISR)
! Modelo: ${node.model || 'Cisco 2911 Integrated Services Router'}
! =====================================================================
!
version 15.1
service timestamps log datetime msec
service timestamps debug datetime msec
no service password-encryption
!
hostname ${node.name}
!
boot-start-marker
boot-end-marker
!
no aaa new-model
ip source-route
ip routing
!
${ifacesConfig}!
${routingConfig || '! No dynamic routing configured\n'}!
ip forward-protocol nd
no ip http server
no ip http secure-server
!
line con 0
 exec-timeout 0 0
 logging synchronous
 stopbits 1
line aux 0
 stopbits 1
line vty 0 4
 login
 transport input ssh telnet
!
scheduler allocate 20000 1000
end`;
  }

  static _generateSwitchIOS(node) {
    let ifacesConfig = '';
    const ifaces = node.interfaces || {};
    for (const [name, iface] of Object.entries(ifaces)) {
      ifacesConfig += `!\ninterface ${name}\n`;
      if (iface.mode === 'trunk') {
        ifacesConfig += ` switchport mode trunk\n`;
      } else {
        const vlan = iface.vlan || 1;
        ifacesConfig += ` switchport mode access\n switchport access vlan ${vlan}\n`;
      }
      ifacesConfig += iface.up !== false ? ` no shutdown\n` : ` shutdown\n`;
    }

    let vlansConfig = '!\nvlan 1\n name default\n';
    if (node.vlans) {
      Object.entries(node.vlans).forEach(([vid, vdata]) => {
        if (vid !== '1') {
          vlansConfig += `!\nvlan ${vid}\n name ${vdata.name || 'VLAN' + vid}\n`;
        }
      });
    }

    const svi = node.svi || (ifaces['Vlan1'] ? ifaces['Vlan1'] : null);
    const sviConfig = svi && svi.ip ? `!\ninterface Vlan1\n ip address ${svi.ip} ${svi.subnet || '255.255.255.0'}\n no shutdown\n` : '!\ninterface Vlan1\n no ip address\n shutdown\n';
    const gwConfig = node.defaultGateway ? `ip default-gateway ${node.defaultGateway}\n` : '';

    return `! =====================================================================
! CISCO IOS CONFIGURATION: ${node.name} (Catalyst Switch)
! Modelo: ${node.model || 'Cisco Catalyst 2960-24TT-L'}
! =====================================================================
!
version 15.0
no service pad
service timestamps debug datetime msec
service timestamps log datetime msec
no service password-encryption
!
hostname ${node.name}
!
boot-start-marker
boot-end-marker
!
spanning-tree mode pvst
spanning-tree extend system-id
${vlansConfig}!
${ifacesConfig}${sviConfig}!
${gwConfig}!
line con 0
line vty 0 4
 login
line vty 5 15
 login
!
end`;
  }

  static _generateHostSummary(node) {
    const ifaces = node.interfaces || {};
    let ifaceStr = '';
    for (const [name, iface] of Object.entries(ifaces)) {
      ifaceStr += `! Port ${name}:\n`;
      ifaceStr += `!   IP Address      : ${iface.ip || 'DHCP / No asignada'}\n`;
      ifaceStr += `!   Subnet Mask     : ${iface.subnet || iface.mask || 'N/A'}\n`;
      ifaceStr += `!   MAC Address     : ${iface.mac || 'Auto'}\n`;
      ifaceStr += `!   DHCP Mode       : ${iface.dhcpEnabled ? 'Enabled (DORA)' : 'Static'}\n`;
    }

    let servicesStr = '';
    if (node.services) {
      if (node.services.http) servicesStr += `!   HTTP Web Server : ${node.services.http.enabled ? 'ON (Port 80)' : 'OFF'}\n`;
      if (node.services.dhcp) servicesStr += `!   DHCP Server     : ${node.services.dhcp.enabled ? 'ON (Pool ' + (node.services.dhcp.startIp || '') + ')' : 'OFF'}\n`;
      if (node.services.dns) servicesStr += `!   DNS Server      : ${node.services.dns.enabled ? 'ON' : 'OFF'}\n`;
    }

    return `! =====================================================================
! HOST STATION PROFILE: ${node.name} (${node.type || 'End Device'})
! =====================================================================
!
! [Hardware & OS Info]
! Device Name      : ${node.name}
! Category         : ${node.category || 'host'}
! Power State      : ${node.powerOn !== false ? 'ON' : 'OFF'}
! Default Gateway  : ${node.defaultGateway || '192.168.1.1'}
! DNS Server       : ${node.dnsServer || '8.8.8.8'}
!
! [Network Interfaces]
${ifaceStr}!
${servicesStr ? '! [Active Services]\n' + servicesStr + '!\n' : ''}! End of station profile for ${node.name}`;
  }

  static exportToJPT(engine) {
    const raw = JSON.parse(this.exportToJSON(engine));
    const envelope = {
      format: 'JASPE_JPT_v1',
      extension: '.jpt',
      app: 'JASPE PT',
      version: 'Latia 0.x',
      savedAt: new Date().toISOString(),
      topology: raw
    };
    return JSON.stringify(envelope, null, 2);
  }

  static exportToGNS3(engine, projectName = 'topologia-jaspe') {
    const nodes = [];
    const nodeUuidMap = new Map();
    const makeUuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
    engine.nodes.forEach(n => {
      const nid = makeUuid();
      nodeUuidMap.set(n.id, nid);
      const t = (n.type || '').toLowerCase();
      let gnsType = 'vpcs';
      let sym = ':/symbols/computer.svg';
      if (t.includes('router') || n.category === 'routers') { gnsType = 'dynamips'; sym = ':/symbols/router.svg'; }
      else if (t.includes('switch') || n.category === 'switches') { gnsType = 'ethernet_switch'; sym = ':/symbols/ethernet_switch.svg'; }
      else if (t.includes('server')) { gnsType = 'docker'; sym = ':/symbols/server.svg'; }
      else if (t.includes('cloud')) { gnsType = 'cloud'; sym = ':/symbols/cloud.svg'; }
      nodes.push({
        compute_id: 'local',
        console: null,
        console_type: 'telnet',
        name: n.name || 'Node',
        node_id: nid,
        node_type: gnsType,
        symbol: sym,
        x: Math.round(n.x || 0),
        y: Math.round(n.y || 0),
        z: 1,
        properties: { jaspeModel: n.modelName || n.type, interfaces: Object.keys(n.interfaces || {}) }
      });
    });
    const links = (engine.links || []).map((l, idx) => ({
      link_id: makeUuid(),
      link_type: 'ethernet',
      nodes: [
        { adapter_number: 0, node_id: nodeUuidMap.get(l.srcNodeId) || l.srcNodeId, port_number: idx, label: { text: l.srcPort || 'e0' } },
        { adapter_number: 0, node_id: nodeUuidMap.get(l.dstNodeId) || l.dstNodeId, port_number: idx, label: { text: l.dstPort || 'e0' } }
      ]
    }));
    return JSON.stringify({
      auto_close: true,
      auto_open: false,
      auto_start: false,
      name: projectName,
      project_id: makeUuid(),
      revision: 9,
      scene_height: 1000,
      scene_width: 2000,
      type: 'topology',
      version: '2.2.47',
      topology: { nodes, links, drawings: [] }
    }, null, 2);
  }

  static _mapToPacketTracerModel(node) {
    const t = (node.type || '').toLowerCase();
    const m = (node.modelName || '').toLowerCase();
    if (t.includes('2911') || m.includes('2911')) return { ptType: 'Router', ptModel: '2911' };
    if (t.includes('1941') || m.includes('1941')) return { ptType: 'Router', ptModel: '1941' };
    if (t.includes('2811') || m.includes('2811')) return { ptType: 'Router', ptModel: '2811' };
    if (t.includes('4331') || m.includes('4331')) return { ptType: 'Router', ptModel: '4331' };
    if (t.includes('4321') || m.includes('4321')) return { ptType: 'Router', ptModel: '4321' };
    if (t.includes('4331') || m.includes('4331')) return { ptType: 'Router', ptModel: '4331' };
    if (t.includes('4321') || m.includes('4321')) return { ptType: 'Router', ptModel: '4321' };
    if (t.includes('4331') || m.includes('4331')) return { ptType: 'Router', ptModel: '4331' };
    if (t.includes('4321') || m.includes('4321')) return { ptType: 'Router', ptModel: '4321' };
    if (t.includes('2901') || m.includes('2901')) return { ptType: 'Router', ptModel: '2901' };
    if (t.includes('1841') || m.includes('1841')) return { ptType: 'Router', ptModel: '1841' };
    if (t.includes('router') || node.category === 'routers') return { ptType: 'Router', ptModel: '2911' };
    if (t.includes('3560') || m.includes('3560')) return { ptType: 'Switch', ptModel: '3560-24PS' };
    if (t.includes('3650') || m.includes('3650')) return { ptType: 'Switch', ptModel: '3650-24PS' };
    if (t.includes('switch') || node.category === 'switches') return { ptType: 'Switch', ptModel: '2960-24TT' };
    if (t.includes('laptop')) return { ptType: 'Pc', ptModel: 'Laptop-PT' };
    if (t.includes('server')) return { ptType: 'Server', ptModel: 'Server-PT' };
    if (t.includes('wrt') || t.includes('wireless_router')) return { ptType: 'WirelessRouter', ptModel: 'WRT300N' };
    if (t.includes('ap') || t.includes('access_point')) return { ptType: 'AccessPoint', ptModel: 'AccessPoint-PT' };
    if (t.includes('phone') || t.includes('voip')) return { ptType: 'IpPhone', ptModel: '7960' };
    if (t.includes('cloud')) return { ptType: 'Cloud', ptModel: 'Cloud-PT' };
    return { ptType: 'Pc', ptModel: 'PC-PT' };
  }

  static exportToPacketTracerXML(engine) {
    const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const makeUuid = (seed) => {
      const hex = (n, len) => Math.abs(n).toString(16).padStart(len, '0').slice(-len);
      return `{${hex(seed * 2654435761, 8)}-${hex(seed * 2246822519, 4)}-4${hex(seed * 3266489917, 3)}-a${hex(seed * 668265263, 3)}-${hex(seed * 374761393, 12)}}`;
    };
    const uIntercity = '{7bacd574-16ee-4752-a817-b6bcaa31ccf9}';
    const uCity = '{9fc2ae2f-c78b-4403-95e0-2460adee32d3}';
    const uOffice = '{7d70dd48-50c1-434e-a7be-d5e30b969a0c}';
    const uCloset = '{f0d620da-bde5-4134-a791-7cd0e202cb06}';
    const uRack = '{252de9de-e2c3-4eb3-9a70-20813bc668a2}';
    const homeRackPath = `${uIntercity},${uCity},${uOffice},${uCloset}`;

    const devicesXml = [];
    const rackChildrenXml = [];
    const nodeRefMap = new Map();
    let idx = 0;
    engine.nodes.forEach(n => {
      idx++;
      const refId = `save-ref-id:${1000000000 + idx}`;
      const devUuid = makeUuid(1000 + idx);
      nodeRefMap.set(n.id, refId);
      const { ptType, ptModel } = this._mapToPacketTracerModel(n);
      const slotsXml = (n.slots || []).filter(s => s?.module).map(s => `
            <MODULE><TYPE>${esc(s.module)}</TYPE><SLOT>${esc(s.slotId ?? 0)}</SLOT></MODULE>`).join('');
      const isRouter = ptType === 'Router';
      const isSwitch = ptType === 'Switch';

      const portsXml = Object.entries(n.interfaces || {}).map(([pName, ifc], pIdx) => {
        const pn = pName.toLowerCase();
        let ptPortType = 'eCopperFastEthernet';
        if (pn.includes('gigabit') || pn.startsWith('gi')) ptPortType = 'eCopperGigabitEthernet';
        else if (pn.includes('serial') || pn.startsWith('se')) ptPortType = 'eSerial';
        else if (pn.includes('console')) ptPortType = 'eConsole';
        else if (pn.includes('aux')) ptPortType = 'eAux';
        const mac = ifc.mac || `0010.11C2.${String(idx * 100 + pIdx).padStart(4, '0')}`;
        const ipTag = ifc.ip ? `\n         <IP>${esc(ifc.ip)}</IP>\n         <SUBNET>${esc(ifc.subnet || ifc.mask || '255.255.255.0')}</SUBNET>` : '';
        return `
        <PORT>
         <TYPE>${ptPortType}</TYPE>
         <NAME>${esc(pName)}</NAME>
         <POWER>true</POWER>
         <MACADDRESS>${esc(mac)}</MACADDRESS>
         <BIA>${esc(mac)}</BIA>${ipTag}
         <UP_METHOD>5</UP_METHOD>
        </PORT>`;
      }).join('');

      const expSlotsXml = (n.slots || []).filter(s => s?.module).map(s => `
      <SLOT>
       <TYPE>eWicSlot</TYPE>
       <MODULE>
        <TYPE>${esc(s.module)}</TYPE>
        <MODEL>${esc(s.module)}</MODEL>
       </MODULE>
      </SLOT>`).join('');

      const cfgLines = [
        '!',
        'version 15.1',
        `hostname ${n.cliState?.hostname || n.name || ptModel}`,
        '!'
      ];
      Object.entries(n.interfaces || {}).forEach(([pName, ifc]) => {
        if (ifc?.ip) {
          cfgLines.push(`interface ${pName}`);
          cfgLines.push(` ip address ${ifc.ip} ${ifc.subnet || ifc.mask || '255.255.255.0'}`);
          if (ifc.status !== 'DOWN') cfgLines.push(' no shutdown');
          cfgLines.push('!');
        }
      });
      cfgLines.push('end');
      const runCfgXml = (isRouter || isSwitch)
        ? `\n     <RUNNINGCONFIG>${cfgLines.map(l => `\n      <LINE>${esc(l)}</LINE>`).join('')}\n     </RUNNINGCONFIG>\n     <STARTUPCONFIG>${cfgLines.map(l => `\n      <LINE>${esc(l)}</LINE>`).join('')}\n     </STARTUPCONFIG>`
        : '';

      const customModelAttr = ptModel === '2960-24TT' ? ' customModel="2960 IOS15"' : ' customModel=""';
      devicesXml.push(`
      <DEVICE>
        <ENGINE>
          <TYPE${customModelAttr} model="${esc(ptModel)}">${esc(ptType)}</TYPE>
          <NAME translate="true">${esc(n.name || ptModel)}</NAME>
          <POWER>${n.powerOn !== false ? 'true' : 'false'}</POWER>
          <DESCRIPTION></DESCRIPTION>
          <MODULE>
            <TYPE>eNonRemovableModule</TYPE>
            <MODEL />
            <SLOT>
              <TYPE>eNonRemovableModule</TYPE>
              <MODULE>
                <TYPE>eNonRemovableModule</TYPE>
                <MODEL />${portsXml}
              </MODULE>
            </SLOT>${expSlotsXml}
          </MODULE>${runCfgXml}
          <SAVE_REF_ID>${refId}</SAVE_REF_ID>
          <SYS_NAME>${esc(n.name || ptModel)}</SYS_NAME>
        </ENGINE>
        <WORKSPACE>
          <LOGICAL>
            <X>${Math.round(n.x || 100)}</X>
            <Y>${Math.round(n.y || 100)}</Y>
            <DEVCLUSTERID>1-1</DEVCLUSTERID>
            <CUSTOM_IMAGE_LOGICAL></CUSTOM_IMAGE_LOGICAL>
            <CUSTOM_IMAGE_PHYSICAL></CUSTOM_IMAGE_PHYSICAL>
          </LOGICAL>
          <PHYSICAL>${homeRackPath},${uRack},${devUuid}</PHYSICAL>
        </WORKSPACE>
      </DEVICE>`);

      rackChildrenXml.push(`
        < NODE >
             <X>0</X>
             <Y>0</Y>
             <TYPE>6</TYPE>
             <NAME translate="true">${esc(n.name || ptModel)}</NAME>
             <SX>1</SX>
             <SY>1</SY>
             <W>0</W>
             <H>0</H>
             <D>0</D>
             <PATH isanim="false"></PATH>
             <UUID_STR>${devUuid}</UUID_STR>
            </NODE > `);
    });

    const linksXml = (engine.links || []).map(l => {
      const ct = String(l.cableType || 'straight').toLowerCase();
      let linkType = 'eCopper';
      let ptCable = 'eStraightThrough';
      if (ct.includes('serial')) ptCable = 'eSerial';
      if (ct.includes('serial')) { linkType = 'eSerial'; ptCable = 'eSerial'; }
      else if (ct.includes('cross')) ptCable = 'eCrossOver';
      else if (ct.includes('fiber')) ptCable = 'eFiber';
      else if (ct.includes('console')) ptCable = 'eConsole';
      else if (ct.includes('fiber')) { linkType = 'eFiber'; ptCable = 'eFiber'; }
      else if (ct.includes('console')) { linkType = 'eConsole'; ptCable = 'eConsole'; }
      return `
   <LINK>
    <TYPE>${linkType}</TYPE>
    <CABLE>
     <LENGTH>1</LENGTH>
     <FUNCTIONAL>${l.isFaulted ? 'false' : 'true'}</FUNCTIONAL>
     <FROM>${nodeRefMap.get(l.srcNodeId) || esc(l.srcNodeId)}</FROM>
     <PORT>${esc(l.srcPort)}</PORT>
     <TO>${nodeRefMap.get(l.dstNodeId) || esc(l.dstNodeId)}</TO>
     <PORT>${esc(l.dstPort)}</PORT>
     <TYPE>${ptCable}</TYPE>
    </CABLE>
   </LINK>`;
    }).join('');

    return `<?xml version="1.0" encoding="utf-8"?>
<PACKETTRACER5>
  <VERSION>9.0.0.0810</VERSION>
  <PIXMAPBANK>
    <IMAGE><IMAGE_PATH></IMAGE_PATH><IMAGE_CONTENT></IMAGE_CONTENT></IMAGE>
  </PIXMAPBANK>
  <MOVIEBANK/>
  <NETWORK>
    <DEVICES>${devicesXml.join('')}
    </DEVICES>
    <LINKS>${linksXml}
    </LINKS>
  </NETWORK>
  <PHYSICALWORKSPACE>
 <VERSION>9.0.0.0810</VERSION>
 <PIXMAPBANK/>
 <MOVIEBANK/>
 <NETWORK>
  <DEVICES>${devicesXml.join('')}
  </DEVICES>
  <LINKS>${linksXml}
  </LINKS>
 </NETWORK>
 <SCENARIOSET>
  <SCENARIO>
   <NAME translate="true">Scenario 0</NAME>
   <DESCRIPTION translate="true"/>
  </SCENARIO>
 </SCENARIOSET>
 <OPTIONS>
  <LANGUAGE>default.ptl</LANGUAGE>
  <ANIMATION>true</ANIMATION>
  <DISABLE_TEXT_TO_SPEECH>false</DISABLE_TEXT_TO_SPEECH>
  <LOGICALALIGN>false</LOGICALALIGN>
  <PHYSICALALIGN>false</PHYSICALALIGN>
  <SOUND>false</SOUND>
  <TELEPHONESOUND>true</TELEPHONESOUND>
  <AUTO_LINK>true</AUTO_LINK>
  <PORT_LABELS>true</PORT_LABELS>
  <LINK_LIGHTS>true</LINK_LIGHTS>
  <DEVICE_LABELS>true</DEVICE_LABELS>
  <SHOW_DEVICE_MODEL_LABELS>true</SHOW_DEVICE_MODEL_LABELS>
 </OPTIONS>
 <PHYSICALWORKSPACE>
  <HOMERACK>${homeRackPath}</HOMERACK>
  <NODE>
   <X>0</X>
   <Y>0</Y>
   <TYPE>0</TYPE>
   <NAME translate="true">Intercity</NAME>
   <SX>5.8072</SX>
   <SY>5.8072</SY>
   <W>20000</W>
   <H>12415.8</H>
   <D>30.48</D>
   <PATH isanim="false">../art/Background/gGeoViewInterCity.png</PATH>
   <CHILDREN>
    <NODE>
      <NAME>Intercity</NAME>
      <TYPE>0</TYPE>
      <CHILDREN>
     <X>200</X>
     <Y>200</Y>
     <TYPE>1</TYPE>
     <NAME translate="true">Home City</NAME>
     <SX>0.58072</SX>
     <SY>0.58072</SY>
     <W>2000</W>
     <H>1238.1</H>
     <D>30.48</D>
     <PATH isanim="false">../art/Background/gGeoViewCity.png</PATH>
     <CHILDREN>
      <NODE>
       <X>100</X>
       <Y>100</Y>
       <TYPE>2</TYPE>
       <NAME translate="true">Corporate Office</NAME>
       <SX>0.0580719</SX>
       <SY>0.058072</SY>
       <W>200</W>
       <H>125.261</H>
       <D>3.6576</D>
       <PATH isanim="false">../art/Background/gGeoViewBuilding.png</PATH>
       <CHILDREN>
        <NODE>
          <NAME>Home City</NAME>
          <TYPE>1</TYPE>
          <CHILDREN>
            <NODE>
              <NAME>Corporate Office</NAME>
              <TYPE>2</TYPE>
              <CHILDREN>
                <NODE>
                  <NAME>Main Wiring Closet</NAME>
                  <TYPE>3</TYPE>
                </NODE>
              </CHILDREN>
            </NODE>
          </CHILDREN>
         <X>861</X>
         <Y>300</Y>
         <TYPE>3</TYPE>
         <NAME translate="true">Main Wiring Closet</NAME>
         <SX>0.2</SX>
         <SY>0.2</SY>
         <W>20</W>
         <H>20</H>
         <D>3.6576</D>
         <PATH isanim="false">../art/Background/grid_100x100.png</PATH>
         <CHILDREN>
          <NODE>
           <X>0</X>
           <Y>0</Y>
           <TYPE>4</TYPE>
           <NAME translate="true">Rack</NAME>
           <SX>1</SX>
           <SY>1</SY>
           <W>0</W>
           <H>0</H>
           <D>0</D>
           <PATH isanim="false">../art/Background/grid_100x100.png</PATH>
           <CHILDREN>${rackChildrenXml.join('')}
           </CHILDREN>
           <UUID_STR>${uRack}</UUID_STR>
          </NODE>
         </CHILDREN>
         <UUID_STR>${uCloset}</UUID_STR>
        </NODE>
      </CHILDREN>
       </CHILDREN>
       <UUID_STR>${uOffice}</UUID_STR>
      </NODE>
     </CHILDREN>
     <UUID_STR>${uCity}</UUID_STR>
    </NODE>
  </PHYSICALWORKSPACE>
   </CHILDREN>
   <UUID_STR>${uIntercity}</UUID_STR>
  </NODE>
  <INTERCITY_GRID><X>2000</X><Y>1241</Y><ENABLED>false</ENABLED></INTERCITY_GRID>
  <CITY_GRID><X>200</X><Y>123</Y><ENABLED>false</ENABLED></CITY_GRID>
  <BUILDING_GRID><X>20</X><Y>12</Y><ENABLED>false</ENABLED></BUILDING_GRID>
  <GENERIC_CONTAINER_GRID><X>1</X><Y>1</Y><ENABLED>false</ENABLED></GENERIC_CONTAINER_GRID>
  <GRID_COLOR>#dcdcdc</GRID_COLOR>
  <NOTES/>
 </PHYSICALWORKSPACE>
 <FILTERS ARP="yes" BGP="yes" CDP="yes" DHCP="yes" DNS="yes" DTP="yes" EIGRP="yes" HTTP="yes" HTTPS="yes" ICMP="yes" OSPF="yes" RIP="yes" SSH="yes" STP="yes" TCP="yes" Telnet="yes" UDP="yes" VTP="yes"/>
 <CLUSTERS>
  <ROOTCLUSTER>
   <NAME translate="true">Root</NAME>
   <CLUSTERID>1-1</CLUSTERID>
   <CLUSTER_BG_IMAGE isanim="false"></CLUSTER_BG_IMAGE>
   <CLUSTER_EMBEDDED_BG_IMAGE></CLUSTER_EMBEDDED_BG_IMAGE>
   <CLUSTER_ICON_IMAGE isOriginalSize="false"></CLUSTER_ICON_IMAGE>
   <TILED_BG>false</TILED_BG>
  </ROOTCLUSTER>
 </CLUSTERS>
 <LINES/>
 <RECTANGLES/>
 <ELLIPSES/>
 <POLYGONS/>
 <USER_PROFILE>
  <NAME>Guest</NAME>
  <EMAIL></EMAIL>
  <ADDITIONAL_INFO></ADDITIONAL_INFO>
 </USER_PROFILE>
 <MULTIUSER>
  <NAME></NAME>
  <ALLOWREMOTESAVING>true</ALLOWREMOTESAVING>
  <ALWAYSLISTENATSTARTUP>false</ALWAYSLISTENATSTARTUP>
  <SHOW_CONNECTED_PORT_NAMES>true</SHOW_CONNECTED_PORT_NAMES>
  <MU_PEERS/>
 </MULTIUSER>
 <GEOVIEW_GRAPHICSITEMS/>
 <SCRIPT_MODULE_MANAGER><SCRIPT_MODULES/></SCRIPT_MODULE_MANAGER>
 <CODE_TESTING/>
 <COMMAND_LOGS/>
 <CEPS/>
 <EXT_PORT_MGR/>
</PACKETTRACER5>`;
  }

  static async exportToPKTBlob(engine) {
    const xmlStr = this.exportToPacketTracerXML(engine);
    if (typeof window !== 'undefined' && window.JaspePktCodec?.encryptXmlToPkt) {
      const encrypted = await window.JaspePktCodec.encryptXmlToPkt(xmlStr);
      return new Blob([encrypted], { type: 'application/octet-stream' });
    }
    return new Blob([xmlStr], { type: 'application/xml' });
  }

  static _mapFromPacketTracerModel(ptType, ptModel) {
    const m = String(ptModel || '').toLowerCase();
    const t = String(ptType || '').toLowerCase();
    if (m.includes('2911')) return 'ROUTER_2911';
    if (m.includes('1941')) return 'ROUTER_1941';
    if (m.includes('2811')) return 'ROUTER_2811';
    if (m.includes('4331')) return 'ROUTER_4331';
    if (m.includes('4321')) return 'ROUTER_4321';
    if (m.includes('2901')) return 'ROUTER_2901';
    if (m.includes('1841')) return 'ROUTER_1841';
    if (m.includes('3560')) return 'SWITCH_3560';
    if (m.includes('3650')) return 'SWITCH_3650';
    if (m.includes('2960')) return 'SWITCH_2960';
    if (m.includes('laptop')) return 'LAPTOP';
    if (m.includes('server')) return 'SERVER';
    if (m.includes('wrt') || t.includes('wireless')) return 'HOME_ROUTER';
    if (t.includes('accesspoint') || m.includes('accesspoint')) return 'AP';
    if (t.includes('ipphone') || m.includes('7960')) return 'IP_PHONE';
    if (t.includes('cloud')) return 'CLOUD';
    if (t === 'router') return 'ROUTER_2911';
    if (t === 'switch') return 'SWITCH_2960';
    return 'PC';
  }

  static async importFromPKT(engine, arrayBuffer) {
    const codec = (typeof window !== 'undefined' ? window.JaspePktCodec : null) || (typeof JaspePktCodec !== 'undefined' ? JaspePktCodec : null);
    if (!codec?.decryptPktToXml) throw new Error('Codec .pkt no disponible');
    const xmlStr = await codec.decryptPktToXml(new Uint8Array(arrayBuffer));
    const doc = new DOMParser().parseFromString(xmlStr, 'text/xml');
    const devEls = Array.from(doc.querySelectorAll('NETWORK > DEVICES > DEVICE'));
    if (devEls.length === 0) throw new Error('No se encontraron dispositivos válidos dentro del archivo .pkt');

    engine.nodes.clear();
    engine.links = [];
    engine.packetQueue = [];
    engine.packetHistory = [];
    if (engine.notes) engine.notes = [];
    if (engine.conduits) engine.conduits.clear();

    const ciscoMods = (typeof window !== 'undefined' && window.CISCO_MODULES) ? window.CISCO_MODULES : {};
    const normalizePtModuleKey = (rawModel) => {
      const m = String(rawModel || '').trim();
      if (!m) return null;
      const ml = m.toLowerCase();
      if (ml.includes('cover') || ml.includes('blank') || ml === 'pt-host-nm-1cfe') return null;
      if (ciscoMods[m]) return m;
      const upper = m.toUpperCase();
      if (ciscoMods[upper]) return upper;
      if (upper.includes('WIC-2T')) return ciscoMods['WIC-2T'] ? 'WIC-2T' : 'HWIC-2T';
      if (upper.includes('HWIC-2T')) return 'HWIC-2T';
      if (upper.includes('WIC-1T')) return 'WIC-1T';
      if (upper.includes('NM-2FE2W')) return 'NM-2FE2W';
      if (upper.includes('NM-1FE')) return 'NM-1FE-TX';
      if (upper.includes('HWIC-4ESW')) return 'HWIC-4ESW';
      if (upper.includes('NIM-2T')) return 'NIM-2T';
      return null;
    };

    const ensureInterface = (node, pName, powerOn) => {
      if (!pName) return null;
      if (node.interfaces[pName]) return node.interfaces[pName];
      const lower = pName.toLowerCase();
      const isSer = lower.includes('serial');
      const isWire = lower.includes('wireless') || lower.includes('wlan');
      const isFiber = lower.includes('fiber') || lower.includes('sfp');
      node.interfaces[pName] = {
        name: pName,
        ip: '',
        subnet: '255.255.255.0',
        mask: '255.255.255.0',
        gateway: '',
        mac: engine.generateMAC ? engine.generateMAC() : '0000.0000.0001',
        status: powerOn ? 'UP' : 'DOWN',
        adminUp: true,
        type: isSer ? 'serial' : (isWire ? 'wireless' : (isFiber ? 'fiber' : 'copper')),
        connectedTo: null,
        vlan: 1,
        mode: 'access'
      };
      return node.interfaces[pName];
    };

    const refToNode = new Map();
    devEls.forEach((devEl, idx) => {
      const engEl = devEl.querySelector('ENGINE');
      const typeEl = engEl?.querySelector('TYPE');
      const ptType = typeEl?.textContent?.trim() || 'Pc';
      const ptModel = typeEl?.getAttribute('model') || '';
      const name = engEl?.querySelector('NAME')?.textContent?.trim() || `${ptModel || ptType}_${idx}`;
      const refId = engEl?.querySelector('SAVE_REF_ID')?.textContent?.trim() || `ref_${idx}`;
      const powerOn = (engEl?.querySelector('POWER')?.textContent?.trim() || 'true') !== 'false';
      const x = parseFloat(devEl.querySelector('WORKSPACE > LOGICAL > X')?.textContent || (180 + (idx % 5) * 160));
      const y = parseFloat(devEl.querySelector('WORKSPACE > LOGICAL > Y')?.textContent || (150 + Math.floor(idx / 5) * 130));

      const typeKey = this._mapFromPacketTracerModel(ptType, ptModel);
      const node = engine.createNode(typeKey, x, y, name);
      node.powerOn = powerOn;

      const tLower = String(node.type || '').toLowerCase();
      const isRouter = node.category === 'routers' || tLower.includes('router');
      const isSwitch = node.category === 'switches' || tLower.includes('switch');
      const isHost = node.category === 'hosts' || tLower === 'pc' || tLower === 'laptop' || tLower === 'server';

      // Ensure expansion slots exist on routers/switches/hosts
      if (!Array.isArray(node.slots) || node.slots.length === 0) {
        if (isRouter) {
          node.slots = [
            { slotId: 0, name: 'Slot 0 (EHWIC 0)', module: null, moduleName: null, interfaces: [] },
            { slotId: 1, name: 'Slot 1 (EHWIC 1)', module: null, moduleName: null, interfaces: [] },
            { slotId: 2, name: 'Slot 2 (EHWIC 2)', module: null, moduleName: null, interfaces: [] },
            { slotId: 3, name: 'Slot 3 (EHWIC 3)', module: null, moduleName: null, interfaces: [] }
          ];
        } else if (isSwitch) {
          node.slots = [
            { slotId: 0, name: 'Uplink Bay 1 (SFP 1)', module: null, moduleName: null, interfaces: [] },
            { slotId: 1, name: 'Uplink Bay 2 (SFP 2)', module: null, moduleName: null, interfaces: [] }
          ];
        } else if (tLower === 'pc') {
          node.slots = [
            { slotId: 0, name: 'Slot 0 (PCIe 0)', module: null, moduleName: null, interfaces: [] },
            { slotId: 1, name: 'Slot 1 (PCIe 1)', module: null, moduleName: null, interfaces: [] },
            { slotId: 2, name: 'Slot 2 (PCIe 2)', module: null, moduleName: null, interfaces: [] }
          ];
        }
      }

      // 1. Parse and install expansion modules from XML <MODEL> inside <MODULE>
      const rawModels = Array.from(engEl?.querySelectorAll('MODULE > MODEL') || [])
        .map(el => el.textContent?.trim())
        .filter(Boolean);
      let nextSlotIdx = 0;
      for (const rawMod of rawModels) {
        const modKey = normalizePtModuleKey(rawMod);
        if (!modKey || !Array.isArray(node.slots)) continue;
        while (nextSlotIdx < node.slots.length && node.slots[nextSlotIdx]?.module) nextSlotIdx++;
        if (nextSlotIdx >= node.slots.length) break;
        const modSpec = ciscoMods[modKey];
        const addedPorts = [];
        if (modSpec && Array.isArray(modSpec.ports)) {
          for (const p of modSpec.ports) {
            ensureInterface(node, p, powerOn);
            addedPorts.push(p);
          }
        }
        node.slots[nextSlotIdx].module = modKey;
        node.slots[nextSlotIdx].moduleName = modSpec?.name || modKey;
        node.slots[nextSlotIdx].interfaces = addedPorts;
        node.slots[nextSlotIdx]._addedPorts = addedPorts;
        nextSlotIdx++;
      }

      // 2. Parse <RUNNINGCONFIG> for Cisco IOS routers & switches (exact interface names, IPs, masks, shutdown, static routes)
      const runCfgLines = Array.from(engEl?.querySelectorAll('RUNNINGCONFIG > LINE') || [])
        .map(el => el.textContent || '');
      if (runCfgLines.length > 0) {
        let curIfName = null;
        let curIfShut = false;
        const flushIf = () => {
          if (curIfName && node.interfaces[curIfName]) {
            node.interfaces[curIfName].adminUp = !curIfShut;
            node.interfaces[curIfName].status = (!curIfShut && powerOn) ? 'UP' : 'DOWN';
          }
        };
        for (const rawLine of runCfgLines) {
          const line = rawLine.trim();
          if (!line || line === '!') {
            flushIf();
            curIfName = null;
            curIfShut = false;
            continue;
          }
          const ifMatch = line.match(/^interface\s+(.+)$/i);
          if (ifMatch) {
            flushIf();
            curIfName = ifMatch[1].trim();
            curIfShut = false;
            ensureInterface(node, curIfName, powerOn);
            continue;
          }
          if (curIfName) {
            const ipMatch = line.match(/^ip\s+address\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+\.\d+\.\d+\.\d+)/i);
            if (ipMatch) {
              const ifc = ensureInterface(node, curIfName, powerOn);
              ifc.ip = ipMatch[1];
              ifc.subnet = ipMatch[2];
              ifc.mask = ipMatch[2];
              continue;
            }
            const descMatch = line.match(/^description\s+(.+)$/i);
            if (descMatch) {
              const ifc = ensureInterface(node, curIfName, powerOn);
              ifc.description = descMatch[1].trim();
              continue;
            }
            if (/^shutdown$/i.test(line)) {
              curIfShut = true;
              continue;
            }
            if (/^no\s+shutdown$/i.test(line)) {
              curIfShut = false;
              continue;
            }
            const clkMatch = line.match(/^clock\s+rate\s+(\d+)/i);
            if (clkMatch) {
              const ifc = ensureInterface(node, curIfName, powerOn);
              ifc.clockRate = parseInt(clkMatch[1], 10);
              continue;
            }
            const swModeMatch = line.match(/^switchport\s+mode\s+(access|trunk)/i);
            if (swModeMatch) {
              const ifc = ensureInterface(node, curIfName, powerOn);
              ifc.mode = swModeMatch[1].toLowerCase();
              continue;
            }
            const swVlanMatch = line.match(/^switchport\s+access\s+vlan\s+(\d+)/i);
            if (swVlanMatch) {
              const ifc = ensureInterface(node, curIfName, powerOn);
              ifc.vlan = parseInt(swVlanMatch[1], 10);
              continue;
            }
          } else {
            const routeMatch = line.match(/^ip\s+route\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+\.\d+\.\d+\.\d+)\s+(\S+)/i);
            if (routeMatch) {
              if (!Array.isArray(node.staticRoutes)) node.staticRoutes = [];
              node.staticRoutes.push({
                dest: routeMatch[1],
                mask: routeMatch[2],
                nextHop: routeMatch[3]
              });
            }
          }
        }
        flushIf();
      }

      // 3. Parse <PORT> elements (critical for Hosts/PCs where <NAME> is omitted in real PT .pkt XML!)
      const engineGateway = engEl?.querySelector('GATEWAY')?.textContent?.trim() || '';
      const engineDns = engEl?.querySelector('DNS')?.textContent?.trim() || '';
      if (engineGateway && engineGateway !== '0.0.0.0') node.gateway = engineGateway;
      if (engineDns && engineDns !== '0.0.0.0') node.dns = engineDns;

      const portEls = Array.from(devEl.querySelectorAll('PORT'));
      portEls.forEach(pEl => {
        const xmlPortName = pEl.querySelector('NAME')?.textContent?.trim() || '';
        const xmlPortType = (pEl.querySelector('TYPE')?.textContent?.trim() || '').toLowerCase();
        const ip = pEl.querySelector('IP')?.textContent?.trim() || '';
        const subnet = pEl.querySelector('SUBNET')?.textContent?.trim() || '255.255.255.0';
        const gw = pEl.querySelector('PORT_GATEWAY')?.textContent?.trim() || engineGateway || '';
        const dns = pEl.querySelector('PORT_DNS')?.textContent?.trim() || engineDns || '';
        const mac = pEl.querySelector('MACADDRESS')?.textContent?.trim() || '';
        const dhcp = pEl.querySelector('PORT_DHCP_ENABLE')?.textContent?.trim() === 'true';

        if (!xmlPortName && xmlPortType.includes('bluetooth') && !ip) return;

        let targetPortName = xmlPortName;
        if (!targetPortName && isHost) {
          if (xmlPortType.includes('wireless')) {
            targetPortName = Object.keys(node.interfaces).find(k => k.toLowerCase().includes('wireless')) || 'Wireless0';
          } else if (xmlPortType.includes('copper') || xmlPortType.includes('ethernet') || ip) {
            targetPortName = Object.keys(node.interfaces).find(k => k.toLowerCase().includes('ethernet')) || 'FastEthernet0';
          }
        }
        if (!targetPortName) return;

        const ifc = ensureInterface(node, targetPortName, powerOn);
        if (mac) ifc.mac = mac;
        if (ip && ip !== '0.0.0.0') {
          ifc.ip = ip;
          ifc.subnet = subnet;
          ifc.mask = subnet;
        }
        if (gw && gw !== '0.0.0.0') {
          ifc.gateway = gw;
          if (isHost) node.gateway = gw;
        }
        if (dns && dns !== '0.0.0.0') {
          ifc.dns = dns;
          if (isHost) node.dns = dns;
        }
        if (dhcp) {
          ifc.dhcp = true;
          if (isHost) node.dhcpEnabled = true;
        }
      });

      // Fallback: if router has Serial/FastEthernet1/x interfaces not yet in slots, reconstruct slot
      if (isRouter && Array.isArray(node.slots)) {
        const ifaceKeys = Object.keys(node.interfaces || {});
        const hasSerialMod = node.slots.some(s => s?.module && /WIC|HWIC-2T|NIM-2T/i.test(s.module));
        const serialPorts = ifaceKeys.filter(k => /^Serial/i.test(k));
        if (serialPorts.length > 0 && !hasSerialMod) {
          const emptySlot = node.slots.find(s => s && !s.module);
          if (emptySlot) {
            emptySlot.module = serialPorts.length >= 2 ? 'WIC-2T' : 'WIC-1T';
            emptySlot.moduleName = ciscoMods[emptySlot.module]?.name || emptySlot.module;
            emptySlot.interfaces = serialPorts;
            emptySlot._addedPorts = serialPorts;
          }
        }
      }

      refToNode.set(refId, node);
    });

    // 4. Parse and connect all <LINK> elements
    const linkEls = Array.from(doc.querySelectorAll('NETWORK > LINKS > LINK'));
    linkEls.forEach(lEl => {
      const cableEl = lEl.querySelector('CABLE');
      if (!cableEl) return;
      const fromRef = cableEl.querySelector('FROM')?.textContent?.trim();
      const toRef = cableEl.querySelector('TO')?.textContent?.trim();
      const portEls = cableEl.querySelectorAll('PORT');
      const srcPort = portEls[0]?.textContent?.trim() || '';
      const dstPort = portEls[1]?.textContent?.trim() || '';

      // Detect cable type from BOTH <LINK><TYPE> (e.g. eSerial) and <CABLE><TYPE> (e.g. eStraightThrough)
      const directLinkType = Array.from(lEl.children).find(c => c.tagName === 'TYPE')?.textContent?.trim().toLowerCase() || '';
      const ptCable = (cableEl.querySelector('TYPE')?.textContent?.trim() || '').toLowerCase();
      const combinedCable = `${directLinkType} ${ptCable} ${srcPort.toLowerCase()} ${dstPort.toLowerCase()}`;
      let cableType = 'straight';
      if (combinedCable.includes('serial')) cableType = 'serial';
      else if (combinedCable.includes('cross')) cableType = 'crossover';
      else if (combinedCable.includes('fiber')) cableType = 'fiber';
      else if (combinedCable.includes('console') || combinedCable.includes('rollover')) cableType = 'console';
      else if (combinedCable.includes('wireless')) cableType = 'wireless';

      const srcNode = refToNode.get(fromRef);
      const dstNode = refToNode.get(toRef);
      if (srcNode && dstNode && srcPort && dstPort) {
        ensureInterface(srcNode, srcPort, srcNode.powerOn !== false);
        ensureInterface(dstNode, dstPort, dstNode.powerOn !== false);
        const dceDev = cableEl.querySelector('DCEDEV')?.textContent?.trim();
        const dcePort = cableEl.querySelector('DCEPORT')?.textContent?.trim();
        if (dceDev === fromRef && dcePort === srcPort && srcNode.interfaces[srcPort]) {
          srcNode.interfaces[srcPort].isDCE = true;
        } else if (dceDev === toRef && dcePort === dstPort && dstNode.interfaces[dstPort]) {
          dstNode.interfaces[dstPort].isDCE = true;
        }
        engine.connectPorts(srcNode.id, srcPort, dstNode.id, dstPort, cableType);
      }
    });

    engine.updateLinkStatuses?.();
    window.Model3DManager?.warmSnapshotsForNodes?.(engine.nodes.values());
    return { success: true, nodesCount: engine.nodes.size, linksCount: engine.links.length };
  }

  static async importFromAnyFile(engine, file) {
    if (!file) throw new Error('Archivo inválido');
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.pkt') || name.endsWith('.pka')) {
      const buf = await file.arrayBuffer();
      return await this.importFromPKT(engine, buf);
    }
    const text = await file.text();
    if (name.endsWith('.gns3')) {
      const g = JSON.parse(text);
      const nodes = (g?.topology?.nodes || []).map((gn, idx) => ({
        id: gn.node_id || `gns_${idx}`,
        name: gn.name || `Node_${idx}`,
        type: gn.properties?.jaspeModel || gn.node_type || 'pc',
        x: gn.x || (200 + idx * 140),
        y: gn.y || 200
      }));
      engine.nodes.clear();
      engine.links = [];
      const idMap = new Map();
      nodes.forEach(n => {
        const created = engine.createNode(n.type, n.x, n.y, n.name);
        idMap.set(n.id, created);
      });
      (g?.topology?.links || []).forEach(gl => {
        const a = gl.nodes?.[0], b = gl.nodes?.[1];
        const na = idMap.get(a?.node_id), nb = idMap.get(b?.node_id);
        if (na && nb) {
          const pa = Object.keys(na.interfaces || {}).find(k => !na.interfaces[k].connectedTo) || a?.label?.text;
          const pb = Object.keys(nb.interfaces || {}).find(k => !nb.interfaces[k].connectedTo) || b?.label?.text;
          if (pa && pb) engine.connectPorts(na.id, pa, nb.id, pb, 'straight');
        }
      });
      engine.updateLinkStatuses?.();
      window.Model3DManager?.warmSnapshotsForNodes?.(engine.nodes.values());
      return { success: true, nodesCount: engine.nodes.size, linksCount: engine.links.length };
    }
    return this.importFromJSON(engine, text);
  }

  static importFromJPTOrJSON(engine, contentStr) {
    const parsed = JSON.parse(contentStr);
    if (parsed && (parsed.format === 'JASPE_JPT_v1' || parsed.format === 'JASPE_HASP_v1') && parsed.topology) {
      return this.importFromJSON(engine, JSON.stringify(parsed.topology));
    }
    return this.importFromJSON(engine, contentStr);
  }

  static openSaveExportModal(engine) {
    document.getElementById('jaspe-save-export-modal')?.remove();
    const ov = document.createElement('div');
    ov.id = 'jaspe-save-export-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.65);backdrop-filter:blur(4px);z-index:99999999;display:flex;align-items:center;justify-content:center;padding:16px;';
    const defName = `topologia-jaspe-${new Date().toISOString().slice(0, 10)}`;
    ov.innerHTML = `
      <div style="width:min(480px,94vw);background:var(--blender-dark-850,#181d24);border:1px solid var(--blender-border,#334155);border-top:3px solid var(--blender-orange,#ea7600);border-radius:10px;padding:20px 22px;box-shadow:0 20px 50px rgba(0,0,0,0.5);color:var(--text-primary,#f8fafc);font-family:Inter,sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
          <div style="font-size:15px;font-weight:700;color:var(--text-primary,#f8fafc)">💾 Guardar / Exportar Simulación</div>
          <button type="button" id="jse-close" style="background:none;border:none;color:var(--text-secondary,#94a3b8);font-size:18px;cursor:pointer;line-height:1">&times;</button>
        </div>
        <div style="margin-bottom:12px">
          <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-secondary,#cbd5e1);margin-bottom:5px">Nombre del archivo:</label>
          <input id="jse-filename" type="text" value="${defName}" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#f8fafc);font-size:12.5px;outline:none;">
        </div>
        <div style="margin-bottom:14px">
          <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-secondary,#cbd5e1);margin-bottom:5px">Formato / Extensión de archivo:</label>
          <select id="jse-format" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#f8fafc);font-size:12.5px;outline:none;cursor:pointer">
            <option value="jpt" selected>.JPT — Formato Nativo JASPE PT (Recomendado, 100% completo)</option>
            <option value="pkt">.PKT — Cisco Packet Tracer (Topología y dispositivos Cisco)</option>
            <option value="json">.JSON — Topología JSON Estándar</option>
            <option value="gns3">.GNS3 — Proyecto GNS3 (Topología de Red)</option>
            <option value="yaml">.YAML — Exportación YAML (Containerlab / EVE-NG)</option>
            <option value="svg">.SVG — Diagrama Vectorial de Topología</option>
          </select>
        </div>
        <div id="jse-format-hint" style="font-size:11px;color:var(--text-secondary,#94a3b8);background:var(--blender-dark-900,#0f172a);border:1px solid var(--blender-border,#334155);border-radius:6px;padding:8px 10px;margin-bottom:16px;line-height:1.4">
          Guarda nodos, módulos 3D, cables, VLANs, rutas, configuraciones IOS, canalizaciones y planos en formato nativo <strong>.jpt</strong>.
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" id="jse-cancel" style="padding:8px 14px;border-radius:6px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:12px;font-weight:600;cursor:pointer">Cancelar</button>
          <button type="button" id="jse-save" style="padding:8px 16px;border-radius:6px;border:none;background:var(--blender-orange,#ea7600);color:#ffffff;font-size:12px;font-weight:700;cursor:pointer">Guardar Archivo</button>
        </div>
      </div>
    `;
    const hints = {
      jpt: 'Guarda nodos, módulos 3D, cables, VLANs, rutas, configuraciones IOS, canalizaciones y planos en formato nativo <strong>.jpt</strong>.',
      pkt: 'Exporta la topología con modelos Cisco (2911, 2960-24TT, PC-PT, etc.), interfaces y enlaces en formato <strong>.pkt</strong> (XML comprimido zlib).',
      json: 'Exporta la topología completa en formato <strong>.json</strong> legible e interoperable.',
      gns3: 'Exporta un archivo de proyecto <strong>.gns3</strong> con nodos, símbolos y enlaces compatibles con GNS3.',
      yaml: 'Exporta la topología en formato estructurado <strong>.yaml</strong>.',
      svg: 'Exporta un diagrama vectorial escalable <strong>.svg</strong>.'
    };
    const selFmt = ov.querySelector('#jse-format');
    const hintBox = ov.querySelector('#jse-format-hint');
    selFmt?.addEventListener('change', () => {
      if (hintBox) hintBox.innerHTML = hints[selFmt.value] || '';
    });
    const onEsc = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { window.removeEventListener('keydown', onEsc); ov.remove(); };
    window.addEventListener('keydown', onEsc);
    ov.querySelector('#jse-close')?.addEventListener('click', close);
    ov.querySelector('#jse-cancel')?.addEventListener('click', close);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelector('#jse-save')?.addEventListener('click', async () => {
      const rawName = (ov.querySelector('#jse-filename')?.value || defName).trim().replace(/\.(jpt|hasp|pkt|json|gns3|yaml|yml|svg)$/i, '');
      const fmt = selFmt?.value || 'jpt';
      const safeName = rawName || defName;
      if (fmt === 'jpt') {
        this.downloadFile(`${safeName}.jpt`, this.exportToJPT(engine), 'application/json');
      } else if (fmt === 'pkt') {
        const blob = await this.exportToPKTBlob(engine);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeName}.pkt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } else if (fmt === 'json') {
        this.downloadFile(`${safeName}.json`, this.exportToJSON(engine), 'application/json');
      } else if (fmt === 'gns3') {
        this.downloadFile(`${safeName}.gns3`, this.exportToGNS3(engine, safeName), 'application/json');
      } else if (fmt === 'yaml') {
        this.downloadFile(`${safeName}.yaml`, this.exportToYAML(engine), 'text/yaml');
      } else if (fmt === 'svg') {
        this.downloadFile(`${safeName}.svg`, this.exportToSVG(engine), 'image/svg+xml');
      }
      window.app?._showToast?.(`💾 Archivo ${safeName}.${fmt} guardado correctamente.`, 'success');
      close();
    });
    document.body.appendChild(ov);
    ov.querySelector('#jse-filename')?.focus();
    ov.querySelector('#jse-filename')?.select();
  }

}

window.ExportImportManager = ExportImportManager;
