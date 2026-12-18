/**
 * ============================================================================
 * JASPE NETWORK SUITE - UNIFIED 3D MODEL MANAGER (THREE.JS + BLENDER GLB)
 * - Instant startup preloading for all 73 Blender .glb models
 * - Shared offscreen WebGL snapshot generator for 512x512 Logical 3D Canvas & Module Cards
 * - Interactive Physical 3D Device Viewer (Front/Rear flip, zoom-to-cursor, on-device Power,
 *   drag-and-drop & click-to-install expansion modules, interactive ports)
 * ============================================================================
 */
(function (window) {
  'use strict';

  const MODEL_BASE_PATH = 'assets/models/';

  const ALL_GLB_FILES = [
    'rack_19in_42u_cabinet.glb',
    'ROUTER_1941_4321_4331_1841_GENERIC_EMPTY.glb',
    'ROUTER_2911_2901_2811.glb',
    'ROUTER_819_829_CGR1240.glb',
    'SWITCH_2960_3560_3650_2950.glb',
    'SWITCH_IE3000_IE2000.glb',
    'SWITCH_GENERIC_EMPTY.glb',
    'SERVER_WEB_DHCP_PT_MERAKI.glb',
    'PC.glb',
    'LAPTOP.glb',
    'PRINTER.glb',
    'SMART_TV.glb',
    'CCTV_CAMERA.glb',
    'SMARTPHONE.glb',
    'TABLET.glb',
    'IP_PHONE.glb',
    'ANALOG_PHONE.glb',
    'VOIP_ATA.glb',
    'FIREWALL_ASA.glb',
    'FIREWALL_ASA_5505.glb',
    'FORTIGATE_NGFW.glb',
    'MERAKI_MX64.glb',
    'HOME_ROUTER.glb',
    'WIFI_ROUTER_GENERIC_TENDA_MERCUSYS.glb',
    'AP_9115_AIRONET_LAP.glb',
    'AP_PT_A_N.glb',
    'WLC_3504_2504.glb',
    'HUB_GENERIC.glb',
    'BRIDGE_REPEATER_PT.glb',
    'CLOUD_PT.glb',
    'CLOUD_EMPTY.glb',
    'CELL_TOWER.glb',
    'CO_SERVER.glb',
    'MODEM_CABLE.glb',
    'MODEM_DSL.glb',
    'COAXIAL_SPLITTER.glb',
    'SNIFFER_PT.glb',
    'EMI_SOURCE.glb',
    'HWIC-2T.glb',
    'HWIC-4ESW.glb',
    'WIC-1T.glb',
    'WIC-2T.glb',
    'HWIC-1T.glb',
    'HWIC-4T.glb',
    'HWIC-1FE.glb',
    'EHWIC-1GE-SFP-CU.glb',
    'EHWIC-4ESG.glb',
    'HWIC-D-9ESW.glb',
    'HWIC-1ADSL.glb',
    'EHWIC-VA-DSL-A.glb',
    'EHWIC-4G-LTE.glb',
    'NM-2FE2W.glb',
    'NM-1FE-TX.glb',
    'NIM-2T.glb',
    'NIM-1GE-CU-SFP.glb',
    'NIM-ES2-4.glb',
    'GLC-LH-SMD.glb',
    'GLC-SX-MM.glb',
    'GLC-T.glb',
    'GLC-ZX-SMD.glb',
    'SFP-10G-SR.glb',
    'SFP-10G-LR.glb',
    'COVER-PLATE.glb',
    'PT-HOST-NM-1CGE.glb',
    'PT-HOST-NM-1FFE.glb',
    'PT-HOST-NM-1FGE.glb',
    'PT-HOST-NM-1W.glb',
    'PT-HOST-NM-1AM.glb',
    'PT-HOST-NM-1CE.glb',
    'PT-LAPTOP-NM-1CGE.glb',
    'PT-LAPTOP-NM-1FFE.glb',
    'PT-LAPTOP-NM-1FGE.glb',
    'PT-LAPTOP-NM-1W.glb',
    'PT-LAPTOP-NM-1AM.glb',
    'WPC300N.glb',
    'IOT_ACTUATOR.glb',
    'IOT_BATTERY.glb',
    'IOT_DOOR.glb',
    'IOT_FAN.glb',
    'IOT_GARAGE.glb',
    'IOT_LAMP.glb',
    'IOT_MCU.glb',
    'IOT_MOTION.glb',
    'IOT_POWER_METER.glb',
    'IOT_RFID.glb',
    'IOT_SBC.glb',
    'IOT_SENSOR.glb',
    'IOT_SIREN.glb',
    'IOT_SMOKE.glb',
    'IOT_SOLAR.glb',
    'IOT_SPRINKLER.glb',
    'IOT_STREET_LAMP.glb',
    'IOT_THERMOSTAT.glb',
    'IOT_TRAFFIC_LIGHT.glb',
    'IOT_VALVE.glb',
    'IOT_WIND.glb',
    'IOT_WINDOW.glb',
    'CABLE_AUTO_DOWN.glb',
    'CABLE_AUTO_UP.glb',
    'CABLE_COAXIAL_DOWN.glb',
    'CABLE_COAXIAL_UP.glb',
    'CABLE_CONSOLE_DOWN.glb',
    'CABLE_CONSOLE_UP.glb',
    'CABLE_CROSSOVER_DOWN.glb',
    'CABLE_CROSSOVER_UP.glb',
    'CABLE_FIBER_DOWN.glb',
    'CABLE_FIBER_UP.glb',
    'CABLE_IOT_CUSTOM_DOWN.glb',
    'CABLE_OCTAL_DOWN.glb',
    'CABLE_OCTAL_UP.glb',
    'CABLE_PHONE_DOWN.glb',
    'CABLE_PHONE_UP.glb',
    'CABLE_SERIAL_DCE_DOWN.glb',
    'CABLE_SERIAL_DCE_UP.glb',
    'CABLE_SERIAL_DTE_DOWN.glb',
    'CABLE_SERIAL_DTE_UP.glb',
    'CABLE_STRAIGHT_DOWN.glb',
    'CABLE_STRAIGHT_UP.glb',
    'CABLE_USB_DOWN.glb',
    'CABLE_USB_UP.glb'
  ];

  const MODULE_GLB_MAP = {
    'HWIC-2T': 'HWIC-2T.glb',
    'HWIC-4ESW': 'HWIC-4ESW.glb',
    'WIC-1T': 'WIC-1T.glb',
    'WIC-2T': 'WIC-2T.glb',
    'HWIC-1T': 'HWIC-1T.glb',
    'HWIC-4T': 'HWIC-4T.glb',
    'HWIC-1FE': 'HWIC-1FE.glb',
    'EHWIC-1GE-SFP-CU': 'EHWIC-1GE-SFP-CU.glb',
    'EHWIC-4ESG': 'EHWIC-4ESG.glb',
    'HWIC-D-9ESW': 'HWIC-D-9ESW.glb',
    'HWIC-1ADSL': 'HWIC-1ADSL.glb',
    'EHWIC-VA-DSL-A': 'EHWIC-VA-DSL-A.glb',
    'EHWIC-4G-LTE': 'EHWIC-4G-LTE.glb',
    'NM-2FE2W': 'NM-2FE2W.glb',
    'NM-1FE-TX': 'NM-1FE-TX.glb',
    'NIM-2T': 'NIM-2T.glb',
    'NIM-1GE-CU-SFP': 'NIM-1GE-CU-SFP.glb',
    'NIM-ES2-4': 'NIM-ES2-4.glb',
    'GLC-LH-SMD': 'GLC-LH-SMD.glb',
    'GLC-SX-MM': 'GLC-SX-MM.glb',
    'GLC-T': 'GLC-T.glb',
    'GLC-ZX-SMD': 'GLC-ZX-SMD.glb',
    'SFP-10G-SR': 'SFP-10G-SR.glb',
    'SFP-10G-LR': 'SFP-10G-LR.glb',
    'COVER-PLATE': 'COVER-PLATE.glb',
    'PT-HOST-NM-1CGE': 'PT-HOST-NM-1CGE.glb',
    'PT-HOST-NM-1FFE': 'PT-HOST-NM-1FFE.glb',
    'PT-HOST-NM-1FGE': 'PT-HOST-NM-1FGE.glb',
    'PT-HOST-NM-1W': 'PT-HOST-NM-1W.glb',
    'PT-HOST-NM-1AM': 'PT-HOST-NM-1AM.glb',
    'PT-HOST-NM-1CE': 'PT-HOST-NM-1CE.glb',
    'PT-LAPTOP-NM-1CGE': 'PT-LAPTOP-NM-1CGE.glb',
    'PT-LAPTOP-NM-1FFE': 'PT-LAPTOP-NM-1FFE.glb',
    'PT-LAPTOP-NM-1FGE': 'PT-LAPTOP-NM-1FGE.glb',
    'PT-LAPTOP-NM-1W': 'PT-LAPTOP-NM-1W.glb',
    'PT-LAPTOP-NM-1AM': 'PT-LAPTOP-NM-1AM.glb',
    'WPC300N': 'WPC300N.glb'
  };

  class Model3DManager {
    constructor() {
      this.glbCache = new Map();        // filename -> THREE.Group
      this.loadingPromises = new Map(); // filename -> Promise<THREE.Group>
      this.isoSnapshotCache = new Map();// filename -> HTMLImageElement (512x512)
      this.frontSnapshotCache = new Map(); // filename -> dataURL (256x128)
      this._offscreenRenderer = null;
      this._offscreenScene = null;
      this._offscreenCam = null;
      this._preloadStarted = false;
    }

    resolveGlbForModule(moduleKey) {
      if (!moduleKey) return 'COVER-PLATE.glb';
      const k = String(moduleKey).trim().toUpperCase();
      if (MODULE_GLB_MAP[k]) return MODULE_GLB_MAP[k];
      if (k.includes('2T') || k.includes('4T')) return 'HWIC-2T.glb';
      if (k.includes('4ESW') || k.includes('4ESG') || k.includes('9ESW') || k.includes('ES2')) return 'HWIC-4ESW.glb';
      if (k.includes('1T') || k.includes('DSL') || k.includes('LTE') || k.includes('1FE') || k.includes('1GE') || k.includes('NM-')) return 'WIC-1T.glb';
      if (k.includes('GLC-LH') || k.includes('GLC-ZX') || k.includes('10G-LR')) return 'GLC-LH-SMD.glb';
      if (k.includes('GLC-SX') || k.includes('10G-SR')) return 'GLC-SX-MM.glb';
      if (k.includes('GLC-T')) return 'GLC-T.glb';
      if (k.includes('WPC300') || (k.includes('LAPTOP') && k.includes('1W'))) return 'WPC300N.glb';
      if (k.includes('LAPTOP')) return 'PT-LAPTOP-NM-1CGE.glb';
      if (k.includes('1W')) return 'PT-HOST-NM-1W.glb';
      if (k.includes('1FGE')) return 'PT-HOST-NM-1FGE.glb';
      if (k.includes('1FFE') || k.includes('1CE') || k.includes('1AM')) return 'PT-HOST-NM-1FFE.glb';
      if (k.includes('1CGE')) return 'PT-HOST-NM-1CGE.glb';
      return 'COVER-PLATE.glb';
    }

    _getCompatibleModulesForNode(node, slot = null) {
      const specs = window.CISCO_MODULES || (typeof CISCO_MODULES !== 'undefined' ? CISCO_MODULES : {});
      const cat = (node.category || '').toLowerCase();
      const t = (node.type || node.deviceType || '').toLowerCase();
      const isRouter = cat === 'routers' || t.includes('router');
      const isSwitch = !isRouter && (cat === 'switches' || t.includes('switch'));
      const isLaptop = t.includes('laptop');
      const isHost = !isRouter && !isSwitch;
      const slotName = ((slot?.name || '') + ' ' + (slot?.type || '')).toUpperCase();
      const isSfpSlot = slotName.includes('SFP') || isSwitch;
      const isEhwicSlot = slotName.includes('EHWIC') || slotName.includes('WIC') || slotName.includes('NIM') || isRouter;
      const isIsr4k = (node.modelName || node.type || '').includes('4321') || (node.modelName || node.type || '').includes('4331');

      return Object.keys(specs).filter(k => {
        const m = specs[k];
        if (!m) return false;
        if (k === 'COVER-PLATE') return true;
        const mSlot = (m.slotType || '').toUpperCase();
        const compat = Array.isArray(m.compatibleWith) ? m.compatibleWith : [];
        if (isRouter) {
          if (!compat.includes('routers')) return false;
          if (isEhwicSlot && mSlot !== 'EHWIC') return false;
          if (k.startsWith('NIM-') && !isIsr4k) return false;
          return true;
        }
        if (isSwitch) {
          return compat.includes('switches') && (mSlot === 'SFP' || isSfpSlot && mSlot === 'SFP');
        }
        if (isLaptop) {
          return mSlot === 'LAPTOP';
        }
        if (isHost) {
          return mSlot === 'HOST';
        }
        return false;
      });
    }

    resolveGlbForNode(node) {
      if (!node) return 'PC.glb';
      const t = (node.type || node.deviceType || '').toLowerCase();
      const m = (node.modelName || node.modelId || '').toLowerCase();
      const n = (node.name || '').toLowerCase();
      const cat = (node.category || '').toLowerCase();
      const all = `${t} ${m}`;

      // Exact host/end-device types must never be overridden by user hostnames (e.g. "PC-Academica1" containing "emi")
      if (t === 'pc' || t === 'desktop') return 'PC.glb';
      if (t === 'laptop') return 'LAPTOP.glb';
      if (t === 'server') return 'SERVER_WEB_DHCP_PT_MERAKI.glb';

      // IoT devices
      if (t.includes('iot_door') || n.includes('puerta')) return 'IOT_DOOR.glb';
      if (t.includes('iot_garage') || n.includes('garaje')) return 'IOT_GARAGE.glb';
      if (t.includes('iot_fan') || n.includes('ventilador')) return 'IOT_FAN.glb';
      if (t.includes('iot_street_lamp')) return 'IOT_STREET_LAMP.glb';
      if (t.includes('iot_lamp') || n.includes('lámpara') || n.includes('lampara')) return 'IOT_LAMP.glb';
      if (t.includes('iot_motion') || n.includes('movimiento')) return 'IOT_MOTION.glb';
      if (t.includes('iot_smoke') || n.includes('humo')) return 'IOT_SMOKE.glb';
      if (t.includes('iot_thermostat') || n.includes('termostato')) return 'IOT_THERMOSTAT.glb';
      if (t.includes('iot_window') || n.includes('ventana')) return 'IOT_WINDOW.glb';
      if (t.includes('iot_sprinkler') || n.includes('aspersor')) return 'IOT_SPRINKLER.glb';
      if (t.includes('iot_valve') || n.includes('válvula') || n.includes('valvula')) return 'IOT_VALVE.glb';
      if (t.includes('iot_mcu') || all.includes('mcu')) return 'IOT_MCU.glb';
      if (t.includes('iot_sbc') || all.includes('sbc')) return 'IOT_SBC.glb';
      if (t.includes('iot_battery') || n.includes('batería') || n.includes('bateria')) return 'IOT_BATTERY.glb';
      if (t.includes('iot_siren') || n.includes('sirena')) return 'IOT_SIREN.glb';
      if (t.includes('iot_solar')) return 'IOT_SOLAR.glb';
      if (t.includes('iot_power_meter') || n.includes('medidor')) return 'IOT_POWER_METER.glb';
      if (t.includes('iot_rfid')) return 'IOT_RFID.glb';
      if (t.includes('iot_traffic_light') || n.includes('semáforo') || n.includes('semaforo')) return 'IOT_TRAFFIC_LIGHT.glb';
      if (t.includes('iot_wind') || n.includes('eólica') || n.includes('eolica')) return 'IOT_WIND.glb';
      if (t.includes('iot_actuator') || t === 'iotactuator') return 'IOT_ACTUATOR.glb';
      if (t.includes('iot_sensor') || t === 'iotsensor') return 'IOT_SENSOR.glb';

      // Security & Firewalls
      if (all.includes('fortigate') || all.includes('ngfw')) return 'FORTIGATE_NGFW.glb';
      if (all.includes('5505')) return 'FIREWALL_ASA_5505.glb';
      if (all.includes('asa') || all.includes('firewall')) return 'FIREWALL_ASA.glb';
      if (all.includes('meraki') && all.includes('mx')) return 'MERAKI_MX64.glb';

      // Wireless & WLC
      if (all.includes('wlc') || all.includes('3504') || all.includes('2504')) return 'WLC_3504_2504.glb';
      if (all.includes('9115') || all.includes('aironet') || all.includes('lap')) return 'AP_9115_AIRONET_LAP.glb';
      if (t === 'ap_pt' || t.includes('access_point') || t === 'ap' || all.includes('ap-pt')) return 'AP_PT_A_N.glb';
      if (all.includes('tenda') || all.includes('mercusys') || all.includes('wrt') || all.includes('wireless_router')) return 'WIFI_ROUTER_GENERIC_TENDA_MERCUSYS.glb';
      if (all.includes('home_router') || all.includes('home gateway')) return 'HOME_ROUTER.glb';

      // Routers
      if (cat === 'routers' || t.includes('router') || m.includes('router')) {
        if (all.includes('2911') || all.includes('2901') || all.includes('2811')) return 'ROUTER_2911_2901_2811.glb';
        if (all.includes('819') || all.includes('829') || all.includes('cgr')) return 'ROUTER_819_829_CGR1240.glb';
        return 'ROUTER_1941_4321_4331_1841_GENERIC_EMPTY.glb';
      }

      // Switches / Hubs / Bridges
      if (cat === 'switches' || t.includes('switch') || m.includes('switch')) {
        if (all.includes('ie3000') || all.includes('ie2000') || all.includes('ie-')) return 'SWITCH_IE3000_IE2000.glb';
        if (all.includes('empty') || all.includes('generic')) return 'SWITCH_GENERIC_EMPTY.glb';
        return 'SWITCH_2960_3560_3650_2950.glb';
      }
      if (all.includes('hub')) return 'HUB_GENERIC.glb';
      if (all.includes('bridge') || all.includes('repeater')) return 'BRIDGE_REPEATER_PT.glb';

      // WAN / Cloud / Modems / Servers
      if (all.includes('co_server') || all.includes('central office')) return 'CO_SERVER.glb';
      if (all.includes('cell_tower') || all.includes('torre')) return 'CELL_TOWER.glb';
      if (all.includes('cloud_empty')) return 'CLOUD_EMPTY.glb';
      if (all.includes('cloud') || t === 'wan') return 'CLOUD_PT.glb';
      if (all.includes('coaxial') || all.includes('splitter')) return 'COAXIAL_SPLITTER.glb';
      if (all.includes('cable') && all.includes('modem')) return 'MODEM_CABLE.glb';
      if (all.includes('dsl') || all.includes('modem')) return 'MODEM_DSL.glb';
      if (all.includes('sniffer')) return 'SNIFFER_PT.glb';
      if (all.includes('emi')) return 'EMI_SOURCE.glb';
      if (cat === 'servers' || all.includes('server') || all.includes('servidor')) return 'SERVER_WEB_DHCP_PT_MERAKI.glb';

      // End hosts
      if (all.includes('cctv') || all.includes('camera') || all.includes('cámara') || all.includes('camara')) return 'CCTV_CAMERA.glb';
      if (all.includes('smart_tv') || all.includes('smarttv') || all.includes('televisor') || t === 'tv') return 'SMART_TV.glb';
      if (all.includes('laptop') || all.includes('portátil') || all.includes('portatil')) return 'LAPTOP.glb';
      if (all.includes('printer') || all.includes('impresora')) return 'PRINTER.glb';
      if (all.includes('smartphone') || all.includes('móvil') || all.includes('movil')) return 'SMARTPHONE.glb';
      if (all.includes('tablet')) return 'TABLET.glb';
      if (all.includes('ata') || all.includes('voip')) return 'VOIP_ATA.glb';
      if (all.includes('analog')) return 'ANALOG_PHONE.glb';
      if (all.includes('phone') || all.includes('teléfono') || all.includes('telefono')) return 'IP_PHONE.glb';

      return 'PC.glb';
    }

    getGlb(filename) {
      return this.glbCache.get(filename) || null;
    }

    getGlbAsync(filename) {
      if (this.glbCache.has(filename)) {
        return Promise.resolve(this.glbCache.get(filename));
      }
      if (this.loadingPromises.has(filename)) {
        return this.loadingPromises.get(filename);
      }
      const p = new Promise((resolve) => {
        const startLoad = () => {
          const GLTFLoader = window.THREE_GLTFLoader;
          if (!GLTFLoader) { resolve(null); return; }
          const loader = new GLTFLoader();
          loader.load(
            MODEL_BASE_PATH + filename,
            (gltf) => {
              this.glbCache.set(filename, gltf.scene);
              if (filename === 'rack_19in_42u_cabinet.glb') {
                window.__cachedRackGlbScene = gltf.scene;
              }
              this._generateSnapshotsFor(filename, gltf.scene);
              resolve(gltf.scene);
            },
            undefined,
            () => resolve(null)
          );
        };
        if (window.THREE && window.THREE_GLTFLoader) startLoad();
        else window.addEventListener('three-ready', startLoad, { once: true });
      });
      this.loadingPromises.set(filename, p);
      return p;
    }

    _ensureOffscreenRenderer() {
      if (this._offscreenRenderer || !window.THREE) return this._offscreenRenderer;
      const THREE = window.THREE;
      try {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setSize(1024, 1024);
        renderer.setPixelRatio(1);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        scene.add(new THREE.AmbientLight(0xffffff, 1.9));
        const hemi = new THREE.HemisphereLight(0xffffff, 0x475569, 1.25);
        scene.add(hemi);
        const dir1 = new THREE.DirectionalLight(0xffffff, 2.3);
        dir1.position.set(3.5, 5.5, 6);
        scene.add(dir1);
        const dir2 = new THREE.DirectionalLight(0xe0f2fe, 1.35);
        dir2.position.set(-4, 3, 4);
        scene.add(dir2);

        const cam = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
        this._offscreenRenderer = renderer;
        this._offscreenScene = scene;
        this._offscreenCam = cam;
      } catch (e) {
        console.warn('[Model3DManager] Offscreen WebGL unavailable:', e.message);
      }
      return this._offscreenRenderer;
    }

    _generateSnapshotsFor(filename, gltfScene) {
      if (filename === 'rack_19in_42u_cabinet.glb') return;
      const renderer = this._ensureOffscreenRenderer();
      if (!renderer || !window.THREE) return;
      const THREE = window.THREE;

      try {
        const clone = gltfScene.clone(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 1.02 / maxDim;
        clone.scale.setScalar(scale);
        clone.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        const holder = new THREE.Group();
        holder.add(clone);
        this._offscreenScene.add(holder);

        // 1. Crisp Full HD 1024x1024 WebP Isometric 3D snapshot (generated lazily on-demand so startup never freezes)
        if (!this.isoSnapshotCache.has(filename) && !this._skipIsoDuringPreload) {
          renderer.setSize(1024, 1024);
          this._offscreenCam.aspect = 1;
          this._offscreenCam.updateProjectionMatrix();
          this._offscreenCam.position.set(1.25, 0.86, 2.22);
          this._offscreenCam.lookAt(0, 0, 0);
          renderer.render(this._offscreenScene, this._offscreenCam);
          const dataUrl = renderer.domElement.toDataURL('image/webp', 0.92);
          const img = new Image();
          img.onload = () => {
            if (window.app?.canvasRenderer?.renderMode === '3d') {
              requestAnimationFrame(() => window.app.canvasRenderer.render());
            }
          };
          img.src = dataUrl;
          this.isoSnapshotCache.set(filename, img);
        }

        // 2. Front-facing snapshot for Expansion Modules
        if (Object.values(MODULE_GLB_MAP).includes(filename) && !this.frontSnapshotCache.has(filename)) {
          renderer.setSize(240, 110);
          this._offscreenCam.aspect = 240 / 110;
          this._offscreenCam.updateProjectionMatrix();
          this._offscreenCam.position.set(0, 0.12, 1.9);
          this._offscreenCam.lookAt(0, 0, 0);
          renderer.render(this._offscreenScene, this._offscreenCam);
          this.frontSnapshotCache.set(filename, renderer.domElement.toDataURL('image/png'));
        }

        this._offscreenScene.remove(holder);
      } catch (e) {
        // Non-fatal
      }
    }

    getNode3DSnapshot(node) {
      try {
        const file = this.resolveGlbForNode(node);
        if (this.isoSnapshotCache.has(file)) {
          return this.isoSnapshotCache.get(file);
        }
        if (this.glbCache && this.glbCache.has(file)) {
          // Schedule offscreen WebGL snapshot asynchronously so we NEVER mutate WebGL/canvas synchronously inside drawNodes3D()
          if (!this._pendingSnapGen) this._pendingSnapGen = new Set();
          if (!this._pendingSnapGen.has(file)) {
            this._pendingSnapGen.add(file);
            requestAnimationFrame(() => {
              this._pendingSnapGen.delete(file);
              if (this.isoSnapshotCache.has(file)) return;
              const prevSkip = this._skipIsoDuringPreload;
              this._skipIsoDuringPreload = false;
              this._generateSnapshotsFor(file, this.glbCache.get(file));
              this._skipIsoDuringPreload = prevSkip;
            });
          }
          return null;
        }
        this.getGlbAsync(file).then(sc => {
          if (sc && !this.isoSnapshotCache.has(file)) {
            const prevSkip = this._skipIsoDuringPreload;
            this._skipIsoDuringPreload = false;
            this._generateSnapshotsFor(file, sc);
            this._skipIsoDuringPreload = prevSkip;
          }
        });
      } catch (e) {
        console.warn('[Model3DManager] getNode3DSnapshot error:', e);
      }
      return null;
    }

    getModuleFrontSnapshot(moduleKey) {
      const file = this.resolveGlbForModule(moduleKey);
      if (this.frontSnapshotCache.has(file)) {
        return this.frontSnapshotCache.get(file);
      }
      this.getGlbAsync(file);
      return null;
    }

    warmSnapshotsForNodes(nodesIterable) {
      if (!nodesIterable) return;
      const seen = new Set();
      for (const n of nodesIterable) {
        const file = this.resolveGlbForNode(n);
        if (seen.has(file) || this.isoSnapshotCache.has(file)) continue;
        seen.add(file);
        this.getGlbAsync(file).then(sc => {
          if (sc && !this.isoSnapshotCache.has(file)) {
            const prevSkip = this._skipIsoDuringPreload;
            this._skipIsoDuringPreload = false;
            this._generateSnapshotsFor(file, sc);
            this._skipIsoDuringPreload = prevSkip;
          }
        });
      }
    }

    preloadAllInBackground() {
      if (this._preloadStarted) return;
      this._preloadStarted = true;

      const runQueue = async () => {
        // 1. Pre-warm Full HD snapshots for the 4 core devices first (instant 3D view with zero flash)
        const coreFast = ['ROUTER_2911_2901_2811.glb', 'SWITCH_2960_3560_3650_2950.glb', 'PC.glb', 'LAPTOP.glb'];
        const yieldIdle = () => new Promise(r => {
          if (typeof requestIdleCallback === 'function') {
            requestIdleCallback(() => r(), { timeout: 140 });
          } else {
            setTimeout(r, 70);
          }
        });
        for (const cf of coreFast) {
          this._skipIsoDuringPreload = false;
          await this.getGlbAsync(cf);
          await yieldIdle();
        }
        // 2. Preload remaining devices & modules gently (skip iso snapshot until needed)
        const priorityFiles = ALL_GLB_FILES.filter(f => !f.startsWith('CABLE_') && !coreFast.includes(f));
        let idx = 0;
        while (idx < priorityFiles.length) {
          const file = priorityFiles[idx++];
          this._skipIsoDuringPreload = true;
          await this.getGlbAsync(file);
          this._skipIsoDuringPreload = false;
          await yieldIdle();
        }
        window.dispatchEvent(new Event('jaspe-3d-models-ready'));
      };

      if (window.THREE && window.THREE_GLTFLoader) {
        runQueue();
      } else {
        window.addEventListener('three-ready', runQueue, { once: true });
      }
    }

    /**
     * Renders the interactive Physical 3D Device Viewer inside `faceplateEl`
     * - NO free rotation: strictly Front / Rear flip button (180 deg)
     * - Mouse-wheel zoom-to-cursor ONLY while mouse is over the 3D viewport
     * - Interactive Power Switch directly on the device (no topbar power button)
     * - Dynamic 3D expansion modules mounted into slots + click & drag-and-drop
     * - Interactive ports bar synced to all real node.interfaces
     */
    resolveGlbForCable(link, iface, direction = 'down') {
      const dir = direction === 'up' ? 'UP' : 'DOWN';
      const ct = (link?.cableType || iface?.type || '').toLowerCase();
      if (ct.includes('fiber') || ct.includes('fibra')) return `CABLE_FIBER_${dir}.glb`;
      if (ct.includes('console')) return `CABLE_CONSOLE_${dir}.glb`;
      if (ct.includes('dce') || (ct.includes('serial') && link?.dceNodeId === iface?.nodeId)) return `CABLE_SERIAL_DCE_${dir}.glb`;
      if (ct.includes('dte') || ct.includes('serial')) return `CABLE_SERIAL_DTE_${dir}.glb`;
      if (ct.includes('cross')) return `CABLE_CROSSOVER_${dir}.glb`;
      if (ct.includes('coax')) return `CABLE_COAXIAL_${dir}.glb`;
      if (ct.includes('phone') || ct.includes('tel')) return `CABLE_PHONE_${dir}.glb`;
      if (ct.includes('usb')) return `CABLE_USB_${dir}.glb`;
      if (ct.includes('octal')) return `CABLE_OCTAL_${dir}.glb`;
      if (ct.includes('iot') && dir === 'DOWN') return 'CABLE_IOT_CUSTOM_DOWN.glb';
      if (ct.includes('auto')) return `CABLE_AUTO_${dir}.glb`;
      return `CABLE_STRAIGHT_${dir}.glb`;
    }

    _getSlotPorts(node, slot, slotIdx) {
      if (!node || !slot) return [];
      const ifacesObj = node.interfaces || {};
      let list = [];
      if (Array.isArray(slot._addedPorts) && slot._addedPorts.length > 0) {
        list = slot._addedPorts.filter(p => Boolean(ifacesObj[p]));
      }
      if (list.length === 0 && Array.isArray(slot.interfaces) && slot.interfaces.length > 0) {
        list = slot.interfaces.filter(p => Boolean(ifacesObj[p]));
      }
      if (list.length === 0 && typeof slotIdx === 'number' && slotIdx >= 0) {
        const needle = `0/${slotIdx}/`;
        list = Object.keys(ifacesObj)
          .filter(p => p.includes(needle))
          .sort((a, b) => {
            const na = parseInt(a.split('/').pop(), 10);
            const nb = parseInt(b.split('/').pop(), 10);
            return (isNaN(na) ? 0 : na) - (isNaN(nb) ? 0 : nb);
          });
      }
      return list;
    }

    async attachConnectedCablesToModel(deviceRoot, modelBounds, node, engine, direction = 'down', interactiveObjects = null, rackTopLocalY = null, options = null) {
      const THREE = window.THREE;
      if (!THREE || !deviceRoot || !node) return;
      const ifaces = Object.entries(node.interfaces || {}).filter(([, ifc]) => Boolean(ifc?.connectedTo));
      if (ifaces.length === 0) return;

      const skipPortNames = options?.skipPortNames || null;
      const outPortPositions = options?.outPortPositions || null;
      const clipPlane = options?.clipPlane || null;

      const isRouter = (node.category === 'routers') || ((node.type || '').toLowerCase().includes('router'));
      deviceRoot.updateMatrixWorld(true);
      const portAnchors = new Map();
      const slotModBoxes = new Map();

      deviceRoot.traverse(o => {
        if (!o.isMesh) return;
        const nm = o.name || '';
        const b = new THREE.Box3().setFromObject(o);
        const c = b.getCenter(new THREE.Vector3());
        const s = b.getSize(new THREE.Vector3());

        if (typeof o.userData?.installedSlotIndex === 'number') {
          const sIdx = o.userData.installedSlotIndex;
          if (!slotModBoxes.has(sIdx)) slotModBoxes.set(sIdx, b.clone());
          else slotModBoxes.get(sIdx).union(b);
        }

        const mGe = nm.match(/^GE0_(\d+)_Back$/i);
        if (mGe) portAnchors.set(`gigabitethernet0/${mGe[1]}`, { center: c, size: s, isRear: c.z < 0 });
        const mUp = nm.match(/^Uplink_G0_(\d+)_Back$/i);
        if (mUp) portAnchors.set(`gigabitethernet0/${mUp[1]}`, { center: c, size: s, isRear: c.z < 0 });
        if (/^Console_Back$/i.test(nm)) portAnchors.set('console', { center: c, size: s, isRear: c.z < 0 });
        if (/^AUX_Back$/i.test(nm)) portAnchors.set('aux', { center: c, size: s, isRear: c.z < 0 });
        if (/^NIC1_Back$/i.test(nm)) portAnchors.set('nic1', { center: c, size: s, isRear: c.z < 0 });
        if (/^NIC2_Back$/i.test(nm)) portAnchors.set('nic2', { center: c, size: s, isRear: c.z < 0 });
        if (/^MB_LAN_Housing$/i.test(nm)) portAnchors.set('lan', { center: c, size: s, isRear: c.z < 0 });
        if (/^WRT_LAN_Back$/i.test(nm)) portAnchors.set('wrt_lan', { center: c, size: s, isRear: c.z < 0 });
        if (/^WRT_WAN_Back$/i.test(nm)) portAnchors.set('wrt_wan', { center: c, size: s, isRear: c.z < 0 });
        if (/^PortBank_1_12_Back$/i.test(nm)) portAnchors.set('bank1', { box: b, center: c, size: s, isRear: c.z < 0 });
        if (/^PortBank_13_24_Back$/i.test(nm)) portAnchors.set('bank2', { box: b, center: c, size: s, isRear: c.z < 0 });
      });

      const links = Array.isArray(engine?.links) ? engine.links : Array.from(engine?.links?.values?.() || []);
      const mSize = modelBounds.getSize(new THREE.Vector3());

      for (const [pName, ifc] of ifaces) {
        const link = links.find(l =>
          (l.srcNodeId === node.id && l.srcPort === pName) ||
          (l.dstNodeId === node.id && l.dstPort === pName)
        );

        const lp = pName.toLowerCase();
        let pos = null;
        let isRear = isRouter || lp.includes('console') || lp.includes('aux') || lp.includes('serial');

        if (portAnchors.has(lp)) {
          const a = portAnchors.get(lp);
          pos = a.center.clone();
          isRear = a.isRear;
        } else if (lp.includes('console') && portAnchors.has('console')) {
          const a = portAnchors.get('console');
          pos = a.center.clone();
          isRear = a.isRear;
        } else if (lp.includes('aux') && portAnchors.has('aux')) {
          const a = portAnchors.get('aux');
          pos = a.center.clone();
          isRear = a.isRear;
        } else if (/^fastethernet0\/(\d+)$/i.test(lp)) {
          const pNum = parseInt(lp.match(/^fastethernet0\/(\d+)$/i)[1], 10);
          // On Cisco 2811/1841 routers (whose GLB rear ports are GE0_0, GE0_1), map FastEthernet0/N -> gigabitethernet0/N
          const routerAnchor = isRouter ? portAnchors.get(`gigabitethernet0/${pNum}`) : null;
          if (routerAnchor) {
            pos = routerAnchor.center.clone();
            isRear = routerAnchor.isRear;
          } else {
            const bank = pNum <= 12 ? portAnchors.get('bank1') : portAnchors.get('bank2');
            if (bank?.box) {
              const idxInBank = (pNum - 1) % 12;
              const col = Math.floor(idxInBank / 2);
              const isBottom = (idxInBank % 2) === 1;
              pos = new THREE.Vector3(
                bank.box.min.x + ((col + 0.5) / 6) * bank.size.x,
                bank.box.min.y + (isBottom ? 0.28 : 0.72) * bank.size.y,
                bank.center.z
              );
              isRear = bank.isRear;
            }
          }
        } else {
          const slots = Array.isArray(node.slots) ? node.slots : [];
          for (let sIdx = 0; sIdx < slots.length; sIdx++) {
            const sPorts = this._getSlotPorts(node, slots[sIdx], sIdx);
            const idxInMod = sPorts.indexOf(pName);
            if (idxInMod >= 0 && slotModBoxes.has(sIdx)) {
              const sb = slotModBoxes.get(sIdx);
              const sc = sb.getCenter(new THREE.Vector3());
              const ss = sb.getSize(new THREE.Vector3());
              const isRearMod = isRouter ? true : (sc.z < 0);
              const rawFrac = sPorts.length > 1 ? ((idxInMod + 0.5) / sPorts.length) : 0.5;
              const marginFrac = sPorts.length === 2 ? 0.14 : (sPorts.length >= 4 ? 0.15 : 0.0);
              const usableFrac = marginFrac + rawFrac * (1 - 2 * marginFrac);
              // Rear bays face -Z (viewed rotated 180 deg around Y), so visual left = +X (sb.max.x)
              const visualFrac = isRearMod ? (1 - usableFrac) : usableFrac;
              pos = new THREE.Vector3(
                sb.min.x + visualFrac * ss.x,
                sc.y - ss.y * 0.08,
                isRearMod ? modelBounds.min.z : modelBounds.max.z
              );
              isRear = isRearMod;
              break;
            }
          }
        }

        if (!pos) {
          const fallbackA = portAnchors.get('lan') || portAnchors.get('nic1') || portAnchors.get('wrt_lan');
          if (fallbackA) {
            pos = fallbackA.center.clone();
            isRear = fallbackA.isRear;
          } else {
            pos = new THREE.Vector3(0, modelBounds.min.y + mSize.y * 0.4, isRear ? modelBounds.min.z : modelBounds.max.z);
          }
        }

        if (outPortPositions) {
          outPortPositions.set(pName, {
            pos: pos.clone(),
            isRear,
            link,
            isSerial: lp.includes('serial') || ifc?.type === 'serial'
          });
        }

        if (options?.skipGlbCables || (skipPortNames && skipPortNames.has(pName))) continue;

        const cableFile = this.resolveGlbForCable(link, ifc, direction);
        const cableScene = await this.getGlbAsync(cableFile);
        if (!cableScene) continue;

        const cClone = cableScene.clone(true);
        if (isRear) cClone.rotation.y = Math.PI;
        cClone.updateMatrixWorld(true);

        const isSerialCable = lp.includes('serial') || ifc?.type === 'serial';
        const isFaulted = Boolean(link?.isFaulted);
        const cb = new THREE.Box3().setFromObject(cClone);
        const cs = cb.getSize(new THREE.Vector3());
        const targetCableW = Math.max(0.010, mSize.x * (isSerialCable ? 0.044 : 0.027));
        const cScale = targetCableW / (Math.max(cs.x, 0.01) || 1);
        cClone.scale.setScalar(cScale);

        if (isFaulted && direction === 'down') {
          cClone.rotation.x += isRear ? 0.34 : -0.34;
          cClone.rotation.z += 0.22;
        }

        if (direction === 'up' && typeof rackTopLocalY === 'number' && rackTopLocalY > pos.y) {
          cClone.updateMatrixWorld(true);
          const curB = new THREE.Box3().setFromObject(cClone);
          const curH = Math.max(0.02, curB.max.y - curB.min.y);
          const neededH = Math.max(curH, (rackTopLocalY - pos.y) * 1.04);
          cClone.scale.y *= (neededH / curH);
        }
        cClone.updateMatrixWorld(true);

        const nb = new THREE.Box3().setFromObject(cClone);
        const nc = nb.getCenter(new THREE.Vector3());

        // Measure ONLY the plug connector head (top 18% for 'down', bottom 18% for 'up')
        // so the connector head aligns dead-center on (pos.x, pos.y) instead of being offset by the dangling wire!
        const cableH = nb.max.y - nb.min.y;
        const headBox = new THREE.Box3();
        const headMinY = direction === 'up' ? nb.min.y : (nb.max.y - cableH * 0.18);
        const headMaxY = direction === 'up' ? (nb.min.y + cableH * 0.18) : nb.max.y;
        const vTmp = new THREE.Vector3();
        cClone.traverse(o => {
          if (!o.isMesh || !o.geometry) return;
          const posAttr = o.geometry.attributes?.position;
          if (!posAttr) return;
          const step = Math.max(1, Math.floor(posAttr.count / 120));
          for (let i = 0; i < posAttr.count; i += step) {
            vTmp.fromBufferAttribute(posAttr, i).applyMatrix4(o.matrixWorld);
            if (vTmp.y >= headMinY && vTmp.y <= headMaxY) {
              headBox.expandByPoint(vTmp);
            }
          }
        });
        const headCenter = headBox.isEmpty() ? nc : headBox.getCenter(new THREE.Vector3());

        const faultPullOutZ = (isFaulted && direction === 'down') ? (mSize.z * 0.16) : 0;
        const faultDropY = (isFaulted && direction === 'down') ? (mSize.y * 0.08) : 0;
        // Anchor Z on the actual port Z (pos.z) with aesthetic outward protrusion so plug body & clip remain clearly visible
        const anchorZ = Number.isFinite(pos.z) ? pos.z : (isRear ? modelBounds.min.z : modelBounds.max.z);
        const plugZ = isRear
          ? (anchorZ - (nb.max.z - nb.min.z) * (isSerialCable ? 0.36 : 0.42) - faultPullOutZ)
          : (anchorZ + (nb.max.z - nb.min.z) * (isSerialCable ? 0.36 : 0.42) + faultPullOutZ);
        cClone.position.set(
          pos.x - headCenter.x + (isFaulted ? 0.015 : 0),
          pos.y - headCenter.y - faultDropY,
          plugZ - nc.z
        );

        cClone.traverse(o => {
          if (o.isMesh) {
            o.userData.cablePortName = pName;
            o.userData.isFaultedCable = isFaulted;
            o.userData.node = node;
            if (clipPlane && o.material) {
              o.material = o.material.clone();
              o.material.clippingPlanes = [clipPlane];
            }
            if (interactiveObjects) interactiveObjects.push(o);
          }
        });
        deviceRoot.add(cClone);
      }
    }

    async attachInstalledModulesToModel(deviceRoot, modelBounds, node, interactiveObjects = null) {
      const THREE = window.THREE;
      if (!THREE || !deviceRoot || !node) return;
      const slots = Array.isArray(node.slots) ? node.slots : [];
      if (!slots.some(s => s && s.module)) return;

      const isRouter = (node.category === 'routers') || ((node.type || '').toLowerCase().includes('router'));
      deviceRoot.updateMatrixWorld(true);
      const slotAnchors = new Map();
      const pcieVentsBySlot = new Map();
      deviceRoot.traverse(o => {
        if (!o.isMesh) return;
        const nm = o.name || '';
        const mVent = nm.match(/^PCIe_Vent_(\d+)_/i);
        if (mVent) {
          const vIdx = parseInt(mVent[1], 10);
          if (!pcieVentsBySlot.has(vIdx)) pcieVentsBySlot.set(vIdx, []);
          pcieVentsBySlot.get(vIdx).push(o);
          return;
        }
        let sIdx = -1;
        const mEhwic = nm.match(/^EHWIC_(\d+)_Back$/i);
        const mSfp = nm.match(/^SFP_EXP_(\d+)_Back$/i);
        const mPcie = nm.match(/^PCIe_Cover_(\d+)$/i);
        if (mEhwic) sIdx = parseInt(mEhwic[1], 10);
        else if (mSfp) sIdx = parseInt(mSfp[1], 10) - 1;
        else if (mPcie) sIdx = parseInt(mPcie[1], 10);
        if (sIdx >= 0) {
          const b = new THREE.Box3().setFromObject(o);
          slotAnchors.set(sIdx, {
            center: b.getCenter(new THREE.Vector3()),
            size: b.getSize(new THREE.Vector3()),
            coverMesh: mPcie ? o : null,
            isPcie: Boolean(mPcie)
          });
        }
      });

      for (let sIdx = 0; sIdx < slots.length; sIdx++) {
        const slot = slots[sIdx];
        if (!slot?.module) continue;
        const modFile = this.resolveGlbForModule(slot.module);
        const modScene = await this.getGlbAsync(modFile);
        if (!modScene) continue;

        const modClone = modScene.clone(true);
        const anchor = slotAnchors.get(sIdx);
        if (anchor?.coverMesh) anchor.coverMesh.visible = false;
        if (anchor?.isPcie && pcieVentsBySlot.has(sIdx)) {
          pcieVentsBySlot.get(sIdx).forEach(v => { v.visible = false; });
        }
        const isRearBay = anchor ? (anchor.center.z < 0) : isRouter;
        if (isRearBay) modClone.rotation.y = Math.PI;
        modClone.updateMatrixWorld(true);

        let mb = new THREE.Box3().setFromObject(modClone);
        let ms = mb.getSize(new THREE.Vector3());

        // Auto-rotate vertical PCIe bracket GLBs (e.g. PT-HOST-NM-1CGE) by 90 deg when mounting into horizontal PC PCIe bays
        if (anchor && anchor.size.x > anchor.size.y * 1.5 && ms.y > ms.x * 1.5) {
          modClone.rotation.z = Math.PI / 2;
          modClone.updateMatrixWorld(true);
          mb = new THREE.Box3().setFromObject(modClone);
          ms = mb.getSize(new THREE.Vector3());
        }

        if (anchor) {
          const targetW = Math.max(0.02, anchor.size.x * 0.995);
          const targetH = Math.max(0.012, anchor.size.y * 0.98);
          const sx = targetW / (ms.x || 1);
          const sy = targetH / (ms.y || 1);
          const sz = Math.min(sx, sy);
          modClone.scale.set(sx, sy, sz);
          modClone.updateMatrixWorld(true);
          const nb = new THREE.Box3().setFromObject(modClone);
          const nc = nb.getCenter(new THREE.Vector3());
          // Align faceplate flush with the bay exterior (slightly protruding rather than buried inside the chassis)
          const faceZ = isRearBay
            ? (anchor.center.z - (nb.max.z - nb.min.z) * 0.12)
            : (anchor.center.z + (nb.max.z - nb.min.z) * 0.12);
          modClone.position.set(
            anchor.center.x - nc.x,
            anchor.center.y - nc.y,
            faceZ - nc.z
          );
        } else {
          const mSize = modelBounds.getSize(new THREE.Vector3());
          const fitScale = (mSize.x * 0.14) / (Math.max(ms.x, ms.y, ms.z) || 1);
          modClone.scale.setScalar(fitScale);
          modClone.updateMatrixWorld(true);
          const nb = new THREE.Box3().setFromObject(modClone);
          const nc = nb.getCenter(new THREE.Vector3());
          modClone.position.set(
            (-mSize.x * 0.2 + sIdx * mSize.x * 0.18) - nc.x,
            -nc.y,
            (isRearBay ? modelBounds.min.z : modelBounds.max.z) - nc.z
          );
        }

        modClone.traverse(o => {
          if (o.isMesh) {
            o.userData.installedSlotIndex = sIdx;
            o.userData.installedModuleKey = slot.module;
            o.userData.node = node;
            if (interactiveObjects) interactiveObjects.push(o);
          }
        });
        deviceRoot.add(modClone);
      }
    }

    mountPhysical3DViewport(faceplateEl, node, app, modulesContainer) {
      if (!faceplateEl || !node) return;
      if (faceplateEl._jaspePhys3dCleanup) {
        faceplateEl._jaspePhys3dCleanup();
        faceplateEl._jaspePhys3dCleanup = null;
      }

      const file = this.resolveGlbForNode(node);
      const isRouter = (node.category === 'routers') || ((node.type || '').toLowerCase().includes('router'));
      // Routers have their ports/EHWIC bays/power switch on the rear side of the GLB
      if (!faceplateEl._viewState) {
        faceplateEl._viewState = { isRearView: isRouter, zoomLevel: 1.0, panX: 0, panY: 0 };
      }
      let isRearView = Boolean(faceplateEl._viewState.isRearView);
      let zoomLevel = faceplateEl._viewState.zoomLevel || 1.0;
      let panX = faceplateEl._viewState.panX || 0;
      let panY = faceplateEl._viewState.panY || 0;

      faceplateEl.style.width = '100%';
      faceplateEl.innerHTML = `
        <div class="phys3d-stage" style="position:relative;width:100%;height:340px;border-radius:8px;overflow:hidden;border:1px solid var(--blender-border,#334155);background:radial-gradient(circle at 50% 35%, var(--blender-dark-700,#1e293b) 0%, var(--blender-dark-900,#0b101b) 100%);display:flex;flex-direction:column;">
          <div class="phys3d-canvas-host" style="flex:1;position:relative;width:100%;height:100%;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;"></div>

          <!-- Flip Front/Rear Button (adapts to Light & Dark themes, matches app SVG palette) -->
          <button type="button" class="phys3d-flip-btn" title="Voltear vista Frontal / Trasera" style="position:absolute;top:10px;right:10px;z-index:15;display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:6px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:11px;font-weight:700;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.25);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>
            </svg>
            <span class="phys3d-flip-label">${isRearView ? 'Ver Parte Frontal' : 'Ver Parte Trasera'}</span>
          </button>

          <!-- Top-left Zoom Indicator -->
          <div class="phys3d-zoom-pill" style="position:absolute;top:10px;left:10px;z-index:15;padding:4px 9px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,rgba(15,23,42,0.85));color:var(--text-secondary,#cbd5e1);font-size:10.5px;font-family:monospace;">
            Zoom: ${Math.round(zoomLevel * 100)}%
          </div>

          <!-- Hover Raycast Hint -->
          <div class="phys3d-hover-hint" style="position:absolute;bottom:10px;left:10px;z-index:15;padding:4px 9px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-850,rgba(15,23,42,0.88));color:var(--text-primary,#f8fafc);font-size:10.5px;pointer-events:none;opacity:0;transition:opacity 0.12s;"></div>
        </div>
      `;

      const canvasHost = faceplateEl.querySelector('.phys3d-canvas-host');
      const flipBtn = faceplateEl.querySelector('.phys3d-flip-btn');
      const flipLbl = faceplateEl.querySelector('.phys3d-flip-label');
      const zoomPill = faceplateEl.querySelector('.phys3d-zoom-pill');
      const hoverHint = faceplateEl.querySelector('.phys3d-hover-hint');

      let animId = null;
      let renderer = null;
      let resizeObs = null;

      const init3D = () => {
        const THREE = window.THREE;
        if (!THREE || !canvasHost.isConnected) return;

        const w = canvasHost.clientWidth || 620;
        const h = canvasHost.clientHeight || 340;
        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(30, w / h, 0.05, 50);
        const baseZ = 2.35;
        camera.position.set(panX, 0.08 + panY, baseZ / zoomLevel);
        camera.lookAt(panX, panY, 0);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);
        canvasHost.innerHTML = '';
        canvasHost.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xffffff, 1.55));
        scene.add(new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.0));
        const d1 = new THREE.DirectionalLight(0xffffff, 2.0);
        d1.position.set(3, 5, 5);
        scene.add(d1);
        const d2 = new THREE.DirectionalLight(0x93c5fd, 1.0);
        d2.position.set(-3, 2, -4);
        scene.add(d2);

        const pivot = new THREE.Group();
        pivot.rotation.y = isRearView ? Math.PI : 0;
        scene.add(pivot);

        let targetRotY = pivot.rotation.y;
        let flipAnimStart = 0;
        let isFlipping = false;
        const interactiveObjects = [];
        const powerBoxes = [];
        const deviceRoot = new THREE.Group();
        let selectedSlotForKey = null;
        let modelRef = null;
        let modelBounds = null;

        this.getGlbAsync(file).then(async (gltfScene) => {
          if (!gltfScene || !canvasHost.isConnected) return;
          const model = gltfScene.clone(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 1.95 / maxDim;
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
          model.updateMatrixWorld(true);

          // Measure everything inside UNROTATED deviceRoot BEFORE attaching to rotated pivot
          deviceRoot.add(model);
          deviceRoot.updateMatrixWorld(true);
          modelRef = model;
          modelBounds = new THREE.Box3().setFromObject(deviceRoot);

          const nodeTypeLower = String(node.type || '').toLowerCase();
          const isPC = nodeTypeLower === 'pc' || nodeTypeLower.includes('desktop') || file === 'PC.glb';
          const isLaptop = nodeTypeLower.includes('laptop') || file === 'LAPTOP.glb';
          const isSimpleBtnDev = isPC || isLaptop || nodeTypeLower.includes('phone') || nodeTypeLower.includes('tablet') || nodeTypeLower.includes('tv') || nodeTypeLower.includes('iot');

          const rockerPivots = [];
          const rockerMeshes = [];
          const simpleBtnMeshes = [];
          const slotBoxes = [];
          faceplateEl._rockerPivots = rockerPivots;
          const applyPowerSwitchState = () => {
            const isOn = Boolean(node.powerOn) || node.bootState === 'booting';
            // 1. Rocker switches (Routers, Switches, Servers, etc.): smoothly tilt up/down matching I (ON) / O (OFF)
            rockerPivots.forEach(pp => {
              const dirSign = pp.userData.isRearSide ? 1 : -1;
              pp.userData.targetRotX = (isOn ? 0.48 : -0.48) * dirSign;
              if (!pp.userData._initialized) {
                pp.rotation.x = pp.userData.targetRotX;
                pp.userData._initialized = true;
              }
            });
            rockerMeshes.forEach(pm => {
              if (pm.material) {
                if (pm.material.color) pm.material.color.setHex(isOn ? 0xef4444 : 0x7f1d1d);
                if (pm.material.emissive) {
                  pm.material.emissive.setHex(isOn ? 0xdc2626 : 0x2a0606);
                  pm.material.emissiveIntensity = isOn ? 0.72 : 0.08;
                }
              }
            });
            // 2. Simple/circular power buttons (PC, Laptop, etc.): Blue when ON, Red when OFF
            simpleBtnMeshes.forEach(bm => {
              if (bm.material) {
                if (bm.material.color) bm.material.color.setHex(isOn ? 0x2563eb : 0xdc2626);
                if (bm.material.emissive) {
                  bm.material.emissive.setHex(isOn ? 0x3b82f6 : 0xef4444);
                  bm.material.emissiveIntensity = isOn ? 0.85 : 0.65;
                }
              }
            });
          };

          const rawRockerNodes = [];
          const seenRockerSet = new Set();
          deviceRoot.traverse(o => {
            const nm = o.name || '';
            // On PC: hide ALL rear PSU switch meshes/groups (including GLTFLoader-sanitized Power_Switch001)
            if (isPC && /^Power_Switch/i.test(nm)) {
              o.visible = false;
              return;
            }
            // Capture multi-primitive Power_Switch Group as a single rocker unit (Routers/Switches)
            if (!isSimpleBtnDev && /^Power_Switch$/i.test(nm) && !seenRockerSet.has(o)) {
              seenRockerSet.add(o);
              rawRockerNodes.push(o);
            }
            if (!o.isMesh) return;
            interactiveObjects.push(o);

            if (isSimpleBtnDev) {
              if (/^(Power_Ring|Power_LED|Power_Switch|Power_Button)/i.test(nm)) {
                if (o.material) o.material = o.material.clone();
                simpleBtnMeshes.push(o);
                const pb = new THREE.Box3().setFromObject(o).expandByScalar(0.032);
                powerBoxes.push(pb);
              }
            } else {
              if (/^Power_Switch(_\d+)?$/i.test(nm)) {
                if (o.material) {
                  o.material = o.material.clone();
                  // Only tint the red rocker body mesh (avoid tinting white I/O symbol markings)
                  const c = o.material.color;
                  if (!c || (c.r > c.g * 1.3 && c.r > c.b * 1.3)) {
                    rockerMeshes.push(o);
                  }
                }
                // Fallback if Power_Switch was a standalone mesh whose parent wasn't named Power_Switch
                if (!seenRockerSet.has(o) && !seenRockerSet.has(o.parent)) {
                  seenRockerSet.add(o);
                  rawRockerNodes.push(o);
                }
              }
              if (/^(Power_Switch|Power_Switch_Bezel|Power_Ring)/i.test(nm)) {
                const pb = new THREE.Box3().setFromObject(o).expandByScalar(0.024);
                powerBoxes.push(pb);
              }
            }

            // Collect expanded hit boxes for ALL expansion bays (EHWIC, SFP_EXP, PCIe_Cover) so clicking anywhere in the bay works
            const mEhwic = nm.match(/^EHWIC_(\d+)_Back$/i);
            const mSfp = nm.match(/^SFP_EXP_(\d+)_Back$/i);
            const mPcie = nm.match(/^PCIe_Cover_(\d+)$/i);
            if (mEhwic || mSfp || mPcie) {
              const sIdx = mEhwic ? parseInt(mEhwic[1], 10) : (mSfp ? parseInt(mSfp[1], 10) - 1 : parseInt(mPcie[1], 10));
              const sb = new THREE.Box3().setFromObject(o).expandByScalar(0.014);
              slotBoxes.push({ sIdx, box: sb });
            }
          });
          // Reparent each rocker Power_Switch node (Group or Mesh) into a centered local pivot so rocking rotates strictly in place
          rawRockerNodes.forEach(o => {
            if (!o.parent) return;
            deviceRoot.updateMatrixWorld(true);
            const worldCenter = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
            const localCenter = o.parent.worldToLocal(worldCenter.clone());
            const rockerPivot = new THREE.Group();
            rockerPivot.name = 'Power_Switch_RockerPivot';
            rockerPivot.position.copy(localCenter);
            rockerPivot.userData.isRearSide = (worldCenter.z < 0);
            o.parent.add(rockerPivot);
            rockerPivot.updateMatrixWorld(true);
            rockerPivot.attach(o);
            rockerPivots.push(rockerPivot);
          });
          applyPowerSwitchState();
          faceplateEl._applyPowerSwitchAnim = applyPowerSwitchState;

          await this.attachInstalledModulesToModel(deviceRoot, modelBounds, node, interactiveObjects);
          await this.attachConnectedCablesToModel(deviceRoot, modelBounds, node, app?.engine, 'down', interactiveObjects);
          if (canvasHost.isConnected) {
            pivot.add(deviceRoot);
          }
        });

        const raycaster = new THREE.Raycaster();
        const mouseVec = new THREE.Vector2();

        const findIface = (matcher) => {
          const names = Object.keys(node.interfaces || {});
          return names.find(n => matcher(n.toLowerCase())) || null;
        };

        const classifyHit = (ev) => {
          if (!modelRef || !modelBounds) return null;
          const rect = renderer.domElement.getBoundingClientRect();
          mouseVec.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          mouseVec.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(mouseVec, camera);
          const hits = raycaster.intersectObjects(interactiveObjects, false);
          if (hits.length === 0) return null;

          const hit = hits[0];
          const obj = hit.object;
          const meshName = obj?.name || '';
          const slots = Array.isArray(node.slots) ? node.slots : [];

          const localHitPt = deviceRoot.worldToLocal(hit.point.clone());

          // 0. Connected / Faulted 3D Cable mesh hit
          if (obj?.userData?.cablePortName) {
            return { kind: 'cable', portName: obj.userData.cablePortName, isFaulted: Boolean(obj.userData.isFaultedCable), localHitPt };
          }

          // 1. Installed expansion module mesh hit (highest priority)
          if (typeof obj?.userData?.installedSlotIndex === 'number') {
            const sIdx = obj.userData.installedSlotIndex;
            const slot = slots[sIdx];
            if (slot) return { kind: 'installed_module', slot, slotIdx: sIdx, localHitPt };
          }

          // 2. Exact Power Switch mesh OR expanded Power_Switch bounding box hit
          if (/^(Power_Switch|Power_Switch_Bezel|Power_Ring)/i.test(meshName) || powerBoxes.some(pb => pb.containsPoint(localHitPt))) {
            return { kind: 'power', localHitPt };
          }

          // 3. Exact Expansion Bay mesh hit (EHWIC_0..3, SFP_EXP_1..2, PCIe_Cover_0..2)
          const mEhwic = meshName.match(/^EHWIC_(\d+)/i);
          const mSfp = meshName.match(/^SFP_EXP_(\d+)/i);
          const mPcie = meshName.match(/^PCIe_(?:Cover|Vent)_(\d+)/i);
          if (mEhwic || mSfp || mPcie) {
            const sIdx = mEhwic ? parseInt(mEhwic[1], 10) : (mSfp ? parseInt(mSfp[1], 10) - 1 : parseInt(mPcie[1], 10));
            if (slots[sIdx]) {
              return slots[sIdx].module
                ? { kind: 'installed_module', slot: slots[sIdx], slotIdx: sIdx, localHitPt }
                : { kind: 'slot', slot: slots[sIdx], slotIdx: sIdx, localHitPt };
            }
          }

          // 4. Exact Port mesh hit (ALWAYS checked BEFORE expanded slotBoxes so ports next to bays stay 100% clickable!)
          const mGe = meshName.match(/^GE0_(\d+)/i);
          if (mGe) {
            const p = findIface(n => n.includes(`gigabitethernet0/${mGe[1]}`) || n === `gi0/${mGe[1]}`);
            if (p) return { kind: 'port', portName: p };
          }
          const mUp = meshName.match(/^Uplink_G0_(\d+)/i);
          if (mUp) {
            const p = findIface(n => n.includes(`gigabitethernet0/${mUp[1]}`) || n === `gi0/${mUp[1]}`);
            if (p) return { kind: 'port', portName: p };
          }
          if (/^(Console|CON_)/i.test(meshName)) {
            const p = findIface(n => n.includes('console')) || 'Console0';
            return { kind: 'port', portName: p };
          }
          if (/^AUX_/i.test(meshName)) {
            const p = findIface(n => n.includes('aux')) || 'Aux0';
            return { kind: 'port', portName: p };
          }
          if (/^PortBank_(1_12|13_24)/i.test(meshName)) {
            const isSecond = meshName.includes('13_24');
            const bankObj = interactiveObjects.find(o => o.name === `PortBank_${isSecond ? '13_24' : '1_12'}_Back`) || obj;
            const bb = new THREE.Box3().setFromObject(bankObj);
            const bs = bb.getSize(new THREE.Vector3());
            const lp = hit.point.clone();
            const col = Math.min(5, Math.max(0, Math.floor(((lp.x - bb.min.x) / (bs.x || 1)) * 6)));
            const isBottomRow = lp.y < (bb.min.y + bs.y * 0.5);
            const portNum = (isSecond ? 13 : 1) + col * 2 + (isBottomRow ? 1 : 0);
            const p = findIface(n => n.endsWith(`/${portNum}`)) || `FastEthernet0/${portNum}`;
            return { kind: 'port', portName: p };
          }
          if (/^(MB_LAN|NIC1|NIC2|WRT_LAN|WRT_WAN|GE_A|GE_B|GE_WAN)/i.test(meshName)) {
            const ifaceNames = Object.keys(node.interfaces || {});
            if (meshName.startsWith('NIC2') && ifaceNames[1]) return { kind: 'port', portName: ifaceNames[1] };
            if (ifaceNames[0]) return { kind: 'port', portName: ifaceNames[0] };
          }

          // 5. Fallback expanded expansion-bay hit box (for easy clicking inside empty SFP/EHWIC/PCIe bays)
          const boxSlotHit = slotBoxes.find(sb => sb.box.containsPoint(localHitPt));
          if (boxSlotHit && slots[boxSlotHit.sIdx]) {
            const sIdx = boxSlotHit.sIdx;
            return slots[sIdx].module
              ? { kind: 'installed_module', slot: slots[sIdx], slotIdx: sIdx, localHitPt }
              : { kind: 'slot', slot: slots[sIdx], slotIdx: sIdx, localHitPt };
          }

          return null;
        };

        // Flip Front / Rear (180 deg) with smart pull-back if zoomed in so it never clips
        flipBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          isRearView = !isRearView;
          faceplateEl._viewState.isRearView = isRearView;
          targetRotY = isRearView ? Math.PI : 0;
          if (zoomLevel > 1.35) {
            isFlipping = true;
            flipAnimStart = performance.now();
          }
          if (flipLbl) flipLbl.textContent = isRearView ? 'Ver Parte Frontal' : 'Ver Parte Trasera';
        });

        // Mouse/Pointer Pan (works at any zoom on ALL devices) + Cable Drag-to-Port + Direct click interaction
        let isPanning = false;
        let activePointerId = null;
        let draggingCablePort = null;
        let movedDist = 0;
        let lastMouseX = 0;
        let lastMouseY = 0;

        const onPointerDown = (ev) => {
          if (ev.button !== 0 && ev.button !== 1 && ev.button !== 2) return;
          ev.preventDefault();
          ev.stopPropagation();
          activePointerId = ev.pointerId;
          const hitInfo = ev.button === 0 ? classifyHit(ev) : null;
          if (hitInfo?.kind === 'cable') {
            draggingCablePort = hitInfo.portName;
            movedDist = 0;
            lastMouseX = ev.clientX;
            lastMouseY = ev.clientY;
            canvasHost.style.cursor = 'grabbing';
            return;
          }
          isPanning = true;
          movedDist = 0;
          lastMouseX = ev.clientX;
          lastMouseY = ev.clientY;
          canvasHost.style.cursor = 'grabbing';
        };

        const onPointerMove = (ev) => {
          if (draggingCablePort) {
            movedDist += Math.hypot(ev.clientX - lastMouseX, ev.clientY - lastMouseY);
            lastMouseX = ev.clientX;
            lastMouseY = ev.clientY;
            return;
          }
          if (isPanning) {
            const dx = ev.clientX - lastMouseX;
            const dy = ev.clientY - lastMouseY;
            if (dx === 0 && dy === 0) return;
            movedDist += Math.hypot(dx, dy);
            lastMouseX = ev.clientX;
            lastMouseY = ev.clientY;
            const rect = renderer.domElement.getBoundingClientRect();
            const camZ = baseZ / Math.max(0.85, zoomLevel);
            const visH = 2 * camZ * Math.tan((camera.fov * Math.PI) / 360);
            const visW = visH * (rect.width / Math.max(1, rect.height));
            const speedX = (visW / Math.max(1, rect.width)) * 1.2;
            const speedY = (visH / Math.max(1, rect.height)) * 1.2;
            panX = Math.max(-2.20, Math.min(2.20, panX - dx * speedX));
            panY = Math.max(-1.40, Math.min(1.40, panY + dy * speedY));
            faceplateEl._viewState.panX = panX;
            faceplateEl._viewState.panY = panY;
            camera.position.set(panX, 0.08 + panY, camZ);
            camera.lookAt(panX, panY, 0);
          }
        };

        const onPointerUp = (ev) => {
          if (activePointerId !== null) {
            try { canvasHost.releasePointerCapture(activePointerId); } catch (_) { }
            activePointerId = null;
          }
          if (draggingCablePort && movedDist > 8) {
            const srcPort = draggingCablePort;
            draggingCablePort = null;
            if (canvasHost.isConnected) canvasHost.style.cursor = 'default';
            const dropHit = classifyHit(ev);
            let dstPort = null;
            if (dropHit?.kind === 'port' || dropHit?.kind === 'cable') {
              dstPort = dropHit.portName;
            } else if (dropHit?.kind === 'installed_module') {
              const s = dropHit.slot;
              const sPorts = this._getSlotPorts(node, s, dropHit.slotIdx);
              if (sPorts.length === 1) {
                dstPort = sPorts[0];
              } else if (sPorts.length > 1) {
                // Determine exact port under cursor X inside the module (with rear 180-deg mirroring)
                const sb = new THREE.Box3();
                deviceRoot.traverse(o => {
                  if (o.isMesh && o.userData?.installedSlotIndex === dropHit.slotIdx) {
                    const mb = new THREE.Box3().setFromObject(o);
                    const localMin = deviceRoot.worldToLocal(mb.min.clone());
                    const localMax = deviceRoot.worldToLocal(mb.max.clone());
                    sb.expandByPoint(localMin);
                    sb.expandByPoint(localMax);
                  }
                });
                if (!sb.isEmpty() && dropHit.localHitPt) {
                  const sc = sb.getCenter(new THREE.Vector3());
                  const ss = sb.getSize(new THREE.Vector3());
                  const isRouterDev = (node.category === 'routers') || ((node.type || '').toLowerCase().includes('router'));
                  const isRearMod = isRouterDev ? true : (sc.z < 0);
                  const rawXFrac = Math.max(0, Math.min(1, (dropHit.localHitPt.x - sb.min.x) / (ss.x || 1)));
                  const visualFrac = isRearMod ? (1 - rawXFrac) : rawXFrac;
                  const marginFrac = sPorts.length === 2 ? 0.14 : (sPorts.length >= 4 ? 0.15 : 0.0);
                  const normFrac = Math.max(0, Math.min(0.9999, (visualFrac - marginFrac) / Math.max(0.01, 1 - 2 * marginFrac)));
                  const pIdx = Math.min(sPorts.length - 1, Math.max(0, Math.floor(normFrac * sPorts.length)));
                  dstPort = sPorts[pIdx];
                } else {
                  dstPort = sPorts.find(p => p !== srcPort && !node.interfaces?.[p]?.connectedTo) || sPorts[0];
                }
              }
            }
            if (dstPort && dstPort === srcPort) {
              const links = Array.isArray(app?.engine?.links) ? app.engine.links : Array.from(app?.engine?.links?.values?.() || []);
              const link = links.find(l => (l.srcNodeId === node.id && l.srcPort === srcPort) || (l.dstNodeId === node.id && l.dstPort === srcPort));
              if (link?.isFaulted) {
                app.engine.toggleLinkFault(link.id);
                app.saveUndoSnapshot?.();
                app.renderHardwareFaceplate?.(node, faceplateEl, modulesContainer);
                app.updateDiagnosticsUI?.();
                app.canvasRenderer?.render?.();
                app.physicalRenderer?.render?.();
              }
              return;
            }
            if (dstPort && dstPort !== srcPort) {
              const srcIfc = node.interfaces?.[srcPort];
              const dstIfc = node.interfaces?.[dstPort];
              if (!srcIfc?.connectedTo) return;
              const srcSerial = srcPort.toLowerCase().includes('serial') || srcIfc.type === 'serial';
              const dstSerial = dstPort.toLowerCase().includes('serial') || dstIfc?.type === 'serial';
              const srcConsole = srcPort.toLowerCase().includes('console') || srcPort.toLowerCase().includes('aux');
              const dstConsole = dstPort.toLowerCase().includes('console') || dstPort.toLowerCase().includes('aux');
              if (srcSerial !== dstSerial) {
                app?._showToast?.('⚠️ Cable incompatible: no puedes conectar un cable RJ-45 en un puerto Serial (o viceversa).', 'error');
                return;
              }
              if (srcConsole !== dstConsole) {
                app?._showToast?.('⚠️ Cable incompatible: el puerto de Consola/AUX no es compatible con este enlace.', 'error');
                return;
              }
              if (!dstIfc || dstIfc.connectedTo) {
                app?._showToast?.(`⚠️ El puerto ${dstPort} ya está ocupado o no disponible.`, 'warning');
                return;
              }
              const peer = { ...srcIfc.connectedTo };
              const links = Array.isArray(app?.engine?.links) ? app.engine.links : Array.from(app?.engine?.links?.values?.() || []);
              const link = links.find(l => (l.srcNodeId === node.id && l.srcPort === srcPort) || (l.dstNodeId === node.id && l.dstPort === srcPort));
              app.engine.disconnectLink(node.id, srcPort);
              app.engine.connectPorts(node.id, dstPort, peer.nodeId, peer.portName, link?.cableType || 'straight');
              app.engine.updateLinkStatuses?.();
              app.saveUndoSnapshot?.();
              app._showToast?.(`🔄 Cable movido de ${srcPort} a ${dstPort}.`, 'success');
              app.renderHardwareFaceplate?.(node, faceplateEl, modulesContainer);
              app.updateDiagnosticsUI?.();
              app.canvasRenderer?.render?.();
              app.physicalRenderer?.render?.();
            }
            return;
          }
          draggingCablePort = null;
          isPanning = false;
          if (canvasHost.isConnected) canvasHost.style.cursor = 'grab';
        };

        const onDragStart = (ev) => ev.preventDefault();
        const onContextMenu = (ev) => { if (movedDist > 4) ev.preventDefault(); };
        canvasHost.addEventListener('pointerdown', onPointerDown);
        canvasHost.addEventListener('dragstart', onDragStart);
        canvasHost.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);

        canvasHost.addEventListener('mousemove', (ev) => {
          if (isPanning || !hoverHint) return;
          const hitInfo = classifyHit(ev);
          if (!hitInfo) {
            hoverHint.style.opacity = '0';
            canvasHost.style.cursor = 'grab';
            return;
          }
          canvasHost.style.cursor = 'pointer';
          if (hitInfo.kind === 'power') {
            const st = node.bootState === 'booting' ? 'Encendiendo...' : (node.powerOn ? 'Encendido' : 'Apagado');
            hoverHint.textContent = `⚡ Interruptor (${st}) — Clic para encender/apagar`;
          } else if (hitInfo.kind === 'installed_module') {
            hoverHint.textContent = `🧩 ${hitInfo.slot.name}: ${hitInfo.slot.module} — Clic para puertos, cambiar o eliminar (Supr)`;
          } else if (hitInfo.kind === 'slot') {
            hoverHint.textContent = `🧩 ${hitInfo.slot.name} (Vacía) — Clic o suelta un módulo aquí`;
          } else if (hitInfo.kind === 'cable') {
            hoverHint.textContent = hitInfo.isFaulted
              ? `✂️ Cable desconectado (${hitInfo.portName}) — Clic para "Volver a conectar" o arrastra a un puerto`
              : `🔌 Cable en ${hitInfo.portName} — Clic para opciones o arrastra a otro puerto`;
          } else if (hitInfo.kind === 'port') {
            const ifc = node.interfaces?.[hitInfo.portName];
            hoverHint.textContent = `🔌 ${hitInfo.portName}${ifc?.connectedTo ? ' (Conectado)' : ' (Libre)'} — Clic para opciones`;
          }
          hoverHint.style.opacity = '1';
        });

        canvasHost.addEventListener('mouseleave', () => {
          if (hoverHint) hoverHint.style.opacity = '0';
        });

        const onKeyDown = (ev) => {
          if ((ev.key === 'Delete' || ev.key === 'Backspace') && selectedSlotForKey && canvasHost.isConnected) {
            const tag = (document.activeElement?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;
            ev.preventDefault();
            ev.stopPropagation();
            this._confirmRemoveModule(node, selectedSlotForKey, app, faceplateEl, modulesContainer);
          }
        };
        window.addEventListener('keydown', onKeyDown);

        canvasHost.addEventListener('click', (ev) => {
          if (movedDist > 5) return; // Was a drag-pan, not a click
          const hitInfo = classifyHit(ev);
          if (!hitInfo) {
            selectedSlotForKey = null;
            return;
          }
          if (hitInfo.kind === 'power') {
            app?.toggleNodePower?.(node);
            faceplateEl._applyPowerSwitchAnim?.();
          } else if (hitInfo.kind === 'installed_module') {
            selectedSlotForKey = hitInfo.slot;
            this._openInstalledModuleMenu(ev.clientX, ev.clientY, node, hitInfo.slot, hitInfo.slotIdx, app, faceplateEl, modulesContainer);
          } else if (hitInfo.kind === 'slot') {
            selectedSlotForKey = null;
            this._openSlotModulePicker({ getBoundingClientRect: () => ({ left: ev.clientX, top: ev.clientY }) }, node, hitInfo.slot, app, faceplateEl, modulesContainer);
          } else if (hitInfo.kind === 'cable' || hitInfo.kind === 'port') {
            selectedSlotForKey = null;
            app?.physicalRenderer?.showPortPopover?.(node, hitInfo.portName, ev.clientX, ev.clientY);
          }
        });

        // Drag & Drop module directly onto 3D device
        canvasHost.addEventListener('dragover', (ev) => {
          ev.preventDefault();
        });
        canvasHost.addEventListener('drop', (ev) => {
          ev.preventDefault();
          const modKey = ev.dataTransfer?.getData('text/plain');
          if (!modKey) return;
          const hitInfo = classifyHit(ev);
          const slots = Array.isArray(node.slots) ? node.slots : [];
          const targetSlot = (hitInfo?.kind === 'slot' && !hitInfo.slot.module)
            ? hitInfo.slot
            : slots.find(s => !s.module);
          if (targetSlot) {
            this._installModuleIntoSlot(node, targetSlot, modKey, app, faceplateEl, modulesContainer);
          } else {
            app?._showToast?.('No hay ranuras libres disponibles en este dispositivo.', 'warning');
          }
        });

        // Wheel Zoom-to-cursor (strictly clamped at 170% max so it never clips through the device)
        const onWheel = (e) => {
          e.preventDefault();
          const rect = canvasHost.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          const prevZoom = zoomLevel;
          zoomLevel = Math.max(0.85, Math.min(1.70, zoomLevel - e.deltaY * 0.0018));
          if (zoomLevel <= 0.90) {
            panX = 0;
            panY = 0;
          } else {
            const deltaFactor = (zoomLevel - prevZoom) * 0.32;
            panX = Math.max(-1.60, Math.min(1.60, panX + nx * deltaFactor));
            panY = Math.max(-0.95, Math.min(0.95, panY + ny * deltaFactor));
          }
          faceplateEl._viewState.zoomLevel = zoomLevel;
          faceplateEl._viewState.panX = panX;
          faceplateEl._viewState.panY = panY;
          camera.position.set(panX, 0.08 + panY, baseZ / zoomLevel);
          camera.lookAt(panX, panY, 0);
          if (zoomPill) zoomPill.textContent = `Zoom: ${Math.round(zoomLevel * 100)}%`;
        };
        canvasHost.addEventListener('wheel', onWheel, { passive: false });

        // ResizeObserver so maximizing the window keeps 3D centered and full-width
        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver(() => {
            if (!canvasHost.isConnected || !renderer) return;
            const nw = canvasHost.clientWidth || 620;
            const nh = canvasHost.clientHeight || 340;
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh);
          });
          resizeObs.observe(canvasHost);
        }

        const animate = () => {
          if (!canvasHost.isConnected) {
            try { renderer?.forceContextLoss?.(); } catch (_) { }
            try { renderer?.dispose?.(); } catch (_) { }
            renderer = null;
            return;
          }
          animId = requestAnimationFrame(animate);
          pivot.rotation.y += (targetRotY - pivot.rotation.y) * 0.18;
          if (Array.isArray(faceplateEl._rockerPivots)) {
            faceplateEl._rockerPivots.forEach(pp => {
              if (typeof pp.userData?.targetRotX === 'number') {
                pp.rotation.x += (pp.userData.targetRotX - pp.rotation.x) * 0.25;
              }
            });
          }
          if (isFlipping) {
            const rotDiff = Math.abs(targetRotY - pivot.rotation.y);
            const pullFactor = Math.min(1, rotDiff / (Math.PI * 0.5));
            const effectiveZoom = zoomLevel - (zoomLevel - 1.15) * pullFactor;
            camera.position.set(panX, 0.08 + panY, baseZ / Math.max(0.85, effectiveZoom));
            camera.lookAt(panX, panY, 0);
            if (rotDiff < 0.02) {
              isFlipping = false;
              camera.position.set(panX, 0.08 + panY, baseZ / zoomLevel);
              camera.lookAt(panX, panY, 0);
            }
          } else {
            camera.position.set(panX, 0.08 + panY, baseZ / Math.max(0.85, zoomLevel));
            camera.lookAt(panX, panY, 0);
          }
          renderer.render(scene, camera);
        };
        animate();

        faceplateEl._jaspePhys3dCleanup = () => {
          if (animId) cancelAnimationFrame(animId);
          canvasHost.removeEventListener('wheel', onWheel);
          canvasHost.removeEventListener('pointerdown', onPointerDown);
          canvasHost.removeEventListener('dragstart', onDragStart);
          canvasHost.removeEventListener('contextmenu', onContextMenu);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          resizeObs?.disconnect?.();
          try { renderer?.forceContextLoss?.(); } catch (_) { }
          try { renderer?.dispose?.(); } catch (_) { }
          renderer = null;
        };
      };

      if (window.THREE) init3D();
      else window.addEventListener('three-ready', init3D, { once: true });

      if (modulesContainer) {
        this._renderDraggableModuleCards(modulesContainer, node, app, faceplateEl);
      }
    }

    _installModuleIntoSlot(node, slot, modKey, app, faceplateEl, modulesContainer) {
      if (node.powerOn || node.bootState === 'booting') {
        app?._showToast?.('⚠️ Apaga el equipo antes de instalar un módulo de expansión.', 'warning');
        return;
      }
      const compat = this._getCompatibleModulesForNode(node, slot);
      if (!compat.includes(modKey)) {
        app?._showToast?.(`⚠️ El módulo ${modKey} no es compatible con ${node.name}.`, 'warning');
        return;
      }
      const specs = window.CISCO_MODULES || (typeof CISCO_MODULES !== 'undefined' ? CISCO_MODULES : {});
      const modSpec = specs[modKey];
      // Remove previous slot ports if replacing
      if (Array.isArray(slot._addedPorts)) {
        slot._addedPorts.forEach(p => { if (node.interfaces?.[p]) delete node.interfaces[p]; });
      }
      slot.module = modKey;
      slot._addedPorts = [];
      if (!Array.isArray(node.installedModules)) node.installedModules = [];
      if (!node.installedModules.includes(modKey)) node.installedModules.push(modKey);

      if (modSpec && Array.isArray(modSpec.ports)) {
        const slotIdx = Math.max(0, (node.slots || []).indexOf(slot));
        modSpec.ports.forEach((pDef, pIdx) => {
          const rawName = typeof pDef === 'string' ? pDef : (pDef.name || '');
          let pName = rawName;
          if (/^Serial\d+\/\d+\/\d+$/i.test(rawName)) {
            pName = `Serial0/${slotIdx}/${pIdx}`;
          } else if (/^FastEthernet\d+\/\d+\/\d+$/i.test(rawName)) {
            pName = `FastEthernet0/${slotIdx}/${pIdx}`;
          } else if (/^GigabitEthernet\d+\/\d+\/\d+$/i.test(rawName)) {
            pName = `GigabitEthernet0/${slotIdx}/${pIdx}`;
          } else if (!pName) {
            pName = `Port0/${slotIdx}/${pIdx}`;
          }
          const pType = (typeof pDef === 'object' && pDef.type)
            ? pDef.type
            : (pName.toLowerCase().includes('serial') ? 'serial' : (modSpec.category || 'ethernet'));
          if (!node.interfaces[pName]) {
            node.interfaces[pName] = {
              name: pName,
              type: pType,
              ip: '',
              mask: '',
              subnet: '',
              gateway: '',
              status: 'UP',
              connectedTo: null,
              vlan: 1,
              vlanId: 1
            };
            slot._addedPorts.push(pName);
          }
        });
        slot.interfaces = slot._addedPorts.slice();
      }
      app?._showToast?.(`🧩 Módulo ${modKey} instalado en ${slot.name} de ${node.name}.`, 'success');
      app?.renderHardwareFaceplate?.(node, faceplateEl, modulesContainer);
      app?.physicalRenderer?.render?.();
    }

    _confirmRemoveModule(node, slot, app, faceplateEl, modulesContainer) {
      if (node.powerOn || node.bootState === 'booting') {
        app?._showToast?.('⚠️ Apaga el equipo antes de retirar un módulo.', 'warning');
        return;
      }
      document.getElementById('jaspe-confirm-mod-del')?.remove();
      const ov = document.createElement('div');
      ov.id = 'jaspe-confirm-mod-del';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.65);backdrop-filter:blur(4px);z-index:9999999;display:flex;align-items:center;justify-content:center;';
      ov.innerHTML = `
        <div style="width:min(380px,90vw);background:var(--blender-dark-850,#181d24);border:1px solid var(--blender-border,#334155);border-top:3px solid #ef4444;border-radius:8px;padding:16px 18px;box-shadow:0 16px 40px rgba(0,0,0,0.55);color:var(--text-primary,#f8fafc);font-family:Inter,sans-serif;">
          <strong style="font-size:13.5px;display:block;margin-bottom:8px">⚠️ Eliminar Módulo de Expansión</strong>
          <p style="margin:0 0 14px 0;font-size:12px;color:var(--text-secondary,#cbd5e1)">¿Seguro que desea eliminar el módulo <strong>${slot.module}</strong> de <strong>${slot.name}</strong>?</p>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" id="jmd-cancel" style="padding:6px 12px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:11.5px;cursor:pointer">Cancelar</button>
            <button type="button" id="jmd-ok" style="padding:6px 12px;border-radius:5px;border:none;background:#dc2626;color:#ffffff;font-size:11.5px;font-weight:700;cursor:pointer">Aceptar</button>
          </div>
        </div>
      `;
      ov.querySelector('#jmd-cancel')?.addEventListener('click', () => ov.remove());
      ov.querySelector('#jmd-ok')?.addEventListener('click', () => {
        ov.remove();
        this._removeModuleFromSlot(node, slot, app, faceplateEl, modulesContainer);
      });
      ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
    }

    _removeModuleFromSlot(node, slot, app, faceplateEl, modulesContainer) {
      if (node.powerOn || node.bootState === 'booting') {
        app?._showToast?.('⚠️ Apaga el equipo antes de retirar un módulo.', 'warning');
        return;
      }
      const oldMod = slot.module;
      const slotIdx = Math.max(0, (node.slots || []).indexOf(slot));
      const portsToRemove = new Set([
        ...(Array.isArray(slot._addedPorts) ? slot._addedPorts : []),
        ...(Array.isArray(slot.interfaces) ? slot.interfaces : [])
      ]);
      // Also match any interface indexed to this slot (e.g., from templates)
      Object.keys(node.interfaces || {}).forEach(pName => {
        if (pName.includes(`0/${slotIdx}/`)) portsToRemove.add(pName);
      });

      portsToRemove.forEach(p => {
        if (node.interfaces?.[p]?.connectedTo) {
          app?.engine?.disconnectLink?.(node.id, p);
        }
        if (node.interfaces?.[p]) delete node.interfaces[p];
      });
      slot._addedPorts = [];
      slot.interfaces = [];
      slot.module = null;
      slot.moduleName = null;
      if (Array.isArray(node.installedModules)) {
        const idx = node.installedModules.indexOf(oldMod);
        if (idx >= 0) node.installedModules.splice(idx, 1);
      }
      app?.engine?.updateLinkStatuses?.();
      app?._showToast?.(`Módulo ${oldMod} retirado de ${slot.name}.`, 'info');
      app?.renderHardwareFaceplate?.(node, faceplateEl, modulesContainer);
      app?.updateDiagnosticsUI?.();
      app?.canvasRenderer?.render?.();
      app?.physicalRenderer?.render?.();
    }

    _openInstalledModuleMenu(x, y, node, slot, slotIdx, app, faceplateEl, modulesContainer) {
      document.getElementById('phys3d-slot-picker')?.remove();
      const pop = document.createElement('div');
      pop.id = 'phys3d-slot-picker';
      pop.style.cssText = `position:fixed;left:${Math.min(window.innerWidth - 260, x)}px;top:${Math.min(window.innerHeight - 230, Math.max(12, y))}px;width:240px;z-index:999999;background:var(--blender-dark-850,#0f172a);border:1px solid var(--blender-orange,#ea7600);border-radius:6px;padding:8px;box-shadow:0 10px 28px rgba(0,0,0,0.5);display:flex;flex-direction:column;gap:5px;`;
      pop.innerHTML = `<div style="font-size:10.5px;font-weight:700;color:var(--blender-orange,#ea7600)">🧩 ${slot.name}: ${slot.module}</div>`;

      // List ports belonging ONLY to this installed module (never mix unrelated on-board ports)
      const modPorts = this._getSlotPorts(node, slot, slotIdx);
      modPorts.forEach(pName => {
        const ifc = node.interfaces?.[pName];
        if (!ifc) return;
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.style.cssText = 'text-align:left;padding:5px 8px;border-radius:4px;border:1px solid var(--blender-border,#334155);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:10.5px;font-family:monospace;cursor:pointer;';
        pBtn.textContent = `🔌 ${pName} ${ifc.connectedTo ? '(Conectado)' : '(Libre)'}`;
        pBtn.addEventListener('click', () => {
          pop.remove();
          app?.physicalRenderer?.showPortPopover?.(node, pName, x, y);
        });
        pop.appendChild(pBtn);
      });

      const changeBtn = document.createElement('button');
      changeBtn.type = 'button';
      changeBtn.style.cssText = 'text-align:left;padding:5px 8px;border-radius:4px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:10.5px;cursor:pointer;';
      changeBtn.textContent = '🔄 Cambiar módulo';
      changeBtn.addEventListener('click', () => {
        pop.remove();
        this._openSlotModulePicker({ getBoundingClientRect: () => ({ left: x, top: y }) }, node, slot, app, faceplateEl, modulesContainer);
      });
      pop.appendChild(changeBtn);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.style.cssText = 'text-align:left;padding:5px 8px;border-radius:4px;border:none;background:#dc2626;color:#ffffff;font-size:10.5px;font-weight:700;cursor:pointer;';
      delBtn.textContent = '🗑️ Eliminar módulo (Supr)';
      delBtn.addEventListener('click', () => {
        pop.remove();
        this._confirmRemoveModule(node, slot, app, faceplateEl, modulesContainer);
      });
      pop.appendChild(delBtn);

      const closeHandler = (ev) => {
        if (!pop.contains(ev.target)) {
          pop.remove();
          document.removeEventListener('mousedown', closeHandler);
        }
      };
      setTimeout(() => document.addEventListener('mousedown', closeHandler), 10);
      document.body.appendChild(pop);
    }

    _openSlotModulePicker(anchorEl, node, slot, app, faceplateEl, modulesContainer) {
      document.getElementById('phys3d-slot-picker')?.remove();
      const specs = window.CISCO_MODULES || (typeof CISCO_MODULES !== 'undefined' ? CISCO_MODULES : {});
      const allowed = this._getCompatibleModulesForNode(node, slot);
      const pop = document.createElement('div');
      pop.id = 'phys3d-slot-picker';
      const rect = anchorEl.getBoundingClientRect();
      pop.style.cssText = `position:fixed;left:${Math.min(window.innerWidth - 260, rect.left)}px;top:${Math.max(12, Math.min(window.innerHeight - 230, rect.top))}px;width:245px;max-height:220px;overflow-y:auto;z-index:999999;background:var(--blender-dark-850,#0f172a);border:1px solid var(--blender-orange,#ea7600);border-radius:6px;padding:8px;box-shadow:0 10px 28px rgba(0,0,0,0.5);display:flex;flex-direction:column;gap:5px;`;
      pop.innerHTML = `<div style="font-size:10.5px;font-weight:700;color:var(--blender-orange,#ea7600);margin-bottom:2px">Instalar en ${slot.name}</div>`;
      allowed.forEach(mKey => {
        const m = specs[mKey];
        if (!m) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'text-align:left;padding:5px 8px;border-radius:4px;border:1px solid var(--blender-border,#334155);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:10.5px;cursor:pointer;';
        btn.innerHTML = `<strong>${m.key || mKey}</strong><div style="font-size:9.5px;color:var(--text-secondary,#94a3b8)">${m.name || ''}</div>`;
        btn.addEventListener('click', () => {
          pop.remove();
          this._installModuleIntoSlot(node, slot, mKey, app, faceplateEl, modulesContainer);
        });
        pop.appendChild(btn);
      });
      const closeHandler = (ev) => {
        if (!pop.contains(ev.target)) {
          pop.remove();
          document.removeEventListener('mousedown', closeHandler);
        }
      };
      setTimeout(() => document.addEventListener('mousedown', closeHandler), 10);
      document.body.appendChild(pop);
    }

    _renderDraggableModuleCards(container, node, app, faceplateEl) {
      const specs = window.CISCO_MODULES || (typeof CISCO_MODULES !== 'undefined' ? CISCO_MODULES : {});
      const modKeys = this._getCompatibleModulesForNode(node);

      container.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:var(--text-secondary,#94a3b8);margin-bottom:6px;width:100%">
          🧩 Módulos Compatibles (Arrastra hacia una ranura libre o haz clic en la bahía del dispositivo):
        </div>
        <div class="phys3d-mod-cards" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:8px;width:100%"></div>
      `;
      const grid = container.querySelector('.phys3d-mod-cards');
      modKeys.forEach(mKey => {
        const m = specs[mKey];
        if (!m) return;
        const snap = this.getModuleFrontSnapshot(mKey);
        const card = document.createElement('div');
        card.draggable = true;
        card.style.cssText = 'display:flex;flex-direction:column;gap:4px;padding:7px;border-radius:6px;border:1px solid var(--blender-border,#334155);background:var(--blender-dark-800,#1e293b);cursor:grab;user-select:none;';
        card.innerHTML = `
          <div style="height:48px;border-radius:4px;background:var(--blender-dark-900,#0b101b);display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid var(--blender-border,#334155)">
            ${snap ? `<img src="${snap}" alt="${mKey}" style="max-width:100%;max-height:100%;object-fit:contain">` : `<span style="font-size:10px;font-family:monospace;color:#ea7600">${mKey}</span>`}
          </div>
          <div style="font-size:11px;font-weight:700;color:var(--text-primary,#f8fafc)">${mKey}</div>
          <div style="font-size:9.5px;color:var(--text-secondary,#94a3b8);line-height:1.25">${m.name || ''}</div>
        `;
        card.addEventListener('dragstart', (ev) => {
          ev.dataTransfer?.setData('text/plain', mKey);
        });
        grid.appendChild(card);
      });
    }
  }

  window.Model3DManager = new Model3DManager();
  // Begin instant background preload as soon as the app loads
  window.Model3DManager.preloadAllInBackground();
})(window);
