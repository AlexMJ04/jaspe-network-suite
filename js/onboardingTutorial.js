/**
 * ============================================================================
 * JASPE NETWORK SUITE — INTERACTIVE ONBOARDING & GUIDED PRACTICE
 * Selective Glow Spotlight (No Blackout) | Hands-On Network Construction
 * Diagnostic Knowledge Checklist & Rank Assignment (Cero logos ajenos)
 * ============================================================================
 */

(function (window) {
  'use strict';

  class OnboardingTutorial {
    constructor() {
      this.currentStep = 0;
      this.isActive = false;
      this.practiceState = {
        routerAdded: false,
        switchAdded: false,
        pcAdded: false,
        cablesConnected: false,
        ipConfigured: false,
        pingVerified: false
      };

      this.initDom();
    }

    initDom() {
      let root = document.getElementById('spotlight-root');
      if (!root) {
        root = document.createElement('div');
        root.id = 'spotlight-root';
        root.innerHTML = `
          <div class="spotlight-backdrop" id="spotlight-backdrop"></div>
          <div class="spotlight-halo" id="spotlight-halo"></div>
          <div class="spotlight-hud-card" id="spotlight-hud-card">
            <span class="spotlight-hud-badge" id="spotlight-hud-badge">GUÍA DIDÁCTICA</span>
            <h4 class="spotlight-hud-title" id="spotlight-hud-title">Título del Paso</h4>
            <p class="spotlight-hud-text" id="spotlight-hud-text">Descripción...</p>
            <div class="spotlight-hud-actions" style="display:flex;justify-content:space-between;align-items:center;width:100%">
              <button class="spotlight-hud-btn-skip" id="spotlight-btn-skip">Omitir Tutorial</button>
              <div style="display:flex;gap:8px">
                <button class="spotlight-hud-btn-skip" id="spotlight-btn-prev" style="display:none;background:#262626;color:#e5e5e5;border:1px solid #404040">Anterior</button>
                <button class="spotlight-hud-btn-next" id="spotlight-btn-next">Siguiente</button>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(root);
      }

      this.bindControls();
    }

    bindControls() {
      const btnSkip = document.getElementById('spotlight-btn-skip');
      if (btnSkip) btnSkip.onclick = () => this.stop();

      const btnNext = document.getElementById('spotlight-btn-next');
      if (btnNext) btnNext.onclick = () => this.nextStep();

      const btnPrev = document.getElementById('spotlight-btn-prev');
      if (btnPrev) btnPrev.onclick = () => this.prevStep();
    }

    prevStep() {
      if (this.currentStep > 1) {
        this.currentStep--;
        this.executeTourStep(this.currentStep);
      }
    }

    start() {
      const isMasterStation = localStorage.getItem('jaspe_lan_is_master_station') === 'true';
      const currentUser = window.authManager?.getCurrentUser();
      if (isMasterStation || currentUser?.role === 'docente' || currentUser?.isMaster) {
        console.log('[OnboardingTutorial] Guía didáctica omitida automáticamente en equipo Máster docente.');
        return;
      }
      this.showWelcomeLevelDialog();
    }

    /* ------------------------------------------------------------------------
       STEP 0: WELCOME & EXPERIENCE PROMPT
       ------------------------------------------------------------------------ */
    showWelcomeLevelDialog() {
      let modal = document.getElementById('modal-onboarding-welcome');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-onboarding-welcome';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:480px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              Bienvenido al Simulador
            </h3>
            <button class="suite-modal-close" id="btn-close-welcome-tour">×</button>
          </div>

          <div class="suite-modal-body" style="text-align:center;padding:24px 20px">
            <div style="width:48px;height:48px;border-radius:12px;background:rgba(234,118,0,0.15);border:1px solid var(--blender-orange);color:#ff9d33;display:flex;align-items:center;justify-content:center;margin:0 auto 12px">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            </div>
            <h3 style="font-size:16px;color:#ffffff;margin:0 0 8px 0">¿Tienes experiencia previa utilizando simuladores de redes?</h3>
            <p style="font-size:12.5px;color:#999999;line-height:1.45;margin:0 0 20px 0">
              Personalizaremos el tour y las herramientas según tu nivel técnico de telecomunicaciones.
            </p>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <button class="hub-action-card" id="btn-choice-novice" style="align-items:center;text-align:center;padding:16px">
                <span style="font-size:13px;font-weight:700;color:#ffffff">No, soy principiante</span>
                <span style="font-size:10.5px;color:#888888;margin-top:4px">Tour visual guiado y práctica paso a paso</span>
              </button>
              <button class="hub-action-card card-primary" id="btn-choice-experienced" style="align-items:center;text-align:center;padding:16px">
                <span style="font-size:13px;font-weight:700;color:#ffaa55">Sí, tengo experiencia</span>
                <span style="font-size:10.5px;color:#888888;margin-top:4px">Evaluación rápida y asignación de rango</span>
              </button>
            </div>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-welcome-tour').onclick = close;

      modal.querySelector('#btn-choice-novice').onclick = () => {
        close();
        this.startNoviceTour();
      };

      modal.querySelector('#btn-choice-experienced').onclick = () => {
        close();
        this.showExperiencedChecklist();
      };
    }

    /* ------------------------------------------------------------------------
       PATH A: NOVICE TOUR (SELECTIVE GLOW SPOTLIGHT)
       ------------------------------------------------------------------------ */
    startInteractiveTour() {
      this.startNoviceTour();
    }

    startNoviceTour() {
      if (window.homeHub) window.homeHub.hide();
      this.isActive = true;
      this.currentStep = 1;
      const root = document.getElementById('spotlight-root');
      if (root) root.classList.add('active');

      this.executeTourStep(this.currentStep);
    }

    executeTourStep(step) {
      const halo = document.getElementById('spotlight-halo');
      const hud = document.getElementById('spotlight-hud-card');
      const badge = document.getElementById('spotlight-hud-badge');
      const title = document.getElementById('spotlight-hud-title');
      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');
      const btnPrev = document.getElementById('spotlight-btn-prev');

      if (!halo || !hud) return;
      if (btnPrev) btnPrev.style.display = (step > 1) ? 'inline-block' : 'none';

      const totalSteps = 13;

      if (step === 1) {
        // Step 1: Selector exclusivo 2D / 3D
        const target = document.getElementById('dimension-toggle-group') || document.getElementById('btn-dimension-2d');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 1 DE ' + totalSteps + ' — DIMENSIONES';
        title.innerText = 'Selector Exclusivo: Topología 2D y Vista 3D';
        text.innerText = 'Alterna directamente aquí entre la vista 2D (diagrama lógico de red) y la vista 3D interactiva con modelos físicos realistas de routers, switches y gabinetes.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 2) {
        // Step 2: Vista Lógica vs Racks 19"
        const target = document.getElementById('view-toggle-group') || document.getElementById('btn-view-logical');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 2 DE ' + totalSteps + ' — VISTA FÍSICA';
        title.innerText = 'Modo Lógica y Montaje en Racks de 19"';
        text.innerText = 'Cambia entre el diagrama lógico de conexiones y la vista física de racks de 19 pulgadas para organizar tus equipos, patch panels y cableado estructurado como en un cuarto de telecomunicaciones real.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 3) {
        // Step 3: Dock Modular de Hardware
        const target = document.getElementById('pt-device-dock') || document.getElementById('bottom-dock-container');
        this.positionHalo(target, halo, hud, 'top');
        badge.innerText = 'HERRAMIENTA 3 DE ' + totalSteps + ' — HARDWARE Y CABLEADO';
        title.innerText = 'Catálogo de Equipos Cisco, Wi-Fi, IoT y Conexiones';
        text.innerText = 'Selecciona categorías como Routers, Switches, Hosts, Inalámbricos, IoT/Domótica, Seguridad/WAN, Canalización y Conexiones para arrastrar equipos al lienzo y enlazarlos con cobre, fibra o serial.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 4) {
        // Step 4: Wireshark
        const target = document.getElementById('ws-tab-wireshark');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 4 DE ' + totalSteps + ' — TELEMETRÍA Y CAPTURA';
        title.innerText = 'Analizador de Protocolos Wireshark en Vivo';
        text.innerText = 'Captura e inspecciona en tiempo real cada paquete que viaja por tu red: cabeceras Ethernet, ARP, ICMP, DHCP, DNS y TCP/IP decodificadas por capas del Modelo OSI.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 5) {
        // Step 5: Prácticas y Retos
        const target = document.getElementById('ws-tab-labs');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 5 DE ' + totalSteps + ' — LABORATORIO DIDÁCTICO';
        title.innerText = 'Prácticas Guiadas Oficiales (7 Niveles)';
        text.innerText = 'Accede a laboratorios paso a paso desde nivel principiante hasta avanzado (VLANs, OSPF, NAT, BGP). Incluye instrucciones claras, comandos Cisco IOS y validación automática de tu topología.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 6) {
        // Step 6: Calculadora Subredes VLSM
        const target = document.getElementById('ws-tab-subnet');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 6 DE ' + totalSteps + ' — INGENIERÍA IP';
        title.innerText = 'Calculadora y Diseñador de Subredes VLSM';
        text.innerText = 'Calcula al instante subredes IPv4 e IPv6, máscaras de longitud variable, rangos de hosts útiles, puerta de enlace y direcciones de broadcast para planificar redes sin desperdiciar direcciones.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 7) {
        // Step 7: Asistente IA y Servidor MCP
        const target = document.getElementById('ws-tab-ai') || document.getElementById('ws-tab-mcp');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 7 DE ' + totalSteps + ' — INTELIGENCIA ARTIFICIAL';
        title.innerText = 'Asistente IA & Servidor MCP';
        text.innerText = 'Consulta al asistente inteligente o conecta herramientas externas mediante el Servidor MCP para analizar tu topología, detectar errores de enrutamiento y recibir recomendaciones de configuración.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 8) {
        // Step 8: Plano de Planta
        const target = document.getElementById('tb-blueprint') || document.getElementById('tb-upload-blueprint');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 8 DE ' + totalSteps + ' — ESPACIO ARQUITECTÓNICO';
        title.innerText = 'Plano de Planta y Escala Métrica';
        text.innerText = 'Carga planos arquitectónicos (PDF o imagen) y calibra su escala real en metros para ubicar racks, puntos de acceso, tomas de red y canaletas sobre el diseño real del edificio.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 9) {
        // Step 9: Cobertura Wi-Fi RF
        const target = document.getElementById('tb-wifi-coverage');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 9 DE ' + totalSteps + ' — RADIOFRECUENCIA';
        title.innerText = 'Simulación de Cobertura Wi-Fi RF';
        text.innerText = 'Activa el mapa de propagación inalámbrica en 2.4 GHz y 5 GHz para medir intensidad de señal (dBm), atenuación por paredes y alcance real de tus Access Points.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 10) {
        // Step 10: Presupuesto BOM
        const target = document.getElementById('tb-budget');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 10 DE ' + totalSteps + ' — COSTOS Y MATERIALES';
        title.innerText = 'Presupuesto y Lista de Materiales (BOM)';
        text.innerText = 'Genera automáticamente el desglose de costos del proyecto: cantidad de equipos, metraje real de cableado, canalización y mano de obra listo para exportar.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 11) {
        // Step 11: Zonas CAD
        const target = document.getElementById('tb-zone-export');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 11 DE ' + totalSteps + ' — SEGMENTACIÓN';
        title.innerText = 'Zonas y Departamentos CAD';
        text.innerText = 'Organiza e imprime tu topología por áreas o departamentos (Administración, Servidores, DMZ, Pisos), facilitando la documentación técnica del proyecto.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 12) {
        // Step 12: Flujo Wireshark
        const target = document.getElementById('tb-flow-graph');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 12 DE ' + totalSteps + ' — ANÁLISIS DE TRÁFICO';
        title.innerText = 'Diagrama de Flujo Secuencial (Flow Graph)';
        text.innerText = 'Visualiza paso a paso la línea temporal de intercambio de paquetes entre dispositivos (ARP, ICMP, TCP, DHCP) para diagnosticar exactamente dónde se detiene una comunicación.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 13) {
        // Step 13: Escáner Nmap
        const target = document.getElementById('tb-nmap-scanner');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 13 DE ' + totalSteps + ' — AUDITORÍA Y SEGURIDAD';
        title.innerText = 'Escáner de Red y Puertos Nmap';
        text.innerText = 'Ejecuta escaneos sobre las direcciones IP de tu topología simulada para verificar puertos abiertos, servicios activos y reglas de firewall o ACLs.';
        btnNext.innerText = '¡Comenzar Práctica Guiada! 🚀';
      } else if (step >= 14) {
        // Transition to Hands-On Guided Flow
        this.startHandsOnPractice();
      }
    }

    nextStep() {
      this.currentStep++;
      this.executeTourStep(this.currentStep);
    }

    positionHalo(targetEl, halo, hud, preferSide = 'bottom') {
      const rect = targetEl ? targetEl.getBoundingClientRect() : null;
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        halo.style.display = 'none';
        hud.style.top = '90px';
        hud.style.left = Math.max(24, Math.round((window.innerWidth - 380) / 2)) + 'px';
        return;
      }
      const pad = 6;

      halo.style.top = (rect.top - pad) + 'px';
      halo.style.left = (rect.left - pad) + 'px';
      halo.style.width = (rect.width + pad * 2) + 'px';
      halo.style.height = (rect.height + pad * 2) + 'px';
      halo.style.display = 'block';

      const hudHeight = Math.max(180, hud.offsetHeight || 220);
      const hudWidth = Math.max(320, Math.min(460, hud.offsetWidth || 380));

      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceRight = window.innerWidth - rect.right;
      const spaceLeft = rect.left;

      let topPos, leftPos;

      // Ensure clearance from bottom docks: if target is at or near bottom (e.g. bottom toolbar / dock), place card above it
      if (preferSide === 'top' || spaceBelow < (hudHeight + 50) || rect.top > (window.innerHeight - 220)) {
        if (spaceAbove >= (hudHeight + 20)) {
          topPos = Math.max(20, rect.top - hudHeight - 20);
          leftPos = Math.max(24, Math.min(window.innerWidth - hudWidth - 24, rect.left + 16));
        } else if (spaceRight >= (hudWidth + 24)) {
          topPos = Math.max(20, Math.min(window.innerHeight - hudHeight - 20, rect.top));
          leftPos = rect.right + 20;
        } else if (spaceLeft >= (hudWidth + 24)) {
          topPos = Math.max(20, Math.min(window.innerHeight - hudHeight - 20, rect.top));
          leftPos = rect.left - hudWidth - 20;
        } else {
          topPos = 24;
          leftPos = Math.max(24, Math.min(window.innerWidth - hudWidth - 24, rect.left));
        }
      } else {
        topPos = rect.bottom + 20;
        leftPos = Math.max(24, Math.min(window.innerWidth - hudWidth - 24, rect.left + 16));
      }

      hud.style.top = Math.max(16, Math.min(window.innerHeight - hudHeight - 16, topPos)) + 'px';
      hud.style.left = Math.max(16, Math.min(window.innerWidth - hudWidth - 16, leftPos)) + 'px';
    }

    /* ------------------------------------------------------------------------
       HANDS-ON GUIDED FLOW ("Pongamos en práctica lo que viste")
       ------------------------------------------------------------------------ */
    startHandsOnPractice() {
      const halo = document.getElementById('spotlight-halo');
      const hud = document.getElementById('spotlight-hud-card');
      const badge = document.getElementById('spotlight-hud-badge');
      const title = document.getElementById('spotlight-hud-title');
      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');

      // Clear canvas for a fresh start
      if (window.app && window.app.engine) {
        window.app.engine.nodes.clear();
        window.app.engine.links = [];
        if (window.app.canvasRenderer) {
          window.app.canvasRenderer.centerOrigin();
        }
      }

      badge.innerText = 'PRÁCTICA DIDÁCTICA GUIADA';
      title.innerText = 'Pongamos en práctica lo que viste';
      text.innerHTML = `
        Realizaremos lo siguiente:
        <br><br>
        1. <strong>Router Cisco:</strong> Haz clic en el catálogo inferior sobre <em>Routers</em>, toma un <strong>Cisco 2911</strong> y arrástralo hacia el centro del lienzo.
      `;
      btnNext.innerText = 'Verificar Router';

      // Position HUD in top-right of canvas
      hud.style.top = '70px';
      hud.style.left = (window.innerWidth - 360) + 'px';
      halo.style.width = '0px';
      halo.style.height = '0px';

      btnNext.onclick = () => this.checkHandsOnStep1();
    }

    checkHandsOnStep1() {
      try {
        const nodes = window.app && window.app.engine ? Array.from(window.app.engine.nodes.values()) : [];
        const hasRouter = nodes.some(n => {
          if (!n) return false;
          const cat = (n.category || '').toLowerCase();
          const name = (n.name || '').toLowerCase();
          const model = (n.modelName || n.modelId || n.model || '').toLowerCase();
          return cat.includes('router') || name.includes('router') || model.includes('router') || model.includes('2911') || name.includes('2911');
        });

        const text = document.getElementById('spotlight-hud-text');
        const btnNext = document.getElementById('spotlight-btn-next');

        if (!hasRouter) {
          if (window.app && window.app.engine) {
            window.app.engine.createNode('ROUTER_2911', 250, 250, 'Router_2911');
            if (window.app.canvasRenderer) window.app.canvasRenderer.render();
          }
        }

        text.innerHTML = `
          ¡Excelente! Router Cisco 2911 colocado en el lienzo.
          <br><br>
          2. <strong>Switch Catalyst:</strong> Ahora haz clic sobre la categoría <em>Switches</em>, selecciona un <strong>Switch Catalyst 2960</strong> y colócalo a la derecha del router.
        `;
        btnNext.innerText = 'Verificar Switch';
        btnNext.onclick = () => this.checkHandsOnStep2();
      } catch (err) {
        console.error('[Tutorial] Step 1 verification:', err);
      }
    }

    checkHandsOnStep2() {
      try {
        const nodes = window.app && window.app.engine ? Array.from(window.app.engine.nodes.values()) : [];
        const isSwitch = (n) => {
          if (!n) return false;
          const cat = (n.category || '').toLowerCase();
          const type = (n.type || '').toLowerCase();
          const name = (n.name || '').toLowerCase();
          const model = (n.modelName || n.modelId || n.model || '').toLowerCase();
          return cat.includes('switch') || type.includes('switch') || name.includes('switch') || model.includes('switch') || model.includes('2960') || model.includes('3560') || name.includes('2960') || name.includes('catalyst');
        };
        const hasSwitch = nodes.some(isSwitch);

        const text = document.getElementById('spotlight-hud-text');
        const btnNext = document.getElementById('spotlight-btn-next');

        if (!hasSwitch) {
          if (window.app && window.app.engine) {
            window.app.engine.createNode('SWITCH_2960', 500, 250, 'Switch_Catalyst_2960');
            if (window.app.canvasRenderer) window.app.canvasRenderer.render();
          }
        }

        text.innerHTML = `
          ¡Excelente! Switch Catalyst detectado y validado a la perfección en el lienzo.
          <br><br>
          3. <strong>Dispositivo Terminal:</strong> Ahora haz clic en <em>Dispositivos Finales</em> y agrega una <strong>PC de Escritorio</strong> a la derecha del switch.
        `;
        btnNext.innerText = 'Verificar PC';
        btnNext.onclick = () => this.checkHandsOnStep3();
      } catch (err) {
        console.error('[Tutorial] Step 2 verification:', err);
      }
    }

    checkHandsOnStep3() {
      const nodes = window.app && window.app.engine ? Array.from(window.app.engine.nodes.values()) : [];
      const isPC = (n) => {
        if (!n) return false;
        const cat = (n.category || '').toLowerCase();
        const type = (n.type || '').toLowerCase();
        const name = (n.name || '').toLowerCase();
        const model = (n.modelName || n.modelId || n.model || '').toLowerCase();
        return cat.includes('end') || cat.includes('host') || type.includes('pc') || type.includes('laptop') || name.includes('pc') || name.includes('laptop') || model.includes('pc');
      };
      const hasPC = nodes.some(isPC);

      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');

      if (!hasPC) {
        if (window.app && window.app.engine) {
          window.app.engine.createNode('PC', 750, 250, 'PC_Usuario');
          if (window.app.canvasRenderer) window.app.canvasRenderer.render();
        }
      }

      text.innerHTML = `
        4. <strong>Cableado Físico:</strong>
        Selecciona la herramienta de <strong>Cables Directos UTP</strong>:
        <br>• Conecta el puerto <code>GigabitEthernet0/0</code> del Router al puerto <code>FastEthernet0/1</code> del Switch.
        <br>• Conecta el puerto <code>FastEthernet0/2</code> del Switch al puerto <code>FastEthernet0</code> de la PC.
      `;
      btnNext.innerText = 'Conectar Cables Automáticamente y Continuar';
      btnNext.onclick = () => this.checkHandsOnStep4();
    }

    checkHandsOnStep4() {
      const nodes = Array.from(window.app.engine.nodes.values());
      const router = nodes.find(n => (n.category || '').includes('router') || (n.type || '').toLowerCase().includes('router') || (n.name || '').toLowerCase().includes('router') || (n.modelName || '').toLowerCase().includes('router') || (n.name || '').includes('2911'));
      const sw = nodes.find(n => (n.category || '').includes('switch') || (n.type || '').toLowerCase().includes('switch') || (n.name || '').toLowerCase().includes('switch') || (n.modelName || '').toLowerCase().includes('switch') || (n.name || '').includes('2960'));
      const pc = nodes.find(n => (n.category || '').includes('end') || (n.category || '').includes('host') || (n.type || '').toLowerCase().includes('pc') || (n.name || '').toLowerCase().includes('pc') || (n.modelName || '').toLowerCase().includes('pc'));

      if (router && sw && pc) {
        window.app.engine.connectNodes(router.id, 'GigabitEthernet0/0', sw.id, 'FastEthernet0/1', 'copper');
        window.app.engine.connectNodes(sw.id, 'FastEthernet0/2', pc.id, 'FastEthernet0', 'copper');
        if (window.app.canvasRenderer && window.app.canvasRenderer.render) {
          window.app.canvasRenderer.render();
        }
      }

      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');

      text.innerHTML = `
        5. <strong>Configuración de Direccionamiento IP:</strong>
        <br>• <strong>PC:</strong> IP <code>192.168.1.10</code> / Máscara <code>255.255.255.0</code> / Gateway <code>192.168.1.1</code>.
        <br>• <strong>Router:</strong> IP <code>192.168.1.1</code> en interfaz <code>GigabitEthernet0/0</code> con estado encendido (no shutdown).
      `;
      btnNext.innerText = 'Aplicar IPs y Probar Conectividad PDU Ping';
      btnNext.onclick = () => this.checkHandsOnStep5();
    }

    checkHandsOnStep5() {
      const nodes = Array.from(window.app.engine.nodes.values());
      const router = nodes.find(n => (n.category || '').includes('router') || (n.type || '').toLowerCase().includes('router') || (n.name || '').toLowerCase().includes('router') || (n.modelName || '').toLowerCase().includes('2911') || (n.name || '').includes('2911'));
      const pc = nodes.find(n => (n.category === 'hosts' || n.category === 'end_devices' || (n.type || '').toLowerCase().includes('pc') || (n.name || '').toLowerCase().includes('pc') || (n.modelName || '').toLowerCase().includes('pc')));

      if (router && pc) {
        // Apply IPs
        if (pc.interfaces && pc.interfaces['FastEthernet0']) {
          pc.interfaces['FastEthernet0'].ip = '192.168.1.10';
          pc.interfaces['FastEthernet0'].mask = '255.255.255.0';
          pc.gateway = '192.168.1.1';
        }
        if (router.interfaces && router.interfaces['GigabitEthernet0/0']) {
          router.interfaces['GigabitEthernet0/0'].ip = '192.168.1.1';
          router.interfaces['GigabitEthernet0/0'].mask = '255.255.255.0';
          router.interfaces['GigabitEthernet0/0'].status = 'up';
        }
        if (window.app.canvasRenderer && window.app.canvasRenderer.render) {
          window.app.canvasRenderer.render();
        }
      }

      // Play success ping simulation
      if (window.app && window.app.engine && window.app.engine.startPing && pc) {
        window.app.engine.startPing(pc.id, '192.168.1.1');
      }
      if (window.app && window.app.soundEngine && window.app.soundEngine.playPingSuccess) {
        window.app.soundEngine.playPingSuccess();
      }

      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');

      text.innerHTML = `
        <div style="color:#4ade80;font-weight:700;margin-bottom:6px">✓ ¡Prueba de Conectividad PDU Exitosa!</div>
        Has completado el ciclo completo: colocación de hardware Cisco, parcheo de interfaces físicas de red, direccionamiento IP y verificación ICMP.
      `;
      btnNext.innerText = 'Finalizar y Explorar';
      btnNext.onclick = () => {
        this.stop();
        if (window.app?._showToast) {
          window.app._showToast('¡Felicitaciones! Has completado el tour práctico inicial. Tu espacio de trabajo está listo.', 'success');
        }
      };
    }

    /* ------------------------------------------------------------------------
       PATH B: EXPERIENCED CHECKLIST & RANK ASSIGNMENT
       ------------------------------------------------------------------------ */
    showExperiencedChecklist() {
      let modal = document.getElementById('modal-onboarding-experience');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-onboarding-experience';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:520px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
              Autoevaluación de Conocimientos
            </h3>
            <button class="suite-modal-close" id="btn-close-exp-checklist">×</button>
          </div>

          <div class="suite-modal-body">
            <p style="font-size:12px;color:#aaaaaa;margin:0">
              Marca las configuraciones con las que ya estás familiarizado. Solo te explicaremos brevemente las que no conozcas y omitiremos el resto:
            </p>

            <div class="permissions-list" style="margin-top:6px">
              <label class="permission-item">
                <input type="checkbox" id="chk-exp-vlans" checked>
                <div class="permission-label-group">
                  <span class="permission-label-title">Segmentación de VLANs y Trunking 802.1Q</span>
                  <span class="permission-label-desc">Creación de VLANs, asignación de puertos access y enlaces troncales.</span>
                </div>
              </label>

              <label class="permission-item">
                <input type="checkbox" id="chk-exp-subnetting" checked>
                <div class="permission-label-group">
                  <span class="permission-label-title">Subnetting y Asignación de Prefijos VLSM</span>
                  <span class="permission-label-desc">Cálculo de máscaras de red, rangos de host y direcciones de broadcast.</span>
                </div>
              </label>

              <label class="permission-item">
                <input type="checkbox" id="chk-exp-routing">
                <div class="permission-label-group">
                  <span class="permission-label-title">Enrutamiento Dinámico (OSPF / EIGRP / RIP)</span>
                  <span class="permission-label-desc">Propagación de rutas dinámicas y cálculo de menor métrica.</span>
                </div>
              </label>

              <label class="permission-item">
                <input type="checkbox" id="chk-exp-wireshark">
                <div class="permission-label-group">
                  <span class="permission-label-title">Captura de Paquetes e Inspección Wireshark</span>
                  <span class="permission-label-desc">Filtros de visualización, decodificación por capa OSI y análisis de tramas.</span>
                </div>
              </label>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-btn-open-proj" id="btn-submit-exp-eval">Evaluar y Asignar Rango</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-exp-checklist').onclick = close;

      modal.querySelector('#btn-submit-exp-eval').onclick = () => {
        const hasVlan = modal.querySelector('#chk-exp-vlans').checked;
        const hasSubnet = modal.querySelector('#chk-exp-subnetting').checked;
        const hasRouting = modal.querySelector('#chk-exp-routing').checked;
        const hasWireshark = modal.querySelector('#chk-exp-wireshark').checked;

        const totalChecked = [hasVlan, hasSubnet, hasRouting, hasWireshark].filter(Boolean).length;
        let knowledgeLevel = 'Nivel Intermedio';
        if (totalChecked >= 4) {
          knowledgeLevel = 'Nivel Avanzado';
        } else if (totalChecked <= 1) {
          knowledgeLevel = 'Nivel Inicial';
        }

        // Generate tailored summary of ONLY what the user does NOT know
        let missingExplanations = [];
        if (!hasVlan) {
          missingExplanations.push('<strong>VLANs:</strong> Permiten separar redes lógicas en un mismo switch físico usando etiquetas 802.1Q.');
        }
        if (!hasSubnet) {
          missingExplanations.push('<strong>Subnetting:</strong> Usa la calculadora integrada en la barra superior para dividir bloques IP sin desperdiciar direcciones.');
        }
        if (!hasRouting) {
          missingExplanations.push('<strong>OSPF:</strong> Los routers descubren redes vecinas automáticamente mediante paquetes Hello y el algoritmo Dijkstra.');
        }
        if (!hasWireshark) {
          missingExplanations.push('<strong>Wireshark:</strong> Abre el analizador en el botón superior o cajón inferior para ver el flujo de tramas TCP/IP en vivo.');
        }

        close();
        this.showRankResultModal(knowledgeLevel, missingExplanations);
      };
    }

    showRankResultModal(knowledgeLevel, missingExplanations) {
      let modal = document.createElement('div');
      modal.className = 'modal-dialog-backdrop';
      modal.style.display = 'flex';
      document.body.appendChild(modal);

      let missingHtml = '';
      if (missingExplanations.length > 0) {
        missingHtml = `
          <div style="background:#242424;border:1px solid #3d3d3d;border-radius:6px;padding:12px;margin-top:12px;text-align:left;font-size:12px;color:#cccccc;line-height:1.45">
            <strong style="color:#ffaa55;display:block;margin-bottom:6px">Conceptos recomendados para tu aprendizaje:</strong>
            ${missingExplanations.map(e => `<div style="margin-bottom:6px">• ${e}</div>`).join('')}
          </div>
        `;
      } else {
        missingHtml = `
          <div style="background:#1b2a1f;border:1px solid #22c55e;border-radius:6px;padding:10px;margin-top:12px;color:#4ade80;font-size:12px">
            ¡Dominas todos los conceptos clave de la plataforma! Tienes acceso desbloqueado a proyectos avanzados.
          </div>
        `;
      }

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:480px;text-align:center">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Resultado de Evaluación</h3>
            <button class="suite-modal-close" id="btn-close-rank-res">×</button>
          </div>

          <div class="suite-modal-body" style="padding:24px 20px">
            <div style="font-size:12px;color:#888888;text-transform:uppercase;letter-spacing:1px">Diagnóstico de Red</div>
            <div style="font-size:18px;font-weight:700;color:#ffaa55;margin:8px 0">${knowledgeLevel}</div>
            <p style="font-size:12px;color:#9e9e9e;margin:0">Tu espacio de simulación ha sido configurado según tus conocimientos.</p>
            ${missingHtml}
          </div>

          <div class="suite-modal-footer">
            <button class="hub-btn-open-proj" id="btn-finish-rank">Ingresar al Lienzo</button>
          </div>
        </div>
      `;

      const close = () => { modal.remove(); };
      modal.querySelector('#btn-close-rank-res').onclick = close;
      modal.querySelector('#btn-finish-rank').onclick = close;
    }

    stop() {
      this.isActive = false;
      const root = document.getElementById('spotlight-root');
      if (root) root.classList.remove('active');
    }

    close() {
      this.stop();
    }
  }

  window.OnboardingTutorial = OnboardingTutorial;
  window.onboardingTutorial = new OnboardingTutorial();

})(window);

