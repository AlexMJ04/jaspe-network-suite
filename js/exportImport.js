/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - EXPORT & IMPORT MODULE
   ========================================================================== */

class ExportImportManager {
  static exportToJSON(engine) {
    const bpMgr = window.app?.canvasRenderer?.blueprintManager;
    const bzMgr = window.app?.budgetAndZones || window.budgetAndZones;
    const data = {
      version: '2026.1',
      app: 'Jaspe Packet Tracer God Edition',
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
      const data = JSON.parse(jsonString, (k, v) => {
        if (v && typeof v === 'object' && v.__type === 'Map' && Array.isArray(v.entries)) return new Map(v.entries);
        if (v && typeof v === 'object' && v.__type === 'Set' && Array.isArray(v.values)) return new Set(v.values);
        return v;
      });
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
        engine.nodes.set(n.id, n);
      });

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
! # JASPE PACKET TRACER GOD EDITION - TOPOLOGY PROVISIONING PACKAGE   #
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

}

window.ExportImportManager = ExportImportManager;
