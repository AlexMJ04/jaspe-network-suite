/**
 * ============================================================================
 * JASPE NETWORK SUITE — HOME HUB & ROLE-SPECIFIC LAUNCHPAD
 * Strict Mode Separation:
 *  - Invitado: Nuevo Proyecto + Plantillas de Práctica (Sin Colaboración, Sin Aulas, Memoria Temporal)
 *  - LAN Máster (Docente): Nuevo Proyecto + Mis Aulas y Estaciones LAN + Calificaciones (Sin Guía, Sin Plantillas, Sin Colab Online)
 *  - LAN Estudiante: Nuevo Proyecto + Plantillas + Mis Aulas y Tareas + Mis Calificaciones
 *  - Online Docente: Nuevo Proyecto + Aulas Virtuales y Observador + Calificaciones (Sin Guía, Sin Plantillas, Sin Colab)
 *  - Online Estudiante: Nuevo Proyecto + Colaboración y Amigos + Plantillas + Mis Aulas y Tareas + Mis Calificaciones
 *  - Online Particular: Nuevo Proyecto + Colaboración y Amigos + Plantillas (Sin Aulas)
 * Per-User Isolated Projects | Full Practice Templates Selector | Zero Mock Data
 * ============================================================================
 */

(function (window) {
  'use strict';

  const PRACTICE_TEMPLATES_CATALOG = [
    {
      key: 'beginner-star',
      title: 'Topología en Estrella LAN Corporativa (CCNA Nivel 1)',
      badge: '6 Equipos • Lista para Ping y HTTP',
      color: '#22c55e',
      desc: 'Router Cisco 2911 Gateway (192.168.1.1), Switch Catalyst 2960, 2 PCs, Laptop y Servidor Web preconfigurados con direccionamiento IPv4 completo.'
    },
    {
      key: 'enterprise-ospf',
      title: 'Interconexión WAN Empresarial Multi-Sede (OSPF)',
      badge: '8 Equipos • 2 Subredes + Enlace WAN',
      color: '#38bdf8',
      desc: 'Dos sedes corporativas (Ventas 192.168.10.0/24 y Finanzas 192.168.20.0/24) enlazadas mediante Routers ISR 2911 punto a punto (/30).'
    },
    {
      key: 'vlan-department',
      title: 'Segmentación Departamental VLAN 10 / VLAN 20 (802.1Q)',
      badge: '6 Equipos • Trunking Router-on-a-Stick',
      color: '#a855f7',
      desc: 'Aislamiento de tráfico de Capa 2 entre Ventas (VLAN 10) e Ingeniería (VLAN 20) sobre Switch Catalyst con puerto troncal hacia el Router.'
    },
    {
      key: 'stp-loop',
      title: 'Anillo Redundante Spanning Tree Protocol (STP 802.1D)',
      badge: '3 Switches Catalyst • Tolerancia a Fallas',
      color: '#f59e0b',
      desc: 'Triángulo redundante de 3 Switches Catalyst 2960 interconectados por enlaces troncales cruzados para auditar prevención de tormentas de broadcast y fallas de cable.'
    },
    {
      key: 'dmz-firewall-datacenter',
      title: 'Zona Desmilitarizada (DMZ) y Datacenter Público/Privado',
      badge: '7 Equipos • Servidores Web y DNS',
      color: '#ef4444',
      desc: 'Arquitectura de seguridad separando la Zona Pública DMZ (172.16.1.0/24 con Web y DNS) de la Red Interna de Administración (192.168.50.0/24).'
    },
    {
      key: 'enterprise-campus-core',
      title: 'Campus Jerárquico de 3 Capas (Acceso, Distribución y Core)',
      badge: '8 Equipos • Diseño Empresarial Cisco',
      color: '#06b6d4',
      desc: 'Modelo jerárquico completo con Router de Borde WAN, Switch Core central, Switches de Distribución por área y granja de servidores ERP/DNS.'
    },
    {
      key: 'iot',
      title: 'Oficina Inteligente, Videovigilancia IP y Telemetría IoT',
      badge: '6 Equipos • CCTV, Smart TV y NVR',
      color: '#10b981',
      desc: 'Infraestructura convergente con Cámara IP de seguridad, Smart TV corporativo, estación de monitoreo y Servidor NVR de almacenamiento.'
    }
  ];

  class HomeHubManager {
    constructor() {
      this.activeAuthTab = 'login';
      this._guestMemoryProjects = [];
      this.init();
    }

    init() {
      document.body.classList.add('in-hub');

      if (window.authManager) {
        window.authManager.on('login', () => this.render());
        window.authManager.on('logout', () => this.render());
        window.authManager.on('profileUpdate', () => this.render());
      }

      this.render();
    }

    show() {
      document.body.classList.add('in-hub');
      const shield = document.getElementById('student-broadcast-lock-shield');
      if (shield) shield.style.display = 'none';
      const banner = document.getElementById('student-teacher-broadcast-banner');
      if (banner) banner.style.display = 'none';
      const cursor = document.getElementById('teacher-remote-cursor');
      if (cursor) cursor.style.display = 'none';
      const webrtcVid = document.getElementById('student-webrtc-video-overlay');
      if (webrtcVid) webrtcVid.style.display = 'none';
      this.render();
    }

    hide() {
      document.body.classList.remove('in-hub');
      const hubEl = document.getElementById('home-hub-view');
      if (hubEl) hubEl.style.display = '';
      if (window.collaborationEngine?.isReceivingTeacherBroadcast) {
        const shield = document.getElementById('student-broadcast-lock-shield');
        if (shield) shield.style.display = 'block';
        const banner = document.getElementById('student-teacher-broadcast-banner');
        if (banner) banner.style.display = 'flex';
        const webrtcVid = document.getElementById('student-webrtc-video-overlay');
        if (webrtcVid) webrtcVid.style.display = 'flex';
      }
      if (window.app && window.app.canvasRenderer) {
        setTimeout(() => {
          window.app.canvasRenderer.resizeCanvas();
          window.app.canvasRenderer.render();
        }, 50);
      }
    }

    toggle() {
      if (document.body.classList.contains('in-hub')) {
        this.hide();
      } else {
        this.show();
      }
    }

    /* ------------------------------------------------------------------------
       PER-USER SCOPED PROJECTS (ZERO SAMPLE / ZERO INVENTED PROJECTS)
       ------------------------------------------------------------------------ */
    clearGuestProjects() {
      this._guestMemoryProjects = [];
    }

    _getUserProjectsKey() {
      const u = window.authManager && window.authManager.getCurrentUser();
      if (!u || u.isGuest || u.role === 'invitado') return null;
      const keyId = u.isLanMode ? (u.stationId || u.username) : u.username;
      return 'jaspe_user_projects_' + String(keyId || 'default').toLowerCase();
    }

    getProjects() {
      const storageKey = this._getUserProjectsKey();
      if (!storageKey) {
        return this._guestMemoryProjects;
      }
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) { }
      return [];
    }

    saveProjects(projects) {
      const storageKey = this._getUserProjectsKey();
      if (!storageKey) {
        this._guestMemoryProjects = projects;
        return;
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify(projects));
      } catch (e) { }
    }

    saveCurrentAsProject(name = 'Proyecto de Red') {
      if (!window.app || !window.app.engine) return;
      const projects = this.getProjects();
      const serialized = (typeof ExportImportManager !== 'undefined' && ExportImportManager.exportToJSON)
        ? ExportImportManager.exportToJSON(window.app.engine)
        : JSON.stringify({
          version: '2026.1',
          nodes: Array.from(window.app.engine.nodes.values()),
          links: window.app.engine.links
        });

      const newProj = {
        id: 'proj-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        name: name.trim(),
        updatedAt: new Date().toISOString(),
        nodesCount: window.app.engine.nodes.size,
        linksCount: window.app.engine.links.length,
        data: serialized
      };
      projects.unshift(newProj);
      this.saveProjects(projects);
      this.render();
      window.app._showToast?.(`Proyecto «${newProj.name}» guardado correctamente.`, 'success');
    }

    deleteProject(id) {
      if (!confirm('¿Deseas eliminar este proyecto guardado?')) return;
      const updated = this.getProjects().filter(p => p.id !== id);
      this.saveProjects(updated);
      this.render();
    }

    loadProject(id) {
      const proj = this.getProjects().find(p => p.id === id);
      if (!proj) return;

      // Local device projects are 100% detached from Cloud Rooms (never alter cloud state)
      if (window.collaborationEngine?.activeCollabRoom) {
        window.collaborationEngine.leaveOnlineRoom(true);
      }

      this.hide();
      if (window.app && window.app.engine && proj.data) {
        if (typeof ExportImportManager !== 'undefined' && ExportImportManager.importFromJSON) {
          ExportImportManager.importFromJSON(window.app.engine, proj.data);
        } else if (window.app.importFromJSON) {
          window.app.importFromJSON(proj.data);
        }
        window.app.selectedNode = null;
        window.app.updatePropertiesUI?.(null);
        window.app.updateOutlinerUI?.();
        window.app.updateSceneStats?.();
        window.app.updateDiagnosticsUI?.();
        if (window.app.canvasRenderer) {
          setTimeout(() => {
            window.app.canvasRenderer.resizeCanvas();
            window.app.canvasRenderer.zoomFit();
            window.app.canvasRenderer.render();
          }, 60);
        }
        window.app._showToast?.(`Proyecto «${proj.name}» cargado en el lienzo.`, 'success');
      }
    }

    /* ------------------------------------------------------------------------
       PRACTICE TEMPLATES SELECTOR MODAL (Works in Guest, LAN Student, Online)
       ------------------------------------------------------------------------ */
    showTemplatesCatalogModal() {
      let modal = document.getElementById('modal-practice-templates-catalog');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-practice-templates-catalog';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:740px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
              Catálogo de Plantillas de Práctica Preconfiguradas
            </h3>
            <button class="suite-modal-close" id="btn-close-tpl-catalog">×</button>
          </div>

          <div class="suite-modal-body" style="max-height:74vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:18px 20px">
            <p style="font-size:12px;color:#a0a0a0;margin:0 0 4px">
              Selecciona un escenario de red completo y funcional para cargarlo inmediatamente en el lienzo con equipos, cableado e interfaces configuradas:
            </p>
            ${PRACTICE_TEMPLATES_CATALOG.map(tpl => `
              <div class="hub-project-item" style="padding:14px 16px;background:var(--blender-dark-850,#191919);border:1px solid var(--blender-border-light,#333);border-left:3px solid ${tpl.color};gap:16px">
                <div style="flex:1">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span style="font-size:13.5px;font-weight:700;color:#ffffff">${tpl.title}</span>
                    <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:rgba(255,255,255,0.06);color:${tpl.color};border:1px solid ${tpl.color}44">${tpl.badge}</span>
                  </div>
                  <p style="font-size:11.5px;color:#9ca3af;margin:5px 0 0;line-height:1.45">${tpl.desc}</p>
                </div>
                <button class="hub-btn-open-proj" data-load-template="${tpl.key}" style="padding:7px 14px;font-size:11.5px;white-space:nowrap;flex-shrink:0">
                  Cargar Escenario
                </button>
              </div>
            `).join('')}
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-tpl-footer">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-tpl-catalog').onclick = close;
      modal.querySelector('#btn-close-tpl-footer').onclick = close;

      modal.querySelectorAll('[data-load-template]').forEach(btn => {
        btn.onclick = () => {
          const tplKey = btn.dataset.loadTemplate;
          close();
          this.hide();
          if (window.app && window.app.engine && typeof TopologyTemplates !== 'undefined') {
            window.app.saveUndoSnapshot?.();
            TopologyTemplates.loadTemplate(window.app.engine, tplKey);
            window.app.selectedNode = null;
            window.app.updatePropertiesUI?.(null);
            window.app.updateOutlinerUI?.();
            window.app.updateSceneStats?.();
            window.app.updateDiagnosticsUI?.();
            setTimeout(() => {
              window.app.canvasRenderer?.resizeCanvas();
              window.app.canvasRenderer?.zoomFit();
              window.app.canvasRenderer?.render();
            }, 60);
            const found = PRACTICE_TEMPLATES_CATALOG.find(t => t.key === tplKey);
            window.app._showToast?.(`🌐 Plantilla cargada: ${found ? found.title : tplKey}`, 'success');
            if (window.collaborationEngine && window.collaborationEngine.pushLocalTopologyChange) {
              window.collaborationEngine.pushLocalTopologyChange();
            }
          }
        };
      });
    }

    /* ------------------------------------------------------------------------
       MAIN RENDER
       ------------------------------------------------------------------------ */
    render() {
      let hubEl = document.getElementById('home-hub-view');
      if (!hubEl) {
        hubEl = document.createElement('div');
        hubEl.id = 'home-hub-view';
        document.body.prepend(hubEl);
      }

      const isLoggedIn = window.authManager && window.authManager.isLoggedIn();
      if (!isLoggedIn) {
        this.renderLandingView(hubEl);
      } else {
        this.renderDashboardView(hubEl);
        if (window.authManager && window.authManager.applyLanguageToUI) {
          window.authManager.applyLanguageToUI(window.authManager.getLanguage());
        }
      }
    }

    /* ------------------------------------------------------------------------
       STATE A: LOGGED-OUT LANDING GATEWAY
       ------------------------------------------------------------------------ */
    renderLandingView(hubEl) {
      hubEl.innerHTML = `
        <header class="hub-topbar">
          <div class="hub-brand">
            <div class="blender-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C8.5 2 5.5 4 4 7L10.5 10.8C10.9 9.8 11.9 9.2 13 9.2C14.7 9.2 16 10.5 16 12.2C16 13.9 14.7 15.2 13 15.2C11.9 15.2 10.9 14.6 10.5 13.6L4 17.4C5.5 20.4 8.5 22.4 12 22.4C17.7 22.4 22.4 17.7 22.4 12C22.4 6.3 17.7 2 12 2Z" fill="#EA7600"/>
                <circle cx="13" cy="12.2" r="2.2" fill="#265787"/>
              </svg>
            </div>
            <span class="hub-brand-title">JASPE NETWORK SUITE</span>
          </div>

          <div style="display:flex;align-items:center;gap:12px;">
            <button class="btn-enter-lan" id="btn-topbar-lan">
              <span class="lan-pulse-dot"></span>
              Acceso Rápido LAN
            </button>
            <button class="btn-enter-guest" id="btn-topbar-guest">
              Entrar como Invitado
            </button>
          </div>
        </header>

        <main class="hub-landing-container">
          <div class="hub-landing-grid">
            <div class="hub-landing-left">
              <div class="landing-badge">GOD EDITION • CCNA / CCNP • BLENDER DARK</div>
              <h1 class="landing-main-title">
                Simulador Profesional de Redes <span>Cisco</span>
              </h1>
              <p class="landing-main-desc">
                Diseña topologías complejas, cablea interfaces físicas modulares, inspecciona tramas en vivo con Wireshark y colabora en tiempo real sin límites de rendimiento.
              </p>

              <div class="landing-features-list">
                <div class="landing-feature-row">
                  <span class="landing-feature-bullet">✓</span>
                  <span>Routers Cisco ISR 2911, Switches Catalyst 24/48P, fibra SFP y terminales Seriales.</span>
                </div>
                <div class="landing-feature-row">
                  <span class="landing-feature-bullet">✓</span>
                  <span>Vistas simultáneas: Lógica 2D didáctica, Modelos 3D realistas y Racks de 19".</span>
                </div>
                <div class="landing-feature-row">
                  <span class="landing-feature-bullet">✓</span>
                  <span>Analizador Wireshark con decodificación de 7 capas del Modelo OSI.</span>
                </div>
                <div class="landing-feature-row">
                  <span class="landing-feature-bullet">✓</span>
                  <span>Soporte híbrido: Colaboración Remota Online y Red Local LAN para laboratorios.</span>
                </div>
              </div>

              <div class="lan-access-card">
                <div class="lan-access-header">
                  <span class="lan-access-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>
                    Modo Laboratorio Escolar (Sin Internet / Red LAN)
                  </span>
                  <span class="lan-badge-indicator">
                    <span class="lan-pulse-dot"></span>
                    Subred Local
                  </span>
                </div>
                <p class="lan-access-desc">
                  Conecta todas las computadoras del laboratorio en la red local: una estación se asigna permanentemente como MÁSTER del docente y las demás ingresan automáticamente como estaciones de estudiantes.
                </p>
                <div class="lan-access-actions">
                  <button class="btn-enter-lan" id="btn-hero-lan">
                    ⚡ Iniciar en Modo Offline / Red LAN
                  </button>
                  <button class="btn-enter-guest" id="btn-hero-guest">
                    Explorar como Invitado (Sin Cuenta)
                  </button>
                </div>
              </div>
            </div>

            <div class="hub-landing-right">
              <div class="auth-panel-box">
                <div class="auth-tabs-nav">
                  <button class="auth-tab-btn ${this.activeAuthTab === 'login' ? 'active' : ''}" id="tab-btn-login">
                    Iniciar Sesión
                  </button>
                  <button class="auth-tab-btn ${this.activeAuthTab === 'register' ? 'active' : ''}" id="tab-btn-register">
                    Registrarse
                  </button>
                </div>

                <!-- TAB 1: LOGIN -->
                <div class="auth-tab-content ${this.activeAuthTab === 'login' ? '' : 'hidden'}" id="content-tab-login">
                  <button type="button" class="btn-google-auth" id="btn-google-login-action">
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                    </svg>
                    <span>Continuar con Google</span>
                  </button>

                  <div class="auth-divider">
                    <span>O con tu usuario y contraseña</span>
                  </div>

                  <div class="auth-error-msg" id="login-error-msg"></div>

                  <form id="form-login-credentials" onsubmit="return false;">
                    <div class="auth-form-group">
                      <label class="auth-label">Usuario o Correo</label>
                      <input type="text" class="auth-input" id="login-input-user" placeholder="Tu @usuario o correo registrado" required>
                    </div>

                    <div class="auth-form-group" style="margin-top:10px">
                      <label class="auth-label">Contraseña</label>
                      <input type="password" class="auth-input" id="login-input-pass" placeholder="••••••••" required>
                    </div>

                    <button type="submit" class="btn-auth-submit" id="btn-submit-login" style="margin-top:18px">
                      Iniciar Sesión
                    </button>
                  </form>

                  <div style="text-align:center;font-size:11.5px;color:#888888;margin-top:4px">
                    ¿No tienes cuenta? <a href="#" id="link-goto-register" style="color:#ffaa55;text-decoration:none;font-weight:700">Regístrate gratis</a>
                  </div>
                </div>

                <!-- TAB 2: REGISTER -->
                <div class="auth-tab-content ${this.activeAuthTab === 'register' ? '' : 'hidden'}" id="content-tab-register">
                  <button type="button" class="btn-google-auth" id="btn-google-reg-action">
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                    </svg>
                    <span>Registrarse con Google</span>
                  </button>

                  <div class="auth-divider">
                    <span>O completa tu registro</span>
                  </div>

                  <div class="auth-error-msg" id="reg-error-msg"></div>

                  <form id="form-register-user" onsubmit="return false;">
                    <div class="auth-form-group">
                      <label class="auth-label">Nombre Completo</label>
                      <input type="text" class="auth-input" id="reg-input-fullname" placeholder="Ej. Alejandro Rodríguez" required>
                    </div>

                    <div class="auth-form-group" style="margin-top:8px">
                      <label class="auth-label">Nombre de Usuario (@username)</label>
                      <input type="text" class="auth-input" id="reg-input-username" placeholder="Ej. alex_redes" required>
                    </div>

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                      <div class="auth-form-group">
                        <label class="auth-label">Contraseña</label>
                        <input type="password" class="auth-input" id="reg-input-pass" placeholder="••••••••" required>
                      </div>
                      <div class="auth-form-group">
                        <label class="auth-label">Confirmar Contraseña</label>
                        <input type="password" class="auth-input" id="reg-input-pass-confirm" placeholder="••••••••" required>
                      </div>
                    </div>

                    <div class="auth-form-group" style="margin-top:8px">
                      <label class="auth-label">Rol Principal</label>
                      <div class="auth-roles-selector" id="reg-roles-selector">
                        <div class="auth-role-option" data-role="estudiante">
                          <span class="auth-role-title">Estudiante</span>
                          <span class="auth-role-desc">Aulas y Tareas</span>
                        </div>
                        <div class="auth-role-option" data-role="docente">
                          <span class="auth-role-title">Docente</span>
                          <span class="auth-role-desc">Observador y Notas</span>
                        </div>
                        <div class="auth-role-option active" data-role="profesional">
                          <span class="auth-role-title">Particular</span>
                          <span class="auth-role-desc">Proyectos Libres</span>
                        </div>
                      </div>
                    </div>

                    <button type="submit" class="btn-auth-submit" id="btn-submit-reg" style="margin-top:14px">
                      Crear Cuenta e Iniciar
                    </button>
                  </form>

                  <div style="text-align:center;font-size:11.5px;color:#888888;margin-top:4px">
                    ¿Ya tienes cuenta? <a href="#" id="link-goto-login" style="color:#ffaa55;text-decoration:none;font-weight:700">Inicia sesión aquí</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      `;

      this.bindLandingEvents(hubEl);
    }

    bindLandingEvents(hubEl) {
      const tabLogin = hubEl.querySelector('#tab-btn-login');
      const tabReg = hubEl.querySelector('#tab-btn-register');
      const contentLogin = hubEl.querySelector('#content-tab-login');
      const contentReg = hubEl.querySelector('#content-tab-register');

      const setTab = (tab) => {
        this.activeAuthTab = tab;
        if (tab === 'login') {
          tabLogin.classList.add('active');
          tabReg.classList.remove('active');
          contentLogin.classList.remove('hidden');
          contentReg.classList.add('hidden');
        } else {
          tabReg.classList.add('active');
          tabLogin.classList.remove('active');
          contentReg.classList.remove('hidden');
          contentLogin.classList.add('hidden');
        }
      };

      if (tabLogin) tabLogin.onclick = () => setTab('login');
      if (tabReg) tabReg.onclick = () => setTab('register');

      const linkToReg = hubEl.querySelector('#link-goto-register');
      if (linkToReg) linkToReg.onclick = (e) => { e.preventDefault(); setTab('register'); };
      const linkToLogin = hubEl.querySelector('#link-goto-login');
      if (linkToLogin) linkToLogin.onclick = (e) => { e.preventDefault(); setTab('login'); };

      let regRole = 'profesional';
      hubEl.querySelectorAll('#reg-roles-selector .auth-role-option').forEach(opt => {
        opt.onclick = () => {
          hubEl.querySelectorAll('#reg-roles-selector .auth-role-option').forEach(o => o.classList.remove('active'));
          opt.classList.add('active');
          regRole = opt.dataset.role;
        };
      });

      const btnGoogleLogin = hubEl.querySelector('#btn-google-login-action');
      if (btnGoogleLogin) btnGoogleLogin.onclick = () => window.authManager.openGoogleSignInWindow('profesional');

      const btnGoogleReg = hubEl.querySelector('#btn-google-reg-action');
      if (btnGoogleReg) btnGoogleReg.onclick = () => window.authManager.openGoogleSignInWindow(regRole);

      const enterLan = async () => {
        await window.authManager.loginLanMode();
        this.render();
      };
      const btnTopLan = hubEl.querySelector('#btn-topbar-lan');
      if (btnTopLan) btnTopLan.onclick = enterLan;
      const btnHeroLan = hubEl.querySelector('#btn-hero-lan');
      if (btnHeroLan) btnHeroLan.onclick = enterLan;

      const enterGuest = () => {
        window.authManager.loginGuestMode();
        this.render();
      };
      const btnTopGuest = hubEl.querySelector('#btn-topbar-guest');
      if (btnTopGuest) btnTopGuest.onclick = enterGuest;
      const btnHeroGuest = hubEl.querySelector('#btn-hero-guest');
      if (btnHeroGuest) btnHeroGuest.onclick = enterGuest;

      const formLogin = hubEl.querySelector('#form-login-credentials');
      if (formLogin) {
        formLogin.onsubmit = async () => {
          const user = hubEl.querySelector('#login-input-user').value.trim();
          const pass = hubEl.querySelector('#login-input-pass').value;
          const errBox = hubEl.querySelector('#login-error-msg');
          const res = await window.authManager.loginWithCredentials(user, pass);
          if (res.success) {
            errBox.classList.remove('show');
            this.render();
          } else {
            errBox.innerText = res.message;
            errBox.classList.add('show');
          }
        };
      }

      const formReg = hubEl.querySelector('#form-register-user');
      if (formReg) {
        formReg.onsubmit = async () => {
          const fullname = hubEl.querySelector('#reg-input-fullname').value.trim();
          const username = hubEl.querySelector('#reg-input-username').value.trim();
          const pass = hubEl.querySelector('#reg-input-pass').value;
          const passConfirm = hubEl.querySelector('#reg-input-pass-confirm').value;
          const errBox = hubEl.querySelector('#reg-error-msg');

          const res = await window.authManager.registerNewUser({
            fullName: fullname,
            username,
            password: pass,
            confirmPassword: passConfirm,
            role: regRole,
            avatar: 'avatar-1'
          });

          if (res.success) {
            errBox.classList.remove('show');
            this.render();
          } else {
            errBox.innerText = res.message;
            errBox.classList.add('show');
          }
        };
      }
    }

    /* ------------------------------------------------------------------------
       STATE B: ROLE-SPECIFIC LOGGED-IN DASHBOARD
       ------------------------------------------------------------------------ */
    renderDashboardView(hubEl) {
      const u = window.authManager.getCurrentUser() || { fullName: 'Usuario', username: 'usuario', role: 'profesional' };
      const projects = this.getProjects();
      const t = window.authManager.getTranslations ? window.authManager.getTranslations() : { hubWelcome: 'Bienvenido' };

      const isGuest = Boolean(u.isGuest || u.role === 'invitado');
      const isLan = Boolean(u.isLanMode);
      const isMasterLan = Boolean(isLan && (u.isMasterStation || window.authManager.isThisStationPermanentMaster()));
      const isTeacher = !isGuest && (u.role === 'docente' || isMasterLan);
      const isStudent = !isGuest && !isTeacher && (u.role === 'estudiante' || isLan);

      let roleLabel = 'Usuario Particular';
      let roleBadgeClass = 'role-badge-profesional';

      if (isMasterLan) {
        roleLabel = 'Puesto MÁSTER Permanente (Docente LAN)';
        roleBadgeClass = 'role-badge-docente';
      } else if (isLan) {
        roleLabel = `Estación de Alumno en Red LAN (${u.username})`;
        roleBadgeClass = 'role-badge-lan';
      } else if (isGuest) {
        roleLabel = 'Modo Invitado';
        roleBadgeClass = 'role-badge-profesional';
      } else if (isTeacher) {
        roleLabel = 'Docente / Profesor';
        roleBadgeClass = 'role-badge-docente';
      } else if (isStudent) {
        roleLabel = 'Estudiante';
        roleBadgeClass = 'role-badge-estudiante';
      }

      // STRICT ROLE MATRIX:
      // - Colaboración y Amigos: ONLY Online Particular & Online Student (!isGuest && !isLan && !isTeacher)
      // - Plantillas de Práctica: Guest, LAN Student, Online Student, Online Particular (!isTeacher)
      // - Guía / Onboarding: Everyone EXCEPT Teachers & LAN Master (!isTeacher)
      const showCollabCard = !isGuest && !isLan && !isTeacher;
      const showTemplatesCard = !isTeacher;
      const showOnboardingBtn = !isTeacher;

      let roleCardsHtml = '';
      if (isGuest) {
        roleCardsHtml = '';
      } else if (isTeacher) {
        const classCardTitle = isLan ? 'Mis Aulas y Estaciones LAN' : 'Aulas Virtuales y Observador';
        const classCardDesc = isLan
          ? 'Revisa en vivo todas las estaciones conectadas al laboratorio, organiza grupos de 2 o más computadoras y supervisa en modo solo lectura.'
          : 'Crea, edita o elimina aulas virtuales, organiza equipos de trabajo, expulsa alumnos y supervisa sus topologías en tiempo real.';

        roleCardsHtml = `
          <div class="hub-action-card" id="hub-card-classroom-teacher" style="border-color:#3880c8;background:linear-gradient(135deg, #1b2636 0%, #171f2c 100%)">
            <div class="hub-card-icon" style="background:rgba(56,128,200,0.25);color:#7ab8f5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </div>
            <h4 class="hub-card-title">${classCardTitle}</h4>
            <p class="hub-card-desc">${classCardDesc}</p>
          </div>

          <div class="hub-action-card" id="hub-card-gradebook" style="border-color:#22c55e;background:linear-gradient(135deg, #192b20 0%, #152219 100%)">
            <div class="hub-card-icon" style="background:rgba(34,197,94,0.25);color:#4ade80">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
            </div>
            <h4 class="hub-card-title">Tablero de Calificaciones</h4>
            <p class="hub-card-desc">Evalúa entregas de laboratorio, asigna o borra calificaciones cuantitativas, redacta feedback y gestiona la nómina.</p>
          </div>
        `;
      } else if (isStudent) {
        const studentClassDesc = isLan
          ? 'Revisa tu vinculación automática con la estación Máster del laboratorio y trabaja en tiempo real con tus compañeros de grupo.'
          : 'Únete al aula virtual de tu docente mediante código de acceso y trabaja en vivo junto a tus compañeros de equipo asignados.';

        roleCardsHtml = `
          <div class="hub-action-card" id="hub-card-classroom-student" style="border-color:#3880c8;background:linear-gradient(135deg, #1b2636 0%, #171f2c 100%)">
            <div class="hub-card-icon" style="background:rgba(56,128,200,0.25);color:#7ab8f5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            </div>
            <h4 class="hub-card-title">Mis Aulas y Tareas</h4>
            <p class="hub-card-desc">${studentClassDesc}</p>
          </div>

          <div class="hub-action-card" id="hub-card-student-grades" style="border-color:#22c55e;background:linear-gradient(135deg, #192b20 0%, #152219 100%)">
            <div class="hub-card-icon" style="background:rgba(34,197,94,0.25);color:#4ade80">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </div>
            <h4 class="hub-card-title">Mis Calificaciones y Feedback</h4>
            <p class="hub-card-desc">Consulta tus notas oficiales y las observaciones pedagógicas registradas por tu docente.</p>
          </div>
        `;
      }

      const projectsListHtml = projects.length > 0 ? projects.map(p => `
        <div class="hub-project-item">
          <div class="hub-project-meta">
            <span class="hub-project-name">${this.escapeHtml(p.name)}</span>
            <span class="hub-project-details">${p.nodesCount || 0} dispositivos • ${p.linksCount || 0} cables • Guardado: ${new Date(p.updatedAt).toLocaleString()}</span>
          </div>
          <div class="hub-project-actions">
            <button class="hub-btn-open-proj" data-action="load" data-id="${p.id}">Abrir</button>
            <button class="hub-section-action-btn" data-action="delete" data-id="${p.id}" title="Eliminar">🗑</button>
          </div>
        </div>
      `).join('') : `
        <div style="text-align:center;padding:24px 16px;background:var(--blender-dark-850,#181818);border:1px dashed var(--blender-border-light,#333);border-radius:6px;color:var(--text-secondary,#888888);font-size:12px">
          No hay proyectos guardados en esta sesión todavía. Diseña una topología en el lienzo y pulsa «Guardar Proyecto Actual».
        </div>
      `;

      let connectivityStatusHtml = '';
      if (isGuest) {
        connectivityStatusHtml = `<span style="color:#94a3b8">○ Modo Invitado (Sesión local temporal en memoria — sin funciones de red ni almacenamiento permanente)</span>`;
      } else if (isMasterLan) {
        connectivityStatusHtml = `<span style="color:#38bdf8">★ Estación MÁSTER Permanente en Red Local LAN (Supervisión de alumnos y transmisión de clase activas)</span>`;
      } else if (isLan) {
        connectivityStatusHtml = `<span style="color:#4ade80">● Conectado a Red Local LAN del Laboratorio (Vinculado automáticamente con el puesto Máster)</span>`;
      } else {
        connectivityStatusHtml = `<span style="color:#4ade80">● Cuenta en Línea Activa (Proyectos aislados por usuario y sincronización remota en vivo)</span>`;
      }

      hubEl.innerHTML = `
        <header class="hub-topbar">
          <div class="hub-brand">
            <div class="blender-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C8.5 2 5.5 4 4 7L10.5 10.8C10.9 9.8 11.9 9.2 13 9.2C14.7 9.2 16 10.5 16 12.2C16 13.9 14.7 15.2 13 15.2C11.9 15.2 10.9 14.6 10.5 13.6L4 17.4C5.5 20.4 8.5 22.4 12 22.4C17.7 22.4 22.4 17.7 22.4 12C22.4 6.3 17.7 2 12 2Z" fill="#EA7600"/>
                <circle cx="13" cy="12.2" r="2.2" fill="#265787"/>
              </svg>
            </div>
            <span class="hub-brand-title">JASPE NETWORK SUITE</span>
          </div>

          <div style="display:flex;align-items:center;gap:14px;">
            <button class="hub-btn-open-proj" id="hub-btn-goto-canvas" style="display:flex;align-items:center;gap:8px;padding:7px 16px;font-size:12.5px;background:#265787;border-color:#3880c8">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              Ir al Lienzo de Simulación
            </button>
            <div id="hub-dashboard-user-slot" style="display:flex;align-items:center;min-width:36px;height:36px;position:relative;z-index:999"></div>
          </div>
        </header>

        <main class="hub-main-container">
          ${window.collaborationEngine?.isReceivingTeacherBroadcast ? `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;background:rgba(14,165,233,0.14);border:1.5px solid #38bdf8;border-radius:8px;padding:12px 16px;margin-bottom:14px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:10px">
                <span style="width:10px;height:10px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444;display:inline-block"></span>
                <div>
                  <div style="font-size:13px;font-weight:700;color:#ffffff">📡 Clase Explicativa en Vivo Activa</div>
                  <div style="font-size:11.5px;color:#bae6fd">El docente <strong>${this.escapeHtml(window.collaborationEngine._activeTeacherName || 'Docente')}</strong> está transmitiendo su pantalla en este momento.</div>
                </div>
              </div>
              <button class="hub-btn-open-proj" id="btn-hub-return-to-class" style="background:#0284c7;padding:8px 16px;font-size:12px;font-weight:700">
                📺 Volver a la Clase en Vivo
              </button>
            </div>
          ` : ''}
          <div class="hub-hero-banner">
            <div>
              <h2 class="hub-greeting-title">${t.hubWelcome || 'Bienvenido'}, ${this.escapeHtml(u.fullName || u.username)}</h2>
              <div class="hub-greeting-subtitle">
                <span>Estado: <strong class="${roleBadgeClass}" style="padding:2px 8px;border-radius:3px">${this.escapeHtml(roleLabel)}</strong></span>
              </div>
            </div>
            ${showOnboardingBtn ? `
            <div>
              <button class="hub-section-action-btn" id="hub-btn-tutorial" style="border-color:var(--blender-orange);color:var(--text-primary);padding:7px 14px;font-size:12px">
                ✦ Guía y Onboarding Interactivo
              </button>
            </div>
            ` : ''}
          </div>

          <div class="hub-actions-grid">
            <div class="hub-action-card card-primary" id="hub-card-new-project">
              <div class="hub-card-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              </div>
              <h4 class="hub-card-title">Nuevo Proyecto en Blanco</h4>
              <p class="hub-card-desc">Inicia un diseño limpio desde cero con routers Cisco, switches Catalyst y racks de 19 pulgadas.</p>
            </div>

            ${showCollabCard ? `
            <div class="hub-action-card" id="hub-card-collab">
              <div class="hub-card-icon" style="background:rgba(168,85,247,0.25);color:#c084fc">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              </div>
              <h4 class="hub-card-title">Colaboración y Amigos</h4>
              <p class="hub-card-desc">Agrega amigos reales por @username, comparte salas remotas online y editen juntos el mismo proyecto en tiempo real.</p>
            </div>
            ` : ''}

            ${showTemplatesCard ? `
            <div class="hub-action-card" id="hub-card-templates">
              <div class="hub-card-icon" style="background:rgba(6,182,212,0.25);color:#67e8f9">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
              </div>
              <h4 class="hub-card-title">Plantillas de Práctica</h4>
              <p class="hub-card-desc">Abre topologías preconfiguradas listas para probar: Estrella LAN, OSPF, VLANs 802.1Q, STP, DMZ y Campus Core.</p>
            </div>
            ` : ''}

            ${roleCardsHtml}
          </div>

          <div class="hub-content-columns">
            <div class="hub-section-block">
              <div class="hub-section-header">
                <span class="hub-section-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                  Mis Proyectos Recientes
                </span>
                <button class="hub-section-action-btn" id="hub-btn-save-current">Guardar Proyecto Actual</button>
              </div>

              <div class="hub-projects-list" id="hub-projects-container">
                ${projectsListHtml}
              </div>
            </div>

            <div class="hub-section-block">
              <div class="hub-section-header">
                <span class="hub-section-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                  Estado de la Sesión
                </span>
                <button class="hub-section-action-btn" id="hub-btn-logout-alt" style="border-color:#ef4444;color:#f87171">
                  ${isGuest ? 'Salir de Modo Invitado' : (isLan ? 'Salir de Sesión LAN' : 'Cerrar Sesión')}
                </button>
              </div>

              <div style="display:flex;flex-direction:column;gap:12px;font-size:12px;color:var(--text-secondary,#cccccc);line-height:1.5">
                <div style="background:var(--blender-dark-850,#242424);padding:12px;border-radius:6px;border:1px solid var(--blender-border-light,#333)">
                  <strong style="color:var(--text-primary,#ffffff);display:block;margin-bottom:4px">Modo de Operación:</strong>
                  ${connectivityStatusHtml}
                </div>
                <div style="background:var(--blender-dark-850,#242424);padding:12px;border-radius:6px;border:1px solid var(--blender-border-light,#333)">
                  <strong style="color:var(--text-primary,#ffffff);display:block;margin-bottom:4px">Identidad Activa:</strong>
                  ${this.escapeHtml(u.fullName)} ${isGuest ? '' : `(<strong>@${this.escapeHtml(u.username)}</strong>)`}
                </div>
              </div>
            </div>
          </div>
        </main>
      `;

      this.bindDashboardEvents(hubEl);
    }

    bindDashboardEvents(hubEl) {
      const userSlot = hubEl.querySelector('#hub-dashboard-user-slot');
      if (userSlot && window.authManager) {
        window.authManager.renderWidgetInto(userSlot, 'hub');
      }

      const btnGo = hubEl.querySelector('#hub-btn-goto-canvas');
      if (btnGo) btnGo.onclick = () => this.hide();

      const btnReturnClass = hubEl.querySelector('#btn-hub-return-to-class');
      if (btnReturnClass) {
        btnReturnClass.onclick = () => {
          this.hide();
          window.collaborationEngine?.sendRaw({ type: 'REQUEST_JOIN_ACTIVE_BROADCAST' });
        };
      }

      const btnLogoutAlt = hubEl.querySelector('#hub-btn-logout-alt');
      if (btnLogoutAlt) {
        btnLogoutAlt.onclick = () => {
          window.authManager.logout();
        };
      }

      const cardNew = hubEl.querySelector('#hub-card-new-project');
      if (cardNew) {
        cardNew.onclick = () => {
          if (window.classroomManager && window.classroomManager.isObservingStudent) {
            window.classroomManager.exitSupervisionCleanly();
          }
          if (window.app && window.app.engine) {
            window.app.engine.nodes.clear();
            window.app.engine.links = [];
            window.app.engine.packetQueue = [];
            window.app.engine.packetHistory = [];
            if (window.app.engine.notes) window.app.engine.notes = [];
            if (window.app.engine.conduits) window.app.engine.conduits.clear();
            window.app.selectedNode = null;
            window.app.updatePropertiesUI?.(null);
            window.app.updateOutlinerUI?.();
            window.app.updateSceneStats?.();
            window.app.updateDiagnosticsUI?.();
            if (window.app.canvasRenderer) {
              window.app.canvasRenderer.centerOrigin();
              window.app.canvasRenderer.render();
            }
          }
          this.hide();
          if (window.collaborationEngine && window.collaborationEngine.pushLocalTopologyChange) {
            window.collaborationEngine.pushLocalTopologyChange();
          }
        };
      }

      const cardCollab = hubEl.querySelector('#hub-card-collab');
      if (cardCollab) {
        cardCollab.onclick = () => {
          if (window.collaborationEngine) window.collaborationEngine.showModal();
        };
      }

      const cardTemplates = hubEl.querySelector('#hub-card-templates');
      if (cardTemplates) {
        cardTemplates.onclick = () => this.showTemplatesCatalogModal();
      }

      const cardClassTeacher = hubEl.querySelector('#hub-card-classroom-teacher');
      if (cardClassTeacher) {
        cardClassTeacher.onclick = () => {
          if (window.classroomManager) window.classroomManager.showTeacherModal();
        };
      }

      const cardGradebook = hubEl.querySelector('#hub-card-gradebook');
      if (cardGradebook) {
        cardGradebook.onclick = () => {
          if (window.classroomManager) window.classroomManager.showGradebookModal();
        };
      }

      const cardClassStudent = hubEl.querySelector('#hub-card-classroom-student');
      if (cardClassStudent) {
        cardClassStudent.onclick = () => {
          if (window.classroomManager) window.classroomManager.showStudentClassroomModal();
        };
      }

      const cardStudentGrades = hubEl.querySelector('#hub-card-student-grades');
      if (cardStudentGrades) {
        cardStudentGrades.onclick = () => {
          if (window.classroomManager) window.classroomManager.showStudentGradesModal();
        };
      }

      const btnTutorial = hubEl.querySelector('#hub-btn-tutorial');
      if (btnTutorial) {
        btnTutorial.onclick = () => {
          this.hide();
          if (window.onboardingTutorial) window.onboardingTutorial.start();
        };
      }

      const btnSaveCurrent = hubEl.querySelector('#hub-btn-save-current');
      if (btnSaveCurrent) {
        btnSaveCurrent.onclick = () => {
          const name = prompt('Nombre para guardar este proyecto:', 'Diseño de Red ' + new Date().toLocaleDateString());
          if (name && name.trim()) this.saveCurrentAsProject(name);
        };
      }

      hubEl.querySelectorAll('[data-action="load"]').forEach(btn => {
        btn.onclick = () => this.loadProject(btn.dataset.id);
      });

      hubEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
        btn.onclick = () => this.deleteProject(btn.dataset.id);
      });
    }

    escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  }

  window.HomeHubManager = HomeHubManager;
  window.homeHub = new HomeHubManager();
})(window);
