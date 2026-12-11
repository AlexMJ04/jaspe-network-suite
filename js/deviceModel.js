/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - COMPLETE PACKET TRACER DEVICE CATALOG
   Authentic Cisco Packet Tracer roster of Routers, Switches, Security,
   Wireless, IoT, End Devices, and standard Cisco Cabling specifications.
   ========================================================================== */

// Helper to generate 24 FastEthernet + 2 Gigabit ports for full Cisco Switches
function generateSwitchPorts() {
  const ports = [];
  for (let i = 1; i <= 24; i++) {
    ports.push(`FastEthernet0/${i}`);
  }
  ports.push('GigabitEthernet0/1');
  ports.push('GigabitEthernet0/2');
  return ports;
}


// =========================================================================
// CISCO HARDWARE EXPANSION MODULES CATALOG (WIC, HWIC, SFP, HOST)
// =========================================================================
const CISCO_MODULES = {
  // --- MÓDULOS PARA ROUTERS CISCO (EHWIC / WIC) ---
  'HWIC-2T': {
    key: 'HWIC-2T',
    name: 'HWIC-2T (2-Port Serial WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/0/0', 'Serial0/0/1'],
    badge: 'WAN 2x Serie',
    color: '#0284c7',
    description: 'Tarjeta de interfaz WAN de alta velocidad de 2 puertos Serie Cisco (Smart Serial) para enlaces punto a punto T1/E1, Frame Relay, PPP y HDLC.'
  },
  'WIC-1T': {
    key: 'WIC-1T',
    name: 'WIC-1T (1-Port Serial WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/1/0'],
    badge: 'WAN 1x Serie',
    color: '#0369a1',
    description: 'Tarjeta de interfaz WAN tradicional de 1 puerto Serie para interconexión de sucursales a proveedores ISP.'
  },
  'HWIC-4ESW': {
    key: 'HWIC-4ESW',
    name: 'HWIC-4ESW (4-Port 10/100 Switch)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['FastEthernet0/1/0', 'FastEthernet0/1/1', 'FastEthernet0/1/2', 'FastEthernet0/1/3'],
    badge: 'Switch 4x FE',
    color: '#10b981',
    description: 'Módulo conmutador de 4 puertos FastEthernet 10/100 con soporte de VLANs integradas directamente en el router Cisco.'
  },
  'GLC-LH-SMD': {
    key: 'GLC-LH-SMD',
    name: 'GLC-LH-SMD (1Gbps SFP Fibra Óptica)',
    category: 'fiber',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['GigabitEthernet0/1/0'],
    badge: 'Fibra 1000Base-LX',
    color: '#06b6d4',
    description: 'Transceptor óptico SFP Gigabit 1000Base-LX/LH para enlaces troncales de fibra óptica monomodo o multimodo hasta 10 km.'
  },
  'GLC-T': {
    key: 'GLC-T',
    name: 'GLC-T (1Gbps SFP Cobre RJ-45)',
    category: 'ethernet',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['GigabitEthernet0/25'],
    badge: 'Cobre 1000Base-T',
    color: '#f59e0b',
    description: 'Transceptor SFP de cobre 1000Base-T con conector RJ-45 para enlaces de subida (uplink) Gigabit Ethernet Cat5e/Cat6.'
  },
  'GLC-SX-MM': {
    key: 'GLC-SX-MM',
    name: 'GLC-SX-MM (1Gbps SFP Fibra Multimodo)',
    category: 'fiber',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['GigabitEthernet0/26'],
    badge: 'Fibra 1000Base-SX',
    color: '#38bdf8',
    description: 'Transceptor SFP óptico multimodo 850nm para enlaces de alta velocidad en centros de datos o armarios de telecomunicaciones.'
  },
  'GLC-ZX-SMD': {
    key: 'GLC-ZX-SMD',
    name: 'GLC-ZX-SMD (1Gbps SFP Fibra Largo Alcance 70km)',
    category: 'fiber',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['GigabitEthernet0/27'],
    badge: 'Fibra 1000Base-ZX',
    color: '#0891b2',
    description: 'Transceptor óptico SFP monomodo 1550nm para enlaces troncales de muy larga distancia (70 a 100 km).'
  },
  'SFP-10G-SR': {
    key: 'SFP-10G-SR',
    name: 'SFP-10G-SR (10Gbps SFP+ Fibra Multimodo)',
    category: 'fiber',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['TenGigabitEthernet1/1/1'],
    badge: '10GBASE-SR',
    color: '#0284c7',
    description: 'Módulo transceptor SFP+ 10 Gigabit Ethernet para enlaces de fibra multimodo de alta densidad (Catalyst 3650/3850).'
  },
  'SFP-10G-LR': {
    key: 'SFP-10G-LR',
    name: 'SFP-10G-LR (10Gbps SFP+ Fibra Monomodo)',
    category: 'fiber',
    compatibleWith: ['switches'],
    slotType: 'SFP',
    ports: ['TenGigabitEthernet1/1/2'],
    badge: '10GBASE-LR',
    color: '#0369a1',
    description: 'Módulo transceptor SFP+ 10 Gigabit Ethernet monomodo 1310nm para enlaces backbone hasta 10 km.'
  },

  // --- MÓDULOS ADICIONALES REALES CISCO ISR (EHWIC / WIC / NIM / NM) ---
  'WIC-2T': {
    key: 'WIC-2T',
    name: 'WIC-2T (2-Port Smart Serial WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/0/0', 'Serial0/0/1'],
    badge: 'WAN 2x Smart Serial',
    color: '#0284c7',
    description: 'Tarjeta WAN Cisco WIC de 2 puertos Smart Serial de alta densidad para enlaces síncronos y asíncronos.'
  },
  'HWIC-1T': {
    key: 'HWIC-1T',
    name: 'HWIC-1T (1-Port High-Speed Serial WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/0/0'],
    badge: 'WAN 1x HWIC Serial',
    color: '#0369a1',
    description: 'Tarjeta HWIC de 1 puerto serie de alta velocidad para conexiones dedicadas punto a punto.'
  },
  'HWIC-4T': {
    key: 'HWIC-4T',
    name: 'HWIC-4T (4-Port Serial WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/0/0', 'Serial0/0/1', 'Serial0/0/2', 'Serial0/0/3'],
    badge: 'WAN 4x Serial',
    color: '#075985',
    description: 'Tarjeta HWIC de 4 puertos seriales WAN para concentración de sucursales en routers ISR.'
  },
  'HWIC-1FE': {
    key: 'HWIC-1FE',
    name: 'HWIC-1FE (1-Port FastEthernet Routed)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['FastEthernet0/0/0'],
    badge: '1x FE Routed',
    color: '#10b981',
    description: 'Interfaz enrutada de Capa 3 FastEthernet 10/100Base-TX adicional para routers Cisco ISR.'
  },
  'EHWIC-1GE-SFP-CU': {
    key: 'EHWIC-1GE-SFP-CU',
    name: 'EHWIC-1GE-SFP-CU (1-Port Gigabit Cobre/SFP)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['GigabitEthernet0/0/0'],
    badge: '1x GE Combo',
    color: '#059669',
    description: 'Tarjeta EHWIC Gigabit Ethernet dual (RJ-45 cobre o SFP fibra óptica) para enlaces WAN/LAN de 1 Gbps.'
  },
  'EHWIC-4ESG': {
    key: 'EHWIC-4ESG',
    name: 'EHWIC-4ESG (4-Port Gigabit Switch)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['GigabitEthernet0/1/0', 'GigabitEthernet0/1/1', 'GigabitEthernet0/1/2', 'GigabitEthernet0/1/3'],
    badge: 'Switch 4x GE',
    color: '#16a34a',
    description: 'Módulo conmutador Gigabit Ethernet de 4 puertos con soporte 802.1Q VLAN y PoE opcional.'
  },
  'HWIC-D-9ESW': {
    key: 'HWIC-D-9ESW',
    name: 'HWIC-D-9ESW (9-Port FastEthernet Switch)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['FastEthernet0/1/0', 'FastEthernet0/1/1', 'FastEthernet0/1/2', 'FastEthernet0/1/3', 'FastEthernet0/1/4', 'FastEthernet0/1/5', 'FastEthernet0/1/6', 'FastEthernet0/1/7', 'FastEthernet0/1/8'],
    badge: 'Switch 9x FE',
    color: '#15803d',
    description: 'Módulo switch de doble ancho de 9 puertos FastEthernet para sucursales medianas.'
  },
  'HWIC-1ADSL': {
    key: 'HWIC-1ADSL',
    name: 'HWIC-1ADSL (1-Port ADSL2+ WAN)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['ATM0/0/0'],
    badge: 'ADSL2+ WAN',
    color: '#6366f1',
    description: 'Tarjeta WAN ADSL/ADSL2+ con conector RJ-11 para acceso directo a banda ancha ISP.'
  },
  'EHWIC-VA-DSL-A': {
    key: 'EHWIC-VA-DSL-A',
    name: 'EHWIC-VA-DSL-A (Multimode VDSL2/ADSL2+)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Ethernet0/0/0'],
    badge: 'VDSL2/ADSL2+',
    color: '#4f46e5',
    description: 'Módulo multimodo VDSL2 y ADSL2+ sobre POTS (Anexo A) para routers Cisco ISR G2.'
  },
  'EHWIC-4G-LTE': {
    key: 'EHWIC-4G-LTE',
    name: 'EHWIC-4G-LTE (Módulo Celular 4G LTE WAN)',
    category: 'wireless',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Cellular0/0/0'],
    badge: '4G LTE WAN',
    color: '#d97706',
    description: 'Módulo WAN celular 4G LTE con doble antena para respaldo o conectividad principal móvil.'
  },
  'NM-2FE2W': {
    key: 'NM-2FE2W',
    name: 'NM-2FE2W (2x FastEthernet + 2x WIC)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['FastEthernet1/0', 'FastEthernet1/1'],
    badge: 'NM 2x FE',
    color: '#0d9488',
    description: 'Módulo de red Cisco NM de 2 puertos FastEthernet con bahías WIC integradas (serie 2800/2900).'
  },
  'NM-1FE-TX': {
    key: 'NM-1FE-TX',
    name: 'NM-1FE-TX (1-Port FastEthernet NM)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['FastEthernet1/0'],
    badge: 'NM 1x FE',
    color: '#14b8a6',
    description: 'Módulo de red de 1 puerto FastEthernet 100Base-TX para bahías NM.'
  },
  'NIM-2T': {
    key: 'NIM-2T',
    name: 'NIM-2T (2-Port Serial WAN ISR 4000)',
    category: 'serial',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['Serial0/1/0', 'Serial0/1/1'],
    badge: 'NIM 2x Serial',
    color: '#0284c7',
    description: 'Módulo NIM oficial de Cisco ISR 4321/4331 con 2 puertos Seriales síncronos/asíncronos.'
  },
  'NIM-1GE-CU-SFP': {
    key: 'NIM-1GE-CU-SFP',
    name: 'NIM-1GE-CU-SFP (1-Port Gigabit ISR 4000)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['GigabitEthernet0/1/0'],
    badge: 'NIM 1x GE',
    color: '#059669',
    description: 'Módulo NIM Gigabit Ethernet (Cobre RJ-45 / SFP) para routers Cisco ISR 4000.'
  },
  'NIM-ES2-4': {
    key: 'NIM-ES2-4',
    name: 'NIM-ES2-4 (4-Port Gigabit Switch ISR 4000)',
    category: 'ethernet',
    compatibleWith: ['routers'],
    slotType: 'EHWIC',
    ports: ['GigabitEthernet0/1/0', 'GigabitEthernet0/1/1', 'GigabitEthernet0/1/2', 'GigabitEthernet0/1/3'],
    badge: 'NIM Switch 4x GE',
    color: '#16a34a',
    description: 'Módulo conmutador NIM de 4 puertos Gigabit Ethernet para serie ISR 4321/4331.'
  },

  // --- MÓDULOS PARA COMPUTADORAS DE ESCRITORIO (PC / SERVIDORES) ---
  'PT-HOST-NM-1CGE': {
    key: 'PT-HOST-NM-1CGE',
    name: 'PT-HOST-NM-1CGE (Gigabit Ethernet PCI)',
    category: 'ethernet',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['GigabitEthernet1'],
    badge: 'Gigabit NIC PCIe',
    color: '#22c55e',
    description: 'Tarjeta de interfaz de red PCIe Gigabit Ethernet 10/100/1000Mbps RJ-45 con soporte de auto-negociación Full-Duplex.'
  },
  'PT-HOST-NM-1FFE': {
    key: 'PT-HOST-NM-1FFE',
    name: 'PT-HOST-NM-1FFE (FastEthernet 10/100 PCI)',
    category: 'ethernet',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['FastEthernet1'],
    badge: 'FastEthernet NIC',
    color: '#10b981',
    description: 'Tarjeta de red PCI estándar FastEthernet 10/100Base-TX para conexión a switches departamentales.'
  },
  'PT-HOST-NM-1W': {
    key: 'PT-HOST-NM-1W',
    name: 'PT-HOST-NM-1W (Antena Wi-Fi 802.11ac)',
    category: 'wireless',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['Wireless0'],
    badge: 'Wi-Fi 802.11ac',
    color: '#f59e0b',
    description: 'Tarjeta de red inalámbrica interna con antena omnidireccional para conectar computadoras de escritorio a puntos de acceso Wi-Fi.'
  },
  'PT-HOST-NM-1FGE': {
    key: 'PT-HOST-NM-1FGE',
    name: 'PT-HOST-NM-1FGE (Fibra Óptica Gigabit PCI)',
    category: 'fiber',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['Fiber0'],
    badge: 'Fibra Óptica NIC',
    color: '#06b6d4',
    description: 'Tarjeta de interfaz de red de fibra óptica Gigabit monomodo/multimodo con conector LC para puestos de trabajo de alta seguridad.'
  },
  'PT-HOST-NM-1AM': {
    key: 'PT-HOST-NM-1AM',
    name: 'PT-HOST-NM-1AM (Módem Analógico RJ-11)',
    category: 'serial',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['Modem0'],
    badge: 'Módem Dial-Up',
    color: '#8b5cf6',
    description: 'Tarjeta módem analógico telefónico RJ-11 estándar para conexiones dial-up.'
  },
  'PT-HOST-NM-1CE': {
    key: 'PT-HOST-NM-1CE',
    name: 'PT-HOST-NM-1CE (Ethernet 10Base-T PCI)',
    category: 'ethernet',
    compatibleWith: ['hosts'],
    slotType: 'HOST',
    ports: ['Ethernet1'],
    badge: '10Base-T NIC',
    color: '#14b8a6',
    description: 'Tarjeta de red Ethernet 10 Mbps clásica con conector RJ-45.'
  },

  // --- MÓDULOS PARA LAPTOPS ---
  'WPC300N': {
    key: 'WPC300N',
    name: 'WPC300N (Tarjeta Wi-Fi ExpressCard)',
    category: 'wireless',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['Wireless0'],
    badge: 'Wi-Fi ExpressCard',
    color: '#f59e0b',
    description: 'Módulo inalámbrico ExpressCard 802.11n/ac de alta velocidad con antena interna para conectividad móvil en laptops.'
  },
  'PT-LAPTOP-NM-1CGE': {
    key: 'PT-LAPTOP-NM-1CGE',
    name: 'PT-LAPTOP-NM-1CGE (Gigabit Ethernet RJ45)',
    category: 'ethernet',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['GigabitEthernet1'],
    badge: 'Gigabit Laptop NIC',
    color: '#22c55e',
    description: 'Módulo de red modular Ethernet Gigabit 1000Base-T para añadir un segundo puerto cableado a la laptop.'
  },
  'PT-LAPTOP-NM-1FFE': {
    key: 'PT-LAPTOP-NM-1FFE',
    name: 'PT-LAPTOP-NM-1FFE (FastEthernet Laptop)',
    category: 'ethernet',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['FastEthernet1'],
    badge: 'FastEthernet Laptop',
    color: '#10b981',
    description: 'Módulo FastEthernet 10/100Base-TX para bahía modular de laptop.'
  },
  'PT-LAPTOP-NM-1FGE': {
    key: 'PT-LAPTOP-NM-1FGE',
    name: 'PT-LAPTOP-NM-1FGE (Fibra Óptica Laptop)',
    category: 'fiber',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['Fiber0'],
    badge: 'Fibra Laptop',
    color: '#06b6d4',
    description: 'Módulo de fibra óptica Gigabit para bahía de expansión de laptop.'
  },
  'PT-LAPTOP-NM-1W': {
    key: 'PT-LAPTOP-NM-1W',
    name: 'PT-LAPTOP-NM-1W (Wi-Fi Interno Laptop)',
    category: 'wireless',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['Wireless0'],
    badge: 'Wi-Fi Laptop',
    color: '#f59e0b',
    description: 'Adaptador inalámbrico 802.11ac interno para laptop.'
  },
  'PT-LAPTOP-NM-1AM': {
    key: 'PT-LAPTOP-NM-1AM',
    name: 'PT-LAPTOP-NM-1AM (Módem Analógico Laptop)',
    category: 'serial',
    compatibleWith: ['hosts'],
    slotType: 'LAPTOP',
    ports: ['Modem0'],
    badge: 'Módem Laptop',
    color: '#8b5cf6',
    description: 'Módulo módem analógico RJ-11 para laptop.'
  },

  // --- TAPA UNIVERSAL ---
  'COVER-PLATE': {
    key: 'COVER-PLATE',
    name: 'COVER-PLATE (Tapa Protectora Metálica)',
    category: 'blank',
    compatibleWith: ['routers', 'switches', 'hosts'],
    slotType: 'ANY',
    ports: [],
    badge: 'Tapa Ciega',
    color: '#475569',
    description: 'Chapa metálica ciega de protección EMI/RFI para sellar bahías modulares no utilizadas y garantizar la refrigeración adecuada.'
  }
};
window.CISCO_MODULES = CISCO_MODULES;

const DEVICE_TYPES = {
  // =========================================================================
  // 1. ROUTERS (CISCO ISR & MODULAR)
  // =========================================================================
  ROUTER_2911: {
    type: 'router_2911',
    name: 'Cisco 2911 ISR',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#3b82f6',
    defaultPorts: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2', 'Serial0/0/0', 'Serial0/0/1'],
    description: 'Enrutador ISR Cisco 2911 con 3 interfaces Gigabit y ranuras HWIC Serie.'
  },
  ROUTER_1941: {
    type: 'router_1941',
    name: 'Cisco 1941 ISR',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#2563eb',
    defaultPorts: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Serial0/1/0'],
    description: 'Enrutador compacto de servicios integrados Cisco 1941 para sucursales.'
  },
  ROUTER_4331: {
    type: 'router_4331',
    name: 'Cisco 4331 Core Router',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#1d4ed8',
    defaultPorts: ['GigabitEthernet0/0/0', 'GigabitEthernet0/0/1', 'GigabitEthernet0/0/2', 'GigabitEthernet0/0/3'],
    description: 'Core Router empresarial de alta velocidad para backbone corporativo.'
  },
  ROUTER_4321: {
    type: 'router_4321',
    name: 'Cisco 4321 Branch ISR',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#3b82f6',
    defaultPorts: ['GigabitEthernet0/0/0', 'GigabitEthernet0/0/1', 'Serial0/1/0'],
    description: 'Enrutador Cisco 4321 de alto rendimiento con cifrado por hardware.'
  },
  ROUTER_2811: {
    type: 'router_2811',
    name: 'Cisco 2811 Router',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#1e40af',
    defaultPorts: ['FastEthernet0/0', 'FastEthernet0/1', 'Serial0/0/0', 'Serial0/0/1'],
    description: 'Enrutador modular tradicional Cisco 2800 con 4 ranuras WIC.'
  },
  ROUTER_819: {
    type: 'router_819',
    name: 'Cisco 819 IoT Hardened',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'FastEthernet1', 'FastEthernet2', 'FastEthernet3', 'Cellular0'],
    description: 'Router reforzado M2M / IoT con conectividad 4G LTE y Ethernet.'
  },
  ROUTER_GENERIC: {
    type: 'router_generic',
    name: 'PT-Router Genérico',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#3b82f6',
    defaultPorts: ['FastEthernet0/0', 'FastEthernet1/0', 'Serial2/0', 'Serial3/0'],
    description: 'Enrutador genérico Packet Tracer con bahías de interfaz personalizables.'
  },

  // =========================================================================
  // 2. SWITCHES & CONMUTADORES
  // =========================================================================
  SWITCH_2960: {
    type: 'switch_2960',
    name: 'Catalyst 2960-24TT',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#10b981',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch de acceso Capa 2 (24 FastEthernet + 2 Gigabit Uplinks).'
  },
  SWITCH_3560: {
    type: 'switch_3560',
    name: 'Catalyst 3560-24PS L3',
    category: 'switches',
    layer: 3,
    icon: '',
    color: '#06b6d4',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch multicapa Capa 3 con enrutamiento IP y PoE (24 FE + 2 GE).'
  },
  SWITCH_3650: {
    type: 'switch_3650',
    name: 'Catalyst 3650-24TD MultiGig',
    category: 'switches',
    layer: 3,
    icon: '',
    color: '#0891b2',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch convergente L3 MultiGigabit con controlador inalámbrico nativo.'
  },
  SWITCH_2950: {
    type: 'switch_2950',
    name: 'Catalyst 2950T-24',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#047857',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch de conmutación LAN Cisco Catalyst tradicional de 24 puertos.'
  },
  SWITCH_IE3000: {
    type: 'switch_ie3000',
    name: 'Industrial Switch IE-3000',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#059669',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch reforzado para automatización industrial y subestaciones.'
  },
  SWITCH_GENERIC: {
    type: 'switch_generic',
    name: 'PT-Switch Genérico',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#10b981',
    defaultPorts: generateSwitchPorts(),
    description: 'Switch genérico Packet Tracer con 24 interfaces FastEthernet.'
  },
  HUB_GENERIC: {
    type: 'hub_generic',
    name: 'PT-Hub Concentrador L1',
    category: 'switches',
    layer: 1,
    icon: '',
    color: '#6b7280',
    defaultPorts: ['FastEthernet0', 'FastEthernet1', 'FastEthernet2', 'FastEthernet3', 'FastEthernet4', 'FastEthernet5'],
    description: 'Concentrador multipuerto Capa 1 de dominio de colisión único.'
  },

  // =========================================================================
  // 3. SEGURIDAD & EMULACIÓN WAN / NUBE
  // =========================================================================
  FIREWALL_ASA: {
    type: 'firewall_asa',
    name: 'Cisco ASA 5506-X',
    category: 'security',
    layer: 3,
    icon: '',
    color: '#ef4444',
    defaultPorts: ['GigabitEthernet1/1', 'GigabitEthernet1/2', 'GigabitEthernet1/3', 'GigabitEthernet1/4', 'GigabitEthernet1/5', 'GigabitEthernet1/6', 'Management1/1'],
    description: 'Firewall de seguridad de red Cisco ASA con inspección de estado y VPN.'
  },
  FORTIGATE_NGFW: {
    type: 'firewall_fg',
    name: 'FortiGate 60F NGFW',
    category: 'security',
    layer: 3,
    icon: '',
    color: '#dc2626',
    defaultPorts: ['WAN1', 'WAN2', 'DMZ', 'Internal1', 'Internal2', 'Internal3', 'Internal4', 'Internal5'],
    description: 'Cortafuegos de próxima generación con filtrado de paquetes e IPS.'
  },
  CLOUD_PT: {
    type: 'cloud_pt',
    name: 'Nube WAN (Cloud-PT)',
    category: 'security',
    layer: 3,
    icon: '',
    color: '#6366f1',
    defaultPorts: ['Ethernet6', 'Serial0', 'Serial1', 'Coaxial7', 'Modem4', 'Modem5'],
    description: 'Emulación de proveedor de servicios WAN, Frame Relay y enlace a Internet.'
  },
  MODEM_DSL: {
    type: 'modem_dsl',
    name: 'Módem Banda Ancha DSL',
    category: 'security',
    layer: 2,
    icon: '',
    color: '#8b5cf6',
    defaultPorts: ['Port0 (RJ11)', 'Port1 (Ethernet)'],
    description: 'Módem de línea digital para conexión residencial a la central ISP.'
  },
  MODEM_CABLE: {
    type: 'modem_cable',
    name: 'Módem Cable Coaxial',
    category: 'security',
    layer: 2,
    icon: '',
    color: '#7c3aed',
    defaultPorts: ['Port0 (Coaxial)', 'Port1 (Ethernet)'],
    description: 'Módem DOCSIS para acceso de banda ancha mediante cable coaxial.'
  },

  // =========================================================================
  // 4. DISPOSITIVOS FINALES (HOSTS & SERVIDORES)
  // =========================================================================
  PC: {
    type: 'pc',
    name: 'PC de Escritorio',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#a855f7',
    defaultPorts: ['FastEthernet0'],
    description: 'Estación de trabajo cliente corporativa con tarjeta FastEthernet.'
  },
  LAPTOP: {
    type: 'laptop',
    name: 'Laptop Portátil',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#ec4899',
    defaultPorts: ['FastEthernet0', 'Wireless0'],
    description: 'Computadora portátil móvil con interfaces Ethernet y Wi-Fi.'
  },
  SERVER_WEB: {
    type: 'server_web',
    name: 'Servidor Web & DNS',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#8b5cf6',
    defaultPorts: ['FastEthernet0', 'GigabitEthernet0'],
    description: 'Servidor corporativo con servicios HTTP, HTTPS y resolución DNS.'
  },
  SERVER_DHCP: {
    type: 'server_dhcp',
    name: 'Servidor DHCP & FTP',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#7c3aed',
    defaultPorts: ['GigabitEthernet0'],
    description: 'Servidor asignador de direcciones IP y transferencia de archivos.'
  },
  PRINTER: {
    type: 'printer',
    name: 'Impresora de Red',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#6366f1',
    defaultPorts: ['FastEthernet0'],
    description: 'Impresora de red multifuncional con soporte de cola de impresión LPR.'
  },
  IP_PHONE: {
    type: 'ipphone',
    name: 'Teléfono IP Cisco 7960',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#3b82f6',
    defaultPorts: ['SW-Port', 'PC-Port'],
    description: 'Teléfono de voz sobre IP con switch pasante integrado para PC.'
  },
  CCTV_CAMERA: {
    type: 'camera',
    name: 'Cámara IP CCTV PoE',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#14b8a6',
    defaultPorts: ['FastEthernet0'],
    description: 'Cámara de videovigilancia IP con alimentación PoE.'
  },
  SMART_TV: {
    type: 'smarttv',
    name: 'Smart TV de Sala',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'Wireless0'],
    description: 'Pantalla inteligente para conferencias y señalización digital.'
  },

  // =========================================================================
  // 5. INALÁMBRICOS (WIRELESS & IOT)
  // =========================================================================
  WLC_3504: {
    type: 'wlc_3504',
    name: 'Cisco WLC 3504',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#f59e0b',
    defaultPorts: ['GigabitEthernet1', 'GigabitEthernet2', 'GigabitEthernet3', 'GigabitEthernet4', 'ServicePort'],
    description: 'Controlador de red LAN inalámbrica centralizada para puntos de acceso.'
  },
  ACCESS_POINT: {
    type: 'ap',
    name: 'Cisco Catalyst AP 9115',
    category: 'wireless',
    layer: 2,
    icon: '',
    color: '#f59e0b',
    defaultPorts: ['Ethernet0', 'Wireless0'],
    description: 'Punto de acceso Wi-Fi 6 empresarial de alto rendimiento.'
  },
  AP_AIRONET: {
    type: 'ap_aironet',
    name: 'Cisco Aironet 3702',
    category: 'wireless',
    layer: 2,
    icon: '',
    color: '#d97706',
    defaultPorts: ['GigabitEthernet0', 'Wireless0'],
    description: 'Punto de acceso autónomo de radiofrecuencia dual 802.11ac.'
  },
  HOME_ROUTER: {
    type: 'homerouter',
    name: 'Home Router WRT300N',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#d97706',
    defaultPorts: ['Internet', 'Ethernet1', 'Ethernet2', 'Ethernet3', 'Ethernet4', 'Wireless0'],
    description: 'Router residencial multifunción con módem, switch, NAT y Wi-Fi.'
  },
  SMARTPHONE: {
    type: 'smartphone',
    name: 'Smartphone Móvil',
    category: 'wireless',
    layer: 7,
    icon: '',
    color: '#f43f5e',
    defaultPorts: ['Wireless0'],
    description: 'Teléfono inteligente con conexión a red Wi-Fi y DHCP.'
  },
  TABLET: {
    type: 'tablet',
    name: 'Tablet Wi-Fi',
    category: 'wireless',
    layer: 7,
    icon: '',
    color: '#fb7185',
    defaultPorts: ['Wireless0'],
    description: 'Tableta táctil inalámbrica para usuarios móviles.'
  },
  IOT_SENSOR: {
    type: 'iotsensor',
    name: 'Sensor IoT Ambiental',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#eab308',
    defaultPorts: ['Wireless0'],
    description: 'Sensor IoT de temperatura, humedad y telemetría.'
  },
  IOT_ACTUATOR: {
    type: 'iotactuator',
    name: 'Actuador IoT Sirena/Relé',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#ef4444',
    defaultPorts: ['Wireless0'],
    description: 'Actuador IoT para automatización de seguridad y control de puertas.'
  }
,

  // --- HARDWARE WI-FI 6 REAL ---
  TENDA_TX2_PRO: {
    type: 'tenda_tx2_pro',
    name: 'Tenda TX2 Pro Wi-Fi 6',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#ea580c',
    defaultPorts: ['WAN', 'LAN1', 'LAN2', 'LAN3', 'Wireless-2.4G', 'Wireless-5G'],
    description: 'Router Wi-Fi 6 AX1500 con 5 antenas externas de 6dBi de alta ganancia, OFDMA y penetración profunda de muros.'
  },
  MERCUSYS_MR70X: {
    type: 'mercusys_mr70x',
    name: 'Mercusys MR70X Wi-Fi 6',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#e11d48',
    defaultPorts: ['WAN', 'LAN1', 'LAN2', 'LAN3', 'LAN4', 'Wireless-2.4G', 'Wireless-5G'],
    description: 'Router Wi-Fi 6 AX1800 Gigabit con 4 antenas omnidireccionales de 5dBi, Beamforming y MU-MIMO.'
  },

  // =========================================================================
  // 6. CANALIZACIÓN, TUBERÍAS & INFRAESTRUCTURA FÍSICA DE RED
  // =========================================================================
  RACEWAY_PVC: {
    type: 'raceway_pvc',
    name: 'Canaleta PVC 40x25mm',
    category: 'conduits',
    layer: 1,
    icon: '',
    color: '#e2e8f0',
    defaultPorts: ['Paso1', 'Paso2'],
    description: 'Canaleta plástica de superficie con tabique separador para tendido horizontal.'
  },
  CONDUIT_EMT: {
    type: 'conduit_emt',
    name: 'Tubo Conduit EMT 3/4"',
    category: 'conduits',
    layer: 1,
    icon: '',
    color: '#94a3b8',
    defaultPorts: ['ExtremoA', 'ExtremoB'],
    description: 'Tubería metálica rígida de acero galvanizado para protección de cableado en muros y losas.'
  },
  
  
  

  // =========================================================================
  // ADDITIONAL CISCO ROUTERS
  // =========================================================================
  ROUTER_2901: {
    type: 'router_2901',
    name: 'Cisco 2901 ISR',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#3b82f6',
    defaultPorts: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Serial0/0/0', 'Serial0/0/1'],
    description: 'Enrutador de servicios integrados Cisco 2901 con 2 puertos GigabitEthernet y 4 bahías EHWIC.'
  },
  ROUTER_1841: {
    type: 'router_1841',
    name: 'Cisco 1841 Modular',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#2563eb',
    defaultPorts: ['FastEthernet0/0', 'FastEthernet0/1', 'Serial0/0/0', 'Serial0/0/1'],
    description: 'Enrutador modular de servicios integrados Cisco 1841 con 2 FastEthernet y 2 ranuras WIC.'
  },
  ROUTER_829: {
    type: 'router_829',
    name: 'Cisco 829 Industrial IoT',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'FastEthernet1', 'FastEthernet2', 'FastEthernet3', 'GigabitEthernet0', 'Cellular0'],
    description: 'Router industrial y vehicular reforzado con conectividad dual LTE y Wi-Fi.'
  },
  ROUTER_CGR1240: {
    type: 'router_cgr1240',
    name: 'Cisco CGR 1240 Grid',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#1d4ed8',
    defaultPorts: ['GigabitEthernet0/1', 'GigabitEthernet0/2', 'Cellular0'],
    description: 'Connected Grid Router para subestaciones eléctricas y redes inteligentes de distribución de energía.'
  },
  ROUTER_PT_EMPTY: {
    type: 'router_pt_empty',
    name: 'Router-PT-Empty',
    category: 'routers',
    layer: 3,
    icon: '',
    color: '#475569',
    defaultPorts: [],
    description: 'Chasis de enrutador modular vacío sin interfaces preinstaladas para prácticas de hardware Cisco.'
  },

  // =========================================================================
  // ADDITIONAL CISCO SWITCHES & HUBS / L1
  // =========================================================================
  SWITCH_IE2000: {
    type: 'switch_ie2000',
    name: 'Cisco IE-2000 Industrial',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#059669',
    defaultPorts: ['FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3', 'FastEthernet0/4', 'FastEthernet0/5', 'FastEthernet0/6', 'FastEthernet0/7', 'FastEthernet0/8', 'GigabitEthernet0/1', 'GigabitEthernet0/2'],
    description: 'Switch Ethernet industrial compacto de carril DIN para plantas y automatización industrial.'
  },
  SWITCH_PT_EMPTY: {
    type: 'switch_pt_empty',
    name: 'Switch-PT-Empty',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#475569',
    defaultPorts: [],
    description: 'Chasis de conmutador modular vacío para prácticas de inserción de tarjetas y módulos de red.'
  },
  REPEATER_PT: {
    type: 'repeater_pt',
    name: 'Repeater-PT Repetidor L1',
    category: 'switches',
    layer: 1,
    icon: '',
    color: '#64748b',
    defaultPorts: ['Port 0', 'Port 1'],
    description: 'Repetidor regenerador de señal física de Capa 1 de dos puertos.'
  },
  BRIDGE_PT: {
    type: 'bridge_pt',
    name: 'Bridge-PT Puente L2',
    category: 'switches',
    layer: 2,
    icon: '',
    color: '#475569',
    defaultPorts: ['FastEthernet0/1', 'FastEthernet0/2'],
    description: 'Puente transparente Ethernet de Capa 2 para segmentar dominios de colisión.'
  },
  COAXIAL_SPLITTER: {
    type: 'coaxial_splitter',
    name: 'Divisor Coaxial Splitter',
    category: 'switches',
    layer: 1,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['Port 0 (In)', 'Port 1 (Out 1)', 'Port 2 (Out 2)'],
    description: 'Divisor pasivo de señal coaxial RF para distribuir conexiones de TV y cablemódems DOCSIS.'
  },

  // =========================================================================
  // ADDITIONAL WIRELESS & WAN
  // =========================================================================
  WLC_2504: {
    type: 'wlc_2504',
    name: 'Cisco WLC 2504 Controller',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['GigabitEthernet0/1', 'GigabitEthernet0/2', 'GigabitEthernet0/3', 'GigabitEthernet0/4'],
    description: 'Controlador de LAN inalámbrica centralizado para hasta 75 Access Points Cisco.'
  },
  LAP_PT: {
    type: 'lap_pt',
    name: 'LAP-PT Lightweight AP',
    category: 'wireless',
    layer: 2,
    icon: '',
    color: '#38bdf8',
    defaultPorts: ['GigabitEthernet0'],
    description: 'Punto de acceso ligero (Split-MAC) administrado centralmente por un controlador WLC.'
  },
  AP_PT_A: {
    type: 'ap_pt_a',
    name: 'Access Point AP-PT-A',
    category: 'wireless',
    layer: 2,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['Port 0'],
    description: 'Punto de acceso inalámbrico autónomo estándar IEEE 802.11a (5 GHz).'
  },
  AP_PT_N: {
    type: 'ap_pt_n',
    name: 'Access Point AP-PT-N',
    category: 'wireless',
    layer: 2,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['Port 0'],
    description: 'Punto de acceso inalámbrico autónomo estándar IEEE 802.11n MIMO (2.4/5 GHz).'
  },
  CELL_TOWER: {
    type: 'cell_tower',
    name: 'Torre Celular Estación Base',
    category: 'wireless',
    layer: 1,
    icon: '',
    color: '#ef4444',
    defaultPorts: ['Coaxial0', 'GigabitEthernet0'],
    description: 'Estación base de telefonía celular 3G/4G/5G con antena sectorial y conexión a Central Office.'
  },
  CO_SERVER: {
    type: 'co_server',
    name: 'Central Office Server Telco',
    category: 'wireless',
    layer: 3,
    icon: '',
    color: '#0f766e',
    defaultPorts: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Coaxial0'],
    description: 'Servidor de oficina central de telecomunicaciones e ISP para conmutación celular y WAN.'
  },

  // =========================================================================
  // ADDITIONAL SECURITY
  // =========================================================================
  FIREWALL_ASA_5505: {
    type: 'firewall_asa_5505',
    name: 'Cisco ASA 5505',
    category: 'security',
    layer: 3,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0/0', 'FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3', 'FastEthernet0/4', 'FastEthernet0/5', 'FastEthernet0/6', 'FastEthernet0/7'],
    description: 'Dispositivo de seguridad perimetral Cisco ASA 5505 con conmutador integrado de 8 puertos y PoE.'
  },
  MERAKI_MX64: {
    type: 'meraki_mx64',
    name: 'Cisco Meraki MX64',
    category: 'security',
    layer: 3,
    icon: '',
    color: '#10b981',
    defaultPorts: ['Internet1', 'Internet2', 'LAN1', 'LAN2', 'LAN3', 'LAN4'],
    description: 'Dispositivo de seguridad administrado en la nube con SD-WAN, firewall y filtrado de contenidos.'
  },
  CLOUD_EMPTY: {
    type: 'cloud_empty',
    name: 'Cloud-PT-Empty WAN',
    category: 'security',
    layer: 2,
    icon: '',
    color: '#64748b',
    defaultPorts: [],
    description: 'Nube WAN multiprotocolo modular personalizable para emular redes Frame Relay, ATM o Ethernet.'
  },

  // =========================================================================
  // ADDITIONAL HOSTS & DIAGNOSTICS
  // =========================================================================
  SNIFFER_PT: {
    type: 'sniffer_pt',
    name: 'Sniffer-PT Analizador',
    category: 'hosts',
    layer: 2,
    icon: '',
    color: '#f59e0b',
    defaultPorts: ['Port 0', 'Port 1'],
    description: 'Analizador de paquetes y tramas en línea modo promiscuo para inspección y diagnóstico PCAP.'
  },
  VOIP_ATA: {
    type: 'voip_ata',
    name: 'Adaptador VoIP ATA SPA112',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#38bdf8',
    defaultPorts: ['FastEthernet0', 'Phone 1', 'Phone 2'],
    description: 'Adaptador de teléfono analógico a Voz sobre IP (ATA) con puertos RJ-11 SIP y RJ-45.'
  },
  ANALOG_PHONE: {
    type: 'analog_phone',
    name: 'Teléfono Analógico Clásico',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#64748b',
    defaultPorts: ['Phone 1'],
    description: 'Teléfono analógico convencional de marcación por tonos DTMF para conectar a VoIP ATA o tarjetas FXS.'
  },
  SERVER_PT: {
    type: 'server_pt',
    name: 'Servidor Server-PT Multifunción',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'GigabitEthernet0'],
    description: 'Servidor unificado estándar Packet Tracer con servicios integrados HTTP, DHCP, DNS, TFTP, Syslog, NTP y RADIUS.'
  },
  MERAKI_SERVER: {
    type: 'meraki_server',
    name: 'Cisco Meraki Dashboard Server',
    category: 'hosts',
    layer: 7,
    icon: '',
    color: '#059669',
    defaultPorts: ['GigabitEthernet0'],
    description: 'Servidor de aprovisionamiento y gestión en la nube para dispositivos Cisco Meraki.'
  },

  // =========================================================================
  // IOT SMART HOME, SMART CITY & COMPONENTES
  // =========================================================================
  IOT_FAN: {
    type: 'iot_fan',
    name: 'Ventilador de Techo Smart Fan',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#06b6d4',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Ventilador de techo inteligente domótico con control de velocidad (Baja/Media/Alta) y estado remoto.'
  },
  IOT_DOOR: {
    type: 'iot_door',
    name: 'Puerta Inteligente Smart Door',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#8b5cf6',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Puerta con cerradura electrónica automatizada y control de acceso con sensor de estado abierto/cerrado/bloqueado.'
  },
  IOT_GARAGE: {
    type: 'iot_garage',
    name: 'Portón de Garaje Garage Door',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#6366f1',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Portón seccional automatizado de garaje con motor bidireccional y telemetría de posición.'
  },
  IOT_LAMP: {
    type: 'iot_lamp',
    name: 'Lámpara Regulable Smart Light',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#eab308',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Luminaria LED inteligente regulable con dimmer analógico y control remoto mediante Home Gateway.'
  },
  IOT_MOTION: {
    type: 'iot_motion',
    name: 'Sensor PIR de Movimiento',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#f97316',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Detector infrarrojo pasivo de presencia para disparo de alarmas domóticas y automatizaciones.'
  },
  IOT_SMOKE: {
    type: 'iot_smoke',
    name: 'Detector de Humo y Gases',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#ef4444',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Sensor electroquímico de humo y partículas de combustión con sirena piezoeléctrica integrada.'
  },
  IOT_THERMOSTAT: {
    type: 'iot_thermostat',
    name: 'Termostato Climatizador Smart',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Termostato ambiental programable con medición de temperatura y control de sistemas de climatización HVAC.'
  },
  IOT_WINDOW: {
    type: 'iot_window',
    name: 'Ventana Motorizada Smart Window',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#38bdf8',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Ventana con actuador lineal motorizado para ventilación natural programada o cierre ante lluvia.'
  },
  IOT_VALVE: {
    type: 'iot_valve',
    name: 'Válvula de Agua Solenoide',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#06b6d4',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Electroválvula de corte para tuberías de agua potable con control digital por relé.'
  },
  IOT_SIREN: {
    type: 'iot_siren',
    name: 'Sirena de Alarma Estroboscópica',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#dc2626',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Dispositivo actuador de alerta sonora de 110 dB con luz estroboscópica de alta visibilidad.'
  },
  IOT_BATTERY: {
    type: 'iot_battery',
    name: 'Batería de Respaldo Smart Battery',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#10b981',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Sistema de almacenamiento electroquímico de energía con monitoreo de nivel de carga y potencia.'
  },
  IOT_SOLAR: {
    type: 'iot_solar',
    name: 'Panel Solar Fotovoltaico',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#eab308',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Módulo de generación eléctrica renovable con sensor de radiación solar y salida de potencia.'
  },
  IOT_WIND: {
    type: 'iot_wind',
    name: 'Turbina Eólica Doméstica',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#0ea5e9',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Aerogenerador para microredes eléctricas con sensor de velocidad de viento y producción de energía.'
  },
  IOT_POWER_METER: {
    type: 'iot_power_meter',
    name: 'Medidor de Consumo Eléctrico',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#f59e0b',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Medidor inteligente de potencia y consumo de kilovatios-hora (kWh) para tableros eléctricos.'
  },
  IOT_SPRINKLER: {
    type: 'iot_sprinkler',
    name: 'Aspersor de Riego Inteligente',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#0284c7',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Aspersor de riego para jardines automatizado con integración a sensores de humedad del suelo.'
  },
  IOT_STREET_LAMP: {
    type: 'iot_street_lamp',
    name: 'Luminaria Pública Smart City',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#eab308',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Poste de alumbrado público urbano con fotocelda inteligente y control de atenuación según tráfico.'
  },
  IOT_TRAFFIC_LIGHT: {
    type: 'iot_traffic_light',
    name: 'Semáforo Inteligente de Tráfico',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#ef4444',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Semáforo de 3 estados (Rojo/Amarillo/Verde) con control de fases programable para Smart Cities.'
  },
  IOT_RFID: {
    type: 'iot_rfid',
    name: 'Lector RFID de Acceso',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#8b5cf6',
    defaultPorts: ['FastEthernet0', 'IoT0'],
    description: 'Lector de tarjetas de proximidad y tags RFID para control de paso y apertura de puertas inteligentes.'
  },
  IOT_MCU: {
    type: 'iot_mcu',
    name: 'Placa Microcontroladora MCU-PT',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#059669',
    defaultPorts: ['FastEthernet0', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
    description: 'Placa de prototipado rápido estilo Arduino con pines digitales GPIO y entradas analógicas para código en Python/JS.'
  },
  IOT_SBC: {
    type: 'iot_sbc',
    name: 'Computadora Placa Única SBC-PT',
    category: 'iot',
    layer: 7,
    icon: '',
    color: '#dc2626',
    defaultPorts: ['FastEthernet0', 'USB0', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'],
    description: 'Mini computadora embebida estilo Raspberry Pi con sistema operativo Linux, puerto de red y pines GPIO programables.'
  }

};

// =========================================================================
// 6. CABLES & CONEXIONES CISCO PACKET TRACER
// =========================================================================
const CABLE_TYPES = {
  iot_custom: {
    id: 'iot_custom',
    name: 'Cable IoT Personalizado (Custom Cable)',
    color: '#8b5cf6',
    dash: [4, 2],
    recommended: 'Conexión analógica/digital directa de pines entre sensores/actuadores y MCU/SBC.'
  },
  cable_usb: {
    id: 'cable_usb',
    name: 'Cable de Datos USB (USB Cable)',
    color: '#0284c7',
    dash: [2, 2],
    recommended: 'Conexión periférica de configuración, consolas USB e interfaces inteligentes.'
  },

  auto: {
    id: 'auto',
    name: 'Conexión Automática (Auto-Connect)',
    color: '#f59e0b',
    dash: [],
    recommended: 'Elige automáticamente el tipo de cable correcto entre dos puertos.'
  },
  straight: {
    id: 'straight',
    name: 'Cobre Directo (Straight-Through)',
    color: '#10b981',
    dash: [],
    recommended: 'Host  Switch / Switch  Router / Router  Servidor'
  },
  crossover: {
    id: 'crossover',
    name: 'Cobre Cruzado (Cross-Over)',
    color: '#f97316',
    dash: [6, 4],
    recommended: 'Switch  Switch / Router  Router / PC  PC directo'
  },
  fiber: {
    id: 'fiber',
    name: 'Fibra Óptica (Fiber SFP)',
    color: '#06b6d4',
    dash: [2, 2],
    recommended: 'Enlaces de Backbone de Alta Velocidad Gigabit/10G'
  },
  console: {
    id: 'console',
    name: 'Cable de Consola (Rollover)',
    color: '#38bdf8',
    dash: [1, 3],
    recommended: 'PC RS-232  Router/Switch Puerto Console para configuración IOS'
  },
  serial_dte: {
    id: 'serial_dte',
    name: 'Serial DTE (Smart Serial)',
    color: '#ef4444',
    dash: [],
    recommended: 'Conexión WAN Serial a Router remoto o proveedor'
  },
  serial_dce: {
    id: 'serial_dce',
    name: 'Serial DCE (Clock Rate)',
    color: '#dc2626',
    dash: [8, 3],
    recommended: 'Extremo sincronizador de línea serie con Clock Rate'
  },
  phone: {
    id: 'phone',
    name: 'Cable Telefónico (RJ11)',
    color: '#94a3b8',
    dash: [],
    recommended: 'Módem DSL  Nube de Telefonía PSTN'
  },
  coaxial: {
    id: 'coaxial',
    name: 'Cable Coaxial (RG-6 / BNC)',
    color: '#3b82f6',
    dash: [],
    recommended: 'Módem Cable  Divisor / Nube HFC'
  },
  octal: {
    id: 'octal',
    name: 'Cable Octal Asíncrono (CAB-HD8)',
    color: '#a855f7',
    dash: [4, 4],
    recommended: 'Servidor de terminales a múltiples consolas Cisco'
  }
};

function getCableSpec(typeId) {
  if (!typeId) return CABLE_TYPES.straight;
  const key = String(typeId).toLowerCase();
  return CABLE_TYPES[key] || CABLE_TYPES.straight;
}

function getDeviceDidacticInfo(dev) {
  if (!dev) return { title: 'Componente', category: 'General', desc: 'Dispositivo de red.', purpose: 'Simulación y diseño.' };
  let categoryLabel = 'Dispositivo';
  let purpose = '';
  const cat = (dev.category || '').toLowerCase();
  if (cat === 'routers') {
    categoryLabel = 'Capa 3 • Enrutador Cisco ISR';
    purpose = 'Interconectar redes LAN y WAN, calcular rutas óptimas mediante tablas de enrutamiento y aislar dominios de broadcast.';
  } else if (cat === 'switches') {
    categoryLabel = dev.layer === 3 ? 'Capa 3 • Switch Multicapa' : 'Capa 2 • Switch Ethernet';
    purpose = 'Conectar equipos terminales dentro de una misma red local (LAN), gestionar VLANs (802.1Q) y conmutar tramas por MAC a velocidad de cable.';
  } else if (cat === 'hosts') {
    categoryLabel = 'Capa 7 • Dispositivo Final';
    purpose = 'Generar y recibir tráfico de red, configurar IP, gateway, DNS y realizar pruebas de conectividad (Ping/Traceroute) o servicios Web.';
  } else if (cat === 'iot') {
    categoryLabel = 'IoT & Domótica • Sensores y Actuadores';
    purpose = 'Automatización residencial, telemetría ambiental, control de accesos y programación de microcontroladores en red.';
  } else if (cat === 'wireless') {
    categoryLabel = 'Inalámbrico • Wi-Fi / IoT';
    purpose = 'Brindar conectividad por ondas de radio 802.11 sin cables, o conectar sensores inteligentes para domótica y telemetría.';
  } else if (cat === 'security') {
    categoryLabel = 'Seguridad • Cortafuegos / WAN';
    purpose = 'Inspeccionar tráfico con firewall de estado, aplicar ACLs, segmentar zonas seguras (DMZ/Inside) y emular nubes WAN.';
  } else if (cat === 'cables') {
    categoryLabel = 'Capa 1 • Medio Físico';
    purpose = dev.recommended || 'Interconectar interfaces de red según las normas Ethernet EIA/TIA 568.';
  }

  return {
    title: dev.name,
    category: categoryLabel,
    icon: dev.icon || '',
    desc: dev.description || 'Componente de infraestructura de red Cisco Packet Tracer.',
    purpose: purpose
  };
}


function getDeviceVectorSVG(typeOrKey, modelName = '', color = '#38bdf8', size = 28) {
  const t = String(typeOrKey || '').trim().toLowerCase();
  const m = String(modelName || '').trim().toLowerCase();

  // Helper for SVG wrapping
  const wrap = (inner) => `<svg viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  // =========================================================================
  // 1. CABLES FÍSICOS CISCO (Conservados exactamente como están según pedido del usuario)
  // =========================================================================
  const isIPPhone = (t === 'ipphone' || t === 'ip_phone' || (t.includes('phone') && !t.includes('smart') && !t.startsWith('cable_') && t !== 'phone') || m.includes('teléfono ip') || m.includes('telefono ip') || m.includes('cisco 7960') || m.includes('7960') || m.includes('8845'));
  const isCableModem = (t === 'modem_cable' || (t.includes('modem') && (t.includes('cable') || m.includes('cable') || m.includes('coax'))) || m.includes('módem cable') || m.includes('modem cable'));
  const isDSLModem = (t === 'modem_dsl' || (t.includes('modem') && (t.includes('dsl') || m.includes('dsl'))) || m.includes('módem dsl') || m.includes('modem dsl'));

  const isCable = !isIPPhone && !isCableModem && !isDSLModem && (
    t.startsWith('cable_') || 
    ['auto', 'straight', 'crossover', 'fiber', 'console', 'serial_dte', 'serial_dce', 'phone', 'coaxial', 'octal'].includes(t) ||
    m.startsWith('cable ') || m.startsWith('conexión') || m.startsWith('fibra ') || m.startsWith('serial d')
  );

  if (isCable) {
    // 1.1 Conexión Automática
    if (t === 'auto' || m.includes('auto')) {
      return wrap(`
        <circle cx="16" cy="16" r="14" fill="#181818" stroke="#ea7600" stroke-width="1.6"/>
        <path d="M17 5L7 17h8l-2 10 11-14h-8l4-8z" fill="#ea7600"/>
        <circle cx="16" cy="16" r="11" stroke="#ea7600" stroke-width="0.8" stroke-dasharray="2 2"/>
      `);
    }
    // 1.2 Fibra Óptica (Punta Dúplex LC/SC con chaqueta naranja, clips y férrulas cerámicas con láser)
    if (t === 'fiber' || t === 'cable_fiber' || m.includes('fibra')) {
      return wrap(`
        <path d="M2 19 C6 19 8 16 11 16" stroke="#ea580c" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M2 24 C7 24 9 21 11 21" stroke="#ea580c" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M9 14.5 L12 14.5 L12 22.5 L9 22.5 Z" fill="#c2410c"/>
        <rect x="12" y="12" width="11" height="13" rx="1.5" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
        <line x1="12" y1="18.5" x2="23" y2="18.5" stroke="#0369a1" stroke-width="1"/>
        <path d="M14 12 L18 7 L21 12" stroke="#38bdf8" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="23" y="13.5" width="6" height="3" rx="0.5" fill="#ffffff" stroke="#94a3b8" stroke-width="0.7"/>
        <rect x="23" y="20" width="6" height="3" rx="0.5" fill="#ffffff" stroke="#94a3b8" stroke-width="0.7"/>
        <circle cx="29" cy="15" r="0.9" fill="#06b6d4"/>
        <circle cx="29" cy="21.5" r="0.9" fill="#06b6d4"/>
      `);
    }
    // 1.3 Cobre Directo
    if (t === 'straight' || t === 'cable_straight' || m.includes('directo')) {
      return wrap(`
        <path d="M2 19 L10 19" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M8 13 L13 13 L13 25 L8 25 Z" fill="#334155" stroke="#475569" stroke-width="1"/>
        <rect x="13" y="11" width="11" height="14" rx="1.5" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
        <line x1="15" y1="11" x2="19" y2="7" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="24" y="13" width="5" height="10" rx="0.8" fill="#334155"/>
        <line x1="25" y1="14.5" x2="28" y2="14.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="16.5" x2="28" y2="16.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="18.5" x2="28" y2="18.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="20.5" x2="28" y2="20.5" stroke="#eab308" stroke-width="0.9"/>
      `);
    }
    // 1.4 Cobre Cruzado
    if (t === 'crossover' || t === 'cable_crossover' || m.includes('cruzado')) {
      return wrap(`
        <path d="M2 17 L10 17" stroke="#ea580c" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M4 15 L8 19 M6 15 L10 19" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M8 12 L13 12 L13 24 L8 24 Z" fill="#c2410c"/>
        <rect x="13" y="10" width="11" height="14" rx="1.5" fill="#334155" stroke="#ea580c" stroke-width="1.2"/>
        <rect x="24" y="12" width="5" height="10" rx="0.8" fill="#1e293b"/>
        <line x1="25" y1="13.5" x2="28" y2="13.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="15.5" x2="28" y2="15.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="17.5" x2="28" y2="17.5" stroke="#eab308" stroke-width="0.9"/>
        <line x1="25" y1="19.5" x2="28" y2="19.5" stroke="#eab308" stroke-width="0.9"/>
      `);
    }
    // 1.5 Consola Rollover Celeste
    if (t === 'console' || t === 'cable_console' || m.includes('consola')) {
      return wrap(`
        <path d="M2 19 L10 19" stroke="#0284c7" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="10" y="9" width="13" height="18" rx="2" fill="#0369a1" stroke="#38bdf8" stroke-width="1.3"/>
        <rect x="23" y="11" width="7" height="14" rx="1" fill="#94a3b8" stroke="#cbd5e1" stroke-width="0.8"/>
        <circle cx="16" cy="12" r="1.5" fill="#64748b"/>
        <circle cx="16" cy="22" r="1.5" fill="#64748b"/>
      `);
    }
    // 1.6 Serial DTE
    if (t === 'serial_dte' || t === 'cable_serial_dte' || (m.includes('dte') && !m.includes('modem'))) {
      return wrap(`
        <path d="M2 19 L9 19" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="9" y="10" width="14" height="17" rx="2" fill="#991b1b" stroke="#f87171" stroke-width="1.3"/>
        <rect x="23" y="12" width="6" height="13" rx="1" fill="#1e293b" stroke="#f87171" stroke-width="0.8"/>
        <text x="12" y="21" font-size="7.5" font-weight="900" fill="#ffffff" font-family="sans-serif">DTE</text>
      `);
    }
    // 1.7 Serial DCE
    if (t === 'serial_dce' || t === 'cable_serial_dce' || (m.includes('dce') && !m.includes('modem'))) {
      return wrap(`
        <path d="M2 19 L9 19" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="9" y="10" width="14" height="17" rx="2" fill="#7f1d1d" stroke="#ef4444" stroke-width="1.3"/>
        <circle cx="16" cy="18.5" r="4.5" fill="#181818" stroke="#f59e0b" stroke-width="1.2"/>
        <line x1="16" y1="18.5" x2="16" y2="15.5" stroke="#f59e0b" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="16" y1="18.5" x2="18.5" y2="18.5" stroke="#f59e0b" stroke-width="1.2" stroke-linecap="round"/>
        <rect x="23" y="12" width="6" height="13" rx="1" fill="#1e293b" stroke="#ef4444" stroke-width="0.8"/>
      `);
    }
    // 1.8 Cable Telefónico
    if (t === 'phone' || t === 'cable_phone' || m.includes('telefónico') || m.includes('telefonico') || m.includes('rj11')) {
      return wrap(`
        <path d="M2 19 L11 19" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="11" y="12" width="11" height="13" rx="1.5" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2"/>
        <path d="M12 12 L15 7 L18 12" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1"/>
        <rect x="22" y="14" width="5" height="9" rx="0.5" fill="#64748b"/>
      `);
    }
    // 1.9 Cable Coaxial
    if (t === 'coaxial' || t === 'cable_coaxial' || m.includes('coaxial') || m.includes('rg-6')) {
      return wrap(`
        <path d="M2 19 L10 19" stroke="#090d16" stroke-width="6" stroke-linecap="round"/>
        <rect x="9" y="13.5" width="4" height="11" fill="#64748b" stroke="#94a3b8" stroke-width="0.8"/>
        <rect x="13" y="11" width="8" height="16" rx="1" fill="#94a3b8" stroke="#f1f5f9" stroke-width="1.2"/>
        <line x1="17" y1="11" x2="17" y2="27" stroke="#475569" stroke-width="1.2"/>
        <rect x="21" y="13" width="4" height="12" fill="#cbd5e1" stroke="#94a3b8" stroke-width="0.8"/>
        <line x1="25" y1="19" x2="30" y2="19" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
      `);
    }
    // 1.10 Cable Octal
    if (t === 'octal' || t === 'cable_octal' || m.includes('octal')) {
      return wrap(`
        <path d="M2 19 L9 19" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
        <rect x="9" y="10" width="10" height="18" rx="2" fill="#ef4444" stroke="#fca5a5" stroke-width="1.3"/>
        <path d="M19 12 L29 8" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M19 15 L29 13" stroke="#f97316" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M19 18 L29 18" stroke="#eab308" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M19 21 L29 23" stroke="#3b82f6" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M19 24 L29 28" stroke="#a855f7" stroke-width="1.6" stroke-linecap="round"/>
      `);
    }
  }

  // =========================================================================
  // 2. DISPOSITIVOS DE HARDWARE FÍSICO
  // =========================================================================

  // 2.1 TELÉFONO IP CISCO (Conservado tal como está según pedido del usuario)
  if (t === 'ipphone' || t === 'ip_phone' || (t.includes('phone') && !t.includes('smart')) || m.includes('teléfono') || m.includes('telefono') || m.includes('7960') || m.includes('voip')) {
    return wrap(`
      <path d="M4 8 L28 8 L27 28 L5 28 Z" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
      <rect x="4.5" y="4.5" width="6.5" height="24" rx="3.2" fill="#0f172a" stroke="#64748b" stroke-width="1"/>
      <circle cx="7.7" cy="8.5" r="1.6" fill="#334155"/>
      <circle cx="7.7" cy="24.5" r="1.6" fill="#334155"/>
      <path d="M7.7 13 L7.7 20" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round"/>
      <rect x="13.5" y="8" width="13" height="8" rx="1.2" fill="#0284c7" stroke="#38bdf8" stroke-width="0.9"/>
      <line x1="15.5" y1="10.5" x2="24" y2="10.5" stroke="#ffffff" stroke-width="0.9"/>
      <line x1="15.5" y1="12.5" x2="21" y2="12.5" stroke="#ffffff" stroke-width="0.9"/>
      <line x1="15.5" y1="14.5" x2="25" y2="14.5" stroke="#38bdf8" stroke-width="0.7"/>
      <rect x="13.5" y="18" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="17.2" y="18" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="21" y="18" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="13.5" y="21" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="17.2" y="21" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="21" y="21" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="13.5" y="24" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="17.2" y="24" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <rect x="21" y="24" width="2.4" height="2" rx="0.4" fill="#64748b"/>
      <circle cx="25.5" cy="21" r="1.8" fill="#475569" stroke="#94a3b8" stroke-width="0.6"/>
      <circle cx="25.5" cy="9.5" r="1.1" fill="#22c55e"/>
    `);
  }

  // 2.2 LAPTOP (Conservada tal como está según pedido del usuario)
  if (t.includes('laptop') || m.includes('laptop') || m.includes('portatil') || m.includes('portátil')) {
    return wrap(`
      <rect x="6" y="5" width="20" height="15" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="1.3"/>
      <rect x="8" y="7" width="16" height="11" rx="0.8" fill="#0284c7"/>
      <line x1="10" y1="10" x2="15" y2="10" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>
      <line x1="10" y1="12.8" x2="21" y2="12.8" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>
      <line x1="10" y1="15.2" x2="17" y2="15.2" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>
      <path d="M2 26 L6 20 L26 20 L30 26 Z" fill="#334155" stroke="#475569" stroke-width="1.3"/>
      <rect x="7" y="21" width="18" height="2" fill="#0f172a"/>
      <rect x="13.5" y="23.5" width="5" height="2" rx="0.5" fill="#1e293b"/>
    `);
  }

  // 2.3 MÓDEM CABLE COAXIAL
  if (t === 'modem_cable' || (t.includes('modem') && (t.includes('cable') || m.includes('cable') || m.includes('coax')))) {
    return wrap(`
      <ellipse cx="16" cy="27" rx="10" ry="2.5" fill="#0f172a" stroke="#475569" stroke-width="1"/>
      <path d="M11 6 C11 4.5 21 4.5 21 6 L20 26.5 L12 26.5 Z" fill="#1e293b" stroke="#0284c7" stroke-width="1.3"/>
      <path d="M14 6 L18 6 L17.5 26.5 L14.5 26.5 Z" fill="#090d16"/>
      <circle cx="16" cy="9" r="1.1" fill="#22c55e"/>
      <circle cx="16" cy="12.5" r="1.1" fill="#38bdf8"/>
      <circle cx="16" cy="16" r="1.1" fill="#38bdf8"/>
      <circle cx="16" cy="19.5" r="1.1" fill="#22c55e"/>
      <circle cx="16" cy="23" r="1.1" fill="#ea7600"/>
      <rect x="6.5" y="19" width="4.5" height="3" rx="0.5" fill="#d97706" stroke="#f59e0b" stroke-width="0.9"/>
    `);
  }

  // 2.4 MÓDEM DSL
  if (t.includes('modem') && (t.includes('dsl') || m.includes('dsl'))) {
    return wrap(`
      <rect x="4" y="12" width="24" height="12" rx="2.5" fill="#1e293b" stroke="#64748b" stroke-width="1.3"/>
      <line x1="24" y1="12" x2="26" y2="4" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
      <circle cx="26" cy="4" r="1" fill="#94a3b8"/>
      <circle cx="8" cy="18" r="1.1" fill="#22c55e"/>
      <circle cx="12" cy="18" r="1.1" fill="#22c55e"/>
      <circle cx="16" cy="18" r="1.1" fill="#38bdf8"/>
      <circle cx="20" cy="18" r="1.1" fill="#22c55e"/>
      <rect x="23" y="16" width="3.5" height="4" fill="#0f172a"/>
    `);
  }

  // 2.5 PC DE ESCRITORIO
  if (t === 'pc' || m.includes('pc') || m.includes('workstation') || m.includes('computadora')) {
    return wrap(`
      <rect x="3" y="6" width="19" height="13" rx="1.5" fill="#0f172a" stroke="#64748b" stroke-width="1.2"/>
      <rect x="5" y="8" width="15" height="9" fill="#0284c7"/>
      <line x1="7" y1="11" x2="14" y2="11" stroke="#ffffff" stroke-width="0.8"/>
      <line x1="7" y1="13" x2="17" y2="13" stroke="#ffffff" stroke-width="0.8"/>
      <path d="M12.5 19 L12.5 22.5 M8.5 22.5 L16.5 22.5" stroke="#64748b" stroke-width="1.5" stroke-linecap="round"/>
      <rect x="23" y="6" width="7" height="16.5" rx="1.2" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
      <rect x="24.5" y="8" width="4" height="2" fill="#0f172a"/>
      <circle cx="26.5" cy="12.5" r="1" fill="#22c55e"/>
      <line x1="24.5" y1="18" x2="28.5" y2="18" stroke="#334155" stroke-width="1"/>
    `);
  }

  // 2.6 ROUTER CISCO (Restaurados los modelos detallados sin rayitas/flechas esquemáticas)
  if (t.includes('819') || m.includes('819')) {
    // Cisco 819 Hardened IoT con antenas celulares duales
    return wrap(`
      <line x1="7" y1="4" x2="7" y2="12" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
      <line x1="25" y1="4" x2="25" y2="12" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
      <rect x="3" y="12" width="26" height="13" rx="2" fill="#0f172a" stroke="#0284c7" stroke-width="1.2"/>
      <rect x="5" y="15" width="12" height="4" fill="#1e293b"/>
      <rect x="19" y="18" width="1.5" height="2" fill="#22c55e"/>
      <rect x="21.5" y="17" width="1.5" height="3" fill="#22c55e"/>
      <rect x="24" y="16" width="1.5" height="4" fill="#22c55e"/>
    `);
  }
  if (t.includes('4331') || m.includes('4331')) {
    // Cisco 4331 Core Router 1RU Azul Marino
    return wrap(`
      <rect x="2" y="10" width="28" height="12" rx="1.5" fill="#1e3a5f" stroke="#3b82f6" stroke-width="1.2"/>
      <rect x="5" y="13" width="14" height="6" rx="0.5" fill="#0f172a"/>
      <rect x="6" y="14.5" width="2" height="3" fill="#38bdf8"/>
      <rect x="9" y="14.5" width="2" height="3" fill="#38bdf8"/>
      <rect x="12" y="14.5" width="2" height="3" fill="#38bdf8"/>
      <circle cx="24" cy="16" r="1.2" fill="#22c55e"/>
    `);
  }
  if (t.includes('router') || m.includes('router') || t.includes('2911') || m.includes('2911') || t.includes('1941') || t.includes('2811')) {
    // Cisco 2911 ISR Modular Chassis
    return wrap(`
      <rect x="2" y="8" width="28" height="16" rx="2" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
      <rect x="4" y="10" width="24" height="12" rx="1" fill="#475569"/>
      <rect x="6" y="13" width="12" height="6" fill="#0f172a"/>
      <rect x="7" y="14" width="2.5" height="2" fill="#f59e0b"/>
      <rect x="11" y="14" width="2.5" height="2" fill="#f59e0b"/>
      <rect x="7" y="16.5" width="2" height="1.5" fill="#22c55e"/>
      <rect x="10" y="16.5" width="2" height="1.5" fill="#22c55e"/>
      <circle cx="23" cy="15" r="1.2" fill="#22c55e"/>
      <circle cx="23" cy="18" r="1.2" fill="#38bdf8"/>
    `);
  }

  // 2.7 SWITCHES CISCO (Restaurados modelos detallados con matriz de puertos 24-Port y SFP)
  if (t.includes('3560') || m.includes('3560') || t.includes('multicapa') || m.includes('l3')) {
    // Switch Multicapa 3560 Chasis Plateado L3
    return wrap(`
      <rect x="2" y="11" width="28" height="10" rx="1.5" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2"/>
      <rect x="5" y="13" width="16" height="6" fill="#0f172a"/>
      <line x1="6" y1="16" x2="20" y2="16" stroke="#22c55e" stroke-width="0.8" stroke-dasharray="1 1"/>
      <rect x="22" y="13.5" width="3" height="4" fill="#06b6d4" stroke="#ffffff" stroke-width="0.5"/>
    `);
  }
  if (t.includes('switch') || m.includes('switch') || t.includes('2960') || m.includes('2960') || t.includes('conmutador')) {
    // Cisco Catalyst 2960-24TT Chasis con 24 Puertos y Uplinks
    return wrap(`
      <rect x="2" y="10" width="28" height="12" rx="1.5" fill="#1e293b" stroke="#0284c7" stroke-width="1.3"/>
      <rect x="1" y="9" width="2" height="14" rx="0.5" fill="#475569"/>
      <circle cx="2" cy="11" r="0.5" fill="#0f172a"/>
      <circle cx="2" cy="21" r="0.5" fill="#0f172a"/>
      <rect x="29" y="9" width="2" height="14" rx="0.5" fill="#475569"/>
      <circle cx="30" cy="11" r="0.5" fill="#0f172a"/>
      <circle cx="30" cy="21" r="0.5" fill="#0f172a"/>
      <rect x="5" y="12" width="16" height="7.5" rx="0.6" fill="#090d16" stroke="#334155" stroke-width="0.6"/>
      <line x1="8.2" y1="12" x2="8.2" y2="19.5" stroke="#1e293b" stroke-width="0.5"/>
      <line x1="11.4" y1="12" x2="11.4" y2="19.5" stroke="#1e293b" stroke-width="0.5"/>
      <line x1="14.6" y1="12" x2="14.6" y2="19.5" stroke="#1e293b" stroke-width="0.5"/>
      <line x1="17.8" y1="12" x2="17.8" y2="19.5" stroke="#1e293b" stroke-width="0.5"/>
      <line x1="5" y1="15.7" x2="21" y2="15.7" stroke="#1e293b" stroke-width="0.5"/>
      <rect x="23" y="12.5" width="2.5" height="3" fill="#0f172a" stroke="#475569" stroke-width="0.5"/>
      <rect x="26" y="12.5" width="2.5" height="3" fill="#0f172a" stroke="#475569" stroke-width="0.5"/>
      <circle cx="24.2" cy="17.5" r="0.7" fill="#22c55e"/>
      <circle cx="27.2" cy="17.5" r="0.7" fill="#22c55e"/>
    `);
  }

  // 2.8 SEGURIDAD Y FIREWALLS (Cisco ASA 5506-X y Meraki MX64)
  if (t.includes('meraki') || m.includes('meraki')) {
    return wrap(`
      <rect x="4" y="11" width="24" height="11" rx="3" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>
      <ellipse cx="16" cy="15" rx="4" ry="2" fill="#22c55e"/>
    `);
  }
  if (t.includes('firewall') || m.includes('firewall') || t.includes('asa') || m.includes('asa')) {
    return wrap(`
      <rect x="4" y="10" width="24" height="13" rx="2" fill="#1e3a5f" stroke="#0284c7" stroke-width="1.2"/>
      <rect x="6" y="13" width="10" height="4" fill="#0f172a"/>
      <circle cx="22" cy="15" r="1.5" fill="#38bdf8"/>
      <circle cx="25" cy="15" r="1.5" fill="#22c55e"/>
    `);
  }

  // 2.9 WAN E INFRAESTRUCTURA (WLC, AP, Router Inalámbrico, Gateway, Hub, Bridge, Torre, Nube)
  if (t.includes('wlc') || m.includes('wlc') || t.includes('controller') || m.includes('controller')) {
    return wrap(`
      <rect x="3" y="10" width="26" height="13" rx="1.5" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2"/>
      <rect x="4.5" y="11.5" width="23" height="10" rx="1" fill="#475569"/>
      <rect x="6" y="14" width="10" height="5" rx="1" fill="#0f172a"/>
      <rect x="7" y="15" width="2" height="3" fill="#38bdf8"/>
      <rect x="10" y="15" width="2" height="3" fill="#38bdf8"/>
      <rect x="13" y="15" width="2" height="3" fill="#38bdf8"/>
      <circle cx="24" cy="15" r="1.2" fill="#22c55e"/>
      <circle cx="21" cy="15" r="1.2" fill="#38bdf8"/>
    `);
  }
  if (t.includes('ap') || m.includes('ap') || t.includes('aironet') || m.includes('aironet') || t.includes('access point')) {
    return wrap(`
      <ellipse cx="16" cy="17" rx="12" ry="7" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
      <ellipse cx="16" cy="16" rx="6" ry="3.5" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1"/>
      <ellipse cx="16" cy="15.5" rx="2" ry="1.2" fill="#38bdf8"/>
    `);
  }
  if (t.includes('wireless') || m.includes('wireless') || t.includes('wifi') || m.includes('wifi')) {
    return wrap(`
      <line x1="8" y1="4" x2="8" y2="14" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="24" y1="4" x2="24" y2="14" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="4" y="13" width="24" height="11" rx="2" fill="#1e293b" stroke="#334155" stroke-width="1.2"/>
      <rect x="7" y="16" width="18" height="5" rx="1" fill="#0284c7"/>
      <circle cx="9" cy="18.5" r="0.8" fill="#22c55e"/>
      <circle cx="11.5" cy="18.5" r="0.8" fill="#22c55e"/>
      <circle cx="14" cy="18.5" r="0.8" fill="#22c55e"/>
      <circle cx="16.5" cy="18.5" r="0.8" fill="#22c55e"/>
    `);
  }
  if (t.includes('gateway') || m.includes('gateway')) {
    return wrap(`
      <line x1="12" y1="3" x2="12" y2="9" stroke="#334155" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="20" y1="3" x2="20" y2="9" stroke="#334155" stroke-width="1.5" stroke-linecap="round"/>
      <rect x="10" y="8" width="12" height="18" rx="3" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
      <circle cx="16" cy="15" r="1.5" fill="#22c55e"/>
      <line x1="13" y1="20" x2="19" y2="20" stroke="#94a3b8" stroke-width="1"/>
    `);
  }
  if (t.includes('hub') || m.includes('hub')) {
    return wrap(`
      <rect x="3" y="10" width="26" height="13" rx="1.5" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="5" y="12" width="22" height="1.5" rx="0.5" fill="#f59e0b"/>
      <circle cx="7" cy="17" r="1.5" fill="#ef4444"/>
      <rect x="11" y="15" width="2.5" height="3" fill="#0f172a" stroke="#cbd5e1" stroke-width="0.5"/>
      <rect x="15" y="15" width="2.5" height="3" fill="#0f172a" stroke="#cbd5e1" stroke-width="0.5"/>
      <rect x="19" y="15" width="2.5" height="3" fill="#0f172a" stroke="#cbd5e1" stroke-width="0.5"/>
      <rect x="23" y="15" width="2.5" height="3" fill="#0f172a" stroke="#cbd5e1" stroke-width="0.5"/>
    `);
  }
  if (t.includes('bridge') || m.includes('puente')) {
    return wrap(`
      <rect x="4" y="11" width="24" height="12" rx="2" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
      <rect x="8" y="14" width="4.5" height="4" fill="#0f172a" stroke="#94a3b8" stroke-width="0.6"/>
      <rect x="19.5" y="14" width="4.5" height="4" fill="#0f172a" stroke="#94a3b8" stroke-width="0.6"/>
      <circle cx="10" cy="13" r="0.8" fill="#22c55e"/>
      <circle cx="21" cy="13" r="0.8" fill="#22c55e"/>
    `);
  }
  if (t.includes('tower') || m.includes('tower') || t.includes('celular') || m.includes('celular')) {
    return wrap(`
      <line x1="8" y1="28" x2="16" y2="4" stroke="#64748b" stroke-width="1.5"/>
      <line x1="24" y1="28" x2="16" y2="4" stroke="#64748b" stroke-width="1.5"/>
      <line x1="10" y1="22" x2="22" y2="22" stroke="#64748b" stroke-width="1"/>
      <line x1="12" y1="15" x2="20" y2="15" stroke="#64748b" stroke-width="1"/>
      <line x1="14" y1="9" x2="18" y2="9" stroke="#64748b" stroke-width="1"/>
      <rect x="12" y="3" width="8" height="4" rx="0.5" fill="#ef4444"/>
    `);
  }
  if (t.includes('cloud') || m.includes('cloud') || t.includes('nube')) {
    return wrap(`
      <rect x="4" y="9" width="24" height="14" rx="2" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
      <path d="M11 18 C9 18 8 16.5 8 15 C8 13.5 9.5 12 11 12 C11.5 10 13.5 9 16 9 C18.5 9 20.5 10.5 21 12.5 C22.5 12.5 24 13.5 24 15 C24 16.5 22.5 18 21 18 Z" fill="#f8fafc"/>
    `);
  }

  // 2.10 SERVIDORES CON BADGES DISTINTIVOS SEGÚN LA HOJA 1
  if (t.includes('server') || m.includes('server') || t.includes('servidor') || m.includes('servidor')) {
    let badgeSvg = '';
    // Web (Red Globe)
    if (t.includes('web') || m.includes('web') || t.includes('http')) {
      badgeSvg = `<circle cx="22" cy="16" r="3.5" fill="#ef4444"/><circle cx="22" cy="16" r="2.5" stroke="#ffffff" stroke-width="0.7"/><line x1="19" y1="16" x2="25" y2="16" stroke="#ffffff" stroke-width="0.7"/><line x1="22" y1="13" x2="22" y2="19" stroke="#ffffff" stroke-width="0.7"/>`;
    }
    // DNS (Blue Hierarchy)
    else if (t.includes('dns') || m.includes('dns')) {
      badgeSvg = `<rect x="18" y="12" width="8" height="8" rx="1" fill="#0284c7"/><circle cx="22" cy="14" r="1" fill="#ffffff"/><circle cx="20" cy="18" r="0.8" fill="#ffffff"/><circle cx="24" cy="18" r="0.8" fill="#ffffff"/>`;
    }
    // DHCP (Text display badge)
    else if (t.includes('dhcp') || m.includes('dhcp')) {
      badgeSvg = `<rect x="17" y="13" width="10" height="6" rx="1" fill="#e2e8f0"/><text x="18" y="17.5" fill="#0f172a" font-size="4" font-weight="900" font-family="sans-serif">DHCP</text>`;
    }
    // Email (Envelope)
    else if (t.includes('mail') || m.includes('mail') || t.includes('correo')) {
      badgeSvg = `<rect x="18" y="13" width="8" height="6" rx="0.5" fill="#ffffff" stroke="#94a3b8" stroke-width="0.5"/><path d="M18 13 L22 16 L26 13" stroke="#0f172a" stroke-width="0.8"/>`;
    }
    // AAA (Shield)
    else if (t.includes('aaa') || m.includes('aaa') || t.includes('auth')) {
      badgeSvg = `<path d="M22 12 L26 13.5 C26 17 22 19.5 22 19.5 C22 19.5 18 17 18 13.5 Z" fill="#0284c7" stroke="#ffffff" stroke-width="0.6"/>`;
    }
    // Storage (Disk Matrix)
    else if (t.includes('storage') || m.includes('storage') || t.includes('ftp')) {
      badgeSvg = `<rect x="16" y="11" width="11" height="9" rx="1" fill="#0b0f19" stroke="#475569" stroke-width="0.5"/><line x1="16" y1="14" x2="27" y2="14" stroke="#475569" stroke-width="0.5"/><line x1="16" y1="17" x2="27" y2="17" stroke="#475569" stroke-width="0.5"/>`;
    }
    // Syslog
    else if (t.includes('syslog') || m.includes('syslog') || t.includes('log')) {
      badgeSvg = `<rect x="17" y="13" width="10" height="6" rx="1" fill="#cbd5e1"/><text x="18" y="17.5" fill="#0f172a" font-size="3.5" font-weight="bold" font-family="sans-serif">LOG</text>`;
    }
    // NTP (Clock)
    else if (t.includes('ntp') || m.includes('ntp') || t.includes('time')) {
      badgeSvg = `<circle cx="22" cy="16" r="3.5" fill="#ffffff" stroke="#475569" stroke-width="0.8"/><polyline points="22 14 22 16 24 16" stroke="#0f172a" stroke-width="0.8"/>`;
    }
    // IoT Server
    else if (t.includes('iot') || m.includes('iot')) {
      badgeSvg = `<rect x="18" y="12" width="8" height="8" rx="1" fill="#10b981"/><path d="M19 18 L22 15 L25 18" stroke="#ffffff" stroke-width="0.8"/>`;
    }
    // Generic Server / Tower
    else {
      badgeSvg = `<rect x="18" y="13" width="7" height="6" rx="0.5" fill="#0f172a"/><circle cx="20" cy="16" r="0.8" fill="#22c55e"/><circle cx="23" cy="16" r="0.8" fill="#38bdf8"/>`;
    }

    return wrap(`
      <rect x="2" y="10" width="28" height="12" rx="1.5" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
      <rect x="4" y="12" width="11" height="8" rx="0.5" fill="#0f172a" stroke="#334155" stroke-width="0.6"/>
      <line x1="5" y1="14" x2="14" y2="14" stroke="#475569" stroke-width="0.8" stroke-dasharray="1 1"/>
      <line x1="5" y1="16" x2="14" y2="16" stroke="#475569" stroke-width="0.8" stroke-dasharray="1 1"/>
      <line x1="5" y1="18" x2="14" y2="18" stroke="#475569" stroke-width="0.8" stroke-dasharray="1 1"/>
      <circle cx="5.5" cy="11.5" r="0.6" fill="#22c55e"/>
      ${badgeSvg}
    `);
  }

  // 2.11 DISPOSITIVOS FINALES (Smartphone, Tablet, Impresora, TV, Cámara)
  if (t.includes('smartphone') || m.includes('celular') || m.includes('movil') || m.includes('móvil')) {
    return wrap(`
      <rect x="9" y="4" width="14" height="24" rx="3" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>
      <rect x="10.5" y="6.5" width="11" height="19" rx="1" fill="#0284c7"/>
      <circle cx="16" cy="5.2" r="0.6" fill="#94a3b8"/>
    `);
  }
  if (t.includes('tablet')) {
    return wrap(`
      <rect x="6" y="5" width="20" height="22" rx="2.5" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>
      <rect x="8" y="7.5" width="16" height="17" rx="1" fill="#0284c7"/>
    `);
  }
  if (t.includes('printer') || m.includes('impresora')) {
    return wrap(`
      <rect x="4" y="11" width="24" height="14" rx="2" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
      <rect x="8" y="5" width="16" height="8" rx="1" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.8"/>
      <rect x="8" y="21" width="16" height="5" rx="0.5" fill="#f8fafc"/>
      <circle cx="24" cy="14" r="1" fill="#22c55e"/>
    `);
  }
  if (t.includes('tv')) {
    return wrap(`
      <rect x="3" y="6" width="26" height="16" rx="1.5" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>
      <rect x="5" y="8" width="22" height="12" fill="#0284c7"/>
      <path d="M11 25 L16 22 L21 25" stroke="#475569" stroke-width="1.5" stroke-linecap="round"/>
    `);
  }
  if (t.includes('camera') || t.includes('cctv')) {
    return wrap(`
      <circle cx="16" cy="14" r="8" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
      <circle cx="16" cy="14" r="4.5" fill="#0f172a" stroke="#0284c7" stroke-width="1"/>
      <circle cx="16" cy="14" r="2" fill="#38bdf8"/>
      <path d="M9 25 L16 22 L23 25" stroke="#475569" stroke-width="1.5"/>
    `);
  }

  // 2.13 CANALIZACIÓN & ELEMENTOS DE INFRAESTRUCTURA
  if (t === 'raceway_pvc' || t.includes('canaleta') || m.includes('canaleta')) {
    return wrap(`
      <rect x="2" y="10" width="28" height="12" rx="2" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="2" y1="16" x2="30" y2="16" stroke="#ea7600" stroke-width="1.2" stroke-dasharray="2 2"/>
      <circle cx="8" cy="16" r="2" fill="#38bdf8"/>
      <circle cx="16" cy="16" r="2" fill="#38bdf8"/>
      <circle cx="24" cy="16" r="2" fill="#38bdf8"/>
    `);
  }
  if (t === 'conduit_emt' || t.includes('conduit') || t.includes('tubo') || m.includes('conduit') || m.includes('tubo')) {
    return wrap(`
      <rect x="2" y="11" width="28" height="10" rx="4" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="10" y1="11" x2="10" y2="21" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="22" y1="11" x2="22" y2="21" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="3" y1="16" x2="29" y2="16" stroke="#94a3b8" stroke-width="1"/>
    `);
  }
  if (t === 'cable_tray' || t.includes('tray') || t.includes('bandeja') || m.includes('bandeja')) {
    return wrap(`
      <line x1="2" y1="10" x2="30" y2="10" stroke="#cbd5e1" stroke-width="2.5"/>
      <line x1="2" y1="22" x2="30" y2="22" stroke="#cbd5e1" stroke-width="2.5"/>
      <line x1="6" y1="10" x2="6" y2="22" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="12" y1="10" x2="12" y2="22" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="18" y1="10" x2="18" y2="22" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="24" y1="10" x2="24" y2="22" stroke="#94a3b8" stroke-width="1.5"/>
    `);
  }
  if (t === 'junction_box' || t.includes('caja') || m.includes('caja')) {
    return wrap(`
      <rect x="5" y="5" width="22" height="22" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="1.8"/>
      <circle cx="8" cy="8" r="1.5" fill="#94a3b8"/>
      <circle cx="24" cy="8" r="1.5" fill="#94a3b8"/>
      <circle cx="8" cy="24" r="1.5" fill="#94a3b8"/>
      <circle cx="24" cy="24" r="1.5" fill="#94a3b8"/>
      <rect x="11" y="11" width="10" height="10" rx="1.5" fill="#0f172a" stroke="#ea7600" stroke-width="1"/>
      <line x1="16" y1="5" x2="16" y2="11" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="16" y1="21" x2="16" y2="27" stroke="#38bdf8" stroke-width="1.5"/>
    `);
  }
  if (t === 'faceplate_rj45' || t.includes('roseta') || m.includes('roseta')) {
    return wrap(`
      <rect x="6" y="4" width="20" height="24" rx="2.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
      <rect x="10" y="8" width="12" height="6" rx="1" fill="#0f172a"/>
      <rect x="10" y="18" width="12" height="6" rx="1" fill="#0f172a"/>
      <path d="M12 11h8M12 21h8" stroke="#38bdf8" stroke-width="1"/>
    `);
  }
  if (t === 'wall_rack' || t.includes('gabinete') || m.includes('gabinete')) {
    return wrap(`
      <rect x="5" y="4" width="22" height="24" rx="2" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
      <rect x="8" y="7" width="16" height="18" rx="1" fill="#1e293b" stroke="#38bdf8" stroke-width="1" stroke-dasharray="1 1"/>
      <line x1="9" y1="11" x2="23" y2="11" stroke="#ea7600" stroke-width="1.5"/>
      <line x1="9" y1="16" x2="23" y2="16" stroke="#22c55e" stroke-width="1.5"/>
      <line x1="9" y1="21" x2="23" y2="21" stroke="#94a3b8" stroke-width="1.5"/>
    `);
  }

  // 2.14 WI-FI 6 ROUTERS REALES (Tenda TX2 Pro con 5 antenas, Mercusys MR70X con 4 antenas)
  if (t === 'tenda_tx2_pro' || m.includes('tenda')) {
    return wrap(`
      <path d="M4 10L4 2M10 9L8 2M16 8L16 2M22 9L24 2M28 10L28 2" stroke="#ea580c" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="4" y="16" width="24" height="10" rx="3" fill="#1c1917" stroke="#ea580c" stroke-width="1.5"/>
      <circle cx="9" cy="21" r="1.5" fill="#22c55e"/>
      <circle cx="14" cy="21" r="1.5" fill="#38bdf8"/>
      <circle cx="19" cy="21" r="1.5" fill="#38bdf8"/>
      <circle cx="24" cy="21" r="1.5" fill="#ea580c"/>
    `);
  }
  if (t === 'mercusys_mr70x' || m.includes('mercusys')) {
    return wrap(`
      <path d="M5 10L3 2M12 9L10 2M20 9L22 2M27 10L29 2" stroke="#e11d48" stroke-width="1.6" stroke-linecap="round"/>
      <polygon points="5 24 16 16 27 24 16 28" fill="#18181b" stroke="#e11d48" stroke-width="1.5"/>
      <circle cx="16" cy="21" r="1.5" fill="#e11d48"/>
    `);
  }


  // 1.11 CABLES ESPECIALES IOT & USB
  if (t === 'iot_custom' || t.includes('custom')) {
    return wrap(`
      <path d="M2 19 L10 19" stroke="#8b5cf6" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="10" y="11" width="12" height="14" rx="1.5" fill="#4c1d95" stroke="#a78bfa" stroke-width="1.2"/>
      <line x1="12" y1="14" x2="20" y2="14" stroke="#f59e0b" stroke-width="1.2"/>
      <line x1="12" y1="17" x2="20" y2="17" stroke="#10b981" stroke-width="1.2"/>
      <line x1="12" y1="20" x2="20" y2="20" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="22" y="13" width="5" height="10" rx="0.8" fill="#1e1b4b"/>
      <circle cx="24.5" cy="15.5" r="0.7" fill="#fbbf24"/>
      <circle cx="24.5" cy="18" r="0.7" fill="#34d399"/>
      <circle cx="24.5" cy="20.5" r="0.7" fill="#60a5fa"/>
    `);
  }
  if (t === 'cable_usb' || t.includes('usb')) {
    return wrap(`
      <path d="M2 19 L11 19" stroke="#0284c7" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="11" y="12" width="10" height="12" rx="1.5" fill="#0369a1" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="21" y="13" width="7" height="10" rx="0.5" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.8"/>
      <rect x="23" y="15" width="2" height="2" fill="#0f172a"/>
      <rect x="23" y="19" width="2" height="2" fill="#0f172a"/>
    `);
  }

  // REPETIDOR & SPLITTER COAXIAL
  if (t === 'coaxial_splitter' || t.includes('splitter')) {
    return wrap(`
      <polygon points="6,12 26,12 22,24 10,24" fill="#94a3b8" stroke="#cbd5e1" stroke-width="1.2"/>
      <rect x="14" y="6" width="4" height="6" fill="#64748b"/>
      <rect x="8" y="24" width="4" height="6" fill="#64748b"/>
      <rect x="20" y="24" width="4" height="6" fill="#64748b"/>
      <circle cx="16" cy="18" r="2.5" fill="#0284c7"/>
    `);
  }
  if (t === 'repeater_pt' || t.includes('repeater') || t.includes('repetidor')) {
    return wrap(`
      <rect x="4" y="10" width="24" height="12" rx="2" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
      <path d="M8 16 L12 12 L16 16 L20 12 L24 16" stroke="#22c55e" stroke-width="1.5" fill="none"/>
    `);
  }

  // SNIFFER ANALIZADOR
  if (t === 'sniffer_pt' || t.includes('sniffer')) {
    return wrap(`
      <rect x="3" y="8" width="26" height="16" rx="2" fill="#0f172a" stroke="#f59e0b" stroke-width="1.3"/>
      <rect x="6" y="11" width="14" height="10" rx="1" fill="#18181b"/>
      <path d="M7 16 L9 13 L11 18 L13 14 L15 17 L17 15 L19 16" stroke="#22c55e" stroke-width="1.2" fill="none"/>
      <circle cx="23" cy="13" r="1.5" fill="#f59e0b"/>
      <circle cx="23" cy="18" r="1.5" fill="#22c55e"/>
    `);
  }

  // VOIP ATA ADAPTER
  if (t === 'voip_ata' || t.includes('ata')) {
    return wrap(`
      <rect x="5" y="10" width="22" height="13" rx="2" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="8" y="14" width="4" height="5" fill="#0f172a" stroke="#64748b" stroke-width="0.8"/>
      <circle cx="17" cy="16.5" r="1.5" fill="#22c55e"/>
      <circle cx="21" cy="16.5" r="1.5" fill="#38bdf8"/>
    `);
  }

  // TELÉFONO ANALÓGICO
  if (t === 'analog_phone' || (t.includes('phone') && t.includes('analog'))) {
    return wrap(`
      <rect x="6" y="12" width="20" height="14" rx="2.5" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
      <circle cx="16" cy="18" r="4" fill="#0f172a" stroke="#94a3b8" stroke-width="0.8"/>
      <path d="M4 8 C4 6 28 6 28 8 L24 11 L8 11 Z" fill="#1e293b" stroke="#475569" stroke-width="1"/>
    `);
  }

  // SUITE IOT DOMÓTICA & CIUDAD
  if (t === 'iot_door' || (t.includes('door') && !t.includes('garage'))) {
    return wrap(`
      <rect x="7" y="4" width="18" height="24" rx="1.5" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="9" y="6" width="14" height="20" fill="#1e293b"/>
      <circle cx="20" cy="16" r="1.5" fill="#f59e0b"/>
      <line x1="20" y1="16" x2="22" y2="16" stroke="#f59e0b" stroke-width="1"/>
    `);
  }
  if (t === 'iot_garage' || t.includes('garage')) {
    return wrap(`
      <rect x="4" y="6" width="24" height="21" rx="1" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
      <line x1="6" y1="10" x2="26" y2="10" stroke="#94a3b8" stroke-width="1"/>
      <line x1="6" y1="14" x2="26" y2="14" stroke="#94a3b8" stroke-width="1"/>
      <line x1="6" y1="18" x2="26" y2="18" stroke="#94a3b8" stroke-width="1"/>
      <line x1="6" y1="22" x2="26" y2="22" stroke="#94a3b8" stroke-width="1"/>
      <circle cx="16" cy="8" r="1.2" fill="#22c55e"/>
    `);
  }
  if (t === 'iot_window' || t.includes('window')) {
    return wrap(`
      <rect x="5" y="6" width="22" height="20" rx="1" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="16" y1="6" x2="16" y2="26" stroke="#38bdf8" stroke-width="1.2"/>
      <line x1="5" y1="16" x2="27" y2="16" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="7" y="8" width="7" height="6" fill="#0284c7" opacity="0.6"/>
      <rect x="18" y="8" width="7" height="6" fill="#0284c7" opacity="0.6"/>
      <rect x="7" y="18" width="7" height="6" fill="#0284c7" opacity="0.6"/>
      <rect x="18" y="18" width="7" height="6" fill="#0284c7" opacity="0.6"/>
    `);
  }
  if (t === 'iot_valve' || t.includes('valve') || t.includes('sprinkler')) {
    return wrap(`
      <rect x="4" y="13" width="24" height="6" rx="1" fill="#475569" stroke="#94a3b8" stroke-width="1"/>
      <rect x="13" y="8" width="6" height="5" fill="#0284c7"/>
      <ellipse cx="16" cy="8" rx="7" ry="2.5" fill="#0284c7" stroke="#38bdf8" stroke-width="1"/>
      <circle cx="16" cy="16" r="2.2" fill="#22c55e"/>
    `);
  }
  if (t === 'iot_siren' || t.includes('siren')) {
    return wrap(`
      <polygon points="10,10 22,5 22,27 10,22" fill="#ef4444" stroke="#fca5a5" stroke-width="1.2"/>
      <rect x="5" y="12" width="5" height="8" rx="1" fill="#991b1b"/>
      <path d="M24 11 A6 6 0 0 1 24 21" stroke="#f59e0b" stroke-width="1.5" fill="none"/>
      <path d="M27 8 A10 10 0 0 1 27 24" stroke="#f59e0b" stroke-width="1.5" fill="none"/>
    `);
  }
  if (t === 'iot_battery' || t.includes('battery')) {
    return wrap(`
      <rect x="7" y="9" width="18" height="15" rx="2" fill="#1e293b" stroke="#10b981" stroke-width="1.3"/>
      <rect x="13" y="6" width="6" height="3" rx="0.5" fill="#10b981"/>
      <rect x="9" y="12" width="14" height="9" rx="1" fill="#064e3b"/>
      <rect x="10.5" y="13.5" width="8" height="6" fill="#10b981"/>
    `);
  }
  if (t === 'iot_solar' || t.includes('solar')) {
    return wrap(`
      <polygon points="4,22 8,10 24,10 28,22" fill="#0369a1" stroke="#38bdf8" stroke-width="1.2"/>
      <line x1="16" y1="10" x2="16" y2="22" stroke="#38bdf8" stroke-width="1"/>
      <line x1="6" y1="16" x2="26" y2="16" stroke="#38bdf8" stroke-width="1"/>
      <line x1="16" y1="22" x2="16" y2="27" stroke="#64748b" stroke-width="2"/>
    `);
  }
  if (t === 'iot_wind' || t.includes('wind')) {
    return wrap(`
      <line x1="16" y1="14" x2="16" y2="28" stroke="#94a3b8" stroke-width="2.5"/>
      <circle cx="16" cy="14" r="2.5" fill="#0284c7"/>
      <line x1="16" y1="14" x2="16" y2="4" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="16" y1="14" x2="7" y2="20" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="16" y1="14" x2="25" y2="20" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round"/>
    `);
  }
  if (t === 'iot_power_meter' || t.includes('power_meter')) {
    return wrap(`
      <circle cx="16" cy="16" r="11" fill="#1e293b" stroke="#f59e0b" stroke-width="1.3"/>
      <rect x="10" y="11" width="12" height="6" rx="1" fill="#0f172a" stroke="#475569" stroke-width="0.8"/>
      <text x="11.5" y="15.5" fill="#22c55e" font-size="4" font-weight="900" font-family="monospace">142</text>
      <line x1="16" y1="20" x2="21" y2="23" stroke="#ef4444" stroke-width="1.2" stroke-linecap="round"/>
    `);
  }
  if (t === 'iot_traffic_light' || t.includes('traffic_light')) {
    return wrap(`
      <rect x="10" y="4" width="12" height="24" rx="3" fill="#18181b" stroke="#475569" stroke-width="1.2"/>
      <circle cx="16" cy="8.5" r="2.5" fill="#ef4444"/>
      <circle cx="16" cy="16" r="2.5" fill="#f59e0b"/>
      <circle cx="16" cy="23.5" r="2.5" fill="#22c55e"/>
    `);
  }
  if (t === 'iot_street_lamp' || t.includes('street_lamp')) {
    return wrap(`
      <path d="M12 28 L12 9 C12 5 21 5 21 8" stroke="#64748b" stroke-width="2" fill="none"/>
      <polygon points="18,8 24,8 22,12 20,12" fill="#eab308" stroke="#ca8a04" stroke-width="0.8"/>
      <ellipse cx="21" cy="14" rx="4" ry="1.5" fill="#fef08a" opacity="0.6"/>
    `);
  }
  if (t === 'iot_rfid' || t.includes('rfid')) {
    return wrap(`
      <rect x="6" y="8" width="20" height="16" rx="2" fill="#312e81" stroke="#8b5cf6" stroke-width="1.2"/>
      <circle cx="16" cy="16" r="3" fill="#4338ca"/>
      <path d="M12 12 A6 6 0 0 1 20 12" stroke="#c4b5fd" stroke-width="1" fill="none"/>
      <path d="M10 10 A9 9 0 0 1 22 10" stroke="#c4b5fd" stroke-width="1" fill="none"/>
    `);
  }
  if (t === 'iot_mcu' || t.includes('mcu')) {
    return wrap(`
      <rect x="4" y="6" width="24" height="20" rx="2" fill="#065f46" stroke="#34d399" stroke-width="1.2"/>
      <rect x="10" y="11" width="12" height="10" rx="1" fill="#0f172a" stroke="#10b981" stroke-width="0.8"/>
      <line x1="6" y1="8" x2="6" y2="24" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="1 1.5"/>
      <line x1="26" y1="8" x2="26" y2="24" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="1 1.5"/>
      <rect x="5" y="13" width="3" height="4" fill="#cbd5e1"/>
    `);
  }
  if (t === 'iot_sbc' || t.includes('sbc')) {
    return wrap(`
      <rect x="4" y="6" width="24" height="20" rx="2" fill="#881337" stroke="#fb7185" stroke-width="1.2"/>
      <rect x="12" y="11" width="8" height="8" rx="1" fill="#18181b"/>
      <line x1="6" y1="8" x2="24" y2="8" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="1 1.2"/>
      <rect x="22" y="13" width="5" height="5" fill="#475569"/>
      <rect x="22" y="19" width="5" height="5" fill="#0284c7"/>
    `);
  }
  if (t === 'iot_motion' || t.includes('motion')) {
    return wrap(`
      <rect x="6" y="6" width="20" height="20" rx="3" fill="#1e293b" stroke="#f97316" stroke-width="1.2"/>
      <circle cx="16" cy="16" r="6" fill="#fdba74" opacity="0.3"/>
      <circle cx="16" cy="16" r="3.5" fill="#f97316"/>
    `);
  }
  if (t === 'iot_smoke' || t.includes('smoke')) {
    return wrap(`
      <circle cx="16" cy="16" r="11" fill="#1e293b" stroke="#ef4444" stroke-width="1.3"/>
      <circle cx="16" cy="16" r="6" fill="#7f1d1d" stroke="#f87171" stroke-width="0.8"/>
      <circle cx="16" cy="16" r="2" fill="#ef4444"/>
    `);
  }

  // 2.12 IOT SENSORS & ACTUATORS
  if (t.includes('lamp')) {
    return wrap(`
      <path d="M11 6 L21 6 L24 16 L8 16 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="1"/>
      <rect x="15" y="16" width="2" height="8" fill="#475569"/>
      <ellipse cx="16" cy="25" rx="6" ry="2" fill="#334155"/>
    `);
  }
  if (t.includes('fan')) {
    return wrap(`
      <circle cx="16" cy="16" r="3" fill="#0284c7"/>
      <path d="M16 13 C16 7 20 7 20 13 Z M19 16 C25 16 25 20 19 20 Z M16 19 C16 25 12 25 12 19 Z M13 16 C7 16 7 12 13 12 Z" fill="#64748b"/>
    `);
  }
  if (t.includes('thermostat')) {
    return wrap(`
      <rect x="6" y="6" width="20" height="20" rx="4" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>
      <circle cx="16" cy="16" r="6" fill="#0284c7"/>
      <text x="12" y="18" fill="#ffffff" font-size="6" font-weight="bold" font-family="sans-serif">22°</text>
    `);
  }

  // Fallback icon
  return wrap(`
    <rect x="5" y="8" width="22" height="16" rx="2" fill="#1e293b" stroke="${color}" stroke-width="1.3"/>
    <circle cx="16" cy="16" r="4" fill="${color}"/>
  `);
}

window.DEVICE_TYPES = DEVICE_TYPES;
window.CABLE_TYPES = CABLE_TYPES;
window.getCableSpec = getCableSpec;
window.getDeviceDidacticInfo = getDeviceDidacticInfo;
window.getDeviceVectorSVG = getDeviceVectorSVG;
window.CISCO_MODULES = CISCO_MODULES;

// Aliases for lowercase access
if (typeof DEVICE_TYPES !== 'undefined') {
  DEVICE_TYPES['tenda_tx2_pro'] = DEVICE_TYPES.TENDA_TX2_PRO;
  DEVICE_TYPES['mercusys_mr70x'] = DEVICE_TYPES.MERCUSYS_MR70X;
  DEVICE_TYPES['raceway_pvc'] = DEVICE_TYPES.RACEWAY_PVC;
  DEVICE_TYPES['conduit_emt'] = DEVICE_TYPES.CONDUIT_EMT;
  DEVICE_TYPES['cable_tray'] = DEVICE_TYPES.CABLE_TRAY;
  DEVICE_TYPES['junction_box'] = DEVICE_TYPES.JUNCTION_BOX;
  DEVICE_TYPES['faceplate_rj45'] = DEVICE_TYPES.FACEPLATE_RJ45;
  // WALL_RACK removed as addable device

  // Lowercase aliases for new devices
  const newAliases = [
    'router_2901', 'router_1841', 'router_829', 'router_cgr1240', 'router_pt_empty',
    'switch_ie2000', 'switch_pt_empty', 'repeater_pt', 'bridge_pt', 'coaxial_splitter',
    'wlc_2504', 'lap_pt', 'ap_pt_a', 'ap_pt_n', 'cell_tower', 'co_server',
    'firewall_asa_5505', 'meraki_mx64', 'cloud_empty',
    'sniffer_pt', 'voip_ata', 'analog_phone', 'server_pt', 'meraki_server',
    'iot_fan', 'iot_door', 'iot_garage', 'iot_lamp', 'iot_motion', 'iot_smoke',
    'iot_thermostat', 'iot_window', 'iot_valve', 'iot_siren', 'iot_battery',
    'iot_solar', 'iot_wind', 'iot_power_meter', 'iot_sprinkler', 'iot_street_lamp',
    'iot_traffic_light', 'iot_rfid', 'iot_mcu', 'iot_sbc'
  ];
  newAliases.forEach(k => {
    const upper = k.toUpperCase();
    if (DEVICE_TYPES[upper]) {
      DEVICE_TYPES[k] = DEVICE_TYPES[upper];
    }
  });

}
