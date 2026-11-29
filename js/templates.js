/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - PRE-BUILT NETWORK TEMPLATES
   ========================================================================== */

class TopologyTemplates {
  static loadTemplate(engine, templateKey) {
    // Clear current topology
    engine.nodes.clear();
    engine.links = [];
    engine.packetQueue = [];
    engine.packetHistory = [];

    const key = (templateKey || '').toLowerCase();

    if (key === 'beginner-star' || key === 'star' || key === 'sencilla' || key === 'simple' || key === 'red_sencilla') {
      const r = engine.createNode('ROUTER_2911', 480, 140, 'Router_Gateway');
      const sw = engine.createNode('SWITCH_2960', 480, 270, 'Switch_LAN');
      const pc1 = engine.createNode('PC', 240, 420, 'PC1');
      const pc2 = engine.createNode('PC', 400, 420, 'PC2');
      const lap = engine.createNode('LAPTOP', 560, 420, 'Laptop_Gerencia');
      const srv = engine.createNode('SERVER_WEB', 720, 420, 'Servidor_Web');

      r.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
      r.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.0';
      r.interfaces['GigabitEthernet0/0'].status = 'UP';

      pc1.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pc1.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      pc2.interfaces['FastEthernet0'].ip = '192.168.1.11';
      pc2.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      lap.interfaces['FastEthernet0'].ip = '192.168.1.12';
      lap.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      srv.interfaces['FastEthernet0'].ip = '192.168.1.100';
      srv.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      srv.services.web = { enabled: true, title: 'Portal Web Corporativo Cisco' };

      engine.connectPorts(r.id, 'GigabitEthernet0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/1', pc1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/2', pc2.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/3', lap.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/4', srv.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'enterprise-ospf' || key === 'ospf') {
      const r1 = engine.createNode('ROUTER_2911', 320, 150, 'Router_Sede_A');
      const r2 = engine.createNode('ROUTER_2911', 640, 150, 'Router_Sede_B');
      const sw1 = engine.createNode('SWITCH_2960', 320, 290, 'Switch_Sede_A');
      const sw2 = engine.createNode('SWITCH_2960', 640, 290, 'Switch_Sede_B');

      const pc1 = engine.createNode('PC', 220, 430, 'PC_Ventas_A');
      const lap1 = engine.createNode('LAPTOP', 360, 430, 'Laptop_Admin_A');
      const pc2 = engine.createNode('PC', 600, 430, 'PC_Finanzas_B');
      const srv = engine.createNode('SERVER_WEB', 740, 430, 'Datacenter_Server');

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
      pc1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      lap1.interfaces['FastEthernet0'].ip = '192.168.10.11';
      lap1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      pc2.interfaces['FastEthernet0'].ip = '192.168.20.10';
      pc2.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      srv.interfaces['FastEthernet0'].ip = '192.168.20.100';
      srv.interfaces['FastEthernet0'].gateway = '192.168.20.1';

      engine.connectPorts(r1.id, 'GigabitEthernet0/0', r2.id, 'GigabitEthernet0/0', 'crossover');
      engine.connectPorts(r1.id, 'GigabitEthernet0/1', sw1.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(r2.id, 'GigabitEthernet0/1', sw2.id, 'GigabitEthernet0/1', 'straight');

      engine.connectPorts(sw1.id, 'FastEthernet0/1', pc1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw1.id, 'FastEthernet0/2', lap1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw2.id, 'FastEthernet0/1', pc2.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw2.id, 'FastEthernet0/2', srv.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'vlan-department' || key === 'vlan') {
      const r = engine.createNode('ROUTER_2911', 480, 140, 'Router_RoaS');
      const sw = engine.createNode('SWITCH_2960', 480, 270, 'Switch_VLAN_Core');
      const pc1 = engine.createNode('PC', 240, 420, 'PC_Ventas_1');
      const lap = engine.createNode('LAPTOP', 390, 420, 'Laptop_Ventas_2');
      const pc2 = engine.createNode('PC', 570, 420, 'PC_Ingenieria_1');
      const srv = engine.createNode('SERVER_WEB', 720, 420, 'Servidor_Ingenieria');

      pc1.interfaces['FastEthernet0'].ip = '192.168.10.10';
      pc1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      lap.interfaces['FastEthernet0'].ip = '192.168.10.11';
      lap.interfaces['FastEthernet0'].gateway = '192.168.10.1';

      pc2.interfaces['FastEthernet0'].ip = '192.168.20.10';
      pc2.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      srv.interfaces['FastEthernet0'].ip = '192.168.20.100';
      srv.interfaces['FastEthernet0'].gateway = '192.168.20.1';

      sw.interfaces['FastEthernet0/1'].vlan = 10;
      sw.interfaces['FastEthernet0/2'].vlan = 10;
      sw.interfaces['FastEthernet0/3'].vlan = 20;
      sw.interfaces['FastEthernet0/4'].vlan = 20;
      sw.interfaces['GigabitEthernet0/1'].mode = 'trunk';

      engine.connectPorts(r.id, 'GigabitEthernet0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/1', pc1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/2', lap.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/3', pc2.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/4', srv.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'iot' || key === 'smart_office') {
      const r = engine.createNode('ROUTER_2911', 480, 140, 'Router_IoT_Gateway');
      const sw = engine.createNode('SWITCH_2960', 480, 270, 'Switch_IoT_Seguridad');
      const cam = engine.createNode('CCTV_CAMERA', 220, 420, 'Camara_IP_Entrada');
      const tv = engine.createNode('SMART_TV', 390, 420, 'Smart_TV_Sala_Reuniones');
      const lap = engine.createNode('LAPTOP', 570, 420, 'Laptop_Monitoreo_CCTV');
      const srv = engine.createNode('SERVER_WEB', 740, 420, 'Servidor_NVR_Almacenamiento');

      r.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
      r.interfaces['GigabitEthernet0/0'].status = 'UP';

      cam.interfaces['FastEthernet0'].ip = '192.168.1.20';
      cam.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      tv.interfaces['FastEthernet0'].ip = '192.168.1.30';
      tv.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      lap.interfaces['FastEthernet0'].ip = '192.168.1.15';
      lap.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      srv.interfaces['FastEthernet0'].ip = '192.168.1.100';
      srv.interfaces['FastEthernet0'].gateway = '192.168.1.1';

      engine.connectPorts(r.id, 'GigabitEthernet0/0', sw.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/1', cam.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/2', tv.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/3', lap.id, 'FastEthernet0', 'straight');
      engine.connectPorts(sw.id, 'FastEthernet0/4', srv.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'stp-loop') {
      const sw1 = engine.createNode('SWITCH_2960', 400, 150, 'Switch_A');
      const sw2 = engine.createNode('SWITCH_2960', 250, 350, 'Switch_B');
      const sw3 = engine.createNode('SWITCH_2960', 550, 350, 'Switch_C');

      engine.connectPorts(sw1.id, 'FastEthernet0/1', sw2.id, 'FastEthernet0/1', 'crossover');
      engine.connectPorts(sw2.id, 'FastEthernet0/2', sw3.id, 'FastEthernet0/2', 'crossover');
      engine.connectPorts(sw3.id, 'FastEthernet0/1', sw1.id, 'FastEthernet0/2', 'crossover');
    }
    else if (key === 'hardware-showcase' || key === 'hardware' || key === 'showcase' || key === 'galeria') {
      // Row 1: Routers & Core Infrastructure
      engine.createNode('ROUTER_2911', 180, 120, 'Cisco_2911_ISR');
      engine.createNode('ROUTER_819', 360, 120, 'Cisco_819_IoT_4G');
      engine.createNode('HUB_GENERIC', 540, 120, 'PT_Hub_L1');
      engine.createNode('WLC_3504', 720, 120, 'Cisco_WLC_3504');

      // Row 2: Wireless & Access Points
      engine.createNode('ACCESS_POINT', 180, 260, 'Catalyst_AP_9115');
      engine.createNode('AP_AIRONET', 360, 260, 'Cisco_Aironet_3702');
      engine.createNode('MODEM_DSL', 540, 260, 'Modem_Banda_Ancha_DSL');
      engine.createNode('MODEM_CABLE', 720, 260, 'Modem_Cable_Coaxial');

      // Row 3: IoT Telemetry & Industrial Actuators
      engine.createNode('IOT_SENSOR', 180, 400, 'Sensor_IoT_Ambiental');
      engine.createNode('IOT_ACTUATOR', 360, 400, 'Actuador_IoT_Sirena');
      engine.createNode('PRINTER', 540, 400, 'Impresora_Laser_Red');
      engine.createNode('CCTV_CAMERA', 720, 400, 'Camara_IP_CCTV');

      // Row 4: End User Workplace Devices
      engine.createNode('IP_PHONE', 360, 540, 'Telefono_IP_Cisco_7960');
      engine.createNode('LAPTOP', 540, 540, 'Laptop_Ultrabook');
    }
    else if (key === 'enterprise-campus-core' || key === 'campus' || key === 'campus-core') {
      // 1. Campus Corporativo OSPF Multi-Área & Core L3
      const rWan = engine.createNode('ROUTER_2911', 480, 100, 'Router_Borde_WAN');
      const swCore = engine.createNode('SWITCH_2960', 480, 240, 'Switch_Core_L3');
      const swDist1 = engine.createNode('SWITCH_2960', 280, 360, 'Switch_Dist_Ventas');
      const swDist2 = engine.createNode('SWITCH_2960', 680, 360, 'Switch_Dist_IT');

      const pcVentas1 = engine.createNode('PC', 180, 490, 'PC_Ventas_1');
      const pcVentas2 = engine.createNode('PC', 300, 490, 'PC_Ventas_2');
      const srvWeb = engine.createNode('SERVER_WEB', 620, 490, 'Servidor_ERP_Corporativo');
      const srvDns = engine.createNode('SERVER_DNS', 740, 490, 'Servidor_DNS_Central');

      rWan.interfaces['GigabitEthernet0/0'].ip = '10.0.0.1';
      rWan.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.252';
      rWan.interfaces['GigabitEthernet0/0'].status = 'UP';
      rWan.interfaces['GigabitEthernet0/1'].ip = '192.168.0.1';
      rWan.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.0';
      rWan.interfaces['GigabitEthernet0/1'].status = 'UP';

      pcVentas1.interfaces['FastEthernet0'].ip = '192.168.10.10';
      pcVentas1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      pcVentas2.interfaces['FastEthernet0'].ip = '192.168.10.11';
      pcVentas2.interfaces['FastEthernet0'].gateway = '192.168.10.1';

      srvWeb.interfaces['FastEthernet0'].ip = '192.168.20.100';
      srvWeb.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      srvWeb.services.web = { enabled: true, title: 'ERP Centralizado Cisco' };

      srvDns.interfaces['FastEthernet0'].ip = '192.168.20.101';
      srvDns.interfaces['FastEthernet0'].gateway = '192.168.20.1';

      engine.connectPorts(rWan.id, 'GigabitEthernet0/1', swCore.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swCore.id, 'FastEthernet0/1', swDist1.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swCore.id, 'FastEthernet0/2', swDist2.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swDist1.id, 'FastEthernet0/1', pcVentas1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swDist1.id, 'FastEthernet0/2', pcVentas2.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swDist2.id, 'FastEthernet0/1', srvWeb.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swDist2.id, 'FastEthernet0/2', srvDns.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'dmz-firewall-datacenter' || key === 'dmz' || key === 'firewall') {
      // 2. DMZ Empresarial con Firewall ASA & Servidores Web/DNS
      const rGw = engine.createNode('ROUTER_2911', 480, 90, 'Router_Gateway_ISP');
      const swDmz = engine.createNode('SWITCH_2960', 300, 240, 'Switch_Zona_DMZ');
      const swLan = engine.createNode('SWITCH_2960', 660, 240, 'Switch_LAN_Interna');

      const srvPublicWeb = engine.createNode('SERVER_WEB', 200, 400, 'Web_Publico_DMZ');
      const srvDnsSec = engine.createNode('SERVER_DNS', 340, 400, 'DNS_Publico_DMZ');
      const pcAdmin = engine.createNode('PC', 600, 400, 'PC_Admin_Seguridad');
      const pcAudit = engine.createNode('LAPTOP', 730, 400, 'Laptop_Auditor');

      rGw.interfaces['GigabitEthernet0/0'].ip = '172.16.1.1';
      rGw.interfaces['GigabitEthernet0/0'].subnet = '255.255.255.0';
      rGw.interfaces['GigabitEthernet0/0'].status = 'UP';
      rGw.interfaces['GigabitEthernet0/1'].ip = '192.168.50.1';
      rGw.interfaces['GigabitEthernet0/1'].subnet = '255.255.255.0';
      rGw.interfaces['GigabitEthernet0/1'].status = 'UP';

      srvPublicWeb.interfaces['FastEthernet0'].ip = '172.16.1.10';
      srvPublicWeb.interfaces['FastEthernet0'].gateway = '172.16.1.1';
      srvPublicWeb.services.web = { enabled: true, title: 'Portal Corporativo Seguro DMZ' };

      srvDnsSec.interfaces['FastEthernet0'].ip = '172.16.1.20';
      srvDnsSec.interfaces['FastEthernet0'].gateway = '172.16.1.1';

      pcAdmin.interfaces['FastEthernet0'].ip = '192.168.50.10';
      pcAdmin.interfaces['FastEthernet0'].gateway = '192.168.50.1';

      pcAudit.interfaces['FastEthernet0'].ip = '192.168.50.11';
      pcAudit.interfaces['FastEthernet0'].gateway = '192.168.50.1';

      engine.connectPorts(rGw.id, 'GigabitEthernet0/0', swDmz.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(rGw.id, 'GigabitEthernet0/1', swLan.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swDmz.id, 'FastEthernet0/1', srvPublicWeb.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swDmz.id, 'FastEthernet0/2', srvDnsSec.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swLan.id, 'FastEthernet0/1', pcAdmin.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swLan.id, 'FastEthernet0/2', pcAudit.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'wan-branches-bgp' || key === 'branches' || key === 'sucursales') {
      // 3. Sucursales WAN con Enlace ISP & BGP
      const rHq = engine.createNode('ROUTER_2911', 250, 140, 'Router_Sede_Central_HQ');
      const rIsp = engine.createNode('ROUTER_2911', 480, 220, 'Router_Nube_WAN_ISP');
      const rBranch = engine.createNode('ROUTER_2911', 720, 140, 'Router_Sucursal_Norte');

      const swHq = engine.createNode('SWITCH_2960', 250, 310, 'Switch_LAN_HQ');
      const swBranch = engine.createNode('SWITCH_2960', 720, 310, 'Switch_LAN_Sucursal');

      const pcHq = engine.createNode('PC', 170, 460, 'PC_HQ_Gerencia');
      const srvHq = engine.createNode('SERVER_WEB', 290, 460, 'Servidor_Base_Datos_HQ');
      const pcBranch = engine.createNode('PC', 660, 460, 'PC_Sucursal_Atencion');
      const lapBranch = engine.createNode('LAPTOP', 780, 460, 'Laptop_Sucursal_Supervisor');

      rHq.interfaces['GigabitEthernet0/0'].ip = '200.10.1.1';
      rHq.interfaces['GigabitEthernet0/0'].status = 'UP';
      rHq.interfaces['GigabitEthernet0/1'].ip = '192.168.1.1';
      rHq.interfaces['GigabitEthernet0/1'].status = 'UP';

      rBranch.interfaces['GigabitEthernet0/0'].ip = '200.10.2.1';
      rBranch.interfaces['GigabitEthernet0/0'].status = 'UP';
      rBranch.interfaces['GigabitEthernet0/1'].ip = '192.168.2.1';
      rBranch.interfaces['GigabitEthernet0/1'].status = 'UP';

      pcHq.interfaces['FastEthernet0'].ip = '192.168.1.10';
      pcHq.interfaces['FastEthernet0'].gateway = '192.168.1.1';
      srvHq.interfaces['FastEthernet0'].ip = '192.168.1.100';
      srvHq.interfaces['FastEthernet0'].gateway = '192.168.1.1';

      pcBranch.interfaces['FastEthernet0'].ip = '192.168.2.10';
      pcBranch.interfaces['FastEthernet0'].gateway = '192.168.2.1';
      lapBranch.interfaces['FastEthernet0'].ip = '192.168.2.11';
      lapBranch.interfaces['FastEthernet0'].gateway = '192.168.2.1';

      engine.connectPorts(rHq.id, 'GigabitEthernet0/0', rIsp.id, 'GigabitEthernet0/0', 'crossover');
      engine.connectPorts(rBranch.id, 'GigabitEthernet0/0', rIsp.id, 'GigabitEthernet0/1', 'crossover');
      engine.connectPorts(rHq.id, 'GigabitEthernet0/1', swHq.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(rBranch.id, 'GigabitEthernet0/1', swBranch.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swHq.id, 'FastEthernet0/1', pcHq.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swHq.id, 'FastEthernet0/2', srvHq.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swBranch.id, 'FastEthernet0/1', pcBranch.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swBranch.id, 'FastEthernet0/2', lapBranch.id, 'FastEthernet0', 'straight');
    }
    else if (key === 'vlan-trunk-roas' || key === 'roas') {
      // 4. Segmentación Avanzada VLANs 802.1Q + Router-on-a-Stick
      const rRoas = engine.createNode('ROUTER_2911', 480, 110, 'Router_Cisco_RoaS');
      const swTrunk = engine.createNode('SWITCH_2960', 480, 250, 'Switch_Core_Troncal_802.1Q');

      const pcFin1 = engine.createNode('PC', 220, 420, 'PC_VLAN10_Finanzas_1');
      const pcFin2 = engine.createNode('PC', 350, 420, 'PC_VLAN10_Finanzas_2');
      const pcIng = engine.createNode('LAPTOP', 590, 420, 'Laptop_VLAN20_Ingenieria');
      const srvIng = engine.createNode('SERVER_WEB', 740, 420, 'Servidor_VLAN20_Git');

      rRoas.interfaces['GigabitEthernet0/0'].ip = '192.168.10.1';
      rRoas.interfaces['GigabitEthernet0/0'].status = 'UP';
      rRoas.interfaces['GigabitEthernet0/1'].ip = '192.168.20.1';
      rRoas.interfaces['GigabitEthernet0/1'].status = 'UP';

      pcFin1.interfaces['FastEthernet0'].ip = '192.168.10.10';
      pcFin1.interfaces['FastEthernet0'].gateway = '192.168.10.1';
      pcFin2.interfaces['FastEthernet0'].ip = '192.168.10.11';
      pcFin2.interfaces['FastEthernet0'].gateway = '192.168.10.1';

      pcIng.interfaces['FastEthernet0'].ip = '192.168.20.10';
      pcIng.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      srvIng.interfaces['FastEthernet0'].ip = '192.168.20.100';
      srvIng.interfaces['FastEthernet0'].gateway = '192.168.20.1';
      srvIng.services.web = { enabled: true, title: 'Repositorio de Código VLAN 20' };

      engine.connectPorts(rRoas.id, 'GigabitEthernet0/0', swTrunk.id, 'GigabitEthernet0/1', 'straight');
      engine.connectPorts(swTrunk.id, 'FastEthernet0/1', pcFin1.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swTrunk.id, 'FastEthernet0/2', pcFin2.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swTrunk.id, 'FastEthernet0/3', pcIng.id, 'FastEthernet0', 'straight');
      engine.connectPorts(swTrunk.id, 'FastEthernet0/4', srvIng.id, 'FastEthernet0', 'straight');
    }

    engine.updateLinkStatuses();
    engine.runDiagnostics();
  }
}
