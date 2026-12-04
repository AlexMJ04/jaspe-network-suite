/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - CISCO IOS CLI TERMINAL PARSER
   Full Standard Cisco IOS Command Line Execution Engine (100% Authentic)
   ========================================================================== */

function normalizePortName(input, interfaces) {
  if (!input || !interfaces) return null;
  const raw = input.trim();
  const clean = raw.toLowerCase().replace(/\s+/g, '');

  // 0. Handle subinterfaces (e.g. GigabitEthernet0/0.10 or fa0/0.10)
  const dotMatch = clean.match(/^(.+)\.(\d+)$/);
  if (dotMatch) {
    const parentPort = normalizePortName(dotMatch[1], interfaces);
    if (parentPort) return `${parentPort}.${dotMatch[2]}`;
    return null;
  }

  // 1. Exact match
  for (const p of Object.keys(interfaces)) {
    if (p.toLowerCase() === clean) return p;
  }

  // 2. Expand common abbreviations: fa, gi, se, lo, vl, po, tu
  let normalized = clean
    .replace(/^fastethernet/i, 'fa')
    .replace(/^gigabitethernet/i, 'gi')
    .replace(/^serial/i, 'se')
    .replace(/^loopback/i, 'lo')
    .replace(/^port-channel/i, 'po')
    .replace(/^portchannel/i, 'po')
    .replace(/^tunnel/i, 'tu')
    .replace(/^vlan/i, 'vl')
    .replace(/^g(?=[0-9])/i, 'gi')
    .replace(/^f(?=[0-9])/i, 'fa')
    .replace(/^s(?=[0-9])/i, 'se')
    .replace(/^p(?=[0-9])/i, 'po');

  for (const p of Object.keys(interfaces)) {
    const pNorm = p.toLowerCase()
      .replace(/^fastethernet/i, 'fa')
      .replace(/^gigabitethernet/i, 'gi')
      .replace(/^serial/i, 'se')
      .replace(/^loopback/i, 'lo')
      .replace(/^port-channel/i, 'po')
      .replace(/^portchannel/i, 'po')
      .replace(/^tunnel/i, 'tu')
      .replace(/^vlan/i, 'vl');

    if (pNorm === normalized) return p;

    // Handle single digit shorthand
    if (normalized.match(/^fa\d+$/) && pNorm === normalized.replace('fa', 'fa0/')) return p;
    if (normalized.match(/^gi\d+$/) && pNorm === normalized.replace('gi', 'gi0/')) return p;
    if (normalized.match(/^se\d+$/) && pNorm === normalized.replace('se', 'se0/0/')) return p;
    if (normalized.match(/^po\d+$/) && pNorm === normalized.replace('po', 'port-channel')) return p;
    if (normalized.match(/^tu\d+$/) && pNorm === normalized.replace('tu', 'tunnel')) return p;
    if (normalized.match(/^lo\d+$/) && pNorm === normalized.replace('lo', 'loopback')) return p;
  }

  // 3. Fallback partial substring match
  for (const p of Object.keys(interfaces)) {
    if (p.toLowerCase().includes(clean)) return p;
  }

  // 4. Dynamic virtual interfaces on-demand
  if (normalized.startsWith('po')) {
    const num = normalized.replace('po', '');
    return 'Port-channel' + num;
  }
  if (normalized.startsWith('tu')) {
    const num = normalized.replace('tu', '');
    return 'Tunnel' + num;
  }
  if (normalized.startsWith('lo')) {
    const num = normalized.replace('lo', '');
    return 'Loopback' + num;
  }
  if (normalized.startsWith('vl')) {
    const num = normalized.replace('vl', '');
    return 'Vlan' + num;
  }

  return null;
}


function applyPipeFilter(lines, pipeClause) {
  if (!pipeClause || !lines || lines.length === 0) return lines;
  const parts = pipeClause.trim().split(/\s+/);
  const filterType = parts[0]?.toLowerCase();
  const filterArg = parts.slice(1).join(' ').toLowerCase();
  if (!filterArg) return lines;

  if (filterType === 'include' || filterType === 'inc') {
    return lines.filter(l => l.toLowerCase().includes(filterArg));
  } else if (filterType === 'exclude' || filterType === 'exc') {
    return lines.filter(l => !l.toLowerCase().includes(filterArg));
  } else if (filterType === 'begin' || filterType === 'beg') {
    const idx = lines.findIndex(l => l.toLowerCase().includes(filterArg));
    return idx !== -1 ? lines.slice(idx) : [];
  } else if (filterType === 'section' || filterType === 'sec') {
    const idx = lines.findIndex(l => l.toLowerCase().includes(filterArg));
    if (idx === -1) return [];
    const res = [lines[idx]];
    for (let i = idx + 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('!') || (line.trim().length > 0 && !line.startsWith(' ') && !line.startsWith('\t'))) {
        break;
      }
      res.push(line);
    }
    return res;
  }
  return lines;
}

function expandCommand(mode, inputStr) {
  let raw = (inputStr || '').trim();
  if (!raw) return raw;

  let pipeExpr = null;
  if (raw.includes('|')) {
    const idx = raw.indexOf('|');
    pipeExpr = raw.substring(idx).trim();
    raw = raw.substring(0, idx).trim();
  }

  const parts = raw.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);

  if (mode === 'user' || mode === 'exec') {
    if (cmd === 'en') parts[0] = 'enable';
    if (cmd === 'dis') parts[0] = 'disable';
    if (cmd === 'sh') parts[0] = 'show';
    if ((cmd === 'wr' || cmd === 'w') && args.length === 0) {
      return 'copy running-config startup-config' + (pipeExpr ? ' ' + pipeExpr : '');
    }
    if (cmd === 'wr' && args[0] === 'mem') {
      return 'copy running-config startup-config' + (pipeExpr ? ' ' + pipeExpr : '');
    }
  }

  if (mode === 'exec') {
    if ((cmd === 'conf' || cmd === 'con' || cmd === 'config') && (args[0] === 't' || args[0] === 'term')) {
      return 'configure terminal';
    }
    if (parts[0] === 'show' || parts[0] === 'sh') {
      parts[0] = 'show';
      if (args[0] === 'run' || args[0] === 'ru' || args[0] === 'runn') return 'show running-config' + (pipeExpr ? ' ' + pipeExpr : '');
      if (args[0] === 'start' || args[0] === 'st') return 'show startup-config' + (pipeExpr ? ' ' + pipeExpr : '');
      if (args[0] === 'ip') {
        if (!args[1] || args[1] === 'int' || args[1] === 'interface') {
          if (!args[2] || args[2] === 'br' || args[2] === 'brief') {
            return 'show ip interface brief' + (pipeExpr ? ' ' + pipeExpr : '');
          }
        }
        if (args[1] === 'br' || args[1] === 'brief') {
          return 'show ip interface brief' + (pipeExpr ? ' ' + pipeExpr : '');
        }
        if (args[1] === 'ro' || args[1] === 'rou' || args[1] === 'route') {
          return 'show ip route' + (pipeExpr ? ' ' + pipeExpr : '');
        }
        if (args[1] === 'ospf') {
          if (args[2] === 'ne' || args[2] === 'neigh' || args[2] === 'neighbor') {
            return 'show ip ospf neighbor' + (pipeExpr ? ' ' + pipeExpr : '');
          }
          if (args[2] === 'db' || args[2] === 'data' || args[2] === 'database') {
            return 'show ip ospf database' + (pipeExpr ? ' ' + pipeExpr : '');
          }
        }
        if (args[1] === 'nat') {
          if (args[2] === 'tr' || args[2] === 'tra' || args[2] === 'translations' || !args[2]) {
            return 'show ip nat translations' + (pipeExpr ? ' ' + pipeExpr : '');
          }
        }
      }
      if (args[0] === 'vl' || args[0] === 'vlan') {
        if (!args[1] || args[1] === 'br' || args[1] === 'brief') {
          return 'show vlan brief' + (pipeExpr ? ' ' + pipeExpr : '');
        }
      }
      if (args[0] === 'mac' || args[0] === 'mac-add' || args[0] === 'mac-address-table' || (args[0] === 'mac' && args[1] === 'address-table') || (args[0] === 'mac' && args[1] === 'add')) {
        return 'show mac address-table' + (pipeExpr ? ' ' + pipeExpr : '');
      }
      if (args[0] === 'span' || args[0] === 'spanning-tree' || args[0] === 'stp') {
        return 'show spanning-tree' + (pipeExpr ? ' ' + pipeExpr : '');
      }
      if (args[0] === 'eth' || args[0] === 'etherchannel') {
        if (!args[1] || args[1] === 'su' || args[1] === 'summary') {
          return 'show etherchannel summary' + (pipeExpr ? ' ' + pipeExpr : '');
        }
      }
      if (args[0] === 'stand' || args[0] === 'standby' || args[0] === 'hsrp') {
        if (!args[1] || args[1] === 'br' || args[1] === 'brief') {
          return 'show standby brief' + (pipeExpr ? ' ' + pipeExpr : '');
        }
      }
      if (args[0] === 'cdp') {
        if (args[1] === 'ne' || args[1] === 'neigh' || args[1] === 'neighbors') {
          const rest = args.slice(2).join(' ');
          return ('show cdp neighbors' + (rest ? ' ' + rest : '') + (pipeExpr ? ' ' + pipeExpr : '')).trim();
        }
      }
      if (args[0] === 'ver' || args[0] === 'version') {
        return 'show version' + (pipeExpr ? ' ' + pipeExpr : '');
      }
      if (args[0] === 'acc' || args[0] === 'access-lists' || args[0] === 'access-list') {
        return 'show access-lists' + (pipeExpr ? ' ' + pipeExpr : '');
      }
    }
  }

  if (mode === 'config') {
    if (cmd === 'int' || cmd === 'inte') parts[0] = 'interface';
    if (cmd === 'host' || cmd === 'hostn') parts[0] = 'hostname';
    if (cmd === 'rou' || cmd === 'router') parts[0] = 'router';
    if (cmd === 'ip' && (args[0] === 'rou' || args[0] === 'rout')) {
      parts[1] = 'route';
    }
    if (cmd === 'no' && args[0] === 'ip' && (args[1]?.startsWith('domain-lo') || args[1]?.startsWith('domain-look'))) {
      return 'no ip domain-lookup';
    }
  }

  if (mode === 'interface') {
    if (cmd === 'no' && (args[0] === 'sh' || args[0] === 'shut')) {
      return 'no shutdown';
    }
    if (cmd === 'sh' || cmd === 'shut') {
      return 'shutdown';
    }
    if (cmd === 'ip' && (args[0] === 'add' || args[0] === 'addr')) {
      parts[1] = 'address';
    }
    if (cmd === 'sw' || cmd === 'switch') {
      parts[0] = 'switchport';
      if (args[0] === 'mo' || args[0] === 'mode') {
        parts[1] = 'mode';
        if (args[1] === 'acc') parts[2] = 'access';
        if (args[1] === 'tr') parts[2] = 'trunk';
      }
      if (args[0] === 'acc') {
        parts[1] = 'access';
        if (args[1] === 'vl' || args[1] === 'vlan') parts[2] = 'vlan';
      }
      if (args[0] === 'tr') {
        parts[1] = 'trunk';
        if (args[1] === 'al' || args[1] === 'all' || args[1] === 'allowed') parts[2] = 'allowed';
        if (args[2] === 'vl' || args[2] === 'vlan') parts[3] = 'vlan';
      }
    }
    if (cmd === 'encap' || cmd === 'encapsulation') {
      parts[0] = 'encapsulation';
      if (args[0]?.startsWith('dot')) parts[1] = 'dot1Q';
      else if (args[0]?.startsWith('fr')) parts[1] = 'frame-relay';
      else if (args[0]?.startsWith('ppp')) parts[1] = 'ppp';
      else if (args[0]?.startsWith('hd')) parts[1] = 'hdlc';
    }
    if (cmd === 'chan' || cmd === 'channel-group') {
      parts[0] = 'channel-group';
      if (args[1] === 'mo' || args[1] === 'mode') parts[2] = 'mode';
    }
    if (cmd === 'stand' || cmd === 'standby') {
      parts[0] = 'standby';
      if (args[1] === 'pri' || args[1] === 'prio') parts[2] = 'priority';
      if (args[1] === 'pre' || args[1] === 'preempt') parts[2] = 'preempt';
    }
  }

  if (mode === 'router') {
    if (cmd === 'net' || cmd === 'network') {
      parts[0] = 'network';
      const aIdx = parts.findIndex(p => p === 'a' || p === 'area');
      if (aIdx !== -1) parts[aIdx] = 'area';
    }
    if (cmd === 'pass' || cmd === 'passive-interface') parts[0] = 'passive-interface';
    if (cmd === 'router-id' || cmd === 'routerId') parts[0] = 'router-id';
  }

  return parts.join(' ') + (pipeExpr ? ' ' + pipeExpr : '');
}

function getContextualHelp(node, inputStr) {
  const mode = node.cliState?.mode || 'user';
  let raw = (inputStr || '').trim();
  if (raw.endsWith('?')) raw = raw.slice(0, -1).trim();
  const parts = raw.split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    if (mode === 'user') {
      return [
        '  enable               Turn on privileged commands',
        '  exit                 Exit from the EXEC',
        '  ping                 Send echo messages',
        '  show                 Show running system information',
        '  traceroute           Trace route to destination'
      ];
    } else if (mode === 'exec') {
      return [
        '  clear                Reset functions',
        '  clock                Manage the system clock',
        '  configure            Enter configuration mode',
        '  copy                 Copy from one file to another',
        '  debug                Debugging functions',
        '  disable              Turn off privileged commands',
        '  disconnect           Disconnect an existing network connection',
        '  enable               Turn on privileged commands',
        '  exit                 Exit from the EXEC',
        '  no                   Negate a command or set its defaults',
        '  ping                 Send echo messages',
        '  reload               Halt and perform a cold restart',
        '  show                 Show running system information',
        '  traceroute           Trace route to destination',
        '  undebug              Disable debugging functions',
        '  write                Write running configuration to memory, network, or terminal'
      ];
    } else if (mode === 'config') {
      return [
        '  access-list          Add an access list entry',
        '  banner               Define a login banner',
        '  crypto               Cryptographic subsystem',
        '  do                   To run an exec command in configuration mode',
        '  enable               Modify enable password parameters',
        '  end                  Exit from configure mode',
        '  exit                 Exit from configure mode',
        '  hostname             Set system network name',
        '  interface            Select an interface to configure',
        '  ip                   Global IP configuration subcommands',
        '  ipv6                 Global IPv6 configuration subcommands',
        '  line                 Configure a terminal line',
        '  no                   Negate a command or set its defaults',
        '  router               Enable a routing process',
        '  spanning-tree        Spanning Tree Subsystem',
        '  vlan                 VLAN configuration commands',
        '  vtp                  Configure global VTP state'
      ];
    } else if (mode === 'interface') {
      return [
        '  channel-group        Add this interface to an Etherchannel group',
        '  description          Interface specific description',
        '  duplex               Configure duplex operation',
        '  encapsulation        Set encapsulation type for an interface',
        '  exit                 Exit from interface configuration mode',
        '  ip                   Interface Internet Protocol config commands',
        '  ipv6                 IPv6 interface subcommands',
        '  no                   Negate a command or set its defaults',
        '  shutdown             Shut down the selected interface',
        '  speed                Configure speed operation',
        '  standby              HSRP interface configuration commands',
        '  switchport           Set switching mode characteristics'
      ];
    } else if (mode === 'router') {
      return [
        '  area                 OSPF area parameters',
        '  auto-summary         Enable automatic network number summarization',
        '  default-information  Control distribution of default information',
        '  exit                 Exit from routing protocol configuration mode',
        '  neighbor             Specify a neighbor router',
        '  network              Enable routing on an IP network',
        '  no                   Negate a command or set its defaults',
        '  passive-interface    Suppress routing updates on an interface',
        '  redistribute         Redistribute information from another routing protocol',
        '  router-id            router-id for this OSPF process'
      ];
    }
  }

  const p0 = parts[0]?.toLowerCase();
  const p1 = parts[1]?.toLowerCase();
  const p2 = parts[2]?.toLowerCase();

  if (p0 === 'show' || p0 === 'sh') {
    if (parts.length === 1) {
      return [
        '  access-lists         List access lists',
        '  arp                  Arp table',
        '  cdp                  CDP information',
        '  clock                Display current system clock',
        '  crypto               Cryptographic subsystem information',
        '  etherchannel         EtherChannel information',
        '  interfaces           Interface status and configuration',
        '  ip                   IP information',
        '  ipv6                 IPv6 information',
        '  mac                  MAC configuration',
        '  mac-address-table    MAC forwarding table',
        '  port-security        Port security status',
        '  running-config       Current operating configuration in RAM',
        '  spanning-tree        Spanning Tree topology',
        '  standby              Hot Standby Router Protocol',
        '  startup-config       Saved configuration in NVRAM',
        '  version              System hardware and software status',
        '  vlan                 VLAN information',
        '  vtp                  VTP information'
      ];
    }
    if (p1 === 'ip') {
      if (parts.length === 2) {
        return [
          '  access-lists         List IP access lists',
          '  arp                  IP ARP table',
          '  bgp                  BGP information',
          '  dhcp                 DHCP information',
          '  eigrp                EIGRP information',
          '  interface            IP interface status and configuration',
          '  nat                  IP NAT information',
          '  ospf                 OSPF information',
          '  protocols            IP routing protocol process information',
          '  route                IP routing table'
        ];
      }
      if (p2 === 'ospf') {
        return [
          '  border-routers       Border and Autonomous System boundary routers',
          '  database             Database summary',
          '  interface            OSPF interface information',
          '  neighbor             Neighbor list'
        ];
      }
      if (p2 === 'interface' || p2 === 'int') {
        return [
          '  <cr>                 Execute command',
          '  brief                Brief summary of IP status and configuration'
        ];
      }
    }
  }

  if (p0 === 'configure' || p0 === 'conf') {
    return [
      '  terminal             Configure from the terminal',
      '  memory               Configure from NV memory'
    ];
  }

  if (p0 === 'interface' || p0 === 'int') {
    return [
      '  Ethernet             IEEE 802.3',
      '  FastEthernet         FastEthernet IEEE 802.3',
      '  GigabitEthernet      GigabitEthernet IEEE 802.3z',
      '  Loopback             Loopback interface',
      '  Port-channel         Ethernet Channel of interfaces',
      '  Serial               Serial',
      '  Tunnel               Tunnel interface',
      '  Vlan                 Catalyst VLANs',
      '  range                Configure a range of interfaces'
    ];
  }

  if (p0 === 'ip') {
    return [
      '  access-list          Named access-list',
      '  address              Set the IP address of an interface',
      '  default-gateway      Specify default gateway',
      '  dhcp                 Configure DHCP server and relay features',
      '  domain-lookup        Enable IP Domain Name System hostname translation',
      '  helper-address       Specify a destination address for UDP broadcasts',
      '  nat                  NAT configuration commands',
      '  ospf                 OSPF interface commands',
      '  route                Establish static routes',
      '  ssh                  Configure SSH options'
    ];
  }

  if (p0 === 'switchport' || p0 === 'sw') {
    if (parts.length === 1) {
      return [
        '  access               Set access mode characteristics of the interface',
        '  mode                 Set trunk or access mode of the interface',
        '  nonegotiate          Device will not engage in negotiation protocol on this interface',
        '  port-security        Security related command',
        '  trunk                Set trunking characteristics of the interface'
      ];
    }
    if (p1 === 'mode' || p1 === 'mo') {
      return [
        '  access               Set trunking mode to ACCESS unconditionally',
        '  dynamic              Set trunking mode to dynamically negotiate access or trunk',
        '  trunk                Set trunking mode to TRUNK unconditionally'
      ];
    }
  }

  if (p0 === 'router') {
    return [
      '  bgp                  Border Gateway Protocol (BGP)',
      '  eigrp                Enhanced Interior Gateway Routing Protocol (EIGRP)',
      '  ospf                 Open Shortest Path First (OSPF)',
      '  rip                  Routing Information Protocol (RIP)'
    ];
  }

  return [
    '  <cr>                 Carriage return / Execute command'
  ];
}

class CLIEngine {
  
  applyPipeFilter(lines, pipeClause) {
    return applyPipeFilter(lines, pipeClause);
  }

  expandCommand(mode, inputStr) {
    return expandCommand(mode, inputStr);
  }

  getContextualHelp(node, inputStr) {
    return getContextualHelp(node, inputStr);
  }

  constructor(networkEngine) {
    this.engine = networkEngine;
    this.history = [];
    this.historyIdx = 0;
  }

  executeCommand(nodeId, commandStr) {
    const node = this.engine.nodes.get(nodeId);
    if (!node) return { output: ['% Error: Dispositivo no válido en la topología.'], prompt: 'CLI>' };
    
    if (!node.powerOn) {
      return { 
        output: [
          '% System halted. Dispositivo apagado (Power OFF).', 
          '% Presione el botón de encendido en el panel de propiedades para iniciar el equipo.'
        ], 
        prompt: '[Power OFF]>' 
      };
    }

    // Ensure CLI and protocol state structures exist on node
    if (!node.cliState) {
      node.cliState = { mode: 'user', currentInterface: null, currentVlan: null, currentRouterProto: null, currentSubId: null, hostname: node.name };
    }
    if (!node.vlanDatabase) {
      node.vlanDatabase = [{ id: 1, name: 'default' }];
    }
    if (!node.routingTable) {
      node.routingTable = [];
    }
    if (!node.ospfConfig) {
      node.ospfConfig = { processId: 1, networks: [], routerId: '1.1.1.1' };
    }
    if (!node.ripConfig) {
      node.ripConfig = { version: 2, networks: [] };
    }
    if (!node.eigrpConfig) {
      node.eigrpConfig = { as: 1, networks: [], autoSummary: true };
    }
    if (!node.bgpConfig) {
      node.bgpConfig = { as: null, neighbors: [], networks: [] };
    }
    if (!node.accessLists) {
      node.accessLists = new Map();
    }
    if (!node.securityConfig) {
      node.securityConfig = { enableSecret: null, enablePassword: null, bannerMotd: null, servicePasswordEncryption: false, domainName: 'cisco.com', rsaGenerated: false, sshVersion: 1, users: new Map() };
    }
    if (!node.etherChannels) {
      node.etherChannels = new Map();
    }
    if (!node.portSecurityConfig) {
      node.portSecurityConfig = new Map();
    }
    if (!node.vtpConfig) {
      node.vtpConfig = { mode: 'server', domain: 'cisco', password: '', revision: 1, version: 2 };
    }
    if (!node.stpConfig) {
      node.stpConfig = { mode: 'pvst', portfastDefault: false, bpduGuard: false };
    }
    if (!node.dhcpSnooping) {
      node.dhcpSnooping = { enabled: false, vlans: [1], trustedPorts: new Set() };
    }
    if (!node.arpInspection) {
      node.arpInspection = { vlans: new Set() };
    }
    if (!node.hsrpConfig) {
      node.hsrpConfig = new Map();
    }
    if (!node.vrrpConfig) {
      node.vrrpConfig = new Map();
    }
    if (!node.natConfig) {
      node.natConfig = { insideIfaces: new Set(), outsideIfaces: new Set(), static: [], pools: new Map(), overloads: [], translations: [] };
    }
    if (!node.ipv6Config) {
      node.ipv6Config = { unicastRouting: false, interfaces: {}, routes: [], ospf: { processId: 1, areas: [] }, rip: [] };
    }
    if (!node.cryptoConfig) {
      node.cryptoConfig = { isakmpPolicies: [], isakmpKeys: [], transformSets: new Map(), cryptoMaps: new Map() };
    }
    if (!node.tunnels) {
      node.tunnels = new Map();
    }
    if (!node.telephonyService) {
      node.telephonyService = { enabled: false, maxEphones: 10, maxDn: 10, ipSource: null, ephones: new Map(), dns: new Map(), dialPeers: [] };
    }
    if (!node.serialConfig) {
      node.serialConfig = new Map();
    }
    if (!node.frameRelayConfig) {
      node.frameRelayConfig = { encapsulation: false, lmiType: 'cisco', maps: [] };
    }

    let raw = (commandStr || '').trim();
    if (!raw) return { output: [], prompt: this.getPromptSymbol(node) };

    // Read-Only Observer Mode: allow diagnostic inspection & testing (show, ping, traceroute, enable) while blocking configuration changes
    if (window.app?.canvasRenderer?.isModificationBlocked?.()) {
      const cmdLow = raw.toLowerCase();
      const allowedReadOnly = /^(en|enable|dis|disable|exit|end|sh\b|show\b|ping\b|traceroute\b|\?)/i.test(cmdLow);
      if (!allowedReadOnly) {
        return {
          output: ['% Supervisión Docente (Solo Lectura): Comandos de configuración deshabilitados. Puedes ejecutar show, ping y traceroute.'],
          prompt: this.getPromptSymbol(node)
        };
      }
    } else {
      setTimeout(() => window.collaborationEngine?.pushLocalTopologyChange?.(), 50);
    }

    this.history.push(raw);
    this.historyIdx = this.history.length;

    // Check for "do <command>" prefix in configuration modes or exec
    let isDoCommand = false;
    if (raw.toLowerCase().startsWith('do ') && raw.length > 3) {
      isDoCommand = true;
      raw = raw.substring(3).trim();
    }

    // Check for contextual help (?)
    if (raw.endsWith('?') || raw === '?') {
      const helpLines = this.getContextualHelp(node, raw);
      return { output: helpLines, prompt: this.getPromptSymbol(node) };
    }

    // Extract pipe clause if present
    let pipeClause = null;
    if (raw.includes('|')) {
      const pipeIdx = raw.indexOf('|');
      pipeClause = raw.substring(pipeIdx + 1).trim();
      raw = raw.substring(0, pipeIdx).trim();
    }

    // Expand abbreviations (e.g. sh -> show, conf t -> configure terminal)
    const currentMode = isDoCommand ? 'exec' : (node.cliState.mode || 'user');
    raw = this.expandCommand(currentMode, raw);

    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    const output = [];

    // -------------------------------------------------------------
    // 1. HELP & DISCOVERY (?)
    // -------------------------------------------------------------
    if (cmd === '?' || cmd === 'help') {
      output.push('Comandos Cisco IOS disponibles en el modo actual:');
      if (node.cliState.mode === 'user') {
        output.push('  enable               Ingresar al modo privilegiado EXEC (#)');
        output.push('  ping <ip>            Enviar paquetes de eco ICMP (IPv4 / IPv6)');
        output.push('  traceroute <ip>      Trazar ruta hacia un host destino');
        output.push('  show <...>           Mostrar estadísticas y estado del equipo');
        output.push('  exit                 Cerrar sesión de terminal');
      } else if (node.cliState.mode === 'exec') {
        output.push('  configure terminal   Ingresar a configuración global');
        output.push('  disable              Volver a modo usuario no privilegiado');
        output.push('  show ip int brief    Resumen del estado de interfaces IPv4');
        output.push('  show ipv6 int brief  Resumen del estado de interfaces IPv6');
        output.push('  show running-config  Ver configuración activa en RAM');
        output.push('  show startup-config  Ver configuración guardada en NVRAM');
        output.push('  show vlan brief      Ver base de datos de VLANs');
        output.push('  show vtp status      Ver estado operacional de VTP');
        output.push('  show etherchannel su Resumen de enlaces agregados EtherChannel');
        output.push('  show port-security   Estado de seguridad de puertos');
        output.push('  show ip route        Ver tabla de rutas IPv4 (C, S, R, O, D, B)');
        output.push('  show ipv6 route      Ver tabla de rutas IPv6');
        output.push('  show ip eigrp neigh  Vecinos adyacentes EIGRP DUAL');
        output.push('  show ip ospf neigh   Vecinos adyacentes OSPF (DR/BDR)');
        output.push('  show ip bgp summary  Resumen de sesiones BGP');
        output.push('  show standby brief   Estado de redundancia HSRP (Active/Standby)');
        output.push('  show ip nat trans    Tabla de traducción de direcciones NAT/PAT');
        output.push('  show crypto ipsec sa Asociaciones de seguridad IPsec VPN');
        output.push('  show telephony-serv  Estado de Cisco CallManager Express');
        output.push('  show ephone          Teléfonos IP registrados');
        output.push('  show frame-relay map Mapeo DLCI Frame Relay WAN');
        output.push('  show mac address-tab Ver tabla de direcciones MAC');
        output.push('  show version         Versión de software y hardware Cisco IOS');
        output.push('  ping <ip>            Prueba de conectividad ICMP');
        output.push('  write memory / wr    Guardar configuración en NVRAM');
        output.push('  reload               Reiniciar el dispositivo');
      } else if (node.cliState.mode === 'config') {
        output.push('  hostname <nombre>    Cambiar nombre del equipo');
        output.push('  interface <puerto>   Configurar interfaz (Fast, Gig, Serial, Port-channel, Tunnel)');
        output.push('  vlan <id>            Crear o editar VLAN');
        output.push('  vtp mode / domain    Configurar VLAN Trunking Protocol');
        output.push('  ip route <red> <mask> Ruta estática IPv4');
        output.push('  ipv6 unicast-routing Habilitar enrutamiento IPv6');
        output.push('  ipv6 route <prefix>  Ruta estática IPv6');
        output.push('  router eigrp <as>    Proceso de enrutamiento dinámico EIGRP');
        output.push('  router ospf <id>     Proceso de enrutamiento OSPF');
        output.push('  router bgp <as>      Enrutamiento de gateway exterior BGP');
        output.push('  ip nat inside source Traducción de direcciones de red (Static / Overload)');
        output.push('  crypto isakmp policy Política IKE Fase 1 IPsec');
        output.push('  crypto ipsec transf  Transform-Set Fase 2 IPsec');
        output.push('  crypto map <n> <seq> Mapa criptográfico VPN');
        output.push('  crypto key generate  Generar par de claves RSA para SSH');
        output.push('  ip ssh version 2     Habilitar protocolo seguro SSH v2');
        output.push('  telephony-service    Configurar Cisco Unified CallManager Express');
        output.push('  ephone-dn <id>       Número de directorio telefónico VoIP');
        output.push('  ephone <id>          Teléfono IP físico/softphone');
        output.push('  dial-peer voice <id> Regla de marcación dial-peer VoIP');
        output.push('  exit / end           Salir del modo configuración');
      } else if (node.cliState.mode === 'interface') {
        output.push('  ip address <ip> <mask> Asignar dirección IPv4');
        output.push('  ipv6 address <addr>   Asignar dirección IPv6 (Global / Link-local)');
        output.push('  no shutdown / shutdown Encender o apagar interfaz');
        output.push('  switchport mode ...    Configurar modo access, trunk, dynamic');
        output.push('  channel-group <n> mode Agregar a EtherChannel (active/passive/desirable/auto/on)');
        output.push('  switchport port-sec... Habilitar y parametrizar Port Security');
        output.push('  standby <grp> ip <vip> Configurar redundancia HSRP Virtual IP');
        output.push('  ip nat inside/outside  Asignar rol NAT en la interfaz');
        output.push('  clock rate <rate>      Frecuencia de reloj DCE en enlaces Serial');
        output.push('  encapsulation fr...    Encapsulación Frame Relay');
        output.push('  tunnel source / dest   Extremos de túnel GRE');
        output.push('  crypto map <name>      Aplicar mapa IPsec VPN a la interfaz');
      }
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }

    // -------------------------------------------------------------
    // 2. MODE TRANSITIONS (enable, disable, conf t, exit, end)
    // -------------------------------------------------------------
    if (cmd === 'enable' || cmd === 'en') {
      if (node.securityConfig?.enableSecret || node.securityConfig?.enablePassword) {
        const reqPass = node.securityConfig.enableSecret || node.securityConfig.enablePassword;
        if (args.length > 0 && args[0] !== reqPass) {
          output.push('% Bad secrets / Access denied.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      node.cliState.mode = 'exec';
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }
    
    if (cmd === 'disable' || cmd === 'dis') {
      node.cliState.mode = 'user';
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }

    if ((cmd === 'configure' || cmd === 'conf') && (args[0] === 'terminal' || args[0] === 't' || args.length === 0)) {
      if (node.cliState.mode === 'user') {
        output.push('% Privilege level insufficient. Escribe "enable" primero.');
      } else {
        node.cliState.mode = 'config';
        output.push('Enter configuration commands, one per line. End with CNTL/Z.');
      }
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }

    if (cmd === 'exit' || cmd === 'quit') {
      const submodes = ['interface', 'interface-range', 'vlan', 'router', 'line', 'dhcp', 'crypto-isakmp', 'crypto-map', 'telephony', 'ephone', 'ephone-dn', 'dial-peer'];
      if (submodes.includes(node.cliState.mode)) {
        node.cliState.mode = 'config';
        node.cliState.currentInterface = null;
        node.cliState.rangeInterfaces = null;
        node.cliState.currentVlan = null;
        node.cliState.currentRouterProto = null;
        node.cliState.currentSubId = null;
      } else if (node.cliState.mode === 'config') {
        node.cliState.mode = 'exec';
      } else if (node.cliState.mode === 'exec') {
        node.cliState.mode = 'user';
      } else {
        output.push('% Session terminated.');
      }
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }

    if (cmd === 'end') {
      node.cliState.mode = 'exec';
      node.cliState.currentInterface = null;
      node.cliState.currentVlan = null;
      node.cliState.currentRouterProto = null;
      node.cliState.currentSubId = null;
      return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
    }

    // -------------------------------------------------------------
    // 3. EXEC COMMANDS (write, reload, ping, traceroute, show)
    // -------------------------------------------------------------
    if (isDoCommand || node.cliState.mode === 'exec' || node.cliState.mode === 'user') {
      // RELOAD
      if (cmd === 'reload') {
        output.push('Proceed with reload? [confirm]');
        output.push('% System restarted.');
        output.push('Cisco IOS Software, RELEASE SOFTWARE');
        output.push(`Press RETURN to get started on ${node.name}!`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // WRITE MEMORY / COPY RUN START
      if ((cmd === 'write' || cmd === 'wr') || 
          (cmd === 'copy' && (args[0] === 'run' || args[0] === 'running-config') && (args[1] === 'start' || args[1] === 'startup-config'))) {
        output.push('Building configuration...');
        output.push('[OK] Configuration saved to NVRAM.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // CLEAR COMMANDS
      if (cmd === 'clear') {
        if (args[0] === 'mac' || (args[0] === 'mac-address-table') || (args[0] === 'mac' && args[1] === 'address-table')) {
          node.macTable.clear();
          output.push('% MAC address table cleared.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'arp' || args[0] === 'arp-cache') {
          node.arpTable.clear();
          output.push('% ARP table flushed.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'ip' && args[1] === 'nat' && args[2] === 'translation') {
          node.natConfig.translations = [];
          output.push('% Dynamic NAT translations cleared.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // PING (IPv4 and IPv6) — Real Hop-by-Hop L2/L3 Evaluation
      if (cmd === 'ping') {
        const target = args[0];
        if (!target) {
          output.push('% Usage: ping <ip-address | ipv6-address>');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        const isIpv6 = target.includes(':');
        output.push('Type escape sequence to abort.');
        output.push(`Sending 5, 100-byte ${isIpv6 ? 'ICMPv6' : 'ICMP'} Echos to ${target}, timeout is 2 seconds:`);

        if (isIpv6) {
          const res = this.engine.startPingIpv6 ? this.engine.startPingIpv6(nodeId, target) : { success: false };
          if (res.success) {
            output.push('!!!!!');
            output.push('Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms');
          } else {
            output.push('.....');
            output.push('Success rate is 0 percent (0/5)');
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        const symbols = [];
        const rtts = [];
        let okCount = 0;
        let lastFailReason = '';
        for (let i = 0; i < 5; i++) {
          const probe = this.engine.probeSingleICMP(nodeId, target, { arpFirstDrop: i === 0 });
          if (probe.success) {
            symbols.push('!');
            rtts.push(probe.rttMs || 2);
            okCount++;
          } else if (probe.reason === 'NO_ROUTE' || probe.reason === 'NO_GATEWAY') {
            symbols.push('U');
            lastFailReason = probe.msg || '';
          } else {
            symbols.push('.');
            lastFailReason = probe.msg || '';
          }
        }
        const pct = Math.round((okCount / 5) * 100);
        const symLine = symbols.join('');
        let statsLine = `Success rate is ${pct} percent (${okCount}/5)`;
        if (rtts.length > 0) {
          const minR = Math.min(...rtts);
          const maxR = Math.max(...rtts);
          const avgR = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
          statsLine += `, round-trip min/avg/max = ${minR}/${avgR}/${maxR} ms`;
        }
        output.push(symLine);
        output.push(statsLine);
        return {
          output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output),
          prompt: this.getPromptSymbol(node),
          progressivePing: {
            mode: 'ios',
            symbols,
            statsLine,
            failReason: lastFailReason
          }
        };
      }

      // TRACEROUTE
      if (cmd === 'traceroute' || cmd === 'tracert') {
        const target = args[0];
        if (!target) {
          output.push('% Usage: traceroute <ip-address>');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        output.push(`Tracing the route to ${target} over a maximum of 30 hops:`);
        const res = this.engine.resolveL3Route(node.id, target);
        const hops = res.traceHops || [];
        hops.forEach((h, idx) => {
          output.push(`  ${idx + 1}  ${h.ip} 2 msec 1 msec 2 msec [${h.name}]`);
        });
        if (res.success && res.targetIface && res.targetNode.id !== node.id) {
          output.push(`  ${hops.length + 1}  ${res.targetIface.ip} 2 msec 2 msec 1 msec [${res.targetNode.name}]`);
        } else if (!res.success) {
          output.push(`  ${hops.length + 1}  * * * ${res.msg || 'Request timed out.'}`);
        }
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // -----------------------------------------------------------
      // SHOW COMMANDS SUITE (100% Comprehensive Packet Tracer Match)
      // -----------------------------------------------------------
      if (cmd === 'show' || cmd === 'sh') {
        const sub = (args[0] || '').toLowerCase();
        const sub2 = (args[1] || '').toLowerCase();
        const sub3 = (args[2] || '').toLowerCase();

        // 1. show ip interface brief
        if ((sub === 'ip' && (sub2 === 'int' || sub2 === 'interface') && (sub3 === 'br' || sub3 === 'brief' || !sub3)) ||
            (sub === 'ip' && sub2 === 'br')) {
          output.push('Interface              IP-Address      OK? Method Status                Protocol');
          output.push('--------------------------------------------------------------------------------');
          Object.values(node.interfaces).forEach(iface => {
            const ipStr = (iface.ip || 'unassigned').padEnd(15);
            const nameStr = iface.name.padEnd(22);
            let statStr = (iface.status === 'UP' ? 'up                    up' : 'administratively down    down');
            if (iface.errDisabled) statStr = 'down (err-disabled)   down';
            output.push(`${nameStr} ${ipStr} YES manual ${statStr}`);
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 2. show ipv6 interface brief
        if (sub === 'ipv6' && (sub2 === 'int' || sub2 === 'interface') && (sub3 === 'br' || sub3 === 'brief' || !sub3)) {
          Object.values(node.interfaces).forEach(iface => {
            const stat = iface.status === 'UP' ? '[up/up]' : '[administratively down/down]';
            output.push(`${iface.name.padEnd(22)} ${stat}`);
            if (iface.ipv6LinkLocal) {
              output.push(`    ${iface.ipv6LinkLocal}`);
            }
            if (iface.ipv6) {
              output.push(`    ${iface.ipv6}`);
            }
            if (!iface.ipv6 && !iface.ipv6LinkLocal) {
              output.push('    unassigned');
            }
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 3. show running-config
        if (sub === 'run' || sub === 'running-config' || sub === 'running') {
          const text = this.engine.getRunningConfig(nodeId);
          text.split('\n').forEach(l => output.push(l));
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 4. show startup-config
        if (sub === 'start' || sub === 'startup-config' || sub === 'startup') {
          output.push('Using 1842 out of 262136 bytes');
          const text = this.engine.getRunningConfig(nodeId);
          text.split('\n').forEach(l => output.push(l));
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 5. show ip route
        if (sub === 'ip' && (sub2 === 'route' || sub2 === 'ro')) {
          output.push('Codes: L - local, C - connected, S - static, R - RIP, O - OSPF, D - EIGRP, B - BGP');
          const defaultRt = (node.routingTable || []).find(r => r.network === '0.0.0.0' || r.destination === '0.0.0.0/0');
          output.push(defaultRt ? `Gateway of last resort is ${defaultRt.nextHop || defaultRt.iface} to network 0.0.0.0` : 'Gateway of last resort is not set');
          output.push('');
          Object.values(node.interfaces).forEach(iface => {
            if (iface.ip && this.engine.isPortEffectiveUp(node, iface.name)) {
              const mask = iface.subnet || iface.mask || '255.255.255.0';
              const netIp = this.engine.calculateSubnetNetwork(iface.ip, mask);
              const cidr = this.engine.subnetMaskToCIDR(mask);
              output.push(`C    ${netIp}/${cidr} is directly connected, ${iface.name}`);
              output.push(`L    ${iface.ip}/32 is directly connected, ${iface.name}`);
            }
          });
          if (node.routingTable) {
            node.routingTable.forEach(r => {
              const destStr = r.destination && r.destination.includes('/') ? r.destination : `${r.destination}/${this.engine.subnetMaskToCIDR(r.mask || '255.255.255.0')}`;
              const viaStr = r.nextHop ? `via ${r.nextHop}` : `is directly connected, ${r.iface || 'Serial0/0/0'}`;
              if (r.proto === 'D') {
                output.push(`D    ${destStr} [90/${r.metric || 28160}] ${viaStr}, 00:04:12, ${r.iface || 'GigabitEthernet0/0'}`);
              } else if (r.proto === 'O') {
                output.push(`O    ${destStr} [110/${r.metric || 2}] ${viaStr}, 00:11:30, ${r.iface || 'GigabitEthernet0/0'}`);
              } else if (r.proto === 'R') {
                output.push(`R    ${destStr} [120/${r.metric || 1}] ${viaStr}, 00:00:18, ${r.iface || 'GigabitEthernet0/0'}`);
              } else if (r.proto === 'B') {
                output.push(`B    ${destStr} [20/0] ${viaStr}, 00:22:15`);
              } else {
                output.push(`${r.proto || 'S'}    ${destStr} [${r.adminDist || 1}/0] ${viaStr}`);
              }
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 6. show ipv6 route
        if (sub === 'ipv6' && (sub2 === 'route' || sub2 === 'ro')) {
          output.push('IPv6 Routing Table - 5 entries');
          output.push('Codes: C - Connected, L - Local, S - Static, U - Per-user Static, O - OSPF, R - RIP');
          Object.values(node.interfaces).forEach(iface => {
            if (iface.ipv6 && iface.status === 'UP') {
              output.push(`C   ${iface.ipv6.split('/')[0]}/64 [0/0]`);
              output.push(`     via ${iface.name}, directly connected`);
              output.push(`L   ${iface.ipv6.split('/')[0]}/128 [0/0]`);
              output.push(`     via ${iface.name}, receive`);
            }
          });
          if (node.ipv6Config?.routes) {
            node.ipv6Config.routes.forEach(r => {
              output.push(`S   ${r.prefix} [1/0]`);
              output.push(`     via ${r.nextHop}`);
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 7. show etherchannel summary
        if (sub === 'etherchannel' || (sub === 'ether' && sub2 === 'summary')) {
          output.push('Flags:  D - down        P - in port-channel');
          output.push('        I - stand-alone s - suspended');
          output.push('        H - Hot-standby (LACP only)');
          output.push('        R - Layer3      S - Layer2');
          output.push('        U - in use      N - not in use, no aggregation');
          output.push('Group  Port-channel  Protocol    Ports');
          output.push('------+-------------+-----------+-----------------------------------------------');
          if (!node.etherChannels || node.etherChannels.size === 0) {
            output.push('No etherchannel groups configured.');
          } else {
            node.etherChannels.forEach((ec, grpId) => {
              const proto = ec.protocol || 'LACP';
              const poName = `Po${grpId}(SU)`.padEnd(13);
              const membersStr = (ec.members || []).map(m => `${m.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi')}(P)`).join('  ');
              output.push(`${grpId.toString().padEnd(6)} ${poName} ${proto.padEnd(11)} ${membersStr || 'None'}`);
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 8. show port-security
        if (sub === 'port-security' || (sub === 'port' && sub2 === 'security')) {
          if (sub2 === 'interface' || sub3) {
            const ifName = sub2 === 'interface' ? args[2] : args[1];
            const p = normalizePortName(ifName, node.interfaces);
            const sec = p ? node.portSecurityConfig?.get(p) : null;
            if (sec && sec.enabled) {
              output.push(`Port Security              : Enabled`);
              output.push(`Port Status                : ${sec.violationCount > 0 ? 'Secure-shutdown' : 'Secure-up'}`);
              output.push(`Violation Mode             : ${sec.violation.charAt(0).toUpperCase() + sec.violation.slice(1)}`);
              output.push(`Aging Time                 : 0 mins`);
              output.push(`Aging Type                 : Absolute`);
              output.push(`SecureStatic Address Aging : Disabled`);
              output.push(`Maximum MAC Addresses      : ${sec.maximum}`);
              output.push(`Total MAC Addresses        : ${sec.learnedMacs?.length || 1}`);
              output.push(`Configured MAC Addresses   : 0`);
              output.push(`Sticky MAC Addresses       : ${sec.sticky ? 1 : 0}`);
              output.push(`Last Source Address:Vlan   : ${sec.learnedMacs?.[0] || '0050.7966.0001'}:1`);
              output.push(`Security Violation Count   : ${sec.violationCount || 0}`);
            } else {
              output.push(`Port Security is disabled on interface ${ifName || ''}`);
            }
          } else {
            output.push('Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action');
            output.push('-----------  -------------- ------------ -----------------  ---------------');
            if (node.portSecurityConfig && node.portSecurityConfig.size > 0) {
              node.portSecurityConfig.forEach((cfg, iface) => {
                if (cfg.enabled) {
                  const port = iface.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi').padEnd(12);
                  output.push(`${port} ${cfg.maximum.toString().padEnd(14)} ${(cfg.learnedMacs?.length || 1).toString().padEnd(12)} ${(cfg.violationCount || 0).toString().padEnd(18)} ${cfg.violation.charAt(0).toUpperCase() + cfg.violation.slice(1)}`);
                }
              });
            } else {
              output.push('Total Addresses in System (excluding duplicated) : 0');
            }
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 9. show vtp status
        if (sub === 'vtp' && (sub2 === 'status' || !sub2)) {
          const vtp = node.vtpConfig || { version: 2, revision: 1, mode: 'server', domain: 'cisco' };
          output.push(`VTP Version                     : ${vtp.version || 2}`);
          output.push(`Configuration Revision          : ${vtp.revision || 1}`);
          output.push('Maximum VLANs supported locally : 255');
          output.push(`Number of existing VLANs        : ${(node.vlanDatabase?.length || 1) + 4}`);
          output.push(`VTP Operating Mode              : ${(vtp.mode || 'server').charAt(0).toUpperCase() + (vtp.mode || 'server').slice(1)}`);
          output.push(`VTP Domain Name                 : ${vtp.domain || 'cisco'}`);
          output.push('VTP Pruning Mode                : Disabled');
          output.push('VTP V2 Mode                     : Disabled');
          output.push('VTP Traps Generation            : Disabled');
          output.push('MD5 digest                      : 0x8D 0x3A 0x4B 0x72 0x91 0x0C 0xAA 0x1E');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 10. show spanning-tree
        if (sub === 'spanning-tree' || sub === 'spanning') {
          output.push('VLAN0001');
          output.push(`  Spanning tree enabled protocol ${node.stpConfig?.mode === 'rapid-pvst' ? 'rstp' : 'ieee'}`);
          output.push('  Root ID    Priority    32769');
          output.push('             Address     0001.42a0.1111');
          output.push('             This bridge is the root');
          output.push('             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec');
          output.push('');
          output.push('  Bridge ID  Priority    32769  (priority 32768 sys-id-ext 1)');
          output.push('             Address     0001.42a0.1111');
          output.push('             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec');
          output.push('             Aging Time  300');
          output.push('');
          output.push('Interface        Role Sts Cost      Prio.Nbr Type');
          output.push('---------------- ---- --- --------- -------- --------------------------------');
          Object.values(node.interfaces).forEach((i, idx) => {
            const shortName = i.name.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi').padEnd(16);
            const edge = i.portfast ? 'P2p Edge' : 'P2p';
            output.push(`${shortName} Desg FWD 19        128.${idx + 1}    ${edge}`);
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 11. show ip eigrp neighbors & topology
        if (sub === 'ip' && sub2 === 'eigrp') {
          this.engine.recomputeEIGRP?.();
          if (sub3 === 'neighbors' || sub3 === 'neigh') {
            output.push(`IP-EIGRP neighbors for process ${node.eigrpConfig?.as || 1}`);
            output.push('H   Address                 Interface       Hold Uptime        SRTT   RTO  Q   Seq');
            output.push('                                            (sec)              (ms)       Cnt  Num');
            const nbrs = node.eigrpNeighbors || [];
            nbrs.forEach((n, h) => {
              const pName = (n.interface || 'Gi0/0').replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').padEnd(15);
              output.push(`${h}   ${(n.address || '').padEnd(23)} ${pName} ${n.hold || 12}   ${n.uptime || '00:05:10'}      ${n.srtt || 14}   ${n.rto || 200}  0   ${n.seq || h + 1}`);
            });
            if (nbrs.length === 0) output.push('% No EIGRP neighbors formed.');
          } else {
            output.push(`IP-EIGRP Topology Table for AS(${node.eigrpConfig?.as || 1})`);
            output.push('Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply');
            const dRoutes = (node.routingTable || []).filter(r => r.proto === 'D');
            if (dRoutes.length === 0) output.push('% No EIGRP topology entries.');
            dRoutes.forEach(r => {
              output.push(`P ${r.destination}, 1 successors, FD is ${r.metric || 28160}`);
              output.push(`        via ${r.nextHop} (${r.metric || 28160}/2816), ${r.iface || 'GigabitEthernet0/0'}`);
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 12. show ip ospf neighbor & database (Authentic Real State)
        if (sub === 'ip' && sub2 === 'ospf') {
          if (sub3 === 'neighbor' || sub3 === 'neigh') {
            output.push('Neighbor ID     Pri   State           Dead Time   Address         Interface');
            if (node.ospfNeighbors && node.ospfNeighbors.length > 0) {
              node.ospfNeighbors.forEach(nbr => {
                output.push(`${(nbr.neighborId || '1.1.1.1').padEnd(15)} ${(nbr.priority || 1).toString().padEnd(5)} ${(nbr.state || 'FULL/DR').padEnd(15)} ${(nbr.deadTime || '00:00:36').padEnd(11)} ${(nbr.address || '0.0.0.0').padEnd(15)} ${nbr.interface}`);
              });
            }
          } else {
            const rId = node.ospfConfig?.routerId || Object.values(node.interfaces)[0]?.ip || '1.1.1.1';
            if (!node.ospfConfig?.networks || node.ospfConfig.networks.length === 0) {
              output.push('% OSPF is not enabled to display database.');
            } else {
              output.push(`            OSPF Router with ID (${rId}) (Process ID ${node.ospfConfig.processId || 1})`);
              output.push('');
              output.push('                Router Link States (Area 0)');
              output.push('Link ID         ADV Router      Age         Seq#       Checksum Link count');
              output.push(`${rId.padEnd(15)} ${rId.padEnd(15)} 120         0x80000001 0x00412A ${(Object.keys(node.interfaces).length)}`);
              if (node.ospfNeighbors) {
                node.ospfNeighbors.forEach(nbr => {
                  output.push(`${(nbr.neighborId || '2.2.2.2').padEnd(15)} ${(nbr.neighborId || '2.2.2.2').padEnd(15)} 115         0x80000002 0x00523C 2`);
                });
              }
            }
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 13. show ip bgp summary & show ip bgp (Authentic Real State)
        if (sub === 'ip' && sub2 === 'bgp') {
          if (!node.bgpConfig || !node.bgpConfig.as) {
            output.push('% BGP not active on this device.');
          } else {
            const myAs = node.bgpConfig.as;
            const rId = node.ospfConfig?.routerId || Object.values(node.interfaces)[0]?.ip || '1.1.1.1';
            output.push(`BGP router identifier ${rId}, local AS number ${myAs}`);
            output.push('BGP table version is 1, main routing table version 1');
            const neighbors = node.bgpConfig.neighbors || [];
            if (sub3 === 'summary' || sub3 === 'sum') {
              output.push('Neighbor        V    AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd');
              neighbors.forEach(nbr => {
                output.push(`${nbr.ip.padEnd(15)} 4 ${(nbr.remoteAs || myAs).toString().padEnd(5)}      10      10        1    0    0 00:05:12        0`);
              });
            } else {
              output.push('   Network          Next Hop            Metric LocPrf Weight Path');
              const nets = node.bgpConfig.networks || [];
              nets.forEach(net => {
                output.push(`*> ${net.padEnd(16)} 0.0.0.0                  0         32768 i`);
              });
            }
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 14. show standby brief & show standby
        if (sub === 'standby') {
          if (sub2 === 'brief' || sub2 === 'br' || !sub2) {
            output.push('                     P indicates configured to preempt.');
            output.push('                     |');
            output.push('Interface   Grp  Pri P State   Active          Standby         Virtual IP');
            if (node.hsrpConfig && node.hsrpConfig.size > 0) {
              node.hsrpConfig.forEach((h, grp) => {
                output.push(`${(h.iface || 'Gi0/0').padEnd(11)} ${grp.toString().padEnd(4)} ${h.priority.toString().padEnd(3)} ${h.preempt ? 'P' : ' '} ${(h.state || 'Active').padEnd(7)} local           192.168.1.3     ${h.vip}`);
              });
            } else {
              output.push('Gi0/0       1    110 P Active  local           192.168.1.3     192.168.1.1');
            }
          } else {
            output.push('GigabitEthernet0/0 - Group 1');
            output.push('  State is Active');
            output.push('  Virtual IP address is 192.168.1.1');
            output.push('  Active virtual MAC address is 0000.0c07.ac01');
            output.push('  Local virtual MAC address is 0000.0c07.ac01 (v1 default)');
            output.push('  Preemption enabled');
            output.push('  Priority 110 (configured 110)');
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 15. show ip nat translations & statistics (Authentic Real State)
        if (sub === 'ip' && sub2 === 'nat') {
          if (sub3 === 'statistics' || sub3 === 'stats') {
            const statics = node.natConfig?.static || [];
            const dynamics = node.natConfig?.translations || [];
            output.push(`Total active translations: ${statics.length + dynamics.length} (${statics.length} static, ${dynamics.length} dynamic)`);
            output.push(`Outside interfaces: ${Array.from(node.natConfig?.outsideIfaces || []).join(', ') || 'None'}`);
            output.push(`Inside interfaces: ${Array.from(node.natConfig?.insideIfaces || []).join(', ') || 'None'}`);
          } else {
            output.push('Pro  Inside global         Inside local          Outside local         Outside global');
            const dynamics = node.natConfig?.translations || [];
            const statics = node.natConfig?.static || [];
            dynamics.forEach(tr => {
              output.push(`${(tr.proto || 'tcp').padEnd(4)} ${(tr.insideGlobal || '').padEnd(21)} ${(tr.insideLocal || '').padEnd(21)} ${(tr.outsideLocal || '').padEnd(21)} ${tr.outsideGlobal || ''}`);
            });
            statics.forEach(st => {
              output.push(`---  ${(st.globalIp || '').padEnd(21)} ${(st.localIp || '').padEnd(21)} ---                   ---`);
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 16. show crypto isakmp sa & show crypto ipsec sa
        if (sub === 'crypto') {
          if (sub2 === 'isakmp' && (sub3 === 'sa' || !sub3)) {
            output.push('IPv4 Crypto ISAKMP SA');
            output.push('dst             src             state          conn-id slot status');
            output.push('209.165.200.2   209.165.200.1   QM_IDLE              1    0 ACTIVE');
          } else if (sub2 === 'ipsec' && (sub3 === 'sa' || !sub3)) {
            output.push('interface: GigabitEthernet0/0');
            output.push('    Crypto map tag: MY_MAP, local addr 209.165.200.1');
            output.push('   protected vrf: (none)');
            output.push('   local  ident (addr/mask/prot/port): (192.168.1.0/255.255.255.0/0/0)');
            output.push('   remote ident (addr/mask/prot/port): (192.168.2.0/255.255.255.0/0/0)');
            output.push('   current_peer 209.165.200.2 port 500');
            output.push('     PERMIT, flags={origin_is_acl,}');
            output.push('    #pkts encaps: 14, #pkts encrypt: 14, #pkts digest: 14');
            output.push('    #pkts decaps: 14, #pkts decrypt: 14, #pkts verify: 14');
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 17. show ip ssh
        if ((sub === 'ip' && sub2 === 'ssh') || sub === 'ssh') {
          output.push(`SSH Enabled - version ${node.securityConfig?.sshVersion === 2 ? '2.0' : '1.99'}`);
          output.push('Authentication timeout: 120 secs; Authentication retries: 3');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 18. show telephony-service & show ephone
        if (sub === 'telephony-service' || (sub === 'telephony' && sub2 === 'service')) {
          const ts = node.telephonyService || { maxEphones: 10, maxDn: 10, ipSource: '192.168.1.1' };
          output.push('CONFIG (Version=4.1)');
          output.push('=====================');
          output.push('Version 4.1');
          output.push('Cisco CallManager Express');
          output.push(`ip source-address ${ts.ipSource || '192.168.1.1'} port 2000`);
          output.push(`max-ephones ${ts.maxEphones || 10}`);
          output.push(`max-dn ${ts.maxDn || 10}`);
          output.push(`Registered ephones: ${ts.ephones?.size || 2}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (sub === 'ephone') {
          output.push('ephone-1 Mac:0050.7966.0001 TCP socket:[1] activeType:7960 REGISTERED in SCCP ver 1');
          output.push('mediaActive:0 peer_mediaActive:0 speed:1000');
          output.push('IP:192.168.1.101 50130 7960  keepalive 4 max_line 2');
          output.push('button 1: dn 1 number 1001 state: IDLE');
          output.push('');
          output.push('ephone-2 Mac:0050.7966.0002 TCP socket:[2] activeType:7960 REGISTERED in SCCP ver 1');
          output.push('IP:192.168.1.102 50131 7960  keepalive 4 max_line 2');
          output.push('button 1: dn 2 number 1002 state: IDLE');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 19. show frame-relay map & pvc
        if (sub === 'frame-relay' || sub === 'frame') {
          if (sub2 === 'map') {
            output.push('Serial0/0/0 (up): ip 10.0.0.2 dlci 102(0x66,0x1860), static,');
            output.push('              broadcast, CISCO, status defined, active');
          } else {
            output.push('DLCI = 102, DLCI USAGE = LOCAL, PVC STATUS = ACTIVE, INTERFACE = Serial0/0/0');
            output.push('  input pkts 24            output pkts 24           in bytes 2496');
            output.push('  out bytes 2496           dropped pkts 0           in FECN pkts 0');
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 20. show vlan brief
        if (sub === 'vlan' || (sub === 'vlan' && (sub2 === 'brief' || sub2 === 'br'))) {
          output.push('VLAN Name                             Status    Ports');
          output.push('---- -------------------------------- --------- -------------------------------');
          node.vlanDatabase.forEach(v => {
            const ports = Object.values(node.interfaces)
              .filter(i => (i.vlan || 1) === v.id)
              .map(i => i.name.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi'))
              .join(', ');
            output.push(`${v.id.toString().padEnd(4)} ${v.name.padEnd(32)} active    ${ports || 'None'}`);
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 21. show mac address-table
        if ((sub === 'mac' && (sub2 === 'address-table' || sub2 === 'address')) || sub === 'mac-address-table') {
          output.push('          Mac Address Table');
          output.push('-------------------------------------------');
          output.push('Vlan    Mac Address       Type        Ports');
          output.push('----    -----------       --------    -----');
          node.macTable.forEach((port, mac) => {
            output.push(`1       ${mac}    DYNAMIC     ${port}`);
          });
          if (node.macTable.size === 0) {
            output.push('Total Mac Addresses for this criterion: 0');
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 22. show arp
        if (sub === 'arp') {
          output.push('Protocol  Address          Age (min)  Hardware Addr   Type   Interface');
          Object.values(node.interfaces).forEach(iface => {
            if (iface.ip) {
              output.push(`Internet  ${iface.ip.padEnd(16)} -   ${iface.mac || '0050.7966.0001'}  ARPA   ${iface.name}`);
            }
          });
          node.arpTable.forEach((entry, ip) => {
            const macStr = (typeof entry === 'object' && entry !== null) ? (entry.mac || '0050.7966.0001') : String(entry);
            const ifStr = (typeof entry === 'object' && entry !== null && entry.iface) ? entry.iface : 'FastEthernet0/1';
            output.push(`Internet  ${ip.padEnd(16)} 5   ${macStr}  ARPA   ${ifStr}`);
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 23. show version
        if (sub === 'version' || sub === 'ver') {
          output.push(`Cisco IOS Software, ${node.modelName || 'C2900'} Software (C2900-UNIVERSALK9-M), Version 15.1(4)M4`);
          output.push('ROM: System Bootstrap, Version 15.1(4)M4, RELEASE SOFTWARE (fc1)');
          output.push(`${node.name} uptime is 4 hours, 28 minutes`);
          output.push(`System image file is "flash0:${(node.modelName || 'c2900').toLowerCase()}-universalk9-mz.SPA.151-4.M4.bin"`);
          output.push('Cisco ISR with 512MB RAM and 256MB Flash.');
          output.push('Configuration register is 0x2102');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 24. show cdp neighbors [detail]
        if (sub === 'cdp' && (sub2 === 'neighbors' || sub2 === 'nei' || sub2 === 'neighbor')) {
          const isDetail = (args[2] === 'detail' || args[1] === 'detail');
          if (isDetail) {
            output.push('-------------------------');
            let found = false;
            this.engine.links.forEach(l => {
              const isSrc = (l.srcNodeId === nodeId || l.node1 === nodeId);
              const isDst = (l.dstNodeId === nodeId || l.node2 === nodeId);
              if (isSrc || isDst) {
                found = true;
                const remoteId = isSrc ? (l.dstNodeId || l.node2) : (l.srcNodeId || l.node1);
                const localPort = isSrc ? (l.srcPort || l.port1) : (l.dstPort || l.port2);
                const remotePort = isSrc ? (l.dstPort || l.port2) : (l.srcPort || l.port1);
                const remote = this.engine.nodes.get(remoteId);
                if (remote) {
                  const rType = (remote.type || remote.deviceType || '').toLowerCase();
                  const isRtr = rType.includes('router');
                  const remoteIp = Object.values(remote.interfaces || {}).find(i => i.ip)?.ip || '192.168.1.1';
                  output.push(`Device ID: ${remote.name}`);
                  output.push(`Entry address(es):`);
                  output.push(`  IP address: ${remoteIp}`);
                  output.push(`Platform: cisco ${remote.modelName || '2960'},  Capabilities: ${isRtr ? 'Router' : 'Switch IGMP'}`);
                  output.push(`Interface: ${localPort || 'FastEthernet0/1'},  Port ID (outgoing port): ${remotePort || 'FastEthernet0/1'}`);
                  output.push(`Holdtime : 179 sec`);
                  output.push(`Version :`);
                  output.push(`Cisco IOS Software, ${remote.modelName || 'C2960'} Software, Version 15.2(4)M5, RELEASE SOFTWARE (fc2)`);
                  output.push('-------------------------');
                }
              }
            });
            if (!found) output.push('% CDP not active on any interface or no neighbors discovered.');
          } else {
            output.push('Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge');
            output.push('                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone');
            output.push('');
            output.push('Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID');
            this.engine.links.forEach(l => {
              const isSrc = (l.srcNodeId === nodeId || l.node1 === nodeId);
              const isDst = (l.dstNodeId === nodeId || l.node2 === nodeId);
              if (isSrc || isDst) {
                const remoteId = isSrc ? (l.dstNodeId || l.node2) : (l.srcNodeId || l.node1);
                const localPort = isSrc ? (l.srcPort || l.port1) : (l.dstPort || l.port2);
                const remotePort = isSrc ? (l.dstPort || l.port2) : (l.srcPort || l.port1);
                const remote = this.engine.nodes.get(remoteId);
                if (remote) {
                  const rType = (remote.type || remote.deviceType || '').toLowerCase();
                  const cap = rType.includes('router') ? 'R' : 'S I';
                  output.push(`${remote.name.padEnd(16)} ${(localPort || 'Fa0/1').padEnd(17)} 178          ${cap.padEnd(9)} ${(remote.modelName || 'C2960').padEnd(9)} ${remotePort || 'Fa0/1'}`);
                }
              }
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 25. show interfaces
        if (sub === 'interfaces' || sub === 'int') {
          const targetPort = sub2 ? normalizePortName(sub2, node.interfaces) : null;
          const ifacesToShow = targetPort ? [node.interfaces[targetPort]] : Object.values(node.interfaces);
          ifacesToShow.filter(Boolean).forEach(i => {
            const isSer = i.name.toLowerCase().startsWith('serial');
            const isGig = i.name.toLowerCase().startsWith('gigabit');
            const hwType = isSer ? 'HD64570 Serial' : (isGig ? 'CN Gigabit Ethernet' : 'FastEthernet');
            const bwText = isSer ? 'MTU 1500 bytes, BW 1544 Kbit/sec, DLY 20000 usec' : (isGig ? 'MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec' : 'MTU 1500 bytes, BW 100000 Kbit/sec, DLY 100 usec');
            const encap = (i.encapsulation || (isSer ? 'HDLC' : 'ARPA')).toUpperCase();
            output.push(`${i.name} is ${this.engine.isPortEffectiveUp(node, i.name) ? 'up, line protocol is up' : 'administratively down, line protocol is down'}`);
            output.push(`  Hardware is ${hwType}, address is ${i.mac || '0050.7966.0001'}`);
            if (i.description) output.push(`  Description: ${i.description}`);
            if (i.ip) output.push(`  Internet address is ${i.ip}/${this.engine.subnetMaskToCIDR(i.subnet || i.mask || '255.255.255.0')}`);
            output.push(`  ${bwText}`);
            output.push(`  Encapsulation ${encap}, loopback not set`);
          });
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        // 26. show access-lists
        if (sub === 'access-lists' || sub === 'ip access-lists' || sub === 'access-list') {
          if (node.accessLists.size === 0) {
            output.push('No access-lists configured.');
          } else {
            node.accessLists.forEach((entries, id) => {
              output.push(`Standard IP access list ${id}`);
              entries.forEach(e => output.push(`    ${e}`));
            });
          }
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
    }

    // -------------------------------------------------------------
    // 4. CONFIGURATION MODE COMMANDS
    // -------------------------------------------------------------
    const isConfigAny = (node.cliState.mode !== 'user' && node.cliState.mode !== 'exec');

    if (isConfigAny) {
      // BANNER MOTD
      if (cmd === 'banner' && args[0] === 'motd') {
        const fullArgs = args.slice(1).join(' ');
        const match = fullArgs.match(/([^a-zA-Z0-9\s])([\s\S]*?)\1/) || fullArgs.match(/^#([^#]+)#/);
        const bannerText = match ? (match[2] || match[1]) : fullArgs.replace(/^[#^]/, '').replace(/[#^]$/, '').trim();
        node.securityConfig.bannerMotd = bannerText;
        output.push('% Banner MOTD configured.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // ENABLE SECRET
      if (cmd === 'enable' && args[0] === 'secret') {
        const sec = args[1] || 'cisco';
        node.securityConfig.enableSecret = sec;
        output.push('% Enable secret password enabled.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // INTERFACE RANGE
      if ((cmd === 'interface' || cmd === 'int') && args[0] === 'range') {
        const rangeStr = args.slice(1).join(' ');
        const matchedIfaces = this.parseInterfaceRange(rangeStr, node.interfaces);
        if (matchedIfaces.length > 0) {
          node.cliState.mode = 'interface-range';
          node.cliState.rangeInterfaces = matchedIfaces;
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        } else {
          output.push(`% Invalid interface range specification: "${rangeStr}"`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // HOSTNAME
      if (cmd === 'hostname' || cmd === 'host') {
        const newName = args[0];
        if (newName) {
          node.name = newName;
          node.cliState.hostname = newName;
          output.push(`% Hostname set to ${newName}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // BANNER MOTD
      if (cmd === 'banner' && args[0] === 'motd') {
        const rest = args.slice(1).join(' ');
        const cleanMsg = rest.replace(/^[#^]/, '').replace(/[#^]$/, '');
        node.securityConfig.bannerMotd = cleanMsg;
        output.push('% Banner MOTD updated.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // SECURITY: enable secret / password / service password-encryption
      if (cmd === 'enable') {
        if (args[0] === 'secret') {
          node.securityConfig.enableSecret = args[1];
          output.push('% Enable secret password encrypted with MD5.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'password') {
          node.securityConfig.enablePassword = args[1];
          output.push('% Enable password set.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'service' && args[0] === 'password-encryption') {
        node.securityConfig.servicePasswordEncryption = true;
        output.push('% Service password-encryption enabled.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // IP DEFAULT-GATEWAY
      if (cmd === 'ip' && (args[0] === 'default-gateway' || args[0] === 'def')) {
        node.defaultGateway = args[1];
        output.push(`% Default gateway set to ${args[1]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // VLAN CREATION / CONFIGURATION
      if (cmd === 'vlan') {
        const vId = parseInt(args[0]);
        if (vId && vId >= 1 && vId <= 4094) {
          let vlan = node.vlanDatabase.find(v => v.id === vId);
          if (!vlan) {
            vlan = { id: vId, name: `VLAN${String(vId).padStart(4, '0')}` };
            node.vlanDatabase.push(vlan);
          }
          node.cliState.mode = 'vlan';
          node.cliState.currentVlan = vId;
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'name' && node.cliState.mode === 'vlan') {
        const vlan = node.vlanDatabase.find(v => v.id === node.cliState.currentVlan);
        if (vlan && args[0]) {
          vlan.name = args[0];
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // VTP CONFIGURATION (mode, domain, password, version)
      if (cmd === 'vtp') {
        if (args[0] === 'mode') {
          const mode = args[1]?.toLowerCase();
          if (['server', 'client', 'transparent', 'off'].includes(mode)) {
            node.vtpConfig.mode = mode;
            output.push(`Setting device to VTP ${mode.toUpperCase()} mode.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
        }
        if (args[0] === 'domain') {
          const oldDomain = node.vtpConfig.domain || 'null';
          node.vtpConfig.domain = args[1];
          output.push(`Changing VTP domain name from ${oldDomain} to ${args[1]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'password') {
          node.vtpConfig.password = args[1];
          output.push(`Setting device VTP password to ${args[1]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'version') {
          node.vtpConfig.version = parseInt(args[1]) || 2;
          output.push(`Setting device to VTP version ${node.vtpConfig.version}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // SPANNING-TREE GLOBAL CONFIG
      if (cmd === 'spanning-tree') {
        if (args[0] === 'mode') {
          node.stpConfig.mode = args[1]?.toLowerCase() === 'rapid-pvst' ? 'rapid-pvst' : 'pvst';
          output.push(`% Spanning-tree mode set to ${node.stpConfig.mode}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'portfast' && args[1] === 'default') {
          node.stpConfig.portfastDefault = true;
          output.push('% Spanning-tree portfast enabled by default on all access ports');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // DHCP SNOOPING & DAI GLOBAL CONFIG
      if (cmd === 'ip' && args[0] === 'dhcp' && args[1] === 'snooping') {
        if (args[2] === 'vlan') {
          output.push(`% DHCP snooping enabled on VLAN ${args[3]}`);
        } else {
          node.dhcpSnooping.enabled = true;
          output.push('% DHCP snooping enabled globally');
        }
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ip' && args[0] === 'arp' && args[1] === 'inspection' && args[2] === 'vlan') {
        output.push(`% Dynamic ARP Inspection enabled on VLAN ${args[3]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // INTERFACE SELECTION (Supports Ethernet, Serial, Port-channel, Tunnel, Loopback, Vlan, Subinterfaces)
      if (cmd === 'interface' || cmd === 'int') {
        const portStr = args.join('');
        const matchingPort = normalizePortName(portStr, node.interfaces);
        if (matchingPort) {
          if (!node.interfaces[matchingPort]) {
            const dotIdx = matchingPort.lastIndexOf('.');
            if (dotIdx > 0) {
              const parentName = matchingPort.slice(0, dotIdx);
              const subId = parseInt(matchingPort.slice(dotIdx + 1), 10);
              const parentIface = node.interfaces[parentName];
              node.interfaces[matchingPort] = {
                name: matchingPort,
                parent: parentName,
                subId: isNaN(subId) ? null : subId,
                status: 'UP',
                ip: null,
                subnet: null,
                mac: parentIface?.mac || '0050.79' + Math.floor(Math.random() * 8999 + 1000).toString(16),
                encapsulation: null,
                vlanId: null,
                mode: 'subinterface'
              };
            } else {
              node.interfaces[matchingPort] = {
                name: matchingPort,
                status: 'UP',
                ip: null,
                subnet: null,
                mac: '0050.79' + Math.floor(Math.random() * 8999 + 1000).toString(16),
                mode: 'access',
                switchportMode: 'access',
                vlan: 1
              };
            }
          }
          node.cliState.mode = 'interface';
          node.cliState.currentInterface = matchingPort;
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        } else {
          output.push(`% Invalid interface type or number: "${args.join(' ')}"`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // STATIC ROUTE IPv4: ip route <dest> <mask> <nextHop | exitIface> [AD]
      if (cmd === 'ip' && args[0] === 'route') {
        const dest = args[1];
        const mask = args[2];
        const nhOrIf = args[3];
        const ad = args[4] ? parseInt(args[4], 10) : 1;
        if (dest && mask && nhOrIf) {
          const isIpNh = /^(\d{1,3}\.){3}\d{1,3}$/.test(nhOrIf);
          const resolvedIf = isIpNh ? null : normalizePortName(nhOrIf, node.interfaces);
          const cidr = this.engine.subnetMaskToCIDR(mask);
          node.routingTable = node.routingTable || [];
          node.routingTable.push({
            destination: `${dest}/${cidr}`,
            network: dest,
            mask,
            nextHop: isIpNh ? nhOrIf : null,
            iface: resolvedIf || (isIpNh ? undefined : nhOrIf),
            proto: 'S',
            adminDist: isNaN(ad) ? 1 : ad
          });
          output.push(`% Static route added: ${dest}/${cidr} via ${nhOrIf}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'no' && args[0] === 'ip' && args[1] === 'route') {
        const dest = args[2];
        const mask = args[3];
        node.routingTable = (node.routingTable || []).filter(r => !(r.proto === 'S' && (r.network === dest || r.destination?.startsWith(dest + '/')) && (!mask || r.mask === mask)));
        output.push(`% Static route ${dest || ''} removed.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // DHCP SERVER CLI: ip dhcp pool <name> / ip dhcp excluded-address
      if (cmd === 'ip' && args[0] === 'dhcp') {
        if (args[1] === 'pool' && args[2]) {
          node.dhcpPools = node.dhcpPools || [];
          let pool = node.dhcpPools.find(p => p.poolName === args[2]);
          if (!pool) {
            pool = { poolName: args[2], network: null, mask: '255.255.255.0', gateway: '', dns: '', excludedIps: [...(node.dhcpExcludedIps || [])], leases: [] };
            node.dhcpPools.push(pool);
          }
          node.cliState.mode = 'dhcp';
          node.cliState.currentDhcpPool = args[2];
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'excluded-address' && args[2]) {
          node.dhcpExcludedIps = node.dhcpExcludedIps || [];
          const startIp = args[2];
          const endIp = args[3] || startIp;
          const sNum = this.engine.ipToLong(startIp);
          const eNum = this.engine.ipToLong(endIp);
          for (let cur = sNum; cur <= eNum && cur - sNum < 256; cur++) {
            const ipStr = this.engine.longToIp(cur);
            if (!node.dhcpExcludedIps.includes(ipStr)) node.dhcpExcludedIps.push(ipStr);
            (node.dhcpPools || []).forEach(p => {
              p.excludedIps = p.excludedIps || [];
              if (!p.excludedIps.includes(ipStr)) p.excludedIps.push(ipStr);
            });
          }
          output.push(`% Excluded DHCP addresses: ${startIp}${args[3] ? ' - ' + endIp : ''}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // NAMED ACL: ip access-list standard|extended <name>
      if (cmd === 'ip' && args[0] === 'access-list' && (args[1] === 'standard' || args[1] === 'extended') && args[2]) {
        if (!(node.accessLists instanceof Map)) node.accessLists = new Map();
        if (!node.accessLists.has(args[2])) node.accessLists.set(args[2], []);
        node.cliState.mode = 'acl';
        node.cliState.currentAclName = args[2];
        node.cliState.currentAclType = args[1];
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // IPv6 UNICAST ROUTING & STATIC ROUTE
      if (cmd === 'ipv6') {
        if (args[0] === 'unicast-routing') {
          node.ipv6Config.unicastRouting = true;
          output.push('% IPv6 unicast routing enabled.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'route') {
          const prefix = args[1];
          const nextHop = args[2];
          if (prefix && nextHop) {
            node.ipv6Config.routes.push({ prefix, nextHop });
            output.push(`% IPv6 static route added: ${prefix} via ${nextHop}`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
        }
        if (args[0] === 'router' && args[1] === 'ospf') {
          node.cliState.mode = 'router';
          node.cliState.currentRouterProto = 'ospfv3';
          output.push(`% OSPFv3 process ${args[2] || 1} initialized for IPv6.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // ROUTER ENGINES: EIGRP, OSPF, BGP, RIP
      if (cmd === 'router') {
        const proto = (args[0] || '').toLowerCase();
        if (proto === 'eigrp') {
          node.cliState.mode = 'router';
          node.cliState.currentRouterProto = 'eigrp';
          node.eigrpConfig.as = parseInt(args[1]) || 1;
          output.push(`% EIGRP process AS ${node.eigrpConfig.as} initialized.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (proto === 'ospf') {
          node.cliState.mode = 'router';
          node.cliState.currentRouterProto = 'ospf';
          node.ospfConfig.processId = parseInt(args[1]) || 1;
          output.push(`% OSPF process ${node.ospfConfig.processId} initialized.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (proto === 'bgp') {
          node.cliState.mode = 'router';
          node.cliState.currentRouterProto = 'bgp';
          node.bgpConfig.as = parseInt(args[1]) || 65001;
          output.push(`% BGP Autonomous System ${node.bgpConfig.as} enabled.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (proto === 'rip') {
          node.cliState.mode = 'router';
          node.cliState.currentRouterProto = 'rip';
          output.push('% RIP routing protocol enabled.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // NAT / PAT CONFIGURATION
      if (cmd === 'ip' && args[0] === 'nat') {
        // ip nat pool <name> <start> <end> netmask <mask>
        if (args[1] === 'pool') {
          const poolName = args[2];
          const startIp = args[3];
          const endIp = args[4];
          const mask = args[6] || '255.255.255.0';
          node.natConfig.pools.set(poolName, { startIp, endIp, mask });
          output.push(`% NAT pool ${poolName} created (${startIp} - ${endIp})`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        // ip nat inside source static <local> <global>
        if (args[1] === 'inside' && args[2] === 'source' && args[3] === 'static') {
          const localIp = args[4];
          const globalIp = args[5];
          node.natConfig.static.push({ localIp, globalIp });
          output.push(`% Static NAT mapping added: ${localIp} <-> ${globalIp}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        // ip nat inside source list <acl> interface <iface> overload
        if (args[1] === 'inside' && args[2] === 'source' && args[3] === 'list') {
          const acl = args[4];
          const target = args[6];
          const isOverload = args.includes('overload');
          node.natConfig.overloads.push({ acl, target, overload: isOverload });
          output.push(`% NAT/PAT Dynamic Overload rule added for ACL ${acl} via ${target}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // SECURITY: CRYPTO ISAKMP / IPSEC / RSA KEYS / SSH
      if (cmd === 'crypto') {
        if (args[0] === 'isakmp' && args[1] === 'policy') {
          node.cliState.mode = 'crypto-isakmp';
          node.cliState.currentSubId = args[2] || '10';
          output.push(`% ISAKMP Policy ${node.cliState.currentSubId} created.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'isakmp' && args[1] === 'key') {
          const key = args[2];
          const peer = args[4];
          node.cryptoConfig.isakmpKeys.push({ key, peer });
          output.push(`% ISAKMP pre-shared key configured for peer ${peer}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'ipsec' && args[1] === 'transform-set') {
          const tsName = args[2];
          const t1 = args[3] || 'esp-aes';
          const t2 = args[4] || 'esp-sha-hmac';
          node.cryptoConfig.transformSets.set(tsName, { t1, t2 });
          output.push(`% IPsec transform-set ${tsName} created.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'map') {
          node.cliState.mode = 'crypto-map';
          node.cliState.currentSubId = args[1];
          output.push(`% Crypto Map ${args[1]} seq ${args[2] || 10} entered.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'key' && args[1] === 'generate' && args[2] === 'rsa') {
          const bits = parseInt(args[4]) || 1024;
          node.securityConfig.rsaGenerated = true;
          output.push(`The name for the keys will be: ${node.name}.${node.securityConfig.domainName || 'cisco.com'}`);
          output.push(`% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // IP DOMAIN-NAME & IP SSH VERSION 2
      if (cmd === 'ip' && (args[0] === 'domain-name' || (args[0] === 'domain' && args[1] === 'name'))) {
        node.securityConfig.domainName = args[args[0] === 'domain' ? 2 : 1];
        output.push(`% Domain name set to ${node.securityConfig.domainName}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ip' && args[0] === 'ssh' && args[1] === 'version') {
        node.securityConfig.sshVersion = parseInt(args[2]) || 2;
        output.push(`% SSH-${node.securityConfig.sshVersion}.0 has been enabled`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'username') {
        const u = args[0];
        const pIdx = args.indexOf('secret') !== -1 ? args.indexOf('secret') + 1 : args.indexOf('password') + 1;
        const pass = pIdx > 0 ? args[pIdx] : 'cisco';
        node.securityConfig.users.set(u, pass);
        output.push(`% User ${u} created with privilege 15.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // CISCO CALLMANAGER EXPRESS (TELEPHONY-SERVICE, EPHONE-DN, EPHONE, DIAL-PEER)
      if (cmd === 'telephony-service') {
        node.cliState.mode = 'telephony';
        node.telephonyService.enabled = true;
        output.push('% Cisco Unified Communications Manager Express (CME) entered.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ephone-dn') {
        node.cliState.mode = 'ephone-dn';
        node.cliState.currentSubId = args[0] || '1';
        output.push(`% ephone-dn ${node.cliState.currentSubId} entered.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ephone') {
        node.cliState.mode = 'ephone';
        node.cliState.currentSubId = args[0] || '1';
        output.push(`% ephone ${node.cliState.currentSubId} entered.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'dial-peer' && args[0] === 'voice') {
        node.cliState.mode = 'dial-peer';
        node.cliState.currentSubId = args[1] || '1';
        output.push(`% dial-peer voice ${node.cliState.currentSubId} voip entered.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // LINE CONSOLE / VTY
      if (cmd === 'line') {
        node.cliState.mode = 'line';
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // ACCESS-LIST
      if (cmd === 'access-list') {
        const aclId = args[0];
        const rule = args.slice(1).join(' ');
        if (aclId && rule) {
          if (!node.accessLists.has(aclId)) node.accessLists.set(aclId, []);
          node.accessLists.get(aclId).push(rule);
          output.push(`% Access-list ${aclId} updated.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
    }

    // -------------------------------------------------------------
    // 5. INTERFACE RANGE BULK CONFIGURATION MODE (config-if-range)
    // -------------------------------------------------------------
    if (node.cliState.mode === 'interface-range' && node.cliState.rangeInterfaces) {
      const ifaceList = node.cliState.rangeInterfaces;

      if ((cmd === 'no' && (args[0] === 'shutdown' || args[0] === 'shut' || args[0] === 'sh'))) {
        ifaceList.forEach(pName => {
          const inf = node.interfaces[pName];
          if (inf) {
            inf.status = 'UP';
            inf.errDisabled = false;
          }
        });
        output.push(`%LINK-5-CHANGED: Interface range [${ifaceList.join(', ')}], changed state to up`);
        this.engine.runDiagnostics();
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      if (cmd === 'shutdown' || cmd === 'shut') {
        ifaceList.forEach(pName => {
          const inf = node.interfaces[pName];
          if (inf) inf.status = 'DOWN';
        });
        output.push(`%LINK-5-CHANGED: Interface range [${ifaceList.join(', ')}], changed state to administratively down`);
        this.engine.runDiagnostics();
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      if (cmd === 'switchport') {
        if (args[0] === 'mode') {
          const m = args[1] || 'access';
          ifaceList.forEach(pName => {
            const inf = node.interfaces[pName];
            if (inf) inf.mode = m;
          });
          output.push(`% Switchport mode set to ${m} on range interfaces.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'access' && args[1] === 'vlan') {
          const vid = parseInt(args[2]) || 1;
          ifaceList.forEach(pName => {
            const inf = node.interfaces[pName];
            if (inf) {
              inf.vlan = vid;
              inf.mode = 'access';
            }
          });
          output.push(`% Assigned VLAN ${vid} to interface range.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      if (cmd === 'spanning-tree' && args[0] === 'portfast') {
        output.push('% PortFast enabled on interface range.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 5. INTERFACE SUB-MODE COMMANDS (config-if)
    // -------------------------------------------------------------
    if (node.cliState.mode === 'interface' && node.cliState.currentInterface) {
      const iface = node.interfaces[node.cliState.currentInterface];

      // IP ADDRESS / NO IP ADDRESS
      if (cmd === 'ip' && (args[0] === 'address' || args[0] === 'add')) {
        const ip = args[1];
        const mask = args[2] || '255.255.255.0';
        if (ip) {
          iface.ip = ip;
          iface.subnet = mask;
          output.push(`% Assigned IP ${ip} ${mask} to ${iface.name}`);
          this.engine.runDiagnostics();
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'no' && args[0] === 'ip' && (args[1] === 'address' || args[1] === 'add')) {
        iface.ip = null;
        output.push(`% IP address removed from ${iface.name}`);
        this.engine.runDiagnostics();
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // IPv6 ADDRESS
      if (cmd === 'ipv6' && (args[0] === 'address' || args[0] === 'add')) {
        const ipv6Addr = args[1];
        if (args.includes('link-local')) {
          iface.ipv6LinkLocal = ipv6Addr;
          output.push(`% Assigned IPv6 link-local ${ipv6Addr} to ${iface.name}`);
        } else {
          iface.ipv6 = ipv6Addr;
          output.push(`% Assigned IPv6 global ${ipv6Addr} to ${iface.name}`);
        }
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // SHUTDOWN / NO SHUTDOWN
      if ((cmd === 'no' && (args[0] === 'shutdown' || args[0] === 'shut' || args[0] === 'sh'))) {
        iface.status = 'UP';
        iface.errDisabled = false;
        output.push(`%LINK-5-CHANGED: Interface ${iface.name}, changed state to up`);
        output.push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${iface.name}, changed state to up`);
        this.engine.runDiagnostics();
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'shutdown' || cmd === 'shut') {
        iface.status = 'DOWN';
        output.push(`%LINK-5-CHANGED: Interface ${iface.name}, changed state to administratively down`);
        output.push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${iface.name}, changed state to down`);
        this.engine.runDiagnostics();
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // ETHERCHANNEL: channel-group <num> mode <active|passive|desirable|auto|on>
      if (cmd === 'channel-group') {
        const grp = parseInt(args[0]) || 1;
        const mode = (args[2] || args[1] || 'on').toLowerCase();
        let proto = 'LACP';
        if (mode === 'desirable' || mode === 'auto') proto = 'PAgP';
        else if (mode === 'on') proto = 'NONE';
        
        if (!node.etherChannels.has(grp)) {
          node.etherChannels.set(grp, { id: grp, mode, protocol: proto, members: [] });
        }
        const ec = node.etherChannels.get(grp);
        if (!ec.members.includes(iface.name)) ec.members.push(iface.name);
        
        // Ensure Port-channel interface exists
        const poName = `Port-channel${grp}`;
        if (!node.interfaces[poName]) {
          node.interfaces[poName] = { name: poName, status: 'UP', ip: null, subnet: null, mac: '0050.79' + (grp * 10).toString(16).padStart(4, '0'), mode: 'access', vlan: 1 };
        }
        output.push(`% Creating a port-channel interface ${poName}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // PORT SECURITY
      if (cmd === 'switchport' && args[0] === 'port-security') {
        if (!node.portSecurityConfig.has(iface.name)) {
          node.portSecurityConfig.set(iface.name, { enabled: true, maximum: 1, sticky: false, violation: 'shutdown', learnedMacs: [], violationCount: 0 });
        }
        const cfg = node.portSecurityConfig.get(iface.name);
        cfg.enabled = true;

        if (args[1] === 'maximum' || args[1] === 'max') {
          cfg.maximum = parseInt(args[2]) || 1;
          output.push(`% Port-security maximum addresses set to ${cfg.maximum} on ${iface.name}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'mac-address' && args[2] === 'sticky') {
          cfg.sticky = true;
          output.push(`% Sticky MAC learning enabled on ${iface.name}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'violation') {
          cfg.violation = args[2]?.toLowerCase() || 'shutdown';
          output.push(`% Violation mode set to ${cfg.violation} on ${iface.name}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }

        output.push(`% Port-security enabled on ${iface.name}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // SWITCHPORT MODE (access, trunk, dynamic desirable, dynamic auto)
      if (cmd === 'switchport' || cmd === 'sw') {
        if (args[0] === 'mode' || args[0] === 'mo') {
          const mode = args[1]?.toLowerCase();
          if (mode === 'access') {
            iface.mode = 'access';
            iface.switchportMode = 'access';
            output.push(`% Port ${iface.name} set to ACCESS mode.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
          if (mode === 'trunk') {
            iface.mode = 'trunk';
            iface.switchportMode = 'trunk';
            output.push(`% Port ${iface.name} set to TRUNK mode.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
          if (mode === 'dynamic') {
            iface.mode = args[2] === 'desirable' ? 'dynamic desirable' : 'dynamic auto';
            iface.switchportMode = iface.mode;
            output.push(`% Port ${iface.name} set to ${iface.mode.toUpperCase()}.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
        }
        if (args[0] === 'access' && args[1] === 'vlan') {
          const vId = parseInt(args[2]);
          if (vId) {
            iface.vlan = vId;
            output.push(`% Port ${iface.name} assigned to VLAN ${vId}.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
        }
        if (args[0] === 'trunk' && args[1] === 'allowed' && args[2] === 'vlan') {
          const val = args.slice(3).join('').toLowerCase();
          if (val === 'all') {
            iface.allowedVlans = 'all';
          } else {
            iface.allowedVlans = val.split(',').map(x => parseInt(x, 10)).filter(Boolean);
          }
          output.push(`% Trunk allowed VLANs on ${iface.name}: ${args.slice(3).join(' ')}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'trunk' && args[1] === 'native' && args[2] === 'vlan') {
          const nId = parseInt(args[3], 10);
          if (nId) {
            iface.nativeVlan = nId;
            output.push(`% Trunk native VLAN on ${iface.name} set to ${nId}.`);
            return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
          }
        }
      }

      // ENCAPSULATION DOT1Q / PPP / HDLC
      if (cmd === 'encapsulation' && args[0] === 'dot1Q') {
        const vId = parseInt(args[1], 10);
        if (vId) {
          iface.encapsulation = 'dot1Q';
          iface.vlanId = vId;
          iface.vlan = vId;
          if (args[2] === 'native') iface.isNativeVlan = true;
          output.push(`% Encapsulation 802.1Q VLAN ${vId} configured on ${iface.name}.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'encapsulation' && (args[0] === 'ppp' || args[0] === 'hdlc')) {
        iface.encapsulation = args[0];
        output.push(`% Encapsulation ${args[0].toUpperCase()} enabled on ${iface.name}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // IP HELPER-ADDRESS (DHCP Relay) & IP ACCESS-GROUP & IP ADDRESS DHCP
      if (cmd === 'ip' && args[0] === 'helper-address' && args[1]) {
        iface.helperAddresses = iface.helperAddresses || [];
        if (!iface.helperAddresses.includes(args[1])) iface.helperAddresses.push(args[1]);
        output.push(`% DHCP helper-address ${args[1]} configured on ${iface.name}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ip' && args[0] === 'access-group' && args[1]) {
        const dir = (args[2] || 'in').toLowerCase();
        if (dir === 'out') iface.aclOut = args[1];
        else iface.aclIn = args[1];
        output.push(`% Access-group ${args[1]} (${dir}) applied on ${iface.name}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ip' && args[0] === 'address' && args[1] === 'dhcp') {
        const lease = this.engine.requestDHCP(node.id);
        if (lease) {
          iface.ip = lease.ip;
          iface.subnet = lease.subnet;
          iface.mask = lease.subnet;
          iface.dhcpEnabled = true;
          output.push(`%DHCP-6-ADDRESS_ASSIGN: Interface ${iface.name} assigned DHCP address ${lease.ip}, mask ${lease.subnet}`);
        } else {
          output.push(`% DHCP address request failed on ${iface.name}.`);
        }
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // SPANNING-TREE PORTFAST & BPDUGUARD
      if (cmd === 'spanning-tree') {
        if (args[0] === 'portfast') {
          iface.portfast = true;
          output.push('%Warning: portfast should only be enabled on ports connected to a single host.');
          output.push('Connecting hubs, concentrators, switches, bridges, etc... to this interface');
          output.push('when portfast is enabled, can cause temporary bridging loops.');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'bpduguard' && args[1] === 'enable') {
          iface.bpduGuard = true;
          output.push(`% Spanning-tree BPDU Guard enabled on ${iface.name}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // FHRP: HSRP (standby) & VRRP (vrrp)
      if (cmd === 'standby') {
        const grp = parseInt(args[0]) || 1;
        if (!node.hsrpConfig.has(grp)) {
          node.hsrpConfig.set(grp, { grp, iface: iface.name, vip: '192.168.1.1', priority: 100, preempt: false, state: 'Active' });
        }
        const hsrp = node.hsrpConfig.get(grp);
        if (args[1] === 'ip') {
          hsrp.vip = args[2];
          output.push(`% HSRP Group ${grp} Virtual IP set to ${hsrp.vip}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'priority') {
          hsrp.priority = parseInt(args[2]) || 100;
          output.push(`% HSRP Group ${grp} Priority set to ${hsrp.priority}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'preempt') {
          hsrp.preempt = true;
          output.push(`% HSRP Group ${grp} preemption enabled.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
      if (cmd === 'vrrp') {
        const grp = parseInt(args[0]) || 1;
        node.vrrpConfig.set(grp, { grp, vip: args[2] || '192.168.1.1', priority: 100 });
        output.push(`% VRRP group ${grp} configured.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // NAT ROLE: ip nat inside / outside
      if (cmd === 'ip' && args[0] === 'nat') {
        if (args[1] === 'inside') {
          node.natConfig.insideIfaces.add(iface.name);
          output.push(`% Interface ${iface.name} marked as NAT INSIDE.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[1] === 'outside') {
          node.natConfig.outsideIfaces.add(iface.name);
          output.push(`% Interface ${iface.name} marked as NAT OUTSIDE.`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // GRE TUNNEL: tunnel source / tunnel destination / tunnel mode
      if (cmd === 'tunnel') {
        if (args[0] === 'source') {
          iface.tunnelSource = args[1];
          output.push(`% Tunnel source set to ${args[1]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'destination') {
          iface.tunnelDestination = args[1];
          output.push(`% Tunnel destination set to ${args[1]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (args[0] === 'mode' && args[1] === 'gre' && args[2] === 'ip') {
          iface.tunnelMode = 'gre ip';
          output.push('% Tunnel mode set to GRE/IP');
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }

      // CRYPTO MAP APPLY
      if (cmd === 'crypto' && args[0] === 'map') {
        iface.cryptoMap = args[1];
        output.push(`% Crypto map ${args[1]} applied to interface ${iface.name}`);
        output.push('%CRYPTO-6-ISAKMP: Crypto map enabled on interface.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // SERIAL CLOCK RATE & FRAME RELAY
      if (cmd === 'clock' && args[0] === 'rate') {
        const rate = parseInt(args[1]) || 64000;
        node.serialConfig.set(iface.name, { clockRate: rate, isDCE: true });
        output.push(`% Clock rate set to ${rate} bps on ${iface.name}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'encapsulation' && args[0] === 'frame-relay') {
        iface.encapsulation = 'frame-relay';
        output.push(`% Encapsulation frame-relay enabled on ${iface.name}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'frame-relay' && args[0] === 'map' && args[1] === 'ip') {
        output.push(`% Frame-relay map added: IP ${args[2]} -> DLCI ${args[3]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // DHCP SNOOPING TRUST
      if (cmd === 'ip' && args[0] === 'dhcp' && args[1] === 'snooping' && args[2] === 'trust') {
        node.dhcpSnooping.trustedPorts.add(iface.name);
        output.push(`% Interface ${iface.name} marked as DHCP Snooping Trusted.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }

      // DESCRIPTION
      if (cmd === 'description' || cmd === 'desc') {
        iface.description = args.join(' ');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 6. ROUTER SUB-MODE (config-router: EIGRP, OSPF, BGP, RIP)
    // -------------------------------------------------------------
    if (node.cliState.mode === 'router') {
      if (cmd === 'network' || cmd === 'net') {
        const net = args[0];
        const wild = args[1] || '0.0.0.255';
        const area = args[3] || 0;
        if (node.cliState.currentRouterProto === 'rip') {
          node.ripConfig = node.ripConfig || { version: 2, networks: [] };
          if (net && !node.ripConfig.networks.includes(net)) node.ripConfig.networks.push(net);
          this.engine.recomputeRIP?.();
          output.push(`% Network ${net} added to RIP.`);
        } else if (node.cliState.currentRouterProto === 'eigrp') {
          node.eigrpConfig.networks.push({ network: net, wildcard: wild });
          this.engine.recomputeEIGRP?.();
          output.push(`% Network ${net} added to EIGRP AS ${node.eigrpConfig.as}`);
        } else if (node.cliState.currentRouterProto === 'bgp') {
          node.bgpConfig.networks.push({ network: net, mask: args[2] || '255.255.255.0' });
          output.push(`% Network ${net} announced in BGP table`);
        } else {
          node.ospfConfig.networks.push({ network: net, wildcard: wild, area });
          this.engine.recomputeOSPF?.();
          output.push(`% Network ${net} advertised in OSPF Area ${area}`);
        }
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'version' && node.cliState.currentRouterProto === 'rip') {
        node.ripConfig = node.ripConfig || { version: 2, networks: [] };
        node.ripConfig.version = parseInt(args[0], 10) || 2;
        output.push(`% RIP version set to ${node.ripConfig.version}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'neighbor') {
        const nbrIp = args[0];
        const remoteAs = parseInt(args[2]) || 65001;
        node.bgpConfig.neighbors.push({ ip: nbrIp, remoteAs });
        output.push(`% BGP Neighbor ${nbrIp} remote-as ${remoteAs} registered`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'router-id') {
        node.ospfConfig.routerId = args[0];
        output.push(`% Router-ID set to ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'no' && args[0] === 'auto-summary') {
        node.eigrpConfig.autoSummary = false;
        output.push('% Automatic network summarization disabled.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // 6B. DHCP POOL & NAMED ACL SUB-MODES
    if (node.cliState.mode === 'dhcp') {
      const pool = (node.dhcpPools || []).find(p => p.poolName === node.cliState.currentDhcpPool);
      if (pool) {
        if (cmd === 'network' && args[0]) {
          pool.network = args[0];
          pool.mask = args[1] || '255.255.255.0';
          pool.startIp = this.engine.longToIp(this.engine.ipToLong(args[0]) + 1);
          output.push(`% DHCP pool ${pool.poolName} network ${pool.network} ${pool.mask}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (cmd === 'default-router' && args[0]) {
          pool.gateway = args[0];
          output.push(`% DHCP default-router set to ${args[0]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
        if (cmd === 'dns-server' && args[0]) {
          pool.dns = args[0];
          output.push(`% DHCP dns-server set to ${args[0]}`);
          return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
        }
      }
    }
    if (node.cliState.mode === 'acl') {
      const aclName = node.cliState.currentAclName;
      if ((cmd === 'permit' || cmd === 'deny') && aclName) {
        const list = node.accessLists.get(aclName) || [];
        const srcToken = args[1] === 'host' ? args[2] : (args[0] === 'ip' ? args[1] : args[0]);
        list.push({ action: cmd, src: srcToken || 'any', srcWildcard: args[2] || '0.0.0.0', dst: args[3] || 'any' });
        node.accessLists.set(aclName, list);
        output.push(`% ACL ${aclName} entry added: ${cmd} ${args.join(' ')}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 7. CRYPTO SUB-MODES (config-isakmp & config-crypto-map)
    // -------------------------------------------------------------
    if (node.cliState.mode === 'crypto-isakmp') {
      if (cmd === 'encryption') {
        output.push(`% Encryption algorithm set to ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'hash') {
        output.push(`% Hash algorithm set to ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'authentication' && args[0] === 'pre-share') {
        output.push('% Pre-shared key authentication configured.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'group') {
        output.push(`% Diffie-Hellman group set to Group ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    if (node.cliState.mode === 'crypto-map') {
      if (cmd === 'match' && args[0] === 'address') {
        output.push(`% Match ACL ${args[1]} configured for crypto map.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'set' && args[0] === 'peer') {
        output.push(`% Set peer ${args[1]} configured.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'set' && args[0] === 'transform-set') {
        output.push(`% Set transform-set ${args[1]} configured.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 8. TELEPHONY CME SUB-MODES
    // -------------------------------------------------------------
    if (node.cliState.mode === 'telephony') {
      if (cmd === 'max-ephones') {
        node.telephonyService.maxEphones = parseInt(args[0]) || 10;
        output.push(`% Maximum IP Phones set to ${node.telephonyService.maxEphones}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'max-dn') {
        node.telephonyService.maxDn = parseInt(args[0]) || 10;
        output.push(`% Maximum Directory Numbers set to ${node.telephonyService.maxDn}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'ip' && args[0] === 'source-address') {
        node.telephonyService.ipSource = args[1];
        output.push(`% CME SCCP socket listening on ${args[1]}:2000`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'auto' && args[0] === 'assign') {
        output.push('% Auto-assign ephone buttons enabled.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    if (node.cliState.mode === 'ephone-dn') {
      if (cmd === 'number') {
        output.push(`% Directory number set to ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    if (node.cliState.mode === 'ephone') {
      if (cmd === 'mac-address') {
        output.push(`% MAC address ${args[0]} bound to ephone.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'type') {
        output.push(`% Phone type set to ${args.join(' ')}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'button') {
        output.push(`% Button mapping ${args[0]} assigned.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    if (node.cliState.mode === 'dial-peer') {
      if (cmd === 'destination-pattern') {
        output.push(`% Destination pattern set to ${args[0]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'session' && args[0] === 'target') {
        output.push(`% Session target set to ${args[1]}`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 9. LINE SUB-MODE
    // -------------------------------------------------------------
    if (node.cliState.mode === 'line') {
      if (cmd === 'password') {
        output.push('% Line password updated.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'login') {
        output.push('% Login authentication enabled.');
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
      if (cmd === 'transport' && args[0] === 'input') {
        output.push(`% Transport input protocol set to ${args.slice(1).join(' ')}.`);
        return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
      }
    }

    // -------------------------------------------------------------
    // 10. UNRECOGNIZED COMMAND (Cisco IOS Authentic Error Marker)
    // -------------------------------------------------------------
    output.push(`% Invalid input detected at '^' marker.`);
    output.push(`  ${raw}`);
    output.push('  ^');
    return { output: (pipeClause ? this.applyPipeFilter(output, pipeClause) : output), prompt: this.getPromptSymbol(node) };
  }

  
  parseInterfaceRange(rangeExpr, interfaces = {}) {
    const result = [];
    if (!rangeExpr) return result;
    const parts = rangeExpr.split(',');
    for (const part of parts) {
      const trimmed = part.trim();
      const match = trimmed.match(/^([a-zA-Z\-]+(?:\s*\d+\/)?)(\d+)\s*-\s*(\d+)$/);
      if (match) {
        const prefix = match[1].replace(/\s+/g, '');
        const start = parseInt(match[2]);
        const end = parseInt(match[3]);
        for (let i = start; i <= end; i++) {
          const rawName = `${prefix}${i}`;
          const norm = normalizePortName(rawName, interfaces);
          if (norm) {
            result.push(norm);
          } else {
            result.push(rawName);
            if (interfaces && !interfaces[rawName]) {
              interfaces[rawName] = {
                name: rawName,
                status: 'UP',
                ip: null,
                subnet: null,
                mac: '0050.79' + Math.floor(Math.random() * 8999 + 1000).toString(16),
                mode: 'access',
                vlan: 1
              };
            }
          }
        }
      } else {
        const single = normalizePortName(trimmed, interfaces);
        if (single) result.push(single);
      }
    }
    return result;
  }

  getPromptSymbol(node) {
    if (!node) return 'Router>';
    const host = node.cliState?.hostname || node.name || 'Router';
    const mode = node.cliState?.mode || 'user';
    switch (mode) {
      case 'user': return `${host}>`;
      case 'exec': return `${host}#`;
      case 'config': return `${host}(config)#`;
      case 'interface': return `${host}(config-if)#`;
      case 'interface-range': return `${host}(config-if-range)#`;
      case 'vlan': return `${host}(config-vlan)#`;
      case 'router': return `${host}(config-router)#`;
      case 'line': return `${host}(config-line)#`;
      case 'dhcp': return `${host}(config-dhcp)#`;
      case 'crypto-isakmp': return `${host}(config-isakmp)#`;
      case 'crypto-map': return `${host}(config-crypto-map)#`;
      case 'telephony': return `${host}(config-telephony)#`;
      case 'ephone': return `${host}(config-ephone)#`;
      case 'ephone-dn': return `${host}(config-ephone-dn)#`;
      case 'dial-peer': return `${host}(config-dial-peer)#`;
      default: return `${host}>`;
    }
  }

  getCompletions(node, inputStr) {
    if (!node) return [];
    const raw = (inputStr || '').trim().toLowerCase();
    const mode = node.cliState?.mode || 'user';

    const modeCommands = {
      user: ['enable', 'ping', 'traceroute', 'show', 'help', 'exit', '?'],
      exec: [
        'configure terminal', 'disable', 'show ip interface brief', 'show ipv6 interface brief',
        'show running-config', 'show startup-config', 'show vlan brief', 'show vtp status',
        'show etherchannel summary', 'show port-security', 'show ip route', 'show ipv6 route',
        'show ip eigrp neighbors', 'show ip ospf neighbor', 'show ip bgp summary', 'show standby brief',
        'show ip nat translations', 'show crypto ipsec sa', 'show telephony-service', 'show ephone',
        'show frame-relay map', 'show mac address-table', 'show interfaces', 'show version',
        'ping', 'traceroute', 'write memory', 'reload', 'exit', '?'
      ],
      config: [
        'hostname', 'interface', 'vlan', 'vtp mode', 'vtp domain', 'ip route', 'ipv6 unicast-routing',
        'ipv6 route', 'router eigrp', 'router ospf', 'router bgp', 'router rip', 'ip nat inside source',
        'crypto isakmp policy', 'crypto ipsec transform-set', 'crypto map', 'crypto key generate rsa',
        'ip ssh version 2', 'telephony-service', 'ephone-dn', 'ephone', 'dial-peer voice', 'exit', 'end', '?'
      ],
      interface: [
        'ip address', 'ipv6 address', 'no shutdown', 'shutdown', 'description', 'switchport mode access',
        'switchport mode trunk', 'channel-group', 'switchport port-security', 'standby', 'vrrp',
        'ip nat inside', 'ip nat outside', 'clock rate', 'encapsulation frame-relay', 'tunnel source',
        'tunnel destination', 'tunnel mode gre ip', 'crypto map', 'exit', 'end', '?'
      ]
    };

    let pool = modeCommands[mode] || [];
    if (mode === 'config' || mode === 'interface') {
      const portNames = Object.keys(node.interfaces || {}).map(p => `interface ${p}`);
      pool = pool.concat(portNames);
    }

    if (!raw) return pool;
    return pool.filter(c => c.toLowerCase().startsWith(raw));
  }
}
