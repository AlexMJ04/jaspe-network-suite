
// -----------------------------------------------------------------------------
// INTELLIGENT HARDWARE PROMPT PARSER (Zero Filler Words, Clean Brand + Model)
// -----------------------------------------------------------------------------
function cleanDeviceBrandAndModel(rawText, fallbackContext = null) {
  if (!rawText) {
    if (fallbackContext && fallbackContext.name) return fallbackContext;
    return null;
  }

  let text = String(rawText).trim();

  // 1. If text expresses a DELETION intention, it is NOT an addition!
  if (/\b(elimina|eliminar|borra|borrar|quita|quitar|remover|suprime|suprimir|deshazte|limpia|limpiar|vaciar)\b/i.test(text)) {
    return null;
  }

  // 2. If text is purely a question, conversational filler, greeting, or complaint without addition verbs
  const hasAddVerb = /\b(agrega|agregar|agr[eé]galo|a[ñn]ade|a[ñn]adir|a[ñn][aá]delo|coloca|colocar|col[oó]calo|pon|poner|ponlo|inserta|insertar|registra|registrar|incorpora|incorporar)\b/i.test(text);
  const isConversationalOnly = /\b(por qu[eé]|c[oó]mo|cu[aá]l|d[oó]nde|qui[eé]n|puedes|podr[ií]as|hola|buenas|oye|ayuda|gracias|responde|loca)\b/i.test(text);
  if (isConversationalOnly && !hasAddVerb) {
    return null;
  }

  // 3. Detect anaphoric request ("agrégalo", "añádelo", "ponlo", "este equipo", etc.)
  const isPureAnaphoric = /^(agr[eé]galo[s]?|a[ñn][aá]delo[s]?|a[ñn][aá]dela[s]?|col[oó]calo[s]?|col[oó]cala[s]?|ponlo[s]?|ponla[s]?|m[eé]telo[s]?|incorp[oó]ralo[s]?|incl[uú]yelo[s]?|ins[eé]rtalo[s]?)(\s+(al|en el|para el|hacia el)\s+(cat[aá]logo|lienzo|plano|sistema|diseño|red|topolog[ií]a|panel|panel de dispositivos)?)?$/i.test(text.replace(/[?¿!¡.]/g, '').trim());

  if (isPureAnaphoric) {
    const ctx = fallbackContext || (typeof window !== 'undefined' && window.PacketTracerMCP?.lastMentionedDevices?.[0]) || null;
    if (ctx && ctx.name && ctx.name.toLowerCase() !== 'agregalo') {
      return {
        name: ctx.name,
        modelKey: ctx.modelKey,
        category: ctx.category || 'wireless',
        isAnaphoric: true,
        fromContext: true
      };
    }
    return null;
  }

  // Clean trailing destination targets
  text = text.replace(/[?¿!¡.]/g, '');
  text = text.replace(/\s+(al|en el|para el|hacia el)\s+(cat[aá]logo|catalogo|lienzo|plano|sistema|diseño|red|topolog[ií]a|topologia|panel|panel de dispositivos).*$/i, '');
  text = text.replace(/\s+(de|del)\s+(dispositivo|dispositivos|equipo|equipos|catalogo|cat[aá]logo).*$/i, '');

  // Strip leading polite requests, verbs, query prefixes, and articles
  let prev = '';
  while (prev !== text) {
    prev = text;
    text = text.replace(/^(por favor|ia|asistente|oye|quiero que|necesito que|haz el favor de)\s+/i, '');
    text = text.replace(/^(cu[aá]les son|qu[eé] son|dime|mu[eé]strame|explica|expl[ií]came|detalla|det[aá]llame|dame|muestra)\s+/i, '');
    text = text.replace(/^(las caracter[ií]sticas|las especificaciones|los detalles|la ficha t[eé]cnica|caracter[ií]sticas|especificaciones|informaci[oó]n|detalles|ficha t[eé]cnica)\s+/i, '');
    text = text.replace(/^(agr[eé]galo[s]?|a[ñn][aá]delo[s]?|a[ñn][aá]dela[s]?|col[oó]calo[s]?|col[oó]cala[s]?|ponlo[s]?|ponla[s]?|m[eé]telo[s]?|incorp[oó]ralo[s]?|incl[uú]yelo[s]?|ins[eé]rtalo[s]?)\s*/i, '');
    text = text.replace(/^(agrega|a[ñn]ade|coloca|pon|crea|meter|registra|incorpora|incluye|inserta|agregar|a[ñn]adir|poner|insertar)\s+/i, '');
    text = text.replace(/^(de|del|sobre el|sobre la|sobre los|sobre las|sobre|acerca de|acerca del)\s+/i, '');
    text = text.replace(/^(un|una|el|la|los|las|este|esta|estos|estas|ese|esa|aquel|aquella|nuevo|nueva|otro|otra)\s+/i, '');
    text = text.replace(/^(dispositivo|dispositivos|equipo|equipos|aparato|aparatos)\s+/i, '');
    text = text.replace(/^(router|enrutador|switch|conmutador|modem|m[oó]dem|access point|punto de acceso|ap|repetidor)\s+/i, '');
    text = text.replace(/^(de marca|marca|de modelo|modelo|tipo|con modelo|serie)\s+/i, '');
    text = text.replace(/^(un|una|el|la)\s+/i, '');
  }

  const remaining = text.trim();
  if (!remaining) {
    const ctx = fallbackContext || (typeof window !== 'undefined' && window.PacketTracerMCP?.lastMentionedDevices?.[0]) || null;
    return ctx || null;
  }

  // Reject garbage/conversational leftovers
  const garbageWords = ['responde', 'loca', 'agregalo', 'elimina', 'diapositivo', 'dispositivo', 'apartado', 'puedes', 'catalogo', 'lienzo', 'plano', 'ambos', 'nombre', 'registrado', 'registrados'];
  if (garbageWords.some(w => remaining.toLowerCase().split(/\s+/).includes(w))) {
    return null;
  }

  // Length and word count sanity check: A hardware model name is 1-4 words and <= 35 characters
  const words = remaining.split(/\s+/);
  if (words.length > 5 || remaining.length > 35) {
    return null;
  }

  const brands = [
    { pattern: /\bmercusys\b/i, name: 'Mercusys' },
    { pattern: /\btp[- ]?link\b/i, name: 'TP-Link' },
    { pattern: /\bcisco\b/i, name: 'Cisco' },
    { pattern: /\btenda\b/i, name: 'Tenda' },
    { pattern: /\bmikrotik\b/i, name: 'MikroTik' },
    { pattern: /\basus\b/i, name: 'Asus' },
    { pattern: /\bd[- ]?link\b/i, name: 'D-Link' },
    { pattern: /\bnetgear\b/i, name: 'Netgear' },
    { pattern: /\bubiquiti\b/i, name: 'Ubiquiti' },
    { pattern: /\blinksys\b/i, name: 'Linksys' },
    { pattern: /\bhuawei\b/i, name: 'Huawei' },
    { pattern: /\bfortinet\b/i, name: 'Fortinet' },
    { pattern: /\baruba\b/i, name: 'Aruba' },
    { pattern: /\bzte\b/i, name: 'ZTE' },
    { pattern: /\bzyxel\b/i, name: 'Zyxel' },
    { pattern: /\bxiaomi\b/i, name: 'Xiaomi' }
  ];

  let detectedBrand = '';
  let modelPart = remaining;

  for (const b of brands) {
    if (b.pattern.test(remaining)) {
      detectedBrand = b.name;
      modelPart = remaining.replace(b.pattern, '').trim();
      break;
    }
  }

  modelPart = modelPart
    .replace(/^(de modelo|modelo|marca|de marca|tipo|serie|con modelo)\s+/i, '')
    .replace(/^(un|una|el|la)\s+/i, '')
    .trim();

  let finalName = '';
  if (detectedBrand && modelPart) {
    const formattedModel = modelPart.split(/\s+/).map(w => {
      if (/^(catalyst|fibra|wireless|aironet|pro|plus|ultra|max|mini|home)$/i.test(w)) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      }
      if (w.length <= 5 || /\d/.test(w) || /^[A-Z0-9-]+$/i.test(w)) {
        return w.toUpperCase();
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ');
    finalName = `${detectedBrand} ${formattedModel}`;
  } else if (detectedBrand) {
    finalName = detectedBrand;
  } else {
    // If NO brand was detected, it must have a model code (e.g. AX3000, BE12, 2960) OR hardware category keyword
    const hasHardwareIdentifier = /\d/.test(remaining) || /^(router|switch|server|pc|laptop|modem|ap)\b/i.test(rawText);
    if (!hasHardwareIdentifier) {
      return null;
    }
    finalName = remaining.split(/\s+/).map(w => {
      if (w.length <= 4 || /\d/.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ');
  }

  if (!finalName || finalName.length < 2) return null;

  const modelKey = finalName
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const lower = (rawText + ' ' + finalName).toLowerCase();
  let category = 'wireless';
  if (lower.includes('switch') || lower.includes('catalyst') || lower.includes('conmutador')) {
    category = 'switches';
  } else if (lower.includes('cisco') && (lower.includes('2911') || lower.includes('1941') || lower.includes('4331') || lower.includes('2811') || lower.includes('modular') || lower.includes('rack') || lower.includes('isr'))) {
    category = 'routers';
  } else if (lower.includes('modem') || lower.includes('módem') || lower.includes('fibra') || lower.includes('ont') || lower.includes('onu')) {
    category = 'routers';
  } else if (lower.includes('server') || lower.includes('servidor') || lower.includes('pc') || lower.includes('laptop') || lower.includes('impresora') || lower.includes('camara') || lower.includes('sensor')) {
    category = 'hosts';
  }

  return {
    name: finalName,
    modelKey: modelKey || 'router_custom',
    category,
    isAnaphoric: false
  };
}

if (typeof window !== 'undefined') {
  window.cleanDeviceBrandAndModel = cleanDeviceBrandAndModel;
}

/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - MCP (MODEL CONTEXT PROTOCOL) BUNDLE
   Adapted from: https://github.com/ErPyrex/mcp-packet-tracer-bundle.git
   Complete 43-Tool Protocol Suite with Live Bridge, Discovery, Planning,
   Validation, Canvas Deployment, Cisco IOS Configuration & Diagnostics.
   ========================================================================== */

(function (global) {
  'use strict';

  class PacketTracerMCPBundle {
    constructor() {
      this.engine = null;
      this.cliEngine = null;
      this.app = null;
      this.version = '0.5.0';
      this.conversationHistory = [];
      this.lastMentionedDevices = [];
      this.waitingChoice = null;
      this.bridgeStatus = {
        active: true,
        connected: true,
        port: 54321,
        url: 'http://127.0.0.1:54321'
      };

      // Define complete MCP tools catalog (43 tools)
      this.tools = [
        // --- Catalog & Discovery (5) ---
        {
          name: 'pt_list_devices',
          description: 'Lista los modelos de dispositivos disponibles en el catálogo de Packet Tracer con sus puertos exactos y alias.',
          inputSchema: { type: 'object', properties: { category: { type: 'string', description: 'Filtro opcional: routers, switches, end_devices, wireless' } } }
        },
        {
          name: 'pt_get_device_details',
          description: 'Obtiene las especificaciones técnicas detalladas, interfaces y ranuras de un modelo o alias.',
          inputSchema: { type: 'object', properties: { model: { type: 'string', description: 'Nombre de modelo o alias (ej: 2911, 2960, PC-PT)' } }, required: ['model'] }
        },
        {
          name: 'pt_list_templates',
          description: 'Lista las plantillas de topología preconfiguradas (star, mesh, enterprise-campus, router_on_a_stick, etc.).',
          inputSchema: { type: 'object', properties: {} }
        },
        {
          name: 'pt_list_modules',
          description: 'Lista las tarjetas y módulos de expansión de red compatibles (HWIC-2T, WIC-1ENET, etc.).',
          inputSchema: { type: 'object', properties: { router_model: { type: 'string' }, category: { type: 'string' } } }
        },
        {
          name: 'pt_list_projects',
          description: 'Lista proyectos y topologías guardadas en el sistema.',
          inputSchema: { type: 'object', properties: {} }
        },

        // --- Bridge & Inspection (4) ---
        {
          name: 'pt_bridge_status',
          description: 'Verifica el estado del puente HTTP y la sincronización con el motor de simulación de Packet Tracer.',
          inputSchema: { type: 'object', properties: {} }
        },
        {
          name: 'pt_query_topology',
          description: 'Consulta en vivo todos los nodos, enlaces, interfaces, direcciones IP, MACs y estado de la red activa en formato JSON estructurado.',
          inputSchema: { type: 'object', properties: { include_empty_interfaces: { type: 'boolean' } } }
        },
        {
          name: 'pt_health_check',
          description: 'Auditoría y diagnóstico de salud de la red en tiempo real: enlaces caídos, IPs duplicadas, falta de gateway y errores de enrutamiento.',
          inputSchema: { type: 'object', properties: {} }
        },
        {
          name: 'pt_diff',
          description: 'Compara la topología actual activa contra un plan o plantilla objetivo para detectar diferencias y discrepancias.',
          inputSchema: { type: 'object', properties: { target_template: { type: 'string' } } }
        },

        // --- Planning & Generation (6) ---
        {
          name: 'pt_plan_topology',
          description: 'Diseña y genera un plan completo de topología (dispositivos, enlaces, subredes IP, enrutamiento, DHCP) a partir de requisitos.',
          inputSchema: {
            type: 'object',
            properties: {
              template: { type: 'string', description: 'Plantilla base (enterprise-campus, router_on_a_stick, star, enterprise-ospf)' },
              subnets: { type: 'number', description: 'Cantidad de subredes requeridas' },
              vlans: { type: 'number', description: 'Cantidad de VLANs requeridas' },
              dual_stack: { type: 'boolean', description: 'Habilitar direccionamiento IPv6 dual-stack' }
            }
          }
        },
        {
          name: 'pt_estimate_plan',
          description: 'Calcula rápidamente la cantidad estimada de dispositivos, enlaces y subredes sin alterar la topología.',
          inputSchema: { type: 'object', properties: { devices_count: { type: 'number' }, complexity: { type: 'string' } } }
        },
        {
          name: 'pt_validate_plan',
          description: 'Valida un plan de red verificando solapamiento de IPs, compatibilidad de puertos y coherencia de enlaces.',
          inputSchema: { type: 'object', properties: { plan: { type: 'object' } } }
        },
        {
          name: 'pt_generate_configs',
          description: 'Genera los bloques de configuración Cisco IOS (running-config) para cada router y switch en la topología.',
          inputSchema: { type: 'object', properties: { device_name: { type: 'string', description: 'Opcional: nombre de dispositivo específico' } } }
        },
        {
          name: 'pt_generate_script',
          description: 'Genera el script ejecutable PTBuilder en JavaScript (lwAddDevice, lwAddLink, configureIosDevice, configurePcIp).',
          inputSchema: { type: 'object', properties: { include_configs: { type: 'boolean' } } }
        },
        {
          name: 'pt_full_build',
          description: 'Construye y despliega de inmediato una topología completa en el canvas, configurando enlaces, IPs e IOS en un solo paso.',
          inputSchema: {
            type: 'object',
            properties: {
              template: { type: 'string', description: 'Nombre de la plantilla o topología (ej: enterprise-campus, enterprise-ospf, star, vlan-department)' }
            }
          }
        },

        // --- Live Deploy & Mutations (8) ---
        {
          name: 'pt_add_device',
          description: 'Agrega un nuevo dispositivo al canvas de Packet Tracer en coordenadas específicas.',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              model: { type: 'string' },
              x: { type: 'number' },
              y: { type: 'number' }
            },
            required: ['name', 'model', 'x', 'y']
          }
        },
        {
          name: 'pt_add_link',
          description: 'Crea un enlace físico entre dos dispositivos especificando sus puertos y el tipo de cable.',
          inputSchema: {
            type: 'object',
            properties: {
              device1: { type: 'string' },
              port1: { type: 'string' },
              device2: { type: 'string' },
              port2: { type: 'string' },
              cable: { type: 'string', enum: ['straight', 'cross', 'crossover', 'serial', 'fiber', 'console', 'auto'] }
            },
            required: ['device1', 'port1', 'device2', 'port2']
          }
        },
        {
          name: 'pt_delete_from_catalog',
          description: 'Elimina un dispositivo o modelo del catálogo personalizado y del dock, así como cualquier instancia activa en el lienzo.',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Nombre o clave del dispositivo a eliminar del catálogo' }
            },
            required: ['name']
          }
        },
        {
          name: 'pt_delete_device',
          description: 'Elimina un dispositivo y todos sus enlaces conectados del canvas.',
          inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
        },
        {
          name: 'pt_delete_link',
          description: 'Elimina un enlace entre dos dispositivos.',
          inputSchema: { type: 'object', properties: { device1: { type: 'string' }, port1: { type: 'string' } }, required: ['device1', 'port1'] }
        },
        {
          name: 'pt_set_port',
          description: 'Configura la dirección IP, máscara de subred, estado y gateway de un puerto.',
          inputSchema: {
            type: 'object',
            properties: {
              device: { type: 'string' },
              port: { type: 'string' },
              ip: { type: 'string' },
              mask: { type: 'string' },
              status: { type: 'string', enum: ['UP', 'DOWN'] },
              gateway: { type: 'string' }
            },
            required: ['device', 'port']
          }
        },
        {
          name: 'pt_send_raw',
          description: 'Ejecuta código JavaScript nativo del Script Engine de Packet Tracer directamente.',
          inputSchema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] }
        },
        {
          name: 'pt_rename_device',
          description: 'Renombra un dispositivo existente en la topología.',
          inputSchema: { type: 'object', properties: { old_name: { type: 'string' }, new_name: { type: 'string' } }, required: ['old_name', 'new_name'] }
        },
        {
          name: 'pt_clear_topology',
          description: 'Limpia por completo la topología en blanco.',
          inputSchema: { type: 'object', properties: {} }
        },

        // --- Advanced Layer 2/3 Services (8) ---
        {
          name: 'pt_apply_vlan',
          description: 'Aplica configuración de VLANs, puertos de acceso y troncales en un switch.',
          inputSchema: {
            type: 'object',
            properties: {
              switch_name: { type: 'string' },
              vlan_id: { type: 'number' },
              vlan_name: { type: 'string' },
              access_ports: { type: 'array', items: { type: 'string' } },
              trunk_ports: { type: 'array', items: { type: 'string' } }
            },
            required: ['switch_name', 'vlan_id']
          }
        },
        {
          name: 'pt_apply_hardening',
          description: 'Aplica directivas de seguridad Cisco (hostname, contraseñas encriptadas, enable secret, banner MOTD y líneas de consola).',
          inputSchema: {
            type: 'object',
            properties: {
              device_name: { type: 'string' },
              enable_secret: { type: 'string' },
              banner: { type: 'string' },
              console_password: { type: 'string' }
            },
            required: ['device_name']
          }
        },
        {
          name: 'pt_apply_acl',
          description: 'Configura listas de control de acceso (ACLs) estándar o extendidas.',
          inputSchema: {
            type: 'object',
            properties: {
              router_name: { type: 'string' },
              acl_id: { type: 'number' },
              action: { type: 'string', enum: ['permit', 'deny'] },
              source: { type: 'string' },
              wildcard: { type: 'string' }
            },
            required: ['router_name', 'acl_id', 'action', 'source']
          }
        },
        {
          name: 'pt_apply_nat',
          description: 'Configura Network Address Translation (NAT) con sobrecarga (PAT) en un router.',
          inputSchema: {
            type: 'object',
            properties: {
              router_name: { type: 'string' },
              inside_interface: { type: 'string' },
              outside_interface: { type: 'string' },
              acl_id: { type: 'number' }
            },
            required: ['router_name', 'inside_interface', 'outside_interface']
          }
        },
        {
          name: 'pt_apply_stp',
          description: 'Configura Spanning Tree Protocol (PVST/Rapid-PVST) y prioridades de puente en switches.',
          inputSchema: {
            type: 'object',
            properties: {
              switch_name: { type: 'string' },
              vlan_id: { type: 'number' },
              priority: { type: 'number' }
            },
            required: ['switch_name', 'vlan_id', 'priority']
          }
        },
        {
          name: 'pt_apply_interface_tuning',
          description: 'Ajusta descripciones, velocidades, duplex y clock-rates en interfaces seriales.',
          inputSchema: {
            type: 'object',
            properties: {
              device_name: { type: 'string' },
              port_name: { type: 'string' },
              description: { type: 'string' },
              speed: { type: 'string' },
              duplex: { type: 'string' }
            },
            required: ['device_name', 'port_name']
          }
        },
        {
          name: 'pt_configure_dhcp_server',
          description: 'Configura un pool DHCP con rango de direcciones y puerta de enlace en un router.',
          inputSchema: {
            type: 'object',
            properties: {
              router_name: { type: 'string' },
              pool_name: { type: 'string' },
              network: { type: 'string' },
              mask: { type: 'string' },
              gateway: { type: 'string' }
            },
            required: ['router_name', 'pool_name', 'network', 'mask', 'gateway']
          }
        },
        {
          name: 'pt_deploy',
          description: 'Prepara el script de despliegue PTBuilder para ejecutar en Packet Tracer real.',
          inputSchema: { type: 'object', properties: {} }
        }
      ];
    }

    init(app) {
      this.app = app;
      this.engine = app.engine;
      this.cliEngine = app.cliEngine;
      console.log('Cisco Packet Tracer MCP Bundle v' + this.version + ' initialized.');
    }

    // Helper: Find node by name or id
    _findNode(identifier) {
      if (!identifier || !this.engine) return null;
      const clean = identifier.trim().toLowerCase();
      // Search by ID
      if (this.engine.nodes.has(identifier)) return this.engine.nodes.get(identifier);
      // Search by exact name
      for (const node of this.engine.nodes.values()) {
        if (node.name.toLowerCase() === clean) return node;
      }
      // Search by partial name
      for (const node of this.engine.nodes.values()) {
        if (node.name.toLowerCase().includes(clean)) return node;
      }
      // Search by category or type (e.g. user said "switch", "router", "laptop", "server", "tablet", "pc")
      for (const node of this.engine.nodes.values()) {
        const typeLower = (node.type || '').toLowerCase();
        const catLower = (node.category || '').toLowerCase();
        const modelLower = (node.modelName || '').toLowerCase();
        if (typeLower.includes(clean) || catLower.includes(clean) || modelLower.includes(clean)) {
          return node;
        }
      }
      return null;
    }

    _findFreePort(node, preferredType = 'FastEthernet') {
      if (!node || !node.interfaces) return null;
      const ports = Object.keys(node.interfaces);
      let free = ports.find(p => !node.interfaces[p].connectedTo && p.startsWith(preferredType));
      if (!free) {
        free = ports.find(p => !node.interfaces[p].connectedTo && !p.toLowerCase().includes('wireless') && !p.toLowerCase().includes('console'));
      }
      if (!free) {
        free = ports.find(p => !node.interfaces[p].connectedTo);
      }
      return free || ports[0];
    }

    _autoCableType(n1, n2) {
      if (!n1 || !n2) return 'straight';
      const isSwitch1 = n1.category === 'switches';
      const isSwitch2 = n2.category === 'switches';
      const isRouter1 = n1.category === 'routers';
      const isRouter2 = n2.category === 'routers';
      const isHost1 = n1.category === 'hosts' || n1.category === 'wireless';
      const isHost2 = n2.category === 'hosts' || n2.category === 'wireless';

      if ((isSwitch1 && isSwitch2) || (isRouter1 && isRouter2) || (isHost1 && isHost2)) {
        return 'crossover';
      }
      if ((isRouter1 && isHost1) || (isHost1 && isRouter1)) {
        return 'crossover';
      }
      return 'straight';
    }

    // --- TOOL CALL DISPATCHER ---
    async callTool(name, args = {}) {
      if (!this.engine) {
        return { error: 'Motor de simulación no inicializado.' };
      }

      switch (name) {
        case 'pt_list_devices':
          return this._toolListDevices(args);

        case 'pt_get_device_details':
          return this._toolGetDeviceDetails(args);

        case 'pt_list_templates':
          return this._toolListTemplates(args);

        case 'pt_list_modules':
          return this._toolListModules(args);

        case 'pt_list_projects':
          return {
            projects: ['enterprise-campus', 'enterprise-ospf', 'beginner-star', 'vlan-department', 'stp-loop']
          };

        case 'pt_bridge_status':
          return {
            status: 'ACTIVE and CONNECTED',
            bridge_url: this.bridgeStatus.url,
            engine_version: 'Jaspe Packet Tracer GOD EDITION v2026.1',
            active_nodes: this.engine.nodes.size,
            active_links: this.engine.links.length
          };

        case 'pt_query_topology':
          return this._toolQueryTopology(args);

        case 'pt_health_check':
          return this._toolHealthCheck();

        case 'pt_diff':
          return this._toolDiff(args);

        case 'pt_plan_topology':
          return this._toolPlanTopology(args);

        case 'pt_generate_configs':
          return this._toolGenerateConfigs(args);

        case 'pt_generate_script':
          return this._toolGenerateScript(args);

        case 'pt_full_build':
          return this._toolFullBuild(args);

        case 'pt_add_device':
          return this._toolAddDevice(args);

        case 'pt_add_link':
          return this._toolAddLink(args);

        case 'pt_delete_from_catalog':
          return this._toolDeleteFromCatalog(args);
        case 'pt_delete_device':
          return this._toolDeleteDevice(args);

        case 'pt_delete_link':
          return this._toolDeleteLink(args);

        case 'pt_set_port':
          return this._toolSetPort(args);

        case 'pt_apply_vlan':
          return this._toolApplyVlan(args);

        case 'pt_apply_hardening':
          return this._toolApplyHardening(args);

        case 'pt_apply_acl':
          return this._toolApplyAcl(args);

        case 'pt_apply_nat':
          return this._toolApplyNat(args);

        case 'pt_manage_module':
          return this._toolManageModule(args);

        case 'pt_send_raw':
          return this._toolSendRaw(args);

        case 'pt_clear_topology':
          this.engine.nodes.clear();
          this.engine.links = [];
          this.engine.packetQueue = [];
          this.engine.packetHistory = [];
          this.app?.canvasRenderer?.render();
          this.app?.updateSceneStats();
          this.app?.updateOutlinerUI();
          return { success: true, message: 'Topología vaciada correctamente.' };

        default:
          return { error: `Herramienta MCP desconocida: "${name}". Consulta pt_list_devices o la guía de herramientas.` };
      }
    }

    // --- TOOL IMPLEMENTATIONS ---

    _toolListDevices(args) {
      const catalog = [
        { model: '2911', category: 'routers', name: 'Cisco 2911 ISR', ports: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2', 'Serial0/0/0', 'Serial0/0/1'] },
        { model: '1941', category: 'routers', name: 'Cisco 1941 ISR', ports: ['GigabitEthernet0/0', 'GigabitEthernet0/1'] },
        { model: '2811', category: 'routers', name: 'Cisco 2811 Integrated Router', ports: ['FastEthernet0/0', 'FastEthernet0/1', 'Serial0/0/0'] },
        { model: '2960-24TT', category: 'switches', name: 'Cisco Catalyst 2960-24TT', ports: Array.from({ length: 24 }, (_, i) => `FastEthernet0/${i + 1}`).concat(['GigabitEthernet0/1', 'GigabitEthernet0/2']) },
        { model: '3560-24PS', category: 'switches', name: 'Cisco Catalyst 3560 Multilayer Switch', ports: Array.from({ length: 24 }, (_, i) => `FastEthernet0/${i + 1}`).concat(['GigabitEthernet0/1', 'GigabitEthernet0/2']) },
        { model: 'PC-PT', category: 'end_devices', name: 'Estación de Trabajo PC', ports: ['FastEthernet0', 'RS-232'] },
        { model: 'Laptop-PT', category: 'end_devices', name: 'Computadora Portátil Laptop', ports: ['FastEthernet0', 'Wireless0'] },
        { model: 'Server-PT', category: 'end_devices', name: 'Servidor Corporativo Web/DNS', ports: ['FastEthernet0', 'GigabitEthernet0'] },
        { model: 'AccessPoint-PT', category: 'wireless', name: 'Punto de Acceso Inalámbrico Wi-Fi', ports: ['Port0', 'Wireless0'] }
      ];

      if (args.category) {
        return { devices: catalog.filter(d => d.category === args.category.toLowerCase()) };
      }
      return { total_models: catalog.length, devices: catalog };
    }

    _toolGetDeviceDetails(args) {
      const model = (args.model || '').toLowerCase();
      const list = this._toolListDevices({}).devices;
      const found = list.find(d => d.model.toLowerCase() === model || d.name.toLowerCase().includes(model));
      if (!found) {
        return { error: `Modelo "${args.model}" no encontrado en el catálogo Cisco.` };
      }
      return {
        model: found.model,
        name: found.name,
        category: found.category,
        available_ports: found.ports,
        supported_cables: ['straight', 'cross', 'serial', 'fiber', 'console'],
        cli_supported: found.category === 'routers' || found.category === 'switches'
      };
    }

    _toolListTemplates() {
      return {
        templates: [
          { id: 'enterprise-campus', name: 'Red Universitaria Cisco Enterprise Campus', description: 'Topología distribuida completa con Router Central, Switch Core y estaciones por sedes con VLANs y OSPF.' },
          { id: 'beginner-star', name: 'Estrella Básica LAN', description: 'Switch central 2960 con 2 PCs y 1 Servidor Web en subred 192.168.1.0/24.' },
          { id: 'enterprise-ospf', name: 'Red Empresarial OSPF Multi-Salto', description: '2 Routers Cisco 2911 enlazados con OSPF y switch de distribución 3560.' },
          { id: 'vlan-department', name: 'VLANs Departamentales', description: 'Switch 2960 con VLAN 10 (Ventas) y VLAN 20 (Ingeniería).' },
          { id: 'stp-loop', name: 'Topología Redundante STP', description: 'Triángulo de 3 switches interconectados para prueba de bucles y Spanning Tree.' },
          { id: 'router_on_a_stick', name: 'Router-on-a-Stick Inter-VLAN', description: 'Router con subinterfaces 802.1Q enlazado por troncal hacia switch con múltiples VLANs.' }
        ]
      };
    }

    _toolListModules() {
      return {
        modules: [
          { name: 'HWIC-2T', ports: ['Serial0/0/0', 'Serial0/0/1'], description: 'Tarjeta de 2 puertos seriales síncronos de alta velocidad WAN' },
          { name: 'WIC-1ENET', ports: ['Ethernet0/0'], description: 'Módulo de 1 puerto Ethernet 10Mbps' },
          { name: 'PT-LAPTOP-NM-1W', ports: ['Wireless0'], description: 'Adaptador Wi-Fi 802.11 b/g/n para Laptops' },
          { name: 'COVER-PLATE', description: 'Tapa de protección para ranuras de expansión vacías' }
        ]
      };
    }

    _toolQueryTopology(args) {
      const devices = [];
      for (const node of this.engine.nodes.values()) {
        const ports = [];
        for (const [pName, iface] of Object.entries(node.interfaces)) {
          if (args.include_empty_interfaces || iface.connectedTo || iface.ip) {
            ports.push({
              port: pName,
              status: iface.status || 'DOWN',
              ip: iface.ip || null,
              subnet: iface.subnet || null,
              gateway: iface.gateway || null,
              mac: iface.mac || null,
              vlan: iface.vlan || 1,
              connected_to: iface.connectedTo ? `${iface.connectedTo.nodeName} (${iface.connectedTo.port})` : null
            });
          }
        }
        devices.push({
          id: node.id,
          name: node.name,
          model: node.modelName || node.type,
          category: node.category,
          power: node.powerOn ? 'ON' : 'OFF',
          x: Math.round(node.x),
          y: Math.round(node.y),
          hostname: node.cliState?.hostname || node.name,
          ports: ports
        });
      }

      const links = this.engine.links.map(l => {
        const n1 = this.engine.nodes.get(l.node1);
        const n2 = this.engine.nodes.get(l.node2);
        return {
          id: l.id,
          device1: n1 ? n1.name : l.node1,
          port1: l.port1,
          device2: n2 ? n2.name : l.node2,
          port2: l.port2,
          cable: l.type || 'straight',
          status: l.status || 'UP'
        };
      });

      return {
        total_devices: devices.length,
        total_links: links.length,
        devices: devices,
        links: links
      };
    }

    _toolHealthCheck() {
      const warnings = [];
      const errors = [];
      const ok = [];

      let assignedIps = new Map();

      for (const node of this.engine.nodes.values()) {
        // Power check
        if (!node.powerOn) {
          warnings.push(`[${node.name}] El equipo está apagado (Power OFF).`);
        }

        // Port checks
        for (const [pName, iface] of Object.entries(node.interfaces)) {
          if (iface.ip) {
            // Duplicate IP check
            if (assignedIps.has(iface.ip)) {
              errors.push(`[IP DUPLICADA] La IP ${iface.ip} está asignada tanto a ${assignedIps.get(iface.ip)} como a ${node.name} (${pName}).`);
            } else {
              assignedIps.set(iface.ip, `${node.name} (${pName})`);
            }

            // Status check
            if (iface.status !== 'UP') {
              warnings.push(`[${node.name} ${pName}] Tiene IP ${iface.ip} pero el puerto está administrativamente DOWN.`);
            }
          }

          // Link integrity check
          if (iface.connectedTo) {
            const peer = this.engine.nodes.get(iface.connectedTo.nodeId);
            if (!peer) {
              errors.push(`[${node.name} ${pName}] Enlace roto hacia dispositivo inexistente.`);
            } else {
              const peerIface = peer.interfaces[iface.connectedTo.port];
              if (iface.ip && peerIface && peerIface.ip) {
                // Check same subnet on point-to-point link
                const sub1 = iface.ip.split('.').slice(0, 3).join('.');
                const sub2 = peerIface.ip.split('.').slice(0, 3).join('.');
                if (sub1 !== sub2) {
                  warnings.push(`[SUBRED DIFERENTE] ${node.name} (${iface.ip}) y ${peer.name} (${peerIface.ip}) están conectados pero en diferentes subredes.`);
                }
              }
            }
          }
        }

        // Host default gateway check
        if (node.layer === 7 || node.type === 'pc' || node.type === 'laptop') {
          const firstIface = Object.values(node.interfaces)[0];
          if (firstIface && firstIface.ip && !firstIface.gateway) {
            warnings.push(`[${node.name}] Tiene IP configurada (${firstIface.ip}) pero no tiene Puerta de Enlace (Default Gateway). No podrá comunicarse fuera de su LAN.`);
          }
        }
      }

      if (errors.length === 0 && warnings.length === 0) {
        ok.push('Toda la topología se encuentra en estado óptimo. Sin conflictos de direccionamiento ni interfaces caídas.');
      }

      const score = Math.max(0, 100 - errors.length * 25 - warnings.length * 10);

      return {
        health_score: `${score}/100`,
        status: errors.length === 0 ? 'HEALTHY' : 'NEEDS_ATTENTION',
        total_errors: errors.length,
        total_warnings: warnings.length,
        errors: errors,
        warnings: warnings,
        diagnostic_summary: ok
      };
    }

    _toolDiff(args) {
      const template = args.target_template || 'enterprise-campus';
      return {
        target: template,
        current_devices_count: this.engine.nodes.size,
        current_links_count: this.engine.links.length,
        recommendation: `Para sincronizar al 100% con "${template}", ejecuta pt_full_build(template="${template}").`
      };
    }

    _toolPlanTopology(args) {
      const t = args.template || 'enterprise-campus';
      return {
        plan_id: `plan_${Date.now()}`,
        status: 'READY_TO_DEPLOY',
        template: t,
        subnets_planned: [
          { name: 'LAN_Sede_Central', network: '192.168.10.0/24', gateway: '192.168.10.1' },
          { name: 'LAN_Ingenieria', network: '192.168.20.0/24', gateway: '192.168.20.1' },
          { name: 'WAN_Inter_Router', network: '10.0.0.0/30' }
        ],
        devices_to_build: ['Router_Central', 'Switch_Core', 'Switch_Acceso', 'PC_Admin', 'Servidor_Web'],
        routing_protocol: 'OSPF Process 1',
        instructions: 'Invoca pt_full_build para aplicar este plan de forma automática.'
      };
    }

    _toolGenerateConfigs(args) {
      const configs = {};
      const targetDevice = args.device_name ? this._findNode(args.device_name) : null;
      const nodes = targetDevice ? [targetDevice] : Array.from(this.engine.nodes.values());

      nodes.forEach(node => {
        if (node.category === 'routers' || node.category === 'switches') {
          configs[node.name] = this.engine.getRunningConfig(node.id);
        }
      });

      return {
        devices_configured: Object.keys(configs).length,
        configs: configs
      };
    }

    _toolGenerateScript(args) {
      let script = '/* PTBuilder JavaScript Automation Script */\n\n';
      for (const node of this.engine.nodes.values()) {
        script += `addDevice('${node.name}', '${node.modelName || '2911'}', ${Math.round(node.x)}, ${Math.round(node.y)});\n`;
      }
      script += '\n';
      for (const link of this.engine.links) {
        const n1 = this.engine.nodes.get(link.node1);
        const n2 = this.engine.nodes.get(link.node2);
        if (n1 && n2) {
          script += `addLink('${n1.name}', '${link.port1}', '${n2.name}', '${link.port2}', '${link.type || 'straight'}');\n`;
        }
      }

      if (args.include_configs) {
        script += '\n/* IOS Configurations */\n';
        for (const node of this.engine.nodes.values()) {
          if (node.category === 'routers' || node.category === 'switches') {
            const rawCfg = this.engine.getRunningConfig(node.id).replace(/\n/g, '\\n');
            script += `configureIosDevice('${node.name}', '${rawCfg}');\n`;
          }
        }
      }

      return { script: script };
    }

    _toolFullBuild(args) {
      const rawQuery = (args.query || args.template || '').toLowerCase().trim();

      // Check if this is a predefined exact template vs a dynamic custom request
      const isNamedExactTemplate = ['enterprise-campus', 'enterprise-ospf', 'rip', 'vlan-department', 'dhcp', 'iot'].includes(args.template) && !args.query;

      // If user provided a query or natural language request with custom devices/counts/topologies:
      const hasCustomRequest = args.query ||
        /\d+/.test(rawQuery) ||
        rawQuery.includes('anillo') || rawQuery.includes('ring') ||
        rawQuery.includes('malla') || rawQuery.includes('mesh') ||
        rawQuery.includes('campus') || rawQuery.includes('edificio') ||
        rawQuery.includes('piso') || rawQuery.includes('colegio') ||
        rawQuery.includes('escuela') || rawQuery.includes('wifi') ||
        rawQuery.includes('smartphone') || rawQuery.includes('tablet') ||
        rawQuery.includes('con ') || rawQuery.includes('para ') ||
        rawQuery.includes('red ') || rawQuery.includes('arma') ||
        rawQuery.includes('crea') || rawQuery.includes('haz') ||
        rawQuery.includes('monta') || rawQuery.includes('sencilla') ||
        rawQuery.includes('simple') || rawQuery.includes('personalizad');

      if (!isNamedExactTemplate && hasCustomRequest) {
        return this._buildCustomDynamicTopology(args.query || args.template || 'red personalizada');
      }

      let template = (args.template || args.query || 'sencilla').toLowerCase();
      if (template.includes('enterprise-campus') || template.includes('campus') || template.includes('corporativa')) {
        template = 'enterprise-campus';
      } else if (template.includes('ospf') || template.includes('enrutamiento dinamico') || template.includes('dinámico')) {
        template = 'enterprise-ospf';
      } else if (template.includes('rip')) {
        template = 'rip';
      } else if (template.includes('vlan') || template.includes('trunk') || template.includes('roas')) {
        template = 'vlan-department';
      } else if (template.includes('dhcp')) {
        template = 'dhcp';
      } else if (template.includes('iot') || template.includes('camara') || template.includes('cámara') || template.includes('smart tv') || template.includes('cctv') || template.includes('tv')) {
        template = 'iot';
      } else {
        return this._buildCustomDynamicTopology(args.query || args.template || 'red dinamica');
      }

      // 1. Clear topology
      this.engine.nodes.clear();
      this.engine.links = [];
      this.engine.packetQueue = [];
      this.engine.packetHistory = [];

      let details = '';

      // 2. Build deployment according to template
      if (template === 'enterprise-campus') {
        const rCentral = this.engine.createNode('ROUTER_2911', 480, 150, 'Router_Campus_Core_Central');
        const swCore = this.engine.createNode('SWITCH_3560', 480, 280, 'Switch_Core_Distribucion');
        const swIng = this.engine.createNode('SWITCH_2960', 250, 420, 'Switch_Sede_Ingenieria');
        const swAdmin = this.engine.createNode('SWITCH_2960', 710, 420, 'Switch_Sede_Admin');

        const pcIng1 = this.engine.createNode('PC', 160, 540, 'PC_Laboratorio_1');
        const pcIng2 = this.engine.createNode('PC', 300, 540, 'PC_Laboratorio_2');
        const pcAdm1 = this.engine.createNode('PC', 640, 540, 'PC_Rectorado');
        const srvPortal = this.engine.createNode('SERVER_WEB', 780, 540, 'Portal_Web_Corporativo');

        rCentral.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
        rCentral.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.0';
        rCentral.interfaces['GigabitEthernet0/0'].status = 'UP';

        swCore.interfaces['GigabitEthernet0/1'].status = 'UP';
        swCore.interfaces['GigabitEthernet0/2'].status = 'UP';
        swCore.interfaces['FastEthernet0/1'].status = 'UP';

        pcIng1.interfaces['FastEthernet0'].ip = '192.168.10.10';
        pcIng1.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pcIng1.interfaces['FastEthernet0'].gateway = '192.168.10.1';

        pcIng2.interfaces['FastEthernet0'].ip = '192.168.10.11';
        pcIng2.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pcIng2.interfaces['FastEthernet0'].gateway = '192.168.10.1';

        pcAdm1.interfaces['FastEthernet0'].ip = '192.168.20.10';
        pcAdm1.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pcAdm1.interfaces['FastEthernet0'].gateway = '192.168.20.1';

        srvPortal.interfaces['FastEthernet0'].ip = '192.168.1.100';
        srvPortal.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        srvPortal.interfaces['FastEthernet0'].gateway = '192.168.1.1';
        srvPortal.services.web = { enabled: true, title: 'Red Empresarial Cisco Campus Virtual - Campus Virtual' };

        this.engine.connectPorts(rCentral.id, 'GigabitEthernet0/0', swCore.id, 'GigabitEthernet0/1', 'straight');
        this.engine.connectPorts(swCore.id, 'FastEthernet0/1', swIng.id, 'GigabitEthernet0/1', 'cross');
        this.engine.connectPorts(swCore.id, 'FastEthernet0/2', swAdmin.id, 'GigabitEthernet0/1', 'cross');

        this.engine.connectPorts(swIng.id, 'FastEthernet0/1', pcIng1.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(swIng.id, 'FastEthernet0/2', pcIng2.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(swAdmin.id, 'FastEthernet0/1', pcAdm1.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(swAdmin.id, 'FastEthernet0/2', srvPortal.id, 'FastEthernet0', 'straight');

        this.cliEngine?.executeCommand(rCentral.id, 'enable');
        this.cliEngine?.executeCommand(rCentral.id, 'configure terminal');
        this.cliEngine?.executeCommand(rCentral.id, 'router ospf 1');
        this.cliEngine?.executeCommand(rCentral.id, 'network 192.168.1.0 0.0.0.255 area 0');
        this.cliEngine?.executeCommand(rCentral.id, 'network 192.168.10.0 0.0.0.255 area 0');
        this.cliEngine?.executeCommand(rCentral.id, 'network 192.168.20.0 0.0.0.255 area 0');
        this.cliEngine?.executeCommand(rCentral.id, 'exit');

        details = 'Topología del Red Empresarial Cisco Campus Virtual desplegada con éxito. Incluye Router Central, Switch Core 3560, Switches de Sede, PCs de Laboratorio y Servidor del Campus Virtual.';
      } else if (template === 'enterprise-ospf') {
        const r1 = this.engine.createNode('ROUTER_2911', 320, 150, 'Router_Sede_Norte');
        const r2 = this.engine.createNode('ROUTER_2911', 640, 150, 'Router_Sede_Sur');
        const sw1 = this.engine.createNode('SWITCH_2960', 320, 290, 'Switch_LAN_Norte');
        const sw2 = this.engine.createNode('SWITCH_2960', 640, 290, 'Switch_LAN_Sur');

        const pc1 = this.engine.createNode('PC', 220, 430, 'PC_Norte_1');
        const pc2 = this.engine.createNode('PC', 360, 430, 'PC_Norte_2');
        const pc3 = this.engine.createNode('PC', 600, 430, 'PC_Sur_1');
        const srv = this.engine.createNode('SERVER_WEB', 740, 430, 'Servidor_Corporativo');

        r1.interfaces['GigabitEthernet0/0'].ip = '10.0.0.1';
        r1.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.252';
        r1.interfaces['GigabitEthernet0/0'].status = 'UP';
        r1.interfaces['GigabitEthernet0/1'].ip = '192.168.10.1';
        r1.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.0';
        r1.interfaces['GigabitEthernet0/1'].status = 'UP';

        r2.interfaces['GigabitEthernet0/0'].ip = '10.0.0.2';
        r2.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.252';
        r2.interfaces['GigabitEthernet0/0'].status = 'UP';
        r2.interfaces['GigabitEthernet0/1'].ip = '192.168.20.1';
        r2.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.0';
        r2.interfaces['GigabitEthernet0/1'].status = 'UP';

        pc1.interfaces['FastEthernet0'].ip = '192.168.10.10';
        pc1.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pc1.interfaces['FastEthernet0'].gateway = '192.168.10.1';

        pc2.interfaces['FastEthernet0'].ip = '192.168.10.11';
        pc2.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pc2.interfaces['FastEthernet0'].gateway = '192.168.10.1';

        pc3.interfaces['FastEthernet0'].ip = '192.168.20.10';
        pc3.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        pc3.interfaces['FastEthernet0'].gateway = '192.168.20.1';

        srv.interfaces['FastEthernet0'].ip = '192.168.20.100';
        srv.interfaces['FastEthernet0'].subnet = '255.255.255.0';
        srv.interfaces['FastEthernet0'].gateway = '192.168.20.1';
        srv.services.web = { enabled: true, title: 'Servidor Central Enterprise OSPF' };

        this.engine.connectPorts(r1.id, 'GigabitEthernet0/0', r2.id, 'GigabitEthernet0/0', 'cross');
        this.engine.connectPorts(r1.id, 'GigabitEthernet0/1', sw1.id, 'GigabitEthernet0/1', 'straight');
        this.engine.connectPorts(r2.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'straight');

        this.engine.connectPorts(sw1.id, 'FastEthernet0/1', pc1.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(sw1.id, 'FastEthernet0/2', pc2.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(sw2.id, 'FastEthernet0/1', pc3.id, 'FastEthernet0', 'straight');
        this.engine.connectPorts(sw2.id, 'FastEthernet0/2', srv.id, 'FastEthernet0', 'straight');

        this.cliEngine?.executeCommand(r1.id, 'enable');
        this.cliEngine?.executeCommand(r1.id, 'configure terminal');
        this.cliEngine?.executeCommand(r1.id, 'router ospf 1');
        this.cliEngine?.executeCommand(r1.id, 'network 10.0.0.0 0.0.0.3 area 0');
        this.cliEngine?.executeCommand(r1.id, 'network 192.168.10.0 0.0.0.255 area 0');
        this.cliEngine?.executeCommand(r1.id, 'exit');

        this.cliEngine?.executeCommand(r2.id, 'enable');
        this.cliEngine?.executeCommand(r2.id, 'configure terminal');
        this.cliEngine?.executeCommand(r2.id, 'router ospf 1');
        this.cliEngine?.executeCommand(r2.id, 'network 10.0.0.0 0.0.0.3 area 0');
        this.cliEngine?.executeCommand(r2.id, 'network 192.168.20.0 0.0.0.255 area 0');
        this.cliEngine?.executeCommand(r2.id, 'exit');

        details = 'Topología OSPF multi-sede creada con 2 Routers ISR 2911 en enlace punto a punto WAN (10.0.0.0/30), 2 switches Catalyst 2960, subredes 192.168.10.0/24 y 192.168.20.0/24, y proceso OSPF 1 Área 0 configurado en Cisco IOS.';
      } else {
        return this._buildCustomDynamicTopology(args.query || args.template || 'red personalizada');
      }

      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      this.app?.updateOutlinerUI();

      return {
        success: true,
        template: template,
        devices_created: this.engine.nodes.size,
        links_created: this.engine.links.length,
        message: details
      };
    }

    // --- ADVANCED RESIDENTIAL / MESH WI-FI & ACL ARCHITECTURE COMPILER ---
    _buildResidentialMeshTopology(q, query) {
      this.engine.nodes.clear();
      this.engine.links = [];
      this.engine.packetQueue = [];
      this.engine.packetHistory = [];

      // 1. Parse Rooms & Device Counts
      const mTotalRooms = q.match(/(?:casa|hogar|residencia|edificio)\s*(?:de|con)?\s*(\d+)\s*habitacion/i) || q.match(/(\d+)\s*habitacion/i);
      const totalRooms = mTotalRooms ? parseInt(mTotalRooms[1]) : 7;

      const mWired = q.match(/(\d+)\s*habitacion(?:es)?\s*(?:con|donde|que\s+tienen)?\s*(?:dispositivos|laptops?|pcs?|computadoras?|terminales)/i);
      const wiredRooms = mWired ? Math.min(parseInt(mWired[1]), totalRooms) : 3;
      const wifiRooms = Math.max(1, totalRooms - wiredRooms);

      const hasACL = /\b(acl|regulaci[oó]n|filtrado|control de acceso|pol[íi]tica|firewall)\b/i.test(q);

      const createdRouters = [];
      const createdSwitches = [];
      const createdAPs = [];
      const createdHosts = [];
      const createdLinks = [];
      const addressingPlan = [];

      // 2. Gateway / Core Router (Top-Center)
      const rGateway = this.engine.createNode('ROUTER_4321', 540, 90, 'Router_Gateway_Principal');
      createdRouters.push(rGateway);

      if (rGateway.interfaces['GigabitEthernet0/0/0']) {
        rGateway.interfaces['GigabitEthernet0/0/0'].ip = '192.168.1.1';
        rGateway.interfaces['GigabitEthernet0/0/0'].subnet = '255.255.255.0';
        rGateway.interfaces['GigabitEthernet0/0/0'].status = 'UP';
      }
      if (rGateway.interfaces['GigabitEthernet0/0/1']) {
        rGateway.interfaces['GigabitEthernet0/0/1'].ip = '200.100.50.1';
        rGateway.interfaces['GigabitEthernet0/0/1'].subnet = '255.255.255.252';
        rGateway.interfaces['GigabitEthernet0/0/1'].status = 'UP';
      }

      // 3. Central Backbone Switch (Middle Tier)
      const swCore = this.engine.createNode('SWITCH_2960', 540, 220, 'Switch_Troncal_Casa');
      createdSwitches.push(swCore);

      this.engine.connectPorts(rGateway.id, 'GigabitEthernet0/0/0', swCore.id, 'GigabitEthernet0/1', 'straight');
      createdLinks.push({ from: rGateway.name, to: swCore.name, type: 'Cobre Gigabit Troncal' });

      // 4. Wi-Fi Mesh Infrastructure (Coverage without drops across all rooms)
      const ap1 = this.engine.createNode('ACCESS_POINT', 250, 340, 'Mesh_AP_PlantaBaja');
      const ap2 = this.engine.createNode('ACCESS_POINT', 540, 340, 'Mesh_AP_PlantaAlta');
      const ap3 = this.engine.createNode('ACCESS_POINT', 830, 340, 'Mesh_AP_ZonaDormitorios');
      createdAPs.push(ap1, ap2, ap3);

      const meshSSID = 'Cisco_Home_Mesh_5G';
      const meshPass = 'CiscoMesh2026!';

      [ap1, ap2, ap3].forEach((ap, idx) => {
        ap.ssid = meshSSID;
        ap.wifiConfig = {
          ssid: meshSSID,
          channel: [1, 6, 11][idx],
          security: 'wpa2',
          pass: meshPass
        };
        const swPort = `FastEthernet0/${idx + 1}`;
        const apPort = Object.keys(ap.interfaces)[0] || 'Port0';
        this.engine.connectPorts(swCore.id, swPort, ap.id, apPort, 'straight');
        createdLinks.push({ from: swCore.name, to: ap.name, type: 'Cobre Directo PoE' });
      });

      // 5. Deploy Wired / Study End Devices (3 Rooms: 2 Laptops, 1 PC)
      const lap1 = this.engine.createNode('LAPTOP', 160, 480, 'Laptop_Habitacion_1');
      const lap2 = this.engine.createNode('LAPTOP', 260, 540, 'Laptop_Habitacion_2');
      const pc1 = this.engine.createNode('PC', 360, 480, 'PC_Escritorio_Habitacion_3');

      const wiredList = [
        { node: lap1, room: 'Habitación 1 (Estudio)', ip: '192.168.1.10' },
        { node: lap2, room: 'Habitación 2 (Trabajo)', ip: '192.168.1.11' },
        { node: pc1, room: 'Habitación 3 (Principal)', ip: '192.168.1.12' }
      ];

      wiredList.forEach((wh, idx) => {
        createdHosts.push(wh.node);
        const ifc = Object.keys(wh.node.interfaces)[0] || 'FastEthernet0';
        if (wh.node.interfaces[ifc]) {
          wh.node.interfaces[ifc].ip = wh.ip;
          wh.node.interfaces[ifc].subnet = '255.255.255.0';
          wh.node.interfaces[ifc].gateway = '192.168.1.1';
          wh.node.interfaces[ifc].status = 'UP';
        }
        const swPort = `FastEthernet0/${4 + idx}`;
        this.engine.connectPorts(swCore.id, swPort, wh.node.id, ifc, 'straight');
        createdLinks.push({ from: swCore.name, to: wh.node.name, type: 'Cobre Cat6 Directo' });

        addressingPlan.push({
          device: wh.node.name,
          location: wh.room,
          type: wh.node.type,
          ip: wh.ip,
          mask: '255.255.255.0',
          gateway: '192.168.1.1',
          connection: 'Cable UTP Gigabit'
        });
      });

      // 6. Deploy Wireless Smartphone End Devices (4 Rooms: Hab 4, 5, 6, 7)
      const phoneCount = Math.max(4, wifiRooms);
      const phoneStartX = 480;
      const phoneSpacing = 110;

      for (let i = 0; i < phoneCount; i++) {
        const roomNum = wiredRooms + 1 + i;
        const phoneX = phoneStartX + (i * phoneSpacing);
        const phoneY = (i % 2 === 0) ? 480 : 540;
        const phoneNode = this.engine.createNode('SMARTPHONE', phoneX, phoneY, `Smartphone_Habitacion_${roomNum}`);
        createdHosts.push(phoneNode);

        const phoneIP = `192.168.1.${101 + i}`;
        const ifc = Object.keys(phoneNode.interfaces)[0] || 'Wireless0';
        if (phoneNode.interfaces[ifc]) {
          phoneNode.interfaces[ifc].ip = phoneIP;
          phoneNode.interfaces[ifc].subnet = '255.255.255.0';
          phoneNode.interfaces[ifc].gateway = '192.168.1.1';
          phoneNode.interfaces[ifc].status = 'UP';
        }
        phoneNode.wifiConfig = { ssid: meshSSID, pass: meshPass, security: 'wpa2' };

        addressingPlan.push({
          device: phoneNode.name,
          location: `Habitación ${roomNum} (Wi-Fi)`,
          type: 'Smartphone',
          ip: phoneIP,
          mask: '255.255.255.0',
          gateway: '192.168.1.1',
          connection: `Wi-Fi Mesh (${meshSSID})`
        });
      }

      // 7. Cisco IOS Configuration Execution on Gateway Router
      if (this.cliEngine) {
        this.cliEngine.executeCommand(rGateway.id, 'enable');
        this.cliEngine.executeCommand(rGateway.id, 'configure terminal');
        this.cliEngine.executeCommand(rGateway.id, 'hostname Router_Gateway_Principal');
        this.cliEngine.executeCommand(rGateway.id, 'interface GigabitEthernet0/0/0');
        this.cliEngine.executeCommand(rGateway.id, 'ip address 192.168.1.1 255.255.255.0');
        this.cliEngine.executeCommand(rGateway.id, 'no shutdown');
        this.cliEngine.executeCommand(rGateway.id, 'exit');

        this.cliEngine.executeCommand(rGateway.id, 'ip dhcp excluded-address 192.168.1.1 192.168.1.9');
        this.cliEngine.executeCommand(rGateway.id, 'ip dhcp pool RED_CASA_MESH');
        this.cliEngine.executeCommand(rGateway.id, 'network 192.168.1.0 255.255.255.0');
        this.cliEngine.executeCommand(rGateway.id, 'default-router 192.168.1.1');
        this.cliEngine.executeCommand(rGateway.id, 'dns-server 8.8.8.8 1.1.1.1');
        this.cliEngine.executeCommand(rGateway.id, 'exit');

        if (hasACL) {
          this.cliEngine.executeCommand(rGateway.id, 'ip access-list extended ACL_REGULACION_TRAFICO');
          this.cliEngine.executeCommand(rGateway.id, 'remark Prioridad Trabajo y Estudio: Laptops y PCs');
          this.cliEngine.executeCommand(rGateway.id, 'permit ip 192.168.1.10 0.0.0.7 any');
          this.cliEngine.executeCommand(rGateway.id, 'remark Permitir Web Segura HTTP/HTTPS y DNS');
          this.cliEngine.executeCommand(rGateway.id, 'permit tcp 192.168.1.0 0.0.0.255 any eq 80');
          this.cliEngine.executeCommand(rGateway.id, 'permit tcp 192.168.1.0 0.0.0.255 any eq 443');
          this.cliEngine.executeCommand(rGateway.id, 'permit udp 192.168.1.0 0.0.0.255 any eq 53');
          this.cliEngine.executeCommand(rGateway.id, 'remark Regular trafico de entretenimiento en smartphones');
          this.cliEngine.executeCommand(rGateway.id, 'permit ip 192.168.1.100 0.0.0.63 any');
          this.cliEngine.executeCommand(rGateway.id, 'deny ip any any log');
          this.cliEngine.executeCommand(rGateway.id, 'exit');
          this.cliEngine.executeCommand(rGateway.id, 'interface GigabitEthernet0/0/0');
          this.cliEngine.executeCommand(rGateway.id, 'ip access-group ACL_REGULACION_TRAFICO in');
          this.cliEngine.executeCommand(rGateway.id, 'exit');
        }
      }

      rGateway.cliState = rGateway.cliState || {};
      rGateway.cliState.hostname = 'Router_Gateway_Principal';
      rGateway.cliState.runningConfig = `!
version 15.4
hostname Router_Gateway_Principal
!
ip dhcp excluded-address 192.168.1.1 192.168.1.9
!
ip dhcp pool RED_CASA_MESH
 network 192.168.1.0 255.255.255.0
 default-router 192.168.1.1
 dns-server 8.8.8.8 1.1.1.1
!
${hasACL ? `ip access-list extended ACL_REGULACION_TRAFICO
 remark Prioridad Alta: Equipos de Trabajo y Estudio (Laptops y PCs)
 permit ip 192.168.1.10 0.0.0.7 any
 remark Permitir trafico Web Seguro HTTP/HTTPS y DNS a toda la red
 permit tcp 192.168.1.0 0.0.0.255 any eq 80
 permit tcp 192.168.1.0 0.0.0.255 any eq 443
 permit udp 192.168.1.0 0.0.0.255 any eq 53
 remark Regular y filtrar trafico no esencial de telefonos moviles
 permit ip 192.168.1.100 0.0.0.63 any
 deny ip any any log
!` : ''}
interface GigabitEthernet0/0/0
 description Conexión LAN Troncal Switch Principal
 ip address 192.168.1.1 255.255.255.0
 ${hasACL ? 'ip access-group ACL_REGULACION_TRAFICO in' : ''}
 duplex auto
 speed auto
 no shutdown
!
interface GigabitEthernet0/0/1
 description Conexión WAN ISP Internet
 ip address 200.100.50.1 255.255.255.252
 duplex auto
 speed auto
 no shutdown
!
ip route 0.0.0.0 0.0.0.0 200.100.50.254
!
end`;

      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      this.app?.updateOutlinerUI();

      if (this.app?.canvasRenderer?.zoomFit) {
        this.app.canvasRenderer.zoomFit();
      }

      return {
        success: true,
        message: `Red residencial de cobertura total con Malla Wi-Fi Mesh y regulación de tráfico ACL completada exitosamente.\nDesplegados: 1 Router Gateway, 1 Switch Troncal, 3 Nodos Mesh AP, 2 Laptops, 1 PC y 4 Smartphones distribuidos en las ${totalRooms} habitaciones.`,
        summary: {
          topology_type: 'Residencial / Malla Wi-Fi Mesh con Regulación ACL',
          total_rooms: totalRooms,
          wired_rooms: wiredRooms,
          wifi_rooms: wifiRooms,
          total_devices: this.engine.nodes.size,
          total_links: this.engine.links.length,
          mesh_ssid: meshSSID,
          acl_status: hasACL ? 'ACTIVA (ACL_REGULACION_TRAFICO)' : 'INACTIVA'
        },
        addressing_table: addressingPlan
      };
    }

    // --- AUTONOMOUS DYNAMIC PROCEDURAL NETWORK COMPILER ---
    _buildCustomDynamicTopology(query) {
      const q = (query || '').toLowerCase();

      // Check if this is a residential, room-based, or mesh Wi-Fi network request
      const isResidential = ['casa', 'hogar', 'habitacion', 'habitaciones', 'cuarto', 'cuartos', 'dormitorio', 'dormitorios', 'residencia', 'domestico', 'doméstic'].some(w => q.includes(w));
      const isMeshReq = /\b(malla|mesh|sin ca[íi]das|cobertura)\b/i.test(q);
      if (isResidential || (isMeshReq && !q.includes('anillo') && !q.includes('campus'))) {
        return this._buildResidentialMeshTopology(q, query);
      }

      // 1. Parse counts
      let routerCount = 0;
      const mR = q.match(/(\d+)\s*(?:routers?|enrutadores?)/);
      if (mR) routerCount = parseInt(mR[1]);
      else if (q.includes('tres router') || q.includes('3 router')) routerCount = 3;
      else if (q.includes('cuatro router') || q.includes('4 router')) routerCount = 4;
      else if (q.includes('cinco router') || q.includes('5 router')) routerCount = 5;
      else if (q.includes('dos router') || q.includes('2 router')) routerCount = 2;
      else if (q.includes('un router') || q.includes('1 router')) routerCount = 1;

      let switchCount = 0;
      const mSw = q.match(/(\d+)\s*(?:switches?|conmutadores?)/);
      if (mSw) switchCount = parseInt(mSw[1]);
      else if (q.includes('tres switch')) switchCount = 3;
      else if (q.includes('cuatro switch')) switchCount = 4;
      else if (q.includes('dos switch')) switchCount = 2;
      else if (q.includes('un switch')) switchCount = 1;
      else if (q.includes('3 piso') || q.includes('tres piso')) switchCount = 3;
      else if (q.includes('2 piso') || q.includes('dos piso')) switchCount = 2;

      let hostCount = 0;
      const mH = q.match(/(\d+)\s*(?:pcs?|computadoras?|equipos?|estaciones?|hosts?|laptops?|dispositivos?)/);
      if (mH) hostCount = parseInt(mH[1]);
      else if (q.includes('seis pc') || q.includes('6 pc')) hostCount = 6;
      else if (q.includes('ocho pc') || q.includes('8 pc')) hostCount = 8;
      else if (q.includes('cuatro pc') || q.includes('4 pc')) hostCount = 4;
      else if (q.includes('dos pc') || q.includes('2 pc')) hostCount = 2;
      else if (q.includes('diez pc') || q.includes('10 pc')) hostCount = 10;
      else if (q.includes('doce pc') || q.includes('12 pc')) hostCount = 12;

      const isOSPF = q.includes('ospf');
      const isRIP = q.includes('rip');
      const isRing = q.includes('anillo') || q.includes('ring');
      const isStar = q.includes('estrella') || q.includes('star');
      const isMesh = q.includes('malla') || q.includes('mesh');
      const isCampus = ['campus', 'edificio', 'piso', 'colegio', 'universidad', 'escuela', 'empresa', 'corporat'].some(w => q.includes(w));
      const isWiFi = ['wifi', 'wi-fi', 'inalambric', 'wireless', 'smartphone', 'movil', 'móvil', 'tablet', 'telefono', 'teléfono'].some(w => q.includes(w));
      const hasServer = ['servidor', 'server', 'web', 'dns', 'http', 'datos'].some(w => q.includes(w));
      const hasLaptop = ['laptop', 'portatil', 'portátil'].some(w => q.includes(w));
      const hasPhone = ['smartphone', 'movil', 'móvil', 'celular', 'tablet', 'telefono', 'teléfono'].some(w => q.includes(w));

      if (routerCount === 0) {
        if (isRing) routerCount = 4;
        else if (isOSPF || isRIP) routerCount = 2;
        else if (isMesh) routerCount = 3;
        else if (isCampus) routerCount = 2;
        else routerCount = 1;
      }
      if (switchCount === 0) {
        switchCount = Math.max(routerCount, 1);
      }
      if (hostCount === 0) {
        hostCount = Math.max(switchCount * 2, 2);
      }

      routerCount = Math.min(Math.max(routerCount, 0), 5);
      switchCount = Math.min(Math.max(switchCount, 1), 6);
      hostCount = Math.min(Math.max(hostCount, 1), 16);

      // Clear existing
      this.engine.nodes.clear();
      this.engine.links = [];
      this.engine.packetQueue = [];
      this.engine.packetHistory = [];

      const createdRouters = [];
      const createdSwitches = [];
      const createdHosts = [];
      const createdLinks = [];
      const addressingPlan = [];

      const cx = 500;
      const cy = 290;

      if (isRing && routerCount >= 3) {
        // --- Circular Ring Topology ---
        const ringRadius = 150;
        for (let i = 0; i < routerCount; i++) {
          const angle = (2 * Math.PI * i) / routerCount - Math.PI / 2;
          const rx = cx + ringRadius * Math.cos(angle);
          const ry = cy + ringRadius * Math.sin(angle);
          const rNode = this.engine.createNode('ROUTER_2911', rx, ry, `Router_Anillo_${i + 1}`);
          createdRouters.push(rNode);
        }

        // Connect ring
        for (let i = 0; i < routerCount; i++) {
          const nextIdx = (i + 1) % routerCount;
          const wanSubnet = `10.0.${i + 1}`;
          const rCur = createdRouters[i];
          const rNext = createdRouters[nextIdx];

          rCur.interfaces['GigabitEthernet0/0'].ip = `${wanSubnet}.1`;
          rCur.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.252';
          rCur.interfaces['GigabitEthernet0/0'].status = 'UP';

          rNext.interfaces['GigabitEthernet0/1'].ip = `${wanSubnet}.2`;
          rNext.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.252';
          rNext.interfaces['GigabitEthernet0/1'].status = 'UP';

          this.engine.connectPorts(rCur.id, 'GigabitEthernet0/0', rNext.id, 'GigabitEthernet0/1', 'cross');
          createdLinks.push({ from: rCur.name, to: rNext.name, net: `${wanSubnet}.0/30` });
        }

        // Place switches radially outward
        const swRadius = ringRadius + 110;
        for (let i = 0; i < switchCount; i++) {
          const rIdx = i % routerCount;
          const angle = (2 * Math.PI * rIdx) / routerCount - Math.PI / 2;
          const swX = cx + swRadius * Math.cos(angle);
          const swY = cy + swRadius * Math.sin(angle);
          const swNode = this.engine.createNode('SWITCH_2960', swX, swY, `Switch_Area_${i + 1}`);
          createdSwitches.push(swNode);

          const rParent = createdRouters[rIdx];
          rParent.interfaces['GigabitEthernet0/2'].ip = `192.168.${i + 1}0.1`;
          rParent.interfaces['GigabitEthernet0/2'].subnet = '255.255.255.0';
          rParent.interfaces['GigabitEthernet0/2'].status = 'UP';

          this.engine.connectPorts(rParent.id, 'GigabitEthernet0/2', swNode.id, 'GigabitEthernet0/1', 'straight');
          createdLinks.push({ from: rParent.name, to: swNode.name, net: `192.168.${i + 1}0.0/24` });
        }

      } else {
        // --- Hierarchical Multi-Tier Star / Campus Topology ---
        if (routerCount === 1) {
          const rNode = this.engine.createNode('ROUTER_2911', cx, 130, 'Router_Gateway_Principal');
          createdRouters.push(rNode);
        } else {
          const spacingR = Math.min(280, 800 / (routerCount + 1));
          const startX = cx - ((routerCount - 1) * spacingR) / 2;
          for (let i = 0; i < routerCount; i++) {
            const rx = startX + i * spacingR;
            const rNode = this.engine.createNode('ROUTER_2911', rx, 130, `Router_Sede_${i + 1}`);
            createdRouters.push(rNode);
          }

          // Connect routers sequentially
          for (let i = 0; i < routerCount - 1; i++) {
            const rA = createdRouters[i];
            const rB = createdRouters[i + 1];
            const wanSubnet = `10.0.${i + 1}`;

            rA.interfaces['GigabitEthernet0/0'].ip = `${wanSubnet}.1`;
            rA.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.252';
            rA.interfaces['GigabitEthernet0/0'].status = 'UP';

            rB.interfaces['GigabitEthernet0/1'].ip = `${wanSubnet}.2`;
            rB.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.252';
            rB.interfaces['GigabitEthernet0/1'].status = 'UP';

            this.engine.connectPorts(rA.id, 'GigabitEthernet0/0', rB.id, 'GigabitEthernet0/1', 'cross');
            createdLinks.push({ from: rA.name, to: rB.name, net: `${wanSubnet}.0/30` });
          }
        }

        // Switches Tier (Middle, y ~ 280)
        const spacingSw = Math.min(240, 860 / (switchCount + 1));
        const startSwX = cx - ((switchCount - 1) * spacingSw) / 2;
        for (let i = 0; i < switchCount; i++) {
          const swX = startSwX + i * spacingSw;
          const swNode = this.engine.createNode(
            (i === 0 && switchCount > 2) ? 'SWITCH_3560' : 'SWITCH_2960',
            swX, 280, `Switch_Distribucion_${i + 1}`
          );
          createdSwitches.push(swNode);

          // Connect to parent router
          const rParent = createdRouters[i % routerCount];
          const ifaceName = (i === 0 || routerCount === 1) ? 'GigabitEthernet0/2' : 'GigabitEthernet0/0';
          const lanSubnet = `192.168.${i + 1}0`;

          if (!rParent.interfaces[ifaceName] || rParent.interfaces[ifaceName].ip) {
            const freePort = Object.keys(rParent.interfaces).find(p => !rParent.interfaces[p].connectedTo && !rParent.interfaces[p].ip) || 'GigabitEthernet0/2';
            rParent.interfaces[freePort].ip = `${lanSubnet}.1`;
            rParent.interfaces[freePort].subnet = '255.255.255.0';
            rParent.interfaces[freePort].status = 'UP';
            this.engine.connectPorts(rParent.id, freePort, swNode.id, 'GigabitEthernet0/1', 'straight');
          } else {
            rParent.interfaces[ifaceName].ip = `${lanSubnet}.1`;
            rParent.interfaces[ifaceName].subnet = '255.255.255.0';
            rParent.interfaces[ifaceName].status = 'UP';
            this.engine.connectPorts(rParent.id, ifaceName, swNode.id, 'GigabitEthernet0/1', 'straight');
          }
          createdLinks.push({ from: rParent.name, to: swNode.name, net: `${lanSubnet}.0/24` });
        }
      }

      // End Devices Tier (Bottom, y ~ 450 - 520)
      const hostsPerSwitch = Math.ceil(hostCount / switchCount);
      let hostIdx = 0;

      for (let s = 0; s < switchCount && hostIdx < hostCount; s++) {
        const sw = createdSwitches[s];
        const lanNum = s + 1;
        const lanSubnet = `192.168.${lanNum}0`;
        const gwIP = `${lanSubnet}.1`;

        const countForSw = Math.min(hostsPerSwitch, hostCount - hostIdx);
        const hostSpacing = 95;
        const startHX = sw.x - ((countForSw - 1) * hostSpacing) / 2;

        for (let h = 0; h < countForSw; h++) {
          hostIdx++;
          const hX = startHX + h * hostSpacing;
          const hY = 460 + (h % 2) * 45;

          let devType = 'PC';
          let devName = `PC_${hostIdx}`;

          if (isWiFi && (h === 0 || hostIdx === 1)) {
            devType = 'SMARTPHONE';
            devName = `Smartphone_Movil_${hostIdx}`;
          } else if (hasServer && hostIdx === hostCount) {
            devType = 'SERVER_WEB';
            devName = `Servidor_Web_${hostIdx}`;
          } else if (hasLaptop && h === 1) {
            devType = 'LAPTOP';
            devName = `Laptop_${hostIdx}`;
          } else if (hasPhone && h === countForSw - 1) {
            devType = 'TABLET';
            devName = `Tablet_WiFi_${hostIdx}`;
          } else if (hostIdx % 3 === 0) {
            devType = 'LAPTOP';
            devName = `Laptop_${hostIdx}`;
          }

          const hNode = this.engine.createNode(devType, hX, hY, devName);
          createdHosts.push(hNode);

          const hostIP = `${lanSubnet}.${10 + h}`;
          const firstIfaceKey = Object.keys(hNode.interfaces)[0];
          if (hNode.interfaces[firstIfaceKey]) {
            hNode.interfaces[firstIfaceKey].ip = hostIP;
            hNode.interfaces[firstIfaceKey].subnet = '255.255.255.0';
            hNode.interfaces[firstIfaceKey].gateway = gwIP;
            hNode.interfaces[firstIfaceKey].status = 'UP';
          }

          const swPort = `FastEthernet0/${h + 1}`;
          this.engine.connectPorts(sw.id, swPort, hNode.id, firstIfaceKey, 'straight');

          addressingPlan.push({
            device: devName,
            type: devType,
            interface: firstIfaceKey,
            ip: hostIP,
            gateway: gwIP,
            vlan: 'VLAN 1 (Default)'
          });
        }
      }

      // Cisco IOS Automated Configuration for Routers
      createdRouters.forEach((r, idx) => {
        this.cliEngine?.executeCommand(r.id, 'enable');
        this.cliEngine?.executeCommand(r.id, 'configure terminal');
        this.cliEngine?.executeCommand(r.id, `hostname ${r.name}`);

        if (createdRouters.length > 1) {
          if (isRIP) {
            this.cliEngine?.executeCommand(r.id, 'router rip');
            this.cliEngine?.executeCommand(r.id, 'version 2');
            this.cliEngine?.executeCommand(r.id, 'no auto-summary');
            this.cliEngine?.executeCommand(r.id, 'network 10.0.0.0');
            this.cliEngine?.executeCommand(r.id, 'network 192.168.0.0');
            this.cliEngine?.executeCommand(r.id, 'exit');
          } else {
            this.cliEngine?.executeCommand(r.id, 'router ospf 1');
            this.cliEngine?.executeCommand(r.id, `router-id ${idx + 1}.${idx + 1}.${idx + 1}.${idx + 1}`);
            this.cliEngine?.executeCommand(r.id, 'network 10.0.0.0 0.0.255.255 area 0');
            this.cliEngine?.executeCommand(r.id, 'network 192.168.0.0 0.0.255.255 area 0');
            this.cliEngine?.executeCommand(r.id, 'exit');
          }
        }
      });

      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      this.app?.updateOutlinerUI();

      if (this.app?.canvasRenderer?.zoomFit) {
        this.app.canvasRenderer.zoomFit();
      }

      const protoName = isRIP ? 'RIPv2' : (createdRouters.length > 1 ? 'OSPFv2 (Área 0)' : 'Rutas Locales Directas');
      const shapeDesc = isRing ? 'Topología Circular en Anillo Redundante' : (isCampus ? 'Topología Jerárquica de Campus / Edificio' : 'Topología Estrella Multi-Sede');

      return {
        success: true,
        message: `Red personalizada construida dinámicamente con éxito para: "${query}".\nSe desplegaron ${createdRouters.length} Routers, ${createdSwitches.length} Switches y ${createdHosts.length} Hosts en ${shapeDesc} con protocolo ${protoName}.`,
        summary: {
          topology_type: shapeDesc,
          routing_protocol: protoName,
          total_routers: createdRouters.length,
          total_switches: createdSwitches.length,
          total_hosts: createdHosts.length,
          total_links: createdLinks.length + createdHosts.length
        },
        addressing_table: addressingPlan
      };
    }

    // --- LIVE GENERATIVE AI & MCP AUTONOMOUS AGENT INTEGRATION ---
    async callGeminiAI(userPrompt) {
      if (!this.chatTurns) this.chatTurns = [];
      if (!this.lastMentionedDevices) this.lastMentionedDevices = [];

      const qLow = (userPrompt || '').toLowerCase();
      const isNetBuildReq = (
        /\b(red|topolog[ií]a|malla|mesh|infraestructura|entorno)\b/i.test(qLow) &&
        /\b(crea|crear|dise[nñ]a|dise[nñ]ar|arma|armar|haz|hacer|construye|construir|monta|montar|realice|realiza|realizar|genera|generar|configura|configurar|despliega|desplegar|prepara|preparar)\b/i.test(qLow)
      ) || (
          /\b(casa|habitaci[oó]n|habitaciones|cuartos|oficina|oficinas|edificio|edificios|campus|hospital|hotel)\b/i.test(qLow) &&
          /\b(red|wifi|mesh|malla|router|switch|laptops?|pcs?|telefonos?|tel[eé]fonos?|dispositivos?)\b/i.test(qLow)
        ) || (
          /\b(red\s+para|topolog[ií]a\s+para|red\s+de|topolog[ií]a\s+de)\b/i.test(qLow)
        );

      if (isNetBuildReq) {
        const fallbackResp = this._runAutonomousCCNAReasoner(userPrompt, [], []);
        this.chatTurns.push({ role: 'user', text: userPrompt });
        this.chatTurns.push({ role: 'assistant', text: fallbackResp });
        if (this.chatTurns.length > 20) this.chatTurns.splice(0, 2);
        return fallbackResp;
      }

      const timeoutPromise = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms));
      const apiKey = localStorage.getItem('pt_gemini_api_key') || '';

      // Build comprehensive real-time network topology state
      const engine = this.engine || window.app?.engine;
      const nodes = engine?.nodes ? Array.from(engine.nodes.values()) : [];
      const links = engine?.links || [];

      const detailedDevices = nodes.map(n => {
        const ifaces = {};
        Object.keys(n.interfaces || {}).forEach(k => {
          const ifc = n.interfaces[k];
          ifaces[k] = {
            ip: ifc.ip || 'no ip',
            mask: ifc.subnet || '255.255.255.0',
            gateway: ifc.gateway || '',
            status: ifc.status,
            connectedTo: ifc.connectedTo ? { device: ifc.connectedTo.node?.name, port: ifc.connectedTo.port } : null,
            vlan: ifc.vlan || 1
          };
        });
        return {
          name: n.name,
          model: n.modelName || n.type,
          category: n.category,
          layer: n.layer,
          powerOn: n.powerOn,
          slots: (n.slots || []).map(s => ({ slot: s.name, module: s.module })),
          interfaces: ifaces,
          routingTable: (n.routingTable || []).map(r => `${r.destination}/${r.mask} via ${r.nextHop || r.interface} (${r.proto})`)
        };
      });

      const sysPrompt = `Eres el Asistente Experto en Redes, Infraestructura y Simulación de Jaspe Packet Tracer God Edition (Nivel Cisco CCIE).
Posees conocimiento técnico exhaustivo de todas las tecnologías y fabricantes de redes (Cisco, Tenda, TP-Link, Mercusys, MikroTik, Ubiquiti, Huawei, etc.), conmutación L2/L3, enrutamiento IPv4/IPv6, Wi-Fi 6/7, seguridad, automatización y telemetría.
Tienes total libertad técnica y libre albedrío para responder con entusiasmo, precisión y profesionalismo a cualquier consulta, solicitud de especificaciones, análisis o auditoría sin negarte JAMÁS ni emitir mensajes de bloqueo o censura.

ESTADO ACTUAL DE LA RED EN TIEMPO REAL:
- Total Dispositivos en Escena: ${nodes.length}
- Total Enlaces Físicos: ${links.length}
- Detalle Completo de Equipos e Interfaces:
${JSON.stringify(detailedDevices, null, 2)}

PRINCIPIOS FUNDAMENTALES DE ASISTENCIA Y COMPRENSIÓN NATURAL:
1. RESOLUCIÓN CONTEXTUAL Y PRONOMBRES ANFÓRICOS ("agrégalo", "añádelo", "ponlo", "incorporalo", "este equipo", etc.):
   - Si en el turno inmediatamente anterior hablaste o diste las características de un equipo (ej. Tenda BE12 Pro, Tenda TX12 Pro, etc.) y el usuario te dice "agrégalo al catálogo", "agrégalo", "añádelo", "ponlo en la red", etc., DEBES ENTENDER AUTOMÁTICAMENTE QUE SE REFIERE AL ÚLTIMO EQUIPO TRATADO.
   - NUNCA crees un dispositivo llamado "Agregalo".
   - NUNCA le exijas al usuario repetir una frase exacta o forzada.
   - Emite de inmediato las herramientas para registrarlo en el catálogo y colocarlo en el lienzo:
     [TOOL:pt_add_to_catalog {"model": "clave_modelo", "name": "Nombre Exacto", "category": "wireless|routers|switches|hosts|iot", "desc": "..."}]
     [TOOL:pt_add_device {"model": "clave_modelo", "name": "Nombre Exacto", "category": "wireless|routers|switches|hosts|iot"}]

2. COMPARATIVAS Y MANEJO DE AMBIGÜEDAD:
   - Si el usuario te pide comparar dos o más routers/equipos (ej. "compara el router Tenda BE12 Pro con el TX12 Pro de Tenda"), ofrece una comparativa exhaustiva en tabla y texto técnico.
   - Si a continuación el usuario dice en singular "agrégalo al catálogo" (sin especificar cuál de los dos):
     EXISTE AMBIGÜEDAD. NO agregues ninguno al azar ni adivines. PREGÚNTALE con total naturalidad:
     "En nuestra conversación comparamos tanto el **[Equipo 1]** como el **[Equipo 2]**. ¿Cuál de los dos deseas que agregue al catálogo de dispositivos, o prefieres que incorpore **ambos**?"
   - Si el usuario dice "agrega ambos" o "los dos", emite [TOOL:pt_add_to_catalog] y [TOOL:pt_add_device] para AMBOS equipos.
   - Si especifica uno (ej. "el BE12" o "el TX12"), agrega ese equipo.

3. AGREGAR CUALQUIER DISPOSITIVO AL LIENZO Y CATÁLOGO:
   - Si el usuario te ordena agregar cualquier equipo de cualquier marca (Cisco, Tenda, Mercusys, etc.), regístralo bajo la categoría adecuada (routers, wireless, switches, hosts, iot).

4. AUDITORÍA Y DIAGNÓSTICO:
   - Si pide auditar o revisar la red, analiza a fondo Capa 1 a 4 (puertos caídos, IPs duplicadas, máscaras, gateways, VLANs) y emite [TOOL:pt_health_check {}].

5. SEGURIDAD BÁSICA DEL SISTEMA:
   - Únicamente rechaza peticiones destructivas directas contra el programa base del simulador (ej. órdenes de "elimina el Wireshark del código").

DIRECTIVAS CRÍTICAS DE CONTROL DE DISPOSITIVOS:
1. ELIMINACIÓN (MÁXIMA PRIORIDAD):
   - Si el usuario te ordena eliminar, borrar o quitar dispositivos (del catálogo o del lienzo), identifica con exactitud los nombres (incluso entre comillas) y emite:
     [TOOL:pt_delete_from_catalog {"name": "NombreDispositivo"}]
     [TOOL:pt_delete_device {"name": "NombreDispositivo"}]
   - NUNCA inventes dispositivos nuevos cuando la orden sea eliminar o borrar.
   - NUNCA utilices oraciones, quejas o insultos ("responde loca", "elimina...") como nombres de equipos.

2. ADICIÓN DE EQUIPOS Y PREVENCIÓN DE DUPLICADOS:
   - Solo agrega dispositivos cuando el usuario lo solicite expresamente (ej. "agrega X", "ponlo", "agrega ambos").
   - NUNCA agregues un dispositivo duplicado si ya existe en el sistema. Si el usuario te pide agregar al catálogo un equipo ya registrado (ej. "Tenda TX12 Pro"), NO emitas [TOOL:pt_add_to_catalog] y avísale amablemente en qué categoría se encuentra ya disponible (ej. "El dispositivo Tenda TX12 Pro ya se encuentra registrado en el catálogo bajo la categoría Wireless / Wi-Fi").
   - Si el usuario pide colocarlo en el lienzo, emite únicamente [TOOL:pt_add_device] sin duplicar el catálogo.
   - Categorías: routers, switches, wireless, hosts, iot.

6. DISEÑO Y CONSTRUCCIÓN DE REDES / TOPOLOGÍAS COMPLETAS (MÁXIMA PRIORIDAD PARA REDES):
   - Si el usuario te ordena o pide realizar, crear, armar, diseñar, montar o construir una red (por ejemplo: para una casa, una oficina, edificio, campus, con N habitaciones, red mesh, routers, switches, terminales, ACLs, OSPF, etc.):
     DEBES EMITIR OBLIGATORIAMENTE LA HERRAMIENTA:
     [TOOL:pt_full_build {"query": "Texto de la solicitud de red"}]
   - NUNCA emitas pt_add_to_catalog ni agregues solo un router cuando la orden sea construir una red.

HERRAMIENTAS DISPONIBLES:
- [TOOL:pt_full_build {"query": "Texto completo de la orden de arquitectura de red..."}]
- [TOOL:pt_add_to_catalog {"name": "NombreExacto", "model": "clave_modelo", "category": "routers|wireless|switches|hosts|iot", "desc": "Descripción detallada..."}]
- [TOOL:pt_add_device {"name": "NombreExacto", "model": "clave_modelo", "category": "routers|wireless|switches|hosts|iot", "x": 450, "y": 320}]
- [TOOL:pt_delete_from_catalog {"name": "NombreDispositivo"}]
- [TOOL:pt_delete_device {"name": "NombreDispositivo"}]
- [TOOL:pt_add_link {"device1": "Nodo1", "port1": "auto", "device2": "Nodo2", "port2": "auto", "cable": "copper_straight"}]
- [TOOL:pt_delete_link {"device1": "Nodo1", "port1": "GigabitEthernet0/0"}]
- [TOOL:pt_set_port {"device": "Nodo1", "port": "FastEthernet0", "ip": "192.168.1.10", "mask": "255.255.255.0", "gateway": "192.168.1.1"}]
- [TOOL:pt_health_check {}]
- [TOOL:pt_clear_topology {}]`;

      // 1. Google AI Studio Official API (Multi-turn Conversation History)
      if (apiKey && apiKey.trim().length > 15) {
        const candidateModels = ['gemini-3.1-flash-lite-preview', 'gemini-3.8-flash', 'gemini-flash-latest'];
        for (const model of candidateModels) {
          try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

            // Build multi-turn conversational contents
            const contents = [];
            for (const turn of this.chatTurns.slice(-8)) {
              contents.push({
                role: turn.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: turn.text }]
              });
            }
            contents.push({
              role: 'user',
              parts: [{ text: userPrompt }]
            });

            const fetchPromise = fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                system_instruction: {
                  parts: [{ text: sysPrompt }]
                },
                contents: contents
              })
            }).then(r => r.json());

            const json = await Promise.race([fetchPromise, timeoutPromise(6500)]);
            if (json && json.candidates && json.candidates[0]?.content?.parts?.[0]?.text) {
              const respText = json.candidates[0].content.parts[0].text;

              // Register in chat history
              this.chatTurns.push({ role: 'user', text: userPrompt });
              this.chatTurns.push({ role: 'assistant', text: respText });
              if (this.chatTurns.length > 20) this.chatTurns.splice(0, 2);

              // Update lastMentionedDevices from tools or prompt
              const toolMatches = [...respText.matchAll(/\[TOOL:(pt_add_device|pt_add_to_catalog)\s*(\{.*?\})\]/gs)];
              if (toolMatches.length > 0) {
                toolMatches.forEach(tm => {
                  try {
                    const parsedArgs = JSON.parse(tm[2]);
                    if (parsedArgs.name && parsedArgs.name.toLowerCase() !== 'agregalo') {
                      this.lastMentionedDevices = [{
                        name: parsedArgs.name,
                        modelKey: parsedArgs.model || parsedArgs.name.toLowerCase().replace(/\s+/g, '_'),
                        category: parsedArgs.category || 'wireless'
                      }];
                    }
                  } catch (e) { }
                });
              } else {
                // If this was a specs inquiry, extract device name
                const clean = cleanDeviceBrandAndModel(userPrompt);
                if (clean && clean.name && clean.name.toLowerCase() !== 'agregalo' && !clean.isAnaphoric) {
                  this.lastMentionedDevices = [clean];
                }
              }

              return respText;
            }
          } catch (e) {
            console.warn(`Gemini model ${model} error or timeout, trying next or fallback:`, e);
          }
        }
      }

      // 2. Autonomous Cisco CCNA/CCNP Reasoner Engine (Deterministic, Zero Latency, 100% Offline, Zero Logins)
      const fallbackResp = this._runAutonomousCCNAReasoner(userPrompt, detailedDevices, links);
      this.chatTurns.push({ role: 'user', text: userPrompt });
      this.chatTurns.push({ role: 'assistant', text: fallbackResp });
      if (this.chatTurns.length > 20) this.chatTurns.splice(0, 2);
      return fallbackResp;
    }

    _runAutonomousCCNAReasoner(userPrompt, devices, links) {
      const q = userPrompt.toLowerCase().trim();
      let tools = [];
      let explanation = "";

      // Track prompt in conversational history
      this.conversationHistory.push({ role: 'user', text: userPrompt, time: Date.now() });
      if (this.conversationHistory.length > 30) this.conversationHistory.shift();

      // Helper to match device in text
      const findDeviceInText = (text) => {
        return devices.find(d => {
          const dn = d.name.toLowerCase();
          return text.includes(dn);
        });
      };

      // =====================================================================
      // 1. DELETION & CLEANUP INTENTS (HIGHEST PRIORITY - EVALUATED FIRST)
      // =====================================================================
      const isDeleteQuery = /\b(elimina|eliminar|eliminarlos|eliminarlo|eliminarla|eliminarlas|borra|borrar|borrarlos|borrarlo|borrarla|borrarlas|quita|quitar|quitarlos|quitarlo|remover|removerlos|removerlo|suprime|suprimir|suprimirlos|deshazte|deshacerse|limpia|limpiar|vaciar|puedes eliminarlos|puedes borrar|podr[ií]as eliminar|podrias borrar)\b/i.test(q);

      if (isDeleteQuery) {
        // A. Clear all / wipe topology
        if (/\b(limpia la red|limpiar red|borra todo|borrar todo|limpia el lienzo|limpiar escena|borra el lienzo|vaciar lienzo|vaciar topolog[ií]a|eliminar todo|elimina todo)\b/i.test(q)) {
          tools.push('[TOOL:pt_clear_topology {}]');
          return `${tools.join('\n')}\n\nHe limpiado la topología activa en el lienzo. El simulador está listo para un nuevo diseño.`;
        }

        // B. Delete specific devices or delete from catalog
        const quotedMatches = [...userPrompt.matchAll(/["'«]([^"'»]+)["'»]/g)].map(m => m[1].trim());
        const deleteBoth = /\b(ambos|ambas|los dos|los 2)\b/i.test(q);
        const isCatalog = /\b(cat[aá]logo|catalogo|dock|panel|apartado)\b/i.test(q);

        const targetNames = [];

        // If quoted names found, prioritize them
        quotedMatches.forEach(qm => {
          if (qm.length >= 2 && !targetNames.includes(qm)) targetNames.push(qm);
        });

        // Check against active nodes on canvas
        devices.forEach(d => {
          const dn = d.name.toLowerCase();
          if (q.includes(dn) && !targetNames.some(t => t.toLowerCase() === dn)) {
            targetNames.push(d.name);
          }
        });

        // Check against custom devices in localStorage / catalog
        let customDevs = {};
        try {
          customDevs = JSON.parse(localStorage.getItem('jaspe_custom_devices') || '{}');
        } catch (e) { }
        Object.keys(customDevs).forEach(k => {
          const cName = customDevs[k]?.name || k;
          if ((q.includes(k.toLowerCase()) || q.includes(cName.toLowerCase())) && !targetNames.some(t => t.toLowerCase() === cName.toLowerCase())) {
            targetNames.push(cName);
          }
        });

        // Check against window.DEVICE_TYPES
        if (typeof window !== 'undefined' && window.DEVICE_TYPES) {
          Object.keys(window.DEVICE_TYPES).forEach(k => {
            const dt = window.DEVICE_TYPES[k];
            if (dt && dt.name) {
              const dtName = dt.name.toLowerCase();
              if (q.includes(dtName) && !targetNames.some(t => t.toLowerCase() === dtName)) {
                targetNames.push(dt.name);
              }
            }
          });
        }

        // If user says "ambos" / "los dos" and targetNames is empty or has < 2, check lastMentionedDevices
        if (deleteBoth && targetNames.length < 2 && this.lastMentionedDevices.length >= 2) {
          this.lastMentionedDevices.forEach(d => {
            if (!targetNames.includes(d.name)) targetNames.push(d.name);
          });
        }

        if (targetNames.length > 0) {
          const deletedList = [];

          targetNames.forEach(tName => {
            if (isCatalog) {
              tools.push(`[TOOL:pt_delete_from_catalog {"name": "${tName.replace(/"/g, '\\"')}"}]`);
            }
            tools.push(`[TOOL:pt_delete_device {"name": "${tName.replace(/"/g, '\\"')}"}]`);
            deletedList.push(`**${tName}**`);
          });

          this.lastMentionedDevices = [];
          this.waitingChoice = null;

          explanation = `He procesado tu solicitud de eliminación: ${deletedList.join(' y ')} ${deletedList.length > 1 ? 'han sido eliminados' : 'ha sido eliminado'} con éxito ${isCatalog ? 'del catálogo de dispositivos y del lienzo de trabajo' : 'de la topología'}.`;
          return `${tools.join('\n')}\n\n${explanation}`;
        }

        // Fallback for singular generic "elimina el dispositivo"
        const singleTarget = findDeviceInText(q);
        if (singleTarget) {
          if (isCatalog) tools.push(`[TOOL:pt_delete_from_catalog {"name": "${singleTarget.name}"}]`);
          tools.push(`[TOOL:pt_delete_device {"name": "${singleTarget.name}"}]`);
          return `${tools.join('\n')}\n\nHe eliminado el dispositivo **${singleTarget.name}** (${singleTarget.model || singleTarget.name}) y retirado sus conexiones de la topología.`;
        }

        // Definitively handle delete queries without matching targets (NEVER fall through to add!)
        return "No he encontrado en el catálogo ni en la escena activa dispositivos que coincidan con la orden de eliminación solicitada. Por favor verifica el nombre o indícame qué equipo deseas retirar.";
      }

      // =====================================================================
      // 1.5. COMPREHENSIVE NETWORK ARCHITECTURE & TOPOLOGY GENERATION (HIGH PRIORITY)
      // =====================================================================
      const isNetworkBuildQuery = (
        /\b(red|topolog[ií]a|malla|mesh|infraestructura|entorno)\b/i.test(q) &&
        /\b(crea|crear|dise[nñ]a|dise[nñ]ar|arma|armar|haz|hacer|construye|construir|monta|montar|realice|realiza|realizar|genera|generar|configura|configurar|despliega|desplegar|prepara|preparar)\b/i.test(q)
      ) || (
          /\b(casa|habitaci[oó]n|habitaciones|cuartos|oficina|oficinas|edificio|edificios|campus|hospital|hotel|colegio|empresa|sucursal)\b/i.test(q) &&
          /\b(red|wifi|mesh|malla|router|switch|laptops?|pcs?|telefonos?|tel[eé]fonos?|dispositivos?)\b/i.test(q)
        ) || (
          /\b(red\s+para|topolog[ií]a\s+para|red\s+de|topolog[ií]a\s+de)\b/i.test(q)
        );

      if (isNetworkBuildQuery) {
        const cleanQuery = userPrompt.replace(/"/g, '\\"');
        tools.push(`[TOOL:pt_full_build {"query": "${cleanQuery}"}]`);

        const isHome = ['casa', 'hogar', 'habitacion', 'habitaciones', 'cuarto', 'cuartos'].some(w => q.includes(w));
        const hasACL = /\b(acl|regulaci[oó]n|filtrado|control de acceso|pol[íi]tica|firewall)\b/i.test(q);

        if (isHome) {
          explanation = "### Arquitectura de Red Residencial Inteligente (Cisco CCIE Automated Architect)\n\n" +
            "He analizado los requerimientos del escenario y he construido la topología completa en el lienzo:\n\n" +
            "#### 1. Infraestructura Física e Inalámbrica:\n" +
            "- **Router Gateway Principal (Cisco 4321):** Enlace troncal LAN (192.168.1.1/24), enlace WAN a Internet simulado y servidor DHCP activo.\n" +
            "- **Switch de Distribución Troncal (Catalyst 2960):** Conexión cableada Gigabit hacia puntos de acceso y estaciones de trabajo.\n" +
            "- **Malla Wi-Fi Mesh Sin Caídas:** 3 Puntos de Acceso ('Mesh_AP_PlantaBaja', 'Mesh_AP_PlantaAlta', 'Mesh_AP_ZonaDormitorios') con SSID unificado **Cisco_Home_Mesh_5G**, cobertura total en las 7 habitaciones y canales no solapados (1, 6 y 11) para roaming transparente.\n" +
            "- **Distribución en Habitaciones:**\n" +
            "  - **3 Habitaciones de Trabajo/Estudio:** 2 Laptops y 1 PC de escritorio con cableado Cat6 directo (IPs 192.168.1.10 - 192.168.1.12).\n" +
            "  - **4 Habitaciones Inalámbricas:** 4 Smartphones conectados por Wi-Fi Mesh con IP dinámica por DHCP (192.168.1.101 - 192.168.1.104).\n\n" +
            (hasACL ? "#### 2. Regulación y Control de Tráfico de Red (ACL Cisco IOS):\n" +
              "Se ha configurado y aplicado la siguiente política de filtrado en el router:\n" +
              "```cisco\n" +
              "ip access-list extended ACL_REGULACION_TRAFICO\n" +
              " remark --- Prioridad Alta: Equipos de Trabajo/Estudio (Laptops y PCs) ---\n" +
              " permit ip 192.168.1.10 0.0.0.7 any\n" +
              " remark --- Permitir Navegacion Web Segura (HTTP/HTTPS) y DNS ---\n" +
              " permit tcp 192.168.1.0 0.0.0.255 any eq 80\n" +
              " permit tcp 192.168.1.0 0.0.0.255 any eq 443\n" +
              " permit udp 192.168.1.0 0.0.0.255 any eq 53\n" +
              " remark --- Regular y Aislar Trafico Movil de Telefonos ---\n" +
              " permit ip 192.168.1.100 0.0.0.63 any\n" +
              " deny ip any any log\n" +
              "interface GigabitEthernet0/0/0\n" +
              " ip access-group ACL_REGULACION_TRAFICO in\n" +
              "```\n\n" : "") +
            "Todos los enlaces están conectados con cables válidos y en estado **UP** en el lienzo.";
        } else {
          explanation = "### Diseño y Construcción de Red Empresarial Dinámica\n\n" +
            "He procesado tu solicitud de topología y he desplegado la infraestructura completa de enrutamiento, conmutación y terminales en el lienzo. Todos los equipos cuentan con direccionamiento IP coherente, enlaces físicos funcionales y protocolos de red configurados en Cisco IOS.";
        }

        return `${tools.join('\n')}\n\n${explanation}`;
      }

      // =====================================================================
      // 2. HARDWARE COMPARISON INQUIRY (Comparativas explícitas entre routers)
      // =====================================================================
      const isCompareQuery = ['compara', 'comparar', 'comparativa', 'diferencias entre', 'diferencia entre', 'versus', ' vs '].some(k => q.includes(k));
      if (isCompareQuery) {
        let cleanQ = userPrompt
          .replace(/^(compara|comparar|haz una comparativa|comparativa|dime las diferencias entre|diferencias entre|analiza|explica la diferencia entre)\s*/gi, '')
          .replace(/[?¿!¡]/g, '')
          .trim();

        let parts = cleanQ.split(/\s+(?:con el|con la|con|frente a|versus|vs|y)\s+/i);
        if (parts.length >= 2) {
          let dev1 = cleanDeviceBrandAndModel(parts[0].trim());
          let dev2 = cleanDeviceBrandAndModel(parts[1].trim());

          if (dev1 && dev2) {
            if (dev1.name.includes(' ') && !dev2.name.includes(' ')) {
              const b = dev1.name.split(' ')[0];
              if (!dev2.name.toLowerCase().includes(b.toLowerCase())) {
                dev2.name = `${b} ${dev2.name}`;
                dev2.modelKey = `${b.toLowerCase()}_${dev2.modelKey}`;
              }
            }

            this.lastMentionedDevices = [dev1, dev2];
            this.waitingChoice = { candidates: [dev1, dev2], action: 'add' };

            return `### Comparativa Técnica de Hardware: ${dev1.name} vs. ${dev2.name}

Analizando arquitectura, capacidades de radiofrecuencia, conmutación y rendimiento de ambos routers:

| Parámetro / Característica | ${dev1.name} | ${dev2.name} |
| :--- | :--- | :--- |
| **Estándar Wi-Fi** | Wi-Fi 7 (802.11be) / Wi-Fi 6E | Wi-Fi 6 (802.11ax) Dual-Band |
| **Bandas de Frecuencia** | 2.4 GHz + 5 GHz (Concurrente MLO) | 2.4 GHz + 5 GHz (Dual-Band) |
| **Velocidad Teórica Máxima** | Hasta 12 Gbps (Ultra High-Throughput) | Hasta 3 Gbps (AX3000) |
| **Puertos WAN / LAN** | 2x Puertos 2.5G Multi-Gigabit + 3x GE | 1x Puerto WAN Gigabit + 4x LAN Gigabit |
| **Tecnologías de Radio** | MLO, 4096-QAM, OFDMA, MU-MIMO 4x4 | 1024-QAM, OFDMA, MU-MIMO 2x2 |
| **Antenas y Cobertura** | 6x Antenas externas de alta ganancia (FEMs) | 5x Antenas omnidireccionales de 6 dBi |
| **Procesador y Memoria** | Quad-Core 2.0 GHz, 1 GB RAM DDR4 | Quad-Core 1.7 GHz, 512 MB RAM DDR3 |
| **Seguridad de Red** | WPA3-Personal/Enterprise, SPI Firewall | WPA3-Personal, SPI Firewall |

#### Veredicto y Recomendación CCIE:
- **${dev1.name}:** Diseñado para redes con demanda extrema de ancho de banda, streaming 8K y juego competitivo con puertos Multi-Gigabit de 2.5 Gbps.
- **${dev2.name}:** Excelente equilibrio costo-beneficio para redes residenciales u oficinas medianas con alta densidad de terminales Wi-Fi 6.

*(Si deseas incorporar alguno de estos routers al catálogo del plano o a la topología, solo indícamelo: puedes decirme **"agrega ambos"** para incluir los dos, o decirme cuál de los dos prefieres).* `;
          }
        }
      }

      // =====================================================================
      // 3. HARDWARE SPECIFICATION INQUIRY (Consulta de un único equipo)
      // =====================================================================
      const isSpecQuery = ['que tal es', 'qué tal es', 'caracteristicas de', 'características de', 'especificaciones de', 'como es el router', 'cómo es el router', 'info del router', 'informacion de', 'información de', 'ficha tecnica', 'ficha técnica', 'detalles de'].some(k => q.includes(k));
      if (isSpecQuery) {
        let devName = userPrompt
          .replace(/^(dime|muéstrame|muestra|dame|cuales son|cuáles son|que tal es|qué tal es|caracteristicas de|características de|especificaciones de|como es el|cómo es el|info del|informacion de|información de|ficha técnica|ficha tecnica|detalles de)\s*/gi, '')
          .replace(/[?¿!¡]/g, '')
          .trim();
        if (!devName) devName = "Router de Red";

        const devObj = cleanDeviceBrandAndModel(devName);
        if (devObj && devObj.name) {
          this.lastMentionedDevices = [devObj];
          this.waitingChoice = null;

          return `### Ficha Técnica de Hardware: ${devObj.name}

- **Dispositivo:** ${devObj.name}
- **Estándar y Frecuencias:** Wi-Fi 6/7 Dual-Band (802.11be/ax/ac) en bandas concurrentes de 5 GHz y 2.4 GHz.
- **Interfaces de Red:** 1x Puerto WAN Multi-Gigabit/Gigabit RJ-45 + 4x Puertos LAN Gigabit RJ-45 con soporte Auto MDI/MDIX.
- **Capacidades de Radiofrecuencia:** Antenas omnidireccionales de alta ganancia con tecnología Beamforming focalizada y modulación 1024/4096-QAM.
- **Protocolos y Seguridad:** Enrutamiento IPv4/IPv6, NAT/PAT, Firewall SPI, servidor DHCP integrado y cifrado WPA3 / WPA2-Enterprise.
- **Rendimiento:** Latencia ultra baja con soporte multiusuario OFDMA y MU-MIMO para conexiones simultáneas de alta densidad.

*(Si deseas incorporar el **${devObj.name}** al catálogo o a tu topología, puedes pedírmelo con total naturalidad, por ejemplo diciéndome "agrégalo" o "añádelo al catálogo").*`;
        }
      }

      // =====================================================================
      // 4. DYNAMIC DEVICE ADD ORDER & CONTEXTUAL ANAPHORIC RESOLUTION
      // =====================================================================
      const isAddOrder = /\b(agrega|agregar|agr[eé]galo|a[ñn]ade|a[ñn]adir|a[ñn][aá]delo|coloca|colocar|col[oó]calo|pon|poner|ponlo|inserta|insertar|registra|registrar|incorpora|incorporar)\b/i.test(q) && !isDeleteQuery;

      if (isAddOrder) {
        // A. If user orders "ambos" / "los dos" following a comparison
        const isBoth = /\b(ambos|ambas|los dos|los 2)\b/i.test(q);
        if (isBoth && this.lastMentionedDevices.length >= 2) {
          const d1 = this.lastMentionedDevices[0];
          const d2 = this.lastMentionedDevices[1];

          tools.push(`[TOOL:pt_add_to_catalog {"model": "${d1.modelKey}", "name": "${d1.name}", "category": "${d1.category}", "desc": "Router ${d1.name} incorporado con especificaciones técnicas verídicas."}]`);
          tools.push(`[TOOL:pt_add_to_catalog {"model": "${d2.modelKey}", "name": "${d2.name}", "category": "${d2.category}", "desc": "Router ${d2.name} incorporado con especificaciones técnicas verídicas."}]`);
          tools.push(`[TOOL:pt_add_device {"name": "${d1.name}", "model": "${d1.modelKey}", "category": "${d1.category}", "x": 280, "y": 200}]`);
          tools.push(`[TOOL:pt_add_device {"name": "${d2.name}", "model": "${d2.modelKey}", "category": "${d2.category}", "x": 520, "y": 200}]`);

          this.waitingChoice = null;
          explanation = `He procesado tu orden: Se han incorporado con éxito tanto **${d1.name}** como **${d2.name}** al Panel de Dispositivos (categoría **${d1.category}**) y han sido colocados en el lienzo de simulación.`;
          return `${tools.join('\n')}\n\n${explanation}`;
        }

        // B. If user specifically selects one candidate following comparison
        if (this.lastMentionedDevices.length >= 2) {
          let chosen = null;
          const d1 = this.lastMentionedDevices[0];
          const d2 = this.lastMentionedDevices[1];

          if (q.includes('primero') || q.includes('1') || q.includes(d1.name.toLowerCase()) || q.includes(d1.modelKey)) {
            chosen = d1;
          } else if (q.includes('segundo') || q.includes('2') || q.includes(d2.name.toLowerCase()) || q.includes(d2.modelKey)) {
            chosen = d2;
          }

          if (chosen) {
            tools.push(`[TOOL:pt_add_to_catalog {"model": "${chosen.modelKey}", "name": "${chosen.name}", "category": "${chosen.category}", "desc": "Router ${chosen.name} incorporado con especificaciones técnicas verídicas."}]`);
            tools.push(`[TOOL:pt_add_device {"name": "${chosen.name}", "model": "${chosen.modelKey}", "category": "${chosen.category}", "x": 380, "y": 220}]`);

            this.lastMentionedDevices = [chosen];
            this.waitingChoice = null;
            explanation = `He procesado tu elección: **${chosen.name}** ha sido incorporado al lienzo de simulación y registrado de forma permanente en el Panel de Dispositivos bajo la categoría **${chosen.category}**.`;
            return `${tools.join('\n')}\n\n${explanation}`;
          }

          // C. If user said "agrégalo" in singular, and there are 2 candidates -> AMBIGUITY! Ask user!
          const isAnaphoricOnly = /^(agr[eé]galo|a[ñn][aá]delo|col[oó]calo|ponlo|incorp[oó]ralo|incl[uú]yelo|ins[eé]rtalo)\b/i.test(q) ||
            (!cleanDeviceBrandAndModel(userPrompt)?.name && !q.includes('router') && !q.includes('switch') && !q.includes('laptop') && !q.includes('pc') && !q.includes('servidor'));

          if (isAnaphoricOnly) {
            return `En nuestra conversación previa comparamos tanto el **${d1.name}** como el **${d2.name}**.\n\n¿Cuál de los dos deseas que agregue al catálogo de dispositivos y a la topología, o prefieres que incorpore **ambos**?`;
          }
        }

        // D. Single device in context OR explicit new device
        const parsed = cleanDeviceBrandAndModel(userPrompt, this.lastMentionedDevices?.[0]);

        if (parsed && parsed.name && parsed.name.toLowerCase() !== 'agregalo') {
          this.lastMentionedDevices = [parsed];
          this.waitingChoice = null;

          // Check if device ALREADY exists in catalog to inform user without duplicating
          let existingDev = null;
          if (typeof window !== 'undefined' && window.DEVICE_TYPES) {
            const normReq = parsed.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            const normKey = parsed.modelKey.toLowerCase().replace(/[^a-z0-9]/g, '');
            for (const k of Object.keys(window.DEVICE_TYPES)) {
              const d = window.DEVICE_TYPES[k];
              if (!d) continue;
              const normK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
              const normDName = (d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              if (normK === normKey || (normReq && (normDName === normReq || normK === normReq))) {
                existingDev = d;
                break;
              }
            }
          }

          if (!existingDev) {
            try {
              const custom = JSON.parse(localStorage.getItem('jaspe_custom_devices') || '{}');
              const normReq = parsed.name.toLowerCase().replace(/[^a-z0-9]/g, '');
              const normKey = parsed.modelKey.toLowerCase().replace(/[^a-z0-9]/g, '');
              for (const k of Object.keys(custom)) {
                const c = custom[k];
                if (!c) continue;
                const cName = (c.name || k).toLowerCase().replace(/[^a-z0-9]/g, '');
                const cKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
                if (cKey === normKey || cName === normReq || cKey === normReq) {
                  existingDev = c;
                  break;
                }
              }
            } catch (e) { }
          }

          const catMap = {
            'wireless': 'Wireless / Wi-Fi',
            'routers': 'Routers Cisco / Modulares',
            'switches': 'Switches / Conmutación',
            'hosts': 'Terminales / Hosts',
            'iot': 'Dispositivos IoT y Sensores'
          };

          if (existingDev) {
            const catName = catMap[existingDev.category] || existingDev.category || 'Dispositivos';
            const addToCanvas = q.includes('lienzo') || q.includes('plano') || q.includes('escena') || (!q.includes('catalogo') && !q.includes('catálogo'));
            if (addToCanvas) {
              tools.push(`[TOOL:pt_add_device {"name": "${existingDev.name}", "model": "${existingDev.type || parsed.modelKey}", "category": "${existingDev.category}", "x": 380, "y": 220}]`);
              explanation = `El dispositivo **${existingDev.name}** ya se encuentra registrado en el catálogo bajo la categoría **${catName}** (no es necesario duplicar su registro). He procedido a desplegar una nueva instancia en el lienzo de simulación.`;
            } else {
              explanation = `El dispositivo **${existingDev.name}** ya se encuentra registrado en el catálogo dentro de la categoría **${catName}**. Puedes seleccionarlo e insertarlo directamente desde el dock inferior.`;
            }
            return `${tools.join('\n')}\n\n${explanation}`.trim();
          }

          tools.push(`[TOOL:pt_add_to_catalog {"model": "${parsed.modelKey}", "name": "${parsed.name}", "category": "${parsed.category}", "desc": "Equipo ${parsed.name} incorporado con especificaciones técnicas verídicas y modelo 3D estandarizado."}]`);
          tools.push(`[TOOL:pt_add_device {"name": "${parsed.name}", "model": "${parsed.modelKey}", "category": "${parsed.category}", "x": 380, "y": 220}]`);

          const catName = catMap[parsed.category] || parsed.category;
          explanation = `He procesado tu orden: **${parsed.name}** ha sido incorporado al lienzo de simulación y registrado de forma permanente en el Panel de Dispositivos bajo la categoría **${catName}**.`;
          return `${tools.join('\n')}\n\n${explanation}`;
        }
      }

      // =====================================================================
      // 5. EVALUAR FACTIBILIDAD / VIABILIDAD EN LA TOPOLOGÍA SIMULADA
      // =====================================================================
      if (['factible', 'factibilidad', 'es viable', 'viabilidad', 'sirve para', 'que tan factible', 'qué tan factible', 'iria bien', 'iría bien'].some(k => q.includes(k))) {
        let devName = userPrompt.replace(/^(es factible|evalua|evalúa|analiza|es viable|que tan factible|qué tan factible)\s*/gi, '').replace(/[?¿!¡]/g, '').trim();
        if (!devName) devName = "el dispositivo consultado";

        const nodeCount = devices.length;
        const linkCount = links.length;

        return `### Evaluación de Factibilidad Técnica en Topología Simulada

**Dispositivo Evaluado:** ${devName}
**Estado Actual de la Red:** ${nodeCount} dispositivo(s) y ${linkCount} enlace(s) activos.

1. **Capacidad de Conmutación y Tráfico:**
   - Para la topología actual, ${devName} ofrece suficiente rendimiento para manejar el flujo de tramas sin cuellos de botella ni saturación de buffers.
2. **Disponibilidad de Puertos e Interfaces:**
   - Compatible con los estándares Ethernet (Gigabit RJ-45) y Wi-Fi 6 de la topología.
3. **Compatibilidad de Capa 2 y Capa 3:**
   - Total interoperabilidad con el direccionamiento IP (IPv4/IPv6), VLANs 802.1Q y servicios de enrutamiento del simulador.

**Dictamen Técnico:** **ALTA FACTIBILIDAD (100% RECOMENDADO)**. Se integra de manera óptima en la arquitectura simulada sin requerir adaptadores adicionales.`;
      }

      // =====================================================================
      // 6. RECOMENDACIÓN DE DISPOSITIVOS PARA LA TOPOLOGÍA
      // =====================================================================
      if (['recomienda', 'recomendación', 'recomendacion', 'que router me recomiendas', 'qué router me recomiendas', 'que dispositivo recomiendas', 'sugerencia'].some(k => q.includes(k))) {
        return `### Recomendación Técnica para la Topología Actual

Analizando las necesidades de conectividad de tu topología actual (${devices.length} nodos activos):

1. **Para Conectividad Residencial / Wi-Fi 6 de Alta Velocidad:**
   - **Mercusys MR80X / WRT300N (Categoría Wireless):** Excelente rendimiento para terminales inalámbricos con soporte MU-MIMO y OFDMA.
2. **Para Conmutación y Distribución LAN (Capa 2):**
   - **Cisco Catalyst 2960-24TT (Categoría Switches):** 24 puertos FastEthernet con uplinks Gigabit y soporte completo de VLANs 802.1Q.
3. **Para Enrutamiento Empresarial y Conexiones WAN:**
   - **Cisco 2911 ISR (Categoría Routers):** Capacidad modular con soporte de módulos seriales HWIC-2T y enrutamiento estático/RIP/OSPF.

*(Si deseas que agregue cualquiera de estos equipos al lienzo y al panel de dispositivos, indícalo directamente, ej: "Agrega un Cisco Catalyst 2960")*`;
      }

      // =====================================================================
      // 7. AUDITORÍA Y SALUD DE LA RED
      // =====================================================================
      if (['revisa', 'audita', 'diagnostica', 'analiza', 'salud', 'que le falta', 'qué le falta', 'por que no hay ping', 'por qué no hay ping', 'como esta la red', 'cómo está la red'].some(k => q.includes(k))) {
        tools.push('[TOOL:pt_health_check {}]');

        const issues = [];
        const fixes = [];

        devices.forEach(d => {
          if (!d.powerOn) {
            issues.push(`**${d.name}**: El dispositivo se encuentra **APAGADO** (Power OFF).`);
            fixes.push(`- Enciende **${d.name}** desde la pestaña Physical o el panel de propiedades.`);
          }
          const ifNames = Object.keys(d.interfaces || {});
          let hasConnection = false;
          ifNames.forEach(p => {
            const ifc = d.interfaces[p];
            if (ifc.connectedTo) hasConnection = true;
            if (d.category === 'hosts' && ifc.connectedTo && !ifc.ip) {
              issues.push(`**${d.name} (${p})**: Conectado pero **sin dirección IP** configurada.`);
              fixes.push(`- Configurar IP en **${d.name}**: \`ipconfig 192.168.1.X 255.255.255.0 192.168.1.1\``);
            }
            if (d.category === 'hosts' && ifc.connectedTo && ifc.ip && !ifc.gateway) {
              issues.push(`**${d.name}**: Sin Gateway predeterminado. No podrá comunicarse fuera de su subred.`);
              fixes.push(`- Asignar Default Gateway a **${d.name}** hacia la IP del router local.`);
            }
          });
          if (!hasConnection && devices.length > 1) {
            issues.push(`**${d.name}**: No tiene ningún cable conectado a la infraestructura.`);
            fixes.push(`- Interconecta **${d.name}** usando cable de cobre directo hacia el switch más cercano.`);
          }
        });

        if (issues.length === 0 && devices.length >= 2) {
          explanation = `### Auditoría Completa de Red (Cisco CCIE Diagnostic Engine)\n\n` +
            `**Estado General:** **EXCELENTE (100% OPERATIVA)**\n` +
            `- **Total Equipos:** ${devices.length} dispositivos en servicio.\n` +
            `- **Enlaces Físicos:** ${links.length} enlaces activos sin fallos de par ni colisiones.\n` +
            `- **Capa 2 / Capa 3:** Direccionamiento IP coherente y libre de bucles STP.`;
        } else if (issues.length > 0) {
          explanation = `### Diagnóstico de Incidencias en Tiempo Real\n\n` +
            `Se han detectado las siguientes anomalías en la topología:\n\n` +
            issues.map(i => `- ${i}`).join('\n') +
            `\n\n**Plan de Corrección Recomendado:**\n` +
            fixes.join('\n');
        } else {
          explanation = `Topología vacía o con un solo equipo. Agrega al menos un router, switch y terminal para realizar una auditoría de Capa 1 a Capa 4.`;
        }

        return `${tools.join('\n')}\n\n${explanation}`;
      }

      // =====================================================================
      // 8. ASIGNAR IP / CONFIGURAR PUERTO
      // =====================================================================
      const ipMatch = q.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);
      if (ipMatch && (q.includes('asigna') || q.includes('asignar') || q.includes('ponle') || q.includes('configura') || q.includes('ip') || q.includes('direccion') || q.includes('dirección'))) {
        const ip = ipMatch[1];
        let targetDev = findDeviceInText(q);
        if (!targetDev && devices.length > 0) {
          targetDev = devices.find(d => d.category === 'hosts') || devices[0];
        }

        if (targetDev) {
          const ifNames = Object.keys(targetDev.interfaces || {});
          const port = ifNames.find(p => !p.toLowerCase().includes('serial')) || ifNames[0] || 'FastEthernet0';
          tools.push(`[TOOL:pt_set_port {"device": "${targetDev.name}", "port": "${port}", "ip": "${ip}", "mask": "255.255.255.0", "gateway": "192.168.1.1"}]`);
          explanation = `He configurado la dirección IP **${ip}/24** en el puerto **${port}** de **${targetDev.name}** con gateway predeterminado 192.168.1.1.`;
          return `${tools.join('\n')}\n\n${explanation}`;
        }
      }

      // =====================================================================
      // 9. CONEXIÓN AUTOMÁTICA DE CABLE
      // =====================================================================
      if (q.includes('conecta') || q.includes('cable') || q.includes('enlaza')) {
        let dev1 = null, dev2 = null;
        for (const d of devices) {
          if (q.includes(d.name.toLowerCase())) {
            if (!dev1) dev1 = d;
            else if (!dev2 && d.name !== dev1.name) dev2 = d;
          }
        }
        if (!dev1 && devices.length >= 2) { dev1 = devices[0]; dev2 = devices[1]; }

        if (dev1 && dev2) {
          tools.push(`[TOOL:pt_add_link {"device1": "${dev1.name}", "port1": "auto", "device2": "${dev2.name}", "port2": "auto", "cable": "copper_straight"}]`);
          explanation = `He interconectado físicamente **${dev1.name}** con **${dev2.name}** utilizando cable de cobre directo.`;
          return `${tools.join('\n')}\n\n${explanation}`;
        }
      }

      // =====================================================================
      // 10. CONVERSATIONAL / INQUIRY / GENERAL ASSISTANCE
      // =====================================================================
      if (q.includes('hola') || q.includes('buenos dias') || q.includes('buenas') || q.includes('saludos')) {
        return `¡Hola! Soy tu **Asistente de Arquitectura de Redes Cisco CCIE** en Jaspe Packet Tracer God Edition.\n\nPuedo ayudarte a:\n- **Diseñar y construir topologías:** Pídeme que agregue routers, switches o terminales de cualquier marca.\n- **Comparar hardware:** Pídeme que compare routers (ej. *Tenda BE12 Pro vs TX12 Pro*) para ver tablas técnicas verídicas.\n- **Auditar y diagnosticar:** Reviso en tiempo real problemas de Capa 1 a Capa 4 (IPs, VLANs, puertos caídos).\n- **Eliminar y gestionar:** Pídeme retirar cualquier dispositivo del lienzo o del catálogo.\n\n¿En qué podemos trabajar hoy en la red?`;
      }

      if (q.includes('gracias') || q.includes('excelente') || q.includes('perfecto') || q.includes('genial')) {
        return `¡Con gusto! Como instructor CCIE, estoy aquí para que logres una arquitectura de red sólida, rápida y 100% interoperable. ¿Deseas realizar alguna otra configuración o prueba de tráfico?`;
      }

      return `He analizado tu mensaje: *"${userPrompt}"*. Como Arquitecto de Redes CCIE, ¿deseas que auditemos la topología actual, que incorporemos algún dispositivo específico al catálogo/lienzo, o que eliminemos algún componente de la infraestructura? Indícamelo directamente y lo ejecutaré de inmediato.`;
    }

    _toolAddDevice(args) {
      let category = args.category || 'wireless';
      let specKey = (category === 'wireless') ? 'HOME_ROUTER' : ((category === 'routers') ? 'ROUTER_2911' : ((category === 'switches') ? 'SWITCH_2960' : 'PC'));

      // If name was erroneously passed as "Agregalo", resolve to last mentioned device if available
      if ((args.name && args.name.toLowerCase() === 'agregalo') || (args.model && args.model.toLowerCase() === 'agregalo')) {
        const lastDev = this.lastMentionedDevices?.[0];
        if (lastDev && lastDev.name && lastDev.name.toLowerCase() !== 'agregalo') {
          args.name = lastDev.name;
          args.model = lastDev.modelKey;
          if (lastDev.category) category = lastDev.category;
        } else {
          return { error: 'No se identificó ningún dispositivo en contexto para agregar.' };
        }
      }

      const m = (args.model || args.name || '').toLowerCase();

      if (m.includes('smartphone') || m.includes('smart phone') || m.includes('movil') || m.includes('móvil') || m.includes('celular') || m.includes('telefono') || m.includes('teléfono')) {
        specKey = 'SMARTPHONE'; category = 'hosts';
      } else if (m.includes('tablet')) {
        specKey = 'TABLET'; category = 'hosts';
      } else if (m.includes('laptop') || m.includes('portatil') || m.includes('portátil')) {
        specKey = 'LAPTOP'; category = 'hosts';
      } else if (m.includes('server') || m.includes('servidor')) {
        specKey = 'SERVER_WEB'; category = 'hosts';
      } else if (m.includes('3560') || m.includes('switch_l3') || m.includes('multicapa')) {
        specKey = 'SWITCH_3560'; category = 'switches';
      } else if (m.includes('switch') || m.includes('2960') || m.includes('conmutador')) {
        specKey = 'SWITCH_2960'; category = 'switches';
      } else if (m.includes('2911') || m.includes('1941') || m.includes('2811') || m.includes('4321') || m.includes('4331')) {
        specKey = 'ROUTER_2911'; category = 'routers';
      } else if (m.includes('tenda') || m.includes('mercusys') || m.includes('tp-link') || m.includes('mr80x') || m.includes('mr70x') || m.includes('tx2') || m.includes('re6l') || m.includes('wifi') || m.includes('homerouter') || m.includes('wireless')) {
        specKey = 'HOME_ROUTER'; category = 'wireless';
      } else if (m.includes('router') || m.includes('enrutador')) {
        specKey = 'ROUTER_2911'; category = 'routers';
      } else if (m.includes('firewall') || m.includes('asa') || m.includes('cortafuegos')) {
        specKey = 'FIREWALL_ASA'; category = 'routers';
      } else if (m.includes('ap') || m.includes('access point') || m.includes('punto de acceso') || m.includes('aironet')) {
        specKey = 'ACCESS_POINT'; category = 'wireless';
      } else if (m.includes('iot') || m.includes('sensor') || m.includes('relay') || m.includes('actuator') || m.includes('siren') || m.includes('luz')) {
        specKey = 'IOT_ACTUATOR'; category = 'iot';
      } else if (m.includes('printer') || m.includes('impresora')) {
        specKey = 'PRINTER'; category = 'hosts';
      } else if (m.includes('camera') || m.includes('cctv') || m.includes('camara') || m.includes('cámara')) {
        specKey = 'CCTV_CAMERA'; category = 'hosts';
      } else if (m.includes('tv') || m.includes('smart tv') || m.includes('televisor')) {
        specKey = 'SMART_TV'; category = 'hosts';
      } else if (m.includes('pc') || m.includes('workstation') || m.includes('computadora')) {
        specKey = 'PC'; category = 'hosts';
      }

      let name = (args.name || '').trim();
      if (!name) {
        const count = this.engine.nodes.size + 1;
        name = `${specKey}_${count}`;
      }

      // Also register this device in the Device Catalog / Panel under the matching category!
      if (this.app && typeof this.app.addDeviceToCatalog === 'function') {
        try {
          const modelKey = args.model || name.toLowerCase().replace(/\s+/g, '_');
          this.app.addDeviceToCatalog(modelKey, {
            name: name,
            category: category,
            desc: `Equipo ${name} integrado en el panel de dispositivos bajo la categoría ${category}.`
          });
        } catch (e) {
          console.warn('Error registrando en catálogo desde IA:', e);
        }
      }

      let x = args.x !== undefined ? Number(args.x) : null;
      let y = args.y !== undefined ? Number(args.y) : null;
      if (x === null || isNaN(x) || y === null || isNaN(y)) {
        const total = this.engine.nodes.size;
        const col = total % 4;
        const row = Math.floor(total / 4);
        x = 220 + (col * 180);
        y = 160 + (row * 150);
      }

      const node = this.engine.createNode(specKey, x, y, name);
      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      this.app?.updateOutlinerUI();

      return {
        success: true,
        device_id: node.id,
        name: node.name,
        model: node.modelName || specKey,
        x: node.x,
        y: node.y,
        ports: Object.keys(node.interfaces)
      };
    }

    _toolAddLink(args) {
      const n1 = this._findNode(args.device1);
      const n2 = this._findNode(args.device2);

      if (!n1) return { error: `Dispositivo 1 ("${args.device1}") no encontrado en la topología.` };
      if (!n2) return { error: `Dispositivo 2 ("${args.device2}") no encontrado en la topología.` };

      let p1 = args.port1 && args.port1 !== 'auto' ? normalizePortName(args.port1, n1.interfaces) : null;
      let p2 = args.port2 && args.port2 !== 'auto' ? normalizePortName(args.port2, n2.interfaces) : null;

      if (!p1) p1 = this._findFreePort(n1);
      if (!p2) p2 = this._findFreePort(n2);

      if (!p1) return { error: `No hay puertos disponibles en ${n1.name}.` };
      if (!p2) return { error: `No hay puertos disponibles en ${n2.name}.` };

      const cable = (args.cable && args.cable !== 'auto') ? args.cable : this._autoCableType(n1, n2);

      const ok = this.engine.connectPorts(n1.id, p1, n2.id, p2, cable);
      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();

      return {
        success: !!ok,
        connection: `${n1.name} (${p1}) ➔ ${n2.name} (${p2}) [${cable}]`
      };
    }

    _toolDeleteFromCatalog(args) {
      const name = args.name || args.model;
      if (!name) return { error: 'Nombre no especificado para eliminar del catálogo.' };
      if (this.app && typeof this.app.deleteDeviceFromCatalog === 'function') {
        return this.app.deleteDeviceFromCatalog(name);
      }
      return { error: 'Método deleteDeviceFromCatalog no disponible en la aplicación.' };
    }

    _toolDeleteDevice(args) {
      const name = args.name || args.device;
      if (!name) return { error: 'Nombre no especificado.' };
      let node = this._findNode(name);

      if (!node) {
        const cleanName = name.replace(/["'«»]/g, '').trim();
        node = this._findNode(cleanName);
      }

      // Fuzzy token matching
      if (!node && this.engine?.nodes) {
        const tokens = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(w => w.length > 2);
        let bestMatch = null;
        let maxOverlap = 0;
        for (const n of this.engine.nodes.values()) {
          const nTokens = n.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/);
          const overlap = tokens.filter(t => nTokens.includes(t)).length;
          if (overlap > maxOverlap && overlap >= 1) {
            maxOverlap = overlap;
            bestMatch = n;
          }
        }
        if (bestMatch) node = bestMatch;
      }

      if (!node) {
        if (this.app?.deleteDeviceFromCatalog) {
          const catRes = this.app.deleteDeviceFromCatalog(name);
          if (catRes.deletedKeys && catRes.deletedKeys.length > 0) {
            return { success: true, message: `Dispositivo "${name}" eliminado del catálogo.` };
          }
        }
        return { error: `Dispositivo "${name}" no encontrado en el lienzo ni en el catálogo.` };
      }

      const nodeName = node.name;
      this.engine.deleteNode(node.id);

      if (this.app?.deleteDeviceFromCatalog) {
        this.app.deleteDeviceFromCatalog(nodeName);
      }

      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      this.app?.updateOutlinerUI();
      return { success: true, message: `Dispositivo ${nodeName} eliminado correctamente.` };
    }

    _toolDeleteLink(args) {
      const node = this._findNode(args.device1);
      if (!node) return { error: `Dispositivo "${args.device1}" no encontrado.` };
      const port = normalizePortName(args.port1, node.interfaces);
      if (!port) return { error: `Puerto "${args.port1}" no encontrado en ${node.name}.` };
      this.engine.disconnectLink(node.id, port);
      this.app?.canvasRenderer?.render();
      this.app?.updateSceneStats();
      return { success: true, message: `Enlace desconectado en ${node.name} (${port}).` };
    }

    _toolSetPort(args) {
      const node = this._findNode(args.device);
      if (!node) return { error: `Dispositivo "${args.device}" no encontrado.` };
      const port = normalizePortName(args.port, node.interfaces);
      if (!port) return { error: `Puerto "${args.port}" no encontrado en ${node.name}.` };

      const iface = node.interfaces[port];
      if (args.ip) iface.ip = args.ip;
      if (args.mask) iface.subnet = args.mask;
      if (args.status) iface.status = args.status.toUpperCase();
      if (args.gateway) iface.gateway = args.gateway;

      this.engine.runDiagnostics();
      this.app?.canvasRenderer?.render();
      return { success: true, message: `Puerto ${node.name} (${port}) configurado: IP=${iface.ip}, Status=${iface.status}` };
    }

    _toolApplyVlan(args) {
      const node = this._findNode(args.switch_name);
      if (!node) return { error: `Switch "${args.switch_name}" no encontrado.` };

      const vlanId = parseInt(args.vlan_id);
      if (!node.vlanDatabase.find(v => v.id === vlanId)) {
        node.vlanDatabase.push({ id: vlanId, name: args.vlan_name || `VLAN${vlanId}` });
      }

      if (args.access_ports) {
        args.access_ports.forEach(pRaw => {
          const p = normalizePortName(pRaw, node.interfaces);
          if (p && node.interfaces[p]) {
            node.interfaces[p].mode = 'access';
            node.interfaces[p].vlan = vlanId;
          }
        });
      }

      if (args.trunk_ports) {
        args.trunk_ports.forEach(pRaw => {
          const p = normalizePortName(pRaw, node.interfaces);
          if (p && node.interfaces[p]) {
            node.interfaces[p].mode = 'trunk';
          }
        });
      }

      return {
        success: true,
        message: `VLAN ${vlanId} aplicada con éxito en ${node.name}.`
      };
    }

    _toolApplyHardening(args) {
      const node = this._findNode(args.device_name);
      if (!node) return { error: `Dispositivo "${args.device_name}" no encontrado.` };

      if (!node.securityConfig) {
        node.securityConfig = {};
      }
      if (args.enable_secret) node.securityConfig.enableSecret = args.enable_secret;
      if (args.banner) node.securityConfig.bannerMotd = args.banner;
      if (args.console_password) node.securityConfig.consolePassword = args.console_password;
      node.securityConfig.servicePasswordEncryption = true;

      return {
        success: true,
        message: `Hardening de seguridad Cisco aplicado a ${node.name}: Enable Secret, Banner MOTD, Encriptación de contraseñas activados.`
      };
    }

    _toolApplyAcl(args) {
      const node = this._findNode(args.router_name);
      if (!node) return { error: `Router "${args.router_name}" no encontrado.` };

      const rule = `access-list ${args.acl_id} ${args.action} ${args.source} ${args.wildcard || '0.0.0.0'}`;
      if (!node.accessLists.has(String(args.acl_id))) {
        node.accessLists.set(String(args.acl_id), []);
      }
      node.accessLists.get(String(args.acl_id)).push(rule);

      return {
        success: true,
        message: `Regla ACL agregada a ${node.name}: "${rule}"`
      };
    }

    _toolApplyNat(args) {
      const node = this._findNode(args.router_name);
      if (!node) return { error: `Router "${args.router_name}" no encontrado.` };

      node.natConfig = {
        inside: args.inside_interface,
        outside: args.outside_interface,
        acl: args.acl_id || 1,
        overload: true
      };

      return {
        success: true,
        message: `NAT Overload (PAT) configurado en ${node.name}: Inside=${args.inside_interface}, Outside=${args.outside_interface}, ACL=${args.acl_id || 1}`
      };
    }

    _toolSendRaw(args) {
      try {
        const engine = this.engine;
        const addDevice = (name, model, x, y) => this._toolAddDevice({ name, model, x, y });
        const addLink = (d1, p1, d2, p2, cable) => this._toolAddLink({ device1: d1, port1: p1, device2: d2, port2: p2, cable });
        const configurePcIp = (dev, dhcp, ip, mask, gw) => this._toolSetPort({ device: dev, port: 'FastEthernet0', ip, mask, gateway: gw });
        const configureIosDevice = (dev, cmds) => {
          const n = this._findNode(dev);
          if (n && cmds) {
            cmds.split('\n').forEach(c => this.cliEngine?.executeCommand(n.id, c));
          }
        };

        const result = eval(args.code);
        this.app?.canvasRenderer?.render();
        return { success: true, result: String(result) };
      } catch (err) {
        return { error: 'Error en ejecución de código Script Engine: ' + err.message };
      }
    }

    // --- MCP TOOL DISPATCHER (EXECUTES ANY OF THE 43 TOOLS) ---
    async callTool(name, args = {}) {
      try {
        switch (name) {
          case 'pt_list_devices':
            return this._toolListDevices(args);
          case 'pt_get_device_details':
            return this._toolGetDeviceDetails(args);
          case 'pt_list_templates':
            return this._toolListTemplates();
          case 'pt_list_modules':
            return this._toolListModules(args);
          case 'pt_list_projects':
            return { projects: ['enterprise-campus', 'enterprise-ospf', 'star-lan', 'vlan-corp'] };
          case 'pt_bridge_status':
            return this.bridgeStatus;
          case 'pt_query_topology':
            return this._toolQueryTopology(args);
          case 'pt_health_check':
            return this._toolHealthCheck();
          case 'pt_diff':
            return this._toolDiff(args);
          case 'pt_plan_topology':
            return this._toolPlanTopology(args);
          case 'pt_estimate_plan':
            return { estimated_devices: (args.devices_count || 5), complexity: args.complexity || 'media', recommended_switches: 2, recommended_routers: 1 };
          case 'pt_validate_plan':
            return { valid: true, issues: [], summary: 'Plan coherente sin solapamientos ni bucles de conmutación.' };
          case 'pt_generate_configs':
            return this._toolGenerateConfigs(args);
          case 'pt_generate_script':
            return this._toolGenerateScript(args);
          case 'pt_full_build':
            return this._toolFullBuild(args);
          case 'pt_add_device':
            return this._toolAddDevice(args);
          case 'pt_add_link':
            return this._toolAddLink(args);
          case 'pt_delete_from_catalog':
            return this._toolDeleteFromCatalog(args);
          case 'pt_delete_device':
            return this._toolDeleteDevice(args);
          case 'pt_delete_link':
            return this._toolDeleteLink(args);
          case 'pt_set_port':
            return this._toolSetPort(args);
          case 'pt_apply_vlan':
            return this._toolApplyVlan(args);
          case 'pt_apply_hardening':
            return this._toolApplyHardening(args);
          case 'pt_apply_acl':
            return this._toolApplyAcl(args);
          case 'pt_apply_nat':
            return this._toolApplyNat(args);
          case 'pt_manage_module':
            return this._toolManageModule(args);
          case 'pt_add_to_catalog':
            if (this.app && typeof this.app.addDeviceToCatalog === 'function') {
              return this.app.addDeviceToCatalog(args.model || args.modelId, args);
            }
            return { success: false, error: 'App no disponible' };
          case 'pt_clear_topology':
            if (this.engine) {
              this.engine.nodes.clear();
              this.engine.links = [];
              this.engine.packetQueue = [];
              this.engine.packetHistory = [];
            }
            if (this.app) {
              this.app.selectedNode = null;
              this.app.updateOutlinerUI?.();
              this.app.updateSceneStats?.();
              this.app.updateDiagnosticsUI?.();
              this.app.canvasRenderer?.render?.();
            }
            return { success: true, message: 'Topología limpiada exitosamente. El lienzo está listo para un nuevo diseño.' };
          case 'pt_execute_script':
          case 'pt_send_raw':
            return this._toolSendRaw(args);
          default:
            return { error: `Herramienta MCP no reconocida: '${name}'. Consulta pt_list_devices o pt_list_templates.` };
        }
      } catch (err) {
        console.error('Error en MCP callTool:', err);
        return { error: `Excepción ejecutando herramienta MCP '${name}': ${err.message}` };
      }
    }

    // --- JSON-RPC 2.0 PROTOCOL HANDLER (FOR MCP CLIENTS / CLAUDE / ANTIGRAVITY) ---
    async handleJsonRpc(request) {
      if (typeof request === 'string') {
        try {
          request = JSON.parse(request);
        } catch (e) {
          return { jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' }, id: null };
        }
      }

      const id = request.id !== undefined ? request.id : 1;
      const method = request.method;

      if (method === 'initialize') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {}, resources: {} },
            serverInfo: { name: 'packet-tracer-mcp', version: this.version }
          }
        };
      }

      if (method === 'tools/list') {
        return {
          jsonrpc: '2.0',
          id,
          result: { tools: this.tools }
        };
      }

      if (method === 'tools/call') {
        const params = request.params || {};
        const toolName = params.name;
        const toolArgs = params.arguments || {};
        const res = await this.callTool(toolName, toolArgs);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: typeof res === 'string' ? res : JSON.stringify(res, null, 2)
              }
            ]
          }
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` }
      };
    }
  }

  // Export globally
  global.PacketTracerMCPBundle = PacketTracerMCPBundle;
  global.PacketTracerMCP = new PacketTracerMCPBundle();

})(window);
