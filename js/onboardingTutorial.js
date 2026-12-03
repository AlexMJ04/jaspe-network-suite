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
      this.handsOnStep = 0;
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
      if (this.handsOnStep > 1) {
        this.renderHandsOnStep(this.handsOnStep - 1);
        return;
      }
      if (this.handsOnStep === 1) {
        this.handsOnStep = 0;
        this.currentStep = 16;
        this.executeTourStep(this.currentStep);
        return;
      }
      if (this.currentStep > 1) {
        this.currentStep--;
        this.executeTourStep(this.currentStep);
      }
    }

    start(force = false) {
      if (!force) {
        const isMasterStation = localStorage.getItem('jaspe_lan_is_master_station') === 'true';
        const currentUser = window.authManager?.getCurrentUser();
        if (isMasterStation || currentUser?.role === 'docente' || currentUser?.isMaster) {
          console.log('[OnboardingTutorial] Guía didáctica omitida automáticamente en equipo Máster docente.');
          return;
        }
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
            <h3 style="font-size:16px;color:var(--text-primary,#ffffff);margin:0 0 8px 0">¿Tienes experiencia previa utilizando simuladores de redes?</h3>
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
      this.handsOnStep = 0;
      this.currentStep = 1;
      const root = document.getElementById('spotlight-root');
      if (root) root.classList.add('active');
      this.bindControls();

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

      const totalSteps = 16;

      if (step === 1) {
        const target = document.getElementById('top-menu-bar') || document.querySelector('.top-header-bar');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 1 DE ' + totalSteps + ' — BARRA SUPERIOR';
        title.innerText = 'Menú Principal, Guardado, Nube y Colaboración';
        text.innerText = 'Desde la barra superior puedes crear, abrir, guardar en tu computadora o en la nube, exportar/imprimir planos, activar colaboración en vivo con amigos, cambiar entre modo Didáctico/Profesional y abrir el Portal Principal.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 2) {
        const target = document.getElementById('dimension-toggle-group') || document.getElementById('btn-dimension-2d');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 2 DE ' + totalSteps + ' — DIMENSIONES';
        title.innerText = 'Selector Exclusivo: Topología 2D y Vista 3D';
        text.innerText = 'Alterna directamente entre el diagrama lógico 2D y la vista 3D interactiva con modelos físicos realistas de routers, switches, servidores, torres PC y gabinetes.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 3) {
        const target = document.getElementById('view-toggle-group') || document.getElementById('btn-view-logical');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 3 DE ' + totalSteps + ' — VISTA FÍSICA';
        title.innerText = 'Modo Lógica y Montaje en Racks de 19"';
        text.innerText = 'Cambia entre el diagrama lógico de conexiones y la vista física de racks de 19 pulgadas para organizar equipos, patch panels y cableado estructurado como en un cuarto de telecomunicaciones real.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 4) {
        const target = document.getElementById('sim-mode-controls') || document.getElementById('btn-mode-realtime');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 4 DE ' + totalSteps + ' — MOTOR DE SIMULACIÓN';
        title.innerText = 'Tiempo Real vs Simulación Paso a Paso';
        text.innerText = 'En Tiempo Real los pings, ARP y enrutamiento ocurren al instante. En Simulación puedes pausar y avanzar paquete por paquete (▶|) para observar cómo viaja cada trama entre dispositivos.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 5) {
        const target = document.getElementById('canvas-toolbar') || document.getElementById('tool-select');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 5 DE ' + totalSteps + ' — HERRAMIENTAS DEL LIENZO';
        title.innerText = 'Selección, PDU Ping, Notas, Inspección y Falla de Enlace';
        text.innerText = 'Usa estas herramientas para seleccionar/mover equipos, enviar PDUs (Ping visual), colocar notas explicativas, inspeccionar interfaces, eliminar elementos o simular cortes de cable con la tijera de falla.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 6) {
        const target = document.getElementById('left-panel') || document.getElementById('outliner-list');
        this.positionHalo(target, halo, hud, 'right');
        badge.innerText = 'HERRAMIENTA 6 DE ' + totalSteps + ' — PANEL LATERAL';
        title.innerText = 'Explorador, Propiedades y Diagnósticos de Red';
        text.innerText = 'Aquí ves la lista completa de equipos y enlaces, editas propiedades rápidas del equipo seleccionado y revisas los diagnósticos en vivo (errores de red en rojo y sugerencias opcionales en verde).';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 7) {
        const target = document.getElementById('pt-device-dock') || document.getElementById('bottom-dock-container');
        this.positionHalo(target, halo, hud, 'top');
        badge.innerText = 'HERRAMIENTA 7 DE ' + totalSteps + ' — HARDWARE Y CABLEADO';
        title.innerText = 'Catálogo de Equipos Cisco, Wi-Fi, IoT y Conexiones';
        text.innerText = 'Selecciona categorías como Routers, Switches, Hosts, Inalámbricos, IoT, Seguridad/WAN, Canalización y Conexiones para arrastrar equipos al lienzo y enlazarlos con cobre, fibra óptica o serial.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 8) {
        const target = document.getElementById('ws-tab-wireshark');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 8 DE ' + totalSteps + ' — TELEMETRÍA Y CAPTURA';
        title.innerText = 'Analizador de Protocolos Wireshark en Vivo';
        text.innerText = 'Captura e inspecciona en tiempo real cada paquete que viaja por tu red: cabeceras Ethernet, ARP, ICMP, DHCP, DNS y TCP/IP decodificadas por las 7 capas del Modelo OSI.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 9) {
        const target = document.getElementById('ws-tab-labs');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 9 DE ' + totalSteps + ' — LABORATORIO DIDÁCTICO';
        title.innerText = 'Prácticas Guiadas Oficiales (7 Niveles)';
        text.innerText = 'Accede a laboratorios paso a paso desde nivel principiante hasta avanzado (VLANs, OSPF, NAT, BGP). Incluye instrucciones claras, comandos Cisco IOS y validación automática de tu topología.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 10) {
        const target = document.getElementById('ws-tab-subnet');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 10 DE ' + totalSteps + ' — INGENIERÍA IP';
        title.innerText = 'Calculadora y Diseñador de Subredes VLSM';
        text.innerText = 'Calcula al instante subredes IPv4 e IPv6, máscaras de longitud variable, rangos de hosts útiles, puerta de enlace y broadcast para planificar redes sin desperdiciar direcciones.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 11) {
        const target = document.getElementById('ws-tab-ai') || document.getElementById('ws-tab-mcp');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 11 DE ' + totalSteps + ' — INTELIGENCIA ARTIFICIAL';
        title.innerText = 'Asistente IA & Servidor MCP';
        text.innerText = 'Consulta al asistente inteligente o conecta herramientas externas mediante el Servidor MCP para analizar tu topología, detectar errores de enrutamiento y recibir ayuda de configuración.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 12) {
        const target = document.getElementById('tb-blueprint') || document.getElementById('tb-upload-blueprint');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 12 DE ' + totalSteps + ' — ESPACIO ARQUITECTÓNICO';
        title.innerText = 'Plano de Planta y Escala Métrica';
        text.innerText = 'Carga planos arquitectónicos (PDF o imagen) y calibra su escala real en metros para ubicar racks, puntos de acceso, tomas de red y canaletas sobre el diseño real del edificio.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 13) {
        const target = document.getElementById('tb-wifi-coverage');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 13 DE ' + totalSteps + ' — RADIOFRECUENCIA';
        title.innerText = 'Simulación de Cobertura Wi-Fi RF';
        text.innerText = 'Activa el mapa de propagación inalámbrica en 2.4 GHz y 5 GHz para medir intensidad de señal (dBm), atenuación por paredes y alcance real de tus Access Points.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 14) {
        const target = document.getElementById('tb-budget');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 14 DE ' + totalSteps + ' — COSTOS Y MATERIALES';
        title.innerText = 'Presupuesto y Lista de Materiales (BOM)';
        text.innerText = 'Genera automáticamente el desglose de costos del proyecto: cantidad de equipos, metraje real de cableado, canalización y mano de obra listo para exportar.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 15) {
        const target = document.getElementById('tb-zone-export');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 15 DE ' + totalSteps + ' — SEGMENTACIÓN';
        title.innerText = 'Zonas y Departamentos CAD';
        text.innerText = 'Organiza e imprime tu topología por áreas o departamentos (Administración, Servidores, DMZ, Pisos), facilitando la documentación técnica del proyecto.';
        btnNext.innerText = 'Siguiente Herramienta →';
      } else if (step === 16) {
        const target = document.getElementById('tb-nmap-scanner') || document.getElementById('tb-flow-graph');
        this.positionHalo(target, halo, hud, 'bottom');
        badge.innerText = 'HERRAMIENTA 16 DE ' + totalSteps + ' — AUDITORÍA Y TRÁFICO';
        title.innerText = 'Flow Graph de Wireshark y Escáner Nmap';
        text.innerText = 'Analiza la línea temporal de intercambio de paquetes entre nodos (Flow Graph) y ejecuta escaneos Nmap sobre tus IPs simuladas para verificar puertos abiertos y reglas de seguridad.';
        btnNext.innerText = '¡Comenzar Práctica Guiada! 🚀';
      } else if (step >= 17) {
        this.startHandsOnPractice();
      }
    }

    nextStep() {
      if (this.handsOnStep > 0) {
        this.verifyHandsOnStep(this.handsOnStep);
        return;
      }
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
      // Clear canvas for a fresh start
      if (window.app && window.app.engine) {
        window.app.engine.nodes.clear();
        window.app.engine.links = [];
        if (window.app.canvasRenderer) {
          window.app.canvasRenderer.centerOrigin();
          window.app.canvasRenderer.render();
        }
      }
      this.bindControls();
      this.renderHandsOnStep(1);
    }

    renderHandsOnStep(stepNum, feedbackHtml = '') {
      this.handsOnStep = stepNum;
      const halo = document.getElementById('spotlight-halo');
      const hud = document.getElementById('spotlight-hud-card');
      const badge = document.getElementById('spotlight-hud-badge');
      const title = document.getElementById('spotlight-hud-title');
      const text = document.getElementById('spotlight-hud-text');
      const btnNext = document.getElementById('spotlight-btn-next');
      const btnPrev = document.getElementById('spotlight-btn-prev');

      if (!hud || !text || !btnNext) return;
      if (btnPrev) btnPrev.style.display = 'inline-block';
      if (halo) {
        halo.style.display = 'none';
        halo.style.width = '0px';
        halo.style.height = '0px';
      }
      hud.style.top = '70px';
      hud.style.left = Math.max(20, window.innerWidth - 400) + 'px';

      const errBox = feedbackHtml ? `<div style="margin-top:8px;padding:8px 10px;border-radius:6px;background:rgba(239,68,68,0.16);border:1px solid #ef4444;color:#fca5a5;font-size:11.5px">${feedbackHtml}</div>` : '';

      if (stepNum === 1) {
        badge.innerText = 'PRÁCTICA GUIADA — PASO 1 DE 5';
        title.innerText = 'Colocar Router Cisco';
        text.innerHTML = `1. <strong>Router Cisco:</strong> En el catálogo inferior abre <em>Routers</em>, selecciona un <strong>Cisco 2911</strong> (o cualquier Router) y colócalo en el lienzo.${errBox}`;
        btnNext.innerText = 'Verificar Router →';
      } else if (stepNum === 2) {
        badge.innerText = 'PRÁCTICA GUIADA — PASO 2 DE 5';
        title.innerText = 'Colocar Switch Catalyst';
        text.innerHTML = `2. <strong>Switch Catalyst:</strong> Abre la categoría <em>Switches</em> en el catálogo inferior y coloca un <strong>Switch Catalyst 2960</strong> a la derecha del router.${errBox}`;
        btnNext.innerText = 'Verificar Switch →';
      } else if (stepNum === 3) {
        badge.innerText = 'PRÁCTICA GUIADA — PASO 3 DE 5';
        title.innerText = 'Colocar PC de Escritorio';
        text.innerHTML = `3. <strong>Dispositivo Terminal:</strong> Abre <em>Dispositivos Finales / Hosts</em> y coloca una <strong>PC de Escritorio</strong> a la derecha del switch.${errBox}`;
        btnNext.innerText = 'Verificar PC →';
      } else if (stepNum === 4) {
        badge.innerText = 'PRÁCTICA GUIADA — PASO 4 DE 5';
        title.innerText = 'Cablear la Topología';
        text.innerHTML = `4. <strong>Cableado Físico (sin atajos):</strong> Selecciona <strong>Conexiones → Cable Directo UTP</strong> en el catálogo inferior y conecta manualmente:
        <br>• <strong>Router</strong> ↔ <strong>Switch</strong> (ej. <code>GigabitEthernet0/0</code> a <code>FastEthernet0/1</code>).
        <br>• <strong>Switch</strong> ↔ <strong>PC</strong> (ej. <code>FastEthernet0/2</code> a <code>FastEthernet0</code>).${errBox}`;
        btnNext.innerText = 'Verificar Cables →';
      } else if (stepNum === 5) {
        badge.innerText = 'PRÁCTICA GUIADA — PASO 5 DE 5';
        title.innerText = 'Configurar Direccionamiento IP';
        text.innerHTML = `5. <strong>Configuración IP Manual:</strong> Haz doble clic sobre cada equipo y configura:
        <br>• <strong>PC:</strong> IP <code>192.168.1.10</code>, Máscara <code>255.255.255.0</code>, Gateway <code>192.168.1.1</code>.
        <br>• <strong>Router:</strong> IP <code>192.168.1.1</code>, Máscara <code>255.255.255.0</code> en su interfaz conectada (y enciende el puerto / <code>no shutdown</code>).${errBox}`;
        btnNext.innerText = 'Verificar IPs y Finalizar ✓';
      } else if (stepNum === 6) {
        badge.innerText = 'PRÁCTICA COMPLETADA';
        title.innerText = '¡Excelente Trabajo!';
        text.innerHTML = `<div style="color:#4ade80;font-weight:700;margin-bottom:6px">✓ ¡Topología construida, cableada y direccionada correctamente!</div>Has completado el flujo real paso a paso sin atajos. Ya puedes enviar paquetes PDU Ping o seguir explorando el simulador.`;
        btnNext.innerText = 'Finalizar Tutorial';
      }
    }

    _matchRole(node, role) {
      if (!node) return false;
      const cat = (node.category || '').toLowerCase();
      const type = (node.type || '').toLowerCase();
      const name = (node.name || '').toLowerCase();
      const model = (node.modelName || node.modelId || node.model || '').toLowerCase();
      const all = `${cat} ${type} ${name} ${model}`;
      if (role === 'router') return all.includes('router') || all.includes('2911') || all.includes('4321') || all.includes('isr');
      if (role === 'switch') return all.includes('switch') || all.includes('2960') || all.includes('3560') || all.includes('catalyst');
      if (role === 'pc') return cat.includes('end') || cat.includes('host') || type.includes('pc') || type.includes('laptop') || name.includes('pc') || model.includes('pc');
      return false;
    }

    verifyHandsOnStep(stepNum) {
      const engine = window.app?.engine;
      const nodes = engine ? Array.from(engine.nodes.values()) : [];
      const links = engine && Array.isArray(engine.links) ? engine.links : [];

      if (stepNum === 1) {
        if (!nodes.some(n => this._matchRole(n, 'router'))) {
          return this.renderHandsOnStep(1, 'Aún no detectamos ningún <strong>Router</strong> en el lienzo. Arrastra o coloca uno desde la pestaña <em>Routers</em>.');
        }
        return this.renderHandsOnStep(2);
      }

      if (stepNum === 2) {
        if (!nodes.some(n => this._matchRole(n, 'switch'))) {
          return this.renderHandsOnStep(2, 'Aún no detectamos ningún <strong>Switch</strong> en el lienzo. Coloca un Switch desde la pestaña <em>Switches</em>.');
        }
        return this.renderHandsOnStep(3);
      }

      if (stepNum === 3) {
        if (!nodes.some(n => this._matchRole(n, 'pc'))) {
          return this.renderHandsOnStep(3, 'Aún no detectamos ninguna <strong>PC</strong> en el lienzo. Coloca una PC desde <em>Dispositivos Finales</em>.');
        }
        return this.renderHandsOnStep(4);
      }

      if (stepNum === 4) {
        const routers = nodes.filter(n => this._matchRole(n, 'router')).map(n => n.id);
        const switches = nodes.filter(n => this._matchRole(n, 'switch')).map(n => n.id);
        const pcs = nodes.filter(n => this._matchRole(n, 'pc')).map(n => n.id);

        const isConnected = (groupA, groupB) => links.some(l => {
          const a = l.srcNodeId || l.from || l.sourceId || l.nodeA;
          const b = l.dstNodeId || l.to || l.targetId || l.nodeB;
          return (groupA.includes(a) && groupB.includes(b)) || (groupB.includes(a) && groupA.includes(b));
        });

        const hasRouterSwitch = isConnected(routers, switches);
        const hasSwitchPc = isConnected(switches, pcs);

        if (!hasRouterSwitch || !hasSwitchPc) {
          const missing = [];
          if (!hasRouterSwitch) missing.push('Router ↔ Switch');
          if (!hasSwitchPc) missing.push('Switch ↔ PC');
          return this.renderHandsOnStep(4, `Faltan conexiones reales: <strong>${missing.join(' y ')}</strong>. Usa <em>Conexiones → Cable Directo UTP</em> haciendo clic en cada puerto.`);
        }
        return this.renderHandsOnStep(5);
      }

      if (stepNum === 5) {
        const router = nodes.find(n => this._matchRole(n, 'router'));
        const pc = nodes.find(n => this._matchRole(n, 'pc'));

        const routerHasIp = router && Object.values(router.interfaces || {}).some(iface => iface && iface.ip === '192.168.1.1');
        const pcHasIp = pc && Object.values(pc.interfaces || {}).some(iface => iface && iface.ip === '192.168.1.10');
        const pcHasGw = pc && ((pc.defaultGateway || pc.gateway || '') === '192.168.1.1');

        if (!routerHasIp || !pcHasIp || !pcHasGw) {
          const missing = [];
          if (!routerHasIp) missing.push('IP 192.168.1.1 en el Router');
          if (!pcHasIp) missing.push('IP 192.168.1.10 en la PC');
          if (!pcHasGw) missing.push('Gateway 192.168.1.1 en la PC');
          return this.renderHandsOnStep(5, `Configuración incompleta: falta <strong>${missing.join(', ')}</strong>.`);
        }

        if (engine?.startPing && pc) engine.startPing(pc.id, '192.168.1.1');
        window.app?.soundEngine?.playPingSuccess?.();
        return this.renderHandsOnStep(6);
      }

      if (stepNum === 6) {
        this.handsOnStep = 0;
        this.stop();
        window.app?._showToast?.('¡Felicitaciones! Has completado el tour práctico inicial. Tu espacio de trabajo está listo.', 'success');
      }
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

