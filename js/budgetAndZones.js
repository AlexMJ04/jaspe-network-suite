/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - NATIVE CAD ZONES & TECHNICAL EXPORT SUITE
   - Architectural Zone / Department Segmentation & Selective PDF/PNG Export
   - Full Native Window Architecture (Latia 0.x Dark Theme)
   - Real-time Technical Viewport with Crisp Architectural CAD Grid, Zoom & Pan
   - Custom Department Box Drawing Tool with Native Titling Dialog & Palette
   - Zero Clutter on Main Canvas (CAD Zones render exclusively in CAD suite)
   - High-Resolution Selective PDF/PNG Export with Complete IPv4 Data Tables
   - Full BOM & Structured Cabling Metraje Engine with Real Market Research
   - Strict Hierarchical Budget Breakdown (Routers First)
   - Official Vector SVG Icon Palette (Zero Vibecoding Emojis)
   ========================================================================== */

const CAD_ICONS = {
  cadRuler: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.3 8.7 8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4Z"/><path d="m14.5 3.5 2 2"/><path d="m11.5 6.5 2 2"/><path d="m8.5 9.5 2 2"/><path d="m5.5 12.5 2 2"/></svg>`,
  plus: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
  building: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>`,
  draw: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
  edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
  trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`,
  zoomIn: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`,
  zoomOut: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`,
  target: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>`,
  print: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>`,
  download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
  pdf: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`,
  image: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`,
  stats: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
  globe: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
  dollar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
  router: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="2" ry="2"></rect><circle cx="6" cy="12" r="1"></circle><circle cx="10" cy="12" r="1"></circle><circle cx="14" cy="12" r="1"></circle><line x1="18" y1="12" x2="18.01" y2="12"></line></svg>`,
  switch: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="m8 10-2 2 2 2"></path><path d="m16 10 2 2-2 2"></path><line x1="10" y1="12" x2="14" y2="12"></line></svg>`,
  wifi: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>`,
  shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
  server: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>`,
  pc: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
  cable: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 11h16"></path><path d="M4 11v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"></path><path d="M8 7V4"></path><path d="M16 7V4"></path><path d="M8 11V7h8v4"></path></svg>`
};

class BudgetAndZoneManager {
  constructor(app) {
    this.app = app;
    // User-created zones (stored in localStorage, clean by default)
    this.zones = this._loadSavedZones();
    this.activeZoneId = 'all';

    // Preview Canvas Navigation & Viewport Transform State
    this.previewZoom = 1.0;
    this.previewPan = { x: 0, y: 0 };
    this.isPanning = false;
    this.panStartMouse = { x: 0, y: 0 };
    this.panStartOffset = { x: 0, y: 0 };

    // Interactive Drawing Tool State
    this.isDrawingZoneMode = false;
    this.isDrawingDrag = false;
    this.drawStartCanvas = null;
    this.drawCurrentCanvas = null;
    this.pendingZoneBox = null;
    this.zoneToRename = null;

    // Viewport transform cache for accurate coordinate conversions
    this._transformCache = {
      targetW: 1920,
      targetH: 1080,
      boxCenterX: 0,
      boxCenterY: 0,
      effectiveScale: 1.0
    };

    // Output settings
    this.exportFormat = 'pdf'; // 'pdf' or 'png'
    this.orientation = 'landscape'; // 'landscape' or 'portrait'
    this.includeGrid = true;
    this.includeBlueprint = true;
    this.includeWifi = true;
    this.includeTitleBlock = true;
    this.includeIpTable = true;

    // Real-Time Online Market Pricing Engine
    this.marketPricing = {};
    this.marketSyncStatus = 'offline';
    this.lastMarketSync = null;
    this._initMarketPricing();

    // Event listeners references
    this._escListener = null;
    this._boundMouseMove = null;
    this._boundMouseUp = null;
  }

  // -------------------------------------------------------------------------
  // 0. LOCAL STORAGE PERSISTENCE
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // REAL-TIME ONLINE MARKET PRICING ENGINE
  // -------------------------------------------------------------------------
  _initMarketPricing() {
    this.syncMarketPrices(false);
    window.addEventListener('online', () => {
      console.log('[Jaspe BOM] Conexión a Internet establecida. Actualizando precios de mercado...');
      this.syncMarketPrices(true).then(() => {
        const modal = document.getElementById('modal-budget-bom');
        if (modal && modal.style.display !== 'none' && !modal.classList.contains('hidden')) {
          this.renderBudgetModal();
        }
      });
    });
    window.addEventListener('offline', () => {
      console.log('[Jaspe BOM] Modo sin conexión activado.');
      this.marketSyncStatus = 'offline';
      this._updateSyncBadgeUI();
    });
  }

  async syncMarketPrices(force = false) {
    const CACHE_KEY = 'jaspe_market_pricing_cache';
    let cached = null;
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch (e) { }

    const now = Date.now();
    // Cache validity: 10 minutes unless forced
    if (!force && cached && cached.items && (now - (cached.lastSync || 0) < 600000)) {
      this.marketPricing = cached.items;
      this.marketSyncStatus = navigator.onLine ? 'online' : 'offline';
      this.lastMarketSync = cached.lastSync;
      return this.marketPricing;
    }

    if (navigator.onLine) {
      try {
        const resp = await fetch('data/market_prices.json?t=' + now);
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.items) {
            this.marketPricing = data.items;
            this.marketSyncStatus = 'online';
            this.lastMarketSync = now;
            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify({
                lastSync: now,
                items: data.items,
                version: data.version || 'latest'
              }));
            } catch (e) { }
            this._updateSyncBadgeUI();
            return this.marketPricing;
          }
        }
      } catch (err) {
        console.warn('[Jaspe BOM] Error consultando índice de mercado en línea:', err);
      }
    }

    if (cached && cached.items) {
      this.marketPricing = cached.items;
      this.lastMarketSync = cached.lastSync;
    }
    this.marketSyncStatus = navigator.onLine ? 'online' : 'offline';
    this._updateSyncBadgeUI();
    return this.marketPricing;
  }

  _updateSyncBadgeUI() {
    const badge = document.getElementById('budget-sync-badge');
    const text = document.getElementById('budget-sync-text');
    if (!badge || !text) return;
    const isOnline = navigator.onLine && (this.marketSyncStatus === 'online' || this.marketSyncStatus === 'online_cached');
    if (isOnline) {
      badge.style.background = 'rgba(16,185,129,0.12)';
      badge.style.borderColor = '#059669';
      badge.style.color = '#10b981';
      badge.title = 'Conectado a Internet: Precios de mercado sincronizados en tiempo real. Clic para forzar actualización.';
      const dot = badge.querySelector('span:first-child');
      if (dot) {
        dot.style.background = '#10b981';
        dot.style.boxShadow = '0 0 6px #10b981';
      }
      text.innerText = 'En línea • Precios de mercado sincronizados';
    } else {
      badge.style.background = 'rgba(100,116,139,0.15)';
      badge.style.borderColor = '#475569';
      badge.style.color = '#94a3b8';
      badge.title = 'Sin conexión a Internet: Operando con catálogo local persistente.';
      const dot = badge.querySelector('span:first-child');
      if (dot) {
        dot.style.background = '#64748b';
        dot.style.boxShadow = 'none';
      }
      text.innerText = 'Sin conexión • Catálogo local';
    }
  }

  _loadSavedZones() {
    try {
      const data = localStorage.getItem('jaspe_cad_zones');
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error loading saved CAD zones:', e);
    }
    return [];
  }

  _saveZones() {
    try {
      localStorage.setItem('jaspe_cad_zones', JSON.stringify(this.zones));
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
    } catch (e) {
      console.warn('Error saving CAD zones:', e);
    }
  }

  // -------------------------------------------------------------------------
  // 1. RENDER CAD ZONES SUITE MODAL (NATIVE LATIA WINDOW - SCALED UP)
  // -------------------------------------------------------------------------
  renderZoneExportModal() {
    let modal = document.getElementById('modal-cad-zones');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-cad-zones';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.background = 'transparent';
    modal.style.pointerEvents = 'none';

    const tb = document.getElementById('pt-minimized-taskbar');
    if (tb) {
      const p = tb.querySelector('.minimized-window-bar[data-overlay-id="' + modal.id + '"]');
      if (p) p.remove();
    }

    modal.innerHTML = `
      <div class="modal-box cad-dialog-box" id="cad-main-window-box">
        
        <!-- Native Latia Window Header -->
        <div class="cad-dialog-header">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="color:#ea7600;display:flex;align-items:center;">${CAD_ICONS.cadRuler}</span>
            <h3 style="margin:0;font-size:14px;font-weight:700;color:#f8fafc;letter-spacing:0.4px;">Zonas CAD • Guardado e Impresión Segmentada por Departamentos</h3>
            <span style="font-size:11px;color:#94a3b8;background:#181e2b;border:1px solid #283042;padding:3px 10px;border-radius:4px;font-weight:600;">Entorno Técnico CAD</span>
          </div>
          <div class="window-controls">
            <button class="win-btn win-btn-min" id="btn-cad-win-min" title="Minimizar">_</button>
            <button class="win-btn win-btn-max" id="btn-cad-win-max" title="Maximizar / Restaurar">□</button>
            <button class="win-btn win-btn-close" id="btn-close-cad-zones" title="Cerrar ventana">&times;</button>
          </div>
        </div>

        <!-- 3-Column Main Body -->
        <div style="flex:1;display:flex;min-height:0;background:#11141c;">
          
          <!-- Column 1: Zones / Departments List (330px) -->
          <div style="width:330px;background:#161922;border-right:1px solid #282d3d;display:flex;flex-direction:column;padding:14px;gap:12px;overflow-y:auto;user-select:none;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div style="font-size:12.5px;font-weight:700;text-transform:uppercase;color:#ea7600;letter-spacing:0.8px;">1. Departamentos & Zonas</div>
              <button id="btn-sidebar-add-zone" title="Activar herramienta de dibujo de recuadro" style="background:#242a38;border:1.5px solid #ea7600;color:#ea7600;padding:6px 12px;border-radius:5px;font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;transition:all 0.15s;">
                ${CAD_ICONS.plus} <span>Dibujar Zona</span>
              </button>
            </div>

            <!-- Zones dynamic container -->
            <div id="cad-zones-list" style="display:flex;flex-direction:column;gap:8px;flex:1;overflow-y:auto;min-height:160px;">
              <!-- Populated dynamically -->
            </div>

            <!-- Statistics Box -->
            <div style="margin-top:auto;background:#0d1017;border:1px solid #283042;border-radius:6px;padding:12px;font-size:12px;color:#94a3b8;line-height:1.6;">
              <div style="color:#f8fafc;font-weight:700;margin-bottom:6px;display:flex;align-items:center;gap:8px;">
                <span style="color:#38bdf8;display:flex;align-items:center;">${CAD_ICONS.stats}</span> Resumen del Área Delimitada
              </div>
              <div id="cad-zone-stats-devices">Dispositivos en Zona: Calculando...</div>
              <div id="cad-zone-stats-links">Enlaces Activos: Calculando...</div>
              <div id="cad-zone-stats-meters">Superficie Delimitada: Calculando...</div>
            </div>
          </div>

          <!-- Column 2: Interactive High-Resolution Technical Viewport (Flex 1) -->
          <div style="flex:1;display:flex;flex-direction:column;padding:12px 14px;background:#0d1117;position:relative;min-width:0;">
            
            <!-- Viewport Header & Layer Switches -->
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:10px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <div style="font-size:12.5px;font-weight:700;text-transform:uppercase;color:#38bdf8;letter-spacing:0.8px;">2. Vista Previa del Plano Técnico</div>
                <span id="cad-mode-badge" style="font-size:11px;padding:3px 10px;border-radius:12px;background:#1e2430;color:#94a3b8;border:1px solid #2d3748;">Modo Navegación (Arrastra para mover)</span>
              </div>

              <div style="display:flex;align-items:center;gap:14px;font-size:12px;color:#cbd5e1;user-select:none;">
                <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="cad-toggle-grid" ${this.includeGrid ? 'checked' : ''}> Cuadrícula CAD
                </label>
                <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="cad-toggle-blueprint" ${this.includeBlueprint ? 'checked' : ''}> Plano Arquitectónico
                </label>
                <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="cad-toggle-wifi" ${this.includeWifi ? 'checked' : ''}> Cobertura Wi-Fi RF
                </label>
                <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="cad-toggle-titleblock" ${this.includeTitleBlock ? 'checked' : ''}> Membrete Técnico
                </label>
              </div>
            </div>

            <!-- Viewport Toolbar (Zoom & Fit Controls - Sleek Uniform 32px Bar) -->
            <div style="background:#161c28;border:1px solid #283042;border-bottom:none;border-radius:6px 6px 0 0;padding:6px 12px;display:flex;align-items:center;gap:8px;user-select:none;height:36px;box-sizing:border-box;">
              <button id="btn-cad-zoom-in" title="Acercar (Zoom In)" style="background:#222838;border:1px solid #374151;color:#f8fafc;padding:0 12px;height:28px;border-radius:4px;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all 0.15s;">
                ${CAD_ICONS.zoomIn} <span>Acercar</span>
              </button>
              <button id="btn-cad-zoom-out" title="Alejar (Zoom Out)" style="background:#222838;border:1px solid #374151;color:#f8fafc;padding:0 12px;height:28px;border-radius:4px;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all 0.15s;">
                ${CAD_ICONS.zoomOut} <span>Alejar</span>
              </button>
              <button id="btn-cad-zoom-fit" title="Ajustar y encuadrar todo el plano" style="background:#222838;border:1px solid #374151;color:#f8fafc;padding:0 14px;height:28px;border-radius:4px;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all 0.15s;">
                ${CAD_ICONS.target} <span>Ajustar Todo</span>
              </button>
              <span id="cad-zoom-level-text" style="font-size:12px;font-weight:700;color:#38bdf8;padding:0 8px;white-space:nowrap;">100%</span>
            </div>

            <!-- Viewport Container with Canvas & Modals -->
            <div id="cad-viewport-container" style="flex:1;background:#070a0f;border:1px solid #283042;border-radius:0 0 6px 6px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;user-select:none;">
              <canvas id="cad-preview-canvas" style="max-width:100%;max-height:100%;box-shadow:0 10px 40px rgba(0,0,0,0.85);cursor:grab;"></canvas>
              
              <!-- Inline Dialog: Title & Save Department (Appears when user finishes drawing a box) -->
              <div id="cad-zone-name-dialog" style="display:none;position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);background:#181e2b;border:2px solid #ea7600;border-radius:8px;padding:18px 22px;box-shadow:0 20px 60px rgba(0,0,0,0.95);z-index:60;width:360px;color:#f8fafc;">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                  <span style="color:#ea7600;display:flex;align-items:center;">${CAD_ICONS.building}</span>
                  <div style="font-size:14px;font-weight:700;color:#ea7600;">Asignar Título al Departamento</div>
                </div>
                <p style="font-size:12px;color:#94a3b8;margin:0 0 12px 0;">Indica el nombre del departamento o área que delimita este cuadro:</p>
                <input type="text" id="cad-dialog-zone-name" placeholder="Ej: Departamento de Finanzas, Sala MDF..." style="width:100%;box-sizing:border-box;background:#0d1117;border:1px solid #374151;color:#f8fafc;padding:9px 12px;border-radius:5px;font-size:13px;margin-bottom:14px;outline:none;">
                
                <div style="font-size:11.5px;color:#94a3b8;margin-bottom:8px;font-weight:600;">Color de Identificación:</div>
                <div id="cad-color-palette" style="display:flex;gap:10px;margin-bottom:16px;">
                  <div class="cad-color-option active" data-color="#38bdf8" style="width:26px;height:26px;border-radius:4px;background:#38bdf8;cursor:pointer;border:2px solid #fff;"></div>
                  <div class="cad-color-option" data-color="#10b981" style="width:26px;height:26px;border-radius:4px;background:#10b981;cursor:pointer;border:1px solid #334155;"></div>
                  <div class="cad-color-option" data-color="#f59e0b" style="width:26px;height:26px;border-radius:4px;background:#f59e0b;cursor:pointer;border:1px solid #334155;"></div>
                  <div class="cad-color-option" data-color="#a855f7" style="width:26px;height:26px;border-radius:4px;background:#a855f7;cursor:pointer;border:1px solid #334155;"></div>
                  <div class="cad-color-option" data-color="#ef4444" style="width:26px;height:26px;border-radius:4px;background:#ef4444;cursor:pointer;border:1px solid #334155;"></div>
                  <div class="cad-color-option" data-color="#6366f1" style="width:26px;height:26px;border-radius:4px;background:#6366f1;cursor:pointer;border:1px solid #334155;"></div>
                </div>

                <div style="display:flex;gap:10px;justify-content:flex-end;">
                  <button id="btn-dialog-cancel-zone" style="background:#242a38;border:1px solid #374151;color:#94a3b8;padding:7px 14px;border-radius:4px;font-size:12.5px;cursor:pointer;">Cancelar</button>
                  <button id="btn-dialog-save-zone" style="background:#ea7600;border:none;color:#fff;padding:7px 16px;border-radius:4px;font-size:12.5px;font-weight:700;cursor:pointer;">Guardar Departamento</button>
                </div>
              </div>

              <!-- Inline Rename Dialog -->
              <div id="cad-zone-rename-dialog" style="display:none;position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);background:#181e2b;border:2px solid #38bdf8;border-radius:8px;padding:18px 22px;box-shadow:0 20px 60px rgba(0,0,0,0.95);z-index:60;width:360px;color:#f8fafc;">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                  <span style="color:#38bdf8;display:flex;align-items:center;">${CAD_ICONS.edit}</span>
                  <div style="font-size:14px;font-weight:700;color:#38bdf8;">Renombrar Departamento</div>
                </div>
                <input type="text" id="cad-dialog-rename-input" placeholder="Nuevo nombre del departamento..." style="width:100%;box-sizing:border-box;background:#0d1117;border:1px solid #374151;color:#f8fafc;padding:9px 12px;border-radius:5px;font-size:13px;margin-bottom:14px;outline:none;">
                <div style="display:flex;gap:10px;justify-content:flex-end;">
                  <button id="btn-dialog-rename-cancel" style="background:#242a38;border:1px solid #374151;color:#94a3b8;padding:7px 14px;border-radius:4px;font-size:12.5px;cursor:pointer;">Cancelar</button>
                  <button id="btn-dialog-rename-save" style="background:#38bdf8;border:none;color:#0d1117;padding:7px 16px;border-radius:4px;font-size:12.5px;font-weight:700;cursor:pointer;">Actualizar Nombre</button>
                </div>
              </div>

            </div>

            <!-- Editable CAD Title Block Fields -->
            <div style="margin-top:10px;background:#161922;border:1px solid #282d3d;border-radius:6px;padding:9px 14px;display:flex;align-items:center;gap:16px;font-size:12px;">
              <div style="flex:1;display:flex;align-items:center;gap:10px;">
                <span style="color:#ea7600;font-weight:bold;">Proyecto:</span>
                <input type="text" id="cad-input-project" value="Infraestructura de Red Jaspe" style="flex:1;background:#0d1017;border:1px solid #334155;color:#f8fafc;padding:6px 10px;border-radius:4px;font-size:12.5px;outline:none;">
              </div>
              <div style="flex:1;display:flex;align-items:center;gap:10px;">
                <span style="color:#38bdf8;font-weight:bold;">Diseñador:</span>
                <input type="text" id="cad-input-author" value="Ingeniero de Redes Cisco / CCIE" style="flex:1;background:#0d1017;border:1px solid #334155;color:#f8fafc;padding:6px 10px;border-radius:4px;font-size:12.5px;outline:none;">
              </div>
            </div>
          </div>

          <!-- Column 3: Output Options & Actions (320px) -->
          <div style="width:320px;background:#161922;border-left:1px solid #282d3d;display:flex;flex-direction:column;padding:14px;gap:14px;user-select:none;">
            <div style="font-size:12.5px;font-weight:700;text-transform:uppercase;color:#10b981;letter-spacing:0.8px;">3. Salida e Impresión</div>
            
            <!-- Target Area / Department Selector (Dedicated Segment Selector) -->
            <div>
              <label style="font-size:12px;color:#cbd5e1;font-weight:700;display:flex;align-items:center;gap:6px;margin-bottom:6px;">
                <span style="color:#10b981;display:flex;align-items:center;">${CAD_ICONS.target}</span> Área / Segmento a Exportar
              </label>
              <select id="cad-select-export-target" style="width:100%;background:#0d1017;border:1px solid #334155;color:#f8fafc;padding:8px 10px;border-radius:5px;font-size:12.5px;outline:none;cursor:pointer;">
                <option value="all" ${this.activeZoneId === 'all' ? 'selected' : ''}>Vista General (Toda la Red)</option>
                ${this.zones.map(z => `<option value="${z.id}" ${this.activeZoneId === z.id ? 'selected' : ''}> ${z.name}</option>`).join('')}
              </select>
              <div style="font-size:11px;color:#94a3b8;margin-top:4px;line-height:1.4;">
                Selecciona si deseas exportar la topología global o aislar un departamento específico.
              </div>
            </div>

            <!-- Format Selector (Interactive Cards) -->
            <div>
              <label style="font-size:12px;color:#cbd5e1;font-weight:700;display:block;margin-bottom:6px;">Formato de Salida</label>
              <div style="display:flex;gap:8px;">
                <div id="cad-card-fmt-pdf" class="cad-fmt-card" style="flex:1;background:${this.exportFormat === 'pdf' ? '#1e2838' : '#11141c'};border:1.5px solid ${this.exportFormat === 'pdf' ? '#ea7600' : '#283042'};padding:10px 8px;border-radius:5px;cursor:pointer;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#f8fafc;">
                  <input type="radio" name="cad-export-fmt" value="pdf" ${this.exportFormat === 'pdf' ? 'checked' : ''} style="cursor:pointer;">
                  <span style="color:#38bdf8;display:flex;align-items:center;">${CAD_ICONS.pdf}</span>
                  <span>PDF Técnico</span>
                </div>
                <div id="cad-card-fmt-png" class="cad-fmt-card" style="flex:1;background:${this.exportFormat === 'png' ? '#1e2838' : '#11141c'};border:1.5px solid ${this.exportFormat === 'png' ? '#ea7600' : '#283042'};padding:10px 8px;border-radius:5px;cursor:pointer;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#f8fafc;">
                  <input type="radio" name="cad-export-fmt" value="png" ${this.exportFormat === 'png' ? 'checked' : ''} style="cursor:pointer;">
                  <span style="color:#10b981;display:flex;align-items:center;">${CAD_ICONS.image}</span>
                  <span>Imagen PNG</span>
                </div>
              </div>
            </div>

            <!-- Orientation -->
            <div>
              <label style="font-size:12px;color:#cbd5e1;font-weight:700;display:block;margin-bottom:6px;">Orientación del Plano</label>
              <select id="cad-select-orientation" style="width:100%;background:#0d1017;border:1px solid #334155;color:#f8fafc;padding:8px 10px;border-radius:5px;font-size:12.5px;outline:none;cursor:pointer;">
                <option value="landscape" ${this.orientation === 'landscape' ? 'selected' : ''}>Horizontal (Paisaje / Landscape)</option>
                <option value="portrait" ${this.orientation === 'portrait' ? 'selected' : ''}>Vertical (Retrato / Portrait)</option>
              </select>
            </div>

            <!-- Table of IPs & Inventory Toggle -->
            <div style="background:#11141c;border:1px solid #283042;border-radius:5px;padding:12px;">
              <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;color:#e2e8f0;cursor:pointer;">
                <input type="checkbox" id="cad-include-ip-table" ${this.includeIpTable ? 'checked' : ''} style="margin-top:3px;cursor:pointer;">
                <span><strong>Incluir Tabla de Red & IPs</strong><br><span style="font-size:11px;color:#94a3b8;line-height:1.4;">Se generará siempre en hoja aparte y vertical, mostrando únicamente IPs asignadas y funcionales segmentadas por departamento.</span></span>
              </label>
            </div>

            <!-- Action Buttons -->
            <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px;">
              <button id="btn-cad-execute-print" style="width:100%;background:#059669;border:none;color:#ffffff;padding:12px 16px;border-radius:6px;font-size:13.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background 0.2s;box-shadow:0 4px 14px rgba(5,150,105,0.35);">
                ${CAD_ICONS.print} <span>Imprimir Plano</span>
              </button>
              <button id="btn-cad-execute-download" style="width:100%;background:#ea7600;border:none;color:#ffffff;padding:12px 16px;border-radius:6px;font-size:13.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background 0.2s;box-shadow:0 4px 14px rgba(234,118,0,0.35);">
                ${CAD_ICONS.download} <span>Descargar Archivo (${this.exportFormat.toUpperCase()})</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    `;

    this._attachModalListeners(modal);
    this._attachCanvasInteractions();
    this._renderZonesSidebar();
    this.updatePreviewCanvas();

    const cadBox = document.getElementById('cad-main-window-box');
    const cadHeader = cadBox?.querySelector('.cad-dialog-header');
    if (cadBox && cadHeader) {
      cadBox.classList.remove('minimized');
      cadBox.style.display = '';
      if (!cadBox.style.left) {
        const w = Math.min(Math.max(window.innerWidth * 0.88, 800), 1360);
        const h = Math.min(Math.max(window.innerHeight * 0.84, 520), 860);
        cadBox.style.setProperty('width', w + 'px', 'important');
        cadBox.style.setProperty('height', h + 'px', 'important');
        cadBox.style.setProperty('left', Math.max(10, Math.round((window.innerWidth - w) / 2)) + 'px', 'important');
        cadBox.style.setProperty('top', Math.max(25, Math.round((window.innerHeight - h) / 2)) + 'px', 'important');
        cadBox.style.setProperty('margin', '0', 'important');
      }
      if (window.makeWindowDraggable) window.makeWindowDraggable(cadHeader, cadBox);
      if (window.makeWindowResizable) {
        window.makeWindowResizable(cadBox, {
          minWidth: 680,
          minHeight: 480,
          onResize: () => this.updatePreviewCanvas()
        });
      }
      cadBox.addEventListener('mousedown', () => {
        const appInst = this.app || window.app;
        if (appInst?.bringToFront) appInst.bringToFront(modal);
      });
    }
    const appInst = this.app || window.app;
    if (appInst?.bringToFront) appInst.bringToFront(modal);
  }

  // -------------------------------------------------------------------------
  // 2. CLOSE & WINDOW CONTROLS
  // -------------------------------------------------------------------------
  closeModal() {
    const modal = document.getElementById('modal-cad-zones');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
      const box = document.getElementById('cad-main-window-box');
      if (box) {
        box.classList.remove('minimized');
        box.style.display = 'none';
      }
      const tb = document.getElementById('pt-minimized-taskbar');
      if (tb) {
        const p = tb.querySelector('.minimized-window-bar[data-overlay-id="' + modal.id + '"]');
        if (p) p.remove();
      }
    }
    // Deactivate drawing and panning
    this.isDrawingZoneMode = false;
    this.isDrawingDrag = false;
    this.isPanning = false;

    // Clean up window listeners
    if (this._escListener) {
      window.removeEventListener('keydown', this._escListener);
      this._escListener = null;
    }
    if (this._boundMouseMove) {
      window.removeEventListener('mousemove', this._boundMouseMove);
      this._boundMouseMove = null;
    }
    if (this._boundMouseUp) {
      window.removeEventListener('mouseup', this._boundMouseUp);
      this._boundMouseUp = null;
    }
  }

  // -------------------------------------------------------------------------
  // 3. ATTACH LISTENERS & INTERACTION
  // -------------------------------------------------------------------------
  _attachModalListeners(modal) {
    // 1. Close Button & Minimize
    document.getElementById('btn-close-cad-zones')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeModal();
    });
    document.getElementById('btn-cad-win-min')?.addEventListener('click', (e) => {
      e.stopPropagation();
      modal.classList.add('hidden');
      modal.style.display = 'none';
      const box = document.getElementById('cad-main-window-box');
      if (box) {
        box.classList.add('minimized');
        box.style.display = 'none';
      }
      const appInst = this.app || window.app;
      if (appInst && typeof appInst._createMinimizedDockItem === 'function') {
        appInst._createMinimizedDockItem(modal, box);
      }
    });

    // 2. Maximize / Restore Window
    document.getElementById('btn-cad-win-max')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const box = document.getElementById('cad-main-window-box');
      if (box) {
        box.classList.toggle('maximized');
        box.classList.remove('minimized');
        if (box.classList.contains('maximized')) {
          box.dataset.prevLeft = box.style.left;
          box.dataset.prevTop = box.style.top;
          box.dataset.prevWidth = box.style.width;
          box.dataset.prevHeight = box.style.height;
          box.style.position = 'fixed';
          box.style.left = '10px';
          box.style.top = '10px';
          box.style.setProperty('width', 'calc(100vw - 20px)', 'important');
          box.style.setProperty('height', 'calc(100vh - 40px)', 'important');
        } else {
          box.style.left = box.dataset.prevLeft || '';
          box.style.top = box.dataset.prevTop || '';
          box.style.width = box.dataset.prevWidth || '';
          box.style.height = box.dataset.prevHeight || '';
        }
        setTimeout(() => this.updatePreviewCanvas(), 50);
      }
    });

    // 3. Global Escape key closes dialogs or modal
    if (this._escListener) window.removeEventListener('keydown', this._escListener);
    this._escListener = (e) => {
      if (e.key === 'Escape') {
        const nameDialog = document.getElementById('cad-zone-name-dialog');
        const renameDialog = document.getElementById('cad-zone-rename-dialog');
        if (nameDialog && nameDialog.style.display !== 'none') {
          nameDialog.style.display = 'none';
          this.pendingZoneBox = null;
        } else if (renameDialog && renameDialog.style.display !== 'none') {
          renameDialog.style.display = 'none';
          this.zoneToRename = null;
        } else if (this.isDrawingZoneMode) {
          this.isDrawingZoneMode = false;
          this._updateDrawModeUI();
        } else {
          this.closeModal();
        }
      }
    };
    window.addEventListener('keydown', this._escListener);

    // 4. Zoom Controls
    document.getElementById('btn-cad-zoom-in')?.addEventListener('click', () => {
      this.previewZoom = Math.min(this.previewZoom * 1.25, 8.0);
      this._updateZoomText();
      this.updatePreviewCanvas();
    });

    document.getElementById('btn-cad-zoom-out')?.addEventListener('click', () => {
      this.previewZoom = Math.max(this.previewZoom * 0.8, 0.2);
      this._updateZoomText();
      this.updatePreviewCanvas();
    });

    document.getElementById('btn-cad-zoom-fit')?.addEventListener('click', () => {
      this.previewZoom = 1.0;
      this.previewPan = { x: 0, y: 0 };
      this._updateZoomText();
      this.updatePreviewCanvas();
    });

    // 5. Draw Zone Tool Button (In Column 1)
    const toggleDrawMode = () => {
      this.isDrawingZoneMode = !this.isDrawingZoneMode;
      this._updateDrawModeUI();
    };
    document.getElementById('btn-sidebar-add-zone')?.addEventListener('click', toggleDrawMode);

    // 6. Layer Checkboxes
    document.getElementById('cad-toggle-grid')?.addEventListener('change', (e) => {
      this.includeGrid = e.target.checked;
      this.updatePreviewCanvas();
    });
    document.getElementById('cad-toggle-blueprint')?.addEventListener('change', (e) => {
      this.includeBlueprint = e.target.checked;
      this.updatePreviewCanvas();
    });
    document.getElementById('cad-toggle-wifi')?.addEventListener('change', (e) => {
      this.includeWifi = e.target.checked;
      this.updatePreviewCanvas();
    });
    document.getElementById('cad-toggle-titleblock')?.addEventListener('change', (e) => {
      this.includeTitleBlock = e.target.checked;
      this.updatePreviewCanvas();
    });

    // 7. Area / Segment Selector in Column 3
    document.getElementById('cad-select-export-target')?.addEventListener('change', (e) => {
      this.activeZoneId = e.target.value;
      this.previewPan = { x: 0, y: 0 };
      this.previewZoom = 1.0;
      this._updateZoomText();
      this._renderZonesSidebar();
      this.updatePreviewCanvas();
    });

    // 8. Format Cards (PDF / PNG)
    const selectFmt = (fmt) => {
      this.exportFormat = fmt;
      const cardPdf = document.getElementById('cad-card-fmt-pdf');
      const cardPng = document.getElementById('cad-card-fmt-png');
      const radPdf = document.querySelector('input[name="cad-export-fmt"][value="pdf"]');
      const radPng = document.querySelector('input[name="cad-export-fmt"][value="png"]');

      if (fmt === 'pdf') {
        if (cardPdf) { cardPdf.style.background = '#1e2838'; cardPdf.style.borderColor = '#ea7600'; }
        if (cardPng) { cardPng.style.background = '#11141c'; cardPng.style.borderColor = '#283042'; }
        if (radPdf) radPdf.checked = true;
      } else {
        if (cardPng) { cardPng.style.background = '#1e2838'; cardPng.style.borderColor = '#ea7600'; }
        if (cardPdf) { cardPdf.style.background = '#11141c'; cardPdf.style.borderColor = '#283042'; }
        if (radPng) radPng.checked = true;
      }
      const dlBtn = document.getElementById('btn-cad-execute-download');
      if (dlBtn) dlBtn.innerHTML = `${CAD_ICONS.download} <span>Descargar Archivo (${fmt.toUpperCase()})</span>`;
    };

    document.getElementById('cad-card-fmt-pdf')?.addEventListener('click', () => selectFmt('pdf'));
    document.getElementById('cad-card-fmt-png')?.addEventListener('click', () => selectFmt('png'));
    document.querySelectorAll('input[name="cad-export-fmt"]').forEach(r => {
      r.addEventListener('change', (e) => selectFmt(e.target.value));
    });

    // 9. Orientation Selector
    document.getElementById('cad-select-orientation')?.addEventListener('change', (e) => {
      this.orientation = e.target.value;
      this.updatePreviewCanvas();
    });

    // 10. IP Table Checkbox
    document.getElementById('cad-include-ip-table')?.addEventListener('change', (e) => {
      this.includeIpTable = e.target.checked;
    });

    // 11. Editable Project & Author Fields
    document.getElementById('cad-input-project')?.addEventListener('input', () => this.updatePreviewCanvas());
    document.getElementById('cad-input-author')?.addEventListener('input', () => this.updatePreviewCanvas());

    // 12. Inline Dialog: Color Palette Selection
    document.querySelectorAll('#cad-color-palette .cad-color-option').forEach(opt => {
      opt.addEventListener('click', () => {
        document.querySelectorAll('#cad-color-palette .cad-color-option').forEach(o => {
          o.classList.remove('active');
          o.style.border = '1px solid #334155';
        });
        opt.classList.add('active');
        opt.style.border = '2px solid #ffffff';
      });
    });

    // Inline Dialog: Save Zone
    document.getElementById('btn-dialog-save-zone')?.addEventListener('click', () => {
      const input = document.getElementById('cad-dialog-zone-name');
      const name = (input?.value || '').trim() || `Departamento ${this.zones.length + 1}`;
      const activeColorEl = document.querySelector('#cad-color-palette .cad-color-option.active');
      const color = activeColorEl ? activeColorEl.dataset.color : '#38bdf8';

      if (this.pendingZoneBox) {
        const newZone = {
          id: 'zone_' + Date.now(),
          name: name,
          color: color,
          x: Math.round(this.pendingZoneBox.x),
          y: Math.round(this.pendingZoneBox.y),
          width: Math.round(this.pendingZoneBox.width),
          height: Math.round(this.pendingZoneBox.height)
        };
        this.zones.push(newZone);
        this._saveZones();
        this.activeZoneId = newZone.id;
        this.pendingZoneBox = null;
        this.isDrawingZoneMode = false;
        this._updateDrawModeUI();
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
        if (this.app?._showToast) this.app._showToast(`Departamento "${name}" creado exitosamente.`, 'success');
      }
      document.getElementById('cad-zone-name-dialog').style.display = 'none';
    });

    // Inline Dialog: Cancel
    document.getElementById('btn-dialog-cancel-zone')?.addEventListener('click', () => {
      document.getElementById('cad-zone-name-dialog').style.display = 'none';
      this.pendingZoneBox = null;
      this.updatePreviewCanvas();
    });

    // Inline Dialog: Enter key saves zone
    document.getElementById('cad-dialog-zone-name')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('btn-dialog-save-zone')?.click();
      }
    });

    // 13. Inline Rename Dialog Buttons
    document.getElementById('btn-dialog-rename-save')?.addEventListener('click', () => {
      const input = document.getElementById('cad-dialog-rename-input');
      const newName = (input?.value || '').trim();
      if (newName && this.zoneToRename) {
        this.zoneToRename.name = newName;
        this._saveZones();
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
        if (this.app?._showToast) this.app._showToast(`Departamento renombrado a "${newName}".`, 'info');
      }
      document.getElementById('cad-zone-rename-dialog').style.display = 'none';
      this.zoneToRename = null;
    });

    document.getElementById('btn-dialog-rename-cancel')?.addEventListener('click', () => {
      document.getElementById('cad-zone-rename-dialog').style.display = 'none';
      this.zoneToRename = null;
    });

    document.getElementById('cad-dialog-rename-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('btn-dialog-rename-save')?.click();
      }
    });

    // 14. Execute Print & Download
    document.getElementById('btn-cad-execute-print')?.addEventListener('click', () => {
      this.executePrintAction();
    });
    document.getElementById('btn-cad-execute-download')?.addEventListener('click', () => {
      this.executeDownloadAction();
    });
  }

  // -------------------------------------------------------------------------
  // 4. ATTACH PREVIEW CANVAS INTERACTIONS (PAN, ZOOM, DRAWING)
  // -------------------------------------------------------------------------
  _attachCanvasInteractions() {
    const canvas = document.getElementById('cad-preview-canvas');
    if (!canvas) return;

    // Helper: Screen to World
    const toWorld = (screenX, screenY) => {
      const { targetW, targetH, boxCenterX, boxCenterY, effectiveScale } = this._transformCache;
      const worldX = (screenX - (targetW / 2 + this.previewPan.x)) / effectiveScale + boxCenterX;
      const worldY = (screenY - (targetH / 2 + this.previewPan.y)) / effectiveScale + boxCenterY;
      return { x: worldX, y: worldY };
    };

    const getCanvasPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      return { x, y };
    };

    // MOUSE DOWN
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      const pos = getCanvasPos(e);

      if (this.isDrawingZoneMode) {
        // Start drawing a department box
        this.isDrawingDrag = true;
        this.drawStartCanvas = pos;
        this.drawCurrentCanvas = pos;
      } else {
        // Start panning
        this.isPanning = true;
        this.panStartMouse = { x: e.clientX, y: e.clientY };
        this.panStartOffset = { x: this.previewPan.x, y: this.previewPan.y };
        canvas.style.cursor = 'grabbing';
      }
    });

    // MOUSE MOVE (Clean window listener)
    if (this._boundMouseMove) window.removeEventListener('mousemove', this._boundMouseMove);
    this._boundMouseMove = (e) => {
      const modal = document.getElementById('modal-cad-zones');
      if (!modal || modal.style.display === 'none' || modal.classList.contains('hidden')) return;

      if (this.isDrawingDrag) {
        this.drawCurrentCanvas = getCanvasPos(e);
        this.updatePreviewCanvas();
      } else if (this.isPanning) {
        const rect = canvas.getBoundingClientRect();
        const dx = (e.clientX - this.panStartMouse.x) * (canvas.width / rect.width);
        const dy = (e.clientY - this.panStartMouse.y) * (canvas.height / rect.height);
        this.previewPan.x = this.panStartOffset.x + dx;
        this.previewPan.y = this.panStartOffset.y + dy;
        this.updatePreviewCanvas();
      }
    };
    window.addEventListener('mousemove', this._boundMouseMove);

    // MOUSE UP (Clean window listener)
    if (this._boundMouseUp) window.removeEventListener('mouseup', this._boundMouseUp);
    this._boundMouseUp = (e) => {
      if (this.isDrawingDrag) {
        this.isDrawingDrag = false;
        const pos = getCanvasPos(e);
        const minW = Math.abs(pos.x - this.drawStartCanvas.x);
        const minH = Math.abs(pos.y - this.drawStartCanvas.y);

        if (minW > 20 && minH > 20) {
          // Valid rectangle! Calculate World coordinates
          const wStart = toWorld(this.drawStartCanvas.x, this.drawStartCanvas.y);
          const wEnd = toWorld(pos.x, pos.y);

          const x = Math.min(wStart.x, wEnd.x);
          const y = Math.min(wStart.y, wEnd.y);
          const width = Math.abs(wEnd.x - wStart.x);
          const height = Math.abs(wEnd.y - wStart.y);

          this.pendingZoneBox = { x, y, width, height };

          // Open inline naming dialog
          const dialog = document.getElementById('cad-zone-name-dialog');
          const nameInput = document.getElementById('cad-dialog-zone-name');
          if (dialog && nameInput) {
            nameInput.value = `Departamento ${this.zones.length + 1}`;
            dialog.style.display = 'block';
            setTimeout(() => {
              nameInput.focus();
              nameInput.select();
            }, 60);
          }
        }
        this.drawStartCanvas = null;
        this.drawCurrentCanvas = null;
        this.updatePreviewCanvas();
      }

      if (this.isPanning) {
        this.isPanning = false;
        canvas.style.cursor = this.isDrawingZoneMode ? 'crosshair' : 'grab';
      }
    };
    window.addEventListener('mouseup', this._boundMouseUp);

    // MOUSE WHEEL (ZOOM)
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      this.previewZoom = Math.min(Math.max(this.previewZoom * zoomFactor, 0.2), 8.0);
      this._updateZoomText();
      this.updatePreviewCanvas();
    }, { passive: false });
  }

  // Helper: Update UI for Drawing Mode Toggle
  _updateDrawModeUI() {
    const badge = document.getElementById('cad-mode-badge');
    const canvas = document.getElementById('cad-preview-canvas');
    const sideAddBtn = document.getElementById('btn-sidebar-add-zone');

    if (this.isDrawingZoneMode) {
      if (sideAddBtn) {
        sideAddBtn.style.background = '#ea7600';
        sideAddBtn.style.color = '#ffffff';
        sideAddBtn.style.boxShadow = '0 0 12px rgba(234,118,0,0.6)';
      }
      if (badge) {
        badge.innerText = 'Modo Dibujo: Haz clic y arrastra sobre el plano para trazar el cuadro';
        badge.style.background = 'rgba(234,118,0,0.2)';
        badge.style.color = '#ea7600';
        badge.style.borderColor = '#ea7600';
      }
      if (canvas) canvas.style.cursor = 'crosshair';
    } else {
      if (sideAddBtn) {
        sideAddBtn.style.background = '#242a38';
        sideAddBtn.style.color = '#ea7600';
        sideAddBtn.style.boxShadow = 'none';
      }
      if (badge) {
        badge.innerText = 'Modo Navegación (Arrastra para mover el plano)';
        badge.style.background = '#1e2430';
        badge.style.color = '#94a3b8';
        badge.style.borderColor = '#2d3748';
      }
      if (canvas) canvas.style.cursor = 'grab';
    }
  }

  _updateZoomText() {
    const el = document.getElementById('cad-zoom-level-text');
    if (el) el.innerText = `${Math.round(this.previewZoom * 100)}%`;
  }

  // -------------------------------------------------------------------------
  // 5. RENDER ZONES SIDEBAR LIST (WITH DIRECT PRINT & DOWNLOAD ACTIONS)
  // -------------------------------------------------------------------------
  _renderZonesSidebar() {
    const list = document.getElementById('cad-zones-list');
    if (!list) return;

    // Synchronize Column 3 Dropdown if present
    const dropdown = document.getElementById('cad-select-export-target');
    if (dropdown) {
      dropdown.innerHTML = `
        <option value="all" ${this.activeZoneId === 'all' ? 'selected' : ''}>Vista General (Toda la Red)</option>
        ${this.zones.map(z => `<option value="${z.id}" ${this.activeZoneId === z.id ? 'selected' : ''}> ${z.name}</option>`).join('')}
      `;
    }

    let html = `
      <div class="cad-zone-item ${this.activeZoneId === 'all' ? 'active' : ''}" data-zoneid="all" style="background:${this.activeZoneId === 'all' ? '#ea7600' : '#181e2b'};border:1px solid ${this.activeZoneId === 'all' ? '#ea7600' : '#283042'};border-radius:5px;padding:9px 12px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;transition:all 0.15s;">
        <span style="font-size:12.5px;font-weight:700;color:#fff;display:flex;align-items:center;gap:8px;">
          ${CAD_ICONS.globe} <span>Vista General (Toda la Red)</span>
        </span>
        <span style="font-size:11px;background:rgba(0,0,0,0.35);padding:2px 8px;border-radius:4px;color:#cbd5e1;font-weight:600;">Completo</span>
      </div>
    `;

    if (this.zones.length === 0) {
      html += `
        <div style="padding:18px 12px;text-align:center;background:#0d1117;border:1px dashed #283042;border-radius:6px;color:#64748b;font-size:12px;line-height:1.5;">
          <div style="color:#ea7600;display:flex;justify-content:center;margin-bottom:6px;">${CAD_ICONS.cadRuler}</div>
          No hay departamentos delimitados todavía.<br>
          Haz clic en <strong>"Dibujar Zona"</strong> para colocar cuadros sobre el plano y asignarles nombre.
        </div>
      `;
    } else {
      const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;
      this.zones.forEach(z => {
        const isAct = (this.activeZoneId === z.id);
        const mW = (z.width / pxPerMeter).toFixed(1);
        const mH = (z.height / pxPerMeter).toFixed(1);
        html += `
          <div class="cad-zone-item ${isAct ? 'active' : ''}" data-zoneid="${z.id}" style="background:${isAct ? '#1e2838' : '#181e2b'};border:1px solid ${isAct ? (z.color || '#38bdf8') : '#283042'};border-left:4px solid ${z.color || '#38bdf8'};border-radius:5px;padding:8px 10px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;transition:all 0.15s;">
            <div style="display:flex;flex-direction:column;min-width:0;flex:1;">
              <span style="font-size:12.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:6px;">
                <span style="color:${z.color || '#38bdf8'};display:flex;align-items:center;">${CAD_ICONS.building}</span>
                <span>${z.name}</span>
              </span>
              <span style="font-size:10.5px;color:#94a3b8;margin-left:20px;">${mW}m × ${mH}m</span>
            </div>
            <div style="display:flex;align-items:center;gap:4px;margin-left:6px;">
              <button class="btn-print-single-zone" data-zoneid="${z.id}" title="Mandar a imprimir este departamento exclusivamente" style="background:#065f46;border:1px solid #10b981;color:#ecfdf5;cursor:pointer;padding:4px 7px;border-radius:3px;display:flex;align-items:center;justify-content:center;">
                ${CAD_ICONS.print}
              </button>
              <button class="btn-download-single-zone" data-zoneid="${z.id}" title="Descargar plano de este departamento" style="background:#7c2d12;border:1px solid #ea7600;color:#fff7ed;cursor:pointer;padding:4px 7px;border-radius:3px;display:flex;align-items:center;justify-content:center;">
                ${CAD_ICONS.download}
              </button>
              <button class="btn-rename-zone" data-zoneid="${z.id}" title="Renombrar departamento" style="background:#242a38;border:1px solid #374151;color:#f8fafc;cursor:pointer;padding:4px 7px;border-radius:3px;display:flex;align-items:center;justify-content:center;">
                ${CAD_ICONS.edit}
              </button>
              <button class="btn-delete-zone" data-zoneid="${z.id}" title="Eliminar departamento" style="background:#242a38;border:1px solid #ef4444;color:#ef4444;cursor:pointer;padding:4px 7px;border-radius:3px;display:flex;align-items:center;justify-content:center;">
                ${CAD_ICONS.trash}
              </button>
            </div>
          </div>
        `;
      });
    }

    list.innerHTML = html;

    // Item Selection Listener
    list.querySelectorAll('.cad-zone-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.activeZoneId = el.dataset.zoneid;
        this.previewPan = { x: 0, y: 0 };
        this.previewZoom = 1.0;
        this._updateZoomText();
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
      });
    });

    // Quick Action: Print Single Zone
    list.querySelectorAll('.btn-print-single-zone').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeZoneId = btn.dataset.zoneid;
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
        setTimeout(() => this.executePrintAction(), 100);
      });
    });

    // Quick Action: Download Single Zone
    list.querySelectorAll('.btn-download-single-zone').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeZoneId = btn.dataset.zoneid;
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
        setTimeout(() => this.executeDownloadAction(), 100);
      });
    });

    // Rename Listener (Uses native in-window rename dialog)
    list.querySelectorAll('.btn-rename-zone').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const zId = btn.dataset.zoneid;
        const zone = this.zones.find(z => z.id === zId);
        if (!zone) return;

        this.zoneToRename = zone;
        const renameDialog = document.getElementById('cad-zone-rename-dialog');
        const renameInput = document.getElementById('cad-dialog-rename-input');
        if (renameDialog && renameInput) {
          renameInput.value = zone.name;
          renameDialog.style.display = 'block';
          setTimeout(() => {
            renameInput.focus();
            renameInput.select();
          }, 60);
        }
      });
    });

    // Delete Listener (Immediate deletion with confirmation toast)
    list.querySelectorAll('.btn-delete-zone').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const zId = btn.dataset.zoneid;
        const zone = this.zones.find(z => z.id === zId);
        if (!zone) return;

        this.zones = this.zones.filter(z => z.id !== zId);
        this._saveZones();
        if (this.activeZoneId === zId) this.activeZoneId = 'all';
        this._renderZonesSidebar();
        this.updatePreviewCanvas();
        if (this.app?._showToast) this.app._showToast(`Departamento "${zone.name}" eliminado.`, 'info');
      });
    });
  }

  // -------------------------------------------------------------------------
  // 6. UPDATE HIGH-RESOLUTION PREVIEW CANVAS (RECALIBRATED 100% BASE ZOOM)
  // -------------------------------------------------------------------------
  updatePreviewCanvas() {
    const canvas = document.getElementById('cad-preview-canvas');
    if (!canvas) return;

    const isLand = (this.orientation === 'landscape');
    const targetW = isLand ? 1920 : 1080;
    const targetH = isLand ? 1080 : 1920;

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Determine bounding box of selected zone or entire network/blueprint
    let targetBox = null;
    let zoneTitle = 'Vista General de Red';

    if (this.activeZoneId === 'all') {
      const nodes = Array.from((this.app?.engine || this.app?.networkEngine)?.nodes?.values() || []);
      const bp = this.app?.canvasRenderer?.blueprintManager;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

      if (nodes.length > 0) {
        nodes.forEach(n => {
          minX = Math.min(minX, n.x);
          maxX = Math.max(maxX, n.x);
          minY = Math.min(minY, n.y);
          maxY = Math.max(maxY, n.y);
        });
      }

      if (bp && bp.image) {
        const bpW = bp.width * (bp.scale || 1);
        const bpH = bp.height * (bp.scale || 1);
        minX = Math.min(minX, bp.x);
        maxX = Math.max(maxX, bp.x + bpW);
        minY = Math.min(minY, bp.y);
        maxY = Math.max(maxY, bp.y + bpH);
      }

      // Also include user-drawn zones in the bounds if present
      if (this.zones.length > 0) {
        this.zones.forEach(z => {
          minX = Math.min(minX, z.x);
          maxX = Math.max(maxX, z.x + z.width);
          minY = Math.min(minY, z.y);
          maxY = Math.max(maxY, z.y + z.height);
        });
      }

      if (minX !== Infinity && maxX !== -Infinity) {
        const pad = 250;
        targetBox = {
          x: minX - pad,
          y: minY - pad,
          width: (maxX - minX) + pad * 2,
          height: (maxY - minY) + pad * 2
        };
      } else {
        targetBox = { x: -600, y: -400, width: 1200, height: 800 };
      }
    } else {
      const z = this.zones.find(it => it.id === this.activeZoneId);
      if (z) {
        targetBox = { ...z };
        zoneTitle = z.name;
      }
    }

    if (!targetBox || targetBox.width <= 0) targetBox = { x: -600, y: -400, width: 1200, height: 800 };

    // 2. Clear & Fill background (Technical Deep Blue CAD background)
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, targetW, targetH);

    // 3. Compute base fit scale and effective scale (Recalibrated: previous 67% is now 100% base)
    const margin = 120;
    const scaleX = (targetW - margin * 2) / targetBox.width;
    const scaleY = (targetH - margin * 2) / targetBox.height;
    const baseScale = Math.min(scaleX, scaleY) * 1.4925;
    const effectiveScale = baseScale * this.previewZoom;

    const boxCenterX = targetBox.x + targetBox.width / 2;
    const boxCenterY = targetBox.y + targetBox.height / 2;

    // Cache transforms for accurate mouse interactions
    this._transformCache = {
      targetW,
      targetH,
      boxCenterX,
      boxCenterY,
      effectiveScale
    };

    // 4. Setup World Matrix with Pan & Zoom
    ctx.save();
    ctx.translate(targetW / 2 + this.previewPan.x, targetH / 2 + this.previewPan.y);
    ctx.scale(effectiveScale, effectiveScale);
    ctx.translate(-boxCenterX, -boxCenterY);

    // A. Architectural Grid (Crisp Technical Millimetric CAD Grid)
    if (this.includeGrid) {
      this._drawCadGrid(ctx, targetBox, effectiveScale);
    }

    // B. Blueprint Background (if loaded & toggled)
    const bp = this.app?.canvasRenderer?.blueprintManager;
    if (this.includeBlueprint && bp && bp.image) {
      ctx.save();
      ctx.globalAlpha = bp.opacity || 0.85;
      ctx.drawImage(bp.image, bp.x, bp.y, bp.width * (bp.scale || 1), bp.height * (bp.scale || 1));
      ctx.restore();
    }

    // C. User-defined Department Zones (Rendered exclusively inside CAD suite)
    this.drawZones(ctx);

    // D. Wi-Fi Coverage Waves
    const wifi = this.app?.canvasRenderer?.wifiEngine;
    if (this.includeWifi && wifi && wifi.enabled) {
      wifi.drawCoverageWaves(ctx, bp);
    }

    // E. Physical Network Links
    this.app?.canvasRenderer?.drawLinksWithCtx?.(ctx, effectiveScale);

    // F. Physical Network Nodes
    this.app?.canvasRenderer?.drawNodesWithCtx?.(ctx, effectiveScale);

    ctx.restore();

    // 5. Draw Live Dragging Rectangle (if currently drawing a zone)
    if (this.isDrawingDrag && this.drawStartCanvas && this.drawCurrentCanvas) {
      const rx = Math.min(this.drawStartCanvas.x, this.drawCurrentCanvas.x);
      const ry = Math.min(this.drawStartCanvas.y, this.drawCurrentCanvas.y);
      const rw = Math.abs(this.drawCurrentCanvas.x - this.drawStartCanvas.x);
      const rh = Math.abs(this.drawCurrentCanvas.y - this.drawStartCanvas.y);

      ctx.save();
      ctx.strokeStyle = '#ea7600';
      ctx.lineWidth = 3.0;
      ctx.setLineDash([10, 5]);
      ctx.strokeRect(rx, ry, rw, rh);

      ctx.fillStyle = 'rgba(234, 118, 0, 0.18)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      // Dimensions tag
      const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;
      const mW = (rw / (effectiveScale * pxPerMeter)).toFixed(1);
      const mH = (rh / (effectiveScale * pxPerMeter)).toFixed(1);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx, ry - 30, 180, 26);
      ctx.strokeStyle = '#ea7600';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx, ry - 30, 180, 26);

      ctx.fillStyle = '#ea7600';
      ctx.font = 'bold 12.5px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mW}m × ${mH}m (Zona)`, rx + 10, ry - 17);
      ctx.restore();
    }

    // 6. Architectural CAD Title Block & Frame (Latia / Jaspe official clean styling)
    if (this.includeTitleBlock) {
      const projName = document.getElementById('cad-input-project')?.value || 'Infraestructura de Red Jaspe';
      const author = document.getElementById('cad-input-author')?.value || 'Ingeniero de Redes Cisco / CCIE';
      this._renderArchitecturalTitleBlock(ctx, targetW, targetH, zoneTitle, projName, author);
    }

    // 7. Update Statistics Panel for selected zone
    this._updateZoneStats(targetBox);
  }

  // -------------------------------------------------------------------------
  // 7. DEDICATED ARCHITECTURAL CAD GRID RENDERER
  // -------------------------------------------------------------------------
  _drawCadGrid(ctx, box, scale) {
    const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;
    const gridSpacing = pxPerMeter; // 1 meter spacing
    const pad = 1200;
    const startX = Math.floor((box.x - pad) / gridSpacing) * gridSpacing;
    const endX = Math.ceil((box.x + box.width + pad) / gridSpacing) * gridSpacing;
    const startY = Math.floor((box.y - pad) / gridSpacing) * gridSpacing;
    const endY = Math.ceil((box.y + box.height + pad) / gridSpacing) * gridSpacing;

    ctx.save();

    // Minor 1m grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = Math.max(0.5, 1.0 / scale);
    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSpacing) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSpacing) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Major 5m grid lines
    const majorSpacing = gridSpacing * 5;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = Math.max(1.0, 1.5 / scale);
    ctx.beginPath();
    for (let x = startX; x <= endX; x += majorSpacing) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += majorSpacing) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Subtle origin axis
    ctx.strokeStyle = 'rgba(234, 118, 0, 0.35)';
    ctx.lineWidth = Math.max(1.5, 2.0 / scale);
    ctx.beginPath();
    ctx.moveTo(0, startY); ctx.lineTo(0, endY);
    ctx.moveTo(startX, 0); ctx.lineTo(endX, 0);
    ctx.stroke();

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 8. ZONE EQUIPMENT & IP STATS
  // -------------------------------------------------------------------------
  _updateZoneStats(targetBox) {
    const nodes = Array.from((this.app?.engine || this.app?.networkEngine)?.nodes?.values() || []);
    const inZoneNodes = nodes.filter(n => {
      if (this.activeZoneId === 'all') return true;
      return (n.x >= targetBox.x && n.x <= targetBox.x + targetBox.width &&
        n.y >= targetBox.y && n.y <= targetBox.y + targetBox.height);
    });

    const devEl = document.getElementById('cad-zone-stats-devices');
    const linkEl = document.getElementById('cad-zone-stats-links');
    const meterEl = document.getElementById('cad-zone-stats-meters');

    if (devEl) devEl.innerText = `Dispositivos en Zona: ${inZoneNodes.length}`;
    if (linkEl) linkEl.innerText = `Enlaces Activos: ${(this.app?.engine || this.app?.networkEngine)?.links?.length || 0}`;
    if (meterEl) {
      const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;
      const mArea = ((targetBox.width * targetBox.height) / (pxPerMeter * pxPerMeter)).toFixed(1);
      meterEl.innerText = `Superficie Delimitada: ${mArea} m²`;
    }
  }

  // -------------------------------------------------------------------------
  // 9. ARCHITECTURAL CAD TITLE BLOCK (OFFICIAL CLEAN STYLING)
  // -------------------------------------------------------------------------
  _renderArchitecturalTitleBlock(ctx, w, h, zoneTitle, projectName, author) {
    ctx.save();
    // Outer boundary line
    ctx.strokeStyle = '#ea7600';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Inner hairline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Title Block Box on bottom-right corner
    const tbW = 480;
    const tbH = 136;
    const tbX = w - 26 - tbW;
    const tbY = h - 26 - tbH;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(tbX, tbY, tbW, tbH);
    ctx.strokeStyle = '#ea7600';
    ctx.lineWidth = 2;
    ctx.strokeRect(tbX, tbY, tbW, tbH);

    // Program Branding (Clean Official Jaspe Theme)
    ctx.fillStyle = '#ea7600';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText('JASPE PACKET TRACER • PLANO TÉCNICO CAD', tbX + 18, tbY + 26);

    // Project Name
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.fillText(projectName.substring(0, 36), tbX + 18, tbY + 52);

    // Sector / Department Name
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillText(`SECTOR: ${zoneTitle}`, tbX + 18, tbY + 76);

    // Details Grid
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Inter, sans-serif';
    const dateStr = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
    ctx.fillText(`Escala: 1:100 (1m = 85px)  |  Fecha: ${dateStr}`, tbX + 18, tbY + 100);
    ctx.fillText(`Autor / Diseñador: ${author}`, tbX + 18, tbY + 118);

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 10. EXECUTE PRINT (NATIVE PRINT DIALOG WITH SEPARATE VERTICAL IP SHEET)
  // -------------------------------------------------------------------------
  executePrintAction() {
    const canvas = document.getElementById('cad-preview-canvas');
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    const projName = document.getElementById('cad-input-project')?.value || 'Infraestructura de Red Jaspe';
    const author = document.getElementById('cad-input-author')?.value || 'Ingeniero de Redes Cisco';
    const orientation = this.orientation;

    const nodes = Array.from((this.app?.engine || this.app?.networkEngine)?.nodes?.values() || []);
    let targetZone = this.zones.find(z => z.id === this.activeZoneId);

    // Build IP Tables: Separate per department and ONLY functional assigned IPs
    let ipTablesContent = '';

    const buildTableForNodeList = (nodeList, title, color = '#ea7600') => {
      // Filter nodes that actually have at least one assigned IPv4
      const validNodes = [];
      nodeList.forEach(n => {
        const activeIfaces = Object.entries(n.interfaces || {}).filter(([ifName, ifData]) => {
          const ip = (ifData?.ip || '').trim();
          return ip !== '' && ip !== 'No asignada' && ip !== '0.0.0.0';
        });
        if (activeIfaces.length > 0) {
          validNodes.push({ node: n, ifaces: activeIfaces });
        }
      });

      if (validNodes.length === 0) return '';

      let rows = '';
      validNodes.forEach(({ node, ifaces }) => {
        ifaces.forEach(([ifName, ifData], idx) => {
          rows += `
            <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
              ${idx === 0 ? `<td rowspan="${ifaces.length}" style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:700;vertical-align:top;color:#0f172a;">${node.name}</td><td rowspan="${ifaces.length}" style="padding:6px 10px;border:1px solid #cbd5e1;vertical-align:top;color:#475569;">${node.modelName || node.type}</td>` : ''}
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-family:monospace;font-weight:600;">${ifName}</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-family:monospace;color:#0284c7;font-weight:700;">${ifData.ip}</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-family:monospace;color:#64748b;">${ifData.mask || ifData.subnet || '255.255.255.0'}</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#475569;">${node.gateway || ifData.gateway || 'VLAN 1'}</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#059669;font-weight:700;">UP</td>
            </tr>
          `;
        });
      });

      return `
        <div style="margin-bottom:24px;">
          <h3 style="font-size:13px;font-weight:700;color:#0f172a;border-bottom:2px solid ${color};padding-bottom:5px;margin:16px 0 8px 0;letter-spacing:0.3px;">
            ${title}
          </h3>
          <table style="width:100%;border-collapse:collapse;font-size:11px;text-align:left;">
            <thead>
              <tr style="background:#0f172a;color:#ffffff;font-size:10.5px;text-transform:uppercase;">
                <th style="padding:7px 10px;border:1px solid #334155;">Dispositivo</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Modelo / Tipo</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Interfaz Activa</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Dirección IPv4</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Máscara Subred</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Gateway / VLAN</th>
                <th style="padding:7px 10px;border:1px solid #334155;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      `;
    };

    if (this.includeIpTable) {
      if (this.activeZoneId === 'all') {
        // Group by department
        const assignedNodeIds = new Set();
        this.zones.forEach(z => {
          const deptNodes = nodes.filter(n => n.x >= z.x && n.x <= z.x + z.width && n.y >= z.y && n.y <= z.y + z.height);
          deptNodes.forEach(dn => assignedNodeIds.add(dn.id));
          ipTablesContent += buildTableForNodeList(deptNodes, `TABLA DE DIRECCIONAMIENTO IP • DEPARTAMENTO: ${z.name.toUpperCase()}`, z.color || '#ea7600');
        });

        // Unassigned / general core nodes
        const coreNodes = nodes.filter(n => !assignedNodeIds.has(n.id));
        if (coreNodes.length > 0) {
          ipTablesContent += buildTableForNodeList(coreNodes, 'TABLA DE DIRECCIONAMIENTO IP • INFRAESTRUCTURA GENERAL / TRONCAL', '#38bdf8');
        }
      } else if (targetZone) {
        // Department-specific table
        const deptNodes = nodes.filter(n => n.x >= targetZone.x && n.x <= targetZone.x + targetZone.width && n.y >= targetZone.y && n.y <= targetZone.y + targetZone.height);
        ipTablesContent = buildTableForNodeList(deptNodes, `TABLA DE DIRECCIONAMIENTO IP • DEPARTAMENTO: ${targetZone.name.toUpperCase()}`, targetZone.color || '#ea7600');
      }

      if (!ipTablesContent.trim()) {
        ipTablesContent = `
          <div style="padding:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;color:#64748b;font-size:12px;text-align:center;">
            No se registran interfaces con direccionamiento IPv4 asignado y funcional en el área seleccionada.
          </div>
        `;
      }
    }

    // Hidden iframe for native printing with separated sheets
    let printFrame = document.getElementById('cad-print-iframe');
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'cad-print-iframe';
      printFrame.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;';
      document.body.appendChild(printFrame);
    }

    const doc = printFrame.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${projName} - Plano Técnico & Tablas IP</title>
        <style>
          @page {
            margin: 8mm;
          }
          @page page-diagram {
            size: ${orientation};
            margin: 8mm;
          }
          @page page-vertical-table {
            size: portrait;
            margin: 10mm;
          }
          body {
            margin: 0;
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            color: #0f172a;
            background: #ffffff;
          }
          /* Sheet 1: Plano Tecnico */
          .sheet-plano {
            page: page-diagram;
            page-break-after: always;
            break-after: page;
            height: 96vh;
            display: flex;
            flex-direction: column;
            box-sizing: border-box;
          }
          .header-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            font-size: 11px;
            color: #475569;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
          }
          .diagram-img {
            width: 100%;
            height: auto;
            max-height: 88vh;
            object-fit: contain;
            display: block;
            border: 1px solid #cbd5e1;
          }
          /* Sheet 2: Tablas de IP en Hoja Vertical Aparte */
          .sheet-iptable {
            page: page-vertical-table;
            page-break-before: always;
            break-before: page;
            padding: 10px 0;
            box-sizing: border-box;
          }
          .iptable-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 8px;
            margin-bottom: 16px;
          }
        </style>
      </head>
      <body>
        <!-- HOJA 1: PLANO TÉCNICO -->
        <div class="sheet-plano">
          <div class="header-info">
            <span><strong>Proyecto:</strong> ${projName}</span>
            <span><strong>Diseñador:</strong> ${author}</span>
            <span><strong>Fecha:</strong> ${new Date().toLocaleString('es-ES')}</span>
          </div>
          <img src="${dataUrl}" class="diagram-img" />
        </div>

        <!-- HOJA 2: TABLAS DE IP (EN FORMATO VERTICAL APARTE) -->
        ${this.includeIpTable ? `
        <div class="sheet-iptable">
          <div class="iptable-header">
            <div>
              <div style="font-size:16px;font-weight:bold;color:#0f172a;">JASPE PACKET TRACER • REPORTE DE DIRECCIONAMIENTO IP</div>
              <div style="font-size:11px;color:#64748b;">Interfaces activas y direccionamiento funcional asignado</div>
            </div>
            <div style="text-align:right;font-size:10.5px;color:#64748b;">
              <div><strong>Proyecto:</strong> ${projName}</div>
              <div><strong>Fecha:</strong> ${new Date().toLocaleDateString('es-ES')}</div>
            </div>
          </div>
          ${ipTablesContent}
        </div>
        ` : ''}
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printFrame.contentWindow.focus();
      if (!window.__DISABLE_NATIVE_PRINT_MODAL__) { printFrame.contentWindow.print(); }
    }, 350);
  }

  // -------------------------------------------------------------------------
  // 11. EXECUTE DOWNLOAD ACTION (4K PNG OR PRINT PDF CON SELECTOR NATIVO)
  // -------------------------------------------------------------------------
  async saveWithNativePicker(dataUrlOrBlob, suggestedName, mimeType, description) {
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const ext = suggestedName.split('.').pop();
        const handle = await window.showSaveFilePicker({
          suggestedName: suggestedName,
          types: [{
            description: description || 'Archivo de Exportación',
            accept: { [mimeType]: ['.' + ext] }
          }]
        });
        const writable = await handle.createWritable();
        if (typeof dataUrlOrBlob === 'string' && dataUrlOrBlob.startsWith('data:')) {
          const res = await fetch(dataUrlOrBlob);
          const blob = await res.blob();
          await writable.write(blob);
        } else {
          await writable.write(dataUrlOrBlob);
        }
        await writable.close();
        return true;
      } catch (err) {
        if (err.name === 'AbortError') return false; // Usuario canceló en el diálogo de Windows
        console.warn('showSaveFilePicker fallback:', err);
      }
    }

    const a = document.createElement('a');
    a.download = suggestedName;
    a.href = dataUrlOrBlob;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 200);
    return true;
  }

  async executeDownloadAction() {
    if (this.exportFormat === 'png') {
      // 4K Ultra HD Export (3840 x 2160)
      const outW = 3840;
      const outH = 2160;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = outW;
      offCanvas.height = outH;
      const ctx = offCanvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Fondo oscuro NOC de alta resolución
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outW, outH);

      const previewCanvas = document.getElementById('cad-preview-canvas');
      if (previewCanvas && previewCanvas.width > 0 && previewCanvas.height > 0) {
        // Escalar preservando aspecto y máxima nitidez 4K
        const scale = Math.min(outW / previewCanvas.width, outH / previewCanvas.height);
        const dw = previewCanvas.width * scale;
        const dh = previewCanvas.height * scale;
        const dx = (outW - dw) / 2;
        const dy = (outH - dh) / 2;
        ctx.drawImage(previewCanvas, dx, dy, dw, dh);
      } else if (this.app?.canvasRenderer?.canvas) {
        const mc = this.app.canvasRenderer.canvas;
        const scale = Math.min(outW / mc.width, outH / mc.height);
        const dw = mc.width * scale;
        const dh = mc.height * scale;
        const dx = (outW - dw) / 2;
        const dy = (outH - dh) / 2;
        ctx.drawImage(mc, dx, dy, dw, dh);
      }

      // Clean export without banner overlay

      const dataUrl = offCanvas.toDataURL('image/png', 1.0);
      const zName = this.activeZoneId === 'all' ? 'General' : (this.zones.find(z => z.id === this.activeZoneId)?.name || 'Zona');
      const safeName = zName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Jaspe_Plano_4K_${safeName}_${Date.now()}.png`;

      const saved = await this.saveWithNativePicker(dataUrl, filename, 'image/png', 'Plano 4K Ultra HD (*.png)');
      if (saved && this.app?._showToast) {
        this.app._showToast(`Plano 4K Ultra HD (3840x2160) guardado exitosamente.`, 'success');
      }
    } else {
      // PDF format: execute native print to PDF with separate sheets
      this.executePrintAction();
      if (this.app?._showToast) this.app._showToast(`Preparando documento PDF con hojas independientes para plano e IPs...`, 'info');
    }
  }

  // -------------------------------------------------------------------------
  // 12. DRAW ZONES (CALLED EXCLUSIVELY INSIDE CAD VIEWPORT)
  // -------------------------------------------------------------------------
  drawZones(ctx) {
    if (!this.zones || this.zones.length === 0) return;

    this.zones.forEach(zone => {
      ctx.save();
      ctx.strokeStyle = zone.color || 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([8, 4]);

      // Soft colored fill
      ctx.fillStyle = zone.color ? (zone.color + '18') : 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
      ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
      ctx.setLineDash([]);

      // Top title pill
      const titleW = Math.min(260, Math.max(140, zone.width));
      ctx.fillStyle = zone.color || '#38bdf8';
      ctx.fillRect(zone.x, zone.y, titleW, 24);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(zone.name, zone.x + 8, zone.y + 12);

      // Bottom-right dimensions tag
      const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;
      const mW = (zone.width / pxPerMeter).toFixed(1);
      const mH = (zone.height / pxPerMeter).toFixed(1);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(zone.x + zone.width - 95, zone.y + zone.height - 20, 95, 20);
      ctx.fillStyle = zone.color || '#38bdf8';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillText(`${mW}m × ${mH}m`, zone.x + zone.width - 90, zone.y + zone.height - 10);

      ctx.restore();
    });
  }

  // -------------------------------------------------------------------------
  // 13. FULL PRESUPUESTO & BILL OF MATERIALS (BOM) SUITE
  // -------------------------------------------------------------------------
  // -------------------------------------------------------------------------
  // 13. FULL PRESUPUESTO & BILL OF MATERIALS (BOM) SUITE
  // -------------------------------------------------------------------------
  renderBudgetModal() {
    let modal = document.getElementById('modal-budget-bom');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-budget-bom';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.background = 'transparent';
    modal.style.pointerEvents = 'none';

    const tbBudget = document.getElementById('pt-minimized-taskbar');
    if (tbBudget) {
      const p = tbBudget.querySelector('.minimized-window-bar[data-overlay-id="' + modal.id + '"]');
      if (p) p.remove();
    }

    // 1. Collect nodes and links from network engine
    const nodes = Array.from((this.app?.engine || this.app?.networkEngine)?.nodes?.values() || []);
    const links = (this.app?.engine || this.app?.networkEngine)?.links || [];
    const pxPerMeter = this.app?.canvasRenderer?.blueprintManager?.pxPerMeter || 85.0;

    // 2. Baseline Benchmark Catalog (USD)
    const baselinePricing = {
      // 1. ROUTERS (FIRST HIERARCHY)
      'router_2911': { name: 'Cisco 2911 Integrated Services Router (ISR G2)', cat: 'routers', price: 220.00 },
      'router_1941': { name: 'Cisco 1941 Modular Security Router', cat: 'routers', price: 165.00 },
      'router_4331': { name: 'Cisco ISR 4331 Gigabit Enterprise Router', cat: 'routers', price: 480.00 },
      'router_4321': { name: 'Cisco ISR 4321 Gigabit Modular Router', cat: 'routers', price: 390.00 },
      'router_2811': { name: 'Cisco 2811 Modular Multiservice Router', cat: 'routers', price: 140.00 },
      'router_819': { name: 'Cisco 819 Hardened M2M Gateway Router', cat: 'routers', price: 195.00 },
      'router_generic': { name: 'Router Modular de Borde Genérico', cat: 'routers', price: 180.00 },
      'mikrotik_ccr2004': { name: 'MikroTik CCR2004-1G-12S+2XS Cloud Core Router', cat: 'routers', price: 495.00 },
      'mikrotik_hex_s': { name: 'MikroTik hEX S 5xGE + SFP Router (RB760iGS)', cat: 'routers', price: 79.00 },
      'be12-pro': { name: 'Tenda BE12 Pro Wi-Fi 7 Multi-Gigabit Router', cat: 'routers', price: 119.00 },
      'tenda_tx12_pro': { name: 'Tenda TX12 Pro Wi-Fi 6 AX3000 Router', cat: 'routers', price: 54.00 },
      'tenda_tx2_pro': { name: 'Tenda TX2 Pro Wi-Fi 6 AX1500 Router', cat: 'routers', price: 38.00 },
      'xiaomi_ax3000': { name: 'Xiaomi Router AX3000 Dual-Band Wi-Fi 6', cat: 'routers', price: 49.00 },
      'mercusys_mr80x': { name: 'Mercusys MR80X AX3000 Gigabit Wi-Fi 6 Router', cat: 'routers', price: 45.00 },
      'mercusys_mr70x': { name: 'Mercusys MR70X AX1800 Wi-Fi 6 Router', cat: 'routers', price: 36.00 },
      'modem_dsl': { name: 'Módem Gateway VDSL2/ADSL2+ Residencial', cat: 'routers', price: 45.00 },
      'modem_cable': { name: 'Módem DOCSIS 3.1 Gigabit Gateway', cat: 'routers', price: 65.00 },

      // 2. SWITCHES (CONMUTADORES)
      'switch_2960': { name: 'Cisco Catalyst 2960-24TT-L 24 Puertos + 2 GE', cat: 'switches', price: 175.00 },
      'switch_3560': { name: 'Cisco Catalyst 3560-24PS Multi-Layer L3 PoE Switch', cat: 'switches', price: 265.00 },
      'switch_3650': { name: 'Cisco Catalyst 3650-24TS L3 Gigabit Switch', cat: 'switches', price: 420.00 },
      'switch_2950': { name: 'Cisco Catalyst 2950-24 Conmutador FastEthernet', cat: 'switches', price: 95.00 },
      'switch_ie3000': { name: 'Cisco Industrial Ethernet IE-3000-4TC', cat: 'switches', price: 580.00 },
      'switch_generic': { name: 'Switch Gestionable 24 Puertos Gigabit', cat: 'switches', price: 140.00 },
      'hub_generic': { name: 'Hub Ethernet Repetidor Multipuerto 8P', cat: 'switches', price: 30.00 },

      // 3. WIRELESS & ACCESS POINTS
      'ap_aironet': { name: 'Cisco Aironet 2802i Enterprise 802.11ac Wave 2 AP', cat: 'wireless', price: 185.00 },
      'access_point': { name: 'Punto de Acceso Inalámbrico Dual-Band Gigabit', cat: 'wireless', price: 75.00 },
      'home_router': { name: 'Router Wi-Fi Residencial 4 Puertos LAN', cat: 'wireless', price: 42.00 },
      'wlc_3504': { name: 'Cisco 3504 Wireless LAN Controller', cat: 'wireless', price: 650.00 },

      // 4. SEGURIDAD & FIREWALLS
      'firewall_asa': { name: 'Cisco ASA 5506-X con FirePOWER Services', cat: 'security', price: 340.00 },
      'fortigate_ngfw': { name: 'Fortinet FortiGate 60F Next-Gen Firewall', cat: 'security', price: 460.00 },

      // 5. SERVIDORES & RACKS 19"
      'server_web': { name: 'Servidor Rack 1U PowerEdge / ProLiant Xeon 32GB', cat: 'servers', price: 890.00 },
      'server_dhcp': { name: 'Servidor Rack 1U Dedicado de Servicios de Red', cat: 'servers', price: 750.00 },
      'router_2901': { name: 'Cisco 2901 Integrated Services Router', cat: 'routers', price: 195.00 },
      'router_1841': { name: 'Cisco 1841 Modular Services Router', cat: 'routers', price: 120.00 },
      'router_829': { name: 'Cisco 829 Industrial IoT Gateway Router', cat: 'routers', price: 210.00 },
      'router_cgr1240': { name: 'Cisco CGR 1240 Connected Grid Substation Router', cat: 'routers', price: 650.00 },
      'router_pt_empty': { name: 'Chasis Modular Router-PT-Empty', cat: 'routers', price: 90.00 },
      'switch_ie2000': { name: 'Cisco IE-2000 Industrial Ethernet Switch', cat: 'switches', price: 340.00 },
      'switch_pt_empty': { name: 'Chasis Modular Switch-PT-Empty', cat: 'switches', price: 75.00 },
      'repeater_pt': { name: 'Repetidor Físico de Red L1 Repeater-PT', cat: 'switches', price: 35.00 },
      'bridge_pt': { name: 'Puente Ethernet de Capa 2 Bridge-PT', cat: 'switches', price: 45.00 },
      'coaxial_splitter': { name: 'Divisor de Señal Coaxial Pasivo Splitter RF', cat: 'switches', price: 12.00 },
      'wlc_2504': { name: 'Cisco 2504 Wireless LAN Controller', cat: 'wireless', price: 320.00 },
      'lap_pt': { name: 'Punto de Acceso Ligero LAP-PT (Split-MAC)', cat: 'wireless', price: 140.00 },
      'ap_pt_a': { name: 'Punto de Acceso Wi-Fi Autónomo AP-PT-A (802.11a)', cat: 'wireless', price: 85.00 },
      'ap_pt_n': { name: 'Punto de Acceso Wi-Fi MIMO AP-PT-N (802.11n)', cat: 'wireless', price: 95.00 },
      'cell_tower': { name: 'Estación Base Celular 4G/5G Cell Tower', cat: 'wireless', price: 1850.00 },
      'co_server': { name: 'Servidor de Oficina Central CO Server Telco', cat: 'wireless', price: 1400.00 },
      'firewall_asa_5505': { name: 'Cisco ASA 5505 Security Appliance 8 Puertos', cat: 'security', price: 160.00 },
      'meraki_mx64': { name: 'Cisco Meraki MX64 Cloud Managed Security Appliance', cat: 'security', price: 380.00 },
      'cloud_empty': { name: 'Nube WAN Multiprotocolo Modular Cloud-PT-Empty', cat: 'security', price: 250.00 },
      'sniffer_pt': { name: 'Analizador de Red en Línea Sniffer-PT', cat: 'hosts', price: 190.00 },
      'voip_ata': { name: 'Adaptador VoIP ATA SPA112 2 Puertos FXS', cat: 'hosts', price: 42.00 },
      'analog_phone': { name: 'Teléfono Analógico de Marcación por Tonos', cat: 'hosts', price: 25.00 },
      'server_pt': { name: 'Servidor de Red Multifunción Server-PT', cat: 'hosts', price: 520.00 },
      'meraki_server': { name: 'Servidor de Panel en la Nube Meraki Dashboard', cat: 'hosts', price: 680.00 },
      'iot_fan': { name: 'Ventilador de Techo Inteligente Domótico', cat: 'iot', price: 55.00 },
      'iot_door': { name: 'Puerta con Cerradura Electrónica Inteligente', cat: 'iot', price: 85.00 },
      'iot_garage': { name: 'Portón Automatizado de Garaje Motorizado', cat: 'iot', price: 145.00 },
      'iot_lamp': { name: 'Lámpara LED Inteligente Regulable con Dimmer', cat: 'iot', price: 18.00 },
      'iot_motion': { name: 'Detector de Presencia y Movimiento PIR', cat: 'iot', price: 24.00 },
      'iot_smoke': { name: 'Detector Inteligente de Humo y Gases', cat: 'iot', price: 32.00 },
      'iot_thermostat': { name: 'Termostato Ambiental Digital Climatizador', cat: 'iot', price: 65.00 },
      'iot_window': { name: 'Ventana con Actuador Lineal Automatizado', cat: 'iot', price: 110.00 },
      'iot_valve': { name: 'Electroválvula Solenoide de Corte de Agua', cat: 'iot', price: 48.00 },
      'iot_siren': { name: 'Sirena de Alarma Estroboscópica 110dB', cat: 'iot', price: 28.00 },
      'iot_battery': { name: 'Batería de Respaldo Residencial de Litio', cat: 'iot', price: 220.00 },
      'iot_solar': { name: 'Panel Solar Fotovoltaico Monocristalino', cat: 'iot', price: 180.00 },
      'iot_wind': { name: 'Turbina Eólica Doméstica para Microred', cat: 'iot', price: 340.00 },
      'iot_power_meter': { name: 'Medidor Bidireccional de Potencia Eléctrica', cat: 'iot', price: 75.00 },
      'iot_sprinkler': { name: 'Aspersor de Césped Automatizado Smart', cat: 'iot', price: 35.00 },
      'iot_street_lamp': { name: 'Luminaria Pública Smart City con Fotocelda', cat: 'iot', price: 130.00 },
      'iot_traffic_light': { name: 'Semáforo Inteligente de Tráfico Urbano', cat: 'iot', price: 210.00 },
      'iot_rfid': { name: 'Lector de Proximidad RFID Control de Acceso', cat: 'iot', price: 45.00 },
      'iot_mcu': { name: 'Placa Microcontroladora Programable MCU-PT', cat: 'iot', price: 22.00 },
      'iot_sbc': { name: 'Computadora de Placa Única Embebida SBC-PT', cat: 'iot', price: 45.00 },
      'iot_custom': { name: 'Cable Personalizado IoT Pines GPIO', cat: 'cables', price: 8.00 },
      'cable_usb': { name: 'Cable de Conexión USB de Datos', cat: 'cables', price: 6.00 },
      'wall_rack': { name: 'Gabinete Rack de Pared 19" 9U Puerta Vidrio', cat: 'servers', price: 145.00 },
      'cloud_pt': { name: 'Acometida Troncal WAN / Enlace ISP Dedicado', cat: 'servers', price: 210.00 },

      // 6. TERMINALES & DISPOSITIVOS FINALES (HOSTS & IOT)
      'pc': { name: 'Estación de Trabajo PC Escritorio Core i5 / 16GB', cat: 'hosts', price: 480.00 },
      'laptop': { name: 'Computadora Portátil Profesional 15.6" Full HD', cat: 'hosts', price: 620.00 },
      'printer': { name: 'Impresora Láser de Red Multifuncional Dúplex', cat: 'hosts', price: 280.00 },
      'ip_phone': { name: 'Teléfono IP Cisco 7841 4 Líneas Gigabit PoE', cat: 'hosts', price: 75.00 },
      'cctv_camera': { name: 'Cámara CCTV IP Domo PoE Full HD 4MP', cat: 'hosts', price: 85.00 },
      'smart_tv': { name: 'Pantalla Smart TV 55" 4K para Sala de Juntas', cat: 'hosts', price: 390.00 },
      'smartphone': { name: 'Terminal Móvil / Smartphone Wi-Fi 6', cat: 'hosts', price: 220.00 },
      'tablet': { name: 'Tablet Corporativa 10.5" Wi-Fi', cat: 'hosts', price: 260.00 },
      'iot_sensor': { name: 'Sensor Inteligente IoT Ambiental (Temp/Hum/Pres)', cat: 'hosts', price: 35.00 },
      'iot_actuator': { name: 'Actuador de Control IoT / Módulo Relé Ethernet', cat: 'hosts', price: 38.00 },

      // 7. CANALIZACIÓN & ELEMENTOS PASIVOS
      'raceway_pvc': { name: 'Canaleta de PVC 40x25 con División (Tramo 2m)', cat: 'passives', price: 4.50 },
      'conduit_emt': { name: 'Tubería Metálica EMT 3/4" (Tramo 3m)', cat: 'passives', price: 7.20 },
      'cable_tray': { name: 'Bandeja Portacable Malla Tipo Escalera 100mm (m)', cat: 'passives', price: 14.00 },
      'junction_box': { name: 'Caja de Registro Cuadrada 10x10cm con Tapa', cat: 'passives', price: 3.80 },
      'faceplate_rj45': { name: 'Placa Faceplate 2 Puertos con Jack Keystone Cat6', cat: 'passives', price: 4.20 }
    };

    // Merge baseline with live / cached market prices
    const PRICING = {};
    for (const [k, v] of Object.entries(baselinePricing)) {
      PRICING[k] = Object.assign({}, v);
      if (this.marketPricing && this.marketPricing[k] && typeof this.marketPricing[k].price === 'number') {
        PRICING[k].price = this.marketPricing[k].price;
      }
    }

    // Fallback resolver for unknown custom devices
    const getDevicePricing = (type, name, cat) => {
      const tLower = (type || '').toLowerCase();
      const nLower = (name || '').toLowerCase();

      for (const k of Object.keys(PRICING)) {
        if (tLower === k || tLower.includes(k) || nLower.includes(k.replace(/_/g, ' '))) {
          return PRICING[k];
        }
      }

      // Fallback by category
      if (cat === 'routers' || tLower.includes('router') || tLower.includes('modem') || tLower.includes('ccr') || tLower.includes('tenda')) {
        return { name: name || 'Router Modular de Red', cat: 'routers', price: 180.00 };
      }
      if (cat === 'switches' || tLower.includes('switch') || tLower.includes('catalyst')) {
        return { name: name || 'Switch Gestionable Ethernet', cat: 'switches', price: 150.00 };
      }
      if (cat === 'wireless' || tLower.includes('ap') || tLower.includes('wifi') || tLower.includes('aironet')) {
        return { name: name || 'Dispositivo Wi-Fi Inalámbrico', cat: 'wireless', price: 65.00 };
      }
      if (cat === 'security' || tLower.includes('firewall') || tLower.includes('asa') || tLower.includes('forti')) {
        return { name: name || 'Appliance de Seguridad Firewall', cat: 'security', price: 350.00 };
      }
      if (cat === 'servers' || tLower.includes('server') || tLower.includes('rack')) {
        return { name: name || 'Servidor Rack 1U', cat: 'servers', price: 800.00 };
      }
      if (cat === 'hosts' || tLower.includes('pc') || tLower.includes('laptop') || tLower.includes('phone') || tLower.includes('tv') || tLower.includes('camera')) {
        return { name: name || 'Dispositivo Terminal de Red', cat: 'hosts', price: 250.00 };
      }
      return { name: name || 'Dispositivo de Red', cat: 'hosts', price: 120.00 };
    };

    // 3. Cabling Pricing Matrix with Market Price integration
    const CABLE_PRICING = {
      'copper': { name: 'Cable UTP Cat6 100% Cobre Puro 23AWG (Metraje)', pricePerMeter: 1.20, isMetric: true },
      'crossover': { name: 'Cable UTP Cat6 Cruzado / Patch Cord Industrial', pricePerMeter: 1.25, isMetric: true },
      'fiber': { name: 'Cable Fibra Óptica Monomodo OS2 9/125um Blindada', pricePerMeter: 3.50, isMetric: true },
      'coaxial': { name: 'Cable Coaxial RG-6 Cuádruple Malla 75 Ohm (m)', pricePerMeter: 1.10, isMetric: true },
      'serial': { name: 'Cable Troncal Serial V.35 / Smart Serial Cisco (Kit)', pricePerMeter: 22.00, isMetric: false },
      'phone': { name: 'Cable Telefónico 2 Pares Categoría 3 (Metraje)', pricePerMeter: 0.45, isMetric: true },
      'octal': { name: 'Cable Octal Asíncrono 8 Puertos RJ45 a CAB-HD8 (Kit)', pricePerMeter: 35.00, isMetric: false }
    };
    if (this.marketPricing) {
      if (this.marketPricing['cable_copper']) CABLE_PRICING['copper'].pricePerMeter = this.marketPricing['cable_copper'].pricePerMeter;
      if (this.marketPricing['cable_crossover']) CABLE_PRICING['crossover'].pricePerMeter = this.marketPricing['cable_crossover'].pricePerMeter;
      if (this.marketPricing['cable_fiber']) CABLE_PRICING['fiber'].pricePerMeter = this.marketPricing['cable_fiber'].pricePerMeter;
      if (this.marketPricing['cable_coaxial']) CABLE_PRICING['coaxial'].pricePerMeter = this.marketPricing['cable_coaxial'].pricePerMeter;
      if (this.marketPricing['cable_serial']) CABLE_PRICING['serial'].pricePerMeter = this.marketPricing['cable_serial'].pricePerMeter;
      if (this.marketPricing['cable_phone']) CABLE_PRICING['phone'].pricePerMeter = this.marketPricing['cable_phone'].pricePerMeter;
      if (this.marketPricing['cable_octal']) CABLE_PRICING['octal'].pricePerMeter = this.marketPricing['cable_octal'].pricePerMeter;
    }

    // 4. Quantify Hardware Actives
    const devCounts = {};
    nodes.forEach(n => {
      const typeKey = n.type || 'generic';
      const pInfo = getDevicePricing(n.type, n.name, n.category);
      if (!devCounts[typeKey]) {
        devCounts[typeKey] = {
          category: pInfo.cat,
          name: pInfo.name,
          qty: 0,
          unitPrice: pInfo.price
        };
      }
      devCounts[typeKey].qty++;
    });

    // 5. Quantify Structured Cabling
    const cableMetrics = {};
    Object.keys(CABLE_PRICING).forEach(k => {
      cableMetrics[k] = {
        name: CABLE_PRICING[k].name,
        isMetric: CABLE_PRICING[k].isMetric,
        pricePerMeter: CABLE_PRICING[k].pricePerMeter,
        linkCount: 0,
        totalPx: 0,
        totalMeters: 0
      };
    });

    const linkDetails = [];
    links.forEach(l => {
      const srcId = l.srcNodeId || l.source;
      const dstId = l.dstNodeId || l.target;
      const n1 = (this.app?.engine || this.app?.networkEngine)?.nodes?.get(srcId);
      const n2 = (this.app?.engine || this.app?.networkEngine)?.nodes?.get(dstId);
      if (!n1 || !n2) return;

      const rawDist = Math.hypot(n2.x - n1.x, n2.y - n1.y);
      const realMeters = Math.max(0.8, (rawDist / pxPerMeter) * 1.15); // +15% curva de holgura

      const rawType = (l.type || 'copper').toLowerCase();
      let metricKey = 'copper';
      if (rawType.includes('cross')) metricKey = 'crossover';
      else if (rawType.includes('fiber') || rawType.includes('fibra')) metricKey = 'fiber';
      else if (rawType.includes('coax')) metricKey = 'coaxial';
      else if (rawType.includes('serial')) metricKey = 'serial';
      else if (rawType.includes('phone') || rawType.includes('telef')) metricKey = 'phone';
      else if (rawType.includes('console') || rawType.includes('octal')) metricKey = 'octal';
      else if (rawType.includes('straight') || rawType.includes('copper')) metricKey = 'copper';

      if (!cableMetrics[metricKey]) metricKey = 'copper';

      cableMetrics[metricKey].linkCount++;
      cableMetrics[metricKey].totalPx += rawDist;
      cableMetrics[metricKey].totalMeters += realMeters;

      linkDetails.push({
        id: l.id,
        srcName: n1.name,
        srcPort: l.srcPort || 'Port1',
        dstName: n2.name,
        dstPort: l.dstPort || 'Port2',
        typeName: cableMetrics[metricKey].name,
        meters: realMeters
      });
    });

    // 6. Strict Hierarchy Order
    const HIERARCHY = [
      { key: 'routers', title: '1. Enrutadores de Red (Routers & Gateways)', color: '#10b981' },
      { key: 'switches', title: '2. Conmutadores de Acceso & Distribución (Switches)', color: '#0284c7' },
      { key: 'wireless', title: '3. Dispositivos Inalámbricos (Wi-Fi APs & Controladores)', color: '#f59e0b' },
      { key: 'security', title: '4. Seguridad Perimetral & Firewalls (NGFW / ASA)', color: '#ef4444' },
      { key: 'servers', title: '5. Servidores de Datos & Gabinetes Rack 19"', color: '#8b5cf6' },
      { key: 'hosts', title: '6. Terminales de Usuario & Puntos Finales (PCs, Laptops, IoT)', color: '#06b6d4' },
      { key: 'passives', title: '7. Canalización & Elementos Pasivos', color: '#64748b' }
    ];

    let totalHardwareCost = 0;
    let totalCablingCost = 0;
    let totalCablingMeters = 0;
    let itemNumber = 1;
    let tableRowsHtml = '';

    HIERARCHY.forEach(cat => {
      const itemsInCat = Object.values(devCounts).filter(i => i.category === cat.key);
      if (itemsInCat.length > 0) {
        tableRowsHtml += `
          <tr style="background:#161d2a;font-weight:700;color:${cat.color};">
            <td colspan="5" style="padding:6px 10px;border-top:1px solid #283042;border-bottom:1px solid #283042;font-size:11px;letter-spacing:0.4px;">
              ${cat.title}
            </td>
          </tr>
        `;

        itemsInCat.forEach(item => {
          const subtotal = item.qty * item.unitPrice;
          totalHardwareCost += subtotal;
          tableRowsHtml += `
            <tr style="border-bottom:1px solid #1c2230;transition:background 0.15s;" onmouseover="this.style.background='#171d2b'" onmouseout="this.style.background='transparent'">
              <td style="padding:6px 10px;color:#94a3b8;font-family:monospace;width:45px;text-align:center;">#${String(itemNumber++).padStart(2, '0')}</td>
              <td style="padding:6px 12px;font-weight:600;color:#f8fafc;">${item.name}</td>
              <td style="padding:6px 10px;color:#cbd5e1;font-family:monospace;width:140px;text-align:center;">${item.qty} un.</td>
              <td style="padding:6px 12px;color:#94a3b8;font-family:monospace;width:135px;text-align:right;">$${item.unitPrice.toFixed(2)} USD</td>
              <td style="padding:6px 12px;font-weight:700;color:#10b981;font-family:monospace;width:135px;text-align:right;">$${subtotal.toFixed(2)} USD</td>
            </tr>
          `;
        });
      }
    });

    // Add Cabling Section
    const activeCables = Object.values(cableMetrics).filter(c => c.linkCount > 0);
    if (activeCables.length > 0) {
      tableRowsHtml += `
        <tr style="background:#161d2a;font-weight:700;color:#ea7600;">
          <td colspan="5" style="padding:6px 10px;border-top:1px solid #283042;border-bottom:1px solid #283042;font-size:11px;letter-spacing:0.4px;">
            8. Cableado Estructurado (Metrajes Totales por Tipo de Medio)
          </td>
        </tr>
      `;

      activeCables.forEach(c => {
        const roundedMeters = Math.round(c.totalMeters * 10) / 10;
        const subtotal = c.isMetric ? (roundedMeters * c.pricePerMeter) : (c.linkCount * c.pricePerMeter);
        totalCablingCost += subtotal;
        if (c.isMetric) totalCablingMeters += roundedMeters;

        const qtyDisplay = c.isMetric ? `${roundedMeters.toFixed(1)} m (${c.linkCount} enlace${c.linkCount > 1 ? 's' : ''})` : `${c.linkCount} kits`;

        tableRowsHtml += `
          <tr style="border-bottom:1px solid #1c2230;transition:background 0.15s;" onmouseover="this.style.background='#171d2b'" onmouseout="this.style.background='transparent'">
            <td style="padding:6px 10px;color:#94a3b8;font-family:monospace;width:45px;text-align:center;">#${String(itemNumber++).padStart(2, '0')}</td>
            <td style="padding:6px 12px;font-weight:600;color:#f8fafc;">${c.name}</td>
            <td style="padding:6px 10px;color:#38bdf8;font-weight:700;font-family:monospace;width:140px;text-align:center;">${qtyDisplay}</td>
            <td style="padding:6px 12px;color:#94a3b8;font-family:monospace;width:135px;text-align:right;">$${c.pricePerMeter.toFixed(2)} USD</td>
            <td style="padding:6px 12px;font-weight:700;color:#10b981;font-family:monospace;width:135px;text-align:right;">$${subtotal.toFixed(2)} USD</td>
          </tr>
        `;
      });

      // Detalle Punto a Punto de Metrajes de Cable en el Presupuesto
      if (linkDetails.length > 0) {
        tableRowsHtml += `
          <tr style="background:#161d2a;font-weight:700;color:#38bdf8;">
            <td colspan="5" style="padding:6px 10px;border-top:1px solid #283042;border-bottom:1px solid #283042;font-size:11px;letter-spacing:0.4px;">
              9. Desglose Punto a Punto de Metrajes de Cable Medidos en Plano (${totalCablingMeters.toFixed(1)} m en total)
            </td>
          </tr>
        `;
        linkDetails.forEach((ld, lIdx) => {
          tableRowsHtml += `
            <tr style="border-bottom:1px solid #182030;background:rgba(15,23,42,0.45);transition:background 0.15s;" onmouseover="this.style.background='#1e293b'" onmouseout="this.style.background='rgba(15,23,42,0.45)'">
              <td style="padding:5px 10px;color:#64748b;font-family:monospace;width:45px;text-align:center;">L${String(lIdx + 1).padStart(2, '0')}</td>
              <td style="padding:5px 12px;color:#cbd5e1;font-size:11px;">
                <span style="color:#f8fafc;font-weight:600;">${ld.srcName}</span> <code style="color:#94a3b8;font-size:10px;">[${ld.srcPort}]</code> ↔ <span style="color:#f8fafc;font-weight:600;">${ld.dstName}</span> <code style="color:#94a3b8;font-size:10px;">[${ld.dstPort}]</code>
                <span style="font-size:10px;color:#64748b;margin-left:8px;">(${ld.typeName})</span>
              </td>
              <td style="padding:5px 10px;color:#84cc16;font-weight:700;font-family:monospace;width:140px;text-align:center;">
                ${ld.meters.toFixed(2)} m
              </td>
              <td style="padding:5px 12px;color:#64748b;font-family:monospace;font-size:10px;width:135px;text-align:right;">Medición en plano</td>
              <td style="padding:5px 12px;color:#10b981;font-family:monospace;font-size:11px;width:135px;text-align:right;">Incluido en total</td>
            </tr>
          `;
        });
      }
    }

    if (itemNumber === 1) {
      tableRowsHtml = `
        <tr>
          <td colspan="5" style="padding:30px;text-align:center;color:#64748b;font-size:13px;">
            No hay dispositivos ni enlaces de cableado colocados en el lienzo para presupuestar.
          </td>
        </tr>
      `;
    }

    const netSubtotal = totalHardwareCost + totalCablingCost;
    const estimatedTax = netSubtotal * 0.16;
    const grandTotal = netSubtotal + estimatedTax;

    const isOnline = navigator.onLine;

    // 7. Inject Modal UI (Balanced, Space-Optimized NOC Dashboard)
    modal.innerHTML = `
      <div class="modal-box budget-dialog-box" id="budget-main-window-box">
        
        <!-- Native Latia Window Header -->
        <div class="cad-dialog-header">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:nowrap;">
            <span style="color:#10b981;display:flex;align-items:center;">${CAD_ICONS.dollar}</span>
            <h3 style="margin:0;font-size:14px;font-weight:700;color:#f8fafc;letter-spacing:0.4px;white-space:nowrap;">Presupuesto & Metraje BOM de Red • Cotización Jerárquica</h3>
            
            <!-- Real-time Online Sync Indicator Badge -->
            <div id="budget-sync-badge" title="${isOnline ? 'Conectado a Internet: Precios de mercado sincronizados en tiempo real. Clic para forzar actualización.' : 'Sin conexión a Internet: Operando con catálogo local persistente.'}" style="display:inline-flex;align-items:center;gap:6px;background:${isOnline ? 'rgba(16,185,129,0.12)' : 'rgba(100,116,139,0.15)'};border:1px solid ${isOnline ? '#059669' : '#475569'};padding:3px 10px;border-radius:12px;font-size:11px;color:${isOnline ? '#10b981' : '#94a3b8'};font-weight:600;cursor:pointer;user-select:none;transition:all 0.15s;">
              <span style="width:7px;height:7px;background:${isOnline ? '#10b981' : '#64748b'};border-radius:50%;display:inline-block;${isOnline ? 'box-shadow:0 0 6px #10b981;' : ''}"></span>
              <span id="budget-sync-text">${isOnline ? 'En línea • Precios de mercado sincronizados' : 'Sin conexión • Catálogo local'}</span>
            </div>
          </div>
          <div class="window-controls">
            <button class="win-btn win-btn-min" id="btn-budget-win-min" title="Minimizar">_</button>
            <button class="win-btn win-btn-max" id="btn-budget-win-max" title="Maximizar / Restaurar">□</button>
            <button class="win-btn win-btn-close" id="btn-close-budget-modal" title="Cerrar ventana">&times;</button>
          </div>
        </div>

        <!-- Main Body: Compact Structured Layout (No awkward double scroll) -->
        <div style="flex:1;display:flex;flex-direction:column;min-height:0;padding:12px 18px;background:#11141c;gap:10px;overflow:hidden;">
          
          <!-- Key Metrics Top Strip: Ultra-Sleek Single 38px Row -->
          <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:10px;user-select:none;flex-shrink:0;">
            <div style="background:#161922;border:1px solid #283042;border-radius:5px;padding:6px 12px;display:flex;align-items:center;justify-content:space-between;height:38px;box-sizing:border-box;">
              <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#94a3b8;">Dispositivos</span>
              <strong style="font-size:13.5px;color:#38bdf8;font-family:monospace;">${nodes.length} Equipos</strong>
            </div>
            <div style="background:#161922;border:1px solid #283042;border-radius:5px;padding:6px 12px;display:flex;align-items:center;justify-content:space-between;height:38px;box-sizing:border-box;">
              <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#94a3b8;">Metraje Cableado</span>
              <strong style="font-size:13.5px;color:#84cc16;font-family:monospace;">${totalCablingMeters.toFixed(1)} m</strong>
            </div>
            <div style="background:#161922;border:1px solid #283042;border-radius:5px;padding:6px 12px;display:flex;align-items:center;justify-content:space-between;height:38px;box-sizing:border-box;">
              <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#94a3b8;">Subtotal Hardware</span>
              <strong style="font-size:13.5px;color:#f8fafc;font-family:monospace;">$${totalHardwareCost.toFixed(2)} USD</strong>
            </div>
            <div style="background:#161922;border:1px solid #283042;border-radius:5px;padding:6px 12px;display:flex;align-items:center;justify-content:space-between;height:38px;box-sizing:border-box;">
              <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#94a3b8;">Gran Total</span>
              <strong style="font-size:14px;color:#10b981;font-weight:800;font-family:monospace;">$${grandTotal.toFixed(2)} USD</strong>
            </div>
          </div>

          <!-- Hierarchical Table Container (Takes FULL Remaining Height with Smooth Independent Scrolling) -->
          <div style="flex:1;min-height:220px;background:#0d1117;border:1px solid #283042;border-radius:6px;overflow-y:auto;overflow-x:auto;box-shadow:inset 0 2px 6px rgba(0,0,0,0.5);">
            <table style="width:100%;border-collapse:collapse;font-size:11.5px;text-align:left;">
              <thead style="position:sticky;top:0;z-index:5;background:#161c28;box-shadow:0 2px 5px rgba(0,0,0,0.5);">
                <tr style="color:#94a3b8;border-bottom:1px solid #283042;font-size:10.5px;text-transform:uppercase;letter-spacing:0.5px;">
                  <th style="padding:8px 10px;width:45px;text-align:center;">Ítem</th>
                  <th style="padding:8px 12px;">Descripción del Equipo / Suministro</th>
                  <th style="padding:8px 10px;width:140px;text-align:center;">Cantidad / Longitud</th>
                  <th style="padding:8px 12px;width:135px;text-align:right;">Precio Unit. Estimado</th>
                  <th style="padding:8px 12px;width:135px;text-align:right;">Subtotal (USD)</th>
                </tr>
              </thead>
              <tbody id="budget-table-body">
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>

          <!-- Bottom Summary & Financial Breakdown (Clean Compact Horizontal 34px Strip) -->
          <div style="background:#161922;border:1px solid #283042;border-radius:5px;padding:6px 14px;display:flex;align-items:center;justify-content:flex-end;gap:18px;font-size:11.5px;user-select:none;flex-shrink:0;height:34px;box-sizing:border-box;">
            <div style="color:#94a3b8;">Hardware: <strong style="color:#f8fafc;font-family:monospace;">$${totalHardwareCost.toFixed(2)} USD</strong></div>
            <div style="color:#94a3b8;">Cableado: <strong style="color:#f8fafc;font-family:monospace;">$${totalCablingCost.toFixed(2)} USD</strong></div>
            <div style="color:#94a3b8;">Subtotal Neto: <strong style="color:#38bdf8;font-family:monospace;">$${netSubtotal.toFixed(2)} USD</strong></div>
            <div style="color:#94a3b8;">IVA (16%): <strong style="color:#cbd5e1;font-family:monospace;">$${estimatedTax.toFixed(2)} USD</strong></div>
            <div style="padding-left:8px;border-left:1px solid #374151;color:#10b981;font-weight:800;font-size:12.5px;">GRAN TOTAL: <strong style="font-family:monospace;">$${grandTotal.toFixed(2)} USD</strong></div>
          </div>

        </div>

        <!-- Footer Action Toolbar -->
        <div style="padding:10px 18px;background:#161922;border-top:1px solid #283042;display:flex;align-items:center;justify-content:space-between;user-select:none;flex-shrink:0;">
          <div style="font-size:11.5px;color:#94a3b8;display:flex;align-items:center;gap:6px;">
            <span style="color:#ea7600;display:flex;align-items:center;">${CAD_ICONS.cadRuler}</span>
            <span>Escala métrica de cableado: 1 metro = ${pxPerMeter.toFixed(1)} px (norma ANSI/TIA-568).</span>
          </div>
          <div style="display:flex;gap:10px;">
            <button id="btn-budget-print" style="background:#059669;border:none;color:#ffffff;padding:8px 16px;border-radius:5px;font-size:12.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:8px;box-shadow:0 3px 10px rgba(5,150,105,0.35);">
              ${CAD_ICONS.print} <span>Imprimir Cotización</span>
            </button>
            <button id="btn-budget-download" style="background:#ea7600;border:none;color:#ffffff;padding:8px 16px;border-radius:5px;font-size:12.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:8px;box-shadow:0 3px 10px rgba(234,118,0,0.35);">
              ${CAD_ICONS.download} <span>Descargar Presupuesto (PDF)</span>
            </button>
            <button id="btn-budget-close-btn" style="background:#242a38;border:1px solid #374151;color:#f8fafc;padding:8px 16px;border-radius:5px;font-size:12.5px;font-weight:600;cursor:pointer;">
              Cerrar
            </button>
          </div>
        </div>

      </div>
    `;

    // Attach listeners for the budget modal
    const closeBudgetModal = (e) => {
      if (e) e.stopPropagation();
      modal.classList.add('hidden');
      modal.style.display = 'none';
      const box = document.getElementById('budget-main-window-box');
      if (box) {
        box.classList.remove('minimized');
        box.style.display = 'none';
      }
      const tb = document.getElementById('pt-minimized-taskbar');
      if (tb) {
        const p = tb.querySelector('.minimized-window-bar[data-overlay-id="' + modal.id + '"]');
        if (p) p.remove();
      }
    };

    document.getElementById('btn-close-budget-modal')?.addEventListener('click', closeBudgetModal);
    document.getElementById('btn-budget-close-btn')?.addEventListener('click', closeBudgetModal);

    document.getElementById('btn-budget-win-min')?.addEventListener('click', (e) => {
      e.stopPropagation();
      modal.classList.add('hidden');
      modal.style.display = 'none';
      const box = document.getElementById('budget-main-window-box');
      if (box) {
        box.classList.add('minimized');
        box.style.display = 'none';
      }
      const appInst = this.app || window.app;
      if (appInst && typeof appInst._createMinimizedDockItem === 'function') {
        appInst._createMinimizedDockItem(modal, box);
      }
    });

    document.getElementById('btn-budget-win-max')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const box = document.getElementById('budget-main-window-box');
      if (box) {
        box.classList.toggle('maximized');
        box.classList.remove('minimized');
        if (box.classList.contains('maximized')) {
          box.dataset.prevLeft = box.style.left;
          box.dataset.prevTop = box.style.top;
          box.dataset.prevWidth = box.style.width;
          box.dataset.prevHeight = box.style.height;
          box.style.position = 'fixed';
          box.style.left = '10px';
          box.style.top = '10px';
          box.style.setProperty('width', 'calc(100vw - 20px)', 'important');
          box.style.setProperty('height', 'calc(100vh - 40px)', 'important');
        } else {
          box.style.left = box.dataset.prevLeft || '';
          box.style.top = box.dataset.prevTop || '';
          box.style.width = box.dataset.prevWidth || '';
          box.style.height = box.dataset.prevHeight || '';
        }
      }
    });

    const budgetBox = document.getElementById('budget-main-window-box');
    const budgetHeader = budgetBox?.querySelector('.cad-dialog-header');
    if (budgetBox && budgetHeader) {
      budgetBox.classList.remove('minimized');
      budgetBox.style.display = '';
      if (!budgetBox.style.left) {
        const w = Math.min(Math.max(window.innerWidth * 0.85, 800), 1260);
        const h = Math.min(Math.max(window.innerHeight * 0.82, 500), 820);
        budgetBox.style.setProperty('width', w + 'px', 'important');
        budgetBox.style.setProperty('height', h + 'px', 'important');
        budgetBox.style.setProperty('left', Math.max(10, Math.round((window.innerWidth - w) / 2)) + 'px', 'important');
        budgetBox.style.setProperty('top', Math.max(25, Math.round((window.innerHeight - h) / 2)) + 'px', 'important');
        budgetBox.style.setProperty('margin', '0', 'important');
      }
      if (window.makeWindowDraggable) window.makeWindowDraggable(budgetHeader, budgetBox);
      if (window.makeWindowResizable) {
        window.makeWindowResizable(budgetBox, {
          minWidth: 680,
          minHeight: 460
        });
      }
      budgetBox.addEventListener('mousedown', () => {
        const appInst = this.app || window.app;
        if (appInst?.bringToFront) appInst.bringToFront(modal);
      });
    }
    const appInst = this.app || window.app;
    if (appInst?.bringToFront) appInst.bringToFront(modal);

    // Re-sync market prices on badge click
    document.getElementById('budget-sync-badge')?.addEventListener('click', async () => {
      if (this.app?._showToast) this.app._showToast('Sincronizando precios de mercado en tiempo real...', 'info');
      await this.syncMarketPrices(true);
      this.renderBudgetModal();
      if (this.app?._showToast) this.app._showToast('Precios de mercado actualizados exitosamente.', 'success');
    });

    // Print & Download actions for Budget
    document.getElementById('btn-budget-print')?.addEventListener('click', () => {
      this.executeBudgetPrint(nodes, links, devCounts, cableMetrics, netSubtotal, estimatedTax, grandTotal);
    });

    document.getElementById('btn-budget-download')?.addEventListener('click', () => {
      this.executeBudgetPrint(nodes, links, devCounts, cableMetrics, netSubtotal, estimatedTax, grandTotal);
      if (this.app?._showToast) this.app._showToast('Preparando documento de cotización PDF para guardar...', 'info');
    });
  }

  // -------------------------------------------------------------------------
  // 14. EXECUTE FORMAL PRINT / PDF OF BILL OF MATERIALS (CHUNKED MULTI-PAGE)
  // -------------------------------------------------------------------------
  executeBudgetPrint(nodes, links, devCounts, cableMetrics, netSubtotal, estimatedTax, grandTotal) {
    let printFrame = document.getElementById('cad-budget-print-iframe');
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'cad-budget-print-iframe';
      printFrame.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;';
      document.body.appendChild(printFrame);
    }

    const doc = printFrame.contentWindow.document;
    doc.open();

    // Flatten all items strictly in hierarchy order
    const allTableRows = [];
    let idx = 1;

    const items = Object.values(devCounts);
    const order = [
      { key: 'routers', title: '1. ENRUTADORES DE RED (ROUTERS & GATEWAYS)' },
      { key: 'switches', title: '2. CONMUTADORES DE DISTRIBUCIÓN & ACCESO (SWITCHES L2/L3)' },
      { key: 'wireless', title: '3. DISPOSITIVOS INALÁMBRICOS (WI-FI & ACCESS POINTS)' },
      { key: 'security', title: '4. SEGURIDAD PERIMETRAL & CORTAFUEGOS (FIREWALLS & NGFW)' },
      { key: 'servers', title: '5. SERVIDORES E INFRAESTRUCTURA DE RACK 19"' },
      { key: 'hosts', title: '6. DISPOSITIVOS FINALES (PCS, LAPTOPS, TELEFONÍA IP & IOT)' },
      { key: 'passives', title: '7. CANALIZACIÓN & ELEMENTOS PASIVOS' }
    ];

    order.forEach(cat => {
      const filtered = items.filter(i => i.category === cat.key);
      if (filtered.length > 0) {
        allTableRows.push({ isHeader: true, title: cat.title });
        filtered.forEach(item => {
          const sub = item.qty * item.unitPrice;
          allTableRows.push({
            isHeader: false,
            num: idx++,
            name: item.name,
            qty: `${item.qty} un.`,
            unitPrice: `$${item.unitPrice.toFixed(2)} USD`,
            subtotal: `$${sub.toFixed(2)} USD`
          });
        });
      }
    });

    // Cabling
    const activeCables = Object.values(cableMetrics).filter(c => c.linkCount > 0);
    if (activeCables.length > 0) {
      allTableRows.push({ isHeader: true, title: '8. CABLEADO ESTRUCTURADO (METRAJE REAL MEDIDO EN PLANO)' });
      activeCables.forEach(c => {
        const meters = Math.round(c.totalMeters * 10) / 10;
        const sub = c.isMetric ? (meters * c.pricePerMeter) : (c.linkCount * c.pricePerMeter);
        const qtyStr = c.isMetric ? `${meters.toFixed(1)} m` : `${c.linkCount} kits`;
        allTableRows.push({
          isHeader: false,
          num: idx++,
          name: c.name,
          qty: qtyStr,
          unitPrice: `$${c.pricePerMeter.toFixed(2)} USD`,
          subtotal: `$${sub.toFixed(2)} USD`
        });
      });
    }

    // Chunking into pages of 20 items
    const PAGE_SIZE = 20;
    const pages = [];
    if (allTableRows.length === 0) {
      pages.push([]);
    } else {
      for (let i = 0; i < allTableRows.length; i += PAGE_SIZE) {
        pages.push(allTableRows.slice(i, i + PAGE_SIZE));
      }
    }

    let pagesHtml = '';
    pages.forEach((pageItems, pageIdx) => {
      const isFirstPage = (pageIdx === 0);
      const isLastPage = (pageIdx === pages.length - 1);

      let rowsHtml = '';
      if (pageItems.length === 0) {
        rowsHtml = `
          <tr>
            <td colspan="5" style="padding:20px;text-align:center;color:#64748b;">
              No hay dispositivos ni enlaces en la topología activa para presupuestar.
            </td>
          </tr>
        `;
      } else {
        pageItems.forEach(r => {
          if (r.isHeader) {
            rowsHtml += `
              <tr style="background:#f1f5f9;font-weight:bold;">
                <td colspan="5" style="padding:6px 8px;border:1px solid #cbd5e1;text-transform:uppercase;color:#0f172a;font-size:10.5px;">
                  ${r.title}
                </td>
              </tr>
            `;
          } else {
            rowsHtml += `
              <tr>
                <td style="padding:5px 8px;border:1px solid #e2e8f0;text-align:center;font-family:monospace;width:40px;">${r.num}</td>
                <td style="padding:5px 8px;border:1px solid #e2e8f0;font-weight:600;">${r.name}</td>
                <td style="padding:5px 8px;border:1px solid #e2e8f0;text-align:center;width:120px;">${r.qty}</td>
                <td style="padding:5px 8px;border:1px solid #e2e8f0;text-align:right;font-family:monospace;width:120px;">${r.unitPrice}</td>
                <td style="padding:5px 8px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;font-family:monospace;color:#059669;width:130px;">${r.subtotal}</td>
              </tr>
            `;
          }
        });
      }

      pagesHtml += `
        <div class="budget-page" style="${!isFirstPage ? 'page-break-before: always; break-before: page; margin-top:20px;' : ''}">
          <div class="header">
            <div>
              <div class="title">JASPE PACKET TRACER • BILL OF MATERIALS (BOM)</div>
              <div class="subtitle">Presupuesto y Metraje de Infraestructura de Red • Valores Estimados de Mercado ${pages.length > 1 ? `(Página ${pageIdx + 1} de ${pages.length})` : ''}</div>
            </div>
            <div style="text-align:right;font-size:10.5px;color:#64748b;">
              <div><strong>Fecha:</strong> ${new Date().toLocaleDateString('es-ES')}</div>
              <div><strong>Moneda:</strong> USD ($)</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">Ítem</th>
                <th>Descripción del Equipo / Suministro</th>
                <th style="width:120px;text-align:center;">Cantidad</th>
                <th style="width:120px;text-align:right;">P. Unit. Estimado</th>
                <th style="width:130px;text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          ${isLastPage ? `
          <div class="totals-box">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <span>Subtotal Neto:</span>
              <strong>$${netSubtotal.toFixed(2)} USD</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <span>IVA Estimado (16%):</span>
              <span>$${estimatedTax.toFixed(2)} USD</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:bold;color:#059669;border-top:1px solid #cbd5e1;padding-top:4px;">
              <span>GRAN TOTAL:</span>
              <span>$${grandTotal.toFixed(2)} USD</span>
            </div>
          </div>
          ` : ''}
        </div>
      `;
    });

    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Presupuesto Técnico & BOM - Jaspe Packet Tracer</title>
        <style>
          @page { size: portrait; margin: 10mm; }
          body { font-family: 'Inter', system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
          .budget-page { box-sizing: border-box; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #ea7600; padding-bottom: 8px; margin-bottom: 14px; }
          .title { font-size: 15px; font-weight: bold; color: #0f172a; letter-spacing: 0.3px; }
          .subtitle { font-size: 11px; color: #64748b; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10.5px; }
          th { background: #0f172a; color: #ffffff; padding: 6px 8px; border: 1px solid #cbd5e1; text-align: left; font-size: 10px; }
          .totals-box { width: 300px; margin-left: auto; border: 1px solid #cbd5e1; padding: 10px 14px; background: #f8fafc; font-size: 11px; border-radius: 4px; }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printFrame.contentWindow.focus();
      if (!window.__DISABLE_NATIVE_PRINT_MODAL__) { printFrame.contentWindow.print(); }
    }, 350);
  }
}

window.BudgetAndZoneManager = BudgetAndZoneManager;
