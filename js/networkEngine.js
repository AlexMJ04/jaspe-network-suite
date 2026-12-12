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

    // Refresh neighbor ARP tables only within the same L2 broadcast domain
    const l2Neighbors = this.getL2DomainNodes ? this.getL2DomainNodes(nodeId, iface.name) : [];
    l2Neighbors.forEach(({ node: n }) => {
      if (n.id !== nodeId && n.powerOn && n.arpTable && n.arpTable instanceof Map) {
        n.arpTable.set(iface.ip, { mac: iface.mac, iface: iface.name, timestamp: Date.now() });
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
      this.links = this.links.filter(l => !((l.srcNodeId === node.id && l.srcPort === pName) || (l.dstNodeId === node.id && l.dstPort === pName)));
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
          sl.push({ slotId: 0, name: 'Uplink Bay 1 (SFP 1)', module: null, moduleName: null, interfaces: [] });
          sl.push({ slotId: 1, name: 'Uplink Bay 2 (SFP 2)', module: null, moduleName: null, interfaces: [] });
        } else if (spec.category === 'hosts' || (spec.type && (spec.type.includes('pc') || spec.type.includes('laptop') || spec.type.includes('server')))) {
          if (spec.type && spec.type.includes('pc')) {
            sl.push({ slotId: 0, name: 'Slot 0 (PCIe 0)', module: null, moduleName: null, interfaces: [] });
            sl.push({ slotId: 1, name: 'Slot 1 (PCIe 1)', module: null, moduleName: null, interfaces: [] });
            sl.push({ slotId: 2, name: 'Slot 2 (PCIe 2)', module: null, moduleName: null, interfaces: [] });
          } else {
            sl.push({ slotId: 0, name: 'NIC Expansion Bay', module: null, moduleName: null, interfaces: [] });
          }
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
      services: (() => {
        const isSrv = Boolean(spec.isServer || (spec.type && spec.type.includes('server')) || (typeKey && typeKey.toUpperCase().includes('SERVER')));
        return {
          dhcp: { enabled: isSrv, poolName: 'serverPool', network: '192.168.1.0', mask: '255.255.255.0', startIp: '192.168.1.100', gateway: '192.168.1.1', dns: '192.168.1.100', leases: [] },
          dns: { enabled: isSrv, records: {} },
          http: { enabled: isSrv, content: '<!DOCTYPE html><html><body><h1>Servidor Web</h1></body></html>' }
        };
      })(),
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

  longToIp(num) {
    const u = num >>> 0;
    return [
      (u >>> 24) & 255,
      (u >>> 16) & 255,
      (u >>> 8) & 255,
      u & 255
    ].join('.');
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
      const activeLoopbacks = Object.values(r.interfaces || {}).filter(i => i.name?.toLowerCase().startsWith('loopback') && i.ip && i.status === 'UP');
      const activeIps = Object.values(r.interfaces || {}).filter(i => i.ip && i.status === 'UP');
      const bestIp = (activeLoopbacks.length > 0 ? activeLoopbacks : activeIps)
        .sort((a, b) => this.ipToLong(b.ip) - this.ipToLong(a.ip))[0]?.ip;
      const routerId = r.ospfConfig?.routerId || bestIp || '1.1.1.1';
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
      const maskA = ifA?.iface.subnet || ifA?.iface.mask || '255.255.255.0';
      const maskB = ifB?.iface.subnet || ifB?.iface.mask || '255.255.255.0';
      if (ifA && ifB && ifA.area === ifB.area && maskA === maskB && this.areSubnetNeighbors(ifA.iface.ip, ifB.iface.ip, maskA)) {
        const nodeA = this.nodes.get(l.srcNodeId);
        const nodeB = this.nodes.get(l.dstNodeId);
        let cost = 1;
        if (l.cableType === 'serial') cost = 64;
        else if (l.srcPort.toLowerCase().includes('fast')) cost = 10;

        const isBGreater = this.ipToLong(ifB.routerId) > this.ipToLong(ifA.routerId);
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
              const existingIdx = srcRouter.routingTable.findIndex(rt => rt.destination === routeEntry.destination);
              if (existingIdx === -1) {
                srcRouter.routingTable.push(routeEntry);
              } else {
                const ex = srcRouter.routingTable[existingIdx];
                const exAd = ex.adminDist ?? (ex.proto === 'S' ? 1 : 110);
                if (routeEntry.adminDist < exAd || (routeEntry.adminDist === exAd && routeEntry.metric < (ex.metric ?? Infinity))) {
                  srcRouter.routingTable[existingIdx] = routeEntry;
                }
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
        return this.ipToLong(b.ip) - this.ipToLong(a.ip);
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

  recomputeRIP() {
    const routers = Array.from(this.nodes.values()).filter(n =>
      n.powerOn && (n.category === 'routers' || (n.type && n.type.toLowerCase().includes('router')))
    );
    routers.forEach(r => {
      if (r.routingTable) r.routingTable = r.routingTable.filter(route => route.proto !== 'R');
    });

    const activeRipIfaces = new Map();
    routers.forEach(r => {
      const list = [];
      const ripNets = r.ripConfig?.networks || [];
      if (ripNets.length > 0) {
        Object.values(r.interfaces || {}).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            const matches = ripNets.some(netStr => {
              const mask = ifc.subnet || ifc.mask || '255.255.255.0';
              return this.areSubnetNeighbors(ifc.ip, netStr, mask) || this.areSubnetNeighbors(ifc.ip, netStr, '255.255.0.0') || this.areSubnetNeighbors(ifc.ip, netStr, '255.0.0.0');
            });
            if (matches) list.push(ifc);
          }
        });
      }
      activeRipIfaces.set(r.id, list);
    });

    const ripAdj = [];
    this.links.forEach(l => {
      if (l.isFaulted || l.status === 'DOWN') return;
      const listA = activeRipIfaces.get(l.srcNodeId) || [];
      const listB = activeRipIfaces.get(l.dstNodeId) || [];
      const ifA = listA.find(i => i.name === l.srcPort);
      const ifB = listB.find(i => i.name === l.dstPort);
      const maskA = ifA?.subnet || ifA?.mask || '255.255.255.0';
      const maskB = ifB?.subnet || ifB?.mask || '255.255.255.0';
      if (ifA && ifB && maskA === maskB && this.areSubnetNeighbors(ifA.ip, ifB.ip, maskA)) {
        ripAdj.push({ r1: l.srcNodeId, if1: ifA, r2: l.dstNodeId, if2: ifB });
      }
    });

    routers.forEach(srcRouter => {
      const dist = new Map([[srcRouter.id, 0]]);
      const nextHopMap = new Map();
      const q = [srcRouter.id];
      while (q.length > 0) {
        const curr = q.shift();
        const d = dist.get(curr);
        if (d >= 15) continue; // RIP max hop = 15
        for (const adj of ripAdj) {
          let nb = null, nbIp = null, exitIf = null;
          if (adj.r1 === curr) { nb = adj.r2; nbIp = adj.if2.ip; exitIf = adj.if1.name; }
          else if (adj.r2 === curr) { nb = adj.r1; nbIp = adj.if1.ip; exitIf = adj.if2.name; }
          if (nb && !dist.has(nb)) {
            dist.set(nb, d + 1);
            nextHopMap.set(nb, curr === srcRouter.id ? { nextHopIp: nbIp, localIface: exitIf } : nextHopMap.get(curr));
            q.push(nb);
          }
        }
      }

      for (const [rId, hops] of dist.entries()) {
        if (rId === srcRouter.id) continue;
        const targetRouter = this.nodes.get(rId);
        const hopInfo = nextHopMap.get(rId);
        if (!targetRouter || !hopInfo) continue;
        Object.values(targetRouter.interfaces || {}).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            const mask = ifc.subnet || ifc.mask || '255.255.255.0';
            const isLocal = Object.values(srcRouter.interfaces || {}).some(sIf => sIf.ip && sIf.status === 'UP' && this.areSubnetNeighbors(sIf.ip, ifc.ip, sIf.subnet || sIf.mask || '255.255.255.0'));
            if (!isLocal) {
              const subnetIp = this.calculateSubnetNetwork(ifc.ip, mask);
              const cidr = this.subnetMaskToCIDR(mask);
              const routeEntry = {
                destination: `${subnetIp}/${cidr}`,
                network: subnetIp,
                mask,
                nextHop: hopInfo.nextHopIp,
                iface: hopInfo.localIface,
                proto: 'R',
                metric: hops,
                adminDist: 120
              };
              if (!srcRouter.routingTable) srcRouter.routingTable = [];
              const idx = srcRouter.routingTable.findIndex(rt => rt.destination === routeEntry.destination);
              if (idx === -1) srcRouter.routingTable.push(routeEntry);
              else if ((srcRouter.routingTable[idx].adminDist ?? 120) > 120 || (srcRouter.routingTable[idx].adminDist === 120 && hops < srcRouter.routingTable[idx].metric)) {
                srcRouter.routingTable[idx] = routeEntry;
              }
            }
          }
        });
      }
    });
  }

  recomputeEIGRP() {
    const routers = Array.from(this.nodes.values()).filter(n =>
      n.powerOn && (n.category === 'routers' || (n.type && n.type.toLowerCase().includes('router')))
    );
    routers.forEach(r => {
      r.eigrpNeighbors = [];
      if (r.routingTable) r.routingTable = r.routingTable.filter(route => route.proto !== 'D');
    });

    const activeEigrp = new Map();
    routers.forEach(r => {
      const asNum = r.eigrpConfig?.as;
      const nets = r.eigrpConfig?.networks || [];
      const list = [];
      if (asNum && nets.length > 0) {
        Object.values(r.interfaces || {}).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            for (const net of nets) {
              if (this.ipMatchesWildcard(ifc.ip, net.network || net, net.wildcard || '0.0.0.255')) {
                list.push({ iface: ifc, as: asNum });
                break;
              }
            }
          }
        });
      }
      activeEigrp.set(r.id, list);
    });

    const eigrpAdj = [];
    this.links.forEach(l => {
      if (l.isFaulted || l.status === 'DOWN') return;
      const listA = activeEigrp.get(l.srcNodeId) || [];
      const listB = activeEigrp.get(l.dstNodeId) || [];
      const ifA = listA.find(x => x.iface.name === l.srcPort);
      const ifB = listB.find(x => x.iface.name === l.dstPort);
      const maskA = ifA?.iface.subnet || ifA?.iface.mask || '255.255.255.0';
      const maskB = ifB?.iface.subnet || ifB?.iface.mask || '255.255.255.0';
      if (ifA && ifB && ifA.as === ifB.as && maskA === maskB && this.areSubnetNeighbors(ifA.iface.ip, ifB.iface.ip, maskA)) {
        const nodeA = this.nodes.get(l.srcNodeId);
        const nodeB = this.nodes.get(l.dstNodeId);
        nodeA.eigrpNeighbors.push({ address: ifB.iface.ip, interface: ifA.iface.name, hold: 12, uptime: '00:05:10', srtt: 14, rto: 200, qCnt: 0, seq: 1 });
        nodeB.eigrpNeighbors.push({ address: ifA.iface.ip, interface: ifB.iface.name, hold: 12, uptime: '00:05:10', srtt: 14, rto: 200, qCnt: 0, seq: 1 });
        eigrpAdj.push({ r1: nodeA.id, if1: ifA.iface, r2: nodeB.id, if2: ifB.iface, cost: l.cableType === 'serial' ? 2170112 : 30720 });
      }
    });

    routers.forEach(srcRouter => {
      const dist = new Map([[srcRouter.id, 0]]);
      const nextHopMap = new Map();
      const unvisited = new Set(routers.map(r => r.id));
      while (unvisited.size > 0) {
        let curr = null, minD = Infinity;
        for (const rId of unvisited) {
          const d = dist.has(rId) ? dist.get(rId) : Infinity;
          if (d < minD) { minD = d; curr = rId; }
        }
        if (!curr || minD === Infinity) break;
        unvisited.delete(curr);
        for (const adj of eigrpAdj) {
          let nb = null, nbIp = null, exitIf = null;
          if (adj.r1 === curr) { nb = adj.r2; nbIp = adj.if2.ip; exitIf = adj.if1.name; }
          else if (adj.r2 === curr) { nb = adj.r1; nbIp = adj.if1.ip; exitIf = adj.if2.name; }
          if (nb && unvisited.has(nb) && minD + adj.cost < (dist.get(nb) ?? Infinity)) {
            dist.set(nb, minD + adj.cost);
            nextHopMap.set(nb, curr === srcRouter.id ? { nextHopIp: nbIp, localIface: exitIf } : nextHopMap.get(curr));
          }
        }
      }
      for (const [rId, metric] of dist.entries()) {
        if (rId === srcRouter.id) continue;
        const targetRouter = this.nodes.get(rId);
        const hopInfo = nextHopMap.get(rId);
        if (!targetRouter || !hopInfo) continue;
        Object.values(targetRouter.interfaces || {}).forEach(ifc => {
          if (ifc.ip && ifc.status === 'UP') {
            const mask = ifc.subnet || ifc.mask || '255.255.255.0';
            const isLocal = Object.values(srcRouter.interfaces || {}).some(sIf => sIf.ip && sIf.status === 'UP' && this.areSubnetNeighbors(sIf.ip, ifc.ip, sIf.subnet || sIf.mask || '255.255.255.0'));
            if (!isLocal) {
              const subnetIp = this.calculateSubnetNetwork(ifc.ip, mask);
              const cidr = this.subnetMaskToCIDR(mask);
              const routeEntry = {
                destination: `${subnetIp}/${cidr}`,
                network: subnetIp,
                mask,
                nextHop: hopInfo.nextHopIp,
                iface: hopInfo.localIface,
                proto: 'D',
                metric: metric + 28160,
                adminDist: 90
              };
              if (!srcRouter.routingTable) srcRouter.routingTable = [];
              const idx = srcRouter.routingTable.findIndex(rt => rt.destination === routeEntry.destination);
              if (idx === -1) srcRouter.routingTable.push(routeEntry);
              else if ((srcRouter.routingTable[idx].adminDist ?? 90) > 90) srcRouter.routingTable[idx] = routeEntry;
            }
          }
        });
      }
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

  isRouterNode(node) {
    if (!node) return false;
    const t = (node.type || '').toLowerCase();
    return node.layer === 3 || node.category === 'routers' || t.includes('router') || t.includes('l3');
  }

  isSwitchNode(node) {
    if (!node || this.isRouterNode(node)) return false;
    const t = (node.type || '').toLowerCase();
    return node.category === 'switches' || node.layer === 2 || t.includes('switch') || t.includes('bridge') || t.includes('hub');
  }

  isPortEffectiveUp(node, portName) {
    if (!node || !node.powerOn || !portName) return false;
    const ifc = node.interfaces?.[portName];
    if (!ifc || ifc.status === 'DOWN' || ifc.errDisabled) return false;
    if (ifc.parent) {
      const pIfc = node.interfaces?.[ifc.parent];
      if (!pIfc || pIfc.status === 'DOWN') return false;
    }
    return true;
  }

  _switchAllowsVlan(iface, vlanId, isOutgoing) {
    if (!iface) return true;
    const mode = (iface.switchportMode || iface.mode || 'access').toLowerCase();
    if (mode === 'trunk') {
      const allowed = iface.allowedVlans;
      if (Array.isArray(allowed) && allowed.length > 0 && !allowed.includes(vlanId)) return false;
      if (typeof allowed === 'string' && allowed !== 'all') {
        const list = allowed.split(',').map(x => parseInt(x.trim(), 10)).filter(Boolean);
        if (list.length > 0 && !list.includes(vlanId)) return false;
      }
      return true;
    }
    const portVlan = Number(iface.vlan || 1);
    return portVlan === Number(vlanId || 1);
  }

  getL2DomainNodes(startNodeId, startPortName = null, initialVlan = null) {
    this.updateLinkStatuses();
    const startNode = this.nodes.get(startNodeId);
    if (!startNode || !startNode.powerOn) return [];

    const startIface = startPortName ? startNode.interfaces?.[startPortName] : Object.values(startNode.interfaces || {}).find(i => i.connectedTo && i.status === 'UP');
    if (!startIface) return [];
    const physStartPort = startIface.parent || startIface.name;
    const startVlan = initialVlan ?? startIface.vlanId ?? startIface.vlan ?? 1;

    const results = [];
    const visited = new Set([`${startNodeId}::${physStartPort}::${startVlan}`]);
    const queue = [{ nodeId: startNodeId, portName: physStartPort, vlan: startVlan, path: [startNodeId], expectTagged: Boolean(startIface.parent && startIface.vlanId) }];

    while (queue.length > 0) {
      const curr = queue.shift();
      const link = this.links.find(l =>
        !l.isFaulted && l.status === 'UP' && l.stpStatus !== 'BLOCKING' && l.stpStatus !== 'DOWN' &&
        ((l.srcNodeId === curr.nodeId && l.srcPort === curr.portName) || (l.dstNodeId === curr.nodeId && l.dstPort === curr.portName))
      );
      if (!link) continue;

      const peerId = (link.srcNodeId === curr.nodeId) ? link.dstNodeId : link.srcNodeId;
      const peerPort = (link.srcNodeId === curr.nodeId) ? link.dstPort : link.srcPort;
      const peerNode = this.nodes.get(peerId);
      if (!peerNode || !peerNode.powerOn) continue;

      const peerIface = peerNode.interfaces?.[peerPort];
      if (!peerIface || peerIface.status === 'DOWN' || peerIface.errDisabled) continue;

      const nextPath = [...curr.path, peerId];

      if (this.isSwitchNode(peerNode)) {
        if (!this._switchAllowsVlan(peerIface, curr.vlan, false)) continue;
        const effectiveVlan = (peerIface.switchportMode === 'trunk' || peerIface.mode === 'trunk')
          ? curr.vlan
          : Number(peerIface.vlan || curr.vlan || 1);

        // Learn MAC in switch MAC table if available
        if (peerNode.macTable && peerNode.macTable instanceof Map && startIface.mac) {
          peerNode.macTable.set(startIface.mac, { port: peerPort, vlan: effectiveVlan, type: 'DYNAMIC' });
        }

        // Flood / forward out all other switch ports in same VLAN
        Object.values(peerNode.interfaces || {}).forEach(outIfc => {
          if (outIfc.name === peerPort || !outIfc.connectedTo || outIfc.status === 'DOWN' || outIfc.errDisabled) return;
          if (!this._switchAllowsVlan(outIfc, effectiveVlan, true)) return;
          const vKey = `${peerId}::${outIfc.name}::${effectiveVlan}`;
          if (!visited.has(vKey)) {
            visited.add(vKey);
            const outMode = (outIfc.switchportMode || outIfc.mode || 'access').toLowerCase();
            queue.push({ nodeId: peerId, portName: outIfc.name, vlan: effectiveVlan, path: nextPath, expectTagged: outMode === 'trunk' });
          }
        });
      } else {
        // Endpoint or Router
        // Check physical interface
        if (!curr.expectTagged || !this.isRouterNode(peerNode)) {
          results.push({ node: peerNode, portName: peerPort, iface: peerIface, path: nextPath, vlan: curr.vlan });
        }
        // Check subinterfaces on router (Router-on-a-Stick)
        Object.values(peerNode.interfaces || {}).forEach(subIfc => {
          if (subIfc.parent === peerPort && subIfc.status !== 'DOWN') {
            const subVlan = Number(subIfc.vlanId || subIfc.vlan || 1);
            if (!curr.expectTagged || subVlan === Number(curr.vlan)) {
              results.push({ node: peerNode, portName: subIfc.name, iface: subIfc, path: nextPath, vlan: subVlan });
            }
          }
        });
      }
    }
    return results;
  }

  _matchLongestRoute(router, targetIp) {
    const targetNum = this.ipToLong(targetIp);
    let best = null;
    let bestCidr = -1;
    let bestAd = Infinity;
    let bestMetric = Infinity;

    const routes = Array.isArray(router.routingTable) ? router.routingTable : [];
    for (const r of routes) {
      const netStr = r.network || (r.destination ? r.destination.split('/')[0] : null);
      const maskStr = r.mask || (r.destination && r.destination.includes('/') ? this.cidrToMask(parseInt(r.destination.split('/')[1], 10)) : '255.255.255.0');
      if (!netStr || !maskStr) continue;
      const maskNum = this.ipToLong(maskStr);
      if ((targetNum & maskNum) === (this.ipToLong(netStr) & maskNum)) {
        const cidr = this.subnetMaskToCIDR(maskStr);
        const ad = r.adminDist ?? (r.proto === 'S' ? 1 : r.proto === 'D' ? 90 : r.proto === 'O' ? 110 : r.proto === 'R' ? 120 : 200);
        const metric = r.metric ?? 1;
        if (cidr > bestCidr || (cidr === bestCidr && ad < bestAd) || (cidr === bestCidr && ad === bestAd && metric < bestMetric)) {
          best = r;
          bestCidr = cidr;
          bestAd = ad;
          bestMetric = metric;
        }
      }
    }
    return best;
  }

  cidrToMask(cidr) {
    const bits = Math.max(0, Math.min(32, Number(cidr) || 0));
    const num = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return this.longToIp(num);
  }

  _checkAclPermits(node, ifaceName, direction, srcIp, dstIp) {
    const ifc = node?.interfaces?.[ifaceName];
    const aclId = direction === 'in' ? ifc?.aclIn : ifc?.aclOut;
    if (!aclId || !(node.accessLists instanceof Map)) return true;
    const rules = node.accessLists.get(aclId) || node.accessLists.get(String(aclId));
    if (!Array.isArray(rules) || rules.length === 0) return true;
    for (const rule of rules) {
      const matchSrc = !rule.src || rule.src === 'any' || this.ipMatchesWildcard(srcIp, rule.src, rule.srcWildcard || '0.0.0.0');
      const matchDst = !rule.dst || rule.dst === 'any' || this.ipMatchesWildcard(dstIp, rule.dst, rule.dstWildcard || '0.0.0.0');
      if (matchSrc && matchDst) return rule.action === 'permit';
    }
    return false; // Implicit deny any
  }

  resolveL3Route(srcNodeId, targetIp, options = {}) {
    this.updateLinkStatuses();
    const srcNode = this.nodes.get(srcNodeId);
    if (!srcNode) return { success: false, reason: 'NO_SRC', msg: 'Nodo de origen no existe.' };
    if (!srcNode.powerOn) return { success: false, reason: 'SRC_OFF', msg: `El dispositivo ${srcNode.name} está apagado.` };

    const srcIfaces = Object.values(srcNode.interfaces || {}).filter(i => i.ip && i.ip !== '0.0.0.0' && this.isPortEffectiveUp(srcNode, i.name));
    if (srcIfaces.length === 0) {
      return { success: false, reason: 'NO_SRC_IP', msg: `El dispositivo ${srcNode.name} no tiene interfaz IP activa.` };
    }

    // Check if targetIp is local on srcNode itself
    const selfIface = srcIfaces.find(i => i.ip === targetIp);
    if (selfIface) {
      return {
        success: true,
        fullPath: [srcNodeId],
        traceHops: [],
        ttlRemaining: 64,
        arpEvents: [],
        srcIface: selfIface,
        targetNode: srcNode,
        targetIface: selfIface
      };
    }

    let currNode = srcNode;
    let srcIp = srcIfaces[0].ip;
    let firstSrcIface = srcIfaces[0];
    const fullPath = [srcNodeId];
    const traceHops = [];
    const arpEvents = [];
    const visitedRouters = new Set();
    let ttl = options.ttl || 64;

    for (let hop = 0; hop < 30; hop++) {
      let outIface = null;
      let nextHopIp = null;

      if (!this.isRouterNode(currNode)) {
        // Host / Server: pick matching subnet interface or default gateway
        const sameSubIface = srcIfaces.find(i => this.areSubnetNeighbors(i.ip, targetIp, i.subnet || i.mask || '255.255.255.0'));
        if (sameSubIface) {
          outIface = sameSubIface;
          nextHopIp = targetIp;
        } else {
          const gwIface = srcIfaces.find(i => (i.gateway || currNode.defaultGateway || currNode.gateway) && (i.gateway || currNode.defaultGateway || currNode.gateway) !== '0.0.0.0');
          const gw = gwIface ? (gwIface.gateway || currNode.defaultGateway || currNode.gateway) : null;
          if (!gw) {
            return { success: false, reason: 'NO_GATEWAY', failedNode: currNode, srcIface: firstSrcIface, traceHops, arpEvents, msg: `Destino ${targetIp} fuera de la subred local y ${currNode.name} no tiene Default Gateway.` };
          }
          if (!this.areSubnetNeighbors(gwIface.ip, gw, gwIface.subnet || gwIface.mask || '255.255.255.0')) {
            return { success: false, reason: 'BAD_GATEWAY', failedNode: currNode, srcIface: firstSrcIface, traceHops, arpEvents, msg: `El Default Gateway ${gw} de ${currNode.name} no pertenece a su subred local.` };
          }
          outIface = gwIface;
          nextHopIp = gw;
        }
        firstSrcIface = outIface;
        srcIp = outIface.ip;
      } else {
        if (visitedRouters.has(currNode.id)) {
          return { success: false, reason: 'LOOP', failedNode: currNode, srcIface: firstSrcIface, traceHops, arpEvents, msg: `Bucle de enrutamiento detectado en ${currNode.name}.` };
        }
        visitedRouters.add(currNode.id);

        // Check if targetIp is on currNode itself
        const localHit = Object.values(currNode.interfaces || {}).find(i => i.ip === targetIp && this.isPortEffectiveUp(currNode, i.name));
        if (localHit) {
          return {
            success: true,
            fullPath,
            traceHops,
            ttlRemaining: ttl,
            arpEvents,
            srcIface: firstSrcIface,
            targetNode: currNode,
            targetIface: localHit
          };
        }

        // Check directly connected subnets on this router
        const connectedIf = Object.values(currNode.interfaces || {}).find(i =>
          i.ip && this.isPortEffectiveUp(currNode, i.name) && this.areSubnetNeighbors(i.ip, targetIp, i.subnet || i.mask || '255.255.255.0')
        );
        if (connectedIf) {
          outIface = connectedIf;
          nextHopIp = targetIp;
        } else {
          // Longest Prefix Match on routing table
          const route = this._matchLongestRoute(currNode, targetIp);
          if (!route) {
            return {
              success: false,
              reason: 'NO_ROUTE',
              failedNode: currNode,
              srcIface: firstSrcIface,
              traceHops,
              arpEvents,
              msg: `Host de destino inaccesible: ${currNode.name} no tiene ruta hacia ${targetIp}.`
            };
          }
          if (route.nextHop && route.nextHop !== '0.0.0.0') {
            nextHopIp = route.nextHop;
            outIface = Object.values(currNode.interfaces || {}).find(i =>
              i.ip && this.isPortEffectiveUp(currNode, i.name) && this.areSubnetNeighbors(i.ip, nextHopIp, i.subnet || i.mask || '255.255.255.0')
            ) || (route.iface ? currNode.interfaces?.[route.iface] : null);
          } else if (route.iface) {
            outIface = currNode.interfaces?.[route.iface];
            nextHopIp = targetIp;
          }
        }
        if (hop === 0 && outIface?.ip) {
          firstSrcIface = outIface;
          srcIp = outIface.ip;
        }
      }

      if (!outIface || !this.isPortEffectiveUp(currNode, outIface.name)) {
        return { success: false, reason: 'IFACE_DOWN', failedNode: currNode, srcIface: firstSrcIface, traceHops, arpEvents, msg: `Interfaz de salida apagada o sin enlace en ${currNode.name}.` };
      }

      if (!this._checkAclPermits(currNode, outIface.name, 'out', srcIp, targetIp)) {
        return { success: false, reason: 'ACL_DENY', failedNode: currNode, srcIface: firstSrcIface, traceHops, arpEvents, msg: `Paquete bloqueado por ACL de salida en ${currNode.name} (${outIface.name}).` };
      }

      // Traverse L2 broadcast domain from (currNode, outIface)
      const isSerialP2P = outIface.name.toLowerCase().startsWith('serial');
      const domainNodes = this.getL2DomainNodes(currNode.id, outIface.name, outIface.vlanId || outIface.vlan || 1);

      let nextHit = null;
      if (isSerialP2P && domainNodes.length > 0) {
        nextHit = domainNodes.find(d => d.iface.ip === nextHopIp) || domainNodes[0];
        if (nextHit && nextHit.iface.ip && nextHit.iface.ip !== nextHopIp && !this.areSubnetNeighbors(outIface.ip, nextHit.iface.ip, outIface.subnet || outIface.mask || '255.255.255.0')) {
          nextHit = null;
        }
      } else {
        nextHit = domainNodes.find(d => d.iface.ip === nextHopIp);
      }

      if (!nextHit) {
        // Record unanswered ARP Request in Wireshark
        if (!isSerialP2P && !options.skipHistory) {
          this.packetHistory.unshift({
            id: this.nextPacketId++,
            time: new Date().toLocaleTimeString(),
            srcNodeId: currNode.id,
            dstNodeId: null,
            srcIp: outIface.ip,
            dstIp: nextHopIp,
            protocol: 'ARP',
            type: 'ARP',
            status: 'ERR_TIMEOUT',
            info: `Who has ${nextHopIp}? Tell ${outIface.ip} (Sin respuesta)`
          });
        }
        return {
          success: false,
          reason: 'ARP_TIMEOUT',
          failedNode: currNode,
          srcIface: firstSrcIface,
          traceHops,
          arpEvents,
          msg: `Tiempo de espera agotado: no hubo respuesta ARP para ${nextHopIp} desde ${currNode.name}.`
        };
      }

      // Check ACL inbound on next node
      if (!this._checkAclPermits(nextHit.node, nextHit.portName, 'in', srcIp, targetIp)) {
        return { success: false, reason: 'ACL_DENY', failedNode: nextHit.node, srcIface: firstSrcIface, traceHops, arpEvents, msg: `Paquete bloqueado por ACL de entrada en ${nextHit.node.name} (${nextHit.portName}).` };
      }

      // Resolve ARP if not serial P2P and not cached
      if (!isSerialP2P && currNode.arpTable instanceof Map && !currNode.arpTable.has(nextHopIp)) {
        currNode.arpTable.set(nextHopIp, { mac: nextHit.iface.mac, iface: outIface.name, timestamp: Date.now() });
        arpEvents.push({ node: currNode.name, ip: nextHopIp, mac: nextHit.iface.mac });
        if (!options.skipHistory) {
          this.packetHistory.unshift(
            { id: this.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: currNode.id, dstNodeId: nextHit.node.id, srcIp: outIface.ip, dstIp: nextHopIp, protocol: 'ARP', type: 'ARP', status: 'DELIVERED', info: `Who has ${nextHopIp}? Tell ${outIface.ip}` },
            { id: this.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: nextHit.node.id, dstNodeId: currNode.id, srcIp: nextHopIp, dstIp: outIface.ip, protocol: 'ARP', type: 'ARP', status: 'DELIVERED', info: `${nextHopIp} is at ${nextHit.iface.mac}` }
          );
        }
      }

      // Append L2 path hops (avoid duplicating currNode)
      for (let p = 1; p < nextHit.path.length; p++) {
        fullPath.push(nextHit.path[p]);
      }

      if (nextHit.iface.ip === targetIp) {
        return {
          success: true,
          fullPath,
          traceHops,
          ttlRemaining: ttl,
          arpEvents,
          srcIface: firstSrcIface,
          targetNode: nextHit.node,
          targetIface: nextHit.iface
        };
      }

      // Must be a router hop
      if (!this.isRouterNode(nextHit.node)) {
        return { success: false, reason: 'NON_ROUTER_HOP', failedNode: nextHit.node, srcIface: firstSrcIface, traceHops, arpEvents, msg: `El dispositivo intermedio ${nextHit.node.name} no realiza enrutamiento IP.` };
      }

      ttl -= 1;
      traceHops.push({ nodeId: nextHit.node.id, name: nextHit.node.name, ip: nextHit.iface.ip });
      if (ttl <= 0) {
        return { success: false, reason: 'TTL_EXCEEDED', failedNode: nextHit.node, srcIface: firstSrcIface, traceHops, arpEvents, msg: `TTL agotado en ${nextHit.node.name} (${nextHit.iface.ip}).` };
      }

      currNode = nextHit.node;
    }

    return { success: false, reason: 'MAX_HOPS', srcIface: firstSrcIface, traceHops, arpEvents, msg: 'Límite de saltos excedido.' };
  }

  probeSingleICMP(srcNodeId, targetIp, options = {}) {
    const startTs = performance?.now ? performance.now() : Date.now();
    const res = this.resolveL3Route(srcNodeId, targetIp, options);
    const baseRtt = Math.max(1, Math.round((res.fullPath?.length || 1) * 2 + Math.random() * 3));

    if (!res.success) {
      const errPkt = {
        id: this.nextPacketId++,
        type: 'ICMP',
        protocol: res.reason === 'NO_ROUTE' || res.reason === 'NO_GATEWAY' ? 'ICMP Destination Unreachable' : 'ICMP Echo (Request Timeout)',
        srcNodeId,
        srcPort: res.srcIface?.name || 'FastEthernet0',
        srcIp: res.srcIface?.ip || '0.0.0.0',
        dstNodeId: res.failedNode?.id || null,
        dstIp: targetIp,
        status: res.reason === 'NO_ROUTE' ? 'ERR_NO_ROUTE' : 'ERR_TIMEOUT',
        errorReason: res.msg,
        time: new Date().toLocaleTimeString(),
        info: res.msg
      };
      if (!options.skipHistory) {
        this.packetHistory.unshift(errPkt);
        if (window.app) window.app.updatePacketInspectorUI();
      }
      return { success: false, reason: res.reason, msg: res.msg, traceHops: res.traceHops, packet: errPkt };
    }

    // Packet Tracer realism: very first packet when ARP was uncached times out while ARP resolves
    if (options.arpFirstDrop && res.arpEvents && res.arpEvents.length > 0) {
      return {
        success: false,
        reason: 'ARP_WARMUP',
        msg: 'Tiempo de espera agotado para esta solicitud (resolviendo ARP).',
        traceHops: res.traceHops,
        arpEvents: res.arpEvents
      };
    }

    const reqPkt = {
      id: this.nextPacketId++,
      type: 'ICMP',
      protocol: 'ICMP Echo Request',
      srcNodeId,
      srcPort: res.srcIface.name,
      srcIp: res.srcIface.ip,
      dstNodeId: res.targetNode.id,
      dstIp: targetIp,
      status: 'DELIVERED',
      time: new Date().toLocaleTimeString(),
      info: `Echo (ping) request id=0x0001 ttl=${res.ttlRemaining}`
    };
    const repPkt = {
      id: this.nextPacketId++,
      type: 'ICMP',
      protocol: 'ICMP Echo Reply',
      srcNodeId: res.targetNode.id,
      srcPort: res.targetIface.name,
      srcIp: targetIp,
      dstNodeId: srcNodeId,
      dstIp: res.srcIface.ip,
      status: 'SUCCESS',
      time: new Date().toLocaleTimeString(),
      info: `Echo (ping) reply id=0x0001 ttl=${res.ttlRemaining} time=${baseRtt}ms`
    };
    if (!options.skipHistory) {
      this.packetHistory.unshift(repPkt, reqPkt);
      if (window.app) window.app.updatePacketInspectorUI();
    }

    const elapsed = Math.max(1, Math.round((performance?.now ? performance.now() : Date.now()) - startTs)) + baseRtt;
    return {
      success: true,
      rttMs: elapsed,
      ttl: res.ttlRemaining,
      hops: res.traceHops.length,
      traceHops: res.traceHops,
      fullPath: res.fullPath,
      targetNode: res.targetNode
    };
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

    const routeRes = this.resolveL3Route(srcNodeId, targetIp, { skipHistory: true });
    if (!routeRes.success || !routeRes.fullPath) {
      // If it failed at an intermediate/remote router hop, animate the packet up to that failing hop in real time!
      const failedId = routeRes.failedNode?.id;
      const partialPath = (failedId && failedId !== srcNodeId) ? this.findPath(srcNodeId, failedId) : null;
      if (partialPath && partialPath.length >= 2) {
        const failPkt = {
          id: this.nextPacketId++,
          type: 'ICMP',
          protocol: 'ICMP Echo Request',
          srcNodeId,
          srcPort: activeIface.name,
          srcIp: activeIface.ip,
          srcMac: activeIface.mac,
          dstNodeId: failedId,
          finalDstNodeId: targetNode.id,
          dstIp: targetIp,
          dstMac: targetIface?.mac || '00:00:00:00:00:00',
          currentNodeId: srcNodeId,
          fullPath: partialPath,
          hopIndex: 0,
          path: [srcNodeId],
          progress: 0,
          status: 'IN_FLIGHT',
          info: `Echo Request en tránsito hacia ${targetIp}...`,
          pendingDrop: { reason: routeRes.reason, msg: routeRes.msg, failedNodeId: failedId },
          arpEvents: routeRes.arpEvents || [],
          time: new Date().toLocaleTimeString(),
          payload: { data: 'PING_ECHO_DATA', ttl: 64, isReply: false }
        };
        this.packetQueue.push(failPkt);
        this.packetHistory.unshift(failPkt);
        if (window.app) window.app.updatePacketInspectorUI();
        return { success: true, inFlight: true, willFail: true, msg: `Enviando paquete hacia ${targetIp}...`, packet: failPkt };
      }

      const errPkt = {
        id: this.nextPacketId++,
        type: 'ICMP',
        protocol: routeRes.reason === 'NO_ROUTE' || routeRes.reason === 'NO_GATEWAY' ? 'ICMP Echo (No Route to Host)' : 'ICMP Echo (Timeout)',
        srcNodeId,
        srcPort: activeIface.name,
        srcIp: activeIface.ip,
        srcMac: activeIface.mac,
        dstNodeId: routeRes.failedNode?.id || targetNode.id,
        dstIp: targetIp,
        dstMac: targetIface?.mac || '00:00:00:00:00:00',
        currentNodeId: srcNodeId,
        fullPath: [srcNodeId],
        hopIndex: 0,
        path: [srcNodeId],
        progress: 0,
        status: routeRes.reason === 'NO_ROUTE' || routeRes.reason === 'NO_GATEWAY' ? 'ERR_NO_ROUTE' : 'ERR_TIMEOUT',
        errorReason: routeRes.msg,
        info: routeRes.msg,
        time: new Date().toLocaleTimeString(),
        payload: { data: routeRes.reason || 'NO_ROUTE', ttl: 0, isReply: false }
      };
      this.packetHistory.unshift(errPkt);
      if (window.app) window.app.updatePacketInspectorUI();
      return { success: false, msg: routeRes.msg, packet: errPkt };
    }

    const path = routeRes.fullPath;
    if (path.length < 1) {
      return { success: false, msg: `Destino ${targetIp} inalcanzable.` };
    }

    const packet = {
      id: this.nextPacketId++,
      type: 'ICMP',
      protocol: 'ICMP Echo Request',
      srcNodeId,
      srcPort: routeRes.srcIface.name,
      srcIp: routeRes.srcIface.ip,
      srcMac: routeRes.srcIface.mac,
      dstNodeId: routeRes.targetNode.id,
      dstIp: targetIp,
      dstMac: routeRes.targetIface.mac,
      currentNodeId: srcNodeId,
      fullPath: path,
      hopIndex: 0,
      path: [srcNodeId],
      progress: 0,
      status: 'IN_FLIGHT',
      info: `Echo Request en tránsito hacia ${targetIp}...`,
      arpEvents: routeRes.arpEvents || [],
      time: new Date().toLocaleTimeString(),
      payload: { data: 'PING_ECHO_DATA', ttl: 64, isReply: false }
    };

    this.packetQueue.push(packet);
    this.packetHistory.unshift(packet);
    if (window.app) window.app.updatePacketInspectorUI();

    return { success: true, inFlight: true, msg: `Enviando ICMP Echo Request desde ${srcNode.name} hacia ${targetIp}...`, packet };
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
          if (window.app) {
            window.app.onPduResolved?.(pkt, false, pkt.errorReason);
            window.app.updatePacketInspectorUI();
          }
          continue;
        }

        // Emit real ARP event if this hop resolved ARP on arrival
        if (Array.isArray(pkt.arpEvents) && pkt.arpEvents.length > 0) {
          const idxArp = pkt.arpEvents.findIndex(a => a.node === currNode.name || a.node === this.nodes.get(prevNodeId)?.name);
          if (idxArp !== -1) {
            const ev = pkt.arpEvents.splice(idxArp, 1)[0];
            this.packetHistory.unshift(
              { id: this.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: prevNodeId, dstNodeId: currNode.id, srcIp: pkt.srcIp, dstIp: ev.ip, protocol: 'ARP', type: 'ARP', status: 'DELIVERED', info: `Who has ${ev.ip}? Tell ${ev.node}` },
              { id: this.nextPacketId++, time: new Date().toLocaleTimeString(), srcNodeId: currNode.id, dstNodeId: prevNodeId, srcIp: ev.ip, dstIp: pkt.srcIp, protocol: 'ARP', type: 'ARP', status: 'DELIVERED', info: `${ev.ip} is at ${ev.mac}` }
            );
            if (window.app) window.app.updatePacketInspectorUI();
          }
        }

        // If packet has a pending drop at this failing router/hop, fail RIGHT HERE in real time
        if (pkt.pendingDrop && (currNode.id === pkt.pendingDrop.failedNodeId || pkt.hopIndex >= pkt.fullPath.length - 1)) {
          pkt.status = pkt.pendingDrop.reason === 'NO_ROUTE' ? 'ERR_NO_ROUTE' : 'DROPPED';
          pkt.errorReason = pkt.pendingDrop.msg;
          pkt.info = pkt.pendingDrop.msg;
          this.packetQueue.splice(i, 1);
          if (window.app) {
            window.app.soundEngine?.playPingFail?.();
            window.app._showToast?.(`❌ ${pkt.pendingDrop.msg}`, 'error');
            window.app.onPduResolved?.(pkt, false, pkt.pendingDrop.msg);
            window.app.updatePacketInspectorUI();
            window.app.renderFlowGraph?.();
          }
          continue;
        }

        // B. Port-Security Check (Switch Interfaces)
        if (currNode.portSecurityConfig && (currNode.type.includes('switch') || currNode.layer === 2)) {
          if (currentLink) {
            const incomingPort = (currentLink.srcNodeId === currNode.id) ? currentLink.srcPort : currentLink.dstPort;
            const sec = incomingPort ? currNode.portSecurityConfig.get(incomingPort) : null;
            if (sec && sec.enabled && pkt.srcMac && pkt.srcMac !== 'FF:FF:FF:FF:FF:FF') {
              if (!sec.allowedMacs) sec.allowedMacs = new Set(Array.isArray(sec.learnedMacs) ? sec.learnedMacs : []);
              if (!sec.stickyMacs) sec.stickyMacs = new Set();
              const maxAllowed = sec.maxMac ?? sec.maximum ?? 1;
              if (!sec.allowedMacs.has(pkt.srcMac)) {
                if (sec.allowedMacs.size < maxAllowed) {
                  sec.allowedMacs.add(pkt.srcMac);
                  if (Array.isArray(sec.learnedMacs) && !sec.learnedMacs.includes(pkt.srcMac)) sec.learnedMacs.push(pkt.srcMac);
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
              const activeRouterIf = (currentLink ? (currNode.interfaces?.[currentLink.srcNodeId === currNode.id ? currentLink.srcPort : currentLink.dstPort]) : null) ||
                Object.values(currNode.interfaces).find(inf => inf.ip && inf.status === 'UP') ||
                Object.values(currNode.interfaces)[0];
              const routerIp = activeRouterIf?.ip || '0.0.0.0';
              const icmpTtlExceeded = {
                id: this.nextPacketId++,
                type: 'ICMP',
                protocol: 'ICMP Time Exceeded (TTL=0)',
                srcNodeId: currNode.id,
                srcPort: activeRouterIf?.name || 'FastEthernet0',
                srcIp: routerIp,
                srcMac: activeRouterIf?.mac || '00:50:79:66:00:01',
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
          pkt.info = pkt.payload?.isReply ? `Echo Reply recibido en ${dstNode.name}` : `Echo Request entregado en ${dstNode.name}`;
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
              info: `Echo Reply en tránsito de regreso a ${pkt.srcIp}...`,
              time: new Date().toLocaleTimeString(),
              payload: { data: 'PING_ECHO_REPLY', ttl: 64, isReply: true, requestId: pkt.id }
            };
            this.packetQueue.push(replyPacket);
            this.packetHistory.unshift(replyPacket);
            if (window.app) window.app.updatePacketInspectorUI();
          } else if (pkt.payload?.isReply) {
            pkt.status = 'SUCCESS';
            pkt.info = `Echo Reply recibido desde ${pkt.srcIp} (OK)`;
            const req = this.packetHistory.find(h => (pkt.payload?.requestId && h.id === pkt.payload.requestId) || (h.type === 'ICMP' && !h.payload?.isReply && h.srcNodeId === pkt.dstNodeId && h.dstIp === pkt.srcIp));
            if (req) {
              req.status = 'SUCCESS';
              req.info = `Echo Request <-> Echo Reply OK (${req.srcIp} -> ${req.dstIp})`;
            }
            if (window.app) {
              window.app.soundEngine?.playPingSuccess?.();
              window.app._showToast(`🎉 ¡Ping exitoso! Respuesta de ${pkt.srcIp} recibida.`, 'success');
              window.app.onPduResolved?.(pkt, true, `Transmisión bidireccional exitosa con ${pkt.srcIp}.`);
              window.app.updatePacketInspectorUI();
              window.app.renderFlowGraph?.();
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
    if (!clientNode || !clientNode.powerOn) return null;

    const clientIface = Object.values(clientNode.interfaces || {}).find(i => i.connectedTo && i.status !== 'DOWN') || Object.values(clientNode.interfaces || {})[0];
    if (!clientIface) return null;

    const domainNodes = this.getL2DomainNodes(clientNodeId, clientIface.name, clientIface.vlan || 1);
    let candidateServers = domainNodes
      .filter(d => d.node.id !== clientNodeId && d.node.services?.dhcp?.enabled && d.node.powerOn)
      .map(d => ({ node: d.node, iface: d.iface, cfg: d.node.services.dhcp, isRouterPool: false }));

    // Also check DHCP Relay (ip helper-address) on routers in the same L2 domain
    if (candidateServers.length === 0) {
      for (const d of domainNodes) {
        if (this.isRouterNode(d.node)) {
          const helpers = d.iface?.helperAddresses || [];
          for (const hIp of helpers) {
            const route = this.resolveL3Route(d.node.id, hIp, { skipHistory: true });
            if (route.success && route.targetNode?.services?.dhcp?.enabled && route.targetNode.powerOn) {
              candidateServers.push({ node: route.targetNode, iface: route.targetIface, cfg: route.targetNode.services.dhcp, isRouterPool: false });
            }
          }
          // Or Router's own DHCP pools
          if (Array.isArray(d.node.dhcpPools) && d.node.dhcpPools.length > 0 && d.iface.ip) {
            const matchingPool = d.node.dhcpPools.find(p => p.network && this.areSubnetNeighbors(d.iface.ip, p.network, p.mask || d.iface.subnet || '255.255.255.0'));
            if (matchingPool) {
              candidateServers.push({ node: d.node, iface: d.iface, cfg: matchingPool, isRouterPool: true });
            }
          }
        }
      }
    }

    if (candidateServers.length === 0) return null;

    const { node: srv, iface: srvIface, cfg } = candidateServers[0];
    const mask = cfg.mask || '255.255.255.0';
    const maskNum = this.ipToLong(mask);
    const startNum = this.ipToLong(cfg.startIp || (cfg.network ? this.longToIp(this.ipToLong(cfg.network) + 1) : '192.168.1.100'));
    const netNum = (startNum & maskNum) >>> 0;
    const bcastNum = (netNum | (~maskNum >>> 0)) >>> 0;
    const maxUsers = Math.max(1, Number(cfg.maxUsers) || 50);

    const usedIps = new Set(cfg.excludedIps || []);
    this.nodes.forEach(n => Object.values(n.interfaces || {}).forEach(i => {
      if (i.ip && i.ip !== '0.0.0.0' && ((this.ipToLong(i.ip) & maskNum) >>> 0) === netNum) {
        usedIps.add(i.ip);
      }
    }));

    let chosenIp = null;
    for (let offset = 0; offset < maxUsers; offset++) {
      const candidateNum = (startNum + offset) >>> 0;
      if (candidateNum <= netNum || candidateNum >= bcastNum) break;
      const candStr = this.longToIp(candidateNum);
      if (!usedIps.has(candStr)) {
        chosenIp = candStr;
        break;
      }
    }
    if (!chosenIp) return null;

    const clientMac = clientIface.mac || '0001.C7A1.' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
    const srvIp = srvIface?.ip || Object.values(srv.interfaces || {})[0]?.ip || '0.0.0.0';

    if (!cfg.leases) cfg.leases = [];
    cfg.leases = cfg.leases.filter(l => l.mac !== clientMac && l.ip !== chosenIp);
    cfg.leases.push({
      ip: chosenIp,
      mac: clientMac,
      hostname: clientNode.name,
      nodeId: clientNode.id,
      leasedAt: new Date().toLocaleTimeString(),
      leaseRemaining: '23h 59m'
    });

    if (!this.packetHistory) this.packetHistory = [];
    const tBase = new Date().toLocaleTimeString();
    const xid = '0x' + Math.floor(Math.random() * 0xffffff).toString(16);
    this.packetHistory.unshift(
      { id: this.nextPacketId++, time: tBase, srcNodeId: clientNode.id, dstNodeId: srv.id, srcIp: '0.0.0.0', dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Discover: XID=${xid} Client=${clientNode.name} (${clientMac})` },
      { id: this.nextPacketId++, time: tBase, srcNodeId: srv.id, dstNodeId: clientNode.id, srcIp: srvIp, dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Offer: Ofrecida IP ${chosenIp} por ${srv.name}` },
      { id: this.nextPacketId++, time: tBase, srcNodeId: clientNode.id, dstNodeId: srv.id, srcIp: '0.0.0.0', dstIp: '255.255.255.255', protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP Request: Aceptando concesión de ${chosenIp}` },
      { id: this.nextPacketId++, time: tBase, srcNodeId: srv.id, dstNodeId: clientNode.id, srcIp: srvIp, dstIp: chosenIp, protocol: 'DHCP', type: 'DHCP', status: 'DELIVERED', info: `DHCP ACK: Concesión confirmada IP ${chosenIp}/${this.subnetMaskToCIDR(mask)} GW ${cfg.gateway || ''}` }
    );

    if (window.app?.updatePacketInspectorUI) window.app.updatePacketInspectorUI();
    if (window.app?.renderFlowGraph) window.app.renderFlowGraph();

    return {
      ip: chosenIp,
      subnet: mask,
      gateway: cfg.gateway || '',
      dns: cfg.dns || '',
      serverId: srv.id
    };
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
          i.gateway = '';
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

      [
        { node: srcNode, ifc: srcNode.interfaces[link.srcPort] },
        { node: dstNode, ifc: dstNode.interfaces[link.dstPort] }
      ].forEach(({ node, ifc }) => {
        if (node.layer === 7 && ifc && ifc.ip && ifc.ip !== '0.0.0.0' && ifc.connectedTo) {
          const gw = ifc.gateway || node.defaultGateway || '';
          if (!gw || gw === '0.0.0.0') {
            this.diagnostics.push({
              type: 'MISSING_GATEWAY',
              severity: 'WARNING',
              title: `Puerta de Enlace (Default Gateway) faltante en ${node.name}`,
              description: `${node.name} está conectado a la red pero falta configurar su Gateway para enrutar tráfico fuera de su subred local.`,
              fixAction: () => {
                const parts = ifc.ip.split('.');
                parts[3] = '1';
                ifc.gateway = parts.join('.');
                node.defaultGateway = ifc.gateway;
                this.runDiagnostics();
              }
            });
          }
        }
      });
    });

    // 6. Check for Direct Host-to-Host or Host-to-Router Subnet & VLSM Mask Mismatch
    this.links.forEach(link => {
      const srcNode = this.nodes.get(link.srcNodeId);
      const dstNode = this.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) return;

      const srcIface = srcNode.interfaces[link.srcPort];
      const dstIface = dstNode.interfaces[link.dstPort];

      if (srcIface?.ip && srcIface.ip !== '0.0.0.0' && dstIface?.ip && dstIface.ip !== '0.0.0.0') {
        const maskA = srcIface.subnet || srcIface.mask || '255.255.255.0';
        const maskB = dstIface.subnet || dstIface.mask || '255.255.255.0';
        const srcNet = (ipToNum(srcIface.ip) & ipToNum(maskA)) >>> 0;
        const dstNet = (ipToNum(dstIface.ip) & ipToNum(maskB)) >>> 0;

        if (maskA !== maskB || srcNet !== dstNet) {
          this.diagnostics.push({
            type: 'SUBNET_MISMATCH',
            severity: 'DANGER',
            title: `Discrepancia de Subred / Máscara VLSM: ${srcNode.name} y ${dstNode.name}`,
            description: `${srcNode.name} (${srcIface.ip}/${maskA}) y ${dstNode.name} (${dstIface.ip}/${maskB}) están conectados directamente pero tienen máscaras distintas o residen en subredes diferentes.`,
            fixAction: () => {
              const srcParts = srcIface.ip.split('.');
              dstIface.ip = `${srcParts[0]}.${srcParts[1]}.${srcParts[2]}.2`;
              dstIface.subnet = maskA;
              dstIface.mask = maskA;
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
