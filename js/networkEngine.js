/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - ADVANCED SIMULATION ENGINE
   ========================================================================== */

class NetworkEngine {
  constructor() {
    this.nodes = new Map(); // id -> node object
    this.links = [];       // array of link objects
    this.packetQueue = []; // active packets in simulation
    this.packetHistory = []; // Wireshark log
    this.diagnostics = []; // list of active real-time errors
    this.isSimulating = true;
    this.simSpeed = 1.0;
    this.nextPacketId = 1;
    this.macCounter = 100;
    this.notes = []; // Sticky notes on canvas
    this.conduits = new Map(); // id -> conduit structured cabling object
    this.emiSources = new Map(); // id -> EMI electromagnetic interference noise source
  }

  addNote(text, x, y, isLabNote = false) {
    const id = 'note_' + Math.random().toString(36).substr(2, 9);
    const isLab = isLabNote || (typeof text === 'string' && (text.startsWith('Práctica') || text.startsWith('EXAMEN') || text.startsWith('Laboratorio') || text.startsWith('Prctica')));
    const note = { id, text: text || 'Nota de Red', x: x || 300, y: y || 300, color: '#fef08a', isLabNote: isLab };
    this.notes.push(note);
    return note;
  }

  clearLabNotes() {
    this.notes = (this.notes || []).filter(n => !n.isLabNote);
  }

  deleteNote(id) {
    this.notes = this.notes.filter(n => n.id !== id);
  }


  // =========================================================================
  // STRUCTURED CABLING & CONDUIT INFRASTRUCTURE (CANALETAS & TUBOS EMT)
  // =========================================================================
  addConduit(data) {
    const id = data.id || ('conduit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
    const conduit = {
      id,
      type: data.type || 'raceway_pvc',
      name: data.name || (data.type === 'conduit_emt' ? 'Tubo Conduit EMT 3/4"' : (data.type === 'cable_tray' ? 'Bandeja Portacables' : 'Canaleta PVC 40x25mm')),
      points: data.points ? data.points.map(p => ({ x: Math.round(p.x), y: Math.round(p.y) })) : [],
      capacity: 10,
      cables: data.cables ? [...data.cables] : new Array(10).fill(null),
      lengthMeters: data.lengthMeters || 0
    };
    while (conduit.cables.length < 10) conduit.cables.push(null);
    if (this.conduits) {
      this.conduits.set(id, conduit);
    }
    return conduit;
  }

  deleteConduit(id) {
    if (!this.conduits) return false;
    // Release enclosed cables cleanly
    if (this.links) {
      this.links.forEach(l => {
        if (l.enclosedInConduitId === id) {
          l.enclosedInConduitId = null;
          l.isProtected = false;
          l.waypoints = [];
        }
      });
    }
    return this.conduits.delete(id);
  }

  getConduit(id) {
    return this.conduits ? this.conduits.get(id) : null;
  }

  assignCableToConduit(conduitId, slotIdx, linkId) {
    const c = this.getConduit(conduitId);
    if (!c || slotIdx < 0 || slotIdx >= 10) return false;
    while (c.cables.length < 10) c.cables.push(null);
    c.cables[slotIdx] = linkId;
    const link = this.links ? this.links.find(l => l.id === linkId) : null;
    if (link) {
      link.enclosedInConduitId = conduitId;
      link.isProtected = true;
    }
    return true;
  }

  removeCableFromConduit(conduitId, slotIdx) {
    const c = this.getConduit(conduitId);
    if (!c || slotIdx < 0 || slotIdx >= 10) return false;
    const oldLinkId = c.cables[slotIdx];
    c.cables[slotIdx] = null;
    if (oldLinkId) {
      const stillInConduit = c.cables.some(id => id === oldLinkId);
      if (!stillInConduit && this.links) {
        const link = this.links.find(l => l.id === oldLinkId);
        if (link && link.enclosedInConduitId === conduitId) {
          link.enclosedInConduitId = null;
          link.isProtected = false;
          link.waypoints = [];
        }
      }
    }
    return true;
  }


  // =========================================================================
  // EMI (ELECTROMAGNETIC INTERFERENCE) & FARADAY SHIELDING PHYSICS
  // =========================================================================
  addEmiSource(data = {}) {
    const id = data.id || ('emi_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
    const source = {
      id,
      name: data.name || 'Motor Trifásico / Transformador de Potencia',
      x: Math.round(data.x || 400),
      y: Math.round(data.y || 300),
      radius: data.radius || 160, // ~8 meters radius
      intensity: data.intensity || 75, // 75% field strength
      active: data.active !== false
    };
    if (this.emiSources) {
      this.emiSources.set(id, source);
    }
    return source;
  }

  deleteEmiSource(id) {
    if (!this.emiSources) return false;
    return this.emiSources.delete(id);
  }

  getEmiSource(id) {
    return this.emiSources ? this.emiSources.get(id) : null;
  }

  checkLinkEmiInterference(link) {
    if (!link || !this.emiSources || this.emiSources.size === 0) return { interfered: false };
    const srcNode = this.nodes.get(link.srcNodeId);
    const dstNode = this.nodes.get(link.dstNodeId);
    if (!srcNode || !dstNode) return { interfered: false };

    // Check if cable is protected by a metallic EMT conduit (Faraday cage effect)
    let isFaradayShielded = false;
    if (link.enclosedInConduitId && this.conduits) {
      const conduit = this.conduits.get(link.enclosedInConduitId);
      if (conduit && conduit.type === 'conduit_emt') {
        isFaradayShielded = true;
      }
    }

    // Fiber optic cables are dielectric and completely immune to EMI
    if (link.cableType === 'fiber') {
      isFaradayShielded = true;
    }

    const pts = [{ x: srcNode.x, y: srcNode.y }, ...(link.waypoints || []), { x: dstNode.x, y: dstNode.y }];

    for (const emi of this.emiSources.values()) {
      if (!emi.active) continue;
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
        let t = 0;
        if (l2 > 0) {
          t = ((emi.x - p1.x) * (p2.x - p1.x) + (emi.y - p1.y) * (p2.y - p1.y)) / l2;
          t = Math.max(0, Math.min(1, t));
        }
        const projX = p1.x + t * (p2.x - p1.x);
        const projY = p1.y + t * (p2.y - p1.y);
        const dist = Math.hypot(emi.x - projX, emi.y - projY);

        if (dist <= emi.radius) {
          if (isFaradayShielded) {
            return { interfered: true, shielded: true, emiSource: emi, dist };
          } else {
            // Unshielded UTP (bare or inside PVC conduit): suffers packet drop / corruption
            const dropRate = 0.20 + (1 - dist / emi.radius) * 0.60; // 20% to 80% drop rate
            return { interfered: true, shielded: false, emiSource: emi, dist, dropChance: dropRate };
          }
        }
      }
    }
    return { interfered: false };
  }

  sendGratuitousArp(nodeId, ifaceName) {
    const node = this.nodes.get(nodeId);
    if (!node || !node.powerOn) return;
    const iface = node.interfaces?.[ifaceName];
    if (!iface || !iface.ip) return;

    const garpPkt = {
      id: this.nextPacketId++,
      type: 'ARP',
      protocol: 'Gratuitous ARP (Announcement)',
      srcNodeId: nodeId,
      srcPort: ifaceName,
      srcIp: iface.ip,
      srcMac: iface.mac,
      dstNodeId: null,
      dstIp: iface.ip,
      dstMac: 'FF:FF:FF:FF:FF:FF',
      status: 'SUCCESS',
      time: new Date().toLocaleTimeString(),
      payload: { isGratuitous: true, op: 'REPLY_ANNOUNCE' }
    };
    this.packetHistory.unshift(garpPkt);

    // Refresh neighbor ARP tables and switch MAC tables
    this.nodes.forEach(n => {
      if (n.id !== nodeId && n.powerOn) {
        if (n.arpTable && n.arpTable instanceof Map) {
          n.arpTable.set(iface.ip, { mac: iface.mac, timestamp: Date.now() });
        }
      }
    });
  }

  generateMAC() {
    this.macCounter++;
    const hex = this.macCounter.toString(16).padStart(4, '0');
    return `00:50:79:66:${hex.substring(0, 2)}:${hex.substring(2, 4)}`;
  }


  insertModule(nodeId, slotIndex, moduleKey) {
    const node = this.nodes.get(nodeId);
    if (!node) return { error: `Dispositivo "${nodeId}" no encontrado.` };
    if (node.powerOn) {
      return { error: '⚠️ No se puede insertar un módulo mientras el equipo está encendido. Apague el interruptor de energía (Power Switch: OFF) primero.' };
    }
    const cat = window.CISCO_MODULES || {};
    const mod = cat[moduleKey];
    if (!mod) return { error: `Módulo "${moduleKey}" no existe en el catálogo Cisco.` };
    if (!node.slots || !node.slots[slotIndex]) return { error: `Ranura ${slotIndex} no existe en ${node.name}.` };

    const slot = node.slots[slotIndex];
    if (slot.module && slot.module !== 'COVER-PLATE') {
      return { error: `La ranura ${slot.name} ya tiene instalado el módulo ${slot.module}. Retíralo antes.` };
    }

    slot.module = mod.key;
    slot.moduleName = mod.name;
    slot.interfaces = [];

    mod.ports.forEach(pName => {
      if (!node.interfaces[pName]) {
        node.interfaces[pName] = {
          name: pName,
          ip: '',
          subnet: '255.255.255.0',
          gateway: '',
          mac: this.generateMAC(),
          status: 'DOWN', // Initialized DOWN because power is off
          connectedTo: null,
          vlan: 1,
          mode: 'access',
          moduleSource: mod.key
        };
        slot.interfaces.push(pName);
      }
    });

    return {
      success: true,
      message: `✅ Módulo ${mod.name} insertado en ${slot.name} de ${node.name}. Interfaces creadas: ${slot.interfaces.join(', ') || 'Ninguna (Tapa)'}.`
    };
  }

  removeModule(nodeId, slotIndex) {
    const node = this.nodes.get(nodeId);
    if (!node) return { error: `Dispositivo "${nodeId}" no encontrado.` };
    if (node.powerOn) {
      return { error: '⚠️ No se puede retirar un módulo mientras el equipo está encendido. Apague el interruptor de energía (Power Switch: OFF) primero.' };
    }
    if (!node.slots || !node.slots[slotIndex]) return { error: `Ranura ${slotIndex} no existe.` };
    const slot = node.slots[slotIndex];
    if (!slot.module) return { error: `La ranura ${slot.name} ya está vacía.` };

    const prevMod = slot.module;
    // Disconnect any links attached to this module's interfaces
    (slot.interfaces || []).forEach(pName => {
      this.links = this.links.filter(l => !((l.node1.id === node.id && l.port1 === pName) || (l.node2.id === node.id && l.port2 === pName)));
      delete node.interfaces[pName];
    });

    slot.module = null;
    slot.moduleName = null;
    slot.interfaces = [];

    return { success: true, message: `🗑️ Módulo ${prevMod} retirado de ${slot.name} en ${node.name}.` };
  }

  createNode(typeKey, x, y, customName = null) {
    let spec = DEVICE_TYPES[typeKey] || (typeKey && DEVICE_TYPES[typeKey.toUpperCase()]);
    if (!spec && typeof typeKey === 'string') {
      const lower = typeKey.toLowerCase().replace(/[-_\s]/g, '');
      for (const k in DEVICE_TYPES) {
        if (!DEVICE_TYPES[k]) continue;
        const kClean = k.toLowerCase().replace(/[-_\s]/g, '');
        const typeClean = (DEVICE_TYPES[k].type || '').toLowerCase().replace(/[-_\s]/g, '');
        if (kClean === lower || typeClean === lower || kClean.startsWith(lower) || typeClean.startsWith(lower) || (lower.includes('wifi') && (kClean.includes('homerouter') || kClean.includes('tenda')))) {
          spec = DEVICE_TYPES[k];
          break;
        }
      }
    }
    if (!spec) spec = DEVICE_TYPES.PC;
    const id = 'node_' + Math.random().toString(36).substr(2, 9);

    let name = customName || spec.name;
    let count = 0;
    this.nodes.forEach(n => {
      if (n.name === name || n.name.startsWith(name + ' (')) count++;
    });
    if (count > 0 && !customName) {
      name = `${spec.name} (${count + 1})`;
    }

    const interfaces = {};
    const defaultPorts = spec.defaultPorts || (spec.interfaces ? Object.keys(spec.interfaces) : ['GigabitEthernet0/0', 'FastEthernet0/1', 'Wlan0']);
    defaultPorts.forEach(portName => {
      const existingIfc = spec.interfaces && spec.interfaces[portName];
      interfaces[portName] = {
        name: portName,
        ip: '',
        subnet: '255.255.255.0',
        gateway: '',
        mac: this.generateMAC(),
        status: existingIfc?.status || 'UP',
        type: existingIfc?.type || (portName.toLowerCase().startsWith('wl') ? 'wireless' : 'copper'),
        connectedTo: null,
        vlan: 1,
        mode: 'access', // 'access' or 'trunk'
        allowedVlans: '1-4094'
      };
    });

    const node = {
      id,
      name,
      modelName: spec.name,
      type: spec.type,
      category: spec.category,
      layer: spec.layer,
      icon: spec.icon || '🖥',
      color: spec.color,
      x: (x !== undefined && x !== null && !isNaN(x)) ? Number(x) : 200,
      y: (y !== undefined && y !== null && !isNaN(y)) ? Number(y) : 200,
      powerOn: true,
      interfaces,
      slots: (function () {
        const sl = [];
        if (spec.category === 'routers' || (spec.type && spec.type.includes('router'))) {
          sl.push({ slotId: 0, name: 'Slot 0 (EHWIC 0)', module: (interfaces['Serial0/0/0'] ? 'HWIC-2T' : null), moduleName: (interfaces['Serial0/0/0'] ? 'HWIC-2T (2-Port Serial WAN)' : null), interfaces: (interfaces['Serial0/0/0'] ? ['Serial0/0/0', 'Serial0/0/1'].filter(p => interfaces[p]) : []) });
          sl.push({ slotId: 1, name: 'Slot 1 (EHWIC 1)', module: (interfaces['Serial0/1/0'] ? 'WIC-1T' : null), moduleName: (interfaces['Serial0/1/0'] ? 'WIC-1T (1-Port Serial WAN)' : null), interfaces: (interfaces['Serial0/1/0'] ? ['Serial0/1/0'] : []) });
          sl.push({ slotId: 2, name: 'Slot 2 (EHWIC 2)', module: null, moduleName: null, interfaces: [] });
          sl.push({ slotId: 3, name: 'Slot 3 (EHWIC 3)', module: null, moduleName: null, interfaces: [] });
        } else if (spec.category === 'switches' || (spec.type && spec.type.includes('switch'))) {
          sl.push({ slotId: 0, name: 'Uplink Bay 1 (SFP 1)', module: 'GLC-LH-SMD', moduleName: 'GLC-LH-SMD (1Gbps SFP Fibra)', interfaces: ['GigabitEthernet0/1'] });
          sl.push({ slotId: 1, name: 'Uplink Bay 2 (SFP 2)', module: null, moduleName: null, interfaces: [] });
        } else if (spec.category === 'hosts' || (spec.type && (spec.type.includes('pc') || spec.type.includes('laptop') || spec.type.includes('server')))) {
          sl.push({ slotId: 0, name: 'NIC Expansion Bay', module: null, moduleName: null, interfaces: [] });
        }
        return sl;
      })(),
      // Advanced Switch & Router Features
      vlanDatabase: [
        { id: 1, name: 'default' },
        { id: 10, name: 'Ventas' },
        { id: 20, name: 'Ingenieria' },
        { id: 30, name: 'Gestion' }
      ],
      routingTable: [], // Array of { destination, mask, nextHop, interface, proto: 'C'|'S'|'O'|'R' }
      ospfConfig: { processId: 1, routerId: '1.1.1.1', networks: [] },
      ripConfig: { enabled: false, version: 2, networks: [] },
      eigrpConfig: { as: 1, networks: [], autoSummary: true },
      bgpConfig: { as: null, neighbors: [], networks: [] },
      etherChannels: new Map(),
      portSecurityConfig: new Map(),
      vtpConfig: { mode: 'server', domain: 'cisco', password: '', revision: 1, version: 2 },
      stpConfig: { mode: 'pvst', portfastDefault: false, bpduGuard: false },
      dhcpSnooping: { enabled: false, vlans: [1], trustedPorts: new Set() },
      arpInspection: { vlans: new Set() },
      hsrpConfig: new Map(),
      vrrpConfig: new Map(),
      natConfig: { insideIfaces: new Set(), outsideIfaces: new Set(), static: [], pools: new Map(), overloads: [], translations: [] },
      ipv6Config: { unicastRouting: false, interfaces: {}, routes: [], ospf: { processId: 1, areas: [] }, rip: [] },
      cryptoConfig: { isakmpPolicies: [], isakmpKeys: [], transformSets: new Map(), cryptoMaps: new Map() },
      tunnels: new Map(),
      telephonyService: { enabled: false, maxEphones: 10, maxDn: 10, ipSource: null, ephones: new Map(), dns: new Map(), dialPeers: [] },
      serialConfig: new Map(),
      frameRelayConfig: { encapsulation: false, lmiType: 'cisco', maps: [] },
      services: {
        dhcp: { enabled: true, poolName: 'LAN_POOL', network: '192.168.1.0', mask: '255.255.255.0', startIp: '192.168.1.100', gateway: '192.168.1.1', dns: '192.168.1.100' },
        dns: { enabled: true, records: { 'cisco.com': '192.168.1.100', 'jaspe.net': '192.168.1.101' } },
        web: { enabled: true, title: 'Portal Web Corporativo Jaspe' }
      },
      macTable: new Map(),
      arpTable: new Map(),
      cliState: {
        mode: 'user',
        currentInterface: null,
        hostname: name.replace(/\s+/g, '_')
      },
      // Isolated terminal buffers and command history per device
      cliScreenBuffer: spec.category === 'routers'
        ? `<div class="cli-line sys-msg">Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)</div><div class="cli-line sys-msg">Technical Support: http://www.cisco.com/techsupport</div><div class="cli-line sys-msg">Router ${name} ready. Press RETURN to get started!</div>`
        : (spec.category === 'switches'
          ? `<div class="cli-line sys-msg">Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4, RELEASE SOFTWARE (fc1)</div><div class="cli-line sys-msg">Technical Support: http://www.cisco.com/techsupport</div><div class="cli-line sys-msg">Switch ${name} ready. Press RETURN to get started!</div>`
          : `<div class="cli-line sys-msg">Cisco Packet Tracer Host Shell [Version 8.2]</div><div class="cli-line sys-msg">(c) Dispositivo Terminal ${name}. Escribe "help" o "ipconfig".</div>`),
      cliHistory: [],
      cmdScreenHistory: `<div>Microsoft Windows [Versión 10.0.19045]</div><div>(c) Jaspe Packet Tracer Command Line Simulator. Todos los derechos reservados.</div><div style="color:#64748b;font-size:11px;margin-bottom:8px">Escribe 'help' para ver comandos disponibles (ipconfig, ping, tracert, cls, exit).</div>`,
      cmdHistory: []
    };

    this.nodes.set(id, node);
    this.runDiagnostics();
    return node;
  }

  deleteNode(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return;

    Object.values(node.interfaces).forEach(iface => {
      if (iface.connectedTo) {
        this.disconnectLink(nodeId, iface.name);
      }
    });

    this.nodes.delete(nodeId);
    this.runDiagnostics();

    if (typeof this.onNodeDeleted === 'function') {
      try {
        this.onNodeDeleted(nodeId);
      } catch (err) {
        console.error('Error in networkEngine.onNodeDeleted:', err);
      }
    }
  }

  autoAssignIP(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return;

    let index = 1;
    this.nodes.forEach(n => { if (n.id !== nodeId) index++; });

    Object.values(node.interfaces).forEach(iface => {
      if (!iface.ip) {
        if (node.layer === 3) {
          iface.ip = `192.168.${index}.1`;
        } else {
          iface.ip = `192.168.1.${10 + index}`;
          iface.gateway = '192.168.1.1';
        }
      }
    });

    this.runDiagnostics();
  }

  connectNodes(srcNodeId, srcPort, dstNodeId, dstPort, cableType = 'straight', waypoints = []) {
    return this.connectPorts(srcNodeId, srcPort, dstNodeId, dstPort, cableType, waypoints);
  }

  connectPorts(srcNodeId, srcPort, dstNodeId, dstPort, cableType = 'straight', waypoints = []) {
    const srcNode = this.nodes.get(srcNodeId);
    const dstNode = this.nodes.get(dstNodeId);
    if (!srcNode || !dstNode) return false;

    const srcIface = srcNode.interfaces[srcPort];
    const dstIface = dstNode.interfaces[dstPort];
    if (!srcIface || !dstIface) return false;

    if (cableType !== 'wireless') {
      if (srcIface.connectedTo) this.disconnectLink(srcNodeId, srcPort);
      if (dstIface.connectedTo) this.disconnectLink(dstNodeId, dstPort);

      srcIface.connectedTo = { nodeId: dstNodeId, portName: dstPort };
      dstIface.connectedTo = { nodeId: srcNodeId, portName: srcPort };
    } else {
      srcIface.connectedTo = { nodeId: dstNodeId, portName: dstPort };
      if (!dstIface.connectedTo) {
        dstIface.connectedTo = { nodeId: srcNodeId, portName: srcPort };
      }
    }

    // Auto-determine optimal cable medium based on ports and device layers
    const resolvedCableType = cableType === 'wireless'
      ? 'wireless'
      : this.determineOptimalCableType(srcNode, srcPort, dstNode, dstPort, cableType);

    const linkId = `link_${srcNodeId}_${srcPort}_${dstNodeId}_${dstPort}`;
    const linkObj = {
      id: linkId,
      srcNodeId,
      srcPort,
      dstNodeId,
      dstPort,
      cableType: resolvedCableType,
      waypoints: Array.isArray(waypoints) ? [...waypoints] : [],
      status: (Boolean(srcNode?.powerOn) && srcIface.status === 'UP' && Boolean(dstNode?.powerOn) && dstIface.status === 'UP') ? 'UP' : 'DOWN',
      stpStatus: 'FORWARDING'
    };
    this.links.push(linkObj);

    // Auto-enclose cable if drawn over an existing conduit
    if (window.app?.checkCableEnclosureInExistingConduits) {
      window.app.checkCableEnclosureInExistingConduits(linkObj);
    }

    this.runDiagnostics();
    return true;
  }

  disconnectLink(nodeId, portName) {
    const node = this.nodes.get(nodeId);
    if (!node) return;

    const iface = node.interfaces[portName];
    if (!iface || !iface.connectedTo) return;

    const peerNodeId = iface.connectedTo.nodeId;
    const peerPortName = iface.connectedTo.portName;

    const peerNode = this.nodes.get(peerNodeId);
    if (peerNode && peerNode.interfaces[peerPortName]) {
      peerNode.interfaces[peerPortName].connectedTo = null;
    }

    iface.connectedTo = null;

    this.links = this.links.filter(l =>
      !(l.srcNodeId === nodeId && l.srcPort === portName) &&
      !(l.dstNodeId === nodeId && l.dstPort === portName)
    );

    this.runDiagnostics();
    this.updateLinkStatuses();
  }

  removeWirelessLinksFor(clientNodeId) {
    const before = this.links.length;
    this.links = this.links.filter(l => !(l.cableType === 'wireless' && (l.srcNodeId === clientNodeId || l.dstNodeId === clientNodeId)));
    const client = this.nodes.get(clientNodeId);
    if (client) {
      Object.values(client.interfaces || {}).forEach(ifc => {
        if (ifc.type === 'wireless' || ifc.name.toLowerCase().startsWith('w')) {
          ifc.connectedTo = null;
        }
      });
    }
    if (this.links.length !== before) {
      this.updateLinkStatuses();
    }
  }

  ensureWirelessLink(clientNodeId, apNodeId) {
    const client = this.nodes.get(clientNodeId);
    const ap = this.nodes.get(apNodeId);
    if (!client || !ap || !client.powerOn || !ap.powerOn) return false;

    const existing = this.links.find(l =>
      l.cableType === 'wireless' &&
      ((l.srcNodeId === clientNodeId && l.dstNodeId === apNodeId) ||
        (l.dstNodeId === clientNodeId && l.srcNodeId === apNodeId))
    );
    if (existing) return true;

    this.removeWirelessLinksFor(clientNodeId);

    const pickWirelessPort = (node) => {
      const names = Object.keys(node.interfaces || {});
      return names.find(n => n.toLowerCase().startsWith('wireless') || n.toLowerCase().startsWith('wlan') || n.toLowerCase().startsWith('radio'))
        || names.find(n => n.toLowerCase().includes('eth'))
        || names[0];
    };

    const clientPort = pickWirelessPort(client);
    const apPort = pickWirelessPort(ap);
    if (!clientPort || !apPort) return false;

    if (client.interfaces[clientPort]) client.interfaces[clientPort].status = 'UP';
    if (ap.interfaces[apPort]) ap.interfaces[apPort].status = 'UP';
    return this.connectPorts(clientNodeId, clientPort, apNodeId, apPort, 'wireless');
  }

  deleteLink(linkId) {
    const link = this.links.find(l => l.id === linkId);
    if (!link) return false;
    this.disconnectLink(link.srcNodeId, link.srcPort);
    this.updateLinkStatuses();
    return true;
  }

  // Cisco IOS Authentic Running Config Generator (Comprehensive 1:1 Packet Tracer Match)
  getRunningConfig(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return '! No device found';

    const hostname = node.cliState?.hostname || node.name || 'Router';
    let config = `!\n! Running configuration for ${hostname}\n!\nversion 15.2\nservice timestamps debug datetime msec\nservice timestamps log datetime msec\n`;

    if (node.securityConfig?.servicePasswordEncryption) {
      config += 'service password-encryption\n';
    } else {
      config += 'no service password-encryption\n';
    }

    config += `!\nhostname ${hostname}\n!\n`;

    if (node.securityConfig?.bannerMotd) {
      config += `banner motd #${node.securityConfig.bannerMotd}#\n!\n`;
    }
    if (node.securityConfig?.enableSecret) {
      config += `enable secret ${node.securityConfig.enableSecret}\n!\n`;
    }
    if (node.ipv6Config?.unicastRouting) {
      config += 'ipv6 unicast-routing\n!\n';
    }
    if (node.vtpConfig) {
      config += `vtp domain ${node.vtpConfig.domain || 'cisco'}\nvtp mode ${node.vtpConfig.mode || 'server'}\n!\n`;
    }

    // ISAKMP & IPsec
    if (node.cryptoConfig?.isakmpPolicies?.length > 0) {
      node.cryptoConfig.isakmpPolicies.forEach(pol => {
        config += `crypto isakmp policy ${pol.id || 10}\n encr ${pol.encr || 'aes'}\n hash ${pol.hash || 'sha'}\n authentication pre-share\n group 2\n!\n`;
      });
    }
    if (node.cryptoConfig?.isakmpKeys?.length > 0) {
      node.cryptoConfig.isakmpKeys.forEach(k => {
        config += `crypto isakmp key ${k.key} address ${k.peer}\n`;
      });
      config += '!\n';
    }
    if (node.cryptoConfig?.transformSets?.size > 0) {
      node.cryptoConfig.transformSets.forEach((ts, name) => {
        config += `crypto ipsec transform-set ${name} ${ts.t1} ${ts.t2}\n!\n`;
      });
    }

    // VLANs
    if (node.vlanDatabase) {
      node.vlanDatabase.forEach(v => {
        if (v.id !== 1) config += `vlan ${v.id}\n name ${v.name}\n!\n`;
      });
    }

    // Interfaces
    Object.values(node.interfaces).forEach(iface => {
      config += `interface ${iface.name}\n`;
      if (iface.description) config += ` description ${iface.description}\n`;
      if (iface.ip) {
        config += ` ip address ${iface.ip} ${iface.subnet || '255.255.255.0'}\n`;
      } else if (node.layer === 2) {
        config += ` switchport mode ${iface.mode || 'access'}\n`;
        if ((iface.mode || 'access') === 'access') config += ` switchport access vlan ${iface.vlan || 1}\n`;
      }
      if (iface.ipv6) config += ` ipv6 address ${iface.ipv6}\n`;
      if (iface.ipv6LinkLocal) config += ` ipv6 address ${iface.ipv6LinkLocal} link-local\n`;
      if (node.natConfig?.insideIfaces?.has(iface.name)) config += ' ip nat inside\n';
      if (node.natConfig?.outsideIfaces?.has(iface.name)) config += ' ip nat outside\n';
      if (iface.portfast) config += ' spanning-tree portfast\n';
      if (iface.bpduGuard) config += ' spanning-tree bpduguard enable\n';
      if (iface.cryptoMap) config += ` crypto map ${iface.cryptoMap}\n`;
      if (iface.tunnelSource) config += ` tunnel source ${iface.tunnelSource}\n`;
      if (iface.tunnelDestination) config += ` tunnel destination ${iface.tunnelDestination}\n`;
      if (iface.tunnelMode) config += ` tunnel mode ${iface.tunnelMode}\n`;
      if (node.serialConfig?.has(iface.name)) config += ` clock rate ${node.serialConfig.get(iface.name).clockRate}\n`;
      if (iface.encapsulation === 'frame-relay') config += ' encapsulation frame-relay\n';

      // Port Security
      if (node.portSecurityConfig?.get(iface.name)?.enabled) {
        const sec = node.portSecurityConfig.get(iface.name);
        config += ` switchport port-security\n switchport port-security maximum ${sec.maximum || 1}\n switchport port-security violation ${sec.violation || 'shutdown'}\n`;
        if (sec.sticky) config += ' switchport port-security mac-address sticky\n';
      }

      // HSRP
      node.hsrpConfig?.forEach(h => {
        if (h.iface === iface.name) {
          config += ` standby ${h.grp} ip ${h.vip}\n standby ${h.grp} priority ${h.priority}\n`;
          if (h.preempt) config += ` standby ${h.grp} preempt\n`;
        }
      });

      if (iface.status === 'DOWN') config += ' shutdown\n';
      config += '!\n';
    });

    // NAT Rules
    if (node.natConfig?.static?.length > 0) {
      node.natConfig.static.forEach(st => {
        config += `ip nat inside source static ${st.localIp} ${st.globalIp}\n`;
      });
    }
    if (node.natConfig?.overloads?.length > 0) {
      node.natConfig.overloads.forEach(ov => {
        config += `ip nat inside source list ${ov.acl} interface ${ov.target} overload\n`;
      });
    }

    // Routing Protocols
    if (node.routingTable?.length > 0) {
      node.routingTable.forEach(r => {
        if (r.proto === 'S') config += `ip route ${r.destination} ${r.mask} ${r.nextHop}\n`;
      });
    }
    if (node.ipv6Config?.routes?.length > 0) {
      node.ipv6Config.routes.forEach(r => {
        config += `ipv6 route ${r.prefix} ${r.nextHop}\n`;
      });
    }
    if (node.ospfConfig?.networks?.length > 0) {
      config += `router ospf ${node.ospfConfig.processId}\n`;
      if (node.ospfConfig.routerId) config += ` router-id ${node.ospfConfig.routerId}\n`;
      node.ospfConfig.networks.forEach(net => {
        config += ` network ${net.network} ${net.wildcard} area ${net.area}\n`;
      });
      config += '!\n';
    }
    if (node.eigrpConfig?.networks?.length > 0) {
      config += `router eigrp ${node.eigrpConfig.as}\n`;
      node.eigrpConfig.networks.forEach(net => {
        config += ` network ${net.network} ${net.wildcard || '0.0.0.255'}\n`;
      });
      if (!node.eigrpConfig.autoSummary) config += ' no auto-summary\n';
      config += '!\n';
    }
    if (node.bgpConfig?.as) {
      config += `router bgp ${node.bgpConfig.as}\n`;
      node.bgpConfig.neighbors.forEach(nbr => {
        config += ` neighbor ${nbr.ip} remote-as ${nbr.remoteAs}\n`;
      });
      node.bgpConfig.networks.forEach(net => {
        config += ` network ${net.network} mask ${net.mask}\n`;
      });
      config += '!\n';
    }
    if (node.telephonyService?.enabled) {
      config += `telephony-service\n max-ephones ${node.telephonyService.maxEphones}\n max-dn ${node.telephonyService.maxDn}\n`;
      if (node.telephonyService.ipSource) config += ` ip source-address ${node.telephonyService.ipSource} port 2000\n`;
      config += ' auto assign 1 to 5\n!\n';
    }

    config += '!\nline con 0\nline vty 0 4\n login\n transport input ssh\n!\nend\n';
    return config;
  }


  determineOptimalCableType(srcNode, srcPort, dstNode, dstPort, requestedType = null) {
    if (!srcNode || !dstNode) return requestedType || 'straight';

    const sPort = (srcPort || '').toLowerCase();
    const dPort = (dstPort || '').toLowerCase();

    // 1. Serial interfaces (Serial0/0/0, Se0/1/0, etc.)
    const isSrcSerial = sPort.startsWith('se') || sPort.includes('serial');
    const isDstSerial = dPort.startsWith('se') || dPort.includes('serial');
    if (isSrcSerial && isDstSerial) {
      return 'serial';
    }

    // 2. Console / RS232 Management port
    const isSrcConsole = sPort.includes('console') || sPort.includes('rs232');
    const isDstConsole = dPort.includes('console') || dPort.includes('rs232');
    if (isSrcConsole || isDstConsole) {
      return 'console';
    }

    // 3. Fiber Optic (SFP / 1000BASE-SX / LX)
    const isSrcFiber = sPort.includes('fiber') || sPort.includes('sfp');
    const isDstFiber = dPort.includes('fiber') || dPort.includes('sfp');
    if (isSrcFiber && isDstFiber) {
      return 'fiber';
    }

    // 4. Coaxial
    if (sPort.includes('coax') || dPort.includes('coax')) {
      return 'coaxial';
    }

    // 5. Ethernet / FastEthernet / GigabitEthernet (Twisted Pair Copper)
    const isSrcHost = srcNode.category === 'pc' || srcNode.category === 'laptop' || srcNode.category === 'server' || (srcNode.type || '').toLowerCase().includes('pc');
    const isDstHost = dstNode.category === 'pc' || dstNode.category === 'laptop' || dstNode.category === 'server' || (dstNode.type || '').toLowerCase().includes('pc');
    const isSrcSwitch = srcNode.category === 'switch' || (srcNode.type || '').toLowerCase().includes('switch');
    const isDstSwitch = dstNode.category === 'switch' || (dstNode.type || '').toLowerCase().includes('switch');
    const isSrcRouter = srcNode.category === 'router' || (srcNode.type || '').toLowerCase().includes('router');
    const isDstRouter = dstNode.category === 'router' || (dstNode.type || '').toLowerCase().includes('router');

    // Classic CCNA Physical Layer Rules:
    // DTE to DTE / Same OSI Layer requires Crossover:
    // - Host to Host (PC <-> PC, PC <-> Server)
    // - Switch to Switch
    // - Router to Router (via Ethernet)
    // - Router to Host (both DTE layer 3 devices in classic standard)
    if ((isSrcHost && isDstHost) || (isSrcSwitch && isDstSwitch) || (isSrcRouter && isDstRouter) || (isSrcRouter && isDstHost) || (isSrcHost && isDstRouter)) {
      return 'crossover';
    }

    // Heterogeneous / DTE to DCE (Switch to Host, Switch to Router) requires Straight-Through:
    if ((isSrcSwitch && isDstHost) || (isSrcHost && isDstSwitch) || (isSrcSwitch && isDstRouter) || (isSrcRouter && isDstSwitch)) {
      return 'straight';
    }

    return requestedType || 'straight';
  }


  // =========================================================================
  // CCNA / CCNP PROTOCOL STATE MACHINES (OSPF SPF, HSRP, ETHERCHANNEL)
  // =========================================================================

  ipToLong(ip) {
    if (!ip) return 0;
    return ip.trim().split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
  }

  longToIp(long) {
    return [
      (long >>> 24) & 255,
      (long >>> 16) & 255,
      (long >>> 8) & 255,
      long & 255
    ].join('.');
  }

  calculateSubnetNetwork(ip, mask) {
    if (!ip || !mask) return '0.0.0.0';
    return this.longToIp(this.ipToLong(ip) & this.ipToLong(mask));
  }

  subnetMaskToCIDR(mask) {
    if (!mask) return 24;
    const binary = this.ipToLong(mask).toString(2);
    return (binary.match(/1/g) || []).length;
  }

  areSubnetNeighbors(ip1, ip2, mask) {
    if (!ip1 || !ip2 || !mask) return false;
    return this.calculateSubnetNetwork(ip1, mask) === this.calculateSubnetNetwork(ip2, mask);
  }

  ipMatchesWildcard(ip, network, wildcard) {
    if (!ip || !network) return false;
    const ipLong = this.ipToLong(ip);
    const netLong = this.ipToLong(network);
    const wildLong = this.ipToLong(wildcard || '0.0.0.255');
    const maskLong = (~wildLong) >>> 0;
    return (ipLong & maskLong) === (netLong & maskLong);
  }

  recomputeOSPF() {
    const routers = Array.from(this.nodes.values()).filter(n =>
      n.powerOn && (n.category === 'routers' || (n.type && n.type.toLowerCase().includes('router')))
    );

    routers.forEach(r => {
      r.ospfNeighbors = [];
      if (r.routingTable) {
        r.routingTable = r.routingTable.filter(route => route.proto !== 'O');
      }
    });

    const activeOspfIfaces = new Map();
    routers.forEach(r => {
      const list = [];
      const routerId = r.ospfConfig?.routerId || Object.values(r.interfaces)[0]?.ip || '1.1.1.1';
      if (r.ospfConfig?.networks?.length > 0) {
        Object.values(r.interfaces).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            for (const net of r.ospfConfig.networks) {
              if (this.ipMatchesWildcard(ifc.ip, net.network, net.wildcard || '0.0.0.255')) {
                list.push({ iface: ifc, area: net.area || 0, routerId });
                break;
              }
            }
          }
        });
      }
      activeOspfIfaces.set(r.id, list);
    });

    const ospfAdjacencies = [];
    this.links.forEach(l => {
      if (l.isFaulted || l.status === 'DOWN') return;
      const listA = activeOspfIfaces.get(l.srcNodeId) || [];
      const listB = activeOspfIfaces.get(l.dstNodeId) || [];
      const ifA = listA.find(item => item.iface.name === l.srcPort);
      const ifB = listB.find(item => item.iface.name === l.dstPort);
      if (ifA && ifB && ifA.area === ifB.area && this.areSubnetNeighbors(ifA.iface.ip, ifB.iface.ip, ifA.iface.subnet)) {
        const nodeA = this.nodes.get(l.srcNodeId);
        const nodeB = this.nodes.get(l.dstNodeId);
        let cost = 1;
        if (l.cableType === 'serial') cost = 64;
        else if (l.srcPort.toLowerCase().includes('fast')) cost = 10;

        const isBGreater = ifB.routerId > ifA.routerId;
        const stateForA = isBGreater ? 'FULL/DR' : 'FULL/BDR';
        const stateForB = isBGreater ? 'FULL/BDR' : 'FULL/DR';

        nodeA.ospfNeighbors.push({
          neighborId: ifB.routerId,
          priority: 1,
          state: stateForA,
          deadTime: '00:00:36',
          address: ifB.iface.ip,
          interface: ifA.iface.name,
          area: ifA.area
        });

        nodeB.ospfNeighbors.push({
          neighborId: ifA.routerId,
          priority: 1,
          state: stateForB,
          deadTime: '00:00:38',
          address: ifA.iface.ip,
          interface: ifB.iface.name,
          area: ifB.area
        });

        ospfAdjacencies.push({
          r1: nodeA.id,
          if1: ifA.iface,
          r2: nodeB.id,
          if2: ifB.iface,
          cost
        });
      }
    });

    // Dijkstra SPF to inject remote routes
    routers.forEach(srcRouter => {
      const dist = new Map();
      const prev = new Map();
      const nextHopMap = new Map();

      dist.set(srcRouter.id, 0);
      const unvisited = new Set(routers.map(r => r.id));

      while (unvisited.size > 0) {
        let curr = null;
        let minDist = Infinity;
        for (const rId of unvisited) {
          const d = dist.has(rId) ? dist.get(rId) : Infinity;
          if (d < minDist) {
            minDist = d;
            curr = rId;
          }
        }
        if (!curr || minDist === Infinity) break;
        unvisited.delete(curr);

        for (const adj of ospfAdjacencies) {
          let neighborId = null;
          let neighborIp = null;
          let exitIface = null;
          if (adj.r1 === curr) {
            neighborId = adj.r2;
            neighborIp = adj.if2.ip;
            exitIface = adj.if1.name;
          } else if (adj.r2 === curr) {
            neighborId = adj.r1;
            neighborIp = adj.if1.ip;
            exitIface = adj.if2.name;
          }
          if (neighborId && unvisited.has(neighborId)) {
            const newDist = minDist + adj.cost;
            const oldDist = dist.has(neighborId) ? dist.get(neighborId) : Infinity;
            if (newDist < oldDist) {
              dist.set(neighborId, newDist);
              prev.set(neighborId, curr);
              if (curr === srcRouter.id) {
                nextHopMap.set(neighborId, { nextHopIp: neighborIp, localIface: exitIface });
              } else {
                nextHopMap.set(neighborId, nextHopMap.get(curr));
              }
            }
          }
        }
      }

      for (const [rId, d] of dist.entries()) {
        if (rId === srcRouter.id) continue;
        const targetRouter = this.nodes.get(rId);
        const hopInfo = nextHopMap.get(rId);
        if (!targetRouter || !hopInfo) continue;

        Object.values(targetRouter.interfaces).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            const isLocal = Object.values(srcRouter.interfaces).some(sIf => sIf.ip && this.areSubnetNeighbors(sIf.ip, ifc.ip, sIf.subnet));
            if (!isLocal) {
              const subnetIp = this.calculateSubnetNetwork(ifc.ip, ifc.subnet || '255.255.255.0');
              const cidr = this.subnetMaskToCIDR(ifc.subnet || '255.255.255.0');
              const routeEntry = {
                destination: `${subnetIp}/${cidr}`,
                network: subnetIp,
                mask: ifc.subnet || '255.255.255.0',
                nextHop: hopInfo.nextHopIp,
                iface: hopInfo.localIface,
                proto: 'O',
                metric: d + 1,
                adminDist: 110
              };
              if (!srcRouter.routingTable) srcRouter.routingTable = [];
              if (!srcRouter.routingTable.some(rt => rt.destination === routeEntry.destination)) {
                srcRouter.routingTable.push(routeEntry);
              }
            }
          }
        });
      }
    });
  }

  recomputeHSRP() {
    const routers = Array.from(this.nodes.values()).filter(n =>
      n.powerOn && (n.category === 'routers' || (n.type && n.type.toLowerCase().includes('router')))
    );

    const groups = new Map();
    routers.forEach(r => {
      if (r.hsrpConfig && r.hsrpConfig.size > 0) {
        r.hsrpConfig.forEach((cfg, grp) => {
          const ifc = r.interfaces[cfg.iface || 'GigabitEthernet0/0'];
          if (ifc && ifc.status === 'UP' && ifc.ip) {
            const net = this.calculateSubnetNetwork(ifc.ip, ifc.subnet || '255.255.255.0');
            const key = `${net}_${grp}`;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push({ node: r, iface: ifc, cfg, priority: cfg.priority || 100, ip: ifc.ip });
          }
        });
      }
    });

    groups.forEach((members) => {
      members.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        return b.ip.localeCompare(a.ip);
      });

      members.forEach((m, idx) => {
        if (idx === 0) {
          m.cfg.state = 'Active';
          m.cfg.activeRouter = 'local';
          m.cfg.standbyRouter = members[1] ? members[1].ip : 'unknown';
        } else if (idx === 1) {
          m.cfg.state = 'Standby';
          m.cfg.activeRouter = members[0].ip;
          m.cfg.standbyRouter = 'local';
        } else {
          m.cfg.state = 'Listen';
          m.cfg.activeRouter = members[0].ip;
          m.cfg.standbyRouter = members[1].ip;
        }
      });
    });
  }

  recomputeEtherChannel() {
    const switches = Array.from(this.nodes.values()).filter(n =>
      n.powerOn && (n.category === 'switches' || (n.type && n.type.toLowerCase().includes('switch')))
    );

    switches.forEach(sw => {
      if (sw.etherChannels && sw.etherChannels.size > 0) {
        sw.etherChannels.forEach((ec) => {
          const ports = ec.ports || [];
          let activeCount = 0;
          ports.forEach(pName => {
            const ifc = sw.interfaces[pName];
            if (ifc && ifc.status === 'UP') {
              const link = this.links.find(l => (l.srcNodeId === sw.id && l.srcPort === pName) || (l.dstNodeId === sw.id && l.dstPort === pName));
              if (link && !link.isFaulted && link.status === 'UP') {
                activeCount++;
                ifc.portChannelStatus = 'P';
              } else {
                ifc.portChannelStatus = 'D';
              }
            }
          });
          ec.status = activeCount > 0 ? 'SU' : 'SD';
          ec.activePortsCount = activeCount;
        });
      }
    });
  }

  updateLinkStatuses() {
    this.links.forEach(link => {
      const src = this.nodes.get(link.srcNodeId);
      const dst = this.nodes.get(link.dstNodeId);
      const srcIface = src?.interfaces[link.srcPort];
      const dstIface = dst?.interfaces[link.dstPort];

      // Physical cut / fault simulation takes absolute precedence
      if (link.isFaulted) {
        link.status = 'DOWN';
        link.stpStatus = 'DOWN';
        link.trafficLoad = 0;
        if (srcIface) srcIface.status = 'DOWN';
        if (dstIface) dstIface.status = 'DOWN';
        return;
      }

      const isSrcUp = Boolean(src && src.powerOn && srcIface && srcIface.status === 'UP');
      const isDstUp = Boolean(dst && dst.powerOn && dstIface && dstIface.status === 'UP');

      link.status = (isSrcUp && isDstUp) ? 'UP' : 'DOWN';
      if (link.status === 'UP' && (!link.stpStatus || link.stpStatus === 'DOWN')) {
        link.stpStatus = 'FORWARDING';
      }
    });

    this.recomputeSTP?.();
    this.recomputeOSPF?.();
    this.recomputeHSRP?.();
    this.recomputeEtherChannel?.();
  }

  findPath(srcId, dstId) {
    if (srcId === dstId) return [srcId];
    const srcNode = this.nodes.get(srcId);
    const dstNode = this.nodes.get(dstId);
    if (!srcNode || !srcNode.powerOn || !dstNode || !dstNode.powerOn) return null;

    this.updateLinkStatuses();

    const queue = [[srcId]];
    const visited = new Set([srcId]);

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1];

      for (const link of this.links) {
        // Enforce physical Layer 1 cut and STP port state
        if (link.isFaulted || link.status !== 'UP' || link.stpStatus === 'BLOCKING' || link.stpStatus === 'DOWN') {
          continue;
        }
        let neighbor = null;
        if (link.srcNodeId === curr) neighbor = link.dstNodeId;
        else if (link.dstNodeId === curr) neighbor = link.srcNodeId;

        if (neighbor) {
          const neighborNode = this.nodes.get(neighbor);
          if (!neighborNode || !neighborNode.powerOn) continue;

          if (neighbor === dstId) {
            return [...path, neighbor];
          }
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push([...path, neighbor]);
          }
        }
      }
    }
    return null;
  }

  findLinkBetween(idA, idB) {
    return this.links.find(l =>
      (l.srcNodeId === idA && l.dstNodeId === idB) ||
      (l.dstNodeId === idA && l.srcNodeId === idB)
    );
  }


  startPingIpv6(srcNodeId, targetIpv6) {
    const srcNode = this.nodes.get(srcNodeId);
    if (!srcNode || !srcNode.powerOn) return { success: false, msg: 'Nodo de origen apagado o no existe.' };

    let targetNode = null;
    this.nodes.forEach(n => {
      Object.values(n.interfaces).forEach(i => {
        if (i.ipv6?.split('/')[0]?.toLowerCase() === targetIpv6.toLowerCase() || i.ipv6LinkLocal?.toLowerCase() === targetIpv6.toLowerCase()) {
          targetNode = n;
        }
      });
    });

    if (targetNode && targetNode.powerOn) {
      return { success: true, msg: `Ping IPv6 hacia ${targetIpv6} exitoso.` };
    }
    return { success: false, msg: `Destino IPv6 ${targetIpv6} inalcanzable.` };
  }

  startPing(srcNodeId, targetIp) {
    const srcNode = this.nodes.get(srcNodeId);
    if (!srcNode) return { success: false, msg: 'Nodo de origen no existe.' };
    if (!srcNode.powerOn) {
      return { success: false, msg: `El dispositivo origen ${srcNode.name} está apagado (Power OFF).` };
    }

    const activeIface = Object.values(srcNode.interfaces).find(i => i.ip && i.status === 'UP');
    if (!activeIface) return { success: false, msg: `El dispositivo ${srcNode.name} no tiene dirección IP activa.` };

    let targetNode = null;
    let targetIface = null;
    this.nodes.forEach(n => {
      Object.values(n.interfaces).forEach(i => {
        if (i.ip === targetIp) {
          targetNode = n;
          targetIface = i;
        }
      });
    });

    if (!targetNode) {
      const errPkt = {
        id: this.nextPacketId++,
        type: 'ICMP',
        protocol: 'ICMP Echo (Request Timeout)',
        srcNodeId,
        srcPort: activeIface.name,
        srcIp: activeIface.ip,
        srcMac: activeIface.mac,
        dstNodeId: null,
        dstIp: targetIp,
        dstMac: 'FF:FF:FF:FF:FF:FF',
        currentNodeId: srcNodeId,
        fullPath: [srcNodeId],
        hopIndex: 0,
        path: [srcNodeId],
        progress: 0,
        status: 'ERR_TIMEOUT',
        errorReason: `Request timed out: No existe ningún host en la red con la IP ${targetIp}. ARP Request sin respuesta.`,
        time: new Date().toLocaleTimeString(),
        payload: { data: 'PING_TIMEOUT', ttl: 0, isReply: false }
      };
      this.packetHistory.unshift(errPkt);
      if (window.app) window.app.updatePacketInspectorUI();
      return { success: false, msg: `Destino ${targetIp} inalcanzable (Request Timeout).`, packet: errPkt };
    }

    if (!targetNode.powerOn) {
      const errPkt = {
        id: this.nextPacketId++,
        type: 'ICMP',
        protocol: 'ICMP Echo (Host Unreachable)',
        srcNodeId,
        srcPort: activeIface.name,
        srcIp: activeIface.ip,
        srcMac: activeIface.mac,
        dstNodeId: targetNode.id,
        dstIp: targetIp,
        dstMac: targetIface?.mac || '00:00:00:00:00:00',
        currentNodeId: srcNodeId,
        fullPath: [srcNodeId],
        hopIndex: 0,
        path: [srcNodeId],
        progress: 0,
        status: 'ERR_OFFLINE',
        errorReason: `Destination Host Unreachable: El equipo destino ${targetNode.name} (${targetIp}) se encuentra apagado (Power OFF).`,
        time: new Date().toLocaleTimeString(),
        payload: { data: 'HOST_OFFLINE', ttl: 0, isReply: false }
      };
      this.packetHistory.unshift(errPkt);
      if (window.app) window.app.updatePacketInspectorUI();
      return { success: false, msg: `El host de destino ${targetNode.name} (${targetIp}) está apagado (Host Unreachable).`, packet: errPkt };
    }

    this.updateLinkStatuses();

    const path = this.findPath(srcNodeId, targetNode.id);
    if (!path || path.length < 2) {
      const errPkt = {
        id: this.nextPacketId++,
        type: 'ICMP',
        protocol: 'ICMP Echo (No Route to Host)',
        srcNodeId,
        srcPort: activeIface.name,
        srcIp: activeIface.ip,
        srcMac: activeIface.mac,
        dstNodeId: targetNode.id,
        dstIp: targetIp,
        dstMac: targetIface?.mac || '00:00:00:00:00:00',
        currentNodeId: srcNodeId,
        fullPath: [srcNodeId],
        hopIndex: 0,
        path: [srcNodeId],
        progress: 0,
        status: 'ERR_NO_ROUTE',
        errorReason: `Network Unreachable: No existe enlace físico activo ni ruta en tabla hacia ${targetNode.name} (${targetIp}). Verifique interfaces UP o 'ip route'.`,
        time: new Date().toLocaleTimeString(),
        payload: { data: 'NO_ROUTE_OR_LINK_DOWN', ttl: 0, isReply: false }
      };
      this.packetHistory.unshift(errPkt);
      if (window.app) window.app.updatePacketInspectorUI();
      return { success: false, msg: `Destino ${targetIp} inalcanzable (Enlace o interfaz apagada).`, packet: errPkt };
    }

    const packet = {
      id: this.nextPacketId++,
      type: 'ICMP',
      protocol: 'ICMP Echo Request',
      srcNodeId,
      srcPort: activeIface.name,
      srcIp: activeIface.ip,
      srcMac: activeIface.mac,
      dstNodeId: targetNode.id,
      dstIp: targetIp,
      dstMac: targetIface.mac,
      currentNodeId: srcNodeId,
      fullPath: path,
      hopIndex: 0,
      path: [srcNodeId],
      progress: 0,
      status: 'IN_FLIGHT',
      time: new Date().toLocaleTimeString(),
      payload: { data: 'PING_ECHO_DATA', ttl: 64, isReply: false }
    };

    this.packetQueue.push(packet);
    this.packetHistory.unshift(packet);
    if (window.app) window.app.updatePacketInspectorUI();

    return { success: true, msg: `Ping iniciado desde ${srcNode.name} (${activeIface.ip}) hacia ${targetIp}...`, packet };
  }

  stepSimulation(deltaTime = 0.05, force = false) {
    this.updateLinkStatuses();
    if (!this.isSimulating && !force) return;

    // Dynamic ARP Aging (300 seconds timeout)
    const now = Date.now();
    this.nodes.forEach(node => {
      if (node.arpTable && node.arpTable instanceof Map) {
        for (const [ip, entry] of node.arpTable.entries()) {
          const age = now - (entry?.timestamp || now);
          if (age > 300000) node.arpTable.delete(ip);
        }
      }
    });

    for (let i = this.packetQueue.length - 1; i >= 0; i--) {
      const pkt = this.packetQueue[i];

      pkt.progress += deltaTime * this.simSpeed;
      if (pkt.progress >= 1) {
        pkt.progress = 0;

        const prevNodeId = pkt.currentNodeId;
        if (pkt.fullPath && pkt.hopIndex < pkt.fullPath.length - 1) {
          pkt.hopIndex++;
          pkt.currentNodeId = pkt.fullPath[pkt.hopIndex];
          pkt.path.push(pkt.currentNodeId);
        } else {
          const link = this.findLinkToTarget(pkt.currentNodeId, pkt.dstNodeId);
          if (link && link.status !== 'DOWN') {
            const nextNodeId = (link.srcNodeId === pkt.currentNodeId) ? link.dstNodeId : link.srcNodeId;
            pkt.currentNodeId = nextNodeId;
            pkt.path.push(nextNodeId);
          } else {
            pkt.status = 'DROPPED';
            pkt.errorReason = 'Trama descartada: Enlace cortado o caído durante el tránsito.';
            this.packetQueue.splice(i, 1);
            if (window.app) window.app.updatePacketInspectorUI();
            continue;
          }
        }

        // A. Check EMI (Electromagnetic Interference) on physical link
        const currentLink = this.findLinkBetween(prevNodeId, pkt.currentNodeId);
        if (currentLink) {
          const emiCheck = this.checkLinkEmiInterference(currentLink);
          if (emiCheck && emiCheck.interfered) {
            if (emiCheck.shielded) {
              pkt.shieldedFaraday = true;
            } else if (Math.random() < (emiCheck.dropChance || 0.65)) {
              pkt.status = 'DROPPED';
              pkt.errorReason = `Corrupción CRC por Interferencia EMI: Ruido de inducción (${emiCheck.emiSource?.name || 'Motor/Transformador'}) en cable UTP sin blindaje. Instale Tubo Metálico EMT.`;
              this.packetQueue.splice(i, 1);
              if (window.app) {
                window.app._showToast(`⚡ Ruido EMI: Paquete destruido cerca de ${emiCheck.emiSource?.name || 'Fuente EMI'}. Requiere tubo metálico EMT.`, 'warning');
                window.app.updatePacketInspectorUI();
              }
              continue;
            }
          }
        }

        const currNode = this.nodes.get(pkt.currentNodeId);
        if (!currNode || !currNode.powerOn) {
          pkt.status = 'DROPPED';
          pkt.errorReason = `Trama descartada: Dispositivo ${currNode?.name || 'intermedio'} apagado durante la retransmisión.`;
          this.packetQueue.splice(i, 1);
          if (window.app) window.app.updatePacketInspectorUI();
          continue;
        }

        // B. Port-Security Check (Switch Interfaces)
        if (currNode.portSecurityConfig && (currNode.type.includes('switch') || currNode.layer === 2)) {
          if (currentLink) {
            const incomingPort = (currentLink.srcNodeId === currNode.id) ? currentLink.srcPort : currentLink.dstPort;
            const sec = incomingPort ? currNode.portSecurityConfig.get(incomingPort) : null;
            if (sec && sec.enabled && pkt.srcMac && pkt.srcMac !== 'FF:FF:FF:FF:FF:FF') {
              if (!sec.allowedMacs) sec.allowedMacs = new Set();
              if (!sec.stickyMacs) sec.stickyMacs = new Set();
              if (!sec.allowedMacs.has(pkt.srcMac)) {
                if (sec.allowedMacs.size < (sec.maxMac || 1)) {
                  sec.allowedMacs.add(pkt.srcMac);
                  if (sec.sticky) sec.stickyMacs.add(pkt.srcMac);
                } else {
                  // Port security violation!
                  sec.violationCount = (sec.violationCount || 0) + 1;
                  pkt.status = 'DROPPED';
                  pkt.errorReason = `Violación de Port-Security: MAC ${pkt.srcMac} no autorizada en ${currNode.name} (${incomingPort}).`;
                  if (sec.violation === 'shutdown' || !sec.violation) {
                    if (currNode.interfaces[incomingPort]) {
                      currNode.interfaces[incomingPort].status = 'DOWN';
                      currNode.interfaces[incomingPort].errDisabled = true;
                      this.updateLinkStatuses();
                    }
                  }
                  this.packetQueue.splice(i, 1);
                  if (window.app) {
                    window.app._showToast(`🚨 Violación Port-Security en ${currNode.name} [${incomingPort}]: MAC ${pkt.srcMac} bloqueada.`, 'error');
                    window.app.updatePacketInspectorUI();
                  }
                  continue;
                }
              }
            }
          }
        }

        // C. TTL Decrement & ICMP Time Exceeded (Type 11 Code 0) on Router hops
        if ((currNode.layer === 3 || currNode.type.includes('router') || currNode.type.includes('l3')) && pkt.currentNodeId !== pkt.dstNodeId) {
          if (pkt.payload && typeof pkt.payload.ttl === 'number') {
            pkt.payload.ttl -= 1;
            if (pkt.payload.ttl <= 0) {
              pkt.status = 'DROPPED';
              pkt.errorReason = `TTL agotado (Time-to-Live Exceeded) en router ${currNode.name}.`;
              this.packetQueue.splice(i, 1);

              const returnPath = [...pkt.path].reverse();
              const routerIp = Object.values(currNode.interfaces).find(inf => inf.ip)?.ip || '10.0.0.1';
              const icmpTtlExceeded = {
                id: this.nextPacketId++,
                type: 'ICMP',
                protocol: 'ICMP Time Exceeded (TTL=0)',
                srcNodeId: currNode.id,
                srcPort: Object.keys(currNode.interfaces)[0] || 'FastEthernet0',
                srcIp: routerIp,
                srcMac: Object.values(currNode.interfaces)[0]?.mac || '00:50:79:66:00:01',
                dstNodeId: pkt.srcNodeId,
                dstIp: pkt.srcIp,
                dstMac: pkt.srcMac,
                currentNodeId: currNode.id,
                fullPath: returnPath,
                hopIndex: 0,
                path: [currNode.id],
                progress: 0,
                status: 'IN_FLIGHT',
                time: new Date().toLocaleTimeString(),
                payload: {
                  data: 'ICMP_TYPE_11_CODE_0',
                  icmpType: 11,
                  icmpCode: 0,
                  routerName: currNode.name,
                  routerIp,
                  isReply: true
                }
              };
              this.packetQueue.push(icmpTtlExceeded);
              this.packetHistory.unshift(icmpTtlExceeded);
              if (window.app) window.app.updatePacketInspectorUI();
              continue;
            }
          }
        }

        if (pkt.currentNodeId === pkt.dstNodeId) {
          const dstNode = this.nodes.get(pkt.dstNodeId);
          if (!dstNode || !dstNode.powerOn) {
            pkt.status = 'DROPPED';
            pkt.errorReason = `Trama descartada: Host de destino ${dstNode?.name || ''} apagado al llegar el paquete.`;
            this.packetQueue.splice(i, 1);
            if (window.app) window.app.updatePacketInspectorUI();
            continue;
          }

          pkt.status = 'DELIVERED';
          this.packetQueue.splice(i, 1);

          // If ICMP Echo Request, send Echo Reply back to source
          if (pkt.type === 'ICMP' && !pkt.payload?.isReply) {
            const returnPath = [...pkt.fullPath].reverse();
            const replyPacket = {
              id: this.nextPacketId++,
              type: 'ICMP',
              protocol: 'ICMP Echo Reply',
              srcNodeId: pkt.dstNodeId,
              srcPort: pkt.dstPort || 'FastEthernet0',
              srcIp: pkt.dstIp,
              srcMac: pkt.dstMac,
              dstNodeId: pkt.srcNodeId,
              dstIp: pkt.srcIp,
              dstMac: pkt.srcMac,
              currentNodeId: pkt.dstNodeId,
              fullPath: returnPath,
              hopIndex: 0,
              path: [pkt.dstNodeId],
              progress: 0,
              status: 'IN_FLIGHT',
              time: new Date().toLocaleTimeString(),
              payload: { data: 'PING_ECHO_REPLY', ttl: 64, isReply: true }
            };
            this.packetQueue.push(replyPacket);
            this.packetHistory.unshift(replyPacket);
          } else if (pkt.payload?.isReply) {
            pkt.status = 'SUCCESS';
            const req = this.packetHistory.find(h => h.type === 'ICMP' && !h.payload?.isReply && h.srcNodeId === pkt.dstNodeId);
            if (req) req.status = 'SUCCESS';
            if (window.app) {
              window.app._showToast(`🎉 ¡Ping exitoso! Respuesta de ${pkt.srcIp} recibida.`, 'success');
              window.app.updatePacketInspectorUI();
            }
          }
          continue;
        }
      }
    }
  }

  findLinkToTarget(currentId, dstId) {
    const path = this.findPath(currentId, dstId);
    if (path && path.length >= 2) {
      return this.findLinkBetween(currentId, path[1]);
    }
    const direct = this.links.find(l =>
      (l.srcNodeId === currentId && l.dstNodeId === dstId) ||
      (l.dstNodeId === currentId && l.srcNodeId === dstId)
    );
    if (direct) return direct;

    return this.links.find(l => l.srcNodeId === currentId || l.dstNodeId === currentId);
  }

  resolveDNS(domain) {
    for (const node of this.nodes.values()) {
      if (node.services?.dns?.enabled && node.services?.dns?.records) {
        if (node.services.dns.records[domain]) {
          return node.services.dns.records[domain];
        }
      }
    }
    return null;
  }

  getWebServer(ipOrDomain) {
    let targetIp = ipOrDomain;
    const resolved = this.resolveDNS(ipOrDomain);
    if (resolved) targetIp = resolved;

    for (const node of this.nodes.values()) {
      const hasIp = Object.values(node.interfaces).some(i => i.ip === targetIp);
      if (hasIp && node.services?.web?.enabled) {
        return { node, ip: targetIp, service: node.services.web };
      }
    }
    return null;
  }


  logSTPEvent(info, link) {
    if (!this.packetHistory) this.packetHistory = [];
    const srcNode = link ? this.nodes.get(link.srcNodeId) : null;
    const dstNode = link ? this.nodes.get(link.dstNodeId) : null;
    this.packetHistory.unshift({
      num: this.packetHistory.length + 1,
      time: new Date().toLocaleTimeString(),
      srcNodeId: link?.srcNodeId || 'switch',
      dstNodeId: link?.dstNodeId || 'broadcast',
      srcIp: srcNode?.name || 'Spanning-Tree',
      dstIp: '01:80:C2:00:00:00 (STP Multicast)',
      protocol: 'STP (BPDU)',
      type: 'STP',
      status: 'DELIVERED',
      info: info
    });
    if (window.app?.updatePacketInspectorUI) window.app.updatePacketInspectorUI();
    if (window.app?.renderFlowGraph) window.app.renderFlowGraph();
  }

  recomputeSTP() {
    // 1. Identify switches and inter-switch links
    const switches = Array.from(this.nodes.values()).filter(n =>
      n.category === 'switches' || (n.type && n.type.toLowerCase().includes('switch'))
    );

    if (switches.length <= 1) {
      this.links.forEach(l => {
        if (!l.isFaulted && l.status !== 'DOWN') l.stpStatus = 'FORWARDING';
      });
      return;
    }

    // Elect Root Bridge: lowest priority, then lowest MAC/ID
    let rootBridge = switches[0];
    switches.forEach(sw => {
      const p1 = sw.stpPriority || 32768;
      const pRoot = rootBridge.stpPriority || 32768;
      if (p1 < pRoot || (p1 === pRoot && (sw.mac || sw.id) < (rootBridge.mac || rootBridge.id))) {
        rootBridge = sw;
      }
    });

    // Links between switches that are not faulted and have power
    const interSwitchLinks = this.links.filter(l => {
      if (l.isFaulted || l.status === 'DOWN') return false;
      const n1 = this.nodes.get(l.srcNodeId);
      const n2 = this.nodes.get(l.dstNodeId);
      return (n1?.category === 'switches' || n1?.type?.includes('switch')) &&
        (n2?.category === 'switches' || n2?.type?.includes('switch')) &&
        Boolean(n1?.powerOn) && Boolean(n2?.powerOn);
    });

    // Spanning Tree spanning using BFS from rootBridge
    const visited = new Set([rootBridge.id]);
    const treeLinkIds = new Set();
    const queue = [rootBridge.id];

    while (queue.length > 0) {
      const currId = queue.shift();
      interSwitchLinks.forEach(l => {
        const peerId = (l.srcNodeId === currId) ? l.dstNodeId : ((l.dstNodeId === currId) ? l.srcNodeId : null);
        if (peerId && !visited.has(peerId)) {
          visited.add(peerId);
          treeLinkIds.add(l.id);
          queue.push(peerId);
        }
      });
    }

    // Inter-switch links in tree are FORWARDING, redundant ones are BLOCKING (Amber)
    interSwitchLinks.forEach(l => {
      if (treeLinkIds.has(l.id)) {
        if (l.stpStatus === 'BLOCKING') {
          l.stpStatus = 'LISTENING';
          setTimeout(() => { if (l.stpStatus === 'LISTENING') l.stpStatus = 'LEARNING'; }, 1500);
          setTimeout(() => {
            if (l.stpStatus === 'LEARNING') {
              l.stpStatus = 'FORWARDING';
              this.logSTPEvent(`STP Convergencia: Puerto ${l.srcPort} ↔ ${l.dstPort} pasó a FORWARDING (Verde)`, l);
            }
          }, 3000);
          this.logSTPEvent(`STP TCN: Recomputando topología por cambio en enlace. Puerto en LISTENING/LEARNING`, l);
        } else if (!l.stpStatus || l.stpStatus === 'DOWN') {
          l.stpStatus = 'FORWARDING';
        }
      } else {
        if (l.stpStatus !== 'BLOCKING') {
          l.stpStatus = 'BLOCKING';
          this.logSTPEvent(`STP Loop Bucle Evitado: Puerto redundante ${l.srcPort} ↔ ${l.dstPort} puesto en BLOCKING (Ámbar)`, l);
        }
      }
    });

    // Non-switch links (hosts/routers to switch) are portfast FORWARDING
    this.links.forEach(l => {
      if (!interSwitchLinks.some(isl => isl.id === l.id)) {
        if (!l.isFaulted && l.status !== 'DOWN') l.stpStatus = 'FORWARDING';
      }
    });
  }

  toggleLinkFault(linkId) {
    const link = this.links.find(l => l.id === linkId);
    if (!link) return false;

    if (!link.isFaulted && (link.isProtected || link.enclosedInConduitId)) {
      const conduit = this.conduits ? this.conduits.get(link.enclosedInConduitId) : null;
      const cName = conduit ? conduit.name : 'canalización física';
      if (window.app?._showToast) {
        window.app._showToast(`🛡️ Cable protegido por ${cName}. La canalización previene cortes físicos accidentales.`, 'info');
      }
      return false;
    }

    link.isFaulted = !link.isFaulted;
    const srcNode = this.nodes.get(link.srcNodeId);
    const dstNode = this.nodes.get(link.dstNodeId);

    if (link.isFaulted) {
      link.status = 'DOWN';
      link.stpStatus = 'DOWN';
      if (srcNode?.interfaces[link.srcPort]) srcNode.interfaces[link.srcPort].status = 'DOWN';
      if (dstNode?.interfaces[link.dstPort]) dstNode.interfaces[link.dstPort].status = 'DOWN';
      this.recomputeSTP();
      this.runDiagnostics();
      this.updateLinkStatuses();
      this.logSTPEvent(`FALLA FÍSICA: Enlace ${link.srcPort} ↔ ${link.dstPort} CORTADO. BPDUs STP disparados.`, link);
      if (window.app?._showToast) window.app._showToast(`✂️ Enlace ${link.srcPort} ↔ ${link.dstPort} CORTADO (Falla física).`, 'warning');
    } else {
      link.status = 'UP';
      if (srcNode?.interfaces[link.srcPort]) srcNode.interfaces[link.srcPort].status = 'UP';
      if (dstNode?.interfaces[link.dstPort]) dstNode.interfaces[link.dstPort].status = 'UP';
      this.recomputeSTP();
      this.runDiagnostics();
      this.updateLinkStatuses();
      this.logSTPEvent(`ENLACE RESTAURADO: ${link.srcPort} ↔ ${link.dstPort} reconectado. Verificando árbol STP...`, link);
      if (window.app?._showToast) window.app._showToast(`🔌 Enlace ${link.srcPort} ↔ ${link.dstPort} RESTAURADO.`, 'success');
    }
    return true;
  }

  requestDHCP(clientNodeId) {
    const clientNode = this.nodes.get(clientNodeId);
    if (!clientNode) return null;

    for (const srv of this.nodes.values()) {
      if (srv.id !== clientNodeId && srv.services?.dhcp?.enabled && Boolean(srv.powerOn)) {
        const path = this.findPath(clientNodeId, srv.id);
        if (path) {
          const cfg = srv.services.dhcp;
          const usedIps = new Set();
          this.nodes.forEach(n => Object.values(n.interfaces).forEach(i => { if (i.ip) usedIps.add(i.ip); }));
          const parts = (cfg.startIp || '192.168.1.100').split('.');
          let lastOctet = parseInt(parts[3]) || 100;
          let newIp = `${parts[0]}.${parts[1]}.${parts[2]}.${lastOctet}`;
          while (usedIps.has(newIp) && lastOctet < 250) {
            lastOctet++;
            newIp = `${parts[0]}.${parts[1]}.${parts[2]}.${lastOctet}`;
          }

          const clientIface = Object.values(clientNode.interfaces)[0];
          const clientMac = clientIface?.mac || '0001.C7A1.' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
          const srvIp = Object.values(srv.interfaces)[0]?.ip || '192.168.1.100';

          // Register in Server active leases
          srv.services.dhcp.leases = srv.services.dhcp.leases || [];
          srv.services.dhcp.leases = srv.services.dhcp.leases.filter(l => l.mac !== clientMac && l.ip !== newIp);
          srv.services.dhcp.leases.push({
            ip: newIp,
            mac: clientMac,
            hostname: clientNode.name,
            nodeId: clientNode.id,
            leasedAt: new Date().toLocaleTimeString(),
            leaseRemaining: '23h 59m'
          });

          // Log the 4 DORA packets in Wireshark
          if (!this.packetHistory) this.packetHistory = [];
          const tBase = new Date().toLocaleTimeString();
          const xid = '0x' + Math.floor(Math.random() * 0xffffff).toString(16);
          this.packetHistory.unshift(
            { num: this.packetHistory.length + 1, time: tBase, srcNodeId: clientNode.id, dstNodeId: srv.id, srcIp: '0.0.0.0', dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Discover: XID=${xid} Client=${clientNode.name} (${clientMac})` },
            { num: this.packetHistory.length + 2, time: tBase, srcNodeId: srv.id, dstNodeId: clientNode.id, srcIp: srvIp, dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Offer: Ofrecida IP ${newIp} por Servidor ${srv.name}` },
            { num: this.packetHistory.length + 3, time: tBase, srcNodeId: clientNode.id, dstNodeId: srv.id, srcIp: '0.0.0.0', dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Request: Aceptando concesión de ${newIp}` },
            { num: this.packetHistory.length + 4, time: tBase, srcNodeId: srv.id, dstNodeId: clientNode.id, srcIp: srvIp, dstIp: newIp, protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP ACK: Concesión confirmada IP ${newIp} GW ${cfg.gateway || '192.168.1.1'}` }
          );

          if (window.app?.updatePacketInspectorUI) window.app.updatePacketInspectorUI();
          if (window.app?.renderFlowGraph) window.app.renderFlowGraph();

          return {
            ip: newIp,
            subnet: cfg.mask || '255.255.255.0',
            gateway: cfg.gateway || `${parts[0]}.${parts[1]}.${parts[2]}.1`,
            dns: cfg.dns || `${parts[0]}.${parts[1]}.${parts[2]}.100`
          };
        }
      }
    }
    return null;
  }

  revokeDHCPLease(serverId, clientIp) {
    const srv = this.nodes.get(serverId);
    if (!srv || !srv.services?.dhcp?.leases) return false;
    const lease = srv.services.dhcp.leases.find(l => l.ip === clientIp);
    if (!lease) return false;

    srv.services.dhcp.leases = srv.services.dhcp.leases.filter(l => l.ip !== clientIp);
    const clientNode = this.nodes.get(lease.nodeId);
    if (clientNode) {
      Object.values(clientNode.interfaces).forEach(i => {
        if (i.ip === clientIp) {
          i.ip = '0.0.0.0';
          i.dhcpEnabled = false;
        }
      });
      clientNode.defaultGateway = '';
      clientNode.dnsServer = '';
    }

    if (!this.packetHistory) this.packetHistory = [];
    this.packetHistory.unshift({
      num: this.packetHistory.length + 1,
      time: new Date().toLocaleTimeString(),
      srcNodeId: serverId,
      dstNodeId: lease.nodeId || 'broadcast',
      srcIp: Object.values(srv.interfaces)[0]?.ip || '192.168.1.100',
      dstIp: clientIp,
      protocol: 'DHCP',
      type: 'DHCP',
      status: 'DELIVERED',
      info: `DHCP Release: Concesión revocada para IP ${clientIp} (${lease.hostname})`
    });

    if (window.app?.updatePacketInspectorUI) window.app.updatePacketInspectorUI();
    if (window.app?.renderFlowGraph) window.app.renderFlowGraph();
    this.runDiagnostics();
    return true;
  }

  runDiagnostics() {
    this.diagnostics = [];
    const ipMap = new Map();

    const connectedNodeIds = new Set();
    this.links.forEach(l => {
      connectedNodeIds.add(l.srcNodeId);
      connectedNodeIds.add(l.dstNodeId);
    });

    // Helper: convert IP string to 32-bit uint
    const ipToNum = (ip) => {
      if (!ip || typeof ip !== 'string') return 0;
      return ip.split('.').reduce((acc, oct) => ((acc << 8) + (parseInt(oct, 10) || 0)) >>> 0, 0);
    };

    // 1. Check for Powered Off Devices that are connected to the network
    this.nodes.forEach(node => {
      if (connectedNodeIds.has(node.id) && !node.powerOn) {
        this.diagnostics.push({
          type: 'DEVICE_OFFLINE',
          severity: 'DANGER',
          title: `Dispositivo Apagado en Red: ${node.name}`,
          description: `El dispositivo ${node.name} tiene cables de red conectados pero se encuentra APAGADO. El tráfico de red no pasará por este nodo.`,
          fixAction: () => {
            node.powerOn = true;
            this.runDiagnostics();
          }
        });
      }
    });

    // 2. Check for Admin Down interfaces on active links
    this.links.forEach(link => {
      const srcNode = this.nodes.get(link.srcNodeId);
      const dstNode = this.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) return;

      const srcIface = srcNode.interfaces[link.srcPort];
      const dstIface = dstNode.interfaces[link.dstPort];

      if (srcIface && (srcIface.status === 'down' || srcIface.status === 'DOWN')) {
        this.diagnostics.push({
          type: 'ADMIN_DOWN',
          severity: 'WARNING',
          title: `Puerto Administrativamente Apagado: ${srcNode.name} (${link.srcPort})`,
          description: `La interfaz ${link.srcPort} de ${srcNode.name} está administrativamente en estado shutdown.`,
          fixAction: () => {
            srcIface.status = 'up';
            this.runDiagnostics();
          }
        });
      }

      if (dstIface && (dstIface.status === 'down' || dstIface.status === 'DOWN')) {
        this.diagnostics.push({
          type: 'ADMIN_DOWN',
          severity: 'WARNING',
          title: `Puerto Administrativamente Apagado: ${dstNode.name} (${link.dstPort})`,
          description: `La interfaz ${link.dstPort} de ${dstNode.name} está administrativamente en estado shutdown.`,
          fixAction: () => {
            dstIface.status = 'up';
            this.runDiagnostics();
          }
        });
      }
    });

    // 3. Check for Unassigned IP on End Devices connected to network
    this.nodes.forEach(node => {
      if (!connectedNodeIds.has(node.id)) return;
      const isEndHost = node.layer === 7 || node.category === 'hosts' || (node.type && (node.type.includes('pc') || node.type.includes('laptop') || node.type.includes('server') || node.type.includes('printer')));
      if (isEndHost) {
        const ports = Object.values(node.interfaces);
        const connectedPorts = ports.filter(p => p.connectedTo);
        const hasIp = connectedPorts.some(p => p.ip && p.ip !== '0.0.0.0');

        if (connectedPorts.length > 0 && !hasIp) {
          const targetPort = connectedPorts[0];
          this.diagnostics.push({
            type: 'UNASSIGNED_IP',
            severity: 'WARNING',
            title: `Dirección IP no Asignada en ${node.name}`,
            description: `${node.name} está enlazado a la red física pero no tiene una dirección IP asignada en ${targetPort.name}.`,
            fixAction: () => {
              const randLast = 10 + Math.floor(Math.random() * 80);
              targetPort.ip = `192.168.1.${randLast}`;
              targetPort.mask = '255.255.255.0';
              targetPort.gateway = '192.168.1.1';
              this.runDiagnostics();
            }
          });
        }
      }

      // 3b. Check for Router Interfaces without IP or in Shutdown
      const isRouter = node.layer === 3 || node.category === 'routers' || (node.type && node.type.toLowerCase().includes('router'));
      if (isRouter) {
        Object.values(node.interfaces).forEach(iface => {
          if (iface.connectedTo) {
            if (!iface.ip || iface.ip === '0.0.0.0') {
              this.diagnostics.push({
                type: 'ROUTER_NO_IP',
                severity: 'DANGER',
                title: `Router ${node.name}: Interfaz ${iface.name} sin IP`,
                description: `El puerto ${iface.name} de ${node.name} está conectado a la red pero carece de dirección IP configurada.`,
                fixAction: () => {
                  iface.ip = '10.0.0.1';
                  iface.mask = '255.255.255.0';
                  iface.status = 'UP';
                  this.runDiagnostics();
                }
              });
            } else if (iface.status === 'DOWN' || iface.status === 'down') {
              this.diagnostics.push({
                type: 'ROUTER_IFACE_DOWN',
                severity: 'WARNING',
                title: `Router ${node.name}: Interfaz ${iface.name} Apagada (shutdown)`,
                description: `La interfaz ${iface.name} tiene la IP ${iface.ip} pero está administrativamente abajo (shutdown).`,
                fixAction: () => {
                  iface.status = 'UP';
                  this.runDiagnostics();
                }
              });
            }
          }
        });
      }

      // 3c. Check for Switch without Management SVI IP or Port-Security Err-Disabled
      const isSwitch = node.layer === 2 || node.category === 'switches' || (node.type && node.type.toLowerCase().includes('switch'));
      if (isSwitch) {
        const hasSviIp = Object.values(node.interfaces).some(i => i.name.toLowerCase().includes('vlan') && i.ip && i.ip !== '0.0.0.0');
        if (!hasSviIp) {
          this.diagnostics.push({
            type: 'SWITCH_NO_SVI',
            severity: 'SUGGESTION',
            title: `Sugerencia: Switch ${node.name} sin IP de Administración (SVI Vlan1)`,
            description: `El switch ${node.name} funciona normalmente en Capa 2 sin IP. Si deseas administrarlo remotamente por SSH/Telnet/SNMP, puedes asignarle una IP opcional en interface Vlan1.`,
            fixAction: () => {
              node.interfaces['Vlan1'] = {
                name: 'Vlan1',
                ip: '192.168.1.254',
                mask: '255.255.255.0',
                status: 'UP'
              };
              this.runDiagnostics();
            }
          });
        }

        Object.values(node.interfaces).forEach(iface => {
          if (iface.errDisabled) {
            this.diagnostics.push({
              type: 'PORT_ERR_DISABLED',
              severity: 'DANGER',
              title: `Puerto ${iface.name} en ${node.name} en estado err-disabled`,
              description: `El puerto fue suspendido por seguridad debido a una violación de Port-Security (dirección MAC no autorizada detectada).`,
              fixAction: () => {
                iface.errDisabled = false;
                iface.status = 'UP';
                this.runDiagnostics();
              }
            });
          }
        });
      }
    });

    // 4. Check for IP Map & IP Conflicts
    this.nodes.forEach(node => {
      if (!connectedNodeIds.has(node.id)) return;

      Object.values(node.interfaces).forEach(iface => {
        if (iface.ip && iface.ip !== '0.0.0.0' && iface.connectedTo) {
          if (!ipMap.has(iface.ip)) ipMap.set(iface.ip, []);
          ipMap.get(iface.ip).push({ node, port: iface.name });
        }
      });
    });

    ipMap.forEach((occurrences, ip) => {
      if (occurrences.length > 1) {
        const names = occurrences.map(o => `${o.node.name} (${o.port})`).join(' y ');
        this.diagnostics.push({
          type: 'IP_CONFLICT',
          severity: 'DANGER',
          title: `Conflicto de Dirección IP Duplicada: ${ip}`,
          description: `Los dispositivos ${names} comparten la misma dirección IP ${ip}, lo que genera tormentas ARP y colisiones en Capa 3.`,
          fixAction: () => {
            const target = occurrences[1];
            const parts = ip.split('.');
            parts[3] = (parseInt(parts[3], 10) + 15).toString();
            target.node.interfaces[target.port].ip = parts.join('.');
            this.runDiagnostics();
          }
        });
      }
    });

    // 5. Check for Missing Default Gateway on Layer 7 nodes
    this.links.forEach(link => {
      const srcNode = this.nodes.get(link.srcNodeId);
      const dstNode = this.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) return;

      const srcIface = srcNode.interfaces[link.srcPort];

      if (srcNode.layer === 7 && srcIface && srcIface.ip && srcIface.ip !== '0.0.0.0' && srcIface.connectedTo) {
        if (!srcIface.gateway || srcIface.gateway === '0.0.0.0') {
          this.diagnostics.push({
            type: 'MISSING_GATEWAY',
            severity: 'WARNING',
            title: `Puerta de Enlace (Default Gateway) faltante en ${srcNode.name}`,
            description: `${srcNode.name} está conectado a la red pero falta configurar su Gateway para enrutar tráfico fuera de su subred local.`,
            fixAction: () => {
              const parts = srcIface.ip.split('.');
              parts[3] = '1';
              srcIface.gateway = parts.join('.');
              this.runDiagnostics();
            }
          });
        }
      }
    });

    // 6. Check for Direct Host-to-Host or Host-to-Router Subnet Mismatch
    this.links.forEach(link => {
      const srcNode = this.nodes.get(link.srcNodeId);
      const dstNode = this.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) return;

      const srcIface = srcNode.interfaces[link.srcPort];
      const dstIface = dstNode.interfaces[link.dstPort];

      // Check direct link between two IP endpoints (Host to Host or Host to Router)
      if (srcIface?.ip && srcIface.ip !== '0.0.0.0' && dstIface?.ip && dstIface.ip !== '0.0.0.0') {
        const mask = srcIface.subnet || srcIface.mask || dstIface.subnet || dstIface.mask || '255.255.255.0';
        const maskNum = ipToNum(mask);
        const srcNet = (ipToNum(srcIface.ip) & maskNum) >>> 0;
        const dstNet = (ipToNum(dstIface.ip) & maskNum) >>> 0;

        if (srcNet !== dstNet) {
          this.diagnostics.push({
            type: 'SUBNET_MISMATCH',
            severity: 'DANGER',
            title: `Discrepancia de Subred: ${srcNode.name} y ${dstNode.name}`,
            description: `${srcNode.name} (${srcIface.ip}/${mask}) y ${dstNode.name} (${dstIface.ip}) están conectados directamente pero residen en distintas subredes IP.`,
            fixAction: () => {
              // Harmonize dst IP with src subnet
              const srcParts = srcIface.ip.split('.');
              dstIface.ip = `${srcParts[0]}.${srcParts[1]}.${srcParts[2]}.2`;
              dstIface.mask = mask;
              this.runDiagnostics();
            }
          });
        }
      }
    });

    // 7. Check for EMI Noise on Unshielded Cables
    this.links.forEach(link => {
      const emiCheck = this.checkLinkEmiInterference(link);
      if (emiCheck.interfered && !emiCheck.shielded) {
        const srcName = this.nodes.get(link.srcNodeId)?.name || 'Origen';
        const dstName = this.nodes.get(link.dstNodeId)?.name || 'Destino';
        this.diagnostics.push({
          type: 'EMI_INTERFERENCE',
          severity: 'DANGER',
          title: `Interferencia Electromagnética (EMI) en Enlace ${srcName} ↔ ${dstName}`,
          description: `El cable UTP atraviesa el campo electromagnético de una fuente de ruido industrial (${Math.round(emiCheck.dropChance * 100)}% de pérdida por errores de CRC). Aloje el cable en un Tubo Conduit Metálico EMT para blindarlo por Jaula de Faraday.`,
          fixAction: () => {
            // Find or create an EMT conduit
            let emt = Array.from(this.conduits.values()).find(c => c.type === 'conduit_emt' && c.cables.includes(null));
            if (!emt) {
              const srcNode = this.nodes.get(link.srcNodeId);
              const dstNode = this.nodes.get(link.dstNodeId);
              if (srcNode && dstNode) {
                emt = this.addConduit({
                  type: 'conduit_emt',
                  points: [{ x: srcNode.x, y: srcNode.y }, { x: dstNode.x, y: dstNode.y }]
                });
              }
            }
            if (emt) {
              const freeSlot = emt.cables.indexOf(null);
              if (freeSlot !== -1) {
                this.assignCableToConduit(emt.id, freeSlot, link.id);
                this.runDiagnostics();
              }
            }
          }
        });
      }

      // 8. Check for Cable Distance Exceeded (> 100m Ethernet standard TIA/EIA-568)
      if (link.lengthMeters && link.lengthMeters > 100 && (link.cableType === 'straight' || link.cableType === 'crossover')) {
        const srcName = this.nodes.get(link.srcNodeId)?.name || 'Origen';
        const dstName = this.nodes.get(link.dstNodeId)?.name || 'Destino';
        this.diagnostics.push({
          type: 'CABLE_LENGTH_EXCEEDED',
          severity: 'WARNING',
          title: `Longitud Excedida (${link.lengthMeters}m) en Enlace ${srcName} ↔ ${dstName}`,
          description: `La norma ANSI/TIA-568 establece un máximo de 100 metros para enlaces de cobre Ethernet 1000BASE-T. Distancias superiores sufren atenuación severa. Se recomienda interconectar mediante fibra óptica o repetidor.`,
          fixAction: () => {
            link.cableType = 'fiber';
            this.runDiagnostics();
          }
        });
      }
    });

    return this.diagnostics;
  }
}
