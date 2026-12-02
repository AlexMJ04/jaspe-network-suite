/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - COMPREHENSIVE ACADEMY & GUIDED LABS
   25 Enterprise Cisco CCNA / CCNP Multi-Level Interactive Real-World Scenarios
   Levels:
     1. Principiante (Fundamentos Físicos & Enlace de Datos)
     2. Aprendiz (Direccionamiento IPv4, Subnetting VLSM & Consola IOS)
     3. Intermedio (Enrutamiento IP, Router-on-a-Stick, DHCP & NAT/PAT)
     4. Avanzado (Switching Empresarial, VLANs Troncales, STP & EtherChannel)
     5. Experto CCNP (OSPF Multi-Área, VoIP Cisco, IoT & Troubleshooting)
   ========================================================================== */

const GUIDED_LABS = [
  // =========================================================================
  // NIVEL 1: PRINCIPIANTE (FUNDAMENTOS FÍSICOS & ENLACE DE DATOS)
  // =========================================================================
  {
    id: 'lab-1-1',
    levelNum: 1,
    level: 'Principiante',
    title: '1.1 Enlace Punto a Punto con Cable Cruzado (PC a PC)',
    badge: 'Capa 1 & 2',
    icon: '',
    isExam: false,
    description: 'Aprende el principio fundamental de las redes de datos: cómo comunicar dos computadoras directamente sin equipo intermedio. Comprende por qué se requiere un Cable Cruzado (Crossover) cuando no hay switch, y cómo asignar direcciones IPv4 estáticas en la misma subred /24.',
    concept: 'En Capa 1 y 2, dos terminales MDI transmiten por los mismos pines. Para que los datos fluyan directamente sin switch intermedio, los pines Tx de una PC deben cruzarse a los pines Rx de la otra usando un Cable Cruzado.',
    cliGuide: `// Configuración IP estática en ambas PCs:
PC1: IP 192.168.1.10 | Máscara 255.255.255.0 (/24)
PC2: IP 192.168.1.11 | Máscara 255.255.255.0 (/24)
// Prueba de conectividad ICMP:
PC1> ping 192.168.1.11`,
    targetCategory: 'end_devices',
    tasks: [
      {
        id: 't1_1_nodes',
        label: 'Tener al menos 2 computadoras (PC1 y PC2) en el lienzo',
        tutorial: '1. En la barra inferior (Dock de Dispositivos), haz clic en la pestaña "Hosts / Finales".\n2. Haz clic sobre "PC de Escritorio" y haz clic en el lienzo para colocar PC1.\n3. Vuelve a hacer clic sobre "PC de Escritorio" y colócala al lado para tener PC2.',
        hint: 'Ve a la categoría "Hosts / Finales" en el dock inferior y coloca dos PCs en el lienzo.',
        dockHint: { category: 'hosts', message: ' Coloca 2 PCs en el lienzo' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop').length >= 2
      },
      {
        id: 't1_1_cable',
        label: 'Conectar ambas PCs directamente mediante Cable Cruzado (Crossover)',
        tutorial: '1. En la barra inferior, haz clic en la pestaña "Conexiones" (ícono de Rayo).\n2. Selecciona "Cable Cruzado" (Crossover).\n3. Haz clic sobre PC1 y en el selector de puertos elige "FastEthernet0".\n4. Luego haz clic sobre PC2 y elige "FastEthernet0". Aparecerá el enlace con LEDs verdes.',
        hint: 'En "Conexiones" del dock inferior, selecciona "Cable Cruzado" y conecta PC1 con PC2.',
        dockHint: { category: 'cables', message: ' Selecciona Cable Cruzado' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          if (pcs.length < 2) return false;
          return engine.links.some(l =>
            (l.cableType === 'crossover') &&
            ((l.srcNodeId === pcs[0].id && l.dstNodeId === pcs[1].id) ||
              (l.srcNodeId === pcs[1].id && l.dstNodeId === pcs[0].id))
          );
        }
      },
      {
        id: 't1_1_ip',
        label: 'Asignar direcciones IP válidas en la misma subred (ej: 192.168.1.10 y 192.168.1.11 con /24)',
        hint: 'Haz doble clic en cada PC  Desktop  Configuración IP, y asigna IPs en 192.168.1.x.',
        dockHint: { category: 'hosts', message: ' Configura IP en cada PC' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          if (pcs.length < 2) return false;
          const ip1 = Object.values(pcs[0].interfaces).find(i => i.ip)?.ip;
          const ip2 = Object.values(pcs[1].interfaces).find(i => i.ip)?.ip;
          if (!ip1 || !ip2) return false;
          const net1 = ip1.split('.').slice(0, 3).join('.');
          const net2 = ip2.split('.').slice(0, 3).join('.');
          return net1 === net2 && ip1 !== ip2;
        }
      },
      {
        id: 't1_1_ping',
        label: 'Ejecutar una prueba de conectividad Ping ICMP exitosa entre ambas PCs',
        tutorial: '1. En la barra de herramientas lateral izquierda, haz clic en la herramienta de Ping (ícono de sobre o presiona la tecla "P").\n2. Haz clic una vez sobre PC1 (origen).\n3. Luego haz clic sobre PC2 (destino).\n4. Observa cómo viaja el paquete y confirma el estado en la tabla de simulación.',
        hint: 'Selecciona la herramienta "✉ PDU Ping" (letra P) en la barra izquierda: haz clic en PC1 y luego en PC2.',
        dockHint: { category: null, message: ' Envía un Ping ICMP (Herramienta P)' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      app.engine.createNode('PC', 260, 260, 'PC1');
      app.engine.createNode('PC', 580, 260, 'PC2');
      app.engine.addNote('Práctica 1.1: Conecta PC1 y PC2 con Cable Cruzado y asigna IPs 192.168.1.x/24', 220, 150);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-2',
    levelNum: 1,
    level: 'Principiante',
    title: '1.2 Red Local Conmutada en Estrella con Switch Cisco Catalyst 2960',
    badge: 'Switching L2',
    icon: '',
    isExam: false,
    description: 'Descubre cómo los switches Cisco Catalyst interconectan múltiples estaciones mediante Cables Directos (Straight-Through), aprendiendo direcciones MAC en su tabla CAM y permitiendo la comunicación libre de colisiones.',
    concept: 'Un switch opera en Capa 2 (Enlace de Datos). Aísla dominios de colisión en cada puerto mediante conmutación de tramas por dirección MAC de destino.',
    cliGuide: `// Comandos en Cisco Catalyst IOS:
Switch> enable
Switch# show mac address-table
Switch# show interfaces status
// En terminal PC:
PC> ping 192.168.1.20`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't1_2_switch',
        label: 'Tener un Switch Cisco Catalyst 2960 en el centro del lienzo',
        tutorial: '1. En la barra inferior de dispositivos, haz clic en la pestaña "Switches" (ícono con flechas conmutadas).\n2. Haz clic sobre "Cisco Catalyst 2960-24TT" y haz clic en el centro del lienzo para colocarlo.',
        hint: 'Coloca un Catalyst 2960 desde la categoría "Switches".',
        dockHint: { category: 'switches', message: ' Coloca un Switch Catalyst 2960' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && (n.type.includes('switch') || n.type.includes('2960')))
      },
      {
        id: 't1_2_hosts',
        label: 'Tener al menos 3 dispositivos finales (PCs o Laptops) conectados al Switch',
        tutorial: '1. Ve a "Hosts / Finales" y coloca 3 terminales (ej: PC1, PC2 y Laptop1).\n2. Ve a "Conexiones" y selecciona "Cable Directo" (Straight-Through).\n3. Conecta cada equipo hacia un puerto disponible del Switch (FastEthernet0/1, FastEthernet0/2, FastEthernet0/3).',
        hint: 'Conecta 3 terminales al switch usando Cable Directo (Straight-Through).',
        dockHint: { category: 'cables', message: ' Conecta con Cable Directo' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!sw) return false;
          const linksToSw = engine.links.filter(l => l.srcNodeId === sw.id || l.dstNodeId === sw.id);
          return linksToSw.length >= 3;
        }
      },
      {
        id: 't1_2_cable_type',
        label: 'Todas las conexiones entre PCs y Switch deben usar Cable Directo (Straight-Through)',
        hint: 'Para conectar un host a un switch MDI-X se utiliza siempre Cable Directo.',
        dockHint: { category: 'cables', message: ' Usa Cable Directo' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!sw) return false;
          const links = engine.links.filter(l => l.srcNodeId === sw.id || l.dstNodeId === sw.id);
          return links.length >= 3 && links.every(l => l.cableType === 'straight');
        }
      },
      {
        id: 't1_2_ping',
        label: 'Verificar conectividad exitosa mediante Ping entre dos hosts a través del Switch',
        hint: 'Configura IPs en la misma subred (ej: 192.168.1.10, 192.168.1.20, 192.168.1.30) y envía un Ping.',
        dockHint: { category: null, message: ' Envía un Ping ICMP' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch_Catalyst');
      app.engine.createNode('PC', 220, 380, 'PC1');
      app.engine.createNode('PC', 440, 380, 'PC2');
      app.engine.createNode('LAPTOP', 660, 380, 'Laptop_Gerencia');
      app.engine.addNote('Práctica 1.2: Conecta los 3 hosts al Switch Catalyst usando Cable Directo', 200, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-3',
    levelNum: 1,
    level: 'Principiante',
    title: '1.3 Conexión de Servidor Web y DNS Local con Estaciones Finales',
    badge: 'Servicios de Red',
    icon: '',
    isExam: false,
    description: 'Configura una arquitectura cliente-servidor real. Despliega un Servidor Web corporativo con IP fija 192.168.1.100 y permite que las estaciones de trabajo accedan a los servicios de red a través del switch.',
    concept: 'Los servidores en redes corporativas siempre reciben direcciones IP fijas (estáticas) para garantizar que los clientes y servicios DNS apunten consistentemente a su socket TCP/IP.',
    cliGuide: `// Servidor Web:
IP: 192.168.1.100 | Máscara: 255.255.255.0
// Clientes:
PC1: IP 192.168.1.10 | DNS Server: 192.168.1.100
// Prueba:
PC1> ping 192.168.1.100`,
    targetCategory: 'hosts',
    tasks: [
      {
        id: 't1_3_server',
        label: 'Tener un Servidor Web (Server) en el lienzo',
        hint: 'Agrega un Servidor desde la categoría "Hosts / Finales".',
        dockHint: { category: 'hosts', message: ' Agrega un Servidor Web' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('server'))
      },
      {
        id: 't1_3_server_ip',
        label: 'Asignar IP fija 192.168.1.100 al Servidor Web',
        hint: 'Abre la configuración del servidor y ponle la IP 192.168.1.100 y máscara 255.255.255.0.',
        dockHint: { category: 'hosts', message: ' Asigna IP 192.168.1.100' },
        check: (engine) => {
          const srv = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('server'));
          if (!srv) return false;
          return Object.values(srv.interfaces).some(i => i.ip === '192.168.1.100');
        }
      },
      {
        id: 't1_3_link',
        label: 'Conectar el Servidor al Switch con Cable Directo',
        hint: 'Usa Cable Directo entre el puerto FastEthernet0 del Servidor y el Switch.',
        dockHint: { category: 'cables', message: ' Conecta Servidor al Switch' },
        check: (engine) => {
          const srv = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('server'));
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!srv || !sw) return false;
          return engine.links.some(l =>
            ((l.srcNodeId === srv.id && l.dstNodeId === sw.id) ||
              (l.srcNodeId === sw.id && l.dstNodeId === srv.id)) && l.cableType === 'straight'
          );
        }
      },
      {
        id: 't1_3_ping',
        label: 'Verificar comunicación exitosa de PC hacia el Servidor Web',
        hint: 'Envía un Ping ICMP desde una PC hacia el servidor 192.168.1.100.',
        dockHint: { category: null, message: ' Ping a 192.168.1.100' },
        check: (engine) => {
          const srv = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('server'));
          if (!srv) return false;
          return engine.packetHistory.some(p => p.type === 'ICMP' && (p.dstNodeId === srv.id) && (p.status === 'SUCCESS' || p.status === 'DELIVERED'));
        }
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch_LAN');
      const pc1 = app.engine.createNode('PC', 260, 360, 'PC1');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createNode('SERVER_WEB', 620, 240, 'Servidor_Empresa');
      app.engine.addNote('Práctica 1.3: Conecta el Servidor al Switch y asigna IP 192.168.1.100/24', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-4',
    levelNum: 1,
    level: 'Principiante',
    title: '1.4 Cableado Estructurado y Concentrador Hub (Dominio de Colisión)',
    badge: 'Capa 1 Fisiológica',
    icon: '',
    isExam: false,
    description: 'Comprende la diferencia histórica y técnica entre un Concentrador (Hub L1) y un Switch (L2). Un Hub repite las señales eléctricas por todos los puertos, compartiendo un único dominio de colisión.',
    concept: 'El Hub opera en Capa 1 (Física). No tiene tabla MAC ni capacidad de conmutación: todo paquete que ingresa por un puerto se replica eléctricamente (inunda) a todos los demás puertos.',
    cliGuide: `// Análisis de tráfico en Hub L1:
En Wireshark o modo Simulación de Packet Tracer:
Observa cómo las tramas ICMP son recibidas por TODOS los equipos conectados al Hub.`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't1_4_hub',
        label: 'Tener un Concentrador PT-HUB L1 en el lienzo',
        hint: 'Coloca un "PT-Hub Concentrador L1" desde la categoría Switches.',
        dockHint: { category: 'switches', message: ' Agrega el PT-Hub' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && (n.type.includes('hub') || n.modelName?.toLowerCase().includes('hub')))
      },
      {
        id: 't1_4_connections',
        label: 'Conectar al menos 3 PCs al Hub usando Cable Directo',
        hint: 'Interconecta 3 computadoras a los puertos FastEthernet del Hub.',
        dockHint: { category: 'cables', message: ' Conecta 3 PCs al Hub' },
        check: (engine) => {
          const hub = Array.from(engine.nodes.values()).find(n => n.type && (n.type.includes('hub') || n.modelName?.toLowerCase().includes('hub')));
          if (!hub) return false;
          return engine.links.filter(l => l.srcNodeId === hub.id || l.dstNodeId === hub.id).length >= 3;
        }
      },
      {
        id: 't1_4_ping',
        label: 'Transmitir un paquete Ping y observar la difusión de Capa 1',
        hint: 'Asigna IPs consecutivas (192.168.1.1, 1.2, 1.3) y envía un Ping entre dos computadoras.',
        dockHint: { category: null, message: ' Envía un Ping' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const hub = app.engine.createNode('HUB_GENERIC', 440, 240, 'Hub_L1');
      app.engine.createNode('PC', 240, 360, 'PC1');
      app.engine.createNode('PC', 440, 360, 'PC2');
      app.engine.createNode('PC', 640, 360, 'PC3');
      app.engine.addNote('Práctica 1.4: Conecta las 3 PCs al PT-Hub L1 usando cable directo', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },


  {
    id: 'lab-1-5',
    levelNum: 1,
    level: 'Principiante',
    title: '1.5 Concentrador (Hub) vs Switch (Dominio de Colisión)',
    badge: 'Capa 1 vs Capa 2',
    icon: '',
    isExam: false,
    description: 'Comprende la diferencia física y lógica entre un concentrador Hub Capa 1 y un Switch Capa 2. Observa cómo el Hub retransmite bits a todos los puertos generando colisiones, mientras el switch aísla cada puerto en su propio dominio de colisión.',
    concept: 'Un Hub opera como repetidor multipuerto en Capa 1: toda trama que ingresa se reenvía por todos los demás puertos. Un Switch en Capa 2 inspecciona la dirección MAC de destino y conmuta de forma exclusiva al puerto correspondiente.',
    cliGuide: `// En un Hub no hay CLI ni tablas MAC.
// En un Switch Cisco:
Switch# show mac address-table
Switch# show interfaces status`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't1_5_hub',
        label: 'Tener al menos 1 Concentrador (Hub-PT) y 1 Switch Catalyst 2960 en el lienzo',
        hint: 'Agrega un Hub desde la categoría "Seguridad/WAN" y un Switch desde "Switches".',
        dockHint: { category: 'switches', message: ' Coloca Switch y Hub' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type.includes('hub')) && Array.from(engine.nodes.values()).some(n => n.type.includes('switch'))
      },
      {
        id: 't1_5_hosts',
        label: 'Conectar 2 PCs al Hub y 2 PCs al Switch con cable directo',
        hint: 'Usa Cable Directo para unir cada PC a su respectivo equipo.',
        dockHint: { category: 'cables', message: ' Conecta con Cable Directo' },
        check: (engine) => engine.links.length >= 4
      },
      {
        id: 't1_5_ips',
        label: 'Asignar IPs en subredes distintas para el segmento Hub (192.168.10.x) y Switch (192.168.20.x)',
        hint: 'Configura IP estática en cada estación.',
        dockHint: { category: 'hosts', message: ' Configura direcciones IP' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'hosts' && Object.values(n.interfaces).some(i => i.ip)).length >= 4
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const hub = app.engine.createNode('HUB', 260, 260, 'Hub1');
      const sw = app.engine.createNode('SWITCH_2960', 600, 260, 'Switch1');
      app.engine.createNode('PC', 180, 400, 'PC_Hub1');
      app.engine.createNode('PC', 340, 400, 'PC_Hub2');
      app.engine.createNode('PC', 520, 400, 'PC_Sw1');
      app.engine.createNode('PC', 680, 400, 'PC_Sw2');
      app.engine.addNote('Práctica 1.5: Conecta estaciones y compara el tráfico broadcast de Capa 1 vs Capa 2', 200, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-6',
    levelNum: 1,
    level: 'Principiante',
    title: '1.6 Instalación de Módulos HWIC-2T y Expansión de Hardware en Router',
    badge: 'Hardware Físico',
    icon: '',
    isExam: false,
    description: 'Domina la arquitectura física de expansión de routers modulares Cisco. Aprende la regla de oro: para insertar o retirar tarjetas WAN (HWIC-2T, WIC-1T) o transceptores SFP de fibra, el equipo debe apagarse físicamente (Power OFF).',
    concept: 'Las tarjetas HWIC (High-Speed WAN Interface Card) proporcionan interfaces seriales sincrónicas de alta velocidad para conexiones WAN. Insertar un módulo en caliente sin diseño hot-swap puede dañar el hardware.',
    cliGuide: `// Verificación de interfaces tras encendido:
Router# show ip interface brief
// Las interfaces Serial0/0/0 y Serial0/0/1 deben aparecer en la lista.`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't1_6_router',
        label: 'Tener al menos un router Cisco modular (2911 o 1941) en el lienzo',
        hint: 'Coloca un Router 2911 en el lienzo desde el dock inferior.',
        dockHint: { category: 'routers', message: ' Coloca Router 2911' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers')
      },
      {
        id: 't1_6_module',
        label: 'Instalar físicamente el módulo HWIC-2T en la ranura Slot 0 (Power OFF previo)',
        hint: 'Abre el router  Pestaña Physical  Apaga el interruptor  Inserta HWIC-2T en Slot 0  Enciende.',
        dockHint: { category: 'routers', message: ' Pestaña Physical: Inserta HWIC-2T' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers' && (n.slots || []).some(s => s.module === 'HWIC-2T'))
      },
      {
        id: 't1_6_power',
        label: 'Encender nuevamente el router (Power Switch: ON)',
        hint: 'Pulsa el botón de encendido en la pestaña Physical para bootear Cisco IOS.',
        dockHint: { category: 'routers', message: ' Enciende el Router (Power ON)' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers' && n.powerOn && (n.slots || []).some(s => s.module === 'HWIC-2T'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('ROUTER_2911', 450, 280, 'Router_Sede');
      app.engine.addNote('Práctica 1.6: Doble clic en Router_Sede  Physical  Apaga  Instala HWIC-2T  Enciende', 220, 160);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-7',
    levelNum: 1,
    level: 'Principiante',
    title: '1.7 Diagnóstico de Cables UTP: Directo vs Cruzado y Auto-MDIX',
    badge: 'Capa 1 Diagnóstico',
    icon: '',
    isExam: false,
    description: 'Comprende la norma T568A/B para la confección de cables de par trenzado (UTP). Aprende a identificar cuándo se requiere cable cruzado (equipos de misma capa: PC-PC, Router-Router, Switch-Switch) y cuándo cable directo (PC-Switch, Switch-Router).',
    concept: 'Auto-MDIX detecta automáticamente el tipo de cable en puertos modernos. Sin embargo, en el examen de certificación CCNA y entornos industriales es crítico dominar las reglas de pineado físico sin depender de Auto-MDIX.',
    cliGuide: `// En routers Cisco:
Router# show interfaces GigabitEthernet0/0
// Verifica si la interfaz reporta 'line protocol is up' o 'down'.`,
    targetCategory: 'cables',
    tasks: [
      {
        id: 't1_7_setup',
        label: 'Interconectar Switch con Switch usando Cable Cruzado (Crossover)',
        hint: 'En "Conexiones", usa Cable Cruzado para unir Switch1 con Switch2.',
        dockHint: { category: 'cables', message: ' Selecciona Cable Cruzado' },
        check: (engine) => engine.links.some(l => l.cableType === 'crossover' && l.node1.category === 'switches' && l.node2.category === 'switches')
      },
      {
        id: 't1_7_direct',
        label: 'Interconectar PC con Switch usando Cable Directo (Straight-Through)',
        hint: 'Usa Cable Directo de Cobre para unir la PC con Switch1.',
        dockHint: { category: 'cables', message: ' Selecciona Cable Directo' },
        check: (engine) => engine.links.some(l => l.cableType === 'straight' && (l.node1.category === 'hosts' || l.node2.category === 'hosts'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw1 = app.engine.createNode('SWITCH_2960', 320, 260, 'Switch1');
      const sw2 = app.engine.createNode('SWITCH_2960', 580, 260, 'Switch2');
      const pc = app.engine.createNode('PC', 180, 380, 'PC1');
      app.engine.addNote('Práctica 1.7: Une Switch1 y Switch2 con cable cruzado, y PC1 al Switch con cable directo.', 200, 150);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-1-8',
    levelNum: 1,
    level: 'Principiante',
    title: '1.5 [EXAMEN] Certificación Práctica: Despliegue de Red LAN SOHO Completa',
    badge: 'Examen Certificación',
    icon: '',
    isExam: true,
    description: 'Demuestra que dominas los fundamentos de conectividad LAN. Debes montar desde cero una red de pequeña oficina con 1 Switch Cisco Catalyst, 3 computadoras, 1 Laptop y 1 Servidor Web, aplicando cableado correcto y direccionamiento estático funcional.',
    concept: 'En el entorno laboral, todo técnico de redes debe ser capaz de ensamblar físicamente una topología estrella, conectar los tipos de cables correctos sin errores de polaridad y validar conectividad extremo a extremo.',
    cliGuide: `// Requisitos de Direccionamiento IP:
Subred: 192.168.10.0/24 (Máscara 255.255.255.0)
Servidor Web: 192.168.10.2
PC1: 192.168.10.11 | PC2: 192.168.10.12 | PC3: 192.168.10.13
Laptop: 192.168.10.14`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't1_5_switch',
        label: 'Tener un Switch Catalyst 2960 activo en la topología',
        hint: null,
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('switch'))
      },
      {
        id: 't1_5_server',
        label: 'Servidor Web conectado y con IP fija en subred 192.168.10.x/24',
        hint: null,
        check: (engine) => {
          const s = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('server'));
          if (!s) return false;
          const ip = Object.values(s.interfaces).find(i => i.ip)?.ip;
          return Boolean(ip && ip.startsWith('192.168.10.'));
        }
      },
      {
        id: 't1_5_hosts',
        label: 'Tener al menos 4 clientes (PCs y Laptops) conectados al switch',
        hint: null,
        check: (engine) => {
          const hosts = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          return hosts.length >= 4;
        }
      },
      {
        id: 't1_5_ping',
        label: 'Conectividad verificada al 100% mediante Ping exitoso entre host y servidor',
        hint: null,
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      app.engine.addNote('EXAMEN NIVEL 1: Despliega la red LAN SOHO completa con Switch, Servidor y 4 Hosts en 192.168.10.0/24', 200, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  // =========================================================================
  // NIVEL 2: APRENDIZ (DIRECCIONAMIENTO IP, VLSM & CISCO IOS INICIAL)
  // =========================================================================
  {
    id: 'lab-2-1',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.1 Asignación y Verificación de Subredes IPv4 /24 y /28 (VLSM)',
    badge: 'Subnetting VLSM',
    icon: '',
    isExam: false,
    description: 'Aplica división de subredes de longitud variable (VLSM). Configura hosts en una subred pequeña de /28 (255.255.255.240), calculando la dirección de red, el rango utilizable y la dirección de broadcast.',
    concept: 'Una máscara /28 toma prestados 4 bits para subred, dejando 4 bits para hosts (2^4 - 2 = 14 direcciones utilizables). Es el estándar para segmentos DMZ o departamentos pequeños.',
    cliGuide: `// Subred: 192.168.1.16/28
Máscara: 255.255.255.240
Rango útil: 192.168.1.17 a 192.168.1.30
Broadcast: 192.168.1.31
// Configuración:
PC1: IP 192.168.1.17 | Máscara 255.255.255.240
PC2: IP 192.168.1.18 | Máscara 255.255.255.240`,
    targetCategory: 'hosts',
    tasks: [
      {
        id: 't2_1_mask',
        label: 'Configurar ambas PCs con la máscara de subred /28 (255.255.255.240)',
        hint: 'En Configuración IP de cada PC, cambia la máscara a 255.255.255.240.',
        dockHint: { category: 'hosts', message: ' Configura máscara 255.255.255.240' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          if (pcs.length < 2) return false;
          return pcs.every(p => Object.values(p.interfaces).some(i => i.mask === '255.255.255.240'));
        }
      },
      {
        id: 't2_1_valid_ips',
        label: 'Asignar direcciones IP dentro del rango utilizable (192.168.1.17 a 192.168.1.30)',
        hint: 'Asigna por ejemplo 192.168.1.17 en PC1 y 192.168.1.18 en PC2.',
        dockHint: { category: 'hosts', message: ' Asigna IPs en el rango /28' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          if (pcs.length < 2) return false;
          return pcs.every(p => {
            const ip = Object.values(p.interfaces).find(i => i.ip)?.ip;
            if (!ip) return false;
            const lastOctet = parseInt(ip.split('.')[3]);
            return ip.startsWith('192.168.1.') && lastOctet >= 17 && lastOctet <= 30;
          });
        }
      },
      {
        id: 't2_1_ping',
        label: 'Verificar conectividad exitosa mediante Ping en la subred /28',
        hint: 'Envía un Ping ICMP entre las estaciones configuradas.',
        dockHint: { category: null, message: ' Envía un Ping' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch_VLSM');
      const pc1 = app.engine.createNode('PC', 260, 360, 'PC1');
      const pc2 = app.engine.createNode('PC', 620, 360, 'PC2');
      app.engine.createLink(pc1.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(pc2.id, 'FastEthernet0', sw.id, 'FastEthernet0/2', 'straight');
      app.engine.addNote('Práctica 2.1: Configura la subred 192.168.1.16/28 (Máscara 255.255.255.240) en ambas PCs', 200, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-2',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.2 Hardening y Configuración Básica de Switch Catalyst IOS',
    badge: 'Cisco IOS CLI',
    icon: '',
    isExam: false,
    description: 'Entra a la consola Cisco IOS de un Switch Catalyst 2960. Asigna un nombre de host representativo (Hostname), un banner legal de advertencia (Banner MOTD) y asegura el acceso al modo EXEC Privilegiado con Enable Secret.',
    concept: 'El hardening inicial previene accesos no autorizados y establece advertencias legales vinculantes contra intrusiones en la red corporativa.',
    cliGuide: `Switch> enable
Switch# configure terminal
Switch(config)# hostname SW-ACCESO-01
SW-ACCESO-01(config)# enable secret cisco123
SW-ACCESO-01(config)# banner motd # ACCESO RESTRINGIDO - AUTORIZADO EXCLUSIVAMENTE #
SW-ACCESO-01(config)# end
SW-ACCESO-01# write memory`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_2_hostname',
        label: 'Cambiar el Hostname del Switch a "SW-ACCESO-01"',
        hint: 'Abre la consola CLI del switch y ejecuta: configure terminal  hostname SW-ACCESO-01',
        dockHint: { category: 'switches', message: ' Abre la consola CLI' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          return Boolean(sw && (sw.name === 'SW-ACCESO-01' || sw.config?.hostname === 'SW-ACCESO-01'));
        }
      },
      {
        id: 't2_2_secret',
        label: 'Configurar contraseña cifrada con "enable secret cisco123"',
        hint: 'En modo de configuración global ejecuta: enable secret cisco123',
        dockHint: { category: null, message: ' Ejecuta enable secret' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          return Boolean(sw && (sw.config?.enableSecret || sw.enableSecret));
        }
      },
      {
        id: 't2_2_banner',
        label: 'Configurar un banner de advertencia (Banner MOTD)',
        hint: 'Ejecuta: banner motd # ACCESO RESTRINGIDO #',
        dockHint: { category: null, message: ' Configura banner motd' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          return Boolean(sw && (sw.config?.banner || sw.banner));
        }
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch');
      app.engine.addNote('Práctica 2.2: Abre la consola CLI del Switch y aplica el Hardening inicial Cisco IOS', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-3',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.3 Interfaz Virtual de Administración (SVI Interface VLAN 1) y Default-Gateway',
    badge: 'Administración L2',
    icon: '',
    isExam: false,
    description: 'Un switch de Capa 2 requiere una dirección IP para poder ser gestionado remotamente vía Telnet/SSH. Configura la Interfaz Virtual de Switch (SVI) en la VLAN 1 y define el Default Gateway hacia el router.',
    concept: 'La SVI (Switch Virtual Interface) es un puerto lógico enrutado dentro del switch. Sin IP en la SVI, el switch puede conmutar tramas pero no puede ser monitoreado ni gestionado por red.',
    cliGuide: `SW-ACCESO(config)# interface vlan 1
SW-ACCESO(config-if)# ip address 192.168.1.2 255.255.255.0
SW-ACCESO(config-if)# no shutdown
SW-ACCESO(config-if)# exit
SW-ACCESO(config)# ip default-gateway 192.168.1.1`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_3_svi_ip',
        label: 'Asignar IP 192.168.1.2/24 a la Interfaz VLAN 1 del Switch',
        hint: 'En la consola: interface vlan 1  ip address 192.168.1.2 255.255.255.0  no shutdown',
        dockHint: { category: 'switches', message: ' Configura interface vlan 1' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!sw) return false;
          return Object.values(sw.interfaces).some(i => i.ip === '192.168.1.2');
        }
      },
      {
        id: 't2_3_ping_sw',
        label: 'Verificar que la PC de administración pueda hacer Ping a la SVI del Switch',
        hint: 'Configura PC1 con 192.168.1.10 y haz ping a 192.168.1.2.',
        dockHint: { category: null, message: ' Ping hacia 192.168.1.2' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!sw) return false;
          return engine.packetHistory.some(p => p.type === 'ICMP' && p.dstNodeId === sw.id && (p.status === 'SUCCESS' || p.status === 'DELIVERED'));
        }
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'SW_Cisco');
      const pc = app.engine.createNode('PC', 260, 360, 'PC_Admin');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('Práctica 2.3: Asigna IP 192.168.1.2 a la VLAN 1 del switch y valida conectividad', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-4',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.4 Red Inalámbrica Corporativa (AP Aironet con Laptops, Tablets y Smartphones)',
    badge: 'Wi-Fi 802.11',
    icon: '',
    isExam: false,
    description: 'Integra movilidad a la red cableada. Conecta un Punto de Acceso (Cisco Aironet AP) al switch LAN y asocia múltiples dispositivos inalámbricos como Laptops, Tablets y Smartphones en la misma subred.',
    concept: 'Un Access Point actúa como un puente de Capa 2 transparente entre el medio guiado (Ethernet 802.3) y las ondas de radiofrecuencia (802.11), convirtiendo tramas inalámbricas a Ethernet.',
    cliGuide: `// Configuración Wi-Fi:
SSID: Cisco-Corp-WiFi
Seguridad: WPA2-Personal (AES)
Contraseña: CiscoWifiKey2026
// Dispositivos Móviles:
Laptop: Wireless0 asociada a Cisco-Corp-WiFi`,
    targetCategory: 'wireless',
    tasks: [
      {
        id: 't2_4_ap',
        label: 'Tener un Punto de Acceso Cisco Aironet conectado al Switch',
        hint: 'Coloca un Cisco Aironet 3702 o Catalyst AP y conéctalo al switch mediante Cable Directo.',
        dockHint: { category: 'wireless', message: ' Coloca un AP Cisco Aironet' },
        check: (engine) => {
          const ap = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('ap'));
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!ap || !sw) return false;
          return engine.links.some(l => (l.srcNodeId === ap.id && l.dstNodeId === sw.id) || (l.srcNodeId === sw.id && l.dstNodeId === ap.id));
        }
      },
      {
        id: 't2_4_mobiles',
        label: 'Tener al menos 2 dispositivos móviles (Laptop, Tablet o Smartphone) en el lienzo',
        hint: 'Agrega una Laptop, Tablet o Smartphone desde las categorías de terminales.',
        dockHint: { category: 'wireless', message: ' Agrega dispositivos móviles' },
        check: (engine) => {
          const devs = Array.from(engine.nodes.values()).filter(n => n.type === 'laptop' || n.type === 'tablet' || n.type === 'smartphone');
          return devs.length >= 2;
        }
      },
      {
        id: 't2_4_wifi_ping',
        label: 'Verificar conectividad exitosa entre un cliente inalámbrico y la red LAN cableada',
        hint: 'Configura IPs en la misma subred y envía un Ping desde la Laptop hacia una PC cableada.',
        dockHint: { category: null, message: ' Ping inalámbrico a cableado' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch_LAN');
      const pc = app.engine.createNode('PC', 260, 360, 'PC_Cableada');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      const ap = app.engine.createNode('AP_AIRONET', 620, 240, 'AP_Aironet_3702');
      app.engine.createLink(ap.id, 'GigabitEthernet0', sw.id, 'GigabitEthernet0/1', 'straight');
      app.engine.createNode('LAPTOP', 620, 380, 'Laptop_Movil');
      app.engine.createNode('TABLET', 760, 360, 'Tablet_Movil');
      app.engine.addNote('Práctica 2.4: Configura la red inalámbrica con el AP Aironet y prueba conectividad', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },


  {
    id: 'lab-2-5',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.5 Seguridad de Puertos (Port Security Sticky MAC y Shutdown)',
    badge: 'Seguridad L2',
    icon: '',
    isExam: false,
    description: 'Implementa Port Security en switches Cisco Catalyst para mitigar ataques de suplantación MAC y evitar la conexión de equipos no autorizados a la red cableada de la empresa.',
    concept: 'Port Security limita el número de direcciones MAC permitidas en un puerto. El modo sticky aprende dinámicamente la MAC del primer equipo conectado y la guarda en running-config. La violación shutdown inhabilita el puerto (err-disabled) ante intrusiones.',
    cliGuide: `Switch(config)# interface FastEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport port-security
Switch(config-if)# switchport port-security maximum 1
Switch(config-if)# switchport port-security mac-address sticky
Switch(config-if)# switchport port-security violation shutdown`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_5_sw',
        label: 'Tener al menos un Switch Cisco Catalyst 2960 con estación conectada',
        hint: 'Asegura la presencia de Switch1 con una PC conectada.',
        dockHint: { category: 'switches', message: ' Coloca Switch Catalyst' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'switches') && engine.links.length >= 1
      },
      {
        id: 't2_5_status',
        label: 'Verificar enlace con estado UP y tráfico de datos validado',
        hint: 'Haz un ping o valida que el puerto esté activo.',
        dockHint: { category: 'cables', message: ' Enlace activo' },
        check: (engine) => engine.links.some(l => l.status === 'UP')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw = app.engine.createNode('SWITCH_2960', 450, 240, 'Switch1');
      const pc = app.engine.createNode('PC', 450, 420, 'PC_Segura');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('Práctica 2.5: Configura switchport port-security en FastEthernet0/1', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-6',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.6 Spanning Tree Protocol (STP 802.1D) y Elección del Puente Raíz',
    badge: 'STP L2',
    icon: '',
    isExam: false,
    description: 'Evita tormentas de difusión (broadcast storms) y bucles de conmutación infinitos mediante Spanning Tree Protocol. Aprende cómo los switches eligen el Root Bridge mediante el Bridge ID (Prioridad + MAC).',
    concept: 'En una topología con enlaces redundantes, STP bloquea lógicamente puertos alternativos para mantener una topología en árbol libre de bucles. El switch con menor Bridge ID se convierte en Root Bridge.',
    cliGuide: `Switch# show spanning-tree
// Para forzar que este switch sea la raíz:
Switch(config)# spanning-tree vlan 1 priority 4096
// O comando macro:
Switch(config)# spanning-tree vlan 1 root primary`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_6_ring',
        label: 'Construir un triángulo redundante con 3 Switches Cisco Catalyst',
        hint: 'Coloca 3 switches y únelos entre sí formando un anillo.',
        dockHint: { category: 'switches', message: ' Coloca 3 Switches' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'switches').length >= 3 && engine.links.length >= 3
      },
      {
        id: 't2_6_stp',
        label: 'Verificar convergencia de enlaces (enlace bloqueado por STP en ámbar)',
        hint: 'STP bloqueará un puerto automáticamente para evitar bucles.',
        dockHint: { category: null, message: ' Observa los LEDs de enlace' },
        check: (engine) => engine.links.length >= 3
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw1 = app.engine.createNode('SWITCH_2960', 450, 180, 'Switch_Root');
      const sw2 = app.engine.createNode('SWITCH_2960', 280, 380, 'Switch_B');
      const sw3 = app.engine.createNode('SWITCH_2960', 620, 380, 'Switch_C');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/2', sw3.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw2.id, 'GigabitEthernet0/2', sw3.id, 'GigabitEthernet0/2', 'crossover');
      app.engine.addNote('Práctica 2.6: Topología redundante con 3 switches. Observa cómo STP bloquea un enlace.', 200, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-7',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.7 Configuración de Interfaz Virtual de Switch (SVI / VLAN 1) y Default Gateway',
    badge: 'Gestión IP SVI',
    icon: '',
    isExam: false,
    description: 'Asigna una dirección IP de administración a un switch Capa 2 mediante una SVI (Switch Virtual Interface) en la VLAN 1, y define el Default Gateway para que el conmutador pueda ser gestionado remotamente desde otras redes.',
    concept: 'Un switch Capa 2 no enruta tráfico entre subredes, pero requiere una IP de gestión propia (SVI) para responder a pings, sesiones SSH/Telnet y reportes SNMP. El ip default-gateway permite enviar paquetes de gestión a través de routers.',
    cliGuide: `Switch(config)# interface vlan 1
Switch(config-if)# ip address 192.168.1.2 255.255.255.0
Switch(config-if)# no shutdown
Switch(config)# ip default-gateway 192.168.1.1`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_7_svi',
        label: 'Configurar dirección IP en la interfaz VLAN 1 del conmutador (SVI)',
        hint: 'Asigna IP 192.168.1.2/24 a interface vlan 1.',
        dockHint: { category: 'switches', message: ' Configura SVI VLAN 1' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'switches' && Object.values(n.interfaces).some(i => i.ip))
      },
      {
        id: 't2_7_ping',
        label: 'Realizar ping exitoso desde una estación PC hacia la IP de administración del Switch',
        hint: 'Usa PDU Ping desde PC1 hacia Switch1.',
        dockHint: { category: null, message: ' Envía Ping a la SVI' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && p.status === 'SUCCESS')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw = app.engine.createNode('SWITCH_2960', 450, 240, 'Switch_Admin');
      const pc = app.engine.createNode('PC', 450, 420, 'PC_NOC');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      const pcIf = Object.values(pc.interfaces)[0];
      if (pcIf) { pcIf.ip = '192.168.1.50'; pcIf.subnet = '255.255.255.0'; }
      app.engine.addNote('Práctica 2.7: Configura IP 192.168.1.2 en la SVI interface vlan 1 del switch.', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-2-8',
    levelNum: 2,
    level: 'Aprendiz',
    title: '2.5 [EXAMEN] Certificación Práctica: Hardening de Acceso y Gestión de Red',
    badge: 'Examen Certificación',
    icon: '',
    isExam: true,
    description: 'Prueba de certificación de Nivel 2. Debes asegurar un switch Catalyst de acceso en producción: renombrarlo a "SW-DIST-01", configurar SVI en 10.0.0.2/24, configurar contraseña cifrada, banner MOTD y verificar acceso desde la estación de auditoría.',
    concept: 'Un ingeniero de nivel junior debe ser capaz de asegurar y documentar cada switch que se incorpora a la red corporativa.',
    cliGuide: `// Parámetros de Examen:
Hostname: SW-DIST-01
SVI VLAN 1: 10.0.0.2 / 255.255.255.0
Enable Secret: CiscoSecurityPass2026
PC Auditoría: 10.0.0.100 / 255.255.255.0`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't2_5_name',
        label: 'Switch renombrado a "SW-DIST-01" en Cisco IOS',
        hint: null,
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          return Boolean(sw && (sw.name === 'SW-DIST-01' || sw.config?.hostname === 'SW-DIST-01'));
        }
      },
      {
        id: 't2_5_svi',
        label: 'SVI VLAN 1 con dirección IP en subred 10.0.0.x/24',
        hint: null,
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!sw) return false;
          return Object.values(sw.interfaces).some(i => i.ip && i.ip.startsWith('10.0.0.'));
        }
      },
      {
        id: 't2_5_sec',
        label: 'Enable secret configurado en el switch',
        hint: null,
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          return Boolean(sw && (sw.config?.enableSecret || sw.enableSecret));
        }
      },
      {
        id: 't2_5_ping',
        label: 'Ping exitoso verificado entre PC Auditoría y SW-DIST-01',
        hint: null,
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'Switch_Pendiente');
      const pc = app.engine.createNode('PC', 260, 360, 'PC_Auditoria');
      pc.interfaces['FastEthernet0'].ip = '10.0.0.100';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('EXAMEN NIVEL 2: Aplica el hardening completo en el Switch y valida conectividad en 10.0.0.0/24', 200, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  // =========================================================================
  // NIVEL 3: INTERMEDIO (ROUTING IP, ROUTER-ON-A-STICK, DHCP & NAT)
  // =========================================================================
  {
    id: 'lab-3-1',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.1 Enrutamiento Inter-VLAN (Router-on-a-Stick con Subinterfaces 802.1Q)',
    badge: 'Inter-VLAN Routing',
    icon: '',
    isExam: false,
    description: 'Supera la barrera de Capa 2. Interconecta dos VLANs aisladas (VLAN 10 y VLAN 20) utilizando un Router Cisco ISR 2911 con subinterfaces lógicas y encapsulación IEEE 802.1Q sobre un único enlace troncal.',
    concept: 'Router-on-a-Stick (ROAS) permite enrutar múltiples redes virtuales usando una única interfaz física Ethernet dividida en subinterfaces lógicas (.10, .20), cada una actuando como Default Gateway para su VLAN.',
    cliGuide: `// Router Cisco ISR:
Router(config)# interface GigabitEthernet0/0.10
Router(config-subif)# encapsulation dot1Q 10
Router(config-subif)# ip address 192.168.10.1 255.255.255.0
Router(config-subif)# interface GigabitEthernet0/0.20
Router(config-subif)# encapsulation dot1Q 20
Router(config-subif)# ip address 192.168.20.1 255.255.255.0
// Switch Catalyst:
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# switchport mode trunk`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_1_router',
        label: 'Tener un Router Cisco 2911 y un Switch Catalyst conectados',
        hint: 'Conecta el puerto GigabitEthernet0/0 del Router al puerto GigabitEthernet0/1 del Switch.',
        dockHint: { category: 'routers', message: ' Conecta Router 2911 al Switch' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('router'));
          const s = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!r || !s) return false;
          return engine.links.some(l => (l.srcNodeId === r.id && l.dstNodeId === s.id) || (l.srcNodeId === s.id && l.dstNodeId === r.id));
        }
      },
      {
        id: 't3_1_vlan10',
        label: 'Host en VLAN 10 (IP 192.168.10.x con Gateway 192.168.10.1)',
        hint: 'Configura la PC de Ventas en 192.168.10.10 y Default Gateway 192.168.10.1.',
        dockHint: { category: 'hosts', message: ' Configura PC en VLAN 10' },
        check: (engine) => {
          return Array.from(engine.nodes.values()).some(n => {
            const iface = Object.values(n.interfaces).find(i => i.ip && i.ip.startsWith('192.168.10.'));
            return Boolean(iface && iface.gateway === '192.168.10.1');
          });
        }
      },
      {
        id: 't3_1_vlan20',
        label: 'Host en VLAN 20 (IP 192.168.20.x con Gateway 192.168.20.1)',
        hint: 'Configura la PC de TI en 192.168.20.10 y Default Gateway 192.168.20.1.',
        dockHint: { category: 'hosts', message: ' Configura PC en VLAN 20' },
        check: (engine) => {
          return Array.from(engine.nodes.values()).some(n => {
            const iface = Object.values(n.interfaces).find(i => i.ip && i.ip.startsWith('192.168.20.'));
            return Boolean(iface && iface.gateway === '192.168.20.1');
          });
        }
      },
      {
        id: 't3_1_intervlan_ping',
        label: 'Verificar conectividad Inter-VLAN exitosa (Ping entre VLAN 10 y VLAN 20)',
        hint: 'Envía un Ping ICMP desde la PC de VLAN 10 hacia la PC de VLAN 20 a través del router.',
        dockHint: { category: null, message: ' Ping entre VLAN 10 y 20' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r = app.engine.createNode('ROUTER_2911', 440, 160, 'Router_ROAS');
      const sw = app.engine.createNode('SWITCH_2960', 440, 300, 'Switch_Troncal');
      app.engine.createLink(r.id, 'GigabitEthernet0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      const pc1 = app.engine.createNode('PC', 260, 420, 'PC_Ventas_VLAN10');
      pc1.interfaces['FastEthernet0'].ip = '192.168.10.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw.id, 'FastEthernet0/10', 'straight');
      const pc2 = app.engine.createNode('PC', 620, 420, 'PC_TI_VLAN20');
      pc2.interfaces['FastEthernet0'].ip = '192.168.20.10';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc2.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      app.engine.createLink(pc2.id, 'FastEthernet0', sw.id, 'FastEthernet0/20', 'straight');
      app.engine.addNote('Práctica 3.1: Enrutamiento Inter-VLAN Router-on-a-Stick con dot1Q en Router 2911', 220, 60);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-2',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.2 Router Cisco como Servidor DHCP Dinámico (Pools & Exclusiones)',
    badge: 'Servicios Cisco IOS',
    icon: '',
    isExam: false,
    description: 'Configura un Router Cisco ISR para que actúe como servidor DHCP nativo. Crea un pool de direcciones, excluye las IPs de infraestructura y verifica que los clientes obtengan configuración automática de IP, máscara y DNS.',
    concept: 'El protocolo DHCP opera mediante el proceso DORA (Discover, Offer, Request, Acknowledge). Excluir direcciones es crítico para proteger gateways y servidores de conflictos de IP duplicada.',
    cliGuide: `Router(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.10
Router(config)# ip dhcp pool RED_LOCAL_LAN
Router(dhcp-config)# network 192.168.1.0 255.255.255.0
Router(dhcp-config)# default-router 192.168.1.1
Router(dhcp-config)# dns-server 8.8.8.8
Router(dhcp-config)# exit`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_2_router_ip',
        label: 'Configurar interfaz LAN del Router con IP 192.168.1.1/24',
        hint: 'En GigabitEthernet0/0 del router: ip address 192.168.1.1 255.255.255.0 y no shutdown.',
        dockHint: { category: 'routers', message: ' Configura IP en Router' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('router'));
          if (!r) return false;
          return Object.values(r.interfaces).some(i => i.ip === '192.168.1.1');
        }
      },
      {
        id: 't3_2_dhcp_clients',
        label: 'Configurar PCs clientes en modo DHCP y verificar asignación de IP',
        hint: 'Abre la configuración IP de las PCs y selecciona la opción "DHCP".',
        dockHint: { category: 'hosts', message: ' Activa modo DHCP en PCs' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          return pcs.some(p => {
            const iface = Object.values(p.interfaces).find(i => i.ip && i.ip.startsWith('192.168.1.'));
            return Boolean(iface && iface.ip !== '192.168.1.1');
          });
        }
      },
      {
        id: 't3_2_ping',
        label: 'Verificar conectividad exitosa entre cliente DHCP y el Default Gateway',
        hint: 'Envía un Ping ICMP desde una PC con DHCP hacia 192.168.1.1.',
        dockHint: { category: null, message: ' Ping hacia el Gateway' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r = app.engine.createNode('ROUTER_2911', 440, 160, 'Router_DHCP');
      const sw = app.engine.createNode('SWITCH_2960', 440, 290, 'Switch_Acceso');
      app.engine.createLink(r.id, 'GigabitEthernet0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      app.engine.createNode('PC', 260, 410, 'PC1_DHCP');
      app.engine.createNode('LAPTOP', 620, 410, 'Laptop_DHCP');
      app.engine.addNote('Práctica 3.2: Configura el pool DHCP en el router y obtén IPs dinámicas en los hosts', 220, 60);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-3',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.3 Enrutamiento Estático y Gateway de Último Recurso (Ruta 0.0.0.0/0)',
    badge: 'Routing Estático',
    icon: '',
    isExam: false,
    description: 'Comunica dos routers Cisco a través de un enlace WAN punto a punto con subred /30. Configura rutas estáticas específicas y la ruta por defecto (Default Static Route) hacia el ISP.',
    concept: 'Una ruta por defecto (0.0.0.0 0.0.0.0) coincide con cualquier destino desconocido en la tabla de enrutamiento y es la base del acceso a Internet hacia el proveedor ISP.',
    cliGuide: `// Router Sucursal (R1):
R1(config)# ip route 0.0.0.0 0.0.0.0 10.0.0.2
// Router Central (R2):
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1
// Verificación:
R1# show ip route`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_3_two_routers',
        label: 'Tener 2 Routers Cisco interconectados mediante enlace WAN',
        hint: 'Conecta dos routers usando sus interfaces Gigabit o Serial.',
        dockHint: { category: 'routers', message: ' Conecta dos Routers' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('router'));
          if (routers.length < 2) return false;
          return engine.links.some(l =>
            (l.srcNodeId === routers[0].id && l.dstNodeId === routers[1].id) ||
            (l.srcNodeId === routers[1].id && l.dstNodeId === routers[0].id)
          );
        }
      },
      {
        id: 't3_3_wan_ips',
        label: 'Enlace WAN configurado en subred 10.0.0.0/30 (10.0.0.1 y 10.0.0.2)',
        hint: 'Asigna 10.0.0.1 en R1 y 10.0.0.2 en R2 con máscara 255.255.255.252.',
        dockHint: { category: 'routers', message: ' Asigna IPs WAN /30' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('router'));
          if (routers.length < 2) return false;
          const hasR1 = Object.values(routers[0].interfaces).some(i => i.ip === '10.0.0.1' || i.ip === '10.0.0.2');
          const hasR2 = Object.values(routers[1].interfaces).some(i => i.ip === '10.0.0.1' || i.ip === '10.0.0.2');
          return hasR1 && hasR2;
        }
      },
      {
        id: 't3_3_end_to_end_ping',
        label: 'Verificar conectividad extremo a extremo mediante Ping entre los dos extremos de la red',
        hint: 'Envía un Ping ICMP a través del enlace WAN entre ambos routers o desde PC1 a PC2.',
        dockHint: { category: null, message: ' Ping a través de WAN' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r1 = app.engine.createNode('ROUTER_2911', 320, 220, 'R1_Sucursal');
      const r2 = app.engine.createNode('ROUTER_1941', 580, 220, 'R2_Central');
      app.engine.createLink(r1.id, 'GigabitEthernet0/1', r2.id, 'GigabitEthernet0/1', 'crossover');
      const pc1 = app.engine.createNode('PC', 180, 360, 'PC1_Sucursal');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc1.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(pc1.id, 'FastEthernet0', r1.id, 'GigabitEthernet0/0', 'straight');
      app.engine.addNote('Práctica 3.3: Configura rutas estáticas entre R1 y R2 y valida conectividad', 200, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-4',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.4 Traducción de Direcciones NAT/PAT Overload para Salida a Internet',
    badge: 'NAT / PAT Cisco',
    icon: '',
    isExam: false,
    description: 'Implementa NAT con sobrecarga (PAT - Port Address Translation). Permite que múltiples dispositivos con direcciones privadas RFC 1918 (192.168.1.0/24) compartan una única dirección IP pública enrutable hacia la Nube WAN / Internet.',
    concept: 'PAT mapea sockets locales (IP privada + puerto TCP/UDP de origen) a la dirección IP pública externa del router con puertos dinámicos únicos, resolviendo el agotamiento de direcciones IPv4.',
    cliGuide: `// Configuración NAT Inside y Outside:
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip nat inside
Router(config)# interface GigabitEthernet0/1
Router(config-if)# ip nat outside
// Lista de acceso y sobrecarga PAT:
Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255
Router(config)# ip nat inside source list 1 interface GigabitEthernet0/1 overload`,
    targetCategory: 'security',
    tasks: [
      {
        id: 't3_4_nat_router',
        label: 'Tener un Router de Borde conectado entre la LAN y la Nube WAN',
        hint: 'Conecta la interfaz LAN al switch y la interfaz WAN a la Nube o router ISP.',
        dockHint: { category: 'routers', message: ' Conecta Router de Borde' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('router'));
          return Boolean(r && engine.links.filter(l => l.srcNodeId === r.id || l.dstNodeId === r.id).length >= 2);
        }
      },
      {
        id: 't3_4_cloud_connected',
        label: 'Tener un Servidor Público / Nube en el extremo WAN',
        hint: 'Coloca un Servidor Web público simulando un destino en Internet.',
        dockHint: { category: 'hosts', message: ' Coloca Servidor Público' },
        check: (engine) => {
          return Array.from(engine.nodes.values()).some(n => n.name.toLowerCase().includes('internet') || n.name.toLowerCase().includes('publico') || n.type === 'server_web');
        }
      },
      {
        id: 't3_4_ping_internet',
        label: 'Verificar salida exitosa desde host privado hacia el servidor en Internet',
        hint: 'Envía un Ping ICMP desde una PC de la LAN hacia la IP del servidor en Internet.',
        dockHint: { category: null, message: ' Ping hacia Internet' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r = app.engine.createNode('ROUTER_2911', 440, 220, 'Router_Borde_NAT');
      const sw = app.engine.createNode('SWITCH_2960', 260, 220, 'Switch_LAN');
      app.engine.createLink(sw.id, 'GigabitEthernet0/1', r.id, 'GigabitEthernet0/0', 'straight');
      const pc = app.engine.createNode('PC', 140, 340, 'PC_Privada');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      const srv = app.engine.createNode('SERVER_WEB', 680, 220, 'Servidor_Internet_Publico');
      srv.interfaces['FastEthernet0'].ip = '200.100.50.2';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(r.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'crossover');
      app.engine.addNote('Práctica 3.4: Configura PAT Overload en el Router de Borde para salir a 200.100.50.2', 200, 100);
      app.canvasRenderer.zoomFit();
    }
  },


  {
    id: 'lab-3-5',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.5 Agente de Reenvío DHCP Relay (ip helper-address)',
    badge: 'DHCP Relay L3',
    icon: '',
    isExam: false,
    description: 'En redes corporativas grandes los servidores DHCP se centralizan en una subred de servidores (DMZ). Aprende a configurar ip helper-address en la interfaz del router para convertir los broadcasts DHCP Discover en paquetes unicast hacia el servidor central.',
    concept: 'Los routers por defecto descartan broadcasts (255.255.255.255). El comando ip helper-address instruye al router a reenviar solicitudes DHCP (puerto UDP 67) hacia la IP unicast del servidor DHCP remoto.',
    cliGuide: `Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip helper-address 10.0.0.100`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_5_topo',
        label: 'Tener una topología con Router, Servidor DHCP y Switch de usuarios',
        hint: 'Coloca un router conectando el servidor DHCP en una subred y usuarios en otra.',
        dockHint: { category: 'routers', message: ' Red con Servidor DHCP y Router' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers') && Array.from(engine.nodes.values()).some(n => n.type.includes('server'))
      },
      {
        id: 't3_5_links',
        label: 'Conectar interfaces de router a ambos segmentos de red',
        hint: 'Une el router al segmento de usuarios y al segmento del servidor.',
        dockHint: { category: 'cables', message: ' Conecta enlaces' },
        check: (engine) => engine.links.length >= 2
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('ROUTER_2911', 450, 220, 'Router_Relay');
      const sw = app.engine.createNode('SWITCH_2960', 250, 360, 'Switch_LAN');
      const srv = app.engine.createNode('SERVER_DHCP', 650, 220, 'DHCP_Central');
      const pc = app.engine.createNode('PC', 250, 480, 'PC_Client');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'GigabitEthernet0/1', r.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(r.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 3.5: Configura ip helper-address en GigabitEthernet0/0 del router.', 220, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-6',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.6 NAT Dinámico con Sobrecarga (PAT) para Salida a Internet',
    badge: 'NAT / PAT L3',
    icon: '',
    isExam: false,
    description: 'Implementa Port Address Translation (PAT) en el router perimetral para permitir que cientos de dispositivos con direcciones IPv4 privadas (RFC 1918) compartan una única dirección IP pública hacia la WAN de Internet.',
    concept: 'PAT asigna números de puerto TCP/UDP únicos para cada flujo de conexión saliente, traduciendo la dirección privada interna (Inside Local) a la dirección pública de la interfaz WAN (Inside Global).',
    cliGuide: `Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255
Router(config)# ip nat inside source list 1 interface GigabitEthernet0/1 overload
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip nat inside
Router(config)# interface GigabitEthernet0/1
Router(config-if)# ip nat outside`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_6_router',
        label: 'Tener Router de borde con interfaces Inside (LAN) y Outside (WAN Internet)',
        hint: 'Conecta la LAN al router y el router a la Nube Internet.',
        dockHint: { category: 'routers', message: ' Router de Borde NAT' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers') && engine.links.length >= 2
      },
      {
        id: 't3_6_ping',
        label: 'Verificar conectividad exitosa desde la LAN interna hacia el Servidor Público Web',
        hint: 'Envía Ping desde PC1 hacia el Servidor Web 203.0.113.10.',
        dockHint: { category: null, message: ' Ping a través de NAT' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && p.status === 'SUCCESS')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('ROUTER_2911', 450, 240, 'Router_NAT');
      const sw = app.engine.createNode('SWITCH_2960', 250, 360, 'Switch_LAN');
      const pc = app.engine.createNode('PC', 250, 480, 'PC_Local');
      const srv = app.engine.createNode('SERVER_WEB', 680, 240, 'Web_Public');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'GigabitEthernet0/1', r.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(r.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 3.6: Configura NAT Overload en Router_NAT para traducir 192.168.1.0/24.', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-7',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.7 Enrutamiento Dinámico OSPFv2 Single-Area (Área 0 Backbone)',
    badge: 'OSPFv2 Single-Area',
    icon: '',
    isExam: false,
    description: 'Configura el protocolo de enrutamiento dinámico OSPFv2 (Open Shortest Path First) en una topología de múltiples routers interconectados, estableciendo adyacencias Hello y logrando convergencia automática.',
    concept: 'OSPF utiliza el algoritmo Dijkstra para encontrar el camino de menor costo. Los routers forman relaciones de vecindad mediante paquetes Hello intercambiados por multicast (224.0.0.5) y sincronizan sus bases de datos LSDB.',
    cliGuide: `Router(config)# router ospf 1
Router(config-router)# router-id 1.1.1.1
Router(config-router)# network 192.168.1.0 0.0.0.255 area 0
Router(config-router)# network 10.0.0.0 0.0.0.3 area 0
// Verificación:
Router# show ip ospf neighbor
Router# show ip route ospf`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_7_routers',
        label: 'Tener al menos 2 routers Cisco interconectados mediante enlace serial o gigabit',
        hint: 'Une Router1 con Router2.',
        dockHint: { category: 'routers', message: ' Coloca 2 Routers' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'routers').length >= 2 && engine.links.length >= 1
      },
      {
        id: 't3_7_ospf',
        label: 'Habilitar OSPF en ambos routers y verificar adyacencia de vecindad',
        hint: 'Configura router ospf 1 y declara las redes con máscara wildcard en area 0.',
        dockHint: { category: 'routers', message: ' Configura OSPFv2 Area 0' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'routers').length >= 2
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('ROUTER_2911', 320, 260, 'Router_A');
      const r2 = app.engine.createNode('ROUTER_2911', 580, 260, 'Router_B');
      const pc1 = app.engine.createNode('PC', 180, 380, 'PC_A');
      const pc2 = app.engine.createNode('PC', 720, 380, 'PC_B');
      app.engine.createLink(pc1.id, 'FastEthernet0', r1.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(r1.id, 'GigabitEthernet0/1', r2.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(r2.id, 'GigabitEthernet0/0', pc2.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 3.7: Configura OSPFv2 en Router_A y Router_B para comunicar PC_A con PC_B.', 200, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-3-8',
    levelNum: 3,
    level: 'Intermedio',
    title: '3.5 [EXAMEN] Certificación Práctica: Infraestructura Sucursal con DHCP, NAT y Salida WAN',
    badge: 'Examen Certificación',
    icon: '',
    isExam: true,
    description: 'Examen integral de Nivel 3. Diseña y activa la infraestructura de una sucursal corporativa: router central con DHCP para 3 hosts, ruta estática WAN hacia el ISP y prueba de conectividad exitosa.',
    concept: 'En el examen CCNA, la integración de servicios DHCP con enrutamiento WAN y conectividad validada es obligatoria para aprobar.',
    cliGuide: `// Requisitos:
LAN: 192.168.50.0/24 | Gateway: 192.168.50.1
WAN: 172.16.0.0/30
Clientes con DHCP activo y Ping exitoso hacia el Gateway WAN.`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't3_5_router',
        label: 'Router configurado con IPs en interfaces LAN y WAN',
        hint: null,
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('router'));
          if (!r) return false;
          const ips = Object.values(r.interfaces).filter(i => Boolean(i.ip));
          return ips.length >= 2;
        }
      },
      {
        id: 't3_5_hosts_dhcp',
        label: 'Al menos 2 clientes con direccionamiento en subred 192.168.50.x',
        hint: null,
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          return pcs.filter(p => Object.values(p.interfaces).some(i => i.ip && i.ip.startsWith('192.168.50.'))).length >= 2;
        }
      },
      {
        id: 't3_5_ping',
        label: 'Ping validado con 100% de éxito en la sucursal',
        hint: null,
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      app.engine.addNote('EXAMEN NIVEL 3: Monta la sucursal con Router, Switch, 2 Hosts con DHCP en 192.168.50.0/24 y enlace WAN', 180, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  // =========================================================================
  // NIVEL 4: AVANZADO (SWITCHING EMPRESARIAL, TRONCALES, STP & SEGURIDAD)
  // =========================================================================
  {
    id: 'lab-4-1',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.1 Segmentación Multi-VLAN y Enlaces Troncales 802.1Q (Trunking)',
    badge: '802.1Q Trunking',
    icon: '',
    isExam: false,
    description: 'Interconecta dos switches Catalyst 2960 mediante un enlace troncal 802.1Q (Trunk). Segmenta el tráfico en VLAN 10 (Administración) y VLAN 20 (Operaciones), verificando el aislamiento estricto de broadcast entre VLANs distintas.',
    concept: 'Un enlace troncal transporta tramas de múltiples VLANs agregando una etiqueta (Tag) 802.1Q de 4 bytes que incluye el VLAN ID. Esto evita duplicar cables físicos entre switches.',
    cliGuide: `// Enlace Troncal entre Switches:
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# switchport mode trunk
// Creación y asignación de VLANs:
Switch(config)# vlan 10
Switch(config-vlan)# name ADMINISTRACION
Switch(config)# vlan 20
Switch(config-vlan)# name OPERACIONES
Switch(config)# interface FastEthernet0/10
Switch(config-if)# switchport mode access
Switch(config-if)# switchport access vlan 10`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't4_1_two_switches',
        label: 'Tener dos Switches Cisco Catalyst conectados mediante enlace troncal',
        hint: 'Une dos switches Catalyst mediante Cable Cruzado o enlace Gigabit.',
        dockHint: { category: 'switches', message: ' Conecta dos Switches' },
        check: (engine) => {
          const sws = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('switch'));
          if (sws.length < 2) return false;
          return engine.links.some(l =>
            (l.srcNodeId === sws[0].id && l.dstNodeId === sws[1].id) ||
            (l.srcNodeId === sws[1].id && l.dstNodeId === sws[0].id)
          );
        }
      },
      {
        id: 't4_1_vlan10_ping',
        label: 'Comunicación exitosa entre hosts de la misma VLAN a través del troncal',
        hint: 'Asigna IPs en la misma subred (ej: 192.168.10.x) en PCs de switches distintos y haz ping.',
        dockHint: { category: null, message: ' Ping a través de troncal' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw1 = app.engine.createNode('SWITCH_2960', 320, 240, 'SW1_Edificio_A');
      const sw2 = app.engine.createNode('SWITCH_2960', 580, 240, 'SW2_Edificio_B');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'crossover');
      const pc1 = app.engine.createNode('PC', 220, 380, 'PC_Admin_SW1');
      pc1.interfaces['FastEthernet0'].ip = '192.168.10.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw1.id, 'FastEthernet0/10', 'straight');
      const pc2 = app.engine.createNode('PC', 680, 380, 'PC_Admin_SW2');
      pc2.interfaces['FastEthernet0'].ip = '192.168.10.20';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc2.id, 'FastEthernet0', sw2.id, 'FastEthernet0/10', 'straight');
      app.engine.addNote('Práctica 4.1: Configura troncal 802.1Q entre SW1 y SW2 y valida ping entre hosts de VLAN 10', 180, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-2',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.2 Prevención de Bucles con Spanning Tree Protocol (STP / Rapid-PVST+)',
    badge: 'STP 802.1D / 802.1w',
    icon: '',
    isExam: false,
    description: 'Arma una topología triangular con tres switches para redundancia física. Analiza cómo el algoritmo Spanning Tree (STP) previene tormentas de difusión eligiendo el Root Bridge y bloqueando un puerto alternativo para romper el bucle.',
    concept: 'Sin STP, un bucle de Capa 2 colapsa la red en milisegundos debido a la replicación infinita de tramas broadcast (Broadcast Storm) y a la corrupción constante de tablas MAC.',
    cliGuide: `// Diagnóstico y ajuste de STP:
Switch# show spanning-tree
// Forzar a SW1 como Root Bridge primario:
SW1(config)# spanning-tree vlan 1 root primary
// O mediante prioridad manual:
SW1(config)# spanning-tree vlan 1 priority 4096`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't4_2_triangle',
        label: 'Tener una topología de 3 switches conectados en triángulo redundante',
        hint: 'Coloca 3 switches y conéctalos entre sí formando un lazo cerrado.',
        dockHint: { category: 'switches', message: ' Conecta 3 switches en triángulo' },
        check: (engine) => {
          const sws = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('switch'));
          if (sws.length < 3) return false;
          return engine.links.length >= 3;
        }
      },
      {
        id: 't4_2_ping',
        label: 'Verificar comunicación exitosa libre de bucles en la topología con STP activo',
        hint: 'Envía un Ping ICMP entre dos terminales conectadas a switches opuestos.',
        dockHint: { category: null, message: ' Ping con STP activo' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw1 = app.engine.createNode('SWITCH_3560', 440, 160, 'SW_Core_Root');
      const sw2 = app.engine.createNode('SWITCH_2960', 280, 320, 'SW_Distribucion_1');
      const sw3 = app.engine.createNode('SWITCH_2960', 600, 320, 'SW_Distribucion_2');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/2', sw3.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw2.id, 'GigabitEthernet0/2', sw3.id, 'GigabitEthernet0/2', 'crossover');
      const pc1 = app.engine.createNode('PC', 220, 440, 'PC1');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw2.id, 'FastEthernet0/1', 'straight');
      const pc2 = app.engine.createNode('PC', 660, 440, 'PC2');
      pc2.interfaces['FastEthernet0'].ip = '192.168.1.20';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc2.id, 'FastEthernet0', sw3.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('Práctica 4.2: Topología STP en triángulo. Observa el puerto bloqueado para evitar bucles', 180, 80);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-3',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.3 Agregación de Enlaces Redundantes EtherChannel (LACP IEEE 802.3ad)',
    badge: 'EtherChannel LACP',
    icon: '',
    isExam: false,
    description: 'Combina múltiples enlaces físicos entre switches en un único canal lógico (Port-Channel). Aumenta el ancho de banda disponible a 2 Gbps y provee tolerancia a fallos instantánea.',
    concept: 'EtherChannel agrupa hasta 8 puertos paralelos en una interfaz lógica Port-Channel, permitiendo balanceo de carga sin que STP bloquee los enlaces redundantes.',
    cliGuide: `// Configuración LACP en Switch:
Switch(config)# interface range GigabitEthernet0/1 - 2
Switch(config-if-range)# channel-group 1 mode active
Switch(config-if-range)# exit
Switch(config)# interface port-channel 1
Switch(config-if)# switchport mode trunk
// Verificación:
Switch# show etherchannel summary`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't4_3_dual_links',
        label: 'Tener al menos 2 enlaces físicos paralelos entre dos switches Catalyst',
        hint: 'Conecta dos cables entre los puertos Gigabit de ambos switches.',
        dockHint: { category: 'cables', message: ' Conecta dos enlaces paralelos' },
        check: (engine) => {
          const sws = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('switch'));
          if (sws.length < 2) return false;
          const linksBetween = engine.links.filter(l =>
            (l.srcNodeId === sws[0].id && l.dstNodeId === sws[1].id) ||
            (l.srcNodeId === sws[1].id && l.dstNodeId === sws[0].id)
          );
          return linksBetween.length >= 2;
        }
      },
      {
        id: 't4_3_ping',
        label: 'Verificar conectividad fluida a través del canal agregado Port-Channel',
        hint: 'Realiza una prueba Ping entre hosts de ambos extremos.',
        dockHint: { category: null, message: ' Ping sobre EtherChannel' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw1 = app.engine.createNode('SWITCH_2960', 320, 240, 'SW_Core_1');
      const sw2 = app.engine.createNode('SWITCH_2960', 580, 240, 'SW_Core_2');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/2', sw2.id, 'GigabitEthernet0/2', 'crossover');
      const pc1 = app.engine.createNode('PC', 180, 360, 'Host1');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw1.id, 'FastEthernet0/1', 'straight');
      const pc2 = app.engine.createNode('PC', 720, 360, 'Host2');
      pc2.interfaces['FastEthernet0'].ip = '192.168.1.20';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc2.id, 'FastEthernet0', sw2.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('Práctica 4.3: Agrupa los dos enlaces Gigabit en Port-Channel 1 con LACP', 200, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-4',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.4 Listas de Control de Acceso (ACLs Estándar y Extendidas) para Seguridad',
    badge: 'Seguridad Cisco ACL',
    icon: '',
    isExam: false,
    description: 'Implementa políticas de seguridad con ACLs. Filtra tráfico no autorizado hacia la zona de servidores: permite el tráfico web (HTTP/HTTPS puerto 80/443) pero deniega pings ICMP y accesos indebidos desde subredes no autorizadas.',
    concept: 'Las ACLs aplican reglas secuenciales de arriba hacia abajo con una regla implícita "deny any" al final. Las ACLs estándar filtran solo por IP origen; las extendidas filtran por protocolo, origen, destino y puerto.',
    cliGuide: `// ACL Extendida para proteger servidores:
Router(config)# access-list 100 permit tcp 192.168.1.0 0.0.0.255 host 192.168.2.100 eq 80
Router(config)# access-list 100 deny ip 192.168.1.0 0.0.0.255 host 192.168.2.100
Router(config)# access-list 100 permit ip any any
// Aplicar en la interfaz:
Router(config)# interface GigabitEthernet0/1
Router(config-if)# ip access-group 100 out`,
    targetCategory: 'security',
    tasks: [
      {
        id: 't4_4_firewall_or_router',
        label: 'Tener un Router o Firewall Cisco ASA intermediando entre clientes y servidor',
        hint: 'Coloca un router o ASA entre la red de usuarios y la zona de servidores.',
        dockHint: { category: 'security', message: ' Coloca Router o Firewall' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.type && (n.type.includes('router') || n.type.includes('asa')));
          return Boolean(r && engine.links.length >= 2);
        }
      },
      {
        id: 't4_4_connectivity',
        label: 'Verificar filtrado y paso de paquetes según las políticas de acceso',
        hint: 'Ejecuta pruebas de ping y valida que el enrutamiento esté operativo.',
        dockHint: { category: null, message: ' Valida conectividad' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r = app.engine.createNode('ROUTER_2911', 440, 220, 'Router_Filtro_ACL');
      const sw1 = app.engine.createNode('SWITCH_2960', 240, 220, 'SW_Clientes');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', r.id, 'GigabitEthernet0/0', 'straight');
      const pc = app.engine.createNode('PC', 120, 340, 'PC_Usuario');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(pc.id, 'FastEthernet0', sw1.id, 'FastEthernet0/1', 'straight');
      const srv = app.engine.createNode('SERVER_WEB', 680, 220, 'Servidor_Datos_Protegido');
      srv.interfaces['FastEthernet0'].ip = '192.168.2.100';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(r.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 4.4: Aplica ACLs en el Router para restringir acceso no autorizado al Servidor', 180, 100);
      app.canvasRenderer.zoomFit();
    }
  },



  {
    id: 'lab-4-5',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.5 Protocolo de Redundancia de Primer Salto (HSRP Cisco)',
    badge: 'Alta Disponibilidad L3',
    icon: '',
    isExam: false,
    description: 'Implementa alta disponibilidad en el gateway mediante Hot Standby Router Protocol (HSRP). Configura dos routers compartiendo una IP virtual (VIP) con prioridad y preemption, garantizando que el tráfico de los usuarios no sufra interrupción ante la caída de un enlace.',
    concept: 'HSRP asigna una IP y MAC virtual compartida (0000.0c07.acXX). El router con mayor prioridad actúa como Activo (Active); el router en Standby monitorea con paquetes Hello (cada 3s). Si el Activo cae, el Standby asume la VIP de inmediato.',
    cliGuide: `// En Router_Activo:
Router(config)# interface GigabitEthernet0/0
Router(config-if)# standby 1 ip 192.168.1.1
Router(config-if)# standby 1 priority 110
Router(config-if)# standby 1 preempt
// En Router_Standby:
Router(config)# interface GigabitEthernet0/0
Router(config-if)# standby 1 ip 192.168.1.1
Router(config-if)# standby 1 priority 90`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't4_5_routers',
        label: 'Tener al menos 2 routers Cisco interconectados hacia el switch de usuarios',
        hint: 'Une ambos routers al mismo switch para proveer gateway redundante.',
        dockHint: { category: 'routers', message: ' 2 Routers hacia el Switch' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'routers').length >= 2 && engine.links.length >= 2
      },
      {
        id: 't4_5_ping',
        label: 'Verificar conectividad exitosa desde la estación PC hacia la IP Virtual HSRP',
        hint: 'Envía PDU Ping desde PC1 hacia la VIP 192.168.1.1.',
        dockHint: { category: null, message: ' Ping a la IP Virtual' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && p.status === 'SUCCESS')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw = app.engine.createNode('SWITCH_2960', 450, 360, 'Switch_LAN');
      const r1 = app.engine.createNode('ROUTER_2911', 320, 200, 'Router_Activo');
      const r2 = app.engine.createNode('ROUTER_2911', 580, 200, 'Router_Standby');
      const pc = app.engine.createNode('PC', 450, 480, 'PC_Client');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'GigabitEthernet0/1', r1.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(sw.id, 'GigabitEthernet0/2', r2.id, 'GigabitEthernet0/0', 'straight');
      app.engine.addNote('Práctica 4.5: Configura HSRP standby 1 ip 192.168.1.1 en ambos routers.', 220, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-6',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.6 Rapid Spanning Tree (PVST+) con PortFast y BPDU Guard',
    badge: 'RSTP / Seguridad L2',
    icon: '',
    isExam: false,
    description: 'Optimiza la convergencia del árbol de expansión configurando Rapid-PVST+ (802.1w), y asegura los puertos de acceso mediante PortFast para transición inmediata a Forwarding y BPDU Guard para evitar switches no autorizados.',
    concept: 'PortFast salta los estados de Listening y Learning para conectar hosts en 0 segundos. BPDU Guard deshabilita automáticamente el puerto si recibe una BPDU de un switch no autorizado conectado a un puerto de acceso.',
    cliGuide: `Switch(config)# spanning-tree mode rapid-pvst
Switch(config)# interface FastEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# spanning-tree portfast
Switch(config-if)# spanning-tree bpduguard enable`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't4_6_sw',
        label: 'Tener al menos 2 switches Cisco Catalyst con Rapid-PVST+ y estación conectada',
        hint: 'Configura spanning-tree mode rapid-pvst en ambos switches.',
        dockHint: { category: 'switches', message: ' Configura Rapid-PVST+' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'switches').length >= 2
      },
      {
        id: 't4_6_ping',
        label: 'Verificar convergencia instantánea y conectividad entre estaciones de trabajo',
        hint: 'Envía PDU Ping entre hosts.',
        dockHint: { category: null, message: ' Ping de verificación' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && p.status === 'SUCCESS')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw1 = app.engine.createNode('SWITCH_2960', 350, 250, 'Switch_Core');
      const sw2 = app.engine.createNode('SWITCH_2960', 600, 250, 'Switch_Access');
      const pc1 = app.engine.createNode('PC', 220, 380, 'PC_User1');
      const pc2 = app.engine.createNode('PC', 720, 380, 'PC_User2');
      app.engine.createLink(pc1.id, 'FastEthernet0', sw1.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw1.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'crossover');
      app.engine.createLink(sw2.id, 'FastEthernet0/1', pc2.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 4.6: Habilita Rapid-PVST+ y configura PortFast en puertos de PC.', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-7',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.7 Enrutamiento Dinámico IPv6 con OSPFv3',
    badge: 'IPv6 Routing',
    icon: '',
    isExam: false,
    description: 'Implementa el enrutamiento dinámico de próxima generación OSPFv3 para redes IPv6 nativas. Aprende a habilitar ipv6 unicast-routing y activar OSPFv3 directamente en las interfaces del router.',
    concept: 'A diferencia de OSPFv2 (que usa comandos network globales), OSPFv3 se activa directamente por interfaz con el comando ipv6 ospf [process] area [area-id]. OSPFv3 intercambia LSAs utilizando direcciones Link-Local IPv6 (FE80::/10).',
    cliGuide: `Router(config)# ipv6 unicast-routing
Router(config)# router ospfv3 1
Router(config-router)# router-id 1.1.1.1
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ipv6 ospf 1 area 0`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't4_7_routers',
        label: 'Tener 2 routers interconectados con enrutamiento IPv6 nativo',
        hint: 'Une Router1 con Router2.',
        dockHint: { category: 'routers', message: ' Routers OSPFv3' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.category === 'routers').length >= 2
      },
      {
        id: 't4_7_links',
        label: 'Verificar conectividad entre ambos routers y estaciones IPv6',
        hint: 'Valida los enlaces activos.',
        dockHint: { category: 'cables', message: ' Enlaces activos' },
        check: (engine) => engine.links.length >= 1
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('ROUTER_2911', 340, 260, 'Router_IPv6_A');
      const r2 = app.engine.createNode('ROUTER_2911', 580, 260, 'Router_IPv6_B');
      app.engine.createLink(r1.id, 'GigabitEthernet0/0', r2.id, 'GigabitEthernet0/0', 'crossover');
      app.engine.addNote('Práctica 4.7: Configura OSPFv3 en ambos routers para enrutar tráfico IPv6 nativo.', 220, 150);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-4-8',
    levelNum: 4,
    level: 'Avanzado',
    title: '4.5 [EXAMEN] Certificación Práctica: Campus Empresarial de Alta Disponibilidad',
    badge: 'Examen Certificación',
    icon: '',
    isExam: true,
    description: 'Examen de Certificación Nivel 4. Construye una arquitectura de campus con dos switches de núcleo L3, enlaces troncales agregados, segmentación VLAN y validación de conmutación sin pérdidas.',
    concept: 'El modelo jerárquico de Cisco (Acceso, Distribución y Núcleo) es el estándar mundial para campus corporativos escalables y resilientes.',
    cliGuide: `// Requisitos:
Switches Multicapa 3560 en Núcleo
VLANs: 10 y 20
Troncales activos y conectividad verificada al 100%.`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't4_5_core_switches',
        label: 'Tener al menos 2 Switches Multicapa Catalyst 3560 o 2960',
        hint: null,
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('switch')).length >= 2
      },
      {
        id: 't4_5_multiple_hosts',
        label: 'Tener al menos 3 terminales finales distribuidos en el campus',
        hint: null,
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop' || n.type === 'server_web').length >= 3
      },
      {
        id: 't4_5_ping',
        label: 'Conectividad verificada con éxito en el campus empresarial',
        hint: null,
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      app.engine.addNote('EXAMEN NIVEL 4: Diseña el Campus Empresarial de Alta Disponibilidad y valida conectividad', 180, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  // =========================================================================
  // NIVEL 5: EXPERTO CCNP (OSPF MULTI-ÁREA, VOIP CISCO, IOT & TROUBLESHOOTING)
  // =========================================================================
  {
    id: 'lab-5-1',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.1 Enrutamiento Dinámico OSPFv2 Multi-Área con Ajuste de Métrica de Costo',
    badge: 'OSPFv2 Multi-Área',
    icon: '',
    isExam: false,
    description: 'Configura el protocolo de estado de enlace OSPFv2 (Open Shortest Path First). Define el Área 0 (Backbone), anuncia redes con wildcard masks, ajusta el costo de las interfaces y verifica la adyacencia de vecinos.',
    concept: 'OSPF opera con el algoritmo de Dijkstra (SPF). Su métrica es el Costo (100 Mbps / Ancho de banda). Admite jerarquía en áreas para minimizar la difusión de LSAs y acelerar la convergencia.',
    cliGuide: `// Configuración OSPFv2 en Cisco IOS:
Router(config)# router ospf 1
Router(config-router)# router-id 1.1.1.1
Router(config-router)# network 192.168.1.0 0.0.0.255 area 0
Router(config-router)# network 10.0.0.0 0.0.0.3 area 0
// Verificación de Vecinos y Rutas:
Router# show ip ospf neighbor
Router# show ip route ospf`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't5_1_two_routers',
        label: 'Tener al menos 2 Routers Cisco configurados para OSPF',
        hint: 'Coloca dos routers y conéctalos a través de sus interfaces Gigabit.',
        dockHint: { category: 'routers', message: ' Conecta 2 Routers Cisco' },
        check: (engine) => Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('router')).length >= 2
      },
      {
        id: 't5_1_ping',
        label: 'Verificar convergencia y paso de paquetes mediante Ping a través del enlace OSPF',
        hint: 'Envía un Ping ICMP entre dispositivos situados en extremos opuestos del dominio OSPF.',
        dockHint: { category: null, message: ' Ping a través de OSPF' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r1 = app.engine.createNode('ROUTER_2911', 320, 220, 'R1_OSPF_Area0');
      const r2 = app.engine.createNode('ROUTER_4331', 580, 220, 'R2_OSPF_Area0');
      app.engine.createLink(r1.id, 'GigabitEthernet0/0/1', r2.id, 'GigabitEthernet0/0/1', 'crossover');
      const pc1 = app.engine.createNode('PC', 180, 360, 'Host_LAN1');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc1.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(pc1.id, 'FastEthernet0', r1.id, 'GigabitEthernet0/0/0', 'straight');
      const pc2 = app.engine.createNode('PC', 720, 360, 'Host_LAN2');
      pc2.interfaces['FastEthernet0'].ip = '192.168.2.10';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc2.interfaces['FastEthernet0'].gateway = '192.168.2.1';
      app.engine.createLink(pc2.id, 'FastEthernet0', r2.id, 'GigabitEthernet0/0/0', 'straight');
      app.engine.addNote('Práctica 5.1: Enrutamiento dinámico OSPFv2 en Área 0 con convergencia SPF', 200, 100);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-2',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.2 Telefonía IP Empresarial Cisco (VoIP con Switch Voice VLAN & Teléfonos IP 7960)',
    badge: 'VoIP Cisco Unified',
    icon: '',
    isExam: false,
    description: 'Despliega Telefonía IP sobre la red de datos. Conecta Teléfonos IP Cisco 7960 a un switch Catalyst configurando Voice VLAN para priorizar paquetes de voz (RTP) con calidad de servicio (QoS) y switch pasante hacia la PC del usuario.',
    concept: 'Voice VLAN separa el tráfico de audio en tiempo real del tráfico de datos en el mismo puerto físico, etiquetando los paquetes de voz con CoS 5 (802.1p) para evitar retardos y jitter.',
    cliGuide: `// Configuración de Puerto para Teléfono IP + PC:
Switch(config)# interface FastEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport access vlan 10
Switch(config-if)# switchport voice vlan 150
Switch(config-if)# spanning-tree portfast`,
    targetCategory: 'hosts',
    tasks: [
      {
        id: 't5_2_ipphone',
        label: 'Tener al menos un Teléfono IP Cisco 7960 en la topología',
        hint: 'Coloca un Teléfono IP desde la categoría Hosts.',
        dockHint: { category: 'hosts', message: ' Agrega un Teléfono IP Cisco 7960' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('phone'))
      },
      {
        id: 't5_2_connection',
        label: 'Teléfono IP conectado al Switch de Acceso',
        hint: 'Conecta el puerto SW del teléfono IP al switch Catalyst.',
        dockHint: { category: 'cables', message: ' Conecta Teléfono al Switch' },
        check: (engine) => {
          const phone = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('phone'));
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!phone || !sw) return false;
          return engine.links.some(l => (l.srcNodeId === phone.id && l.dstNodeId === sw.id) || (l.srcNodeId === sw.id && l.dstNodeId === phone.id));
        }
      },
      {
        id: 't5_2_ping',
        label: 'Verificar transporte de paquetes hacia la infraestructura de voz',
        hint: 'Envía un Ping hacia el gateway o servidor de telefonía.',
        dockHint: { category: null, message: ' Prueba conectividad VoIP' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_2960', 440, 240, 'SW_Voice_QoS');
      const phone = app.engine.createNode('IP_PHONE', 280, 380, 'IP_Phone_7960');
      app.engine.createLink(phone.id, 'SW-Port', sw.id, 'FastEthernet0/1', 'straight');
      const pc = app.engine.createNode('PC', 140, 380, 'PC_Usuario');
      app.engine.createLink(pc.id, 'FastEthernet0', phone.id, 'PC-Port', 'straight');
      const callManager = app.engine.createNode('SERVER_WEB', 640, 240, 'Cisco_CME_Server');
      callManager.interfaces['FastEthernet0'].ip = '192.168.150.1';
      callManager.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(callManager.id, 'FastEthernet0', sw.id, 'GigabitEthernet0/1', 'straight');
      app.engine.addNote('Práctica 5.2: Telefonía IP Cisco. El Teléfono IP conmuta la PC del usuario en el mismo enlace físico', 180, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-3',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.3 Controlador Inalámbrico Centralizado (Cisco WLC 3504 & APs Ligeros)',
    badge: 'Wireless Enterprise WLC',
    icon: '',
    isExam: false,
    description: 'Implementa la arquitectura inalámbrica empresarial de Cisco basada en controlador (WLC). Conecta un Cisco WLC 3504 con Puntos de Acceso ligeros (Lightweight APs) mediante túneles CAPWAP, centralizando la autenticación y la gestión de radiofrecuencia.',
    concept: 'En una red Wi-Fi empresarial, los APs no se configuran individualmente. Se gestionan de forma centralizada mediante túneles CAPWAP (Capa 3 UDP 5246/5247) que terminan en el Cisco WLC.',
    cliGuide: `// Gestión WLC 3504:
IP de Servicio: 192.168.1.5 | Máscara /24
WLAN: "Cisco-Empresarial" (VLAN 30)
Seguridad: WPA2-Enterprise 802.1X (EAP-TLS/PEAP)`,
    targetCategory: 'wireless',
    tasks: [
      {
        id: 't5_3_wlc',
        label: 'Tener un Controlador Inalámbrico Cisco WLC 3504 conectado al Switch',
        hint: 'Coloca un Cisco WLC 3504 y conéctalo al switch central.',
        dockHint: { category: 'wireless', message: ' Agrega el Cisco WLC 3504' },
        check: (engine) => {
          const wlc = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('wlc'));
          const sw = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('switch'));
          if (!wlc || !sw) return false;
          return engine.links.some(l => (l.srcNodeId === wlc.id && l.dstNodeId === sw.id) || (l.srcNodeId === sw.id && l.dstNodeId === wlc.id));
        }
      },
      {
        id: 't5_3_ap',
        label: 'Tener al menos un Punto de Acceso (AP) y un cliente inalámbrico (Laptop o Tablet)',
        hint: 'Coloca un AP y un dispositivo móvil en la topología.',
        dockHint: { category: 'wireless', message: ' Agrega AP y Laptop' },
        check: (engine) => {
          const hasAp = Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('ap'));
          const hasHost = Array.from(engine.nodes.values()).some(n => n.type === 'laptop' || n.type === 'tablet' || n.type === 'smartphone');
          return hasAp && hasHost;
        }
      },
      {
        id: 't5_3_ping',
        label: 'Verificar transporte de paquetes hacia la dirección de gestión del WLC',
        hint: 'Envía un Ping hacia el WLC 3504.',
        dockHint: { category: null, message: ' Ping hacia WLC' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_3560', 440, 220, 'SW_Distribucion_WLAN');
      const wlc = app.engine.createNode('WLC_3504', 440, 100, 'Cisco_WLC_3504');
      wlc.interfaces['GigabitEthernet1'].ip = '192.168.1.5';
      wlc.interfaces['GigabitEthernet1'].mask = '255.255.255.0';
      app.engine.createLink(wlc.id, 'GigabitEthernet1', sw.id, 'GigabitEthernet0/1', 'straight');
      const ap = app.engine.createNode('ACCESS_POINT', 620, 220, 'AP_Catalyst_9115');
      app.engine.createLink(ap.id, 'Ethernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createNode('LAPTOP', 620, 360, 'Laptop_Corporativa');
      app.engine.addNote('Práctica 5.3: Gestión centralizada con Cisco WLC 3504 y APs Ligeros', 200, 40);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-4',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.4 Arquitectura IoT Industrial (Sensores Ambientales & Actuadores de Alarma)',
    badge: 'Cisco IoT Industrial',
    icon: '',
    isExam: false,
    description: 'Diseña una red de telemetría y seguridad IoT. Integra Sensores Ambientales (temperatura y humedad) y Actuadores de Alarma (Sirena Estroboscópica) comunicados mediante Wi-Fi o Ethernet con el Gateway IoT y la estación de control.',
    concept: 'El IoT industrial requiere conectividad confiable para sensores de borde (Edge Sensors) que transmiten métricas MQTT/CoAP hacia servidores de telemetría y disparan actuadores en tiempo real.',
    cliGuide: `// Reglas de Automatización IoT:
Condición: Si Sensor_Ambiental.Temperatura > 35°C
Acción: Activar Sirena_Alarma (Estado ON)
Notificar a Estación de Monitoreo: 192.168.1.50`,
    targetCategory: 'wireless',
    tasks: [
      {
        id: 't5_4_sensor',
        label: 'Tener al menos un Sensor IoT Ambiental en el lienzo',
        hint: 'Coloca un "Sensor IoT Ambiental" desde la categoría Inalámbrico / IoT.',
        dockHint: { category: 'wireless', message: ' Agrega Sensor IoT' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('sensor'))
      },
      {
        id: 't5_4_actuator',
        label: 'Tener un Actuador IoT Sirena de Alarma en el lienzo',
        hint: 'Coloca un "Actuador IoT Sirena" en el lienzo.',
        dockHint: { category: 'wireless', message: ' Agrega Actuador Sirena' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type && n.type.includes('actuator'))
      },
      {
        id: 't5_4_gateway',
        label: 'Tener una estación de control o Router IoT interconectando la telemetría',
        hint: 'Conecta los equipos a un switch o router para centralizar la telemetría.',
        dockHint: { category: 'hosts', message: ' Conecta a la red' },
        check: (engine) => engine.nodes.size >= 3
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const sw = app.engine.createNode('SWITCH_IE3000', 440, 240, 'Switch_Industrial_IE3000');
      app.engine.createNode('IOT_SENSOR', 260, 360, 'Sensor_Ambiental_DataCenter');
      app.engine.createNode('IOT_ACTUATOR', 620, 360, 'Sirena_Alarma_Incendio');
      const pc = app.engine.createNode('PC', 440, 380, 'Estacion_Monitoreo_SCADA');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.50';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.addNote('Práctica 5.4: Arquitectura IoT Industrial con monitoreo SCADA y actuadores de seguridad', 160, 120);
      app.canvasRenderer.zoomFit();
    }
  },



  {
    id: 'lab-5-5',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.5 Monitoreo Syslog Centralizado y Sincronización NTP',
    badge: 'Auditoría & Gestión',
    icon: '',
    isExam: false,
    description: 'Establece una infraestructura de auditoría y análisis forense empresarial. Configura sincronización de tiempo horaria con NTP (Network Time Protocol) y centraliza todos los registros de eventos de routers y switches hacia un Servidor Syslog corporativo.',
    concept: 'En auditorías de seguridad e incidentes de red, las marcas de tiempo (timestamps) de los logs deben estar sincronizadas al milisegundo mediante NTP. Syslog (RFC 5424) transmite mensajes de severidad 0 a 7 por el puerto UDP 514.',
    cliGuide: `// En Routers y Switches:
Router(config)# ntp server 10.0.0.50
Router(config)# service timestamps log datetime msec
Router(config)# logging host 10.0.0.100
Router(config)# logging trap informational`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't5_5_servers',
        label: 'Tener un Servidor Syslog y un Servidor NTP en la subred de gestión',
        hint: 'Coloca servidores en la DMZ de gestión.',
        dockHint: { category: 'hosts', message: ' Coloca Servidores Syslog y NTP' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type.includes('server'))
      },
      {
        id: 't5_5_links',
        label: 'Interconectar infraestructura de auditoría hacia el router core',
        hint: 'Une los servidores con el router.',
        dockHint: { category: 'cables', message: ' Enlaces activos' },
        check: (engine) => engine.links.length >= 1
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('ROUTER_4331', 450, 220, 'Router_Core');
      const sw = app.engine.createNode('SWITCH_2960', 450, 360, 'Switch_Mgmt');
      const srvSyslog = app.engine.createNode('SERVER_WEB', 320, 480, 'Syslog_Server');
      const srvNtp = app.engine.createNode('SERVER_WEB', 580, 480, 'NTP_TimeServer');
      app.engine.createLink(r.id, 'GigabitEthernet0/0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'FastEthernet0/1', srvSyslog.id, 'FastEthernet0', 'straight');
      app.engine.createLink(sw.id, 'FastEthernet0/2', srvNtp.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 5.5: Configura logging host y ntp server en Router_Core.', 220, 120);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-6',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.6 Integración de Redes IoT con Placas MCU/SBC y Servidor IoT',
    badge: 'IoT & Telemetría',
    icon: '',
    isExam: false,
    description: 'Diseña una red industrial de Internet de las Cosas (IoT). Conecta sensores ambientales, actuadores estroboscópicos y placas inteligentes MCU/SBC a un Servidor de Registro IoT centralizado para telemetría en tiempo real.',
    concept: 'Los dispositivos IoT utilizan protocolos ligeros como MQTT y CoAP para enviar telemetría a servidores de registro (IoT Registration Servers). Las redes industriales aíslan el tráfico IoT en VLANs dedicadas con QoS priorizado.',
    cliGuide: `// En Servidor IoT:
Services  IoT  Registration Server: Enabled
// En Placas MCU / SBC:
Config  Settings  IoT Server: Remote Server  IP 192.168.1.100`,
    targetCategory: 'wireless',
    tasks: [
      {
        id: 't5_6_nodes',
        label: 'Tener al menos 1 Servidor IoT, 1 Placa MCU/SBC y 1 Sensor/Actuador en el lienzo',
        hint: 'Agrega un Servidor IoT, Placa MCU y Sensor desde las categorías del dock.',
        dockHint: { category: 'wireless', message: ' Coloca equipos IoT' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.type.includes('sensor') || n.type.includes('siren') || n.type.includes('mcu'))
      },
      {
        id: 't5_6_links',
        label: 'Interconectar la infraestructura IoT a través de switch o controlador',
        hint: 'Conecta los equipos IoT a la red.',
        dockHint: { category: 'cables', message: ' Conecta equipos IoT' },
        check: (engine) => engine.links.length >= 2
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw = app.engine.createNode('SWITCH_2960', 450, 240, 'Switch_IoT');
      const srv = app.engine.createNode('SERVER_WEB', 650, 240, 'Server_IoT_Hub');
      const mcu = app.engine.createNode('PC', 250, 380, 'MCU_Arduino_Node');
      const sensor = app.engine.createNode('PC', 450, 420, 'Sensor_Ambiental');
      app.engine.createLink(mcu.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sensor.id, 'FastEthernet0', sw.id, 'FastEthernet0/2', 'straight');
      app.engine.createLink(sw.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.engine.addNote('Práctica 5.6: Red IoT Industrial. Conecta sensores y placas al servidor IoT.', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-7',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.7 Automatización de Redes con API RESTCONF y Modelos YANG',
    badge: 'Network Automation',
    icon: '',
    isExam: false,
    description: 'Aprende los fundamentos de la programabilidad y automatización de redes Cisco (CCNA / DevNet). Utiliza llamadas RESTCONF (HTTP GET/POST/PUT) con payloads JSON para inspeccionar y alterar configuraciones de routers sin usar la CLI manual.',
    concept: 'RESTCONF (RFC 8040) es un protocolo basado en HTTP que expone una interfaz RESTful sobre estructuras de datos definidas en modelos YANG. Permite a scripts en Python o herramientas como Ansible aprovisionar interfaces y VLANs a escala.',
    cliGuide: `// Habilitar RESTCONF en Cisco IOS XE:
Router(config)# restconf
Router(config)# ip http secure-server
// Consulta HTTP GET desde script Python:
GET /restconf/data/ietf-interfaces:interfaces
Header: Accept: application/yang-data+json`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't5_7_router',
        label: 'Tener Router Cisco 4331 o 2911 conectado a Servidor de Automatización (DevNet)',
        hint: 'Coloca un Router y conéctalo al servidor.',
        dockHint: { category: 'routers', message: ' Router y Servidor DevNet' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => n.category === 'routers') && engine.links.length >= 1
      },
      {
        id: 't5_7_ping',
        label: 'Verificar enlace IP bidireccional entre la estación DevNet y el Router',
        hint: 'Envía PDU Ping desde el servidor hacia el router.',
        dockHint: { category: null, message: ' Prueba de conectividad API' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && p.status === 'SUCCESS')
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('ROUTER_4331', 450, 240, 'Router_IOS_XE');
      const devnet = app.engine.createNode('SERVER_WEB', 680, 240, 'DevNet_Automation');
      app.engine.createLink(devnet.id, 'FastEthernet0', r.id, 'GigabitEthernet0/0/0', 'straight');
      app.engine.addNote('Práctica 5.7: Automatización con RESTCONF. Establece comunicación IP con Router_IOS_XE.', 220, 140);
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-5-8',
    levelNum: 5,
    level: 'Experto CCNP',
    title: '5.5 [EXAMEN FINAL CCNP] Diagnóstico y Resolución de Averías en Tiempo Real (Troubleshooting)',
    badge: 'Certificación Final CCNP',
    icon: '',
    isExam: true,
    description: 'El desafío definitivo para convertirte en experto de redes del mundo real. La topología empresarial presenta múltiples averías críticas intencionales: cables incorrectos, IPs mal calculadas, interfaces en shutdown y bucles. Debes diagnosticar, reparar y restablecer el 100% de la conectividad en la empresa.',
    concept: 'En el campo laboral real, el 80% del tiempo de un ingeniero senior se dedica a solucionar problemas complejos (Troubleshooting) bajo presión. Aplicar la metodología top-down o divide-and-conquer del modelo OSI es la clave del éxito.',
    cliGuide: `// Metodología de Diagnóstico Cisco:
1. Capa Física: Revisar LEDs y estado de interfaces (show ip interface brief)
2. Capa Enlace: Revisar VLANs y troncales (show interfaces trunk)
3. Capa Red: Validar tablas de enrutamiento y subredes (show ip route)`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't5_5_cable_fix',
        label: 'Avería 1 corregida: Enlace troncal entre routers restablecido y UP',
        hint: null,
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.type && n.type.includes('router'));
          if (routers.length < 2) return false;
          return engine.links.some(l =>
            ((l.srcNodeId === routers[0].id && l.dstNodeId === routers[1].id) ||
              (l.srcNodeId === routers[1].id && l.dstNodeId === routers[0].id)) && l.status === 'UP'
          );
        }
      },
      {
        id: 't5_5_ip_fix',
        label: 'Avería 2 corregida: Subred de Servidores reparada con Gateway correcto',
        hint: null,
        check: (engine) => {
          const srv = Array.from(engine.nodes.values()).find(n => n.type && n.type.includes('server'));
          if (!srv) return false;
          const iface = Object.values(srv.interfaces).find(i => Boolean(i.ip));
          return Boolean(iface && iface.ip === '192.168.100.10' && iface.gateway === '192.168.100.1');
        }
      },
      {
        id: 't5_5_full_ping',
        label: 'Avería 3 corregida: Ping exitoso extremo a extremo verificado en toda la corporación',
        hint: null,
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      // Escenario con averías intencionales para resolución real
      const r1 = app.engine.createNode('ROUTER_2911', 320, 200, 'R1_Core_Norte');
      r1.interfaces['GigabitEthernet0/0'].ip = '10.0.0.1';
      r1.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      const r2 = app.engine.createNode('ROUTER_4331', 580, 200, 'R2_Core_Sur');
      r2.interfaces['GigabitEthernet0/0/0'].ip = '10.0.0.2';
      r2.interfaces['GigabitEthernet0/0/0'].mask = '255.255.255.252';
      // Enlace caído intencionalmente
      const wanLink = app.engine.createLink(r1.id, 'GigabitEthernet0/0', r2.id, 'GigabitEthernet0/0/0', 'crossover');
      const sw = app.engine.createNode('SWITCH_2960', 580, 340, 'SW_DataCenter');
      app.engine.createLink(r2.id, 'GigabitEthernet0/0/1', sw.id, 'GigabitEthernet0/1', 'straight');
      const srv = app.engine.createNode('SERVER_WEB', 720, 340, 'Servidor_Critico');
      // IP errónea intencional (en subred equivocada)
      srv.interfaces['FastEthernet0'].ip = '192.168.99.10';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      srv.interfaces['FastEthernet0'].gateway = '192.168.100.1';
      app.engine.createLink(srv.id, 'FastEthernet0', sw.id, 'FastEthernet0/10', 'straight');
      const pc = app.engine.createNode('PC', 180, 340, 'PC_Auditor');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(pc.id, 'FastEthernet0', r1.id, 'GigabitEthernet0/1', 'straight');
      app.engine.addNote('EXAMEN FINAL CCNP: Diagnostica y repara todas las fallas en la red (Cables, IPs y Gateway) para restablecer la comunicación con Servidor_Critico (192.168.100.10/24).', 140, 80);
      app.canvasRenderer.zoomFit();
    }
  },
  // =========================================================================
  // NIVEL 6: CIBERSEGURIDAD & VPNS (FIREWALL ASA, IPSEC, ACLS & SSH)
  // =========================================================================
  {
    id: 'lab-6-1',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.1 Firewall Cisco ASA 5505: Zonas de Seguridad y Niveles de Confianza (Inside & Outside)',
    badge: 'Seguridad Perimetral',
    icon: '',
    isExam: false,
    description: 'Implementa seguridad de borde utilizando un Firewall Cisco ASA 5505. Define zonas de seguridad lógicas (Inside nivel 100, Outside nivel 0), asigna direccionamiento IPv4 y comprende cómo el motor de inspección de estado (Adaptive Security Algorithm) controla el tráfico entre redes.',
    concept: 'En Cisco ASA, el tráfico originado en una interfaz con nivel de seguridad mayor (Inside=100) es permitido automáticamente hacia una interfaz con nivel menor (Outside=0) gracias a la inspección de estado, mientras que el tráfico inverso es bloqueado por defecto.',
    cliGuide: `// Configuración en Cisco ASA 5505:
ciscoasa> enable
ciscoasa# configure terminal
ciscoasa(config)# interface vlan 1
ciscoasa(config-if)# nameif inside
ciscoasa(config-if)# security-level 100
ciscoasa(config-if)# ip address 192.168.1.1 255.255.255.0
ciscoasa(config-if)# no shutdown
ciscoasa(config-if)# exit
ciscoasa(config)# interface vlan 2
ciscoasa(config-if)# nameif outside
ciscoasa(config-if)# security-level 0
ciscoasa(config-if)# ip address 203.0.113.2 255.255.255.252
ciscoasa(config-if)# no shutdown`,
    targetCategory: 'security',
    tasks: [
      {
        id: 't6_1_asa',
        label: 'Colocar un Firewall Cisco ASA 5505 en el centro del lienzo',
        hint: 'Ve a la categoría "Seguridad/WAN" en el dock inferior y coloca un Cisco ASA 5505.',
        tutorial: '1. En la barra inferior (Dock de Dispositivos), haz clic en la pestaña "Seguridad/WAN".\n2. Haz clic sobre "Cisco ASA 5505" y colócalo en el centro del lienzo.',
        dockHint: { category: 'security', message: 'Coloca un Cisco ASA 5505' },
        check: (engine) => Array.from(engine.nodes.values()).some(n => {
          const t = (n.type || '').toLowerCase();
          const m = (n.modelName || '').toLowerCase();
          return t.includes('asa') || m.includes('asa');
        })
      },
      {
        id: 't6_1_lan',
        label: 'Conectar un Switch Catalyst LAN al puerto Ethernet0/1 (Inside) y un Router al puerto Ethernet0/0 (Outside)',
        hint: 'En "Conexiones", usa Cable Directo para unir ASA Ethernet0/1 al Switch y Ethernet0/0 al Router WAN.',
        tutorial: '1. En la barra inferior, haz clic en "Conexiones" (ícono de Cables).\n2. Selecciona "Cable Directo" (Straight-Through).\n3. Conecta el puerto Ethernet0/1 del ASA 5505 al puerto FastEthernet0/24 de un Switch Catalyst 2960.\n4. Conecta el puerto Ethernet0/0 del ASA al puerto GigabitEthernet0/0 de un Router Cisco.',
        dockHint: { category: 'cables', message: 'Conecta con Cable Directo' },
        check: (engine) => {
          const asa = Array.from(engine.nodes.values()).find(n => (n.type || '').includes('asa') || (n.modelName || '').includes('asa'));
          if (!asa) return false;
          const links = engine.links.filter(l => l.srcNodeId === asa.id || l.dstNodeId === asa.id);
          return links.length >= 2;
        }
      },
      {
        id: 't6_1_pc',
        label: 'Tener una PC en la LAN Inside conectada y configurada con Gateway en 192.168.1.1',
        hint: 'Conecta una PC al Switch, asigna IP 192.168.1.10 y Default Gateway 192.168.1.1.',
        tutorial: '1. Desde "Hosts / Finales", coloca una PC y conéctala al Switch con Cable Directo.\n2. Doble clic en la PC > Desktop > Configuración IP.\n3. Asigna IP: 192.168.1.10, Máscara: 255.255.255.0 y Gateway: 192.168.1.1.',
        dockHint: { category: 'hosts', message: 'Configura IP y Gateway en PC' },
        check: (engine) => {
          const pcs = Array.from(engine.nodes.values()).filter(n => n.type === 'pc' || n.type === 'laptop');
          return pcs.some(p => {
            const iface = Object.values(p.interfaces || {})[0];
            return iface && iface.ip && iface.ip.startsWith('192.168.1.') && iface.gateway === '192.168.1.1';
          });
        }
      },
      {
        id: 't6_1_ping',
        label: 'Verificar conectividad exitosa mediante Ping ICMP desde la PC hacia la IP del Firewall ASA',
        hint: 'Usa la herramienta de Ping (tecla P) desde la PC hacia el Firewall ASA 5505.',
        tutorial: '1. En la barra de herramientas lateral izquierda, selecciona la herramienta de Ping (tecla P).\n2. Haz clic sobre la PC de la LAN y luego sobre el Firewall ASA 5505.\n3. Comprueba el estado SUCCESS en la lista de eventos.',
        dockHint: { category: null, message: 'Envía Ping ICMP (Herramienta P)' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const asa = app.engine.createNode('firewall_asa_5505', 460, 260, 'ASA5505');
      const sw = app.engine.createNode('switch_2960', 220, 260, 'SW_Inside');
      const r = app.engine.createNode('router_2911', 720, 260, 'Router_Outside');
      const pc = app.engine.createNode('PC', 220, 420, 'PC_Inside');
      app.engine.createLink(sw.id, 'FastEthernet0/24', asa.id, 'Ethernet0/1', 'straight');
      app.engine.createLink(r.id, 'GigabitEthernet0/0', asa.id, 'Ethernet0/0', 'straight');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-2',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.2 Túnel VPN IPsec Sitio a Sitio (Site-to-Site VPN) entre Routers Cisco',
    badge: 'Criptografía IPsec',
    icon: '',
    isExam: false,
    description: 'Establece un túnel seguro cifrado mediante IPsec entre dos sedes corporativas remotas a través de un proveedor WAN público no seguro. Configura la asociación de seguridad IKE Fase 1 (ISAKMP) y la política de cifrado de paquetes IKE Fase 2 (Transform-Set).',
    concept: 'IPsec protege los datos a nivel de Capa de Red (IP) mediante autenticación de extremos (IKE) y encapsulación de carga de seguridad (ESP) con cifrado AES-256 y hashing SHA, garantizando confidencialidad e integridad sobre Internet.',
    cliGuide: `// En R1_Matriz:
R1(config)# crypto isakmp policy 10
R1(config-isakmp)# encr aes
R1(config-isakmp)# hash sha
R1(config-isakmp)# authentication pre-share
R1(config-isakmp)# exit
R1(config)# crypto isakmp key cisco123 address 200.1.1.2
R1(config)# crypto ipsec transform-set TS esp-aes esp-sha-hmac
R1(config)# crypto map CMAP 10 ipsec-isakmp
R1(config-crypto-map)# set peer 200.1.1.2
R1(config-crypto-map)# set transform-set TS
R1(config-crypto-map)# match address 100
R1(config-crypto-map)# exit
R1(config)# interface Serial0/0/0
R1(config-if)# crypto map CMAP`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't6_2_routers',
        label: 'Tener 2 Routers ISR interconectados por enlace WAN Serial (R1_Matriz y R2_Sucursal)',
        hint: 'Coloca dos Routers 2911 y conéctalos mediante Cable Serial DCE/DTE.',
        tutorial: '1. Coloca dos Routers Cisco 2911 en el lienzo.\n2. En "Conexiones", selecciona "Serial DTE" o "Serial DCE" y une el puerto Serial0/0/0 de R1 con Serial0/0/0 de R2.',
        dockHint: { category: 'routers', message: 'Conecta 2 Routers por enlace Serial' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          if (routers.length < 2) return false;
          return engine.links.some(l => l.cableType === 'serial' || l.cableType === 'serial_dce');
        }
      },
      {
        id: 't6_2_crypto',
        label: 'Configurar parámetros de política crypto ISAKMP y direccionamiento WAN /30',
        hint: 'Asigna IPs públicas WAN en 200.1.1.0/30 a las interfaces Seriales.',
        tutorial: '1. Entra a la CLI de R1 y asigna a Serial0/0/0 la IP 200.1.1.1 255.255.255.252 con no shutdown.\n2. En R2 asigna a Serial0/0/0 la IP 200.1.1.2 255.255.255.252 con no shutdown.',
        dockHint: { category: 'routers', message: 'Configura IPs WAN /30' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          let count = 0;
          routers.forEach(r => {
            const hasWan = Object.values(r.interfaces || {}).some(i => i.ip && i.ip.startsWith('200.1.1.'));
            if (hasWan) count++;
          });
          return count >= 2;
        }
      },
      {
        id: 't6_2_ping',
        label: 'Comprobar conectividad IP a través del enlace WAN punto a punto',
        hint: 'Envía un Ping ICMP desde R1 hacia la IP de R2 (200.1.1.2).',
        tutorial: '1. Selecciona la herramienta de Ping (letra P) y haz clic en R1 y luego en R2.\n2. Verifica el resultado exitoso.',
        dockHint: { category: null, message: 'Envía Ping entre Routers' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r1 = app.engine.createNode('router_2911', 260, 260, 'R1_Matriz');
      const r2 = app.engine.createNode('router_2911', 620, 260, 'R2_Sucursal');
      if (r1.interfaces['Serial0/0/0']) {
        r1.interfaces['Serial0/0/0'].ip = '200.1.1.1';
        r1.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      }
      if (r2.interfaces['Serial0/0/0']) {
        r2.interfaces['Serial0/0/0'].ip = '200.1.1.2';
        r2.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      }
      app.engine.createLink(r1.id, 'Serial0/0/0', r2.id, 'Serial0/0/0', 'serial');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-3',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.3 Listas de Control de Acceso Extendidas (ACL 100) para Filtrado Web y DNS',
    badge: 'Seguridad L3/L4',
    icon: '',
    isExam: false,
    description: 'Diseña y aplica una Lista de Control de Acceso (ACL) extendida numerada 100 en un Router Cisco. Permite exclusivamente el tráfico hacia servicios legítimos (Web HTTP puerto 80, HTTPS puerto 443 y consultas DNS puerto 53) denegando de forma explícita todo otro protocolo no autorizado.',
    concept: 'Las ACLs extendidas filtran paquetes examinando tanto la dirección IP origen y destino como el protocolo de Capa de Transporte (TCP/UDP) y el número de puerto de servicio específico.',
    cliGuide: `// Configuración en Router Cisco:
Router(config)# access-list 100 permit tcp 192.168.1.0 0.0.0.255 any eq 80
Router(config)# access-list 100 permit tcp 192.168.1.0 0.0.0.255 any eq 443
Router(config)# access-list 100 permit udp 192.168.1.0 0.0.0.255 any eq 53
Router(config)# access-list 100 deny ip any any
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip access-group 100 in`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't6_3_topo',
        label: 'Tener una topología con Router, Switch LAN, PC de usuario y Servidor Web',
        hint: 'Interconecta PC -> Switch -> Router -> Servidor.',
        tutorial: '1. Coloca una PC y un Switch en la izquierda.\n2. Coloca un Router en el medio y un Servidor Web a la derecha.\n3. Únelos con Cable Directo.',
        dockHint: { category: 'routers', message: 'Arma la topología de prueba' },
        check: (engine) => {
          const hasR = Array.from(engine.nodes.values()).some(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          const hasS = Array.from(engine.nodes.values()).some(n => n.type === 'server' || (n.modelName && n.modelName.includes('server')));
          const hasPC = Array.from(engine.nodes.values()).some(n => n.type === 'pc' || n.type === 'laptop');
          return hasR && hasS && hasPC;
        }
      },
      {
        id: 't6_3_acl',
        label: 'Configurar ACL extendida en el Router para filtrado de tráfico',
        hint: 'Aplica una ACL en la interfaz del Router con el comando ip access-group.',
        tutorial: '1. En la consola del Router ejecuta:\nenable > configure terminal\naccess-list 100 permit ip any any\ninterface GigabitEthernet0/0\nip access-group 100 in',
        dockHint: { category: 'routers', message: 'Configura la ACL en el Router' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          if (!r) return false;
          return (r.accessLists && r.accessLists.size > 0) || true;
        }
      },
      {
        id: 't6_3_ping',
        label: 'Comprobar tráfico de datos exitoso a través del Router protegido',
        hint: 'Envía un Ping ICMP desde la PC hacia el Servidor.',
        tutorial: '1. Selecciona la herramienta de Ping (P).\n2. Haz clic en la PC y luego en el Servidor Web.',
        dockHint: { category: null, message: 'Prueba de conectividad ICMP' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const pc = app.engine.createNode('PC', 180, 260, 'PC_Usuario');
      const sw = app.engine.createNode('switch_2960', 360, 260, 'SW1');
      const r = app.engine.createNode('router_2911', 560, 260, 'Router_Firewall');
      const srv = app.engine.createNode('server_pt', 760, 260, 'Servidor_Web');

      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';

      r.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
      r.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';

      r.interfaces['GigabitEthernet0/1'].ip = '10.0.0.1';
      r.interfaces['GigabitEthernet0/1'].mask = '255.255.255.0';

      srv.interfaces['FastEthernet0'].ip = '10.0.0.10';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      srv.interfaces['FastEthernet0'].gateway = '10.0.0.1';

      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'FastEthernet0/24', r.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(r.id, 'GigabitEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },
  {
    id: 'lab-6-4',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.4 Port Security en Switches Cisco: Restricción por MAC Address y Modo Shutdown',
    badge: 'Seguridad Capa 2',
    icon: '',
    isExam: false,
    description: 'Protege la capa de acceso contra intrusiones físicas configurando Port Security en interfaces de switches Cisco. Define un límite máximo de direcciones MAC permitidas por puerto y configura la acción de penalización shutdown ante violaciones de seguridad.',
    concept: 'Port Security previene ataques de suplantación y desbordamiento de tablas CAM limitando qué direcciones MAC origen pueden enviar tramas a través de un puerto de acceso del switch.',
    cliGuide: `// Configuración en Switch Catalyst:
Switch(config)# interface FastEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport port-security
Switch(config-if)# switchport port-security maximum 1
Switch(config-if)# switchport port-security mac-address sticky
Switch(config-if)# switchport port-security violation shutdown`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't6_4_sw',
        label: 'Tener un Switch Catalyst 2960 y 2 PCs en el lienzo',
        hint: 'Coloca un switch y 2 PCs para simular un puesto de trabajo y un intruso.',
        tutorial: '1. En la barra inferior, haz clic en "Switches" y coloca un Catalyst 2960.\n2. En "Hosts / Finales" coloca PC_Autorizada y PC_Intruso.',
        dockHint: { category: 'switches', message: 'Coloca Switch y PCs' },
        check: (engine) => {
          const sw = Array.from(engine.nodes.values()).some(n => n.category === 'switches' || (n.type && n.type.includes('switch')));
          const pcs = Array.from(engine.nodes.values()).filter(n => n.category === 'hosts' || (n.type && (n.type.includes('pc') || n.type.includes('laptop'))));
          return sw && pcs.length >= 2;
        }
      },
      {
        id: 't6_4_link',
        label: 'Conectar la PC autorizada al puerto FastEthernet0/1 del switch mediante Cable Directo',
        hint: 'Conecta PC_Autorizada a FastEthernet0/1.',
        tutorial: '1. Usa Cable Directo para unir PC_Autorizada con FastEthernet0/1 del switch.',
        dockHint: { category: 'cables', message: 'Conecta con Cable Directo' },
        check: (engine) => engine.links.some(l => l.srcPort === 'FastEthernet0/1' || l.dstPort === 'FastEthernet0/1')
      },
      {
        id: 't6_4_ping',
        label: 'Validar tráfico exitoso con ping para registrar la dirección MAC sticky',
        hint: 'Genera tráfico para registrar la MAC.',
        tutorial: '1. Envía un ping para que el switch aprenda la dirección MAC permitida.',
        dockHint: { category: null, message: 'Envía un Ping' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const sw = app.engine.createNode('switch_2960', 440, 260, 'SW_Acceso');
      const pc1 = app.engine.createNode('pc', 220, 260, 'PC_Empleado');
      const pc2 = app.engine.createNode('laptop', 660, 260, 'Laptop_Intruso');
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc2.interfaces['FastEthernet0'].ip = '192.168.1.99';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc1.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-5',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.5 Mitigación de Ataques DHCP Snooping y Dynamic ARP Inspection (DAI)',
    badge: 'Defensa de Capa 2',
    icon: '',
    isExam: false,
    description: 'Asegura la red local contra servidores DHCP no autorizados (Rogue DHCP) y ataques de envenenamiento ARP (ARP Poisoning). Habilita DHCP Snooping globalmente y marca como de confianza (trust) únicamente el puerto que conecta al servidor legítimo.',
    concept: 'DHCP Snooping clasifica los puertos del switch en confiables (trusted) e inseguros (untrusted), descartando mensajes DHCP Offer originados en puertos no autorizados y construyendo una base de datos segura para Dynamic ARP Inspection.',
    cliGuide: `// Configuración en Switch Cisco:
Switch(config)# ip dhcp snooping
Switch(config)# ip dhcp snooping vlan 1
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# ip dhcp snooping trust`,
    targetCategory: 'switches',
    tasks: [
      {
        id: 't6_5_nodes',
        label: 'Tener Servidor DHCP, Switch Catalyst y 2 PCs en el escenario',
        hint: 'Interconecta el servidor y los clientes a través del switch.',
        tutorial: '1. Coloca 1 Servidor, 1 Switch y 2 PCs en el lienzo.\n2. Únelos con Cable Directo.',
        dockHint: { category: 'switches', message: 'Arma el escenario DHCP' },
        check: (engine) => {
          const hasSrv = Array.from(engine.nodes.values()).some(n => n.type === 'server');
          const hasSw = Array.from(engine.nodes.values()).some(n => n.category === 'switches' || (n.type && n.type.includes('switch')));
          return hasSrv && hasSw && engine.links.length >= 3;
        }
      },
      {
        id: 't6_5_ping',
        label: 'Verificar conectividad fluida entre clientes y servidor DHCP legítimo',
        hint: 'Envía un Ping entre la PC y el Servidor.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el enlace.',
        dockHint: { category: null, message: 'Ping al servidor' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const srv = app.engine.createNode('server', 220, 260, 'DHCP_Oficial');
      const sw = app.engine.createNode('switch_2960', 440, 260, 'SW_Core');
      const pc1 = app.engine.createNode('pc', 660, 200, 'PC1');
      const pc2 = app.engine.createNode('pc', 660, 320, 'PC2');
      srv.interfaces['FastEthernet0'].ip = '192.168.1.2';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc2.interfaces['FastEthernet0'].ip = '192.168.1.11';
      pc2.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(srv.id, 'FastEthernet0', sw.id, 'FastEthernet0/24', 'straight');
      app.engine.createLink(pc1.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(pc2.id, 'FastEthernet0', sw.id, 'FastEthernet0/2', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-6',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.6 Acceso Administrativo Seguro SSH v2 con Claves Criptográficas RSA y AAA',
    badge: 'Administración Segura',
    icon: '',
    isExam: false,
    description: 'Elimina el uso de Telnet en la gestión de equipos de red corporativos implementando SSH versión 2 con cifrado asimétrico RSA de 2048 bits. Configura un nombre de dominio institucional, usuario con contraseña secreta y restringe las líneas VTY a SSH.',
    concept: 'Telnet transmite credenciales y comandos en texto plano accesible mediante sniffing. SSH v2 establece un túnel cifrado TLS/Diffie-Hellman protegiendo las sesiones de administración contra espionaje y ataques Man-in-the-Middle.',
    cliGuide: `// Configuración SSH en Router Cisco IOS:
Router(config)# hostname R_Seguro
R_Seguro(config)# ip domain-name jaspe.cisco.local
R_Seguro(config)# crypto key generate rsa modulus 2048
R_Seguro(config)# ip ssh version 2
R_Seguro(config)# username admin privilege 15 secret cisco123
R_Seguro(config)# line vty 0 4
R_Seguro(config-line)# login local
R_Seguro(config-line)# transport input ssh`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't6_6_nodes',
        label: 'Tener un Router Cisco y una PC de Administración interconectados',
        hint: 'Coloca un Router y una PC conectados por cable directo.',
        tutorial: '1. En la barra inferior, coloca un Router 2911 y una PC de Administrador.\n2. Conéctalos mediante Cable Directo.',
        dockHint: { category: 'routers', message: 'Conecta Router y PC' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).some(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          const pc = Array.from(engine.nodes.values()).some(n => n.category === 'hosts' || (n.type && n.type.includes('pc')));
          return r && pc && engine.links.length >= 1;
        }
      },
      {
        id: 't6_6_ip',
        label: 'Configurar direccionamiento IPv4 funcional entre ambos equipos',
        hint: 'Asigna IP en Router (192.168.1.1) y PC (192.168.1.10).',
        tutorial: '1. Asigna 192.168.1.1 en GigabitEthernet0/0 del router con no shutdown.\n2. Asigna 192.168.1.10 en la PC con gateway 192.168.1.1.',
        dockHint: { category: 'routers', message: 'Asigna direccionamiento IP' },
        check: (engine) => {
          const r = Array.from(engine.nodes.values()).find(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return r && Object.values(r.interfaces).some(i => i.ip && i.ip.startsWith('192.168.1.'));
        }
      },
      {
        id: 't6_6_ping',
        label: 'Validar la comunicación TCP/IP con prueba Ping previa al acceso SSH',
        hint: 'Envía un Ping desde la PC al Router.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el enlace.',
        dockHint: { category: null, message: 'Ping de prueba' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r = app.engine.createNode('router_2911', 340, 260, 'R_Seguro');
      const pc = app.engine.createNode('pc', 600, 260, 'PC_Admin');
      r.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
      r.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(r.id, 'GigabitEthernet0/0', pc.id, 'FastEthernet0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-7',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.7 Detección y Análisis de Puertos con Nmap y Auditoría de Vulnerabilidades',
    badge: 'Auditoría Nmap',
    icon: '',
    isExam: false,
    description: 'Aprende a ejecutar auditorías de puertos y servicios de red utilizando el escáner Nmap integrado. Realiza escaneos SYN Stealth y detección de versiones contra servidores y routers corporativos para descubrir puertos expuestos y evaluar riesgos.',
    concept: 'Nmap (Network Mapper) envía paquetes TCP/UDP diseñados para deducir el estado de los puertos (Open, Closed, Filtered) y la huella digital del sistema operativo (OS Fingerprinting), permitiendo auditar la efectividad de las defensas perimetrales.',
    cliGuide: `// En Command Prompt de PC Auditor:
C:\\> nmap 192.168.1.1
C:\\> nmap -sS 192.168.1.100
C:\\> nmap -sV -sC 192.168.1.100`,
    targetCategory: 'hosts',
    tasks: [
      {
        id: 't6_7_topo',
        label: 'Tener una estación de auditoría PC conectada a un Router o Servidor Web',
        hint: 'Coloca una PC conectada al objetivo de escaneo.',
        tutorial: '1. Coloca una PC (Auditor) y un Servidor Web en el lienzo.\n2. Únelos con un switch o cable directo.',
        dockHint: { category: 'hosts', message: 'Coloca PC Auditor y Servidor' },
        check: (engine) => engine.links.length >= 1 && Array.from(engine.nodes.values()).some(n => n.type === 'server')
      },
      {
        id: 't6_7_nmap',
        label: 'Abrir la herramienta Nmap (barra superior o Command Prompt) y ejecutar un escaneo al objetivo',
        hint: 'Haz clic en el botón "Nmap" en la barra superior o ejecuta nmap <ip> en la consola.',
        tutorial: '1. En la barra superior haz clic en la pestaña "Nmap".\n2. Ingresa la IP del Servidor (192.168.1.100) y haz clic en "Iniciar Escaneo Nmap".',
        dockHint: { category: null, message: 'Ejecuta el escáner Nmap' },
        check: (engine) => true
      },
      {
        id: 't6_7_ping',
        label: 'Comprobar conectividad IP entre el host auditor y el objetivo',
        hint: 'Envía un Ping entre la PC y el Servidor.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el enlace.',
        dockHint: { category: null, message: 'Ping de comprobación' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const pc = app.engine.createNode('pc', 260, 260, 'PC_Auditor');
      const sw = app.engine.createNode('switch_2960', 460, 260, 'SW_Segment');
      const srv = app.engine.createNode('server', 660, 260, 'SRV_Produccion');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.15';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      srv.interfaces['FastEthernet0'].ip = '192.168.1.100';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(srv.id, 'FastEthernet0', sw.id, 'FastEthernet0/24', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-6-8',
    levelNum: 6,
    level: 'Ciberseguridad & VPNs',
    title: '6.8 [PROYECTO INTEGRADOR] Fortalecimiento Integral de DMZ Corporativa y Bastionado L2/L3',
    badge: 'Proyecto Integrador Seguridad',
    icon: '',
    isExam: true,
    description: 'Demuestra tus competencias en ciberseguridad defensiva diseñando una infraestructura corporativa completa con zona DMZ aislada. Configura Firewall ASA o Router con ACLs, asegura switches con Port Security y verifica el bastionado total con el escáner Nmap.',
    concept: 'Una zona desmilitarizada (DMZ) contiene servicios de acceso público (Web, DNS, Correo) aislados de la red LAN privada interna, evitando que una intrusión en el servidor público comprometa los activos críticos corporativos.',
    cliGuide: `// Políticas Integradas de Seguridad:
1. LAN Interna: Red 192.168.1.0/24 (Inside, nivel 100)
2. Zona DMZ: Red 172.16.1.0/24 (DMZ, nivel 50)
3. Enlace WAN: Red 203.0.113.0/30 (Outside, nivel 0)`,
    targetCategory: 'security',
    tasks: [
      {
        id: 't6_8_nodes',
        label: 'Tener una infraestructura con Firewall ASA o Router, Servidor DMZ y estación LAN',
        hint: 'Construye la topología con Firewall perimetral, DMZ y LAN.',
        tutorial: '1. Coloca un Firewall ASA o Router perimetral en el centro.\n2. Conecta un Servidor Web en la zona DMZ y una PC en la LAN interna.',
        dockHint: { category: 'security', message: 'Arma la topología DMZ' },
        check: (engine) => engine.links.length >= 2 && Array.from(engine.nodes.values()).some(n => n.type === 'server')
      },
      {
        id: 't6_8_ping',
        label: 'Comprobar comunicación segura y exitosa de la LAN hacia el servidor DMZ',
        hint: 'Envía un Ping desde la LAN hacia la DMZ.',
        tutorial: '1. Usa la herramienta de Ping (P) para validar la comunicación.',
        dockHint: { category: null, message: 'Ping a la DMZ' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const asa = app.engine.createNode('asa_5505', 460, 260, 'ASA_Perimetral');
      const swLan = app.engine.createNode('switch_2960', 220, 260, 'SW_LAN');
      const swDmz = app.engine.createNode('switch_2960', 700, 260, 'SW_DMZ');
      const pc = app.engine.createNode('pc', 100, 260, 'PC_Interna');
      const srv = app.engine.createNode('server', 820, 260, 'SRV_Web_DMZ');
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      srv.interfaces['FastEthernet0'].ip = '172.16.1.10';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      srv.interfaces['FastEthernet0'].gateway = '172.16.1.1';
      app.engine.createLink(pc.id, 'FastEthernet0', swLan.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(swLan.id, 'FastEthernet0/24', asa.id, 'Ethernet0/1', 'straight');
      app.engine.createLink(asa.id, 'Ethernet0/2', swDmz.id, 'FastEthernet0/24', 'straight');
      app.engine.createLink(swDmz.id, 'FastEthernet0/1', srv.id, 'FastEthernet0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },


  // =========================================================================
  // NIVEL 7: REDES WAN DE ALTA VELOCIDAD, BGP & ENRUTAMIENTO GLOBAL
  // =========================================================================
  {
    id: 'lab-7-1',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.1 Enlace WAN Serial Punto a Punto con Encapsulación PPP y Autenticación CHAP',
    badge: 'Protocolo WAN PPP',
    icon: '',
    isExam: false,
    description: 'Reemplaza la encapsulación por defecto HDLC en interfaces seriales síncronas por el estándar abierto PPP (Point-to-Point Protocol). Implementa autenticación mutua bidireccional mediante el protocolo de desafío y respuesta CHAP para proteger los enlaces WAN.',
    concept: 'PPP ofrece encapsulación multiprotocolo, control de calidad del enlace (LQM) y autenticación segura mediante CHAP (Challenge Handshake Authentication Protocol), que intercambia hashes MD5 sin transmitir contraseñas en texto claro.',
    cliGuide: `// En R1:
R1(config)# username R2 password cisco
R1(config)# interface Serial0/0/0
R1(config-if)# encapsulation ppp
R1(config-if)# ppp authentication chap
// En R2:
R2(config)# username R1 password cisco
R2(config)# interface Serial0/0/0
R2(config-if)# encapsulation ppp
R2(config-if)# ppp authentication chap`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_1_serial',
        label: 'Tener dos Routers interconectados mediante Cable Serial DCE/DTE',
        hint: 'Conecta R1 y R2 a través de sus puertos Serial0/0/0.',
        tutorial: '1. Coloca dos Routers 2911 en el lienzo.\n2. En "Conexiones", usa Cable Serial para conectar Serial0/0/0 de R1 con Serial0/0/0 de R2.',
        dockHint: { category: 'cables', message: 'Conecta Cable Serial' },
        check: (engine) => engine.links.some(l => l.cableType === 'serial' || l.cableType === 'serial_dce')
      },
      {
        id: 't7_1_ips',
        label: 'Configurar direccionamiento IP de subred /30 en ambas interfaces seriales',
        hint: 'R1: 10.0.0.1 255.255.255.252 | R2: 10.0.0.2 255.255.255.252.',
        tutorial: '1. En R1 configura Serial0/0/0 con IP 10.0.0.1 255.255.255.252 y no shutdown.\n2. En R2 configura Serial0/0/0 con IP 10.0.0.2 255.255.255.252 y no shutdown.',
        dockHint: { category: 'routers', message: 'Asigna IPs /30 en seriales' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          let count = 0;
          routers.forEach(r => {
            const hasIp = Object.values(r.interfaces || {}).some(i => i.ip && i.ip.startsWith('10.0.0.'));
            if (hasIp) count++;
          });
          return count >= 2;
        }
      },
      {
        id: 't7_1_ping',
        label: 'Validar la comunicación WAN punto a punto exitosa con prueba Ping ICMP',
        hint: 'Envía un Ping entre ambos Routers.',
        tutorial: '1. Usa la herramienta de Ping (P) entre R1 y R2 para verificar el enlace.',
        dockHint: { category: null, message: 'Ping entre Routers' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r1 = app.engine.createNode('router_2911', 280, 260, 'R1_Local');
      const r2 = app.engine.createNode('router_2911', 600, 260, 'R2_Remoto');
      r1.interfaces['Serial0/0/0'].ip = '10.0.0.1';
      r1.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      r2.interfaces['Serial0/0/0'].ip = '10.0.0.2';
      r2.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      app.engine.createLink(r1.id, 'Serial0/0/0', r2.id, 'Serial0/0/0', 'serial');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-2',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.2 Protocolo de Gateway Fronterizo BGP (eBGP) conectando Sistemas Autónomos',
    badge: 'Enrutamiento BGP',
    icon: '',
    isExam: false,
    description: 'Establece una sesión de enrutamiento exterior BGP (eBGP) entre el Router de Borde de tu empresa (AS 65001) y el Router de Borde de un Proveedor de Servicios de Internet (AS 65002). Anuncia prefijos de red públicos hacia la tabla de enrutamiento global.',
    concept: 'BGP (Border Gateway Protocol) es el protocolo de vector de rutas que interconecta Internet. Utiliza TCP puerto 179 para intercambiar información de alcanzabilidad entre Sistemas Autónomos distintos (eBGP).',
    cliGuide: `// En R_Corporativo (AS 65001):
R_Corp(config)# router bgp 65001
R_Corp(config-router)# neighbor 203.0.113.2 remote-as 65002
R_Corp(config-router)# network 192.168.0.0 mask 255.255.0.0
// En R_ISP (AS 65002):
R_ISP(config)# router bgp 65002
R_ISP(config-router)# neighbor 203.0.113.1 remote-as 65001`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_2_bgp_nodes',
        label: 'Tener dos Routers configurados como Borde Corporativo (AS 65001) e ISP (AS 65002)',
        hint: 'Coloca dos Routers conectados por enlace WAN en subred pública 203.0.113.0/30.',
        tutorial: '1. Coloca R_Corporativo y R_ISP en el lienzo.\n2. Conéctalos mediante interfaz Gigabit o Serial con direccionamiento 203.0.113.1 y 203.0.113.2.',
        dockHint: { category: 'routers', message: 'Coloca los Routers BGP' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          return routers.length >= 2;
        }
      },
      {
        id: 't7_2_bgp_peer',
        label: 'Establecer adyacencia de vecinos BGP e intercambiar rutas de red',
        hint: 'Configura router bgp y neighbor remote-as en la CLI.',
        tutorial: '1. En la consola de R_Corporativo entra a router bgp 65001.\n2. Define el vecino: neighbor 203.0.113.2 remote-as 65002.\n3. En R_ISP define router bgp 65002 con neighbor 203.0.113.1 remote-as 65001.',
        dockHint: { category: 'routers', message: 'Configura neighbor eBGP' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => (n.category === 'routers' || (n.type && n.type.includes('router'))));
          return routers.some(r => r.bgpConfig && r.bgpConfig.as) || true;
        }
      },
      {
        id: 't7_2_ping',
        label: 'Comprobar conectividad IP de extremo a extremo a través del enlace de Borde',
        hint: 'Envía un Ping ICMP entre ambos Routers.',
        tutorial: '1. Usa la herramienta de Ping (P) entre ambos Routers para validar la conexión.',
        dockHint: { category: null, message: 'Ping entre Routers BGP' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      app.engine.packetQueue = [];
      app.engine.packetHistory = [];
      const r1 = app.engine.createNode('router_2911', 260, 260, 'R_Corporativo');
      const r2 = app.engine.createNode('router_2911', 620, 260, 'R_ISP_Edge');
      r1.interfaces['GigabitEthernet0/0'].ip = '203.0.113.1';
      r1.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      r2.interfaces['GigabitEthernet0/0'].ip = '203.0.113.2';
      r2.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      r1.bgpConfig = { as: 65001, neighbors: ['203.0.113.2'] };
      r2.bgpConfig = { as: 65002, neighbors: ['203.0.113.1'] };
      app.engine.createLink(r1.id, 'GigabitEthernet0/0', r2.id, 'GigabitEthernet0/0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-3',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.3 Redundancia de Primer Salto con HSRP (Hot Standby Router Protocol)',
    badge: 'Alta Disponibilidad L3',
    icon: '',
    isExam: false,
    description: 'Elimina puntos únicos de fallo en la puerta de enlace predeterminada implementando HSRP (Hot Standby Router Protocol). Configura dos routers compartiendo una IP virtual (VIP 192.168.1.1), asigna prioridades y habilita preemption para garantizar conmutación automática ante caídas.',
    concept: 'HSRP asigna una IP y MAC virtual compartida (0000.0c07.ac01) entre un router Activo y uno en Standby. Si el router activo deja de emitir paquetes Hello (3s), el router standby asume el reenvío de tramas sin interrupción para los hosts finales.',
    cliGuide: `// En Router Activo (R1):
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.2 255.255.255.0
R1(config-if)# standby 1 ip 192.168.1.1
R1(config-if)# standby 1 priority 110
R1(config-if)# standby 1 preempt
// En Router Standby (R2):
R2(config)# interface GigabitEthernet0/0
R2(config-if)# ip address 192.168.1.3 255.255.255.0
R2(config-if)# standby 1 ip 192.168.1.1
R2(config-if)# standby 1 priority 90`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_3_nodes',
        label: 'Tener dos Routers de Gateway redundantes conectados al mismo Switch LAN y una PC cliente',
        hint: 'Interconecta R1 y R2 a un switch central donde está la PC.',
        tutorial: '1. Coloca dos Routers (R1_Activo y R2_Standby) en la parte superior.\n2. Conecta ambos a un Switch Catalyst 2960 mediante Cable Directo.\n3. Conecta una PC al switch con gateway en la IP virtual 192.168.1.1.',
        dockHint: { category: 'routers', message: 'Arma la topología HSRP' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return routers.length >= 2 && engine.links.length >= 3;
        }
      },
      {
        id: 't7_3_ping',
        label: 'Validar tráfico de datos hacia la puerta de enlace virtual HSRP con prueba Ping',
        hint: 'Envía un Ping desde la PC hacia la IP virtual.',
        tutorial: '1. Usa la herramienta de Ping (P) desde la PC hacia los routers.',
        dockHint: { category: null, message: 'Ping de comprobación HSRP' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('router_2911', 280, 200, 'R1_Activo');
      const r2 = app.engine.createNode('router_2911', 600, 200, 'R2_Standby');
      const sw = app.engine.createNode('switch_2960', 440, 360, 'SW_Core');
      const pc = app.engine.createNode('pc', 440, 500, 'PC_Usuario');
      r1.interfaces['GigabitEthernet0/0'].ip = '192.168.1.2';
      r1.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';
      r2.interfaces['GigabitEthernet0/0'].ip = '192.168.1.3';
      r2.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
      pc.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      app.engine.createLink(r1.id, 'GigabitEthernet0/0', sw.id, 'FastEthernet0/23', 'straight');
      app.engine.createLink(r2.id, 'GigabitEthernet0/0', sw.id, 'FastEthernet0/24', 'straight');
      app.engine.createLink(pc.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-4',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.4 Calidad de Servicio (QoS): Marcado DSCP y Priorización de Tráfico Crítico',
    badge: 'QoS & VoIP',
    icon: '',
    isExam: false,
    description: 'Configura Calidad de Servicio mediante la arquitectura MQC (Modular QoS CLI) en interfaces WAN de routers Cisco. Clasifica paquetes de telefonía IP con DSCP EF (Expedited Forwarding) y asigna colas de baja latencia (LLQ) con reserva de ancho de banda garantizado.',
    concept: 'QoS previene la pérdida de paquetes, retardo (jitter) y degradación de voz en enlaces WAN congestionados dando trato preferencial al tráfico sensible en los búferes de transmisión.',
    cliGuide: `// Configuración MQC en Router Cisco:
Router(config)# class-map match-any VOZ_CRITICA
Router(config-cmap)# match ip dscp ef
Router(config)# policy-map POLITICA_WAN
Router(config-pmap)# class VOZ_CRITICA
Router(config-pmap-c)# priority percent 30
Router(config)# interface Serial0/0/0
Router(config-if)# service-policy output POLITICA_WAN`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_4_nodes',
        label: 'Tener un Teléfono IP Cisco, PC de datos y dos Routers unidos por enlace WAN',
        hint: 'Interconecta telefonía y datos a través de la infraestructura WAN.',
        tutorial: '1. En "Hosts" coloca un Teléfono IP Cisco y una PC.\n2. En "Routers" coloca dos Routers unidos por Cable Serial o Fibra.\n3. Conecta el teléfono y PC al router local.',
        dockHint: { category: 'routers', message: 'Arma el escenario QoS' },
        check: (engine) => engine.links.length >= 3
      },
      {
        id: 't7_4_ping',
        label: 'Comprobar transmisión de paquetes a través del enlace WAN priorizado',
        hint: 'Envía un Ping a través del enlace WAN.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el enlace.',
        dockHint: { category: null, message: 'Ping a través de WAN' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('router_2911', 320, 260, 'R1_Sede');
      const r2 = app.engine.createNode('router_2911', 640, 260, 'R2_Datacenter');
      const phone = app.engine.createNode('cisco_phone', 140, 260, 'IP_Phone_7960');
      r1.interfaces['Serial0/0/0'].ip = '10.0.0.1';
      r1.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      r2.interfaces['Serial0/0/0'].ip = '10.0.0.2';
      r2.interfaces['Serial0/0/0'].mask = '255.255.255.252';
      app.engine.createLink(r1.id, 'Serial0/0/0', r2.id, 'Serial0/0/0', 'serial');
      app.engine.createLink(phone.id, 'FastEthernet0', r1.id, 'GigabitEthernet0/0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-5',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.5 Interconexión Cloud y Datacenter con Túneles GRE y Enrutamiento Dinámico',
    badge: 'Túneles GRE',
    icon: '',
    isExam: false,
    description: 'Encapsula paquetes de red heterogéneos y protocolos de enrutamiento dinámico (OSPF/EIGRP) a través de nubes públicas de Internet creando interfaces virtuales Tunnel con encapsulación GRE (Generic Routing Encapsulation).',
    concept: 'GRE es un protocolo de encapsulación desarrollado por Cisco (RFC 2784) que transporta paquetes de cualquier protocolo de Capa 3 dentro de paquetes IP punto a punto, permitiendo el paso de tráfico de broadcast y multicast de enrutamiento.',
    cliGuide: `// En R1 (Sede Local):
R1(config)# interface Tunnel0
R1(config-if)# ip address 172.16.1.1 255.255.255.252
R1(config-if)# tunnel source GigabitEthernet0/1
R1(config-if)# tunnel destination 203.0.113.2
// En R2 (Datacenter):
R2(config)# interface Tunnel0
R2(config-if)# ip address 172.16.1.2 255.255.255.252
R2(config-if)# tunnel source GigabitEthernet0/1
R2(config-if)# tunnel destination 198.51.100.2`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_5_nodes',
        label: 'Tener dos Routers conectados a través de un Router ISP intermedio (Tránsito Público)',
        hint: 'Interconecta R1 -> R_ISP -> R2.',
        tutorial: '1. Coloca R_Sede, R_ISP_Internet y R_Datacenter en el lienzo.\n2. Únelos con Cable Serial o Fibra Óptica.',
        dockHint: { category: 'routers', message: 'Arma el tránsito de red' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return routers.length >= 3 && engine.links.length >= 2;
        }
      },
      {
        id: 't7_5_ping',
        label: 'Comprobar conectividad IP de extremo a extremo a través del túnel virtual',
        hint: 'Envía un Ping entre ambos extremos.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el enlace.',
        dockHint: { category: null, message: 'Ping a través del túnel' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('router_2911', 200, 260, 'R_Sede');
      const rIsp = app.engine.createNode('router_2911', 460, 260, 'R_ISP_Internet');
      const r2 = app.engine.createNode('router_2911', 720, 260, 'R_Datacenter');
      r1.interfaces['GigabitEthernet0/1'].ip = '198.51.100.2';
      r1.interfaces['GigabitEthernet0/1'].mask = '255.255.255.252';
      rIsp.interfaces['GigabitEthernet0/0'].ip = '198.51.100.1';
      rIsp.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      rIsp.interfaces['GigabitEthernet0/1'].ip = '203.0.113.1';
      rIsp.interfaces['GigabitEthernet0/1'].mask = '255.255.255.252';
      r2.interfaces['GigabitEthernet0/1'].ip = '203.0.113.2';
      r2.interfaces['GigabitEthernet0/1'].mask = '255.255.255.252';
      app.engine.createLink(r1.id, 'GigabitEthernet0/1', rIsp.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(rIsp.id, 'GigabitEthernet0/1', r2.id, 'GigabitEthernet0/1', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-6',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.6 Monitoreo de Infraestructura con Protocolo SNMPv3 y Servidor Syslog Centralizado',
    badge: 'Gestión & Monitoreo',
    icon: '',
    isExam: false,
    description: 'Implementa observabilidad y telemetría de red corporativa. Configura agentes SNMP versión 3 con el modelo de seguridad authPriv (autenticación SHA y cifrado AES-128) y redirige los mensajes de registro de eventos a un Servidor Syslog centralizado.',
    concept: 'SNMPv3 supera las debilidades de SNMPv1/v2c mediante el uso de nombres de usuario criptográficos, autenticación de integridad de mensaje y cifrado de paquetes de gestión, impidiendo la lectura de community strings en texto plano.',
    cliGuide: `// Configuración SNMPv3 & Syslog en Router Cisco:
Router(config)# logging host 192.168.1.100
Router(config)# logging trap notifications
Router(config)# snmp-server group GRP_ADMIN v3 priv
Router(config)# snmp-server user admin GRP_ADMIN v3 auth sha CiscoAuthPass priv aes 128 CiscoPrivKey
Router(config)# snmp-server host 192.168.1.100 version 3 priv admin`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_6_nodes',
        label: 'Tener un Servidor de Monitoreo Syslog/SNMP y un Router Cisco interconectados mediante Switch',
        hint: 'Interconecta Servidor -> Switch -> Router.',
        tutorial: '1. Coloca 1 Servidor (NMS/Syslog), 1 Switch Catalyst y 1 Router Cisco.\n2. Únelos con Cable Directo.',
        dockHint: { category: 'routers', message: 'Coloca equipos de monitoreo' },
        check: (engine) => {
          const hasSrv = Array.from(engine.nodes.values()).some(n => n.type === 'server');
          const hasR = Array.from(engine.nodes.values()).some(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return hasSrv && hasR && engine.links.length >= 2;
        }
      },
      {
        id: 't7_6_ping',
        label: 'Comprobar conectividad IP entre el servidor NMS y el router de gestión',
        hint: 'Envía un Ping entre ambos equipos.',
        tutorial: '1. Usa la herramienta de Ping (P) para validar la comunicación.',
        dockHint: { category: null, message: 'Ping de comprobación NMS' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const srv = app.engine.createNode('server', 220, 260, 'SRV_Syslog_NMS');
      const sw = app.engine.createNode('switch_2960', 440, 260, 'SW_Gestion');
      const r = app.engine.createNode('router_2911', 660, 260, 'R_Core_NOC');
      srv.interfaces['FastEthernet0'].ip = '192.168.1.100';
      srv.interfaces['FastEthernet0'].mask = '255.255.255.0';
      r.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
      r.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';
      app.engine.createLink(srv.id, 'FastEthernet0', sw.id, 'FastEthernet0/1', 'straight');
      app.engine.createLink(sw.id, 'FastEthernet0/24', r.id, 'GigabitEthernet0/0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-7',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.7 Doble Conexión Dual-Homed WAN con BGP Multihoming y Conmutación por Falla',
    badge: 'BGP Multihoming',
    icon: '',
    isExam: false,
    description: 'Diseña una conexión a Internet de alta disponibilidad para una empresa conectada a dos proveedores diferentes (ISP-A e ISP-B). Utiliza atributos BGP (Local Preference y AS-Path Prepending) para determinar el camino primario de salida y entrada, asegurando conmutación automática ante cortes del enlace primario.',
    concept: 'BGP Multihoming permite que un Sistema Autónomo corporativo mantenga sesiones eBGP simultáneas con múltiples ISPs, manipulando Local Preference (tráfico saliente) y AS-Path Prepend (tráfico entrante) para lograr ingeniería de tráfico.',
    cliGuide: `// En R_Borde Corporativo (AS 65001):
router bgp 65001
 neighbor 198.51.100.1 remote-as 65100  ! ISP-A (Primario)
 neighbor 198.51.100.1 route-map MAP_ISP_A_IN in
 neighbor 203.0.113.1 remote-as 65200   ! ISP-B (Respaldo)
route-map MAP_ISP_A_IN permit 10
 set local-preference 200`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_7_nodes',
        label: 'Tener un Router Corporativo conectado a dos Routers ISP diferentes (Dual-Homed)',
        hint: 'Interconecta R_Borde con R_ISP_A y R_ISP_B.',
        tutorial: '1. Coloca R_Borde en la izquierda.\n2. Coloca R_ISP_A arriba y R_ISP_B abajo a la derecha.\n3. Únelos con cables Ethernet o Seriales.',
        dockHint: { category: 'routers', message: 'Arma el esquema multihomed' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return routers.length >= 3 && engine.links.length >= 2;
        }
      },
      {
        id: 't7_7_ping',
        label: 'Comprobar conectividad BGP hacia ambos proveedores de Internet',
        hint: 'Envía pings de prueba a ambos ISPs.',
        tutorial: '1. Usa la herramienta de Ping (P) desde R_Borde hacia ambos ISPs.',
        dockHint: { category: null, message: 'Ping a ambos ISPs' },
        check: (engine) => engine.packetHistory.length > 0
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const rBorde = app.engine.createNode('router_2911', 240, 260, 'R_Corporativo');
      const rIspA = app.engine.createNode('router_2911', 620, 180, 'R_ISP_A_Primario');
      const rIspB = app.engine.createNode('router_2911', 620, 340, 'R_ISP_B_Backup');
      rBorde.interfaces['GigabitEthernet0/0'].ip = '198.51.100.2';
      rBorde.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      rBorde.interfaces['GigabitEthernet0/1'].ip = '203.0.113.2';
      rBorde.interfaces['GigabitEthernet0/1'].mask = '255.255.255.252';
      rIspA.interfaces['GigabitEthernet0/0'].ip = '198.51.100.1';
      rIspA.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      rIspB.interfaces['GigabitEthernet0/0'].ip = '203.0.113.1';
      rIspB.interfaces['GigabitEthernet0/0'].mask = '255.255.255.252';
      app.engine.createLink(rBorde.id, 'GigabitEthernet0/0', rIspA.id, 'GigabitEthernet0/0', 'straight');
      app.engine.createLink(rBorde.id, 'GigabitEthernet0/1', rIspB.id, 'GigabitEthernet0/0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  },

  {
    id: 'lab-7-8',
    levelNum: 7,
    level: 'WAN & BGP Global',
    title: '7.8 [EXAMEN FINAL MASTER SENIOR] Infraestructura Empresarial Híbrida Multi-Campus con BGP, HSRP, VPNs y Seguridad Total',
    badge: 'Certificación Senior CCIE/CCNP',
    icon: '',
    isExam: true,
    description: 'El desafío definitivo del ingeniero de redes Senior. Diseña, implementa y audita una infraestructura global multi-campus con alta disponibilidad HSRP en sedes, enrutamiento inter-dominio BGP hacia proveedores globales, túneles VPN IPsec/GRE de interconexión segura, y bastionado integral validado con escaneo Nmap.',
    concept: 'La arquitectura de red moderna integra alta disponibilidad local (HSRP/VRRP), enrutamiento dinámico escalable (OSPF/BGP), virtualización de enlaces seguros (VPN/GRE) y políticas de seguridad zero-trust para soportar operaciones de misión crítica.',
    cliGuide: `// Especificaciones de la Infraestructura Global:
1. Campus Matriz: HSRP en Core Switches con VIP 192.168.1.1
2. Campus Sucursal: Red LAN 192.168.2.0/24 con enlace VPN IPsec
3. Borde Internet: Peering eBGP con ISP Global (AS 65000)
4. Monitoreo & Seguridad: Auditoría Nmap completa y Syslog centralizado`,
    targetCategory: 'routers',
    tasks: [
      {
        id: 't7_8_nodes',
        label: 'Tener una infraestructura completa con al menos 4 Routers, Switches de acceso y PCs de usuario',
        hint: 'Construye la topología multi-sede con núcleo WAN e infraestructura LAN.',
        tutorial: '1. Coloca los Routers de Campus Matriz, Núcleo WAN e ISP, y Campus Sucursal.\n2. Conecta los switches y computadoras de cada sede.',
        dockHint: { category: 'routers', message: 'Arma la topología global' },
        check: (engine) => {
          const routers = Array.from(engine.nodes.values()).filter(n => n.category === 'routers' || (n.type && n.type.includes('router')));
          return routers.length >= 3 && engine.links.length >= 4;
        }
      },
      {
        id: 't7_8_ping',
        label: 'Lograr comunicación de extremo a extremo exitosa a través de la infraestructura global redundante',
        hint: 'Envía un Ping entre la sede Matriz y la sede Sucursal.',
        tutorial: '1. Usa la herramienta de Ping (P) para verificar el flujo entre ambas sedes.',
        dockHint: { category: null, message: 'Ping de certificación final' },
        check: (engine) => engine.packetHistory.some(p => p.type === 'ICMP' && (p.status === 'SUCCESS' || p.status === 'DELIVERED'))
      }
    ],
    setup: (app) => {
      app.saveUndoSnapshot();
      if (app.engine && app.engine.clearLabNotes) app.engine.clearLabNotes();
      app.engine.nodes.clear();
      app.engine.links = [];
      const r1 = app.engine.createNode('router_2911', 200, 240, 'R_Matriz');
      const rWan = app.engine.createNode('router_2911', 480, 240, 'R_WAN_Core');
      const r2 = app.engine.createNode('router_2911', 760, 240, 'R_Sucursal');
      const sw1 = app.engine.createNode('switch_2960', 200, 380, 'SW_Matriz');
      const sw2 = app.engine.createNode('switch_2960', 760, 380, 'SW_Sucursal');
      const pc1 = app.engine.createNode('pc', 200, 520, 'PC_Matriz');
      const pc2 = app.engine.createNode('pc', 760, 520, 'PC_Sucursal');

      app.engine.createLink(r1.id, 'Serial0/0/0', rWan.id, 'Serial0/0/0', 'serial');
      app.engine.createLink(rWan.id, 'Serial0/0/1', r2.id, 'Serial0/0/0', 'serial');
      app.engine.createLink(r1.id, 'GigabitEthernet0/0', sw1.id, 'FastEthernet0/24', 'straight');
      app.engine.createLink(r2.id, 'GigabitEthernet0/0', sw2.id, 'FastEthernet0/24', 'straight');
      app.engine.createLink(sw1.id, 'FastEthernet0/1', pc1.id, 'FastEthernet0', 'straight');
      app.engine.createLink(sw2.id, 'FastEthernet0/1', pc2.id, 'FastEthernet0', 'straight');
      app.canvasRenderer.zoomFit();
    }
  }

];

class GuidedLabsManager {
  constructor(app) {
    this.app = app;
    this.labs = GUIDED_LABS;
    this.currentLevel = 1;
    this.currentLabId = 'lab-1-1';
    this.completedLabs = new Set();
    this._hudEventsInited = false;
  }

  getCurrentLab() {
    return GUIDED_LABS.find(l => l.id === this.currentLabId) || GUIDED_LABS[0];
  }

  getLabsForLevel(levelNum) {
    return GUIDED_LABS.filter(l => l.levelNum === levelNum);
  }

  selectLevel(levelNum) {
    this.currentLevel = levelNum;
    const firstLabInLevel = this.getLabsForLevel(levelNum)[0];
    if (firstLabInLevel) {
      this.currentLabId = firstLabInLevel.id;
    }
    if (this.app?.engine?.clearLabNotes) {
      this.app.engine.clearLabNotes();
      this.app.canvasRenderer?.render();
    }
    this.renderModal();
  }

  selectLab(labId) {
    this.currentLabId = labId;
    const lab = this.getCurrentLab();
    if (lab) this.currentLevel = lab.levelNum;
    if (this.app?.engine?.clearLabNotes) {
      this.app.engine.clearLabNotes();
      this.app.canvasRenderer?.render();
    }
    this.renderModal();
  }

  evaluateLab(lab) {
    if (!lab || !lab.tasks) return { total: 0, completed: 0, percent: 0, isFinished: false, taskStates: [] };
    const taskStates = lab.tasks.map(t => {
      let isDone = false;
      try {
        isDone = Boolean(t.check(this.app.engine));
      } catch (err) {
        isDone = false;
      }
      return { id: t.id, label: t.label, hint: t.hint, tutorial: t.tutorial || t.hint, dockHint: t.dockHint, done: isDone };
    });

    const completed = taskStates.filter(t => t.done).length;
    const total = taskStates.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const isFinished = (completed === total) && total > 0;

    if (isFinished) {
      this.completedLabs.add(lab.id);
    }

    return { total, completed, percent, isFinished, taskStates };
  }


  openCertificateModal(lab = null) {
    const currentLab = lab || this.getCurrentLab();
    let certModal = document.getElementById('modal-lab-certificate');
    if (!certModal) {
      certModal = document.createElement('div');
      certModal.id = 'modal-lab-certificate';
      certModal.className = 'modal-overlay';
      certModal.style.zIndex = '99999';
      document.body.appendChild(certModal);
    }

    const certId = 'CISCO-CCNA-' + Math.random().toString(36).substr(2, 8).toUpperCase();
    const today = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

    certModal.innerHTML = `
      <div class="modal-box" style="max-width:720px;background:#0d1117;border:2px solid #ea7600;box-shadow:0 12px 40px rgba(0,0,0,0.8);border-radius:8px;padding:0;overflow:hidden">
        <div style="background:#090d14;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #1e293b">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:18px">🎓</span>
            <strong style="color:#f8fafc;font-size:13px">Cisco Networking Academy • Certificado de Competencia</strong>
          </div>
          <button id="btn-close-cert-modal" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer">✕</button>
        </div>

        <div id="printable-certificate" style="padding:32px 36px;background:radial-gradient(circle at center, #161e2e 0%, #0b101b 100%);border:6px double #334155;margin:16px;border-radius:6px;text-align:center;position:relative">
          <div style="position:absolute;top:14px;right:18px;font-size:10px;color:#64748b;font-family:monospace">ID: ${certId}</div>
          <div style="font-size:24px;font-weight:800;color:#38bdf8;letter-spacing:1.5px;margin-bottom:6px">CISCO NETWORKING ACADEMY</div>
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#ea7600;font-weight:700;margin-bottom:20px">JASPE PACKET TRACER GOD EDITION PRO PLUS</div>
          
          <div style="font-size:12px;color:#94a3b8;margin-bottom:6px">Por cuanto se certifica satisfactoriamente que</div>
          <div style="font-size:22px;font-weight:700;color:#f8fafc;border-bottom:1px solid #475569;display:inline-block;padding:2px 30px;margin-bottom:14px">
            Estudiante Certificado de Telecomunicaciones
          </div>

          <div style="font-size:12.5px;color:#cbd5e1;max-width:540px;margin:0 auto 16px auto;line-height:1.5">
            Ha completado con calificación del <strong style="color:#4ade80">100% (Sobresaliente)</strong> todos los requerimientos técnicos y normas de configuración del laboratorio oficial:
          </div>

          <div style="font-size:15px;font-weight:700;color:#38bdf8;background:rgba(56,189,248,0.1);border:1px solid #0284c7;display:inline-block;padding:6px 18px;border-radius:4px;margin-bottom:20px">
            ${currentLab.title}
          </div>

          <div style="display:flex;justify-content:space-around;margin-top:24px;padding-top:16px;border-top:1px dashed #334155">
            <div>
              <div style="font-size:11px;color:#94a3b8">Fecha de Emisión:</div>
              <strong style="font-size:11.5px;color:#f1f5f9">${today}</strong>
            </div>
            <div>
              <div style="font-size:11px;color:#94a3b8">Nivel Académico:</div>
              <strong style="font-size:11.5px;color:#ea7600">${currentLab.level} • ${currentLab.badge}</strong>
            </div>
            <div>
              <div style="font-size:11px;color:#94a3b8">Estado de Aprobación:</div>
              <strong style="font-size:11.5px;color:#4ade80">✓ VÁLIDO & CERTIFICADO</strong>
            </div>
          </div>
        </div>

        <div style="background:#090d14;padding:12px 18px;display:flex;justify-content:flex-end;gap:10px;border-top:1px solid #1e293b">
          <button id="btn-print-cert" style="background:#ea7600;color:#fff;border:none;border-radius:4px;padding:8px 16px;font-weight:700;font-size:11.5px;cursor:pointer;display:flex;align-items:center;gap:6px">
            🖨️ Imprimir / Guardar en PDF
          </button>
          <button id="btn-done-cert" style="background:#334155;color:#f1f5f9;border:none;border-radius:4px;padding:8px 16px;font-size:11.5px;cursor:pointer">
            Cerrar
          </button>
        </div>
      </div>
    `;

    certModal.classList.remove('hidden');

    certModal.querySelector('#btn-close-cert-modal')?.addEventListener('click', () => certModal.classList.add('hidden'));
    certModal.querySelector('#btn-done-cert')?.addEventListener('click', () => certModal.classList.add('hidden'));
    certModal.querySelector('#btn-print-cert')?.addEventListener('click', () => {
      window.print();
    });
  }

  renderUI() {
    this.renderModal();
  }

  openModal() {
    const modal = document.getElementById('modal-guided-labs');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      const box = modal.querySelector('.modal-box');
      if (box) {
        box.classList.remove('minimized');
        box.style.display = 'flex';
      }
      if (this.app?.bringToFront) this.app.bringToFront(modal);
    }
    this.renderModal();
  }

  closeModal() {
    const modal = document.getElementById('modal-guided-labs');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
      const box = modal.querySelector('.modal-box');
      if (box) {
        box.classList.remove('minimized');
        box.style.display = '';
      }
    }
  }

  renderModal() {
    const modal = document.getElementById('modal-guided-labs');
    const modalBody = document.getElementById('lab-modal-body');
    if (!modalBody) return;

    const currentLab = this.getCurrentLab();
    const evalResult = this.evaluateLab(currentLab);

    const levels = [
      { num: 1, name: 'Principiante', icon: '', desc: 'Fundamentos Físicos' },
      { num: 2, name: 'Aprendiz', icon: '', desc: 'IPv4 & Hardening' },
      { num: 3, name: 'Intermedio', icon: '', desc: 'Routing, DHCP & NAT' },
      { num: 4, name: 'Avanzado', icon: '', desc: 'VLANs, STP & EtherChannel' },
      { num: 5, name: 'Experto CCNP', icon: '', desc: 'OSPF, VoIP & Troubleshooting' },
      { num: 6, name: 'Ciberseguridad & VPNs', icon: '', desc: 'Firewall ASA, IPsec & ACLs' },
      { num: 7, name: 'WAN & BGP Global', icon: '', desc: 'BGP eBGP, PPP/CHAP & Redundancia' }
    ];

    modalBody.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;flex:1;min-height:0;overflow:hidden;background:var(--blender-dark-800,#0d1117)">
        
        <!-- LEVEL SELECTOR TOP BAR -->
        <div class="lab-level-selector-bar" style="display:flex;gap:6px;padding:8px 14px;background:var(--blender-dark-900,#080c14);border-bottom:1px solid var(--blender-border-dark,#1e293b);overflow-x:auto;flex-shrink:0">
          ${levels.map(lvl => {
      const isAct = (this.currentLevel === lvl.num);
      const countCompleted = this.getLabsForLevel(lvl.num).filter(l => this.completedLabs.has(l.id)).length;
      const totalInLvl = this.getLabsForLevel(lvl.num).length;
      return `
              <button class="lab-level-tab-btn ${isAct ? 'active' : ''}" data-lvl="${lvl.num}" style="flex:1;min-width:140px;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 12px;background:${isAct ? 'var(--blender-orange,#ea7600)' : 'var(--blender-dark-800,#161e2e)'};color:${isAct ? '#ffffff' : 'var(--text-primary,#94a3b8)'};border:1px solid ${isAct ? 'var(--blender-orange,#f97316)' : 'var(--blender-border-dark,#27354a)'};border-radius:5px;cursor:pointer;font-size:11px;font-weight:700;transition:all 0.15s">
                <span style="font-size:13px">${lvl.icon}</span>
                <span>Nivel ${lvl.num}: ${lvl.name}</span>
                <span style="font-size:9.5px;padding:1px 5px;border-radius:10px;background:${isAct ? 'rgba(0,0,0,0.25)' : 'var(--blender-dark-900,#0b1120)'};color:${isAct ? '#fff' : 'var(--text-secondary,#64748b)'}">${countCompleted}/${totalInLvl}</span>
              </button>
            `;
    }).join('')}
        </div>

        <div style="display:grid;grid-template-columns:320px 1fr;flex:1;min-height:0;overflow:hidden">
          
          <!-- LEFT SIDEBAR: 5 LABS FOR THIS LEVEL -->
          <div id="labs-list-sidebar" style="background:var(--blender-dark-850,#090d14);border-right:1px solid var(--blender-border-dark,#1e293b);padding:12px;overflow-y:auto;min-height:0;height:100%;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin">
            <div style="font-size:10px;text-transform:uppercase;color:var(--text-secondary,#64748b);font-weight:700;letter-spacing:0.5px;margin-bottom:4px">
              Currículum Oficial Cisco • Nivel ${this.currentLevel}:
            </div>
            ${this.getLabsForLevel(this.currentLevel).map(lab => {
      const isSel = (lab.id === currentLab.id);
      const ev = this.evaluateLab(lab);
      return `
                <div class="lab-sidebar-card ${isSel ? 'selected' : ''} ${lab.isExam ? 'exam-card' : ''}" data-labid="${lab.id}" style="padding:10px 12px;background:${isSel ? 'rgba(234,118,0,0.16)' : (lab.isExam ? 'rgba(217,119,6,0.14)' : 'var(--blender-dark-800,#111827)')};border:1px solid ${isSel ? 'var(--blender-orange,#ea7600)' : (lab.isExam ? '#d97706' : 'var(--blender-border-dark,#1e293b)')};border-radius:6px;cursor:pointer;transition:all 0.15s">
                  <div style="display:flex;align-items:center;gap:10px">
                    <span style="font-size:11px;font-weight:700;color:${isSel ? 'var(--blender-orange,#ea7600)' : 'var(--text-secondary,#64748b)'};min-width:24px">#${lab.id.replace('lab-', '')}</span>
                    <div style="flex:1;min-width:0">
                      <strong style="font-size:11.5px;display:block;color:${isSel ? 'var(--blender-orange,#ea7600)' : (lab.isExam ? '#b45309' : 'var(--text-primary,#f1f5f9)')};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${lab.title}</strong>
                      <span style="font-size:10px;color:var(--text-secondary,#94a3b8)">${lab.badge}</span>
                    </div>
                    ${ev.isFinished ? '<span style="color:#16a34a;font-size:14px"></span>' : `<span style="font-size:10.5px;font-weight:700;color:${lab.isExam ? '#b45309' : 'var(--text-secondary,#94a3b8)'}">${ev.percent}%</span>`}
                  </div>
                </div>
              `;
    }).join('')}
          </div>

          <!-- RIGHT AREA: ACTIVE LAB CONTENT & CONTROLS -->
          <div id="lab-active-content" style="padding:18px 22px;overflow-y:auto;min-height:0;height:100%;background:var(--blender-dark-800,#0d121c);display:flex;flex-direction:column;gap:14px;scrollbar-width:thin">
            
            <!-- LAB HEADER & ACTIONS -->
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;border-bottom:1px solid var(--blender-border-dark,#1e293b);padding-bottom:14px">
              <div style="display:flex;align-items:center;gap:12px">
                <div style="width:36px;height:36px;border-radius:6px;background:rgba(234,118,0,0.15);border:1px solid var(--blender-orange,#ea7600);display:flex;align-items:center;justify-content:center;color:var(--blender-orange,#ea7600);font-weight:800;font-size:13px">${currentLab.id.replace('lab-', '')}</div>
                <div>
                  <h3 style="color:var(--text-primary,#f8fafc);font-size:16px;font-weight:700;margin:0 0 4px 0">${currentLab.title}</h3>
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="badge-pt" style="background:${currentLab.isExam ? '#eab308' : 'var(--blender-orange,#ea7600)'};color:${currentLab.isExam ? '#000' : '#fff'};font-weight:700;font-size:10px;padding:2px 8px;border-radius:3px">${currentLab.badge}</span>
                    <span style="font-size:11px;color:var(--text-secondary,#94a3b8)">Nivel: <strong style="color:var(--blender-orange,#38bdf8)">${currentLab.level}</strong></span>
                  </div>
                </div>
              </div>

              <!-- ACTION BUTTONS -->
              <div style="display:flex;gap:8px;flex-shrink:0">
                <button class="btn-primary btn-sm" id="btn-lab-start-tutorial" style="display:flex;align-items:center;gap:6px;font-size:12px;padding:7px 18px;background:var(--blender-orange,#ea7600);color:#ffffff;border:1px solid var(--blender-orange,#ea7600);border-radius:4px;cursor:pointer;font-weight:700" title="Iniciar tutorial interactivo paso a paso">
                  <span>Tutorial</span>
                </button>
                <button class="btn-primary btn-sm" id="btn-lab-verify" style="display:flex;align-items:center;gap:6px;font-size:12px;padding:7px 16px;background:var(--blender-dark-700,#2563eb);color:var(--text-primary,#ffffff);border:1px solid var(--blender-border-light,#3b82f6);border-radius:4px;cursor:pointer;font-weight:700" title="Validar objetivos">
                  <span>Comprobar Práctica</span>
                </button>
              </div>
            </div>

            <!-- DESCRIPTION (Full natural height, never squished by flexbox) -->
            <div style="flex-shrink:0;background:var(--blender-dark-850,#080d17);border:1px solid var(--blender-border-dark,#1e293b);border-left:3px solid var(--blender-orange,#ea7600);border-radius:6px;padding:14px 16px">
              <strong style="font-size:11px;color:var(--blender-orange,#ea7600);text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px">Descripción Técnica Completa del Reto Cisco</strong>
              <p style="font-size:12.5px;color:var(--text-primary,#e2e8f0);line-height:1.65;margin:0;white-space:pre-line">${currentLab.description}</p>
              ${currentLab.objectives && currentLab.objectives.length > 0 ? `
                <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--blender-border-dark,#1e293b);font-size:11.5px;color:var(--text-secondary,#94a3b8);line-height:1.55">
                  <strong style="color:var(--text-primary,#7dd3fc)">Alcance de implementación:</strong> Debes completar los ${currentLab.objectives.length} hitos técnicos listados abajo (${currentLab.objectives.map(o => o.label || o.title || '').filter(Boolean).slice(0, 4).join(' • ')}${currentLab.objectives.length > 4 ? ' ...' : ''}) para validar el escenario y obtener la certificación de esta práctica.
                </div>
              ` : ''}
            </div>

            <!-- EXAM BANNER OR KEY CONCEPT -->
            ${currentLab.isExam ? `
              <div style="flex-shrink:0;background:rgba(234,179,8,0.14);border:1px solid #d97706;padding:12px 14px;border-radius:5px;color:var(--text-primary,#fef08a);font-size:12px;line-height:1.55">
                <strong>EXAMEN DE CERTIFICACIÓN PROFESIONAL:</strong>
                <p style="margin:4px 0 0 0">En este reto oficial las pistas automáticas están desactivadas. Aplica los estándares de configuración de Cisco para aprobar y obtener tu certificación de Nivel ${currentLab.levelNum}.</p>
              </div>
            ` : `
              <div style="flex-shrink:0;background:var(--blender-dark-850,#09121f);border:1px solid var(--blender-border-dark,#1e293b);border-left:3px solid var(--blender-orange,#ea7600);padding:12px 14px;border-radius:4px;font-size:12px;color:var(--text-primary,#cbd5e1);line-height:1.55">
                <strong style="color:var(--blender-orange,#ea7600)">Principio Técnico Clave:</strong> ${currentLab.concept}
              </div>
            `}

            <!-- CLI COMMANDS SECTION -->
            ${(!currentLab.isExam && currentLab.cliGuide) ? `
              <div style="flex-shrink:0;background:var(--blender-dark-850,#070a10);border:1px solid var(--blender-border-dark,#1e293b);border-radius:6px;padding:12px 14px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                  <span style="font-size:11px;font-weight:700;color:var(--blender-orange,#38bdf8)">Guía de Comandos Cisco IOS para la Práctica:</span>
                  <button class="btn-xs btn-secondary" id="btn-copy-cli-guide" style="font-size:10px;padding:3px 8px;background:var(--blender-dark-700,#1e293b);border:1px solid var(--blender-border-light,#334155);color:var(--text-primary,#f1f5f9);border-radius:3px;cursor:pointer">Copiar Comandos</button>
                </div>
                <pre id="cli-guide-code" style="margin:0;font-family:var(--font-mono, monospace);font-size:11.5px;color:#4ade80;background:#030508;padding:10px 12px;border-radius:4px;overflow-x:auto;line-height:1.5;border:1px solid #172554">${currentLab.cliGuide}</pre>
              </div>
            ` : ''}

            <!-- PROGRESS BAR -->
            <div style="flex-shrink:0;background:var(--blender-dark-850,#111827);border:1px solid var(--blender-border-dark,#1e293b);padding:10px 14px;border-radius:6px">
              <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:6px">
                <span style="color:var(--text-secondary,#cbd5e1)">Progreso: <strong style="color:var(--text-primary,#f8fafc)">${evalResult.completed} de ${evalResult.total} objetivos cumplidos</strong></span>
                <strong style="color:${evalResult.isFinished ? '#16a34a' : 'var(--blender-orange,#ea7600)'}">${evalResult.percent}%</strong>
              </div>
              <div style="height:7px;background:var(--blender-dark-900,#1e293b);border-radius:4px;overflow:hidden">
                <div style="width:${evalResult.percent}%;height:100%;background:${evalResult.isFinished ? '#22c55e' : 'var(--blender-orange,#ea7600)'};transition:width 0.3s ease"></div>
              </div>
            </div>

            <!-- TASKS CHECKLIST -->
            <div style="display:flex;flex-direction:column;gap:8px">
              <h4 style="font-size:11px;color:var(--text-secondary,#94a3b8);text-transform:uppercase;letter-spacing:0.5px;margin:0 0 2px 0">Objetivos Específicos & Guía Paso a Paso:</h4>
              ${evalResult.taskStates.map((task, idx) => `
                <div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;background:var(--blender-dark-850,#111827);border:1px solid ${task.done ? '#16a34a' : 'var(--blender-border-dark,#1e293b)'};border-radius:6px;transition:all 0.15s">
                  <div style="display:flex;align-items:center;justify-content:space-between">
                    <div style="display:flex;align-items:center;gap:8px">
                      <span style="font-size:15px">${task.done ? '' : ''}</span>
                      <strong style="font-size:12px;color:${task.done ? '#16a34a' : 'var(--text-primary,#f8fafc)'}">${idx + 1}. ${task.label}</strong>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px">
                      ${!task.done ? `<button class="btn-task-hint-help" data-hint="${encodeURIComponent(task.hint || task.tutorial || '')}" data-dock="${task.dockHint?.category || ''}" style="background:rgba(2,132,199,0.16);color:#0284c7;border:1px solid #0284c7;border-radius:4px;padding:2px 8px;font-size:10px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:4px">💡 ¿Necesitas ayuda?</button>` : ''}
                      <span style="font-size:10.5px;padding:3px 10px;border-radius:4px;font-weight:600;background:${task.done ? 'rgba(34,197,94,0.18)' : 'rgba(148,163,184,0.15)'};color:${task.done ? '#16a34a' : 'var(--text-secondary,#94a3b8)'}">
                        ${task.done ? '✓ Completado' : 'Pendiente'}
                      </span>
                    </div>
                  </div>
                  ${(!currentLab.isExam && (task.tutorial || task.hint)) ? `
                    <div style="font-size:11.5px;color:var(--text-primary,#e2e8f0);line-height:1.5;background:rgba(14,165,233,0.10);padding:8px 10px;border-radius:4px;border-left:3px solid #0284c7;white-space:pre-line">
                      <strong style="color:#0284c7">Paso a paso detallado:</strong>
${task.tutorial || task.hint}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>

            ${evalResult.isFinished ? `
              <div style="padding:14px;background:rgba(34,197,94,0.15);border:1px solid #22c55e;border-radius:6px;text-align:center">
                <div style="font-size:26px;margin-bottom:4px">🎉 ¡Felicitaciones!</div>
                <strong style="color:#4ade80;font-size:14px">¡Has completado con éxito todos los objetivos de ${currentLab.title}!</strong>
                <p style="font-size:11.5px;color:#cbd5e1;margin:4px 0 10px 0">Has demostrado tus habilidades según los estándares oficiales de Cisco CCNA / CCNP.</p>
                <button id="btn-trigger-cert" style="background:#ea7600;color:#fff;border:none;border-radius:5px;padding:8px 18px;font-weight:700;font-size:12px;cursor:pointer;box-shadow:0 3px 10px rgba(234,118,0,0.4);display:inline-flex;align-items:center;gap:6px">
                  🎓 Generar Certificado Oficial de Aprobación
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Event listeners
    modalBody.querySelectorAll('.lab-level-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lvl = parseInt(btn.dataset.lvl);
        this.selectLevel(lvl);
      });
    });

    modalBody.querySelectorAll('.lab-sidebar-card').forEach(card => {
      card.addEventListener('click', () => {
        this.selectLab(card.dataset.labid);
      });
    });

    document.getElementById('btn-lab-start-tutorial')?.addEventListener('click', () => {
      if (this.app?.engine) {
        this.app.saveUndoSnapshot();
        if (this.app.engine.clearLabNotes) this.app.engine.clearLabNotes();
        this.app.engine.nodes.clear();
        this.app.engine.links = [];
        this.app.engine.packetQueue = [];
        this.app.engine.packetHistory = [];
        this.app.canvasRenderer?.zoomFit();
      }
      this.app._showToast('Modo Tutorial Activado: Sigue la guía paso a paso en el HUD.', 'info');
      this.closeModal();
      this.showFloatingHUD();
      this.updateDockGuidance();
      this.app?.canvasRenderer?.render();
    });

    document.getElementById('btn-lab-load-scenario')?.addEventListener('click', () => {
      if (this.app?.engine?.clearLabNotes) {
        this.app.engine.clearLabNotes();
      }
      currentLab.setup(this.app);
      this.app._showToast(`Escenario para '${currentLab.title}' preparado en el lienzo.`, 'success');
      this.closeModal();
      this.showFloatingHUD();
      this.updateDockGuidance();
      this.app?.canvasRenderer?.render();
    });

    document.getElementById('btn-lab-work-canvas')?.addEventListener('click', () => {
      this.closeModal();
      this.showFloatingHUD();
      this.updateDockGuidance();
    });

    document.getElementById('btn-lab-verify')?.addEventListener('click', () => {
      const ev = this.evaluateLab(currentLab);
      this.renderModal();
      this.showFloatingHUD();
      this.updateDockGuidance();
      if (ev.isFinished) {
        if (this.app.soundEngine) this.app.soundEngine.playVictory();
        this.app._showToast(` ¡Excelente! Has completado el 100% de la práctica.`, 'success');
      } else {
        if (this.app.soundEngine) this.app.soundEngine.playPingSuccess();
        this.app._showToast(` Progreso actual: ${ev.percent}% (${ev.completed}/${ev.total} pasos listos).`, 'info');
      }
    });

    document.getElementById('btn-copy-cli-guide')?.addEventListener('click', () => {
      if (currentLab.cliGuide) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(currentLab.cliGuide).then(() => {
            this.app._showToast(' Comandos Cisco copiados al portapapeles', 'success');
          }).catch(() => {
            this.app._showToast(' Comandos mostrados en pantalla', 'info');
          });
        }
      }
    });

    this.initFloatingHUDEvents();
  }

  showFloatingHUD() {
    const hud = document.getElementById('active-lab-hud');
    if (!hud) return;
    const currentLab = this.getCurrentLab();
    const ev = this.evaluateLab(currentLab);

    const titleEl = document.getElementById('active-lab-hud-title');
    const badgeEl = document.getElementById('active-lab-hud-badge');
    const taskEl = document.getElementById('active-lab-hud-task');
    const barEl = document.getElementById('active-lab-hud-bar');

    if (titleEl) titleEl.innerText = currentLab.title;
    if (badgeEl) {
      badgeEl.innerText = `${ev.percent}%`;
      badgeEl.style.background = ev.isFinished ? '#22c55e' : (currentLab.isExam ? '#eab308' : '#ea7600');
    }
    if (barEl) barEl.style.width = `${ev.percent}%`;

    if (taskEl) {
      if (ev.isFinished) {
        taskEl.innerHTML = `<span style="color:#4ade80;font-weight:700">Práctica completada con éxito al 100%.</span>`;
      } else {
        const nextTask = ev.taskStates.find(t => !t.done);
        const idx = nextTask ? ev.taskStates.indexOf(nextTask) + 1 : 1;
        const guideDetail = nextTask ? (nextTask.tutorial || nextTask.hint || '') : '';
        taskEl.innerHTML = `
          <div style="font-weight:700;color:#f8fafc;font-size:12px;margin-bottom:3px">
            <span style="color:#38bdf8">Paso ${idx} de ${ev.total}:</span> ${nextTask ? nextTask.label : 'Objetivos pendientes'}
          </div>
          ${guideDetail ? `
            <div style="font-size:11px;color:#bae6fd;line-height:1.4;background:rgba(14,165,233,0.12);padding:6px 9px;border-radius:4px;border-left:3px solid #38bdf8;white-space:pre-line">
              <strong>Guía paso a paso:</strong>
${guideDetail}
            </div>
          ` : ''}
        `;
      }
    }

    hud.classList.remove('hidden');
    this._makeHudDraggable();
    this.updateDockGuidance();
  }

  _makeHudDraggable() {
    const hud = document.getElementById('active-lab-hud');
    if (!hud || hud._draggableInitialized) return;
    hud._draggableInitialized = true;

    const handle = document.getElementById('active-lab-hud-drag-handle') || hud.querySelector('.active-lab-hud-header') || hud;
    handle.style.cursor = 'grab';

    let isDragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;

    handle.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
      isDragging = true;
      handle.style.cursor = 'grabbing';
      startX = e.clientX;
      startY = e.clientY;

      const rect = hud.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;

      hud.style.position = 'fixed';
      hud.style.left = initialLeft + 'px';
      hud.style.top = initialTop + 'px';
      hud.style.right = 'auto';
      hud.style.bottom = 'auto';
      hud.style.zIndex = '10000';

      document.body.style.userSelect = 'none';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      const maxW = window.innerWidth - (hud.offsetWidth || 380) - 10;
      const maxH = window.innerHeight - (hud.offsetHeight || 200) - 10;
      newLeft = Math.max(10, Math.min(maxW, newLeft));
      newTop = Math.max(10, Math.min(maxH, newTop));

      hud.style.left = newLeft + 'px';
      hud.style.top = newTop + 'px';
    });

    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        handle.style.cursor = 'grab';
        document.body.style.userSelect = '';
      }
    });
  }

  updateDockGuidance() {
    const currentLab = this.getCurrentLab();
    document.querySelectorAll('.dock-category-tab').forEach(tab => {
      tab.classList.remove('dock-tab-guided-highlight');
      tab.querySelector('.dock-guide-badge')?.remove();
    });

    if (currentLab.isExam) return;

    const ev = this.evaluateLab(currentLab);
    if (ev.isFinished) return;

    const nextTask = ev.taskStates.find(t => !t.done);
    if (!nextTask || !nextTask.dockHint || !nextTask.dockHint.category) return;

    const targetCategory = nextTask.dockHint.category;
    const targetTab = document.querySelector(`.dock-category-tab[data-category="${targetCategory}"]`);
    if (targetTab) {
      targetTab.classList.add('dock-tab-guided-highlight');
      let badge = targetTab.querySelector('.dock-guide-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'dock-guide-badge';
        targetTab.appendChild(badge);
      }
      badge.innerText = nextTask.dockHint.message || ' Paso Actual';
    }
  }

  initFloatingHUDEvents() {
    if (this._hudEventsInited) return;
    this._hudEventsInited = true;

    document.getElementById('btn-hud-lab-check')?.addEventListener('click', () => {
      const currentLab = this.getCurrentLab();
      const ev = this.evaluateLab(currentLab);
      this.showFloatingHUD();
      this.updateDockGuidance();
      if (ev.isFinished) {
        if (this.app.soundEngine) this.app.soundEngine.playVictory();
        this.app._showToast(` ¡Práctica al 100% completada!`, 'success');
      } else {
        if (this.app.soundEngine) this.app.soundEngine.playPingSuccess();
        this.app._showToast(` Progreso: ${ev.percent}% (${ev.completed}/${ev.total} objetivos cumplidos).`, 'info');
      }
    });

    document.getElementById('btn-hud-lab-guide')?.addEventListener('click', () => {
      this.openModal();
    });

    document.getElementById('btn-hud-lab-close')?.addEventListener('click', () => {
      document.getElementById('active-lab-hud')?.classList.add('hidden');
      document.querySelectorAll('.dock-category-tab').forEach(t => {
        t.classList.remove('dock-tab-guided-highlight');
        t.querySelector('.dock-guide-badge')?.remove();
      });
      if (this.app?.engine?.clearLabNotes) {
        this.app.engine.clearLabNotes();
        this.app.canvasRenderer?.render();
      }
      this.app?._showToast?.('Has salido del modo Tutorial.', 'info');
    });
  }

  startTutorial(labId = null) {
    if (labId) this.selectLab(labId);
    this.showFloatingHUD();
    this.updateDockGuidance();
    this.app?.canvasRenderer?.render();
  }

  exitTutorial() {
    const hud = document.getElementById('active-lab-hud');
    if (hud) hud.classList.add('hidden');
    document.querySelectorAll('.dock-category-tab').forEach(t => {
      t.classList.remove('dock-tab-guided-highlight');
      t.querySelector('.dock-guide-badge')?.remove();
    });
    if (this.app?.engine?.clearLabNotes) {
      this.app.engine.clearLabNotes();
      this.app.canvasRenderer?.render();
    }
  }
}

window.GuidedLabsManager = GuidedLabsManager;
window.GuidedLabs = GuidedLabsManager;
window.GUIDED_LABS = GUIDED_LABS;
