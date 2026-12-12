
// -----------------------------------------------------------------------------
// UNIFIED THEME-AWARE CUSTOM MODALS (Replaces native alert/confirm/prompt)
// -----------------------------------------------------------------------------
window.jaspeModal = {
  _open({ title = 'Jaspe Network Suite', message = '', mode = 'alert', defaultValue = '', placeholder = '', confirmText = 'Aceptar', cancelText = 'Cancelar', danger = false }) {
    return new Promise((resolve) => {
      document.getElementById('jaspe-unified-modal')?.remove();
      const ov = document.createElement('div');
      ov.id = 'jaspe-unified-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.62);backdrop-filter:blur(4px);z-index:99999999;display:flex;align-items:center;justify-content:center;padding:16px;';
      const accent = danger ? '#ef4444' : 'var(--blender-orange,#ea7600)';
      const okBg = danger ? '#dc2626' : 'var(--blender-orange,#ea7600)';
      ov.innerHTML = `
        <div style="width:min(420px,92vw);background:var(--blender-dark-850,#181d24);border:1px solid var(--blender-border,#334155);border-top:3px solid ${accent};border-radius:8px;padding:18px 20px;box-shadow:0 18px 45px rgba(0,0,0,0.45);color:var(--text-primary,#f8fafc);font-family:Inter,sans-serif;">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px;color:var(--text-primary,#f8fafc)">${title}</div>
          <p style="margin:0 0 ${mode === 'prompt' ? '10px' : '16px'} 0;font-size:12.5px;line-height:1.45;color:var(--text-secondary,#cbd5e1)">${message}</p>
          ${mode === 'prompt' ? `<input id="jum-input" type="text" value="${String(defaultValue).replace(/"/g, '&quot;')}" placeholder="${String(placeholder).replace(/"/g, '&quot;')}" style="width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:16px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-900,#0f172a);color:var(--text-primary,#f8fafc);font-size:12.5px;outline:none;">` : ''}
          <div style="display:flex;justify-content:flex-end;gap:8px">
            ${mode !== 'alert' ? `<button type="button" id="jum-cancel" style="padding:7px 14px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:12px;font-weight:600;cursor:pointer">${cancelText}</button>` : ''}
            <button type="button" id="jum-ok" style="padding:7px 14px;border-radius:5px;border:none;background:${okBg};color:#ffffff;font-size:12px;font-weight:700;cursor:pointer">${confirmText}</button>
          </div>
        </div>
      `;
      const cleanup = (val) => {
        window.removeEventListener('keydown', onKey);
        ov.remove();
        resolve(val);
      };
      const inputEl = ov.querySelector('#jum-input');
      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(mode === 'prompt' ? null : (mode === 'confirm' ? false : undefined));
        if (e.key === 'Enter') cleanup(mode === 'prompt' ? (inputEl?.value ?? '') : true);
      };
      window.addEventListener('keydown', onKey);
      ov.querySelector('#jum-cancel')?.addEventListener('click', () => cleanup(mode === 'prompt' ? null : false));
      ov.querySelector('#jum-ok')?.addEventListener('click', () => cleanup(mode === 'prompt' ? (inputEl?.value ?? '') : true));
      ov.addEventListener('click', (e) => {
        if (e.target === ov) cleanup(mode === 'prompt' ? null : (mode === 'confirm' ? false : undefined));
      });
      document.body.appendChild(ov);
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      } else {
        ov.querySelector('#jum-ok')?.focus();
      }
    });
  },
  alert(message, title = 'Aviso') {
    return this._open({ title, message, mode: 'alert', confirmText: 'Entendido' });
  },
  confirm(message, title = 'Confirmar acción', danger = false) {
    return this._open({ title, message, mode: 'confirm', danger });
  },
  prompt(message, defaultValue = '', title = 'Ingresar nombre') {
    return this._open({ title, message, mode: 'prompt', defaultValue });
  }
};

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

   JASPE PACKET TRACER GOD EDITION - MAIN APPLICATION CONTROLLER

   ========================================================================== */




// =============================================================================
// UNIVERSAL 8-DIRECTIONAL WINDOW RESIZER & HEADER DRAGGER
// =============================================================================
window.makeWindowResizable = function (modalBox, options = {}) {
  if (!modalBox || modalBox._isResizableAttached) return;
  modalBox._isResizableAttached = true;

  const minWidth = options.minWidth || 480;
  const minHeight = options.minHeight || 360;

  if (getComputedStyle(modalBox).position === 'static') {
    modalBox.style.position = 'relative';
  }

  const handles = [
    { dir: 'n', cursor: 'ns-resize', css: 'top:-4px;left:12px;right:12px;height:8px;' },
    { dir: 's', cursor: 'ns-resize', css: 'bottom:-4px;left:12px;right:12px;height:8px;' },
    { dir: 'w', cursor: 'ew-resize', css: 'left:-4px;top:12px;bottom:12px;width:8px;' },
    { dir: 'e', cursor: 'ew-resize', css: 'right:-4px;top:12px;bottom:12px;width:8px;' },
    { dir: 'nw', cursor: 'nwse-resize', css: 'top:-4px;left:-4px;width:14px;height:14px;' },
    { dir: 'ne', cursor: 'nesw-resize', css: 'top:-4px;right:-4px;width:14px;height:14px;' },
    { dir: 'sw', cursor: 'nesw-resize', css: 'bottom:-4px;left:-4px;width:14px;height:14px;' },
    { dir: 'se', cursor: 'nwse-resize', css: 'bottom:-4px;right:-4px;width:14px;height:14px;' }
  ];

  handles.forEach(h => {
    const handleEl = document.createElement('div');
    handleEl.className = 'win-resize-handle win-resize-' + h.dir;
    handleEl.style.cssText = 'position:absolute;z-index:10001;user-select:none;cursor:' + h.cursor + ';' + h.css;
    modalBox.appendChild(handleEl);

    handleEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (modalBox.classList.contains('maximized')) {
        modalBox.classList.remove('maximized');
      }

      const rect = modalBox.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = rect.width;
      const startH = rect.height;
      const startL = rect.left;
      const startT = rect.top;

      modalBox.style.position = 'fixed';
      modalBox.style.left = startL + 'px';
      modalBox.style.top = startT + 'px';
      modalBox.style.margin = '0';
      modalBox.style.transform = 'none';

      const dragOverlay = document.createElement('div');
      dragOverlay.style.cssText = 'position:fixed;inset:0;z-index:9999999;cursor:' + h.cursor + ';background:transparent;user-select:none;';
      document.body.appendChild(dragOverlay);

      const onMouseMove = (ev) => {
        ev.preventDefault();
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        let newW = startW;
        let newH = startH;
        let newL = startL;
        let newT = startT;

        const maxW = window.innerWidth - 20;
        const maxH = window.innerHeight - 20;

        if (h.dir.includes('e')) {
          newW = Math.max(minWidth, Math.min(maxW, startW + dx));
        }
        if (h.dir.includes('w')) {
          newW = Math.max(minWidth, Math.min(maxW, startW - dx));
          newL = Math.max(5, startL + (startW - newW));
        }
        if (h.dir.includes('s')) {
          newH = Math.max(minHeight, Math.min(maxH, startH + dy));
        }
        if (h.dir.includes('n')) {
          newH = Math.max(minHeight, Math.min(maxH, startH - dy));
          newT = Math.max(5, startT + (startH - newH));
        }

        modalBox.style.setProperty('width', newW + 'px', 'important');
        modalBox.style.setProperty('height', newH + 'px', 'important');
        modalBox.style.setProperty('max-width', 'none', 'important');
        modalBox.style.setProperty('max-height', 'none', 'important');
        modalBox.style.left = newL + 'px';
        modalBox.style.top = newT + 'px';

        if (typeof options.onResize === 'function') {
          try { options.onResize(newW, newH); } catch (err) { }
        }
      };

      const onMouseUp = () => {
        dragOverlay.remove();
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        if (typeof options.onResize === 'function') {
          try { options.onResize(modalBox.offsetWidth, modalBox.offsetHeight); } catch (err) { }
        }
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    });
  });
};

window.makeWindowDraggable = function (header, modalBox) {
  if (!header || !modalBox || header._isDraggableAttached) return;
  header._isDraggableAttached = true;

  header.style.cursor = 'grab';
  header.style.userSelect = 'none';
  let isDragging = false;
  let startX = 0, startY = 0;
  let initialLeft = 0, initialTop = 0;

  header.addEventListener('mousedown', (e) => {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
    if (modalBox.classList.contains('maximized')) return;

    isDragging = true;
    header.style.cursor = 'grabbing';
    startX = e.clientX;
    startY = e.clientY;

    const rect = modalBox.getBoundingClientRect();
    initialLeft = rect.left;
    initialTop = rect.top;

    modalBox.style.setProperty('position', 'fixed', 'important');
    modalBox.style.setProperty('left', initialLeft + 'px', 'important');
    modalBox.style.setProperty('top', initialTop + 'px', 'important');
    modalBox.style.setProperty('margin', '0', 'important');
    modalBox.style.setProperty('transform', 'none', 'important');

    const onMouseMove = (ev) => {
      if (!isDragging) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const newL = Math.max(5, Math.min(window.innerWidth - modalBox.offsetWidth - 5, initialLeft + dx));
      const newT = Math.max(5, Math.min(window.innerHeight - modalBox.offsetHeight - 5, initialTop + dy));
      modalBox.style.setProperty('left', newL + 'px', 'important');
      modalBox.style.setProperty('top', newT + 'px', 'important');
    };

    const onMouseUp = () => {
      isDragging = false;
      header.style.cursor = 'grab';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });
};

class App {

  constructor() {

    this.engine = new NetworkEngine();
    this.engine.onNodeDeleted = (nodeId) => {
      if (this.ciscoDeviceDialogManager) {
        this.ciscoDeviceDialogManager.destroyWindow(nodeId);
      }
      const overlayEl = document.getElementById('modal-device-' + nodeId);
      if (overlayEl) overlayEl.remove();
      const taskbar = document.getElementById('pt-minimized-taskbar');
      if (taskbar) {
        const pill = taskbar.querySelector('.minimized-window-bar[data-overlay-id="modal-device-' + nodeId + '"]');
        if (pill) pill.remove();
      }
    };

    this.canvasRenderer = new CanvasRenderer(document.getElementById('network-canvas'), this.engine);

    this.physicalRenderer = new PhysicalViewRenderer(document.getElementById('physical-content-area'), this.engine);

    this.cliEngine = new CLIEngine(this.engine);

    this.soundEngine = (typeof SoundEngine !== 'undefined') ? new SoundEngine() : null;

    this.guidedLabs = (typeof GuidedLabs !== 'undefined') ? new GuidedLabs(this) : null;

    this.subnetCalc = (typeof SubnetCalculator !== 'undefined') ? new SubnetCalculator(this) : null;
    this.budgetAndZoneManager = (typeof BudgetAndZoneManager !== 'undefined') ? new BudgetAndZoneManager(this) : null;
    this.ciscoDeviceDialogManager = (typeof CiscoDeviceDialogManager !== 'undefined') ? new CiscoDeviceDialogManager(this) : null;
    window.guidedLabs = this.guidedLabs;
    window.subnetCalc = this.subnetCalc;
    window.ciscoDialogMgr = this.ciscoDeviceDialogManager;



    this.selectedNode = null;

    this.activeTool = 'select';

    this.pduSourceNode = null;

    this.spawnCount = 0;
    this.consecutiveSpawnCount = 0;
    this.lastSpawnedNodeInfo = null;



    // Clipboard for copy/paste

    this.clipboard = []; // array of serialized node snapshots



    this.undoStack = [];

    this.redoStack = [];



    this.initUI();

    this.initDock();

    this.initWorkspaceTools();
    this.initUniversalWindowControls();
    this.initAdvancedCiscoFeatures();
    this.initPduWidgetDraggable();

    this.initDeviceDialogModal();

    this.initDesktopApps();

    this.initExportModal();

    this.initOpenModal();

    this.initPreferencesModal();

    this.initHelpAndAboutModals();

    this.initAIAssistant();

    this.initMCPConsole();

    this.initTopMenuBar();

    this.initBlenderUI();

    this.initContextMenu();



    // Start with blank canvas
    this.engine.nodes.clear();
    this.engine.links = [];
    this.canvasRenderer.centerOrigin();

    this.canvasRenderer.resizeCanvas();

    this.canvasRenderer.zoomFit();

    this.updateDiagnosticsUI();

    this.updateOutlinerUI();

    this.onNodeDeselected();

    this.updateSceneStats();



    setTimeout(() => {

      this.canvasRenderer.resizeCanvas();

      this.canvasRenderer.zoomFit();

    }, 120);

    this.initSuiteFeatures();
  }

  initSuiteFeatures() {
    try {
      // 1. Hook Top Bar Hub Button
      const btnHub = document.getElementById('btn-nav-home-hub');
      if (btnHub && window.homeHub) {
        btnHub.onclick = () => window.homeHub.toggle();
      }

      // 2. Menu bar bindings
      const mHub = document.getElementById('menu-suite-hub');
      if (mHub && window.homeHub) mHub.onclick = () => window.homeHub.show();

      const mCollab = document.getElementById('menu-collab-opt');
      if (mCollab && window.collaborationEngine) mCollab.onclick = () => window.collaborationEngine.showModal();

      const mAudit = document.getElementById('menu-audit-opt');
      if (mAudit && window.auditLogger) mAudit.onclick = () => window.auditLogger.showModal();

      const mOnboarding = document.getElementById('menu-help-onboarding');
      if (mOnboarding && window.onboardingTutorial) mOnboarding.onclick = () => window.onboardingTutorial.start();

      // 3. User profile widget in header
      if (window.authManager) {
        window.authManager.renderHeaderWidget();
      }

      // 4. Always ensure Home Hub is active initially (Zero canvas flash)
      if (window.homeHub) {
        window.homeHub.show();
      }
    } catch (e) {
      console.warn('[App] Error in initSuiteFeatures:', e);
    }
  }

  updateSceneStats() {
    try {
      const nodeCount = this.engine?.nodes?.size || 0;
      const linkCount = this.engine?.links?.length || 0;
      const elNodes = document.getElementById('stat-nodes-count');
      const elLinks = document.getElementById('stat-links-count');
      if (elNodes) elNodes.innerText = nodeCount.toString();
      if (elLinks) elLinks.innerText = linkCount.toString();
      this.updateDiagnosticsUI?.();
    } catch (e) {
      console.warn('updateSceneStats error:', e);
    }
  }

  resetConsecutiveSpawn() {
    this.consecutiveSpawnCount = 0;
    this.lastSpawnedNodeInfo = null;
  }

  getNextSpawnPosition() {
    // 1. Check if user moved the previous spawned node
    if (this.lastSpawnedNodeInfo) {
      const prevNode = this.engine.nodes.get(this.lastSpawnedNodeInfo.id);
      if (!prevNode || Math.hypot(prevNode.x - this.lastSpawnedNodeInfo.x, prevNode.y - this.lastSpawnedNodeInfo.y) > 10) {
        this.resetConsecutiveSpawn();
      }
    }

    // 2. Compute current viewport center in world coordinates
    let centerX = 400;
    let centerY = 300;
    if (this.canvasRenderer && this.canvasRenderer.canvas) {
      const w = this.canvasRenderer.canvas.clientWidth || this.canvasRenderer.canvas.width || 800;
      const h = this.canvasRenderer.canvas.clientHeight || this.canvasRenderer.canvas.height || 600;
      const centerWorld = this.canvasRenderer.screenToWorld(w / 2, h / 2);
      centerX = Math.round(centerWorld.x);
      centerY = Math.round(centerWorld.y);
    }

    // 3. Offset if consecutive spawns (175px horizontal / 120px vertical so 2D cards never overlap)
    const count = this.consecutiveSpawnCount || 0;
    const offsetX = (count % 4) * 175;
    const offsetY = Math.floor(count / 4) * 120;

    const finalX = centerX + offsetX;
    const finalY = centerY + offsetY;

    this.consecutiveSpawnCount = (this.consecutiveSpawnCount || 0) + 1;

    return { x: finalX, y: finalY };
  }








  // --- WINDOW HIERARCHY & TASKBAR (WINDOWS OS BEHAVIOR) ---

  bringToFront(overlay) {

    if (!overlay) return;

    this.windowZIndex = (this.windowZIndex || 100000) + 2;

    overlay.style.zIndex = this.windowZIndex;

    overlay.style.pointerEvents = 'none';



    document.querySelectorAll('.modal-box').forEach(b => {

      b.classList.remove('window-active');

    });



    const box = overlay.querySelector('.modal-box');

    if (box) {

      box.classList.add('window-active');

      box.style.zIndex = this.windowZIndex;

      box.style.pointerEvents = 'auto';

    }

  }



  restoreModal(overlay) {

    if (!overlay) return;

    overlay.classList.remove('hidden');

    overlay.style.display = '';

    const box = overlay.querySelector('.modal-box');

    if (box) {

      box.classList.remove('minimized');

      box.style.display = '';

    }

    this.bringToFront(overlay);

    const taskbar = document.getElementById('pt-minimized-taskbar');

    if (taskbar) {

      const pill = taskbar.querySelector(`.minimized-window-bar[data-overlay-id="${overlay.id}"]`);

      if (pill) pill.remove();

    }

  }



  _createMinimizedDockItem(overlay, box) {
    let taskbar = document.getElementById('pt-minimized-taskbar');
    if (!taskbar) {
      taskbar = document.createElement('div');
      taskbar.id = 'pt-minimized-taskbar';
      taskbar.style.cssText = 'position:fixed;bottom:26px;right:24px;display:flex;flex-direction:row;flex-wrap:nowrap;gap:4px;z-index:999999;pointer-events:auto;max-width:calc(100vw - 320px);align-items:center;overflow:hidden;';
      document.body.appendChild(taskbar);
    } else {
      taskbar.style.cssText = 'position:fixed;bottom:26px;right:24px;display:flex;flex-direction:row;flex-wrap:nowrap;gap:4px;z-index:999999;pointer-events:auto;max-width:calc(100vw - 320px);align-items:center;overflow:hidden;';
    }

    // Check existing pill for this overlay
    const existingPill = taskbar.querySelector('.minimized-window-bar[data-overlay-id="' + overlay.id + '"]');

    // Tab Limit Enforcement: Max 10 tabs (browser-style limit)
    const currentPills = taskbar.querySelectorAll('.minimized-window-bar');
    if (!existingPill && currentPills.length >= 10) {
      if (typeof this._showToast === 'function') {
        this._showToast('Límite de pestañas alcanzado: Tienes demasiadas ventanas minimizadas abiertas. Para continuar, por favor restaura o cierra alguna.', 'warning');
      } else {
        window.jaspeModal.alert('Límite de pestañas alcanzado: Tienes demasiadas ventanas minimizadas abiertas. Para continuar, por favor restaura o cierra alguna.', 'Límite de pestañas');
      }
      overlay.classList.remove('hidden');
      overlay.style.display = '';
      box.classList.remove('minimized');
      box.style.display = '';
      this.bringToFront(overlay);
      return;
    }

    if (existingPill) existingPill.remove();

    const titleEl = box.querySelector('.device-dialog-title h3') ||
      box.querySelector('.cad-dialog-header h3') ||
      box.querySelector('.modal-header h3') ||
      box.querySelector('h3') ||
      box.querySelector('.ai-title') ||
      box.querySelector('.mcp-title');
    let titleText = titleEl ? titleEl.innerText.replace(/[🎒⚡⚙📐💲💵]/g, '').trim() : 'Ventana';
    if (titleText.length > 25) titleText = titleText.substring(0, 24) + '…';

    const pill = document.createElement('div');
    pill.className = 'minimized-window-bar';
    pill.dataset.overlayId = overlay.id;
    pill.title = titleText;
    pill.style.cssText = 'flex:1 1 180px;min-width:60px;max-width:200px;height:28px;box-sizing:border-box;display:flex;align-items:center;gap:6px;background:#181d24;border:1px solid #334155;border-bottom:2px solid #ea7600;color:#ffffff;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.7);cursor:pointer;user-select:none;overflow:hidden;transition:all 0.15s ease;';

    pill.innerHTML = `
      <svg style="flex-shrink:0" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ea7600" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>
      <span class="pill-label" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;">${titleText}</span>
      <button class="pill-btn-restore" title="Maximizar / Restaurar" style="flex-shrink:0;background:#242a38;border:1px solid #3c3c3c;color:#ffffff;border-radius:3px;padding:1px 5px;cursor:pointer;font-size:10px;font-weight:bold;line-height:1;transition:background 0.15s">□</button>
      <button class="pill-btn-close" title="Cerrar" style="flex-shrink:0;background:#361c1c;border:1px solid #582828;color:#fca5a5;border-radius:3px;padding:1px 5px;cursor:pointer;font-size:11px;font-weight:bold;line-height:1;transition:background 0.15s">&times;</button>
    `;

    pill.addEventListener('mouseenter', () => {
      pill.style.background = '#222938';
      pill.style.borderColor = '#ea7600';
    });
    pill.addEventListener('mouseleave', () => {
      pill.style.background = '#181d24';
      pill.style.borderColor = '#334155';
      pill.style.borderBottomColor = '#ea7600';
    });

    const restoreWin = () => {
      overlay.classList.remove('hidden');
      overlay.style.display = '';
      box.classList.remove('minimized');
      box.style.display = '';
      this.bringToFront(overlay);
      pill.remove();
    };

    pill.querySelector('.pill-btn-restore').addEventListener('click', (e) => {
      e.stopPropagation();
      restoreWin();
    });

    pill.addEventListener('click', (e) => {
      if (!e.target.closest('button')) restoreWin();
    });

    pill.querySelector('.pill-btn-close').addEventListener('click', (e) => {
      e.stopPropagation();
      overlay.classList.add('hidden');
      overlay.style.display = 'none';
      box.classList.remove('minimized', 'maximized');
      box.style.display = 'none';
      pill.remove();

      if (overlay.dataset.nodeId && this.ciscoDeviceDialogManager) {
        this.ciscoDeviceDialogManager.closeWindow(overlay.dataset.nodeId);
      }
    });

    taskbar.appendChild(pill);
  }



  initDraggableWindows() {

    const overlays = document.querySelectorAll('.modal-overlay');

    overlays.forEach(overlay => {

      const box = overlay.querySelector('.modal-box');

      const header = overlay.querySelector('.modal-header') || overlay.querySelector('.ai-chat-header') || overlay.querySelector('.mcp-header');

      if (!box || !header) return;



      // Clicking anywhere inside this window brings it to the foreground immediately (Windows OS hierarchy)

      box.addEventListener('mousedown', () => {

        this.bringToFront(overlay);

      });



      const btnMin = overlay.querySelector('.win-btn-min');

      const btnMax = overlay.querySelector('.win-btn-max');

      const btnClose = overlay.querySelector('.win-btn-close') || overlay.querySelector('.modal-close');



      btnMin?.addEventListener('click', (e) => {

        e.stopPropagation();

        overlay.classList.add('hidden');

        overlay.style.display = 'none';

        box.classList.add('minimized');

        box.style.display = 'none';

        this._createMinimizedDockItem(overlay, box);

      });



      btnMax?.addEventListener('click', (e) => {

        e.stopPropagation();

        box.classList.toggle('maximized');

        box.classList.remove('minimized');

      });



      btnClose?.addEventListener('click', (e) => {

        e.stopPropagation();

        overlay.classList.add('hidden');

        box.classList.remove('minimized', 'maximized');

        box.style.display = '';

      });



      let isDragging = false;

      let startX, startY, origX, origY;



      header.addEventListener('mousedown', (e) => {

        if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;

        if (box.classList.contains('maximized')) return;



        isDragging = true;

        startX = e.clientX;

        startY = e.clientY;



        const rect = box.getBoundingClientRect();

        origX = rect.left;

        origY = rect.top;



        box.style.position = 'fixed';

        box.style.left = origX + 'px';

        box.style.top = origY + 'px';

        box.style.margin = '0';

        box.style.transform = 'none';



        const onMouseMove = (ev) => {

          if (!isDragging) return;

          const dx = ev.clientX - startX;

          const dy = ev.clientY - startY;

          box.style.left = Math.max(10, Math.min(window.innerWidth - 80, origX + dx)) + 'px';

          box.style.top = Math.max(36, Math.min(window.innerHeight - 50, origY + dy)) + 'px';

        };



        const onMouseUp = () => {

          isDragging = false;

          window.removeEventListener('mousemove', onMouseMove);

          window.removeEventListener('mouseup', onMouseUp);

        };



        window.addEventListener('mousemove', onMouseMove);

        window.addEventListener('mouseup', onMouseUp);

      });

    });

  }





  initUI() {

    this.initDraggableWindows();

    // Boton Volver a lista en Panel de Propiedades
    const btnBackProp = document.getElementById('btn-close-properties');
    if (btnBackProp) {
      btnBackProp.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.canvasRenderer.selectedNodes.clear();
        this.onNodeDeselected();
        this.updateOutlinerUI();
      });
    }



    // Universal close buttons for all modals

    document.querySelectorAll('.modal-close, .win-btn-close').forEach(btn => {

      btn.addEventListener('click', (e) => {

        e.stopPropagation();

        const overlay = btn.closest('.modal-overlay');

        if (overlay) {

          overlay.classList.add('hidden');

          const box = overlay.querySelector('.modal-box');

          if (box) box.classList.remove('minimized', 'maximized');

        }

      });

    });



    const modeToggle = document.getElementById('mode-toggle-checkbox');

    const updateModeUI = (isPro) => {

      const labsTab = document.getElementById('ws-tab-labs');

      const menuLabs = document.getElementById('menu-help-labs');

      const tbLabs = document.getElementById('btn-tb-guided-labs');

      if (isPro) {

        document.body.classList.remove('mode-beginner');

        document.body.classList.add('mode-pro');

        if (labsTab) labsTab.style.display = 'none';

        if (menuLabs) menuLabs.style.display = 'none';

        if (tbLabs) tbLabs.style.display = 'none';

        document.getElementById('modal-guided-labs')?.classList.add('hidden');

        this._showToast('Modo Profesional Cisco activado (Prácticas y ayudas ocultas).', 'info');

      } else {

        document.body.classList.remove('mode-pro');

        document.body.classList.add('mode-beginner');

        if (labsTab) labsTab.style.display = '';

        if (menuLabs) menuLabs.style.display = '';

        if (tbLabs) tbLabs.style.display = '';

        this._showToast('Modo Didáctico activado: Prácticas guiadas y ayudas visuales habilitadas.', 'info');

      }

    };

    modeToggle?.addEventListener('change', (e) => {

      updateModeUI(e.target.checked);

    });



    // 2D / 3D Topology Dimension Toggle

    const btn2D = document.getElementById('btn-dimension-2d');

    const btn3D = document.getElementById('btn-dimension-3d');

    btn2D?.addEventListener('click', () => {
      btn2D.classList.add('active');
      btn3D?.classList.remove('active');
      this.canvasRenderer?.setRenderMode('2d');
      const hudDim = document.getElementById('hud-dimension-mode');
      if (hudDim) hudDim.textContent = '2D Ortho';
      this._showToast('Topología 2D activa: Diagramas lógicos estándar Cisco.', 'info');
    });

    btn3D?.addEventListener('click', () => {
      btn3D.classList.add('active');
      btn2D?.classList.remove('active');
      this.canvasRenderer?.setRenderMode('3d');
      const hudDim = document.getElementById('hud-dimension-mode');
      if (hudDim) hudDim.textContent = '3D';
      this._showToast('Topología 3D activa: Modelos isométricos realistas de hardware Cisco.', 'info');
    });

    // Toolbar Undo / Redo Buttons
    document.getElementById('tb-undo')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.undo();
    });
    document.getElementById('tb-redo')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.redo();
    });

    // PDU Floating Mini-Widget Controls (dragging & resizing handled cleanly in initPduWidgetDraggable)
    document.getElementById('btn-pdu-mini-close')?.addEventListener('click', () => {
      document.getElementById('pdu-floating-mini-widget')?.classList.add('hidden');
    });
    document.getElementById('btn-pdu-mini-wireshark')?.addEventListener('click', () => {
      this.openWiresharkModal();
    });



    document.querySelectorAll('.modal-overlay').forEach(overlay => {

      overlay.addEventListener('click', (e) => {

        if (e.target === overlay) {

          overlay.classList.add('hidden');

        }

      });

    });



    const btnLogical = document.getElementById('btn-view-logical');

    const btnPhysical = document.getElementById('btn-view-physical');



    btnLogical?.addEventListener('click', () => {

      this.switchWorkspaceView('logical');

    });



    btnPhysical?.addEventListener('click', () => {

      this.switchWorkspaceView('physical');

    });



    document.getElementById('btn-subnet-back-logical')?.addEventListener('click', () => {

      this.switchWorkspaceView('logical');

    });



    const btnRack = document.getElementById('btn-phys-rack');
    const btnRack3D = document.getElementById('btn-phys-rack-3d');
    const btnOffice = document.getElementById('btn-phys-office');

    if (btnRack && btnOffice) {
      btnRack.addEventListener('click', () => {
        btnRack.classList.add('active');
        btnRack3D?.classList.remove('active');
        btnOffice.classList.remove('active');
        this.physicalRenderer?.setMode('rack');
      });

      btnRack3D?.addEventListener('click', () => {
        btnRack3D.classList.add('active');
        btnRack.classList.remove('active');
        btnOffice.classList.remove('active');
        this.physicalRenderer?.setMode('rack3d');
      });

      btnOffice.addEventListener('click', () => {
        btnOffice.classList.add('active');
        btnRack.classList.remove('active');
        btnRack3D?.classList.remove('active');
        this.physicalRenderer?.setMode('office');
      });
    }



    // Simulation Mode Controls & Status Badge

    let simStepCount = 1;

    const playBtn = document.getElementById('btn-sim-play');

    const updateSimStatusBadge = () => {

      const stat = document.getElementById('stat-sim-status');

      if (stat) {

        stat.innerText = this.engine.isSimulating ? 'Activa' : 'Pausada';

        stat.style.color = this.engine.isSimulating ? 'var(--blender-green)' : 'var(--blender-yellow)';

      }

    };



    // Simulation Stopwatch Timer

    this.simElapsedMs = 0;

    const formatTime = (ms) => {

      const totalSec = Math.floor(ms / 1000);

      const m = Math.floor(totalSec / 60);

      const s = totalSec % 60;

      const cs = Math.floor((ms % 1000) / 10);

      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;

    };



    const updateStopwatchUI = () => {

      const disp = document.getElementById('sim-stopwatch-display');

      if (disp) disp.innerText = formatTime(this.simElapsedMs);

    };



    setInterval(() => {

      if (this.engine && this.engine.isSimulating) {

        this.simElapsedMs += 100;

        updateStopwatchUI();

      }

    }, 100);



    if (playBtn) {

      playBtn.addEventListener('click', () => {

        this.engine.isSimulating = !this.engine.isSimulating;

        playBtn.innerText = this.engine.isSimulating ? '⏸' : '▶';

        playBtn.classList.toggle('btn-play-orange', this.engine.isSimulating);

        updateSimStatusBadge();

        this._showToast(this.engine.isSimulating ? '▶ Simulación en marcha.' : '⏸ Simulación pausada.', 'info');

      });

    }

    const stepBtn = document.getElementById('btn-sim-step');

    if (stepBtn) {

      stepBtn.addEventListener('click', () => {

        this.engine.stepSimulation(0.2, true); // force=true so single-stepping works when paused!

        simStepCount++;

        const counter = document.getElementById('timeline-step-counter');

        if (counter) counter.innerText = String(simStepCount).padStart(4, '0');

        this.updatePacketInspectorUI();

      });

    }

    const resetBtn = document.getElementById('btn-sim-reset');

    if (resetBtn) {

      resetBtn.addEventListener('click', () => {

        this.engine.packetQueue = [];

        this.engine.packetHistory = [];

        simStepCount = 1;

        this.simElapsedMs = 0;

        updateStopwatchUI();

        const counter = document.getElementById('timeline-step-counter');

        if (counter) counter.innerText = '0001';

        this.updatePacketInspectorUI();

        this._showToast('⏮ Línea de tiempo de simulación reiniciada.', 'info');

      });

    }



    document.getElementById('tab-mode-realtime')?.addEventListener('click', () => {

      document.getElementById('tab-mode-realtime').classList.add('active');

      document.getElementById('tab-mode-simulation').classList.remove('active');

      document.body.classList.remove('mode-simulation');

      document.body.classList.add('mode-realtime');

      this.engine.isSimulating = true;

      if (playBtn) {

        playBtn.innerText = '⏸';

        playBtn.classList.add('btn-play-orange');

      }

      updateSimStatusBadge();

      this._showToast('Modo Tiempo Real activado.', 'info');

    });



    document.getElementById('tab-mode-simulation')?.addEventListener('click', () => {

      document.getElementById('tab-mode-simulation').classList.add('active');

      document.getElementById('tab-mode-realtime').classList.remove('active');

      document.body.classList.remove('mode-realtime');

      document.body.classList.add('mode-simulation');

      this.engine.isSimulating = false;

      if (playBtn) {

        playBtn.innerText = '▶';

        playBtn.classList.remove('btn-play-orange');

      }

      updateSimStatusBadge();

      this.openDrawerTab('packet-inspector');

      this._showToast('⏳ Modo Simulación activado: Usa ▶ o ▶| para avanzar.', 'info');

    });



    // Side Panel Toggle handlers

    const toggleSidePanel = (e) => {

      e?.preventDefault();

      const p = document.getElementById('side-panel');

      if (p) {

        p.classList.toggle('closed');

        this.canvasRenderer.resizeCanvas();

      }

    };

    document.getElementById('tb-toggle-side-panel')?.addEventListener('click', toggleSidePanel);

    document.getElementById('menu-toggle-sidebar')?.addEventListener('click', toggleSidePanel);



    document.getElementById('tb-zoom-in')?.addEventListener('click', () => {
      const w = this.canvasRenderer.canvas.width;
      const h = this.canvasRenderer.canvas.height;
      const centerWorld = this.canvasRenderer.screenToWorld(w / 2, h / 2);
      this.canvasRenderer.zoom = Math.min(5.0, this.canvasRenderer.zoom * 1.15);
      const z = this.canvasRenderer.getEffectiveZoom();
      this.canvasRenderer.panX = (w / 2) - centerWorld.x * z;
      this.canvasRenderer.panY = (h / 2) - centerWorld.y * z;
      this.canvasRenderer._updateZoomHud();
      this.canvasRenderer.render();
    });

    document.getElementById('tb-zoom-out')?.addEventListener('click', () => {
      const w = this.canvasRenderer.canvas.width;
      const h = this.canvasRenderer.canvas.height;
      const centerWorld = this.canvasRenderer.screenToWorld(w / 2, h / 2);
      this.canvasRenderer.zoom = Math.max(0.15, this.canvasRenderer.zoom * (1 / 1.15));
      const z = this.canvasRenderer.getEffectiveZoom();
      this.canvasRenderer.panX = (w / 2) - centerWorld.x * z;
      this.canvasRenderer.panY = (h / 2) - centerWorld.y * z;
      this.canvasRenderer._updateZoomHud();
      this.canvasRenderer.render();
    });

    document.getElementById('tb-zoom-reset')?.addEventListener('click', () => {
      this.canvasRenderer.centerOrigin();
    });



    document.getElementById('tb-new')?.addEventListener('click', () => {

      document.getElementById('menu-new')?.click();

    });

    document.getElementById('tb-open')?.addEventListener('click', () => {

      document.getElementById('menu-open')?.click();

    });

    // Quick Upload Blueprint Button next to Save
    document.getElementById('tb-upload-blueprint')?.addEventListener('click', () => {
      document.getElementById('blueprint-quick-file-input')?.click();
    });

    document.getElementById('blueprint-quick-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await this.canvasRenderer?.blueprintManager?.loadFromFile(file);
        this.canvasRenderer.centerOrigin();
        this._showToast(`🗺️ Plano arquitectónico cargado con éxito: ${file.name}. Cuadrícula métrica activada.`, 'success');
      } catch (err) {
        console.error("Error al cargar plano:", err);
        this._showToast("Error al cargar el archivo de plano.", 'error');
      }
      e.target.value = '';
    });

    document.getElementById('tb-save')?.addEventListener('click', () => {

      document.getElementById('menu-save')?.click();

    });

    // Blueprint, Wi-Fi RF Coverage, Budget & Zone Export Tools
    document.getElementById('tb-blueprint')?.addEventListener('click', () => {
      this.canvasRenderer?.blueprintManager?.toggleBlueprintModal();
    });

    document.getElementById('tb-wifi-coverage')?.addEventListener('click', () => {
      if (this.canvasRenderer?.wifiEngine) {
        const active = this.canvasRenderer.wifiEngine.toggleCoverage();
        document.getElementById('tb-wifi-coverage')?.classList.toggle('active', active);
        this._showToast(active ? '📡 Simulación de Cobertura Wi-Fi activada.' : '📡 Simulación de Cobertura Wi-Fi desactivada.', 'info');
      }
    });

    document.getElementById('tb-budget')?.addEventListener('click', () => {
      this.budgetAndZoneManager?.renderBudgetModal();
    });

    document.getElementById('tb-zone-export')?.addEventListener('click', () => {
      this.budgetAndZoneManager?.renderZoneExportModal();
    });


    document.getElementById('flow-graph-filter')?.addEventListener('change', () => this.renderFlowGraph());
    document.getElementById('btn-refresh-flow-graph')?.addEventListener('click', () => this.renderFlowGraph());
    document.getElementById('btn-clear-flow-graph')?.addEventListener('click', () => {
      if (this.engine) this.engine.packetHistory = [];
      this.updatePacketInspectorUI();
      this.renderFlowGraph();
      this._showToast('🗑 Búfer de captura de tramas limpiado.', 'info');
    });

    document.getElementById('tb-nmap-scanner')?.addEventListener('click', () => {
      this.openNmapScannerModal();
    });

    // Teacher Screen & Topology Live Broadcast (Real-Time WebSocket via CollaborationEngine)
    const updateTeacherBroadcastUi = () => {
      window.authManager?.syncRoleMenuVisibility?.();
      window.collaborationEngine?.updateTeacherBroadcastButtonState?.();
    };

    updateTeacherBroadcastUi();
    if (window.authManager) {
      window.authManager.on('login', updateTeacherBroadcastUi);
      window.authManager.on('logout', updateTeacherBroadcastUi);
      window.authManager.on('profileUpdate', updateTeacherBroadcastUi);
    }

    document.getElementById('btn-broadcast-teacher-screen')?.addEventListener('click', () => {
      window.collaborationEngine?.toggleTeacherBroadcast?.();
    });

    document.getElementById('btn-cancel-cable')?.addEventListener('click', () => {

      this.canvasRenderer.cancelCableMode();

    });



    document.getElementById('btn-close-side-panel')?.addEventListener('click', () => {

      document.getElementById('side-panel')?.classList.add('closed');

    });



    document.querySelectorAll('.drawer-tab').forEach(tab => {

      tab.addEventListener('click', () => {

        this.openDrawerTab(tab.dataset.tab);

      });

    });



    document.getElementById('btn-close-drawer-dock')?.addEventListener('click', () => {

      this.closeDrawer();

    });



    document.getElementById('btn-toggle-drawer')?.addEventListener('click', () => {

      const drawer = document.getElementById('dock-bottom-drawer');

      if (drawer?.classList.contains('drawer-collapsed')) {

        this.openDrawerTab('diagnostics');

      } else {

        this.closeDrawer();

      }

    });



    this._initPortModalConfirm();

  }



  initWorkspaceTools() {

    const tools = ['tool-select', 'tool-inspect', 'tool-delete', 'tool-cut-link', 'tool-note', 'tool-pdu-simple'];

    tools.forEach(tId => {

      const btn = document.getElementById(tId);

      if (btn) {

        btn.addEventListener('click', () => {

          tools.forEach(id => document.getElementById(id)?.classList.remove('active'));

          btn.classList.add('active');

          this.activeTool = tId.replace('tool-', '');

          if (this.activeTool === 'pdu-simple') {

            this.pduSourceNode = null;

            this._showToast('Modo PDU Ping: Clic en ORIGEN, luego en DESTINO.', 'info');
            const pduWidget = document.getElementById('pdu-floating-mini-widget');
            if (pduWidget) pduWidget.classList.remove('hidden');

          } else if (this.activeTool === 'note') {

            this._showToast('Modo Nota: Haz clic en el lienzo para colocar una nota.', 'info');

          } else if (this.activeTool === 'inspect') {

            this._showToast('Modo Inspeccionar: Haz clic en un dispositivo para ver sus detalles.', 'info');

          } else if (this.activeTool === 'delete') {

            this._showToast('Modo Eliminar: Haz clic en un dispositivo para eliminarlo.', 'warning');

          } else if (this.activeTool === 'cut-link') {

            this._showToast('✂️ Modo Falla de Enlace: Haz clic en cualquier cable para cortarlo (simular falla) o restaurarlo.', 'warning');

          }

        });

      }

    });

  }





  // CISCO PACKET TRACER DOCK CONTROLLER

  // CISCO PACKET TRACER DOCK CONTROLLER

  addDeviceToCatalog(modelId, customData = {}) {
    if (!modelId) return { success: false, error: 'No model specified' };
    const id = modelId.toLowerCase().trim();
    const reqName = (customData.name || '').trim();
    const invalidKeywords = ['agregalo', 'agregala', 'responde', 'loca', 'elimina', 'diapositivo', 'dispositivo', 'apartado', 'puedes', 'catalogo', 'lienzo', 'plano', 'ambos'];
    const isInvalid = invalidKeywords.some(k => id.includes(k) || reqName.toLowerCase().includes(k)) ||
      reqName.length > 35 || reqName.split(/\s+/).length > 5;
    if (isInvalid) {
      return { success: false, error: 'Nombre de dispositivo no válido' };
    }

    // Check if device ALREADY exists in catalog to prevent duplicates
    let existingDev = null;
    if (typeof DEVICE_TYPES !== 'undefined') {
      const normReq = reqName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const normId = id.replace(/[^a-z0-9]/g, '');
      for (const k of Object.keys(DEVICE_TYPES)) {
        const d = DEVICE_TYPES[k];
        if (!d) continue;
        const normK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        const normDName = (d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normK === normId || (normReq && (normDName === normReq || normK === normReq))) {
          existingDev = d;
          break;
        }
      }
    }

    if (existingDev) {
      const catMap = {
        'wireless': 'Wireless / Wi-Fi',
        'routers': 'Routers Cisco / Modulares',
        'switches': 'Switches / Conmutación',
        'hosts': 'Terminales / Hosts',
        'iot': 'Dispositivos IoT y Sensores'
      };
      const catName = catMap[existingDev.category] || existingDev.category || 'Dispositivos';
      this._showToast(`⚠️ "${existingDev.name}" ya se encuentra en el catálogo (${catName}).`, 'warning');
      return {
        success: false,
        alreadyExists: true,
        category: existingDev.category,
        categoryName: catName,
        name: existingDev.name,
        message: `El dispositivo "${existingDev.name}" ya se encuentra registrado previamente en el catálogo bajo la categoría "${catName}".`
      };
    }
    let dev = (typeof DEVICE_TYPES !== 'undefined') ? (DEVICE_TYPES[id] || DEVICE_TYPES[id.toUpperCase()]) : null;

    // If device not in standard catalog, create it dynamically with exact user-requested specs
    if (!dev) {
      let category = customData.category || 'wireless';
      if (id.includes('switch') || id.includes('catalyst')) category = 'switches';
      else if (id.includes('server') || id.includes('pc') || id.includes('laptop')) category = 'hosts';
      else if (id.includes('modem') || id.includes('router') || id.includes('wifi') || id.includes('wireless') || id.includes('ap')) category = 'wireless';

      let formattedName = customData.name || modelId.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      dev = {
        name: formattedName,
        type: id,
        category: category,
        color: category === 'wireless' ? '#ea580c' : (category === 'switches' ? '#0ea5e9' : '#10b981'),
        desc: customData.desc || `Equipo ${formattedName} integrado mediante Asistente IA con especificaciones técnicas verídicas.`,
        purpose: customData.purpose || 'Conectividad y enrutamiento con especificaciones técnicas reales.',
        interfaces: customData.interfaces || {
          'GigabitEthernet0/0': { ip: '', subnet: '255.255.255.0', gateway: '', status: 'UP', type: 'copper' },
          'FastEthernet0/1': { ip: '', subnet: '255.255.255.0', gateway: '', status: 'UP', type: 'copper' },
          'Wlan0': { ip: '192.168.1.1', subnet: '255.255.255.0', status: 'UP', type: 'wireless' }
        },
        defaultPorts: Object.keys(customData.interfaces || {
          'GigabitEthernet0/0': {},
          'FastEthernet0/1': {},
          'Wlan0': {}
        })
      };

      if (typeof DEVICE_TYPES !== 'undefined') {
        DEVICE_TYPES[id] = dev;
        DEVICE_TYPES[id.toUpperCase()] = dev;
      }
    } else if (customData.name) {
      // Always enforce the exact user-requested name & specs
      dev.name = customData.name;
      if (customData.desc) dev.desc = customData.desc;
      if (customData.category) dev.category = customData.category;
    }

    // Persist custom device to LocalStorage so it survives page reloads
    try {
      const stored = JSON.parse(localStorage.getItem('jaspe_custom_devices') || '{}');
      if (stored) {
        delete stored['agregalo'];
        delete stored['AGREGALO'];
        Object.keys(stored).forEach(k => {
          if (k.toLowerCase().includes('agregalo') || (stored[k] && stored[k].name && stored[k].name.toLowerCase().includes('agregalo'))) {
            delete stored[k];
          }
        });
        try { localStorage.setItem('jaspe_custom_devices', JSON.stringify(stored)); } catch (e) { }
      }
      if (typeof DEVICE_TYPES !== 'undefined') {
        delete DEVICE_TYPES['agregalo'];
        delete DEVICE_TYPES['AGREGALO'];
      }
      stored[id] = dev;
      localStorage.setItem('jaspe_custom_devices', JSON.stringify(stored));
    } catch (e) {
      console.warn('LocalStorage error saving custom device:', e);
    }

    this.soundEngine?.playSuccess?.();
    this._showToast(`🎉 ¡Equipo integrado al catálogo!: ${dev.name}`, 'success');

    // Switch dock to this category so it appears immediately
    const cat = dev.category || 'wireless';
    const catBtn = document.querySelector(`.dock-cat-btn[data-dockcat="${cat}"]`);
    if (catBtn) catBtn.click();
    else this.renderDockModels(cat);

    return { success: true, message: `Dispositivo ${dev.name} incorporado exitosamente al catálogo.` };
  }

  deleteDeviceFromCatalog(identifier) {
    if (!identifier) return { success: false, error: 'No identifier specified' };
    const raw = String(identifier).trim().toLowerCase().replace(/^["'«]|["'»]$/g, '').trim();
    const norm = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

    let custom = {};
    try {
      custom = JSON.parse(localStorage.getItem('jaspe_custom_devices') || '{}');
    } catch (e) { }

    const deletedNames = [];
    const deletedKeys = [];

    // 1. Scan custom devices in localStorage
    Object.keys(custom).forEach(k => {
      const dev = custom[k];
      const devName = (dev?.name || '').toLowerCase();
      const kNorm = k.toLowerCase().replace(/[^a-z0-9]+/g, '_');

      const match = (
        k.toLowerCase() === raw ||
        kNorm === norm ||
        devName === raw ||
        (raw.length >= 3 && devName.includes(raw)) ||
        (raw.length >= 3 && raw.includes(devName)) ||
        (norm.length >= 3 && kNorm.includes(norm)) ||
        (norm.length >= 3 && norm.includes(kNorm))
      );

      if (match) {
        deletedKeys.push(k);
        deletedNames.push(dev?.name || k);
        delete custom[k];
      }
    });

    // 2. Scan window.DEVICE_TYPES (protect base system hardware)
    if (typeof DEVICE_TYPES !== 'undefined') {
      const protectedBase = [
        'ROUTER_2911', 'ROUTER_1941', 'ROUTER_4331', 'ROUTER_4321', 'ROUTER_2811', 'ROUTER_819', 'ROUTER_GENERIC',
        'SWITCH_2960', 'SWITCH_3560', 'SWITCH_3650', 'SWITCH_2950', 'SWITCH_IE3000', 'SWITCH_GENERIC', 'HUB_GENERIC',
        'FIREWALL_ASA', 'FORTIGATE_NGFW', 'CLOUD_PT', 'MODEM_DSL', 'MODEM_CABLE', 'PC', 'LAPTOP', 'SERVER_WEB',
        'SERVER_DHCP', 'PRINTER', 'IP_PHONE', 'CCTV_CAMERA', 'SMART_TV', 'WLC_3504', 'ACCESS_POINT', 'AP_AIRONET',
        'HOME_ROUTER', 'SMARTPHONE', 'TABLET', 'IOT_SENSOR', 'IOT_ACTUATOR'
      ];
      Object.keys(DEVICE_TYPES).forEach(k => {
        if (protectedBase.includes(k.toUpperCase())) return;
        const dt = DEVICE_TYPES[k];
        const dtName = (dt?.name || '').toLowerCase();
        const kNorm = k.toLowerCase().replace(/[^a-z0-9]+/g, '_');

        const match = (
          k.toLowerCase() === raw ||
          kNorm === norm ||
          dtName === raw ||
          (raw.length >= 3 && dtName.includes(raw)) ||
          (raw.length >= 3 && raw.includes(dtName)) ||
          (norm.length >= 3 && kNorm.includes(norm)) ||
          (norm.length >= 3 && norm.includes(kNorm)) ||
          deletedKeys.includes(k)
        );

        if (match) {
          delete DEVICE_TYPES[k];
          if (!deletedKeys.includes(k)) deletedKeys.push(k);
        }
      });
    }

    try {
      localStorage.setItem('jaspe_custom_devices', JSON.stringify(custom));
    } catch (e) { }

    // 3. Remove any instances of this device from the canvas
    if (this.engine?.nodes) {
      const toDelete = [];
      this.engine.nodes.forEach(node => {
        const nName = (node.name || '').toLowerCase();
        const nType = (node.type || '').toLowerCase();
        if (
          nName === raw ||
          (raw.length >= 3 && nName.includes(raw)) ||
          (raw.length >= 3 && raw.includes(nName)) ||
          deletedKeys.some(dk => nType.includes(dk.toLowerCase()) || nName.includes(dk.toLowerCase()))
        ) {
          toDelete.push(node.id);
        }
      });
      toDelete.forEach(id => this.engine.deleteNode(id));
    }

    // 4. Update UI
    this.renderDock?.();
    this.updateOutlinerUI?.();
    this.canvasRenderer?.render?.();
    this.soundEngine?.playSuccess?.();
    if (deletedNames.length > 0) {
      this._showToast(`🗑️ Dispositivo(s) eliminado(s) del catálogo: ${deletedNames.join(', ')}`, 'info');
    }

    return {
      success: true,
      deletedKeys,
      message: `Dispositivo(s) ${deletedNames.join(', ') || identifier} eliminado(s) exitosamente del catálogo y del lienzo.`
    };
  }

  initDock() {
    // Restore and sanitize custom devices from LocalStorage on startup
    try {
      const stored = JSON.parse(localStorage.getItem('jaspe_custom_devices') || '{}');
      if (typeof DEVICE_TYPES !== 'undefined' && stored) {
        let changed = false;
        const cleanFn = (typeof cleanDeviceBrandAndModel === 'function') ? cleanDeviceBrandAndModel : window.cleanDeviceBrandAndModel;
        const garbageWords = ['agregalo', 'responde', 'loca', 'elimina', 'diapositivo', 'dispositivo', 'apartado', 'puedes', 'catalogo', 'home_router_1'];

        const seenNames = new Set();
        Object.keys(stored).forEach(k => {
          let dev = stored[k];
          const kLower = k.toLowerCase();
          const nameLower = (dev?.name || '').toLowerCase();
          const isGarbage = garbageWords.some(w => kLower.includes(w) || nameLower.includes(w)) ||
            nameLower.length > 35 || nameLower.split(/\s+/).length > 5;
          if (isGarbage) {
            delete stored[k];
            delete DEVICE_TYPES[k];
            delete DEVICE_TYPES[k.toUpperCase()];
            changed = true;
            return;
          }

          // Clean up duplicate entries with the same normalized name
          const normName = nameLower.replace(/[^a-z0-9]/g, '');
          if (seenNames.has(normName)) {
            delete stored[k];
            delete DEVICE_TYPES[k];
            delete DEVICE_TYPES[k.toUpperCase()];
            changed = true;
            return;
          }
          if (normName) seenNames.add(normName);

          if (dev && dev.name && cleanFn && /^(un|una|el|la|por favor|de modelo|marca)\s+/i.test(dev.name)) {
            const cleaned = cleanFn(dev.name);
            if (cleaned && cleaned.name) {
              delete stored[k];
              k = cleaned.modelKey;
              dev.type = cleaned.modelKey;
              dev.name = cleaned.name;
              dev.category = cleaned.category;
              stored[k] = dev;
              changed = true;
            }
          }
          DEVICE_TYPES[k] = dev;
          DEVICE_TYPES[k.toUpperCase()] = dev;
        });
        if (changed) {
          localStorage.setItem('jaspe_custom_devices', JSON.stringify(stored));
        }
      }
    } catch (e) {
      console.warn('LocalStorage error loading custom devices:', e);
    }

    const catBtns = document.querySelectorAll('.dock-cat-btn');

    const backBtn = document.getElementById('btn-dock-back');

    const catBadge = document.getElementById('dock-active-cat-badge');

    const searchInp = document.getElementById('dock-search-input');



    const selectCategory = (catKey, catTitle) => {

      catBtns.forEach(b => b.classList.toggle('active', b.dataset.dockcat === catKey));

      if (catBadge) {

        catBadge.innerText = catTitle || catKey;

        catBadge.classList.remove('hidden');

      }

      if (backBtn) backBtn.classList.remove('hidden');

      this.renderDockModels(catKey);

    };



    catBtns.forEach(btn => {

      btn.addEventListener('click', () => {

        const title = btn.querySelector('.dock-cat-title')?.innerText || btn.title;

        selectCategory(btn.dataset.dockcat, title);

      });

    });



    backBtn?.addEventListener('click', () => {

      backBtn.classList.add('hidden');

      if (catBadge) catBadge.classList.add('hidden');

      if (searchInp) searchInp.value = '';

      catBtns.forEach(b => b.classList.remove('active'));

      const defaultBtn = document.querySelector('.dock-cat-btn[data-dockcat="routers"]');

      if (defaultBtn) defaultBtn.classList.add('active');

      this.renderDockModels('routers');

    });



    searchInp?.addEventListener('input', (e) => {

      const query = e.target.value.toLowerCase().trim();

      if (query) {

        if (backBtn) backBtn.classList.remove('hidden');

        if (catBadge) {

          catBadge.innerText = `Búsqueda: "${query}"`;

          catBadge.classList.remove('hidden');

        }

        this.renderDockSearch(query);

      } else {

        if (backBtn) backBtn.classList.add('hidden');

        if (catBadge) catBadge.classList.add('hidden');

        this.renderDockModels('routers');

      }

    });



    this.renderDockModels('routers');

  }



  _showDockTooltip(e, info) {

    let tooltip = document.getElementById('dock-component-tooltip');

    if (!tooltip) {

      tooltip = document.createElement('div');

      tooltip.id = 'dock-component-tooltip';

      document.body.appendChild(tooltip);

    }



    tooltip.innerHTML = `

      <div class="dtt-header">

        <span class="dtt-icon">${info.icon || ''}</span>

        <span class="dtt-title">${info.title || info.name}</span>

        <span class="dtt-badge">${info.category || 'Dispositivo'}</span>

      </div>

      <div class="dtt-desc">${info.desc || info.description || ''}</div>

      <div class="dtt-purpose"><strong>¿Para qué sirve?</strong> ${info.purpose || 'Diseño y simulación de redes de computadoras.'}</div>

    `;



    const rect = e.currentTarget.getBoundingClientRect();

    tooltip.classList.add('active');

    const ttHeight = tooltip.offsetHeight || 110;

    const ttWidth = tooltip.offsetWidth || 300;



    let top = rect.top - ttHeight - 10;

    let left = rect.left + (rect.width / 2) - (ttWidth / 2);

    if (left < 10) left = 10;

    if (left + ttWidth > window.innerWidth - 10) left = window.innerWidth - ttWidth - 10;

    if (top < 10) top = rect.bottom + 10;



    tooltip.style.top = `${top}px`;

    tooltip.style.left = `${left}px`;

  }



  _hideDockTooltip() {

    const tooltip = document.getElementById('dock-component-tooltip');

    if (tooltip) {

      tooltip.classList.remove('active');

    }

  }



  renderDockModels(category) {

    const grid = document.getElementById('dock-models-list');

    grid.innerHTML = '';



    if (category === 'conduits') {
      const conduitTools = [
        {
          id: 'raceway_pvc',
          name: 'Canaleta PVC 40x25mm',
          iconSvg: '<svg width="28" height="28" viewBox="0 0 40 40" fill="none"><rect x="4" y="14" width="32" height="12" rx="2" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/><line x1="4" y1="20" x2="36" y2="20" stroke="#cbd5e1" stroke-width="1"/><rect x="8" y="10" width="24" height="4" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/></svg>',
          desc: 'Canaleta plástica de superficie blanca para tendido y protección de cables.',
          type: 'raceway_pvc'
        },
        {
          id: 'conduit_emt',
          name: 'Tubo Conduit PVC / EMT 3/4"',
          iconSvg: '<svg width="28" height="28" viewBox="0 0 40 40" fill="none"><defs><linearGradient id="tubeG" x1="0" y1="12" x2="0" y2="28" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#94a3b8"/><stop offset="25%" stop-color="#e2e8f0"/><stop offset="50%" stop-color="#ffffff"/><stop offset="75%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#64748b"/></linearGradient></defs><rect x="4" y="13" width="32" height="14" rx="7" fill="url(#tubeG)" stroke="#475569" stroke-width="1"/><circle cx="10" cy="20" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="1"/><circle cx="30" cy="20" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="1"/></svg>',
          desc: 'Tubería rígida cilíndrica metálica/PVC para protección física y blindaje Faraday EMI.',
          type: 'conduit_emt'
        },
        {
          id: 'emi_source',
          name: 'Fuente de Ruido EMI',
          iconSvg: '<svg width="28" height="28" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="16" fill="rgba(239,68,68,0.15)" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="3 2"/><rect x="12" y="12" width="16" height="16" rx="3" fill="#334155" stroke="#f59e0b" stroke-width="1.5"/><path d="M16 20h8M20 16v8" stroke="#f59e0b" stroke-width="1.5"/><path d="M14 26l4-6 4 4 4-8" stroke="#ef4444" stroke-width="1.5" fill="none"/></svg>',
          desc: 'Motor trifásico / Transformador industrial. Genera campo electromagnético (EMI) parásito que corrompe UTP sin blindaje.',
          type: 'emi_source'
        }
      ];

      conduitTools.forEach(tool => {
        const card = document.createElement('div');
        card.className = 'dock-model-card';
        card.draggable = true;
        card.innerHTML = `
          <div class="dock-model-icon">${tool.iconSvg}</div>
          <div class="dock-model-name">${tool.name}</div>
        `;
        const info = {
          title: tool.name,
          category: 'Capa 1 • Infraestructura de Canalización',
          icon: '',
          desc: tool.desc,
          purpose: 'Haz clic para trazar tramos en el plano, arrastra directamente al lienzo o haz doble clic para colocar en el centro. Al colocarla sobre cables o pasar cables sobre ella, ingresan y quedan protegidos automáticamente.'
        };
        card.addEventListener('mouseenter', (e) => this._showDockTooltip(e, info));
        card.addEventListener('mouseleave', () => this._hideDockTooltip());
        card.addEventListener('dragstart', (e) => {
          this._hideDockTooltip();
          e.dataTransfer.setData('text/plain', 'conduit:' + tool.type);
          e.dataTransfer.effectAllowed = 'copy';
        });
        card.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          this._hideDockTooltip();
          this.canvasRenderer.cancelConduitMode();
          const w = this.canvasRenderer.canvas.width || 800;
          const h = this.canvasRenderer.canvas.height || 600;
          const center = this.canvasRenderer.screenToWorld(w / 2, h / 2);
          if (tool.type === 'emi_source') {
            this.engine.addEmiSource({ x: Math.round(center.x), y: Math.round(center.y) });
            this._showToast('⚡ Fuente de Ruido EMI colocada en el centro del plano.', 'warning');
            this.canvasRenderer.render();
            return;
          }
          const p1 = { x: Math.round(center.x - 90), y: Math.round(center.y) };
          const p2 = { x: Math.round(center.x + 90), y: Math.round(center.y) };
          this.finishConduit(tool.type, [p1, p2]);
          this._showToast(`🛡️ ${tool.name} colocado en el centro de la escena.`, 'success');
        });
        card.addEventListener('click', () => {
          this._hideDockTooltip();
          if (tool.type === 'emi_source') {
            const w = this.canvasRenderer.canvas.width || 800;
            const h = this.canvasRenderer.canvas.height || 600;
            const center = this.canvasRenderer.screenToWorld(w / 2, h / 2);
            this.engine.addEmiSource({ x: Math.round(center.x), y: Math.round(center.y) });
            this._showToast('⚡ Fuente de Ruido EMI (Motor/Transformador) agregada. Simula interferencia sobre cables UTP cercanos.', 'warning');
            this.canvasRenderer.render();
            return;
          }
          this.canvasRenderer.startConduitMode(tool.type);
          this._showToast(`🛠️ Trazando ${tool.name}: Haz clic en el plano para fijar puntos, o usa "Colocar en centro".`, 'info');
        });
        grid.appendChild(card);
      });
      return;
    }

    if (category === 'cables') {

      Object.values(CABLE_TYPES).forEach(cable => {

        const card = document.createElement('div');

        card.className = 'dock-model-card';

        const cableSvg = (typeof getDeviceVectorSVG === 'function')

          ? getDeviceVectorSVG(cable.id, cable.name, cable.color, 28)

          : '';

        card.innerHTML = `

          <div class="dock-model-icon" style="color:${cable.color}">${cableSvg}</div>

          <div class="dock-model-name">${cable.name}</div>

        `;

        const cableInfo = {

          title: cable.name,

          category: 'Capa 1 • Medio Físico',

          icon: '',

          desc: `Cable de interconexión Cisco estándar (${cable.id}).`,

          purpose: cable.recommended || 'Interconecta interfaces de red según las normas de cableado estructurado EIA/TIA 568.'

        };

        card.addEventListener('mouseenter', (e) => this._showDockTooltip(e, cableInfo));

        card.addEventListener('mouseleave', () => this._hideDockTooltip());



        card.addEventListener('click', () => {

          this._hideDockTooltip();

          this.canvasRenderer.startCableMode(cable.id);

        });

        grid.appendChild(card);

      });

      return;

    }



    const seenTypes = new Set();
    Object.keys(DEVICE_TYPES).forEach(key => {
      const dev = DEVICE_TYPES[key];
      if (!dev || dev.category !== category) return;
      const typeKey = (dev.type || key).toLowerCase();
      if (seenTypes.has(typeKey)) return;
      seenTypes.add(typeKey);

      const card = document.createElement('div');

      card.className = 'dock-model-card';

      card.setAttribute('draggable', 'true');

      card.style.cursor = 'grab';

      const devSvg = (typeof getDeviceVectorSVG === 'function')

        ? getDeviceVectorSVG(dev.type, dev.name, dev.color, 28)

        : (dev.icon || '');

      card.innerHTML = `

          <div class="dock-model-icon" style="color:${dev.color}">${devSvg}</div>

          <div class="dock-model-name">${dev.name}</div>

        `;

      const devInfo = (typeof getDeviceDidacticInfo === 'function')

        ? getDeviceDidacticInfo(dev)

        : { title: dev.name, category: dev.category, icon: dev.icon, desc: dev.description, purpose: 'Simulación y topología.' };

      card.addEventListener('mouseenter', (e) => this._showDockTooltip(e, devInfo));

      card.addEventListener('mouseleave', () => this._hideDockTooltip());



      card.addEventListener('dragstart', (e) => {
        if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
          e.preventDefault();
          this.canvasRenderer._notifyModificationBlocked();
          return;
        }

        this._hideDockTooltip();

        e.dataTransfer.setData('text/plain', key);

        e.dataTransfer.effectAllowed = 'copy';

      });

      card.addEventListener('click', () => {
        if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
          this.canvasRenderer._notifyModificationBlocked();
          return;
        }

        this._hideDockTooltip();

        this.saveUndoSnapshot();

        this.spawnCount++;

        const pos = this.getNextSpawnPosition();
        const newNode = this.engine.createNode(key, pos.x, pos.y);
        this.lastSpawnedNodeInfo = { id: newNode.id, x: pos.x, y: pos.y };
        // Wi-Fi RF coverage requires manual user activation via toolbar toggle

        this.onNodeSelected(newNode);

        this.updateOutlinerUI();

        this.updateSceneStats();

        this.updateDiagnosticsUI();
        window.collaborationEngine?.pushLocalTopologyChange?.();

      });

      grid.appendChild(card);

    });

  }



  renderDockSearch(query) {

    const grid = document.getElementById('dock-models-list');

    grid.innerHTML = '';

    if (!query) {

      this.renderDockModels('routers');

      return;

    }



    const q = query.toLowerCase().trim();



    // 1. Search in CABLES

    if (typeof CABLE_TYPES !== 'undefined') {

      Object.values(CABLE_TYPES).forEach(cable => {

        const cName = (cable.name || '').toLowerCase();

        const cId = (cable.id || '').toLowerCase();

        const cRec = (cable.recommended || '').toLowerCase();

        if (cName.includes(q) || cId.includes(q) || cRec.includes(q) || 'cable'.includes(q) || 'fibra'.includes(q) || 'coaxial'.includes(q)) {

          const card = document.createElement('div');

          card.className = 'dock-model-card';

          const cableSvg = (typeof getDeviceVectorSVG === 'function')

            ? getDeviceVectorSVG(cable.id, cable.name, cable.color, 28)

            : '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ea7600" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

          card.innerHTML = `

            <div class="dock-model-icon" style="color:${cable.color}">${cableSvg}</div>

            <div class="dock-model-name">${cable.name}</div>

          `;

          const cableInfo = {

            title: cable.name,

            category: 'Capa 1 • Medio Físico',

            icon: cableSvg,

            desc: `Cable de interconexión Cisco estándar (${cable.id}).`,

            purpose: cable.recommended || 'Interconecta interfaces de red según normas EIA/TIA 568.'

          };

          card.addEventListener('mouseenter', (e) => this._showDockTooltip(e, cableInfo));

          card.addEventListener('mouseleave', () => this._hideDockTooltip());

          card.addEventListener('click', () => {

            this._hideDockTooltip();

            this.canvasRenderer.startCableMode(cable.id);

          });

          grid.appendChild(card);

        }

      });

    }



    // 2. Search in DEVICES

    Object.keys(DEVICE_TYPES).forEach(key => {

      const dev = DEVICE_TYPES[key];

      const dName = (dev.name || '').toLowerCase();

      const dDesc = (dev.description || '').toLowerCase();

      const dType = (dev.type || '').toLowerCase();

      const dCat = (dev.category || '').toLowerCase();



      if (dName.includes(q) || dDesc.includes(q) || dType.includes(q) || dCat.includes(q)) {

        const card = document.createElement('div');

        card.className = 'dock-model-card';

        card.setAttribute('draggable', 'true');

        card.style.cursor = 'grab';

        const devSvg = (typeof getDeviceVectorSVG === 'function')

          ? getDeviceVectorSVG(dev.type, dev.name, dev.color, 28)

          : '';

        card.innerHTML = `

          <div class="dock-model-icon" style="color:${dev.color}">${devSvg}</div>

          <div class="dock-model-name">${dev.name}</div>

        `;

        const devInfo = (typeof getDeviceDidacticInfo === 'function')

          ? getDeviceDidacticInfo(dev)

          : { title: dev.name, category: dev.category, icon: devSvg, desc: dev.description, purpose: 'Simulación y topología.' };

        card.addEventListener('mouseenter', (e) => this._showDockTooltip(e, devInfo));

        card.addEventListener('mouseleave', () => this._hideDockTooltip());



        card.addEventListener('dragstart', (e) => {

          this._hideDockTooltip();

          e.dataTransfer.setData('text/plain', key);

          e.dataTransfer.effectAllowed = 'copy';

        });

        card.addEventListener('click', () => {
          if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
            this.canvasRenderer._notifyModificationBlocked();
            return;
          }

          this._hideDockTooltip();

          this.saveUndoSnapshot();

          this.spawnCount++;

          const pos = this.getNextSpawnPosition();
          const newNode = this.engine.createNode(key, pos.x, pos.y);
          this.lastSpawnedNodeInfo = { id: newNode.id, x: pos.x, y: pos.y };

          this.soundEngine?.playDevicePlace();

          this.onNodeSelected(newNode);

          this.updateOutlinerUI();

          this.updateSceneStats();

          this.updateDiagnosticsUI();
          window.collaborationEngine?.pushLocalTopologyChange?.();

        });

        grid.appendChild(card);

      }

    });



    if (grid.children.length === 0) {

      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--text-muted);font-size:12px">No se encontraron dispositivos ni cables que coincidan con "${query}".</div>`;

    }

  }



  spawnNodeAt(key, x, y) {
    if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
      this.canvasRenderer._notifyModificationBlocked();
      return null;
    }
    this.saveUndoSnapshot();
    if (x === undefined || y === undefined) {
      const pos = this.getNextSpawnPosition();
      x = pos.x;
      y = pos.y;
    }
    const newNode = this.engine.createNode(key, x, y);
    this.lastSpawnedNodeInfo = { id: newNode.id, x, y };
    // Wi-Fi RF coverage requires manual user activation via toolbar toggle

    this.soundEngine?.playDevicePlace();

    this.onNodeSelected(newNode);

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();

    this._showToast(`${newNode.name} colocado en el lienzo.`, 'success');
    window.collaborationEngine?.pushLocalTopologyChange?.();

    return newNode;
  }



  // =========================================================

  // PORT SELECTION MODAL - Establish physical link between devices

  // =========================================================



  // Helper: determine the Cisco recommended cable type between two nodes

  getAutoCableType(srcNode, dstNode) {

    const isSrcHost = srcNode.layer === 7 || srcNode.type?.includes('pc') || srcNode.type?.includes('laptop') || srcNode.type?.includes('server');

    const isDstHost = dstNode.layer === 7 || dstNode.type?.includes('pc') || dstNode.type?.includes('laptop') || dstNode.type?.includes('server');

    const isSrcSwitch = srcNode.type?.includes('switch') && !srcNode.type?.includes('l3');

    const isDstSwitch = dstNode.type?.includes('switch') && !dstNode.type?.includes('l3');

    const isSrcRouter = srcNode.type?.includes('router') || srcNode.type?.includes('l3');

    const isDstRouter = dstNode.type?.includes('router') || dstNode.type?.includes('l3');



    if (isSrcHost && isDstHost) return 'crossover';

    if (isSrcSwitch && isDstSwitch) return 'crossover';

    if (isSrcRouter && isDstRouter) {

      const hasSrcSerial = Object.keys(srcNode.interfaces).some(p => p.toLowerCase().includes('serial') && !srcNode.interfaces[p].connectedTo);

      const hasDstSerial = Object.keys(dstNode.interfaces).some(p => p.toLowerCase().includes('serial') && !dstNode.interfaces[p].connectedTo);

      if (hasSrcSerial && hasDstSerial) return 'serial_dte';

      return 'crossover';

    }

    if ((isSrcHost || isSrcRouter) && isDstSwitch) return 'straight';

    if (isSrcSwitch && (isDstHost || isDstRouter)) return 'straight';

    if (isSrcHost && isDstRouter) return 'crossover';

    return 'straight';

  }



  // Helper: find first available free port on a node

  getFirstFreePort(node, cableType) {

    if (!node || !node.interfaces) return null;

    const ifaces = node.interfaces;

    const portNames = Object.keys(ifaces);



    // If serial cable, prioritize Serial ports

    if (cableType === 'serial' || cableType === 'serial_dte' || cableType === 'serial_dce') {

      const serialPort = portNames.find(p => p.toLowerCase().includes('serial') && !ifaces[p].connectedTo);

      if (serialPort) return serialPort;

    }



    // If fiber, prioritize Fiber ports

    if (cableType === 'fiber') {

      const fiberPort = portNames.find(p => p.toLowerCase().includes('fiber') && !ifaces[p].connectedTo);

      if (fiberPort) return fiberPort;

    }



    // Prioritize GigabitEthernet, then FastEthernet, then any Ethernet

    const gi = portNames.find(p => p.toLowerCase().includes('gigabit') && !ifaces[p].connectedTo);

    if (gi) return gi;

    const fa = portNames.find(p => (p.toLowerCase().includes('fast') || p.toLowerCase().includes('fa')) && !ifaces[p].connectedTo);

    if (fa) return fa;

    const eth = portNames.find(p => p.toLowerCase().includes('eth') && !ifaces[p].connectedTo);

    if (eth) return eth;



    return portNames.find(p => !ifaces[p].connectedTo) || null;

  }



  openPortModal(srcNodeId, dstNodeId, cableType, waypoints = []) {

    const srcNode = this.engine.nodes.get(srcNodeId);

    const dstNode = this.engine.nodes.get(dstNodeId);

    if (!srcNode || !dstNode) return;



    // Determine effective cable (resolve auto to Cisco standard)

    const effectiveCable = (cableType === 'auto') ? this.getAutoCableType(srcNode, dstNode) : cableType;

    const cableSpec = (typeof getCableSpec === 'function') ? getCableSpec(effectiveCable) : (CABLE_TYPES[effectiveCable] || CABLE_TYPES.straight);



    const modal = document.getElementById('modal-port-select');

    if (!modal) return;



    // Store pending connection info

    this._pendingConn = { srcNodeId, dstNodeId, cableType: effectiveCable, waypoints: waypoints ? [...waypoints] : [] };



    // Set device names and models in modal

    const srcNameEl = document.getElementById('modal-src-name');

    const dstNameEl = document.getElementById('modal-dst-name');

    if (srcNameEl) {

      const srcSvg = (typeof getDeviceVectorSVG === 'function') ? getDeviceVectorSVG(srcNode.type, srcNode.name, srcNode.color, 22) : (srcNode.icon || '📱');

      srcNameEl.innerHTML = `

        <div style="display:flex;align-items:center;gap:6px">

          <span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px">${srcSvg}</span>

          <div>

            <strong style="color:var(--text-white);font-size:12px">${srcNode.name}</strong>

            <div style="font-size:10px;color:var(--text-secondary)">${srcNode.modelName || srcNode.type}</div>

          </div>

        </div>

      `;

    }

    if (dstNameEl) {

      const dstSvg = (typeof getDeviceVectorSVG === 'function') ? getDeviceVectorSVG(dstNode.type, dstNode.name, dstNode.color, 22) : (dstNode.icon || '📱');

      dstNameEl.innerHTML = `

        <div style="display:flex;align-items:center;gap:6px">

          <span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px">${dstSvg}</span>

          <div>

            <strong style="color:var(--text-white);font-size:12px">${dstNode.name}</strong>

            <div style="font-size:10px;color:var(--text-secondary)">${dstNode.modelName || dstNode.type}</div>

          </div>

        </div>

      `;

    }



    // Recommended ports

    const recommendedSrcPort = this.getFirstFreePort(srcNode, effectiveCable);

    const recommendedDstPort = this.getFirstFreePort(dstNode, effectiveCable);



    // Populate source ports and auto-select recommended or first free

    const srcPortSel = document.getElementById('modal-src-port');

    const dstPortSel = document.getElementById('modal-dst-port');

    if (srcPortSel) {

      srcPortSel.innerHTML = Object.entries(srcNode.interfaces).map(([portName, iface]) => {

        const isOccupied = !!iface.connectedTo;

        const used = isOccupied ? ' [OCUPADO]' : ' [LIBRE]';

        const disabled = isOccupied ? 'disabled' : '';

        const rec = (portName === recommendedSrcPort) ? '' : '';

        return `<option value="${portName}" ${disabled}>${portName}${rec}${used}</option>`;

      }).join('');

      if (recommendedSrcPort) srcPortSel.value = recommendedSrcPort;

    }

    if (dstPortSel) {

      dstPortSel.innerHTML = Object.entries(dstNode.interfaces).map(([portName, iface]) => {

        const isOccupied = !!iface.connectedTo;

        const used = isOccupied ? ' [OCUPADO]' : ' [LIBRE]';

        const disabled = isOccupied ? 'disabled' : '';

        const rec = (portName === recommendedDstPort) ? '' : '';

        return `<option value="${portName}" ${disabled}>${portName}${rec}${used}</option>`;

      }).join('');

      if (recommendedDstPort) dstPortSel.value = recommendedDstPort;

    }



    // Show cable type indicator banner

    const connArrow = modal.querySelector('.conn-arrow');

    if (connArrow) {

      connArrow.innerHTML = `

        <div style="font-size:11px;font-weight:700;color:${cableSpec.color}">──── ${cableSpec.name} ────</div>

        <div style="font-size:10px;color:var(--text-secondary);margin-top:4px">${cableType === 'auto' ? '⚡ Enlace Automático (Elige puertos)' : 'Cable Seleccionado'}</div>

      `;

    }



    modal.classList.remove('hidden');

  }



  _initPortModalConfirm() {

    const confirmBtn = document.getElementById('btn-confirm-conn');

    const cancelBtn = document.getElementById('btn-cancel-conn');

    const closeBtn = document.getElementById('btn-close-port-modal');



    const closeModal = () => {

      document.getElementById('modal-port-select')?.classList.add('hidden');

      this._pendingConn = null;

    };



    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    if (closeBtn) closeBtn.addEventListener('click', closeModal);



    if (confirmBtn) {

      confirmBtn.addEventListener('click', () => {

        if (!this._pendingConn) return;

        const { srcNodeId, dstNodeId, cableType } = this._pendingConn;

        const srcPort = document.getElementById('modal-src-port')?.value;

        const dstPort = document.getElementById('modal-dst-port')?.value;



        if (!srcPort || !dstPort) {

          this._showToast('Selecciona un puerto para cada dispositivo.', 'warning');

          return;

        }



        this.saveUndoSnapshot();

        const success = this.engine.connectPorts(srcNodeId, srcPort, dstNodeId, dstPort, cableType, this._pendingConn?.waypoints);
        if (success) {
          const newLink = this.engine.links[this.engine.links.length - 1];
          if (newLink) {
            this.checkCableEnclosureInExistingConduits(newLink);
          }
        }

        if (success) {

          const srcNode = this.engine.nodes.get(srcNodeId);

          const dstNode = this.engine.nodes.get(dstNodeId);

          this.soundEngine?.playCableConnect();

          // Calculate real cable meterage & check attenuation standard (ANSI/TIA-568-C.2: 100m)
          const pts = [srcNode, ...(this._pendingConn?.waypoints || []), dstNode];
          let totalDistPx = 0;
          for (let i = 0; i < pts.length - 1; i++) {
            totalDistPx += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
          }
          const bpm = this.canvasRenderer?.blueprintManager;
          const lengthMeters = bpm ? bpm.pixelsToMeters(totalDistPx) : (totalDistPx / 25).toFixed(1);
          const isUTP = ['straight', 'crossover', 'console', 'rollover', 'auto'].includes(cableType);

          if (isUTP && parseFloat(lengthMeters) > 100) {
            this._showToast(`⚠️ Alerta de Atenuación: La longitud del enlace UTP (${lengthMeters}m) supera el límite de 100m (ANSI/TIA-568). Habrá degradación y pérdida de paquetes. Se sugiere intercalar un Switch o Repetidor PoE.`, 'warning');
          } else {
            this._showToast(`Enlace establecido: ${srcNode?.name} (${srcPort}) ↔ ${dstNode?.name} (${dstPort}) [${lengthMeters}m]`, 'success');
          }

          this.updateOutlinerUI();

          this.updateSceneStats();

          this.updateDiagnosticsUI();

          this.canvasRenderer.render();

          if (this.physicalRenderer) this.physicalRenderer.render();

          closeModal();

        } else {

          this._showToast('Error al establecer el enlace. Verifica los puertos seleccionados.', 'error');

        }

      });

    }

  }





  // Also update PDU tool activation toast

  initWorkspaceToolsExtra() {

    // Called after initWorkspaceTools to add toast for PDU mode

  }



  // CISCO PACKET TRACER DEVICE CONFIG DIALOG MODAL (3 TABS)

  initDeviceDialogModal() {
    this.ciscoDeviceDialogManager?.init();

    const modal = document.getElementById('modal-cisco-device');

    const closeBtn = document.getElementById('btn-close-device-dialog');

    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));



    const tabs = document.querySelectorAll('.dev-dialog-tab');

    tabs.forEach(tab => {

      tab.addEventListener('click', () => {

        tabs.forEach(t => t.classList.remove('active'));

        tab.classList.add('active');

        const targetPane = tab.dataset.devtab;

        document.querySelectorAll('.dev-dialog-pane').forEach(p => p.classList.remove('active'));

        document.getElementById(`devpane-${targetPane}`)?.classList.add('active');

        if (targetPane === 'desktop' && this.ciscoDeviceDialogManager && this.selectedNode) {
          this.ciscoDeviceDialogManager.renderDesktopOS(this.selectedNode);
        }

      });

    });



    // Hardware Power Switch Toggle

    const powerBtn = document.getElementById('btn-hw-power-toggle');

    powerBtn?.addEventListener('click', () => {

      this.toggleNodePower(this.selectedNode);

    });



    // Config GUI Interface Switch

    const ifaceSel = document.getElementById('cfg-interface-select');

    ifaceSel?.addEventListener('change', (e) => {

      if (!this.selectedNode) return;

      const portName = e.target.value;

      const iface = this.selectedNode.interfaces[portName];

      if (iface) {

        document.getElementById('cfg-ip-address').value = iface.ip || '';

        document.getElementById('cfg-subnet-mask').value = iface.subnet || '255.255.255.0';

        document.getElementById('cfg-port-status-toggle').checked = (iface.status === 'UP');

      }

    });



    // Config GUI Save

    document.getElementById('btn-save-cfg-gui').addEventListener('click', () => {

      if (!this.selectedNode) return;

      this.saveUndoSnapshot();

      this.selectedNode.name = document.getElementById('cfg-display-name').value;

      this.selectedNode.cliState.hostname = document.getElementById('cfg-hostname').value;

      const portName = document.getElementById('cfg-interface-select').value;

      const iface = this.selectedNode.interfaces[portName];

      if (iface) {

        iface.ip = document.getElementById('cfg-ip-address').value;

        iface.subnet = document.getElementById('cfg-subnet-mask').value;

        iface.status = document.getElementById('cfg-port-status-toggle').checked ? 'UP' : 'DOWN';

      }

      this.updateDiagnosticsUI();

      this.updatePropertiesUI(this.selectedNode);

      this.updateOutlinerUI();

      this.canvasRenderer.render();

      this._showToast('Configuración guardada correctamente.', 'success');

    });



    document.getElementById('btn-show-runconfig-modal').addEventListener('click', () => {

      if (!this.selectedNode) return;

      const modalExp = document.getElementById('modal-export');

      modalExp.classList.remove('hidden');

      this.currentExportTab = 'ios';

      document.querySelectorAll('#modal-export .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.export === 'ios'));

      document.getElementById('export-code-text').value = this.engine.getRunningConfig(this.selectedNode.id);

    });



    // CLI Inside Dialog Handlers with Cisco Tab Completion & History

    const cliInp = document.getElementById('dialog-cli-input');

    const cliSend = document.getElementById('btn-dialog-cli-send');

    const cliClear = document.getElementById('btn-dialog-cli-clear');



    this.cliHistoryIndex = -1;



    cliClear.addEventListener('click', () => {

      if (this.selectedNode) {

        this.selectedNode.cliScreenBuffer = '';

      }

      const screen = document.getElementById('dialog-cli-screen');

      if (screen) screen.innerHTML = '';

    });



    const handleDialogCLISubmit = () => {

      const val = cliInp.value.trim();

      if (!val || !this.selectedNode) return;

      const node = this.selectedNode;

      if (!node.cliHistory) node.cliHistory = [];

      node.cliHistory.push(val);

      this.cliHistoryIndex = node.cliHistory.length;

      cliInp.value = '';



      const screen = document.getElementById('dialog-cli-screen');

      const promptText = document.getElementById('dialog-cli-prompt').innerText;

      const cmdHtml = `<div class="cli-line cmd-entered">${promptText} ${val}</div>`;

      screen.innerHTML += cmdHtml;



      const res = this.cliEngine.executeCommand(node.id, val);

      let outputHtml = '';

      res.output.forEach(l => {

        outputHtml += `<div class="cli-line">${l}</div>`;

      });

      screen.innerHTML += outputHtml;



      // Persist solely in this device's private CLI buffer

      node.cliScreenBuffer = (node.cliScreenBuffer || '') + cmdHtml + outputHtml;



      document.getElementById('dialog-cli-prompt').innerText = res.prompt;

      screen.scrollTop = screen.scrollHeight;



      // Immediately refresh title, canvas, outliner, diagnostics, and properties

      const titleEl = document.getElementById('device-dialog-name');

      if (titleEl && this.selectedNode) {

        titleEl.innerText = `${this.selectedNode.modelName || this.selectedNode.name} - ${this.selectedNode.name}`;

      }

      this.canvasRenderer?.render();

      this.updateOutlinerUI();

      this.updateSceneStats();

      this.updateDiagnosticsUI();

      if (this.selectedNode) this.updatePropertiesUI(this.selectedNode);

    };



    cliInp.addEventListener('keydown', (e) => {

      if (e.key === 'Enter') {

        handleDialogCLISubmit();

      } else if (e.key === 'Tab') {

        e.preventDefault();

        if (!this.selectedNode) return;

        const currentVal = cliInp.value;

        const completions = this.cliEngine.getCompletions(this.selectedNode, currentVal);

        if (completions.length === 1) {

          const parts = currentVal.trim().split(/\s+/);

          parts[parts.length - 1] = completions[0];

          cliInp.value = parts.join(' ') + ' ';

        } else if (completions.length > 1) {

          const screen = document.getElementById('dialog-cli-screen');

          const promptText = document.getElementById('dialog-cli-prompt').innerText;

          const cmdLine = `<div class="cli-line cmd-entered">${promptText} ${currentVal}</div>`;

          const compLine = `<div class="cli-line" style="color:var(--blender-orange)">${completions.join('   ')}</div>`;

          screen.innerHTML += cmdLine + compLine;

          if (this.selectedNode) {

            this.selectedNode.cliScreenBuffer = (this.selectedNode.cliScreenBuffer || '') + cmdLine + compLine;

          }

          screen.scrollTop = screen.scrollHeight;

        }

      } else if (e.key === 'ArrowUp') {

        e.preventDefault();

        const hist = this.selectedNode?.cliHistory || [];

        if (hist.length > 0 && this.cliHistoryIndex > 0) {

          this.cliHistoryIndex--;

          cliInp.value = hist[this.cliHistoryIndex] || '';

        }

      } else if (e.key === 'ArrowDown') {

        e.preventDefault();

        const hist = this.selectedNode?.cliHistory || [];

        if (this.cliHistoryIndex < hist.length - 1) {

          this.cliHistoryIndex++;

          cliInp.value = hist[this.cliHistoryIndex] || '';

        } else {

          this.cliHistoryIndex = hist.length;

          cliInp.value = '';

        }

      }

    });



    cliSend.addEventListener('click', handleDialogCLISubmit);

  }





  renderHardwareFaceplate(node, targetFaceplate = null, targetModulesContainer = null) {
    if (!node) return;

    // Resolve target containers: explicit argument -> scoped window instance -> scoped element ID -> fallback
    const win = this.ciscoDeviceDialogManager?.windows.get(node.id);
    let faceplate = targetFaceplate;
    if (!faceplate && win) {
      faceplate = win.get('hw-faceplate-graphic');
    }
    if (!faceplate) {
      faceplate = document.getElementById('hw-faceplate-graphic-' + node.id);
    }
    if (!faceplate) {
      const el = document.getElementById('hw-faceplate-graphic');
      if (el && (!el.closest('#modal-cisco-device')?.classList.contains('hidden') || !win)) {
        faceplate = el;
      }
    }
    const physModContainer = targetModulesContainer || (win ? win.get('hw-modules-list-container') : null) || document.getElementById('hw-modules-list-container-' + node.id) || document.getElementById('hw-modules-list-container');
    if (faceplate && window.Model3DManager?.mountPhysical3DViewport) {
      window.Model3DManager.mountPhysical3DViewport(faceplate, node, this, physModContainer);
      return;
    }

    let modulesContainer = targetModulesContainer;
    if (!modulesContainer && win) {
      modulesContainer = win.get('hw-modules-list-container');
    }
    if (!modulesContainer) {
      modulesContainer = document.getElementById('hw-modules-list-container-' + node.id);
    }
    if (!modulesContainer) {
      const el = document.getElementById('hw-modules-list-container') || document.querySelector('.hardware-modules-list');
      if (el && (!el.closest('#modal-cisco-device')?.classList.contains('hidden') || !win)) {
        modulesContainer = el;
      }
    }

    if (!faceplate) return;

    const t = (node.type || '').toLowerCase();
    const m = (node.modelName || '').toLowerCase();
    const n = (node.name || '').toLowerCase();
    const c = (node.category || '').toLowerCase();

    const catInfo = this.ciscoDeviceDialogManager?.getCategoryInfo(node);

    const isIndustrialSwitch = t === 'switch_ie2000' || m.includes('ie2000') || m.includes('industrial');
    const isSniffer = Boolean(catInfo?.isSniffer || t === 'sniffer_pt' || m.includes('sniffer'));
    const isVoIPAdapter = Boolean(catInfo?.isVoIP || t === 'voip_ata' || t === 'analog_phone' || m.includes('spa112') || m.includes('analog_phone'));
    const isCellular = Boolean(catInfo?.isCellular || t === 'cell_tower' || t === 'co_server');
    const isIoTMicrocontroller = Boolean(catInfo?.isIoTMicrocontroller || t === 'iot_mcu' || t === 'iot_sbc');
    const isIoT = Boolean(catInfo?.isIoT || (c === 'iot' && !isIoTMicrocontroller));
    const isHubOrRepeater = Boolean(catInfo?.isHubOrRepeater || t === 'hub' || t === 'repeater_pt' || t === 'coaxial_splitter');

    const isLaptop = catInfo?.isHost ? (t.includes('laptop') || m.includes('laptop') || n.includes('laptop') || n.includes('portatil') || n.includes('portátil')) : (t.includes('laptop') || m.includes('laptop') || n.includes('laptop') || n.includes('portatil') || n.includes('portátil'));
    const isIPPhone = (t === 'ipphone' || t === 'ip_phone' || (t.includes('phone') && !t.includes('smart')) || m.includes('7960') || m.includes('teléfono') || m.includes('telefono') || n.includes('teléfono') || n.includes('telefono')) && !isVoIPAdapter;
    const isCoaxialModem = t === 'modem_cable' || (t.includes('modem') && (t.includes('cable') || m.includes('cable') || m.includes('coax'))) || n.includes('cable modem') || n.includes('módem cable');
    const isDSLModem = t === 'modem_dsl' || (t.includes('modem') && (t.includes('dsl') || m.includes('dsl'))) || n.includes('dsl');
    const isServer = (catInfo?.isServer ?? (t.includes('server') || m.includes('server') || n.includes('server') || n.includes('servidor'))) && !isLaptop && !isIPPhone && !isCellular;
    const isSwitch = (catInfo?.isSwitch ?? (c === 'switches' || t.includes('switch') || m.includes('switch') || m.includes('2960') || m.includes('3560') || m.includes('3650'))) && !isLaptop && !isIPPhone && !isIndustrialSwitch;
    const isRouter = (catInfo?.isRouter ?? (c === 'routers' || t.includes('router') || m.includes('router') || m.includes('2911') || m.includes('4331') || m.includes('4321') || m.includes('2901') || m.includes('1941') || m.includes('2811') || m.includes('isr'))) && !isSwitch && !isLaptop && !isIPPhone && !isIndustrialSwitch && !isSniffer && !isVoIPAdapter && !isCellular && !isIoTMicrocontroller && !isIoT && !isHubOrRepeater;
    const isPC = catInfo?.isHost ? (!isLaptop && !isIPPhone && !isServer && !isCoaxialModem && !isDSLModem && !isSniffer && !isVoIPAdapter && !isIoTMicrocontroller && !isIoT) : (t === 'pc' || m.includes('pc') || n.includes('pc') || (c === 'hosts' && !isLaptop && !isIPPhone && !isServer && !isCoaxialModem && !isDSLModem && !isSniffer && !isVoIPAdapter && !isIoTMicrocontroller && !isIoT));

    const isPowerOn = Boolean(node.powerOn);

    // Initialize slots specifically per device type
    if (!node.slots || node.slots.length === 0) {
      if (isLaptop) {
        node.slots = [
          { slotId: 0, name: 'Ranura Lateral (ExpressCard Slot)', module: 'WPC300N', moduleName: 'WPC300N (Tarjeta Wi-Fi ExpressCard)', interfaces: ['Wireless0'] }
        ];
      } else if (isPC) {
        node.slots = [
          { slotId: 0, name: 'Ranura PCIe 1', module: null, moduleName: null, interfaces: [] },
          { slotId: 1, name: 'Ranura PCIe 2', module: null, moduleName: null, interfaces: [] }
        ];
      } else if (isSwitch) {
        node.slots = [
          { slotId: 0, name: 'Bahía SFP Uplink 1', module: null, moduleName: null, interfaces: [] },
          { slotId: 1, name: 'Bahía SFP Uplink 2', module: null, moduleName: null, interfaces: [] }
        ];
      } else if (isServer) {
        node.slots = [
          { slotId: 0, name: 'Bahía PCIe Servidor 1', module: null, moduleName: null, interfaces: [] },
          { slotId: 1, name: 'Bahía PCIe Servidor 2', module: null, moduleName: null, interfaces: [] }
        ];
      } else if (isRouter) {
        node.slots = [
          { slotId: 0, name: 'Slot 0 (EHWIC 0)', module: null, moduleName: null, interfaces: [] },
          { slotId: 1, name: 'Slot 1 (EHWIC 1)', module: null, moduleName: null, interfaces: [] },
          { slotId: 2, name: 'Slot 2 (EHWIC 2)', module: null, moduleName: null, interfaces: [] },
          { slotId: 3, name: 'Slot 3 (EHWIC 3)', module: null, moduleName: null, interfaces: [] }
        ];
      } else {
        node.slots = [];
      }
    }

    const ports = Object.keys(node.interfaces || {});

    const builtinPorts = ports.filter(p => !p.startsWith('Serial') && !p.startsWith('Wireless'));



    // Filter available catalog modules strictly per device

    const allModules = window.CISCO_MODULES || {};

    const compatibleModules = (!node.slots || node.slots.length === 0) ? [] : Object.values(allModules).filter(mod => {

      if (mod.key === 'COVER-PLATE') return true;

      if (isLaptop) return mod.slotType === 'LAPTOP';

      if (isPC || isServer) return mod.slotType === 'HOST';

      if (isSwitch) return mod.compatibleWith?.includes('switches');

      if (isRouter) return mod.compatibleWith?.includes('routers');

      return false;

    });



    let chassisHtml = '';



    // =========================================================================

    // FACEPLATE 1: TELÉFONO IP CISCO (Cisco 7960 / 8845 Rear Panel)

    // =========================================================================

    if (isIPPhone) {

      chassisHtml = `

        <div class="cisco-chassis-bezel" style="background:#181818;border-color:#383838">

          <div class="chassis-main-face" style="background:#13151a">

            <div class="chassis-telemetry-row">

              <div class="cisco-badge-group">

                <span class="cisco-text-emblem" style="color:#38bdf8">CISCO IP PHONE</span>

                <span class="cisco-chassis-model">${node.name} (Unified 7960 Series - Panel Trasero)</span>

              </div>

              <div class="chassis-leds-bar">

                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">PoE / PWR</span>

                </div>

              </div>

            </div>

            <div class="chassis-middle-section" style="display:flex;gap:16px;padding:12px">

              <div class="builtin-ports-cluster" style="flex:1">

                <span class="section-title-engraved">PUERTOS MODULARES TRASEROS RJ-45 & AUDIO</span>

                <div class="rj45-matrix" style="margin-top:8px;display:flex;gap:14px">

                  <div class="rj45-jack" title="SW-Port (10/100 LAN / PoE Switch Connection)" style="border-color:#0284c7">

                    <div class="jack-pin-lines"></div>

                    <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>

                    <span class="port-jack-label" style="color:#38bdf8">10/100 SW</span>

                  </div>

                  <div class="rj45-jack" title="PC-Port (10/100 Computer Passthrough)" style="border-color:#334155">

                    <div class="jack-pin-lines"></div>

                    <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>

                    <span class="port-jack-label">10/100 PC</span>

                  </div>

                  <div class="rj45-jack" title="Conexión RJ-9 Auricular (Handset)" style="background:#1e293b;border-color:#475569">

                    <span class="port-jack-label" style="color:#cbd5e1">HANDSET</span>

                  </div>

                  <div class="rj45-jack" title="Conexión RJ-9 Diadema (Headset)" style="background:#1e293b;border-color:#475569">

                    <span class="port-jack-label" style="color:#cbd5e1">HEADSET</span>

                  </div>

                  <div class="rj45-jack" title="Entrada Alimentación DC 48V Jack" style="background:#090d16;border-color:#eab308">

                    <span class="port-jack-label" style="color:#eab308">48V DC</span>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      `;

    }

    // =========================================================================

    // FACEPLATE 2: MÓDEM CABLE COAXIAL (DOCSIS 3.1 Rear Panel)

    // =========================================================================

    else if (isCoaxialModem) {

      chassisHtml = `

        <div class="cisco-chassis-bezel" style="background:#181818;border-color:#383838">

          <div class="chassis-main-face" style="background:#13151a">

            <div class="chassis-telemetry-row">

              <div class="cisco-badge-group">

                <span class="cisco-text-emblem" style="color:#7c3aed">DOCSIS 3.1</span>

                <span class="cisco-chassis-model">${node.name} (Módem Cable Coaxial - Panel Posterior)</span>

              </div>

              <div class="chassis-leds-bar">

                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">ONLINE</span>

                </div>

              </div>

            </div>

            <div class="chassis-middle-section" style="display:flex;gap:16px;padding:12px">

              <div class="builtin-ports-cluster" style="flex:1">

                <span class="section-title-engraved">CONECTORES DE BANDA ANCHA & RED LOCAL</span>

                <div class="rj45-matrix" style="margin-top:8px;display:flex;gap:16px">

                  <div class="rj45-jack" title="Conector F Hembra Roscado 75 Ohm (Entrada Coaxial RG-6)" style="background:#2d1b06;border:2px solid #f59e0b;border-radius:50%;width:44px;height:44px">

                    <span class="port-jack-label" style="color:#f59e0b;font-weight:bold">CABLE IN</span>

                  </div>

                  <div class="rj45-jack" title="Gigabit Ethernet LAN 1" style="border-color:#0284c7">

                    <div class="jack-pin-lines"></div>

                    <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>

                    <span class="port-jack-label" style="color:#38bdf8">LAN (GE)</span>

                  </div>

                  <div class="rj45-jack" title="Botón Reset Pinhole" style="background:#1e293b;border-color:#475569;width:34px">

                    <span class="port-jack-label" style="color:#ef4444">RESET</span>

                  </div>

                  <div class="rj45-jack" title="Entrada Adaptador de Energía 12V DC" style="background:#090d16;border-color:#eab308;width:34px">

                    <span class="port-jack-label" style="color:#eab308">12V DC</span>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      `;

    }

    // =========================================================================

    // FACEPLATE 3: SERVIDOR ENTERPRISE (2U Rack Chassis con Hot-Swap Bays)

    // =========================================================================

    else if (isServer) {

      chassisHtml = `

        <div class="cisco-chassis-bezel" style="background:#181818;border-color:#383838">

          <div class="rack-ear left"><div class="rack-screw"></div><div class="rack-screw"></div></div>

          <div class="chassis-main-face" style="background:#121212">

            <div class="chassis-telemetry-row">

              <div class="cisco-badge-group">

                <span class="cisco-text-emblem" style="color:#0284c7">CISCO UCS</span>

                <span class="cisco-chassis-model">${node.name} (Servidor Enterprise Rack 2U)</span>

              </div>

              <div class="chassis-leds-bar">

                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">POWER</span>

                </div>

                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">HEALTH</span>

                </div>

                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">SAS/HDD</span>

                </div>

              </div>

            </div>

            <div class="chassis-middle-section" style="display:flex;gap:16px">

              <div class="builtin-ports-cluster" style="flex:1.4">

                <span class="section-title-engraved">4 BAHÍAS DE DISCOS HOT-SWAP SAS/SATA (FRONTAL)</span>

                <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:6px;margin-top:6px">

                  ${[0, 1, 2, 3].map(i => `

                    <div style="background:#1a1a1a;border:1px solid #334155;border-radius:2px;padding:6px;text-align:center">

                      <span style="font-size:9px;color:#94a3b8;display:block">BAY ${i}</span>

                      <strong style="font-size:10px;color:#38bdf8">1.2 TB SAS</strong>

                      <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}" style="margin:4px auto 0"></span>

                    </div>

                  `).join('')}

                </div>

              </div>

              <div class="modular-slots-cluster" style="flex:1">

                <span class="section-title-engraved">RANURAS DE EXPANSIÓN PCIe</span>

                <div class="slots-horizontal-row">

                  ${node.slots.map((s, idx) => `

                    <div class="hw-slot-bay ${s.module && s.module !== 'COVER-PLATE' ? 'installed' : 'empty'}">

                      <div class="slot-header-tag">

                        <span class="slot-name-lbl">${s.name}</span>

                        <span class="mod-key-badge">${s.module || '[ Libre ]'}</span>

                      </div>

                      <div class="slot-module-body">

                        ${s.module && s.module !== 'COVER-PLATE' ? `

                          <span style="font-size:11px;color:#22c55e">● ${s.module} Activo</span>

                          <button class="btn-remove-module" data-slot="${idx}">✕ Quitar</button>

                        ` : `

                          <select class="slot-quick-insert-select" data-slot="${idx}">

                            <option value="">+ Tarjeta PCIe...</option>

                            ${compatibleModules.map(mod => `<option value="${mod.key}">${mod.name}</option>`).join('')}

                          </select>

                        `}

                      </div>

                    </div>

                  `).join('')}

                </div>

              </div>

            </div>

          </div>

          <div class="rack-ear right"><div class="rack-screw"></div><div class="rack-screw"></div></div>

        </div>

      `;

    }

    // =========================================================================

    // FACEPLATE 4: LAPTOP (Ultrabook Side I/O Profile)

    // =========================================================================

    else if (isLaptop) {

      chassisHtml = `

        <div class="cisco-chassis-bezel" style="background:#181818;border-color:#383838">

          <div class="chassis-main-face" style="background:#121212">

            <div class="chassis-telemetry-row">

              <div class="cisco-badge-group">

                <span class="cisco-text-emblem" style="color:#ea7600">LAPTOP I/O</span>

                <span class="cisco-chassis-model">${node.name} (Perfil Lateral Ultrabook)</span>

              </div>

              <div class="chassis-leds-bar">

                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span>

                </div>

                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">BATT</span>

                </div>

              </div>

            </div>

            <div class="chassis-middle-section">

              <div class="builtin-ports-cluster" style="flex:1">

                <span class="section-title-engraved">PUERTOS INTEGRADOS LATERALES</span>

                <div class="rj45-matrix">

                  ${builtinPorts.map(p => `

                    <div class="rj45-jack" title="${p}">

                      <div class="jack-pin-lines"></div>

                      <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>

                      <span class="port-jack-label">${p.replace('FastEthernet', 'FE').replace('GigabitEthernet', 'GE')}</span>

                    </div>

                  `).join('')}

                  <div class="rj45-jack" style="background:#1e293b;border-color:#475569" title="HDMI Video Out">

                    <span class="port-jack-label" style="color:#38bdf8">HDMI</span>

                  </div>

                  <div class="rj45-jack" style="background:#1e293b;border-color:#475569" title="USB-C Thunderbolt">

                    <span class="port-jack-label" style="color:#f59e0b">USB-C</span>

                  </div>

                </div>

              </div>

              <div class="modular-slots-cluster" style="flex:1">

                <span class="section-title-engraved">BAHÍA MODULAR EXPRESSCARD</span>

                <div class="slots-horizontal-row">

                  ${node.slots.map((s, idx) => `

                    <div class="hw-slot-bay ${s.module && s.module !== 'COVER-PLATE' ? 'installed' : 'empty'}">

                      <div class="slot-header-tag">

                        <span class="slot-name-lbl">${s.name}</span>

                        <span class="mod-key-badge">${s.module || '[ Vacía ]'}</span>

                      </div>

                      <div class="slot-module-body">

                        ${s.module && s.module !== 'COVER-PLATE' ? `

                          <div class="slot-ports-preview">

                            <span style="font-size:11px;color:#22c55e">● ${s.module} instalado</span>

                          </div>

                          <button class="btn-remove-module" data-slot="${idx}" title="Retirar tarjeta">✕ Quitar</button>

                        ` : `

                          <select class="slot-quick-insert-select" data-slot="${idx}">

                            <option value="">+ Insertar Tarjeta...</option>

                            ${compatibleModules.map(mod => `<option value="${mod.key}">${mod.name}</option>`).join('')}

                          </select>

                        `}

                      </div>

                    </div>

                  `).join('')}

                </div>

              </div>

            </div>

          </div>

        </div>

      `;

    }

    // =========================================================================

    // FACEPLATE 5: PC DE ESCRITORIO (ATX Motherboard I/O Shield + PCIe)

    // =========================================================================

    else if (isPC) {

      chassisHtml = `

        <div class="cisco-chassis-bezel" style="background:#181818;border-color:#383838">

          <div class="chassis-main-face" style="background:#121212">

            <div class="chassis-telemetry-row">

              <div class="cisco-badge-group">

                <span class="cisco-text-emblem" style="color:#ea7600">ATX PC</span>

                <span class="cisco-chassis-model">${node.name} (Torre de Escritorio / Workstation)</span>

              </div>

              <div class="chassis-leds-bar">

                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">POWER</span>

                </div>

                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}">

                  <span class="hw-led-dot"></span><span class="hw-led-tag">HDD</span>

                </div>

              </div>

            </div>

            <div class="chassis-middle-section">

              <div class="builtin-ports-cluster" style="flex:1">

                <span class="section-title-engraved">PANEL TRASERO I/O INTEGRADO</span>

                <div class="rj45-matrix">

                  ${builtinPorts.map(p => `

                    <div class="rj45-jack" title="${p}">

                      <div class="jack-pin-lines"></div>

                      <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>

                      <span class="port-jack-label">${p.replace('FastEthernet', 'FE').replace('GigabitEthernet', 'GE')}</span>

                    </div>

                  `).join('')}

                  <div class="rj45-jack" style="background:#1e293b;border-color:#475569" title="Audio Jack Out"><span class="port-jack-label" style="color:#22c55e">AUDIO</span></div>

                  <div class="rj45-jack" style="background:#1e293b;border-color:#475569" title="USB 3.0"><span class="port-jack-label" style="color:#38bdf8">USB3</span></div>

                </div>

              </div>

              <div class="modular-slots-cluster" style="flex:1">

                <span class="section-title-engraved">RANURAS DE EXPANSIÓN PCIe</span>

                <div class="slots-horizontal-row">

                  ${node.slots.map((s, idx) => `

                    <div class="hw-slot-bay ${s.module && s.module !== 'COVER-PLATE' ? 'installed' : 'empty'}">

                      <div class="slot-header-tag">

                        <span class="slot-name-lbl">${s.name}</span>

                        <span class="mod-key-badge">${s.module || '[ Ranura Libre ]'}</span>

                      </div>

                      <div class="slot-module-body">

                        ${s.module && s.module !== 'COVER-PLATE' ? `

                          <div class="slot-ports-preview">

                            <span style="font-size:11px;color:#22c55e">● ${s.module} Activo</span>

                          </div>

                          <button class="btn-remove-module" data-slot="${idx}" title="Retirar tarjeta">✕ Quitar</button>

                        ` : `

                          <select class="slot-quick-insert-select" data-slot="${idx}">

                            <option value="">+ Insertar Tarjeta PCIe...</option>

                            ${compatibleModules.map(mod => `<option value="${mod.key}">${mod.name}</option>`).join('')}

                          </select>

                        `}

                      </div>

                    </div>

                  `).join('')}

                </div>

              </div>

            </div>

          </div>

        </div>

      `;

    }

    // =========================================================================
    // FACEPLATE 6: SWITCH CISCO (Catalyst 2960 / 3560 con 24 Puertos + Bahías SFP)
    // =========================================================================
    else if (isSwitch) {
      // Opción 1: Matriz Frontal Dinámica Auto-Generada por Inspección de node.interfaces
      const naturalSort = (arr) => arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

      const swAccessPorts = [];
      const swUplinkPorts = [];
      const swSerialPorts = [];
      const swOtherPorts = [];

      ports.forEach(pName => {
        const lower = pName.toLowerCase();
        if (lower.startsWith('fastethernet') || lower.startsWith('fa') || lower.startsWith('ethernet') || lower.startsWith('eth')) {
          swAccessPorts.push(pName);
        } else if (lower.startsWith('gigabitethernet') || lower.startsWith('gi') || lower.includes('sfp') || lower.includes('tengigabit')) {
          swUplinkPorts.push(pName);
        } else if (lower.startsWith('serial') || lower.startsWith('se')) {
          swSerialPorts.push(pName);
        } else {
          swOtherPorts.push(pName);
        }
      });

      // If switch only has Gigabit ports (e.g. Catalyst 3650-24TD MultiGig) with >= 12 Gi ports:
      if (swAccessPorts.length === 0 && swUplinkPorts.length >= 12) {
        const uplinksCut = (swUplinkPorts.length > 24) ? 24 : (swUplinkPorts.length - 2);
        const mainGi = swUplinkPorts.splice(0, Math.max(1, uplinksCut));
        swAccessPorts.push(...mainGi);
      }

      naturalSort(swAccessPorts);
      naturalSort(swUplinkPorts);
      naturalSort(swSerialPorts);
      naturalSort(swOtherPorts);

      const accessCols = Math.max(6, Math.min(24, Math.ceil(swAccessPorts.length / 2)));

      chassisHtml = `
        <div class="cisco-chassis-bezel">
          <div class="rack-ear left"><div class="rack-screw"></div><div class="rack-screw"></div></div>
          <div class="chassis-main-face">
            <div class="chassis-telemetry-row">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem">CISCO CATALYST</span>
                <span class="cisco-chassis-model">${node.modelName || node.name} (${swAccessPorts.length} Puertos Acceso + ${swUplinkPorts.length} SFP Uplink)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">SYST</span>
                </div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">STAT</span>
                </div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">SPEED</span>
                </div>
              </div>
            </div>

            <div class="chassis-middle-section" style="display:flex;gap:14px">
              <div class="builtin-ports-cluster" style="flex:2.2">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
                  <span class="section-title-engraved">MATRIZ DE ${swAccessPorts.length} PUERTOS ETHERNET (2 FILAS)</span>
                  <button style="background:#242424;border:1px solid #475569;color:#94a3b8;font-size:9.5px;padding:1px 6px;border-radius:2px">MODE</button>
                </div>
                <div class="rj45-matrix" style="display:grid;grid-template-columns:repeat(${accessCols}, 1fr);gap:4px">
                  ${swAccessPorts.map(p => {
        const ifc = node.interfaces[p];
        const isConn = Boolean(ifc && ifc.connectedTo);
        const isUp = Boolean(isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo);
        const shortName = p.replace('FastEthernet0/', '').replace('GigabitEthernet0/', 'G').replace('Ethernet0/', 'E');
        const peerName = isConn ? (this.engine.nodes.get(ifc.connectedTo.nodeId)?.name || 'Remoto') : '';
        const peerPort = isConn ? ifc.connectedTo.portName : '';
        const title = `${p} | ${isConn ? `Conectado a ${peerName} (${peerPort})` : 'Libre (Sin cable)'}`;
        return `
                      <div class="rj45-jack ${isConn ? 'connected' : ''}" style="padding:2px 0;text-align:center;border-color:${isConn ? '#0284c7' : '#475569'}" title="${title}">
                        <div class="jack-pin-lines" style="margin:1px auto"></div>
                        <span class="port-jack-led ${isUp ? 'led-green' : (isConn ? 'led-orange' : 'led-dark')}" style="margin:1px auto"></span>
                        <span class="port-jack-label" style="font-size:8px;color:${isConn ? '#38bdf8' : '#94a3b8'}">${shortName}</span>
                      </div>
                    `;
      }).join('')}
                </div>
              </div>

              <div class="modular-slots-cluster" style="flex:1">
                <span class="section-title-engraved">BAHÍAS SFP UPLINK GIGABIT (${swUplinkPorts.length})</span>
                ${swUplinkPorts.length > 0 ? `
                  <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px">
                    ${swUplinkPorts.map(g => {
        const ifc = node.interfaces[g];
        const isConn = Boolean(ifc && ifc.connectedTo);
        const isUp = Boolean(isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo);
        const shortName = g.replace('GigabitEthernet0/', 'Gi').replace('TenGigabitEthernet0/', 'Te').replace('GigabitEthernet', 'Gi');
        const peerName = isConn ? (this.engine.nodes.get(ifc.connectedTo.nodeId)?.name || 'Remoto') : '';
        const peerPort = isConn ? ifc.connectedTo.portName : '';
        const title = `Transceptor SFP ${g} | ${isConn ? `Conectado a ${peerName} (${peerPort})` : 'Libre'}`;
        return `
                        <div class="sfp-cage-slot ${isConn ? 'connected' : ''}" title="${title}">
                          <span class="port-jack-led ${isUp ? 'led-green' : (isConn ? 'led-orange' : 'led-dark')}" style="position:absolute;top:2px;right:3px;width:4px;height:4px"></span>
                          <span class="sfp-optical-lens"></span>
                          <span style="font-size:7.5px;color:${isConn ? '#38bdf8' : '#94a3b8'};font-family:monospace;margin-top:2px">${shortName}</span>
                        </div>
                      `;
      }).join('')}
                  </div>
                ` : ''}

                <div class="slots-horizontal-row">
                  ${node.slots.map((s, idx) => `
                    <div class="hw-slot-bay ${s.module && s.module !== 'COVER-PLATE' ? 'installed' : 'empty'}">
                      <div class="slot-header-tag">
                        <span class="slot-name-lbl">${s.name}</span>
                        <span class="mod-key-badge">${s.module || '[ Vacía ]'}</span>
                      </div>
                      <div class="slot-module-body">
                        ${s.module && s.module !== 'COVER-PLATE' ? `
                          <span style="font-size:10px;color:#22c55e">● SFP Activo</span>
                          <button class="btn-remove-module" data-slot="${idx}">✕ Quitar</button>
                        ` : `
                          <select class="slot-quick-insert-select" data-slot="${idx}">
                            <option value="">+ Módulo SFP...</option>
                            ${compatibleModules.map(mod => `<option value="${mod.key}">${mod.name}</option>`).join('')}
                          </select>
                        `}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
          <div class="rack-ear right"><div class="rack-screw"></div><div class="rack-screw"></div></div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.1: INDUSTRIAL DIN-RAIL SWITCH (Cisco IE-2000)
    // =========================================================================
    else if (isIndustrialSwitch) {
      const naturalSort = (arr) => arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
      const fePorts = ports.filter(p => p.toLowerCase().startsWith('fastethernet') || p.toLowerCase().startsWith('fa'));
      const gePorts = ports.filter(p => p.toLowerCase().startsWith('gigabitethernet') || p.toLowerCase().startsWith('gi'));
      naturalSort(fePorts);
      naturalSort(gePorts);
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#131822;border:2px solid #334155;border-radius:6px;max-width:700px;margin:0 auto">
          <div class="chassis-main-face" style="background:#10151f;padding:12px">
            <div class="chassis-telemetry-row" style="margin-bottom:10px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#22c55e">CISCO INDUSTRIAL ETHERNET</span>
                <span class="cisco-chassis-model">${node.modelName || 'IE-2000 Series'} (Montaje DIN-Rail Industrial)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR1</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR2</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">SYS</span></div>
                <div class="hw-led-indicator led-pwr-off"><span class="hw-led-dot"></span><span class="hw-led-tag">ALM</span></div>
              </div>
            </div>

            <div style="display:flex;gap:14px;background:#0b0f17;padding:12px;border-radius:4px;border:1px solid #1e293b">
              <!-- Dual DC Power Terminal Block -->
              <div style="width:110px;background:#182232;border:1px solid #334155;border-radius:3px;padding:6px;text-align:center">
                <span style="font-size:9.5px;font-weight:700;color:#22c55e;display:block;margin-bottom:4px">DC POWER 24V</span>
                <div style="display:flex;justify-content:center;gap:4px">
                  <div style="width:12px;height:12px;background:#22c55e;border-radius:2px" title="PWR1 +"></div>
                  <div style="width:12px;height:12px;background:#334155;border-radius:2px" title="PWR1 -"></div>
                  <div style="width:12px;height:12px;background:#22c55e;border-radius:2px" title="PWR2 +"></div>
                  <div style="width:12px;height:12px;background:#334155;border-radius:2px" title="PWR2 -"></div>
                </div>
                <span style="font-size:8.5px;color:#94a3b8;margin-top:4px;display:block">Redundant Terminal</span>
              </div>

              <!-- 8 10/100 FastEthernet Ports -->
              <div style="flex:1">
                <span style="font-size:10px;font-weight:700;color:#38bdf8;display:block;margin-bottom:4px">PUERTOS DOWNLINK 10/100 BASE-TX (FE1 - FE8)</span>
                <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:6px">
                  ${fePorts.map(p => {
        const ifc = node.interfaces[p];
        const isUp = isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo;
        return `
                      <div class="rj45-jack" title="${p}" style="height:36px">
                        <div class="jack-pin-lines"></div>
                        <span class="port-jack-led ${isUp ? 'led-green' : 'led-dark'}"></span>
                        <span class="port-jack-label">${p.replace('FastEthernet0/', 'FE')}</span>
                      </div>
                    `;
      }).join('')}
                </div>
              </div>

              <!-- 2 SFP Uplink Combo Ports -->
              <div style="width:130px;border-left:1px solid #1e293b;padding-left:10px">
                <span style="font-size:10px;font-weight:700;color:#ea7600;display:block;margin-bottom:4px">UPLINK SFP (GE1-2)</span>
                <div style="display:flex;gap:6px">
                  ${gePorts.map(p => {
        const ifc = node.interfaces[p];
        const isUp = isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo;
        return `
                      <div class="rj45-jack" title="${p}" style="border-color:#ea7600;height:36px">
                        <span class="port-jack-led ${isUp ? 'led-green' : 'led-dark'}"></span>
                        <span class="port-jack-label">${p.replace('GigabitEthernet0/', 'GE')}</span>
                      </div>
                    `;
      }).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.2: PACKET SNIFFER ANALYZER (Sniffer-PT)
    // =========================================================================
    else if (isSniffer) {
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#0f172a;border:2px solid #0284c7;border-radius:6px">
          <div class="chassis-main-face" style="background:#070d18;padding:14px">
            <div class="chassis-telemetry-row" style="margin-bottom:12px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#38bdf8">CISCO PACKET SNIFFER-PT</span>
                <span class="cisco-chassis-model">Analizador de Protocolos & Tráfico de Red L2/L3/L4</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">CAP</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PROMISC</span></div>
              </div>
            </div>

            <div style="display:flex;gap:16px;background:#020617;padding:12px;border-radius:4px;border:1px solid #1e293b">
              <!-- LCD Packet Counter Screen -->
              <div style="flex:1;background:#051424;border:1px solid #0284c7;border-radius:3px;padding:8px 12px;font-family:monospace">
                <div style="font-size:10px;color:#38bdf8;font-weight:700;margin-bottom:4px">SNIFFER REAL-TIME TELEMETRY</div>
                <div style="font-size:13px;color:#4ade80;font-weight:800;letter-spacing:1px">TRAMAS: 004,821 | BUF: 18% | FILTRO: ALL</div>
                <div style="font-size:9.5px;color:#94a3b8;margin-top:4px">Modo Promiscuo Activo en ambos puertos de captura.</div>
              </div>

              <!-- Dual Capture Tap Jacks -->
              <div style="display:flex;gap:10px">
                <div class="rj45-jack" title="Port 0 (Tap A)" style="border-color:#38bdf8;width:55px;height:42px">
                  <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                  <span class="port-jack-label" style="color:#38bdf8;font-weight:700">PORT 0</span>
                </div>
                <div class="rj45-jack" title="Port 1 (Tap B)" style="border-color:#38bdf8;width:55px;height:42px">
                  <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                  <span class="port-jack-label" style="color:#38bdf8;font-weight:700">PORT 1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.3: VOIP ATA (SPA112) & ANALOG PHONE
    // =========================================================================
    else if (isVoIPAdapter) {
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#1e293b;border:1px solid #475569;border-radius:6px;max-width:620px;margin:0 auto">
          <div class="chassis-main-face" style="background:#131d2b;padding:14px">
            <div class="chassis-telemetry-row" style="margin-bottom:12px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#38bdf8">CISCO VOICE ADAPTER</span>
                <span class="cisco-chassis-model">${node.modelName || node.name} (Telefonía IP & SIP)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">INTERNET</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PHONE 1</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PHONE 2</span></div>
              </div>
            </div>

            <div style="display:flex;justify-content:center;gap:18px;background:#0a101d;padding:12px;border-radius:4px;border:1px solid #1e293b">
              <div class="rj45-jack" title="Internet WAN Ethernet" style="border-color:#0284c7;width:55px;height:42px">
                <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                <span class="port-jack-label" style="color:#38bdf8">INTERNET</span>
              </div>
              <div class="rj45-jack" title="Línea Telefónica FXS 1" style="border-color:#22c55e;width:55px;height:42px">
                <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                <span class="port-jack-label" style="color:#22c55e">PHONE 1</span>
              </div>
              <div class="rj45-jack" title="Línea Telefónica FXS 2" style="border-color:#22c55e;width:55px;height:42px">
                <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                <span class="port-jack-label" style="color:#22c55e">PHONE 2</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.4: IOT MICROCONTROLLER (MCU-PT & SBC-PT)
    // =========================================================================
    else if (isIoTMicrocontroller) {
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#0c1929;border:2px solid #0284c7;border-radius:8px;max-width:680px;margin:0 auto">
          <div class="chassis-main-face" style="background:#091524;padding:14px">
            <div class="chassis-telemetry-row" style="margin-bottom:12px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#38bdf8">CISCO MCU-PT</span>
                <span class="cisco-chassis-model">Placa de Prototipado IoT MicroPython / C++</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">D13</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">LINK</span></div>
              </div>
            </div>

            <!-- Header pins preview on PCB -->
            <div style="background:#040d1a;padding:10px 14px;border-radius:4px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center">
              <div style="display:flex;gap:4px">
                ${['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'].map(p => `
                  <div style="width:14px;height:14px;background:#1e293b;border:1px solid #38bdf8;border-radius:50%" title="${p}"></div>
                `).join('')}
              </div>
              <div style="font-size:10px;font-weight:700;color:#ea7600">ATMEGA / ARM SoC CPT-2026</div>
              <div style="display:flex;gap:4px">
                ${['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map(p => `
                  <div style="width:14px;height:14px;background:#1e293b;border:1px solid #f59e0b;border-radius:50%" title="${p}"></div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.5: IOT SMART DEVICES (Sensors & Actuators)
    // =========================================================================
    else if (isIoT) {
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#131d2b;border:1px solid #334155;border-radius:6px;max-width:620px;margin:0 auto">
          <div class="chassis-main-face" style="background:#0f172a;padding:14px">
            <div class="chassis-telemetry-row" style="margin-bottom:12px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#ea7600">CISCO SMART IOT</span>
                <span class="cisco-chassis-model">${node.modelName || node.name} (Dispositivo Inteligente)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">STATUS</span></div>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;background:#080d16;padding:12px 16px;border-radius:4px;border:1px solid #1e293b">
              <div style="display:flex;align-items:center;gap:10px">
                <div class="rj45-jack" title="Terminal IoT Custom / Ethernet" style="border-color:#ea7600;width:55px;height:42px">
                  <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                  <span class="port-jack-label" style="color:#ea7600">IoT-PORT</span>
                </div>
                <div>
                  <span style="font-size:11px;font-weight:700;color:#f8fafc;display:block">Terminal de Conexión IoT</span>
                  <span style="font-size:10px;color:#94a3b8">Protocolo IoT Custom / FastEthernet</span>
                </div>
              </div>
              <div style="text-align:right">
                <span style="font-size:10px;color:#94a3b8;display:block">Estado Físico:</span>
                <strong style="font-size:12px;color:#22c55e">ENLACE ACTIVO (OK)</strong>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // FACEPLATE 7.6: CELL TOWER & CENTRAL OFFICE
    // =========================================================================
    else if (isCellular) {
      chassisHtml = `
        <div class="cisco-chassis-bezel" style="background:#131822;border:2px solid #0284c7;border-radius:6px;max-width:700px;margin:0 auto">
          <div class="chassis-main-face" style="background:#0e141f;padding:14px">
            <div class="chassis-telemetry-row" style="margin-bottom:12px">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem" style="color:#38bdf8">TELCO TELECOM SERVER</span>
                <span class="cisco-chassis-model">${node.modelName || node.name} (Torre Celular / Central Office)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">CARRIER</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">OPTIC</span></div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}"><span class="hw-led-dot"></span><span class="hw-led-tag">RF</span></div>
              </div>
            </div>

            <div style="display:flex;justify-content:center;gap:16px;background:#080d16;padding:12px;border-radius:4px;border:1px solid #1e293b">
              <div class="rj45-jack" title="Fibra Óptica Backhaul" style="border-color:#38bdf8;width:60px;height:42px">
                <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                <span class="port-jack-label" style="color:#38bdf8">OPTIC-GE</span>
              </div>
              <div class="rj45-jack" title="Coaxial RF Array" style="border-color:#ea7600;width:60px;height:42px">
                <span class="port-jack-led ${isPowerOn ? 'led-green' : 'led-dark'}"></span>
                <span class="port-jack-label" style="color:#ea7600">RF-FEED</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================

    // FACEPLATE 7: ROUTER CISCO (Modular ISR 2911 / 4331 con Ranuras EHWIC)

    // =========================================================================

    else {
      // Opción 1: Matriz Frontal Dinámica Auto-Generada por Inspección de node.interfaces para Routers Cisco ISR
      const naturalSort = (arr) => arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

      const rLanPorts = [];
      const rSerialPorts = [];
      const rSfpPorts = [];
      const rOtherPorts = [];

      ports.forEach(pName => {
        const lower = pName.toLowerCase();
        if (lower.startsWith('serial') || lower.startsWith('se')) {
          rSerialPorts.push(pName);
        } else if (lower.includes('sfp') || lower.includes('fiber') || lower.includes('tengigabit')) {
          rSfpPorts.push(pName);
        } else if (lower.startsWith('gigabitethernet') || lower.startsWith('gi') || lower.startsWith('fastethernet') || lower.startsWith('fa') || lower.startsWith('ethernet') || lower.startsWith('eth')) {
          rLanPorts.push(pName);
        } else {
          rOtherPorts.push(pName);
        }
      });

      naturalSort(rLanPorts);
      naturalSort(rSerialPorts);
      naturalSort(rSfpPorts);
      naturalSort(rOtherPorts);

      chassisHtml = `
        <div class="cisco-chassis-bezel">
          <div class="rack-ear left"><div class="rack-screw"></div><div class="rack-screw"></div></div>
          <div class="chassis-main-face">
            <div class="chassis-telemetry-row">
              <div class="cisco-badge-group">
                <span class="cisco-text-emblem">CISCO ISR</span>
                <span class="cisco-chassis-model">${node.modelName || node.name} (Enrutador Modular de Servicios Integrados)</span>
              </div>
              <div class="chassis-leds-bar">
                <div class="hw-led-indicator ${isPowerOn ? 'led-pwr-on' : 'led-pwr-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">PWR</span>
                </div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-sys-on' : 'led-sys-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">SYS</span>
                </div>
                <div class="hw-led-indicator ${isPowerOn ? 'led-act-on' : 'led-act-off'}">
                  <span class="hw-led-dot"></span><span class="hw-led-tag">ACT</span>
                </div>
              </div>
            </div>

            <div class="chassis-middle-section">
              <div class="builtin-ports-cluster">
                <span class="section-title-engraved">PUERTOS ONBOARD LAN (CONSOLE, AUX & GIGABIT)</span>
                <div class="rj45-matrix" style="display:flex;gap:8px;flex-wrap:wrap">
                  <div class="rj45-jack" title="Puerto de Consola RJ-45 (Celeste Cisco)" style="border-color:#0284c7;background:#0c4a6e">
                    <span class="port-jack-label" style="color:#38bdf8;font-weight:bold">CONSOLE</span>
                  </div>
                  <div class="rj45-jack" title="Puerto Auxiliar RJ-45 (AUX)" style="border-color:#475569;background:#1e293b">
                    <span class="port-jack-label" style="color:#94a3b8">AUX</span>
                  </div>
                  ${rLanPorts.map(p => {
        const ifc = node.interfaces[p];
        const isConn = Boolean(ifc && ifc.connectedTo);
        const isUp = Boolean(isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo);
        const shortName = p.replace('GigabitEthernet', 'GE').replace('FastEthernet', 'FE').replace('Ethernet', 'Eth');
        const peerName = isConn ? (this.engine.nodes.get(ifc.connectedTo.nodeId)?.name || 'Remoto') : '';
        const peerPort = isConn ? ifc.connectedTo.portName : '';
        const title = `${p} | ${isConn ? `Conectado a ${peerName} (${peerPort})` : 'Libre (Sin cable)'}`;
        return `
                      <div class="rj45-jack ${isConn ? 'connected' : ''}" title="${title}" style="border-color:${isConn ? '#0284c7' : '#475569'}">
                        <div class="jack-pin-lines"></div>
                        <span class="port-jack-led ${isUp ? 'led-green' : (isConn ? 'led-orange' : 'led-dark')}"></span>
                        <span class="port-jack-label" style="color:${isConn ? '#38bdf8' : '#94a3b8'}">${shortName}</span>
                      </div>
                    `;
      }).join('')}
                </div>

                ${rSerialPorts.length > 0 ? `
                  <div style="margin-top:10px;padding-top:8px;border-top:1px solid #1e293b">
                    <span class="section-title-engraved" style="color:#ea7600">PUERTOS WAN SERIALES (SMART SERIAL WIC/HWIC)</span>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
                      ${rSerialPorts.map(s => {
        const ifc = node.interfaces[s];
        const isConn = Boolean(ifc && ifc.connectedTo);
        const isUp = Boolean(isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo);
        const shortName = s.replace('Serial', 'Se');
        const peerName = isConn ? (this.engine.nodes.get(ifc.connectedTo.nodeId)?.name || 'Remoto') : '';
        const peerPort = isConn ? ifc.connectedTo.portName : '';
        const title = `Puerto Serial WAN ${s} | ${isConn ? `Enlace WAN con ${peerName} (${peerPort})` : 'Libre (Sin cable serial)'}`;
        return `
                          <div class="serial-jack-faceplate ${isConn ? 'connected' : ''}" style="border-color:${isConn ? '#0284c7' : '#475569'}" title="${title}">
                            <span class="port-jack-led ${isUp ? 'led-green' : (isConn ? 'led-orange' : 'led-dark')}" style="width:4px;height:4px"></span>
                            <div style="display:flex;gap:2px">
                              <span style="width:2px;height:8px;background:${isConn ? '#38bdf8' : '#64748b'};border-radius:1px"></span>
                              <span style="width:2px;height:8px;background:${isConn ? '#38bdf8' : '#64748b'};border-radius:1px"></span>
                              <span style="width:2px;height:8px;background:${isConn ? '#38bdf8' : '#64748b'};border-radius:1px"></span>
                            </div>
                            <span style="font-size:8.5px;font-family:monospace;font-weight:700;color:${isConn ? '#38bdf8' : '#cbd5e1'}">${shortName}</span>
                          </div>
                        `;
      }).join('')}
                    </div>
                  </div>
                ` : ''}

                ${rSfpPorts.length > 0 ? `
                  <div style="margin-top:10px;padding-top:8px;border-top:1px solid #1e293b">
                    <span class="section-title-engraved" style="color:#38bdf8">PUERTOS SFP FIBRA GIGABIT</span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                      ${rSfpPorts.map(g => {
        const ifc = node.interfaces[g];
        const isConn = Boolean(ifc && ifc.connectedTo);
        const isUp = Boolean(isPowerOn && ifc && ifc.status === 'UP' && ifc.connectedTo);
        const shortName = g.replace('GigabitEthernet', 'Gi');
        return `
                          <div class="sfp-cage-slot ${isConn ? 'connected' : ''}" title="${g}">
                            <span class="port-jack-led ${isUp ? 'led-green' : 'led-dark'}" style="position:absolute;top:2px;right:2px;width:3px;height:3px"></span>
                            <span class="sfp-optical-lens"></span>
                            <span style="font-size:7.5px;color:#94a3b8;font-family:monospace">${shortName}</span>
                          </div>
                        `;
      }).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>

              <div class="modular-slots-cluster">
                <span class="section-title-engraved">RANURAS MODULARES DE EXPANSIÓN EHWIC</span>
                <div class="slots-horizontal-row">
                  ${node.slots.map((s, idx) => `
                    <div class="hw-slot-bay ${s.module && s.module !== 'COVER-PLATE' ? 'installed' : 'empty'}">
                      <div class="slot-header-tag">
                        <span class="slot-name-lbl">${s.name}</span>
                        <span class="mod-key-badge">${s.module || '[ Ranura Libre ]'}</span>
                      </div>
                      <div class="slot-module-body">
                        ${s.module && s.module !== 'COVER-PLATE' ? `
                          <span style="font-size:11px;color:#22c55e">● Módulo ${s.module}</span>
                          <button class="btn-remove-module" data-slot="${idx}">✕ Quitar</button>
                        ` : `
                          <select class="slot-quick-insert-select" data-slot="${idx}">
                            <option value="">+ Módulo WAN...</option>
                            ${compatibleModules.map(mod => `<option value="${mod.key}">${mod.name}</option>`).join('')}
                          </select>
                        `}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
          <div class="rack-ear right"><div class="rack-screw"></div><div class="rack-screw"></div></div>
        </div>
      `;
    }



    faceplate.innerHTML = chassisHtml;



    // 2. MODULES CATALOG (Filtered strictly per device type)

    if (modulesContainer) {

      const typeLabel = isLaptop ? 'Laptop' : (isPC ? 'PC' : (isSwitch ? 'Switch' : (isServer ? 'Servidor' : (isIPPhone ? 'Teléfono IP' : (isCoaxialModem ? 'Módem Coaxial' : 'Router')))));

      modulesContainer.innerHTML = `

        <div class="modules-catalog-header" style="background:#181818;border-color:#383838;padding:10px 12px;border-radius:4px;display:flex;align-items:center;justify-content:space-between">

          <div style="display:flex;align-items:center;gap:8px">

            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ea7600" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>

            <div>

              <h4 style="margin:0;font-size:12px;color:#f1f5f9;font-weight:700">Catálogo de Módulos para ${node.name} (${typeLabel})</h4>

              <span style="font-size:10.5px;color:#94a3b8">Hardware específico certificado. Se requiere Power OFF para inserción/extracción.</span>

            </div>

          </div>

          <span class="power-status-pill ${isPowerOn ? 'status-danger' : 'status-success'}" style="font-size:10.5px;padding:3px 10px;border-radius:12px;font-weight:700;background:${isPowerOn ? '#401818' : '#143820'};border:1px solid ${isPowerOn ? '#ef4444' : '#22c55e'};color:${isPowerOn ? '#f87171' : '#4ade80'}">

            ${isPowerOn ? 'Power ON (Apaga el equipo para insertar módulos)' : 'Power OFF (Listo para instalar módulos)'}

          </span>

        </div>



        <div class="modules-catalog-cards" style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fill, minmax(260px, 1fr));gap:10px">

          ${compatibleModules.length === 0 ? `

            <div style="padding:16px;text-align:center;color:#94a3b8;font-size:11.5px;background:#1a1a1a;border-radius:4px;grid-column:1/-1">

              Este dispositivo cuenta con arquitectura de hardware integrado fija sin ranuras modulares adicionales.

            </div>

          ` : compatibleModules.map(mod => `

            <div class="module-spec-card" style="background:#1f1f1f;border:1px solid #383838;padding:10px;border-radius:4px">

              <div class="mod-card-top" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">

                <span class="mod-card-badge" style="background:${mod.color}22;color:${mod.color};border:1px solid ${mod.color}44;padding:2px 6px;border-radius:3px;font-size:9.5px;font-weight:700">${mod.badge}</span>

                <strong class="mod-card-title" style="font-size:11.5px;color:#f1f5f9">${mod.name}</strong>

              </div>

              <p class="mod-card-desc" style="font-size:10.5px;color:#94a3b8;line-height:1.4;margin:4px 0">${mod.description}</p>

              <div class="mod-card-footer" style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">

                <span class="mod-ports-count" style="font-size:10px;color:#cbd5e1">Puertos: <code>${mod.ports.join(', ') || 'Tapa'}</code></span>

                <button class="btn-install-mod-action" data-mod="${mod.key}" ${isPowerOn ? 'disabled style="opacity:0.5;cursor:not-allowed;background:#383838;color:#888;padding:4px 10px;border-radius:3px;border:none;font-size:10.5px"' : 'style="background:#ea7600;color:#fff;padding:4px 10px;border-radius:3px;border:none;font-weight:700;cursor:pointer;font-size:10.5px"'}>

                  ⬇ Instalar en Ranura

                </button>

              </div>

            </div>

          `).join('')}

        </div>

      `;



      // Event listeners for "Quitar"

      faceplate.querySelectorAll('.btn-remove-module').forEach(btn => {

        btn.addEventListener('click', (e) => {

          e.stopPropagation();

          const slotIdx = Number(btn.dataset.slot);

          if (node.powerOn) {

            this._showToast('No se puede retirar un módulo con el equipo encendido. Apague el interruptor de energía primero (Power Switch: OFF).', 'warning');

            return;

          }

          const res = this.engine.removeModule(node.id, slotIdx);

          if (res.error) {

            this._showToast(res.error, 'danger');

          } else {

            this._showToast(res.message, 'success');

            this.renderHardwareFaceplate(node, faceplate, modulesContainer);

            this.updatePropertiesUI(node);

            this.updateOutlinerUI();

            this.canvasRenderer.render();

          }

        });

      });



      // Event listeners for quick insert select

      faceplate.querySelectorAll('.slot-quick-insert-select').forEach(sel => {

        sel.addEventListener('change', () => {

          const modKey = sel.value;

          if (!modKey) return;

          const slotIdx = Number(sel.dataset.slot);

          if (node.powerOn) {

            this._showToast('No se puede insertar un módulo con el equipo encendido. Apague el interruptor de energía primero (Power Switch: OFF).', 'warning');

            sel.value = '';

            return;

          }

          const res = this.engine.insertModule(node.id, slotIdx, modKey);

          if (res.error) {

            this._showToast(res.error, 'danger');

          } else {

            this._showToast(res.message, 'success');

            this.renderHardwareFaceplate(node, faceplate, modulesContainer);

            this.updatePropertiesUI(node);

            this.updateOutlinerUI();

            this.canvasRenderer.render();

          }

        });

      });



      // Event listeners for catalog install buttons

      modulesContainer.querySelectorAll('.btn-install-mod-action').forEach(btn => {

        btn.addEventListener('click', () => {

          const modKey = btn.dataset.mod;

          if (node.powerOn) {

            this._showToast('No se puede insertar un módulo con el equipo encendido. Apague el interruptor de energía primero (Power Switch: OFF).', 'warning');

            return;

          }

          const targetSlot = node.slots.findIndex(s => !s.module || s.module === 'COVER-PLATE');

          if (targetSlot === -1) {

            this._showToast(`Todas las ranuras de ${node.name} se encuentran ocupadas. Retira un módulo primero.`, 'warning');

            return;

          }

          const res = this.engine.insertModule(node.id, targetSlot, modKey);

          if (res.error) {

            this._showToast(res.error, 'danger');

          } else {

            this._showToast(res.message, 'success');

            this.renderHardwareFaceplate(node, faceplate, modulesContainer);

            this.updatePropertiesUI(node);

            this.updateOutlinerUI();

            this.canvasRenderer.render();

          }

        });

      });

    }

  }



  openDeviceDialog(node, initialTab = null) {
    if (!node) return;
    this.selectedNode = node;

    // Unified in-app multi-window Cisco Device Dialog (Web & Desktop)
    if (this.ciscoDeviceDialogManager) {
      return this.ciscoDeviceDialogManager.openWindow(node, initialTab);
    }
  }

  saveStateForUndo() {
    return this.saveUndoSnapshot();
  }

  saveUndoSnapshot() {

    try {

      const snap = ExportImportManager.exportToJSON(this.engine);

      this.undoStack.push(snap);

      if (this.undoStack.length > 30) this.undoStack.shift();

      this.redoStack = [];
      setTimeout(() => window.collaborationEngine?.pushLocalTopologyChange?.(), 40);

    } catch (e) {

      console.error(e);

    }

  }



  undo() {

    if (this.undoStack.length === 0) {

      this._showToast('No hay acciones para deshacer.', 'warning');

      return;

    }

    const current = ExportImportManager.exportToJSON(this.engine);

    this.redoStack.push(current);

    const prev = this.undoStack.pop();

    ExportImportManager.importFromJSON(this.engine, prev);

    this.selectedNode = null;

    this.canvasRenderer.selectedNodes.clear();

    this.updatePropertiesUI(null);

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();
    window.collaborationEngine?.pushLocalTopologyChange?.(true);

    this._showToast('↩ Acción deshecha.', 'info');

  }



  redo() {

    if (this.redoStack.length === 0) {

      this._showToast('No hay acciones para rehacer.', 'warning');

      return;

    }

    const current = ExportImportManager.exportToJSON(this.engine);

    this.undoStack.push(current);

    const next = this.redoStack.pop();

    ExportImportManager.importFromJSON(this.engine, next);

    this.selectedNode = null;

    this.canvasRenderer.selectedNodes.clear();

    this.updatePropertiesUI(null);

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();
    window.collaborationEngine?.pushLocalTopologyChange?.(true);

    this._showToast('↪ Acción rehecha.', 'info');

  }



  // TOP MENU BAR DROPDOWN HANDLERS

  initTopMenuBar() {

    document.getElementById('menu-new')?.addEventListener('click', async (e) => {

      e?.preventDefault();

      if (await window.jaspeModal.confirm('¿Crear nueva topología en blanco? Se perderán los cambios no guardados.', 'Nueva Topología', true)) {

        this.saveUndoSnapshot();

        this.engine.nodes.clear();

        this.engine.links = [];

        this.engine.packetQueue = [];

        this.engine.packetHistory = [];

        if (this.engine.notes) this.engine.notes = [];

        this.selectedNode = null;

        this.canvasRenderer.selectedNodes.clear();

        this.updatePropertiesUI(null);

        this.updateOutlinerUI();

        this.updateSceneStats();

        this.updateDiagnosticsUI();

        this.updatePacketInspectorUI();

        this._showToast('📄 Nueva topología creada en blanco.', 'info');

      }

    });



    document.getElementById('menu-open')?.addEventListener('click', (e) => {

      e?.preventDefault();

      document.getElementById('modal-open-topology')?.classList.remove('hidden');

    });



    document.getElementById('menu-save')?.addEventListener('click', (e) => {
      e?.preventDefault();
      if (typeof ExportImportManager !== 'undefined' && typeof ExportImportManager.openSaveExportModal === 'function') {
        ExportImportManager.openSaveExportModal(this.engine);
      } else {
        const json = ExportImportManager.exportToJSON(this.engine);
        ExportImportManager.downloadFile('topologia-jaspe.json', json, 'application/json');
        this._showToast('💾 Topología descargada como archivo JSON.', 'success');
      }
    });



    document.getElementById('menu-export-json')?.addEventListener('click', (e) => {

      e?.preventDefault();

      const modal = document.getElementById('modal-export');

      modal?.classList.remove('hidden');

      this.currentExportTab = 'json';

      document.querySelectorAll('#modal-export .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.export === 'json'));

      document.getElementById('export-code-text').value = ExportImportManager.exportToJSON(this.engine);

    });



    document.getElementById('menu-export-svg')?.addEventListener('click', (e) => {

      e?.preventDefault();

      const modal = document.getElementById('modal-export');

      modal?.classList.remove('hidden');

      this.currentExportTab = 'svg';

      document.querySelectorAll('#modal-export .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.export === 'svg'));

      document.getElementById('export-code-text').value = ExportImportManager.exportToSVG(this.engine);

    });



    document.getElementById('menu-export-ios')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.openCiscoProvisioningModal();
    });



    document.getElementById('menu-undo')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.undo();

    });



    document.getElementById('menu-redo')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.redo();

    });



    document.getElementById('menu-select-all')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.canvasRenderer.selectedNodes.clear();

      this.engine.nodes.forEach(n => this.canvasRenderer.selectedNodes.add(n.id));

      this.updateOutlinerUI();

      this.canvasRenderer.render();

      this._showToast(`⬛ ${this.engine.nodes.size} nodos seleccionados.`, 'info');

    });



    document.getElementById('menu-copy')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.copySelectedNodes();

    });



    document.getElementById('menu-paste')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.pasteNodes();

    });



    document.getElementById('menu-duplicate')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.duplicateSelectedNodes();

    });



    document.getElementById('menu-delete')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.deleteSelectedNodes();

    });



    document.getElementById('menu-clear')?.addEventListener('click', async (e) => {

      e?.preventDefault();

      if (await window.jaspeModal.confirm('¿Limpiar todos los elementos de la escena?', 'Limpiar Escena', true)) {

        this.saveUndoSnapshot();

        this.engine.nodes.clear();

        this.engine.links = [];

        this.engine.packetQueue = [];

        if (this.engine.notes) this.engine.notes = [];

        this.selectedNode = null;

        this.canvasRenderer.selectedNodes.clear();

        this.updatePropertiesUI(null);

        this.updateOutlinerUI();

        this.updateSceneStats();

        this.updateDiagnosticsUI();

        this._showToast('🗑 Escena limpiada por completo.', 'info');

      }

    });



    document.getElementById('menu-pref')?.addEventListener('click', (e) => {
      e?.preventDefault();
      const modalPref = document.getElementById('modal-pref');
      if (modalPref) {
        this.restoreModal(modalPref);
        modalPref.classList.remove('hidden');
        modalPref.style.display = 'flex';
        this.bringToFront(modalPref);
        this.populatePreferencesModal();
      } else if (window.authManager && window.authManager.showProgramSettingsModal) {
        window.authManager.showProgramSettingsModal();
      }
    });



    document.getElementById('menu-wireshark-opt')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openWiresharkModal();

    });



    document.getElementById('menu-diagnostics-opt')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openDrawerTab('diagnostics');

      document.getElementById('dock-bottom-drawer')?.classList.remove('drawer-collapsed');

    });



    document.getElementById('menu-zoom-in')?.addEventListener('click', (e) => {
      e?.preventDefault();
      const w = this.canvasRenderer.canvas.width;
      const h = this.canvasRenderer.canvas.height;
      const centerWorld = this.canvasRenderer.screenToWorld(w / 2, h / 2);
      this.canvasRenderer.zoom = Math.min(5.0, this.canvasRenderer.zoom * 1.2);
      const z = this.canvasRenderer.getEffectiveZoom();
      this.canvasRenderer.panX = (w / 2) - centerWorld.x * z;
      this.canvasRenderer.panY = (h / 2) - centerWorld.y * z;
      this.canvasRenderer._updateZoomHud();
      this.canvasRenderer.render();
    });

    document.getElementById('menu-zoom-out')?.addEventListener('click', (e) => {
      e?.preventDefault();
      const w = this.canvasRenderer.canvas.width;
      const h = this.canvasRenderer.canvas.height;
      const centerWorld = this.canvasRenderer.screenToWorld(w / 2, h / 2);
      this.canvasRenderer.zoom = Math.max(0.15, this.canvasRenderer.zoom * (1 / 1.2));
      const z = this.canvasRenderer.getEffectiveZoom();
      this.canvasRenderer.panX = (w / 2) - centerWorld.x * z;
      this.canvasRenderer.panY = (h / 2) - centerWorld.y * z;
      this.canvasRenderer._updateZoomHud();
      this.canvasRenderer.render();
    });



    document.getElementById('menu-zoom-out')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.canvasRenderer.zoom = Math.max(0.2, this.canvasRenderer.zoom * 0.8);

      this.canvasRenderer._updateZoomHud();

    });



    document.getElementById('menu-zoom-fit')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.canvasRenderer.zoomFit();

    });



    document.getElementById('menu-toggle-grid')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.canvasRenderer.showGrid = !this.canvasRenderer.showGrid;

      const chk = document.getElementById('pref-show-grid');

      if (chk) chk.checked = this.canvasRenderer.showGrid;

      this.canvasRenderer.render();

      this._showToast(`Cuadrícula 3D ${this.canvasRenderer.showGrid ? 'Activada' : 'Oculta'}.`, 'info');

    });



    document.getElementById('menu-help-guide')?.addEventListener('click', (e) => {

      e?.preventDefault();

      document.getElementById('modal-help-guide')?.classList.remove('hidden');

    });



    const shortcutsModal = document.getElementById('modal-help-shortcuts');

    document.getElementById('menu-help-shortcuts')?.addEventListener('click', (e) => {

      e?.preventDefault();

      shortcutsModal?.classList.remove('hidden');

    });

    document.getElementById('btn-close-shortcuts-modal')?.addEventListener('click', () => {

      shortcutsModal?.classList.add('hidden');

    });

    document.getElementById('btn-ok-shortcuts-modal')?.addEventListener('click', () => {

      shortcutsModal?.classList.add('hidden');

    });



    document.getElementById('menu-about')?.addEventListener('click', (e) => {

      e?.preventDefault();

      document.getElementById('modal-about')?.classList.remove('hidden');

    });



    // Guided Labs & Subnet Calc Menus & Workspaces

    document.getElementById('menu-subnet-calc')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openSubnetCalcModal();

    });

    document.getElementById('menu-help-subnet')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openSubnetCalcModal();

    });

    document.getElementById('menu-guided-labs')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openGuidedLabsModal();

    });

    document.getElementById('menu-help-labs')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openGuidedLabsModal();

    });

    document.getElementById('ws-tab-logical')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.switchWorkspaceView('logical');

    });

    document.getElementById('ws-tab-physical')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.switchWorkspaceView('physical');

    });

    document.getElementById('ws-tab-wireshark')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openWiresharkModal();

    });

    document.getElementById('ws-tab-cli')?.addEventListener('click', (e) => {

      e?.preventDefault();

      if (this.selectedNode) {

        this.openDeviceDialog(this.selectedNode, 'cli');

      } else {

        const routerOrSwitch = Array.from(this.engine.nodes.values()).find(n => n.type === 'router' || n.type === 'switch');

        if (routerOrSwitch) {

          this.selectNode(routerOrSwitch);

          this.openDeviceDialog(routerOrSwitch, 'cli');

        } else {

          this._showToast('ℹ️ Selecciona un Router o Switch para abrir la consola Cisco IOS.', 'info');

        }

      }

    });

    document.getElementById('ws-tab-labs')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openGuidedLabsModal();

    });

    document.getElementById('ws-tab-subnet')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openSubnetCalcModal();

    });

    // Wireshark Flow Graph (Top panel & toolbar)
    document.getElementById('ws-tab-flow-graph')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.openFlowGraphModal();
    });

    document.getElementById('tb-flow-graph')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.openFlowGraphModal();
    });

    document.getElementById('menu-flow-graph')?.addEventListener('click', (e) => {
      e?.preventDefault();
      this.openFlowGraphModal();
    });

    document.getElementById('btn-close-flow-graph')?.addEventListener('click', () => {
      document.getElementById('modal-flow-graph')?.classList.add('hidden');
    });

    document.getElementById('flow-graph-filter')?.addEventListener('change', () => {
      this.renderFlowGraph();
    });

    document.getElementById('btn-refresh-flow-graph')?.addEventListener('click', () => {
      this.renderFlowGraph();
      this._showToast('🔄 Diagrama de secuencia Wireshark actualizado.', 'info');
    });

    document.getElementById('btn-clear-flow-graph')?.addEventListener('click', () => {
      if (this.engine) this.engine.packetHistory = [];
      this.renderFlowGraph();
      this.updatePacketInspectorUI?.();
      this._showToast('🗑 Búfer de tramas Wireshark vaciado.', 'info');
    });

    // Cisco IOS Provisioning Modal Controls
    document.getElementById('btn-close-cisco-prov')?.addEventListener('click', () => {
      document.getElementById('modal-cisco-provisioning')?.classList.add('hidden');
    });

    document.getElementById('cisco-prov-dev-select')?.addEventListener('change', () => {
      const selVal = document.getElementById('cisco-prov-dev-select')?.value || 'all';
      const txt = document.getElementById('cisco-prov-text');
      if (txt) {
        txt.value = ExportImportManager.exportCiscoIOS(this.engine, selVal);
      }
    });

    document.getElementById('btn-copy-cisco-prov')?.addEventListener('click', async () => {
      const txt = document.getElementById('cisco-prov-text');
      if (txt && txt.value) {
        try {
          await navigator.clipboard.writeText(txt.value);
          this._showToast('📋 Configuración Cisco IOS copiada al portapapeles.', 'success');
        } catch (e) {
          txt.select();
          document.execCommand('copy');
          this._showToast('📋 Configuración copiada.', 'success');
        }
      }
    });

    document.getElementById('btn-download-cisco-prov')?.addEventListener('click', () => {
      const selVal = document.getElementById('cisco-prov-dev-select')?.value || 'all';
      const txt = document.getElementById('cisco-prov-text');
      if (!txt || !txt.value) return;

      let filename = 'Cisco_Running_Config_All.cfg';
      if (selVal !== 'all') {
        const node = this.engine.nodes.get(selVal);
        filename = node ? `Cisco_${node.name.replace(/\s+/g, '_')}_Config.cfg` : 'Cisco_Config.cfg';
      }

      const blob = new Blob([txt.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 200);
      this._showToast(`💾 Archivo guardado: ${filename}`, 'success');
    });

    document.getElementById('ws-tab-nmap')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openNmapScannerModal();

    });

    document.getElementById('menu-nmap-scanner')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openNmapScannerModal();

    });

    document.getElementById('menu-nmap-opt')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openNmapScannerModal();

    });

    document.getElementById('menu-sound-toggle')?.addEventListener('click', (e) => {

      e?.preventDefault();

      if (this.soundEngine) {

        const isMuted = this.soundEngine.toggleMute();

        e.target.innerText = isMuted ? '🔇 Efectos de Sonido WebAudio (Silenciado)' : '🔊 Efectos de Sonido WebAudio (Activo)';

        this._showToast(isMuted ? '🔇 Sonido desactivado.' : '🔊 Efectos de sonido activados.', 'info');

      }

    });



    document.getElementById('btn-tb-guided-labs')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openGuidedLabsModal();

    });

    document.getElementById('btn-tb-subnet-calc')?.addEventListener('click', (e) => {

      e?.preventDefault();

      this.openSubnetCalcModal();

    });



    document.getElementById('btn-close-labs-modal')?.addEventListener('click', () => {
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
      this.switchWorkspaceView('logical');
    });

    document.getElementById('btn-close-subnet-modal')?.addEventListener('click', () => {

      document.getElementById('modal-subnet-calc')?.classList.add('hidden');

    });



    document.getElementById('btn-ws-add')?.addEventListener('click', async () => {

      const wsName = await window.jaspeModal.prompt('Ingrese el nombre para el nuevo espacio de trabajo:', 'Topología de Área Local', 'Nuevo Espacio de Trabajo');

      if (wsName) {

        const btn = document.createElement('button');

        btn.className = 'blender-ws-tab';

        btn.innerText = wsName;

        btn.addEventListener('click', () => {

          document.querySelectorAll('.blender-ws-tab').forEach(t => t.classList.remove('active'));

          btn.classList.add('active');

          document.getElementById('btn-view-logical')?.click();

          this._showToast(`Espacio de trabajo '${wsName}' activado.`, 'info');

        });

        document.getElementById('blender-workspaces-bar')?.insertBefore(btn, document.getElementById('btn-ws-add'));

        this._showToast(`✨ Nuevo espacio de trabajo '${wsName}' agregado.`, 'success');

      }

    });

  }



  switchWorkspaceView(viewId) {

    const logicalPanel = document.getElementById('logical-view');

    const physicalPanel = document.getElementById('physical-view');

    const subnetPanel = document.getElementById('subnet-view');

    const btnLogical = document.getElementById('btn-view-logical');

    const btnPhysical = document.getElementById('btn-view-physical');



    // Hide all view panels

    [logicalPanel, physicalPanel, subnetPanel].forEach(p => {

      if (p) {

        p.classList.remove('active');

        p.classList.add('hidden');

      }

    });



    // Reset top workspace tabs

    document.querySelectorAll('.blender-ws-tab').forEach(t => t.classList.remove('active'));



    const bottomDock = document.getElementById('bottom-dock-container');
    if (bottomDock) {
      bottomDock.style.display = (viewId === 'physical') ? 'none' : '';
    }

    if (viewId === 'logical') {

      logicalPanel?.classList.add('active');

      logicalPanel?.classList.remove('hidden');

      btnLogical?.classList.add('active');

      btnPhysical?.classList.remove('active');

      document.getElementById('ws-tab-logical')?.classList.add('active');

      this.canvasRenderer?.resizeCanvas();

      this.canvasRenderer?.render();

    } else if (viewId === 'physical') {

      physicalPanel?.classList.add('active');

      physicalPanel?.classList.remove('hidden');

      btnPhysical?.classList.add('active');

      btnLogical?.classList.remove('active');

      document.getElementById('ws-tab-physical')?.classList.add('active');

      document.getElementById('btn-phys-rack')?.classList.add('active');

      document.getElementById('btn-phys-office')?.classList.remove('active');

      this.physicalRenderer?.setMode('rack');

    } else if (viewId === 'subnet') {

      subnetPanel?.classList.add('active');

      subnetPanel?.classList.remove('hidden');

      btnLogical?.classList.remove('active');

      btnPhysical?.classList.remove('active');

      document.getElementById('ws-tab-subnet')?.classList.add('active');

      const container = document.getElementById('subnet-content-area');

      if (container && typeof SubnetCalculator !== 'undefined') {

        SubnetCalculator.renderUI(container, this);

      }

    }

  }



  openGuidedLabsModal() {
    const modal = document.getElementById('modal-guided-labs');
    if (!modal) return;
    this.restoreModal(modal);
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('minimized');
      box.style.display = 'flex';
      box.style.visibility = 'visible';
      box.style.pointerEvents = 'auto';
    }
    document.getElementById('min-chip-modal-guided-labs')?.remove();
    const taskbar = document.getElementById('pt-minimized-taskbar');
    if (taskbar) {
      const pill = taskbar.querySelector(`.minimized-window-bar[data-overlay-id="modal-guided-labs"]`);
      if (pill) pill.remove();
    }
    if (!this.guidedLabs && typeof GuidedLabsManager !== 'undefined') {
      this.guidedLabs = new GuidedLabsManager(this);
    }
    if (this.guidedLabs) {
      this.guidedLabs.renderUI();
    }
    this.bringToFront(modal);
  }



  openSubnetCalcModal() {

    const modal = document.getElementById('modal-subnet-calc');

    if (!modal) return;

    this.restoreModal(modal);

    const container = document.getElementById('subnet-modal-body');

    if (typeof SubnetCalculator !== 'undefined' && container) {

      SubnetCalculator.renderUI(container, this);

    }

  }



  initExportModal() {

    this.currentExportTab = 'json';

    const modal = document.getElementById('modal-export');

    const closeBtn = document.getElementById('btn-close-export-modal');

    const copyBtn = document.getElementById('btn-copy-export');

    const downloadBtn = document.getElementById('btn-download-export');

    const codeArea = document.getElementById('export-code-text');



    closeBtn?.addEventListener('click', () => modal?.classList.add('hidden'));



    document.querySelectorAll('#modal-export .tab-btn').forEach(btn => {

      btn.addEventListener('click', () => {

        document.querySelectorAll('#modal-export .tab-btn').forEach(b => b.classList.remove('active'));

        btn.classList.add('active');

        this.currentExportTab = btn.dataset.export;



        if (this.currentExportTab === 'json') {

          codeArea.value = ExportImportManager.exportToJSON(this.engine);

        } else if (this.currentExportTab === 'yaml') {

          codeArea.value = ExportImportManager.exportToYAML(this.engine);

        } else if (this.currentExportTab === 'svg') {

          codeArea.value = ExportImportManager.exportToSVG(this.engine);

        } else if (this.currentExportTab === 'ios') {

          codeArea.value = this.selectedNode

            ? this.engine.getRunningConfig(this.selectedNode.id)

            : '! Selecciona un dispositivo para ver su running-config.';

        }

      });

    });



    copyBtn?.addEventListener('click', () => {

      if (codeArea) {

        navigator.clipboard.writeText(codeArea.value).then(() => {

          this._showToast('📋 Código copiado al portapapeles.', 'success');

        }).catch(() => {

          codeArea.select();

          document.execCommand('copy');

          this._showToast('📋 Código copiado.', 'success');

        });

      }

    });



    downloadBtn?.addEventListener('click', () => {

      if (!codeArea) return;

      const ext = this.currentExportTab === 'svg' ? 'svg' : (this.currentExportTab === 'yaml' ? 'yaml' : (this.currentExportTab === 'ios' ? 'txt' : 'json'));

      const mime = this.currentExportTab === 'svg' ? 'image/svg+xml' : 'text/plain';

      ExportImportManager.downloadFile(`red-cisco-export.${ext}`, codeArea.value, mime);

      this._showToast(`📥 Archivo red-cisco-export.${ext} descargado.`, 'success');

    });

  }



  initOpenModal() {

    const modal = document.getElementById('modal-open-topology');

    const closeBtn = document.getElementById('btn-close-open-modal');

    const cancelBtn = document.getElementById('btn-cancel-open-modal');

    const pickBtn = document.getElementById('btn-pick-file-open');

    const fileInp = document.getElementById('file-input-open');

    const confirmBtn = document.getElementById('btn-confirm-import-json');

    const txtArea = document.getElementById('import-json-textarea');



    const closeModal = () => modal?.classList.add('hidden');

    closeBtn?.addEventListener('click', closeModal);

    cancelBtn?.addEventListener('click', closeModal);



    pickBtn?.addEventListener('click', () => fileInp?.click());



    fileInp?.addEventListener('change', (e) => {

      const file = e.target.files?.[0];

      if (!file) return;

      const reader = new FileReader();

      reader.onload = (ev) => {

        const content = ev.target?.result;

        if (content) {

          this.saveUndoSnapshot();

          const res = ExportImportManager.importFromJSON(this.engine, content);

          if (res.success) {

            this.selectedNode = null;

            this.canvasRenderer.selectedNodes.clear();

            this.updatePropertiesUI(null);

            this.updateOutlinerUI();

            this.updateSceneStats();

            this.updateDiagnosticsUI();

            this.canvasRenderer.zoomFit();

            closeModal();

            this._showToast(`✅ Topología cargada con éxito (${res.count} dispositivos).`, 'success');

          } else {

            this._showToast(`❌ Error al importar: ${res.error}`, 'error');

          }

        }

      };

      reader.readAsText(file);

      fileInp.value = '';

    });



    confirmBtn?.addEventListener('click', () => {

      const text = txtArea?.value.trim();

      if (!text) {

        this._showToast('⚠️ Pega el contenido JSON de la topología o selecciona un archivo.', 'warning');

        return;

      }

      this.saveUndoSnapshot();

      const res = ExportImportManager.importFromJSON(this.engine, text);

      if (res.success) {

        this.selectedNode = null;

        this.canvasRenderer.selectedNodes.clear();

        this.updatePropertiesUI(null);

        this.updateOutlinerUI();

        this.updateSceneStats();

        this.updateDiagnosticsUI();

        this.canvasRenderer.zoomFit();

        closeModal();

        this._showToast(`✅ Topología cargada con éxito (${res.count} dispositivos).`, 'success');

      } else {

        this._showToast(`❌ Error al importar: ${res.error}`, 'error');

      }

    });

  }



  initPreferencesModal() {
    const modal = document.getElementById('modal-pref');
    const closeBtn = document.getElementById('btn-close-pref-modal');
    const saveBtn = document.getElementById('btn-save-pref');
    const advBtn = document.getElementById('btn-open-advanced-discord-settings');

    const selThemeEl = document.getElementById('pref-theme-select');
    const customBtn = document.getElementById('btn-open-custom-theme-editor');
    window.themeManager?.populateSelect?.(selThemeEl);
    selThemeEl?.addEventListener('change', (e) => {
      window.themeManager?.applyTheme?.(e.target.value);
      if (e.target.value === 'custom') window.themeManager?.openCustomThemeModal?.();
    });
    customBtn?.addEventListener('click', () => window.themeManager?.openCustomThemeModal?.());

    closeBtn?.addEventListener('click', () => {
      modal?.classList.add('hidden');
      if (modal) modal.style.display = 'none';
    });

    advBtn?.addEventListener('click', () => {
      modal?.classList.add('hidden');
      if (modal) modal.style.display = 'none';
      if (window.authManager && window.authManager.showProgramSettingsModal) {
        window.authManager.showProgramSettingsModal();
      }
    });

    saveBtn?.addEventListener('click', () => {
      const showLabels = document.getElementById('pref-show-port-labels')?.checked;
      const showGrid = document.getElementById('pref-show-grid')?.checked;
      const speed = parseFloat(document.getElementById('pref-sim-speed')?.value) || 1.0;
      const theme = document.getElementById('pref-theme-select')?.value;

      if (this.canvasRenderer) {
        this.canvasRenderer.showPortLabels = !!showLabels;
        this.canvasRenderer.showGrid = !!showGrid;
        this.canvasRenderer.render();
      }
      if (this.engine) {
        this.engine.simSpeed = speed;
      }

      if (theme && window.authManager && window.authManager.applyTheme) {
        window.authManager.applyTheme(theme);
      }

      modal?.classList.add('hidden');
      if (modal) modal.style.display = 'none';
      this._showToast('⚙️ Preferencias y tema aplicados correctamente.', 'success');
    });
  }

  populatePreferencesModal() {
    const modal = document.getElementById('modal-pref');
    if (!modal) return;

    const chkLabels = document.getElementById('pref-show-port-labels');
    const chkGrid = document.getElementById('pref-show-grid');
    const selSpeed = document.getElementById('pref-sim-speed');
    const selTheme = document.getElementById('pref-theme-select');

    if (chkLabels && this.canvasRenderer) chkLabels.checked = this.canvasRenderer.showPortLabels !== false;
    if (chkGrid && this.canvasRenderer) chkGrid.checked = this.canvasRenderer.showGrid !== false;
    if (selSpeed && this.engine) selSpeed.value = String(this.engine.simSpeed || 1.0);
    if (selTheme) {
      window.themeManager?.populateSelect?.(selTheme);
      const rawTheme = localStorage.getItem('jaspe_app_theme') || 'latia-dark';
      selTheme.value = rawTheme === 'blender-dark' ? 'latia-dark' : rawTheme;
    }
  }

  initHelpAndAboutModals() {

    const helpModal = document.getElementById('modal-help-guide');

    const closeHelp = document.getElementById('btn-close-help-modal');

    const okHelp = document.getElementById('btn-ok-help-modal');

    closeHelp?.addEventListener('click', () => helpModal?.classList.add('hidden'));

    okHelp?.addEventListener('click', () => helpModal?.classList.add('hidden'));



    const aboutModal = document.getElementById('modal-about');

    const closeAbout = document.getElementById('btn-close-about-modal');

    const okAbout = document.getElementById('btn-ok-about-modal');

    closeAbout?.addEventListener('click', () => aboutModal?.classList.add('hidden'));

    okAbout?.addEventListener('click', () => aboutModal?.classList.add('hidden'));

  }



  // --- AUTHENTIC CISCO PACKET TRACER MOBILE OS (SMARTPHONE & TABLET) ---

  renderMobileOS(node) {

    const desktopPane = document.getElementById('devpane-desktop');

    if (!desktopPane) return;



    // Hide PC desktop icons and subwindow container

    const desktopIcons = document.getElementById('desktop-icons-container');

    const desktopWindow = document.getElementById('desktop-app-window-container');

    if (desktopIcons) desktopIcons.classList.add('hidden');

    if (desktopWindow) desktopWindow.classList.add('hidden');



    let mobileContainer = document.getElementById('mobile-os-wrapper');

    if (!mobileContainer) {

      mobileContainer = document.createElement('div');

      mobileContainer.id = 'mobile-os-wrapper';

      mobileContainer.className = 'pt-mobile-container';

      desktopPane.appendChild(mobileContainer);

    }

    mobileContainer.classList.remove('hidden');



    const isTablet = (node.type === 'tablet' || (node.modelName && node.modelName.toLowerCase().includes('tablet')));

    const now = new Date();

    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const dateStr = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    const capDateStr = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);



    mobileContainer.innerHTML = `

      <div class="pt-mobile-device-frame ${isTablet ? 'tablet-frame' : ''}">

        <div class="pt-mobile-notch-area">

          <div class="pt-mobile-speaker"></div>

          <div class="pt-mobile-camera-lens"></div>

        </div>

        

        <div class="pt-mobile-status-bar">

          <div class="pt-mobile-status-time" id="mob-status-time">${timeStr}</div>

          <div class="pt-mobile-status-icons">

            <span title="Red Móvil 5G Ultra">5G</span>

            <span title="Señal Celular">📶</span>

            <span title="Wi-Fi Inalámbrico">📡</span>

            <span title="Batería 96%">96% 🔋</span>

          </div>

        </div>



        <div class="pt-mobile-screen-body">

          <div id="mobile-home-screen">

            <div class="pt-mobile-widget">

              <div class="pt-mobile-time-large" id="mob-widget-time">${timeStr}</div>

              <div class="pt-mobile-date-sub">${capDateStr}</div>

              <div style="margin-top:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);padding:6px 12px;border-radius:20px;font-size:10px;color:#94a3b8;display:flex;align-items:center;gap:6px">

                <span>🔍</span>

                <span>Cisco Network Mobile OS</span>

              </div>

            </div>



            <div class="pt-mobile-apps-grid">

              <div class="pt-mobile-app-item" data-mobapp="ipconfig">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #3b82f6, #1d4ed8)">⚙️</div>

                <div class="pt-mobile-app-name">IP Config</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="browser">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #06b6d4, #0891b2)">🌐</div>

                <div class="pt-mobile-app-name">Navegador</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="cmd">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #1e293b, #0f172a);border:1px solid #334155">⌨️</div>

                <div class="pt-mobile-app-name">Terminal</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="wifi">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #10b981, #059669)">📶</div>

                <div class="pt-mobile-app-name">Wi-Fi</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="cellular">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #8b5cf6, #6d28d9)">📡</div>

                <div class="pt-mobile-app-name">Datos 5G</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="iot">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #f59e0b, #d97706)">💡</div>

                <div class="pt-mobile-app-name">Domótica</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="email">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #ec4899, #be185d)">📧</div>

                <div class="pt-mobile-app-name">Correo</div>

              </div>

              <div class="pt-mobile-app-item" data-mobapp="editor">

                <div class="pt-mobile-app-icon" style="background:linear-gradient(135deg, #64748b, #475569)">📝</div>

                <div class="pt-mobile-app-name">Notas</div>

              </div>

            </div>

          </div>



          <div id="mobile-app-view" class="pt-mobile-app-view hidden">

            <div class="pt-mobile-app-header">

              <button class="pt-mobile-back-btn" id="btn-mob-back">◀ Volver</button>

              <span id="mob-app-title" style="font-size:11px;font-weight:bold;color:#f8fafc">App</span>

              <span id="mob-app-icon" style="font-size:14px">📱</span>

            </div>

            <div class="pt-mobile-app-content" id="mob-app-content"></div>

          </div>

        </div>



        <div class="pt-mobile-nav-bar">

          <button class="pt-mobile-nav-btn" id="mob-nav-back" title="Atrás">◀</button>

          <button class="pt-mobile-nav-btn" id="mob-nav-home" title="Pantalla de Inicio">⚪</button>

          <button class="pt-mobile-nav-btn" id="mob-nav-recent" title="Multitarea">⏹</button>

        </div>

      </div>

    `;



    mobileContainer.querySelectorAll('.pt-mobile-app-item').forEach(item => {

      item.addEventListener('click', () => {

        const app = item.dataset.mobapp;

        this.openMobileApp(app, node);

      });

    });



    const goHome = () => {

      document.getElementById('mobile-app-view')?.classList.add('hidden');

      document.getElementById('mobile-home-screen')?.classList.remove('hidden');

    };

    document.getElementById('btn-mob-back')?.addEventListener('click', goHome);

    document.getElementById('mob-nav-back')?.addEventListener('click', goHome);

    document.getElementById('mob-nav-home')?.addEventListener('click', goHome);

    document.getElementById('mob-nav-recent')?.addEventListener('click', () => {

      this._showToast('📱 Cisco Mobile OS: Sin tareas en segundo plano', 'info');

    });

  }



  openMobileApp(appName, node) {

    const homeScreen = document.getElementById('mobile-home-screen');

    const appView = document.getElementById('mobile-app-view');

    const appTitle = document.getElementById('mob-app-title');

    const appIcon = document.getElementById('mob-app-icon');

    const appContent = document.getElementById('mob-app-content');

    if (!homeScreen || !appView || !appContent) return;



    homeScreen.classList.add('hidden');

    appView.classList.remove('hidden');



    const appMeta = {

      ipconfig: { title: 'Configuración IP', icon: '⚙️' },

      browser: { title: 'Navegador Web', icon: '🌐' },

      cmd: { title: 'Línea de Comandos (CMD)', icon: '⌨️' },

      wifi: { title: 'Conexión Wi-Fi', icon: '📶' },

      cellular: { title: 'Red Celular 5G / Datos', icon: '📡' },

      iot: { title: 'Control IoT Móvil', icon: '💡' },

      email: { title: 'Correo Móvil', icon: '📧' },

      editor: { title: 'Bloc de Notas', icon: '📝' }

    };



    const meta = appMeta[appName] || { title: 'Aplicación Móvil', icon: '📱' };

    if (appTitle) appTitle.innerText = `${meta.title} - ${node.name}`;

    if (appIcon) appIcon.innerText = meta.icon;



    appContent.innerHTML = '';



    if (appName === 'ipconfig') {

      this._renderAppIPConfig(appContent, node);

    } else if (appName === 'cmd') {

      this._renderAppCMD(appContent, node);

    } else if (appName === 'browser') {

      this._renderAppBrowser(appContent, node);

    } else if (appName === 'wifi') {

      this._renderAppWiFi(appContent, node);

    } else if (appName === 'iot') {

      this._renderAppIoT(appContent, node);

    } else if (appName === 'email') {

      this._renderAppEmail(appContent, node);

    } else if (appName === 'editor') {

      this._renderAppEditor(appContent, node);

    } else if (appName === 'cellular') {

      appContent.innerHTML = `

        <div style="background:#1e293b;border-radius:6px;padding:12px;border:1px solid #334155;color:#e2e8f0;font-size:11px">

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">

            <strong>Datos Móviles Celulares (5G NR):</strong>

            <span style="background:#22c55e;color:#000;font-weight:bold;padding:2px 6px;border-radius:3px">CONECTADO</span>

          </div>

          <div style="margin-bottom:8px"><strong>Operador:</strong> Cisco Mobile Carrier (Global SIM)</div>

          <div style="margin-bottom:8px"><strong>Punto de Acceso (APN):</strong> pt.cellular.cisco.com</div>

          <div style="margin-bottom:8px"><strong>IP Celular Asignada:</strong> 10.150.4.88 / 24</div>

          <div style="margin-bottom:8px"><strong>Banda Frecuencia:</strong> n78 (3.5 GHz) - Señal: -72 dBm (Excelente)</div>

          <hr style="border:none;border-top:1px solid #334155;margin:10px 0">

          <label class="switch-inline" style="font-size:11px">

            <input type="checkbox" checked>

            <span>Itinerancia de Datos (Roaming Activo)</span>

          </label>

        </div>

      `;

    }

  }



  restoreDesktopOS() {

    const mobileContainer = document.getElementById('mobile-os-wrapper');

    if (mobileContainer) mobileContainer.classList.add('hidden');

    const desktopIcons = document.getElementById('desktop-icons-container');

    const desktopWindow = document.getElementById('desktop-app-window-container');

    if (desktopIcons) desktopIcons.classList.remove('hidden');

    if (desktopWindow) desktopWindow.classList.add('hidden');

  }



  initDesktopApps() {

    const appIcons = [

      { id: 'app-icon-ipconfig', app: 'ipconfig' },

      { id: 'app-icon-cmd', app: 'cmd' },

      { id: 'app-icon-browser', app: 'browser' },

      { id: 'app-icon-terminal', app: 'terminal' },

      { id: 'app-icon-editor', app: 'editor' },

      { id: 'app-icon-email', app: 'email' },

      { id: 'app-icon-wifi', app: 'wifi' },

      { id: 'app-icon-iot', app: 'iot' }

    ];



    appIcons.forEach(({ id, app }) => {

      document.getElementById(id)?.addEventListener('click', () => {

        if (this.selectedNode) {

          this.openDesktopApp(app, this.selectedNode);

        }

      });

    });

  }



  openDesktopApp(appName, node) {

    const iconsContainer = document.getElementById('desktop-icons-container');

    const windowContainer = document.getElementById('desktop-app-window-container');

    if (!iconsContainer || !windowContainer) return;



    iconsContainer.classList.add('hidden');

    windowContainer.classList.remove('hidden');



    const appTitles = {

      ipconfig: { title: 'Configuración IP', icon: '⚙️' },

      cmd: { title: 'Command Prompt (CMD)', icon: '🖥' },

      browser: { title: 'Navegador Web Cisco', icon: '🌐' },

      terminal: { title: 'Terminal Serie COM1', icon: '📟' },

      editor: { title: 'Bloc de Notas', icon: '📝' },

      email: { title: 'Cliente de Correo Electrónico', icon: '📧' },

      wifi: { title: 'Configuración Wi-Fi', icon: '📶' },

      iot: { title: 'Monitor de Dispositivos IoT', icon: '💡' }

    };



    const info = appTitles[appName] || { title: 'Aplicación', icon: '💻' };



    windowContainer.innerHTML = `

      <div class="desktop-subwindow">

        <div class="desktop-subwindow-header">

          <div class="desktop-subwindow-title">

            <span>${info.icon}</span>

            <span>${info.title} - ${node.name}</span>

          </div>

          <button class="desktop-subwindow-close" id="btn-close-subwindow" title="Cerrar y volver al escritorio">&times;</button>

        </div>

        <div class="desktop-subwindow-body" id="desktop-subwindow-body"></div>

      </div>

    `;



    document.getElementById('btn-close-subwindow')?.addEventListener('click', () => {

      windowContainer.classList.add('hidden');

      iconsContainer.classList.remove('hidden');

    });



    const body = document.getElementById('desktop-subwindow-body');



    if (appName === 'ipconfig') {

      this._renderAppIPConfig(body, node);

    } else if (appName === 'cmd') {

      this._renderAppCMD(body, node);

    } else if (appName === 'browser') {

      this._renderAppBrowser(body, node);

    } else if (appName === 'terminal') {

      this._renderAppTerminal(body, node);

    } else if (appName === 'editor') {

      this._renderAppEditor(body, node);

    } else if (appName === 'email') {

      this._renderAppEmail(body, node);

    } else if (appName === 'wifi') {

      this._renderAppWiFi(body, node);

    } else if (appName === 'iot') {

      this._renderAppIoT(body, node);

    }

  }



  _renderAppIPConfig(body, node) {

    const ports = Object.keys(node.interfaces);

    const activePort = ports[0] || 'FastEthernet0';

    const iface = node.interfaces[activePort] || {};



    body.innerHTML = `

      <div class="ipconfig-box">

        <div class="ipconfig-field-row" style="margin-bottom:12px">

          <label>Interfaz de Red:</label>

          <select id="app-ip-port-select" class="select-input" style="flex:1">

            ${ports.map(p => `<option value="${p}">${p}</option>`).join('')}

          </select>

        </div>

        <div class="ipconfig-radio-group">

          <label><input type="radio" name="ip-mode" value="dhcp" id="radio-dhcp"> DHCP (Automático)</label>

          <label><input type="radio" name="ip-mode" value="static" id="radio-static" checked> Estática (Manual)</label>

        </div>

        <div class="ipconfig-field-row">

          <label>Dirección IP v4:</label>

          <input type="text" id="app-ip-addr" value="${iface.ip || ''}" placeholder="192.168.1.10">

        </div>

        <div class="ipconfig-field-row">

          <label>Máscara de Subred:</label>

          <input type="text" id="app-ip-mask" value="${iface.subnet || '255.255.255.0'}" placeholder="255.255.255.0">

        </div>

        <div class="ipconfig-field-row">

          <label>Puerta de Enlace (Gateway):</label>

          <input type="text" id="app-ip-gw" value="${iface.gateway || ''}" placeholder="192.168.1.1">

        </div>

        <div class="ipconfig-field-row">

          <label>Servidor DNS:</label>

          <input type="text" id="app-ip-dns" value="${node.services?.dnsServer || '192.168.1.100'}" placeholder="192.168.1.100">

        </div>

        <div class="ipconfig-field-row">

          <label>Dirección Física (MAC):</label>

          <input type="text" value="${iface.mac || '00:50:79:66:00:01'}" readonly style="background:#0b0f19;color:#94a3b8">

        </div>

        <div id="ipconfig-status-msg"></div>

        <div style="margin-top:14px;display:flex;gap:10px">

          <button class="btn-primary" id="btn-save-app-ip">💾 Guardar Configuración IP</button>

          <button class="btn-secondary" id="btn-request-dhcp">🔄 Solicitar DHCP Ahora</button>

        </div>

      </div>

    `;



    const portSel = document.getElementById('app-ip-port-select');

    const ipInp = document.getElementById('app-ip-addr');

    const maskInp = document.getElementById('app-ip-mask');

    const gwInp = document.getElementById('app-ip-gw');

    const statusMsg = document.getElementById('ipconfig-status-msg');



    const handleDHCP = () => {

      statusMsg.innerHTML = '<span class="ipconfig-status-badge warning">⏳ Solicitando IP al servidor DHCP...</span>';

      setTimeout(() => {

        const dhcp = this.engine.requestDHCP(node.id);

        if (dhcp) {

          ipInp.value = dhcp.ip;

          maskInp.value = dhcp.subnet;

          gwInp.value = dhcp.gateway;

          document.getElementById('app-ip-dns').value = dhcp.dns;

          statusMsg.innerHTML = `<span class="ipconfig-status-badge success">✅ ¡DHCP Exitoso! Asignada IP: ${dhcp.ip}</span>`;

          this._showToast(`DHCP exitoso: ${dhcp.ip} asignada a ${node.name}`, 'success');

        } else {

          ipInp.value = '169.254.10.15';

          maskInp.value = '255.255.0.0';

          gwInp.value = '0.0.0.0';

          statusMsg.innerHTML = '<span class="ipconfig-status-badge warning">⚠️ DHCP falló. Asignada dirección APIPA (169.254.10.15).</span>';

        }

      }, 400);

    };



    document.getElementById('radio-dhcp')?.addEventListener('change', (e) => {

      if (e.target.checked) handleDHCP();

    });

    document.getElementById('btn-request-dhcp')?.addEventListener('click', handleDHCP);



    document.getElementById('btn-save-app-ip')?.addEventListener('click', () => {

      const port = portSel.value;

      if (node.interfaces[port]) {

        this.saveUndoSnapshot();

        node.interfaces[port].ip = ipInp.value.trim();

        node.interfaces[port].subnet = maskInp.value.trim();

        node.interfaces[port].gateway = gwInp.value.trim();

        node.interfaces[port].status = 'UP';

        this.updateDiagnosticsUI();

        this.updatePropertiesUI(node);

        this._showToast(`Configuración IP guardada en ${node.name} (${port}).`, 'success');

      }

    });

  }



  _renderAppCMD(body, node) {

    if (!node.cmdScreenHistory) {

      node.cmdScreenHistory = `<div>Microsoft Windows [Versión 10.0.19045]</div><div>(c) Jaspe Packet Tracer Command Line Simulator. Todos los derechos reservados.</div><div style="color:#64748b;font-size:11px;margin-bottom:8px">Escribe 'help' para ver comandos disponibles (ipconfig, ping, tracert, cls, exit).</div>`;

    }

    if (!node.cmdHistory) node.cmdHistory = [];

    let cmdHistoryIndex = node.cmdHistory.length;



    body.innerHTML = `

      <div class="desktop-cmd-screen" id="pc-cmd-screen">

        <div id="pc-cmd-history">${node.cmdScreenHistory}</div>

      </div>

      <div class="desktop-cmd-input-row">

        <span class="desktop-cmd-prompt">C:\\Users\\${node.name.replace(/\s+/g, '')}&gt;</span>

        <input type="text" id="pc-cmd-input" class="desktop-cmd-input" placeholder="Escribe comando..." autocomplete="off" autofocus>

      </div>

    `;



    const screen = document.getElementById('pc-cmd-screen');

    const hist = document.getElementById('pc-cmd-history');

    const input = document.getElementById('pc-cmd-input');

    if (screen) screen.scrollTop = screen.scrollHeight;



    const handleCMD = () => {

      const line = input.value.trim();

      if (!line) return;

      node.cmdHistory.push(line);

      cmdHistoryIndex = node.cmdHistory.length;

      input.value = '';



      const promptLine = document.createElement('div');

      promptLine.innerHTML = `<span style="color:#22c55e">C:\\Users\\${node.name.replace(/\s+/g, '')}&gt;</span> ${line}`;

      hist.appendChild(promptLine);



      const parts = line.split(/\s+/);

      const cmd = parts[0].toLowerCase();

      const arg = parts[1];



      const out = (text) => {

        const div = document.createElement('div');

        div.innerText = text;

        hist.appendChild(div);

      };



      if (!node.powerOn) {

        out('El equipo está apagado (Power OFF). Presione el botón de encendido en el panel de propiedades para encender el equipo.');

        node.cmdScreenHistory = hist.innerHTML;

        screen.scrollTop = screen.scrollHeight;

        return;

      }



      if (cmd === 'cls' || cmd === 'clear') {

        hist.innerHTML = '';

        node.cmdScreenHistory = '';

        return;

      } else if (cmd === 'exit') {

        node.cmdScreenHistory = hist.innerHTML;

        document.getElementById('btn-close-subwindow')?.click();

        return;

      } else if (cmd === 'ipconfig') {

        if (arg === '/all') {

          out('');

          out('Configuración IP de Windows:');

          out(`   Nombre de host . . . . . . . . . : ${node.name}`);

          out(`   Sufijo DNS principal . . . . . . : localdomain`);

          out(`   Tipo de nodo . . . . . . . . . . : Híbrido`);

          Object.values(node.interfaces).forEach(iface => {

            out(`\nAdaptador Ethernet ${iface.name}:`);

            out(`   Dirección física (MAC) . . . . . : ${iface.mac}`);

            out(`   DHCP habilitado . . . . . . . . . : Sí`);

            out(`   Dirección IPv4. . . . . . . . . . : ${iface.ip || 'No asignada'}`);

            out(`   Máscara de subred . . . . . . . . : ${iface.subnet || '255.255.255.0'}`);

            out(`   Puerta de enlace predeterminada . : ${iface.gateway || '0.0.0.0'}`);

            out(`   Servidores DNS  . . . . . . . . . : 192.168.1.100`);

          });

        } else {

          out('');

          out('Configuración IP de Windows:');

          Object.values(node.interfaces).forEach(iface => {

            out(`\nAdaptador Ethernet ${iface.name}:`);

            out(`   Dirección IPv4. . . . . . . . . . : ${iface.ip || '0.0.0.0'}`);

            out(`   Máscara de subred . . . . . . . . : ${iface.subnet || '255.255.255.0'}`);

            out(`   Puerta de enlace predeterminada . : ${iface.gateway || '0.0.0.0'}`);

          });

        }

      } else if (cmd === 'ping') {

        if (!arg) {

          out('Uso: ping [-t] <dirección-IP>');

        } else {

          out(`\nHaciendo ping a ${arg} con 32 bytes de datos:`);

          const res = this.engine.startPing(node.id, arg);

          if (res.success) {

            this.soundEngine?.playPingSuccess();

            out(`Respuesta desde ${arg}: bytes=32 tiempo=1ms TTL=64`);

            out(`Respuesta desde ${arg}: bytes=32 tiempo=2ms TTL=64`);

            out(`Respuesta desde ${arg}: bytes=32 tiempo=1ms TTL=64`);

            out(`Respuesta desde ${arg}: bytes=32 tiempo=2ms TTL=64`);

            out(`\nEstadísticas de ping para ${arg}:`);

            out(`   Paquetes: enviados = 4, recibidos = 4, perdidos = 0 (0% perdidos),`);

            out(`Tiempos aproximados de ida y vuelta en milisegundos:`);

            out(`   Mínimo = 1ms, Máximo = 2ms, Media = 1ms`);

            this.updatePacketInspectorUI();

          } else {

            this.soundEngine?.playPingFail();

            out(`Tiempo de espera agotado para esta solicitud.`);

            out(`Tiempo de espera agotado para esta solicitud.`);

            out(`Tiempo de espera agotado para esta solicitud.`);

            out(`Tiempo de espera agotado para esta solicitud.`);

            out(`\nEstadísticas de ping para ${arg}:`);

            out(`   Paquetes: enviados = 4, recibidos = 0, perdidos = 4 (100% perdidos)`);

          }

        }

      } else if (cmd === 'tracert' || cmd === 'traceroute') {

        if (!arg) {

          out('Uso: tracert <dirección-IP>');

        } else {

          out(`\nTraza a la dirección ${arg} sobre un máximo de 30 saltos:`);

          let targetNode = null;

          this.engine.nodes.forEach(n => Object.values(n.interfaces).forEach(i => { if (i.ip === arg) targetNode = n; }));

          if (targetNode) {

            const path = this.engine.findPath(node.id, targetNode.id);

            if (path) {

              path.forEach((hopId, idx) => {

                const hop = this.engine.nodes.get(hopId);

                const hopIp = Object.values(hop.interfaces).find(i => i.ip)?.ip || '10.0.0.1';

                out(`  ${idx + 1}     1 ms     1 ms     1 ms  ${hop.name} [${hopIp}]`);

              });

              out('\nTraza completa.');

            } else {

              out('  1     *        *        *     Tiempo de espera agotado para esta solicitud.');

              out('Traza fallida: destino inalcanzable.');

            }

          } else {

            out('Destino no encontrado en la topología.');

          }

        }

      } else if (cmd === 'help') {

        out('\nComandos de consola admitidos:');

        out('  ipconfig        Muestra dirección IP, máscara y puerta de enlace');

        out('  ipconfig /all   Muestra configuración de red detallada y MAC');

        out('  ping <ip>       Envía paquetes de prueba de conectividad ICMP');

        out('  tracert <ip>    Muestra la ruta de saltos hacia el destino');

        out('  cls             Limpia la pantalla de la consola');

        out('  exit            Cierra la consola y regresa al escritorio');

      } else {

        out(`'${cmd}' no se reconoce como un comando interno o externo,`);

        out('programa o archivo por lotes ejecutable. Escribe "help" para ver comandos.');

      }



      node.cmdScreenHistory = hist.innerHTML;

      screen.scrollTop = screen.scrollHeight;

    };



    input?.addEventListener('keydown', (e) => {

      if (e.key === 'Enter') {

        handleCMD();

      } else if (e.key === 'ArrowUp') {

        e.preventDefault();

        if (node.cmdHistory.length > 0 && cmdHistoryIndex > 0) {

          cmdHistoryIndex--;

          input.value = node.cmdHistory[cmdHistoryIndex] || '';

        }

      } else if (e.key === 'ArrowDown') {

        e.preventDefault();

        if (cmdHistoryIndex < node.cmdHistory.length - 1) {

          cmdHistoryIndex++;

          input.value = node.cmdHistory[cmdHistoryIndex] || '';

        } else {

          cmdHistoryIndex = node.cmdHistory.length;

          input.value = '';

        }

      }

    });

  }



  _renderAppBrowser(body, node) {

    const srv = Array.from(this.engine.nodes.values()).find(n => n.type === 'server_web');

    const srvIp = srv ? Object.values(srv.interfaces)[0]?.ip || '192.168.1.100' : '192.168.1.100';



    body.innerHTML = `

      <div class="desktop-browser-bar">

        <button class="btn-xs" id="br-back">◀</button>

        <button class="btn-xs" id="br-forward">▶</button>

        <button class="btn-xs" id="br-refresh">🔄</button>

        <input type="text" id="browser-url-inp" class="desktop-browser-url" value="http://${srvIp}">

        <button class="btn-primary" id="browser-go-btn" style="padding:6px 14px">Ir</button>

      </div>

      <div class="desktop-browser-viewport" id="browser-page-content">

        <div style="text-align:center;padding:40px;color:#64748b">

          Ingresa una dirección IP o dominio (ej: <code>http://${srvIp}</code> o <code>cisco.com</code>) y pulsa <strong>Ir</strong> para acceder al servidor web corporativo.

        </div>

      </div>

    `;



    const urlInp = document.getElementById('browser-url-inp');

    const goBtn = document.getElementById('browser-go-btn');

    const content = document.getElementById('browser-page-content');



    const navigate = () => {

      const rawUrl = urlInp.value.trim();

      let clean = rawUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');

      if (!clean) return;



      content.innerHTML = '<div style="padding:20px;color:#3b82f6">⏳ Conectando con ' + clean + ' por HTTP Puerto 80...</div>';



      setTimeout(() => {

        const found = this.engine.getWebServer(clean);

        if (found) {

          const path = this.engine.findPath(node.id, found.node.id);

          if (path && path.length >= 2) {

            // Log HTTP packet

            const httpPkt = {

              id: this.engine.nextPacketId++,

              time: new Date().toLocaleTimeString(),

              srcIp: Object.values(node.interfaces).find(i => i.ip)?.ip || '192.168.1.10',

              dstIp: found.ip,

              type: 'HTTP',

              protocol: 'HTTP/1.1 200 OK',

              status: 'DELIVERED',

              srcPort: 'FastEthernet0',

              srcMac: Object.values(node.interfaces)[0]?.mac,

              dstMac: Object.values(found.node.interfaces)[0]?.mac

            };

            this.engine.packetHistory.unshift(httpPkt);

            this.updatePacketInspectorUI();



            content.innerHTML = `

              <div style="text-align:center;padding:20px;background:#0f172a;border-radius:8px;color:#f8fafc">

                <div style="font-size:36px;margin-bottom:6px">🌐</div>

                <h2 style="color:#38bdf8;margin-bottom:6px">${found.service.title || 'Servidor Web Cisco Corporativo'}</h2>

                <div style="color:#94a3b8;font-size:12px;margin-bottom:12px">Alojado en: <strong>${found.node.name}</strong> [IPv4: ${found.ip}]</div>

                <div style="padding:10px 16px;background:#1e293b;border-radius:6px;font-size:12px;color:#cbd5e1;display:inline-block">

                  ✅ Conexión HTTP 200 OK establecida a través de la topología

                </div>

                <div style="margin-top:16px;display:flex;justify-content:center;gap:10px">

                  <button class="btn-xs btn-primary">Página Principal</button>

                  <button class="btn-xs btn-secondary">Documentos de Red</button>

                  <button class="btn-xs btn-secondary">Soporte Técnico</button>

                </div>

              </div>

            `;

          } else {

            content.innerHTML = `

              <div style="padding:20px;color:#ef4444">

                <h3>⚠️ Error de Conexión (Request Timeout)</h3>

                <p>No se pudo establecer conexión física o lógica con el servidor web en ${clean}. Verifica cables y enlaces.</p>

              </div>

            `;

          }

        } else {

          content.innerHTML = `

            <div style="padding:20px;color:#ef4444">

              <h3>❌ 404 No Encontrado</h3>

              <p>No se encontró ningún servidor web o registro DNS para <strong>${clean}</strong> en la topología.</p>

            </div>

          `;

        }

      }, 350);

    };



    goBtn?.addEventListener('click', navigate);

    urlInp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigate(); });

    document.getElementById('br-refresh')?.addEventListener('click', navigate);

  }



  _renderAppTerminal(body, node) {

    // Look for directly connected network device (Router or Switch)

    let target = null;

    for (const iface of Object.values(node.interfaces)) {

      if (iface.connectedTo && iface.connectedTo.nodeId) {

        const neighbor = this.engine.nodes.get(iface.connectedTo.nodeId);

        if (neighbor && (neighbor.category === 'routers' || neighbor.category === 'switches' || neighbor.layer <= 3)) {

          target = neighbor;

          break;

        }

      }

    }

    if (!target) {

      target = Array.from(this.engine.nodes.values()).find(n => (n.category === 'routers' || n.category === 'switches' || n.layer <= 3) && n.id !== node.id);

    }

    if (!target) target = node;



    if (!target.cliScreenBuffer) {

      const isRouter = target.category === 'routers' || (target.type && target.type.includes('router'));

      target.cliScreenBuffer = isRouter

        ? `<div class="cli-line sys-msg">Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.1(4)M4</div><div class="cli-line sys-msg">Connected to ${target.name} via COM1 Serial Cable [9600 baud, 8-N-1]</div><div class="cli-line sys-msg">Press RETURN to get started!</div>`

        : `<div class="cli-line sys-msg">Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4</div><div class="cli-line sys-msg">Connected to ${target.name} via COM1 Serial Cable [9600 baud, 8-N-1]</div><div class="cli-line sys-msg">Press RETURN to get started!</div>`;

    }

    if (!target.cliHistory) target.cliHistory = [];

    let termHistoryIndex = target.cliHistory.length;



    body.innerHTML = `

      <div style="background:#0f172a;padding:8px 12px;border-radius:4px;margin-bottom:8px;font-size:11px;color:#94a3b8;display:flex;justify-content:space-between;align-items:center">

        <span>Conexión Serial COM1 (RS-232) ➔ <strong style="color:#38bdf8">${target.name}</strong> [9600-8-N-1]</span>

        <button class="btn-xs" id="app-term-clear" style="padding:2px 8px">Limpiar</button>

      </div>

      <div class="cli-container" style="height:230px;">

        <div class="cli-output" id="app-term-screen" style="height:190px;">

          ${target.cliScreenBuffer}

        </div>

        <div class="cli-input-row">

          <span class="cli-prompt" id="app-term-prompt">${this.cliEngine.getPromptSymbol(target)}</span>

          <input type="text" id="app-term-input" placeholder="Comando Cisco IOS..." autocomplete="off">

          <button class="btn-cli-send" id="app-term-send">Enviar</button>

        </div>

      </div>

    `;



    const termScreen = document.getElementById('app-term-screen');

    const termInp = document.getElementById('app-term-input');

    const termSend = document.getElementById('app-term-send');

    const termPrompt = document.getElementById('app-term-prompt');

    const termClear = document.getElementById('app-term-clear');

    if (termScreen) termScreen.scrollTop = termScreen.scrollHeight;



    termClear?.addEventListener('click', () => {

      target.cliScreenBuffer = '';

      if (termScreen) termScreen.innerHTML = '';

    });



    const handleTerm = () => {

      const val = termInp.value.trim();

      if (!val) return;

      target.cliHistory.push(val);

      termHistoryIndex = target.cliHistory.length;

      termInp.value = '';



      const cmdLine = `<div class="cli-line cmd-entered">${termPrompt.innerText} ${val}</div>`;

      termScreen.innerHTML += cmdLine;



      const res = this.cliEngine.executeCommand(target.id, val);

      let outHtml = '';

      res.output.forEach(l => {

        const lineHtml = `<div class="cli-line">${l}</div>`;

        outHtml += lineHtml;

        termScreen.innerHTML += lineHtml;

      });



      target.cliScreenBuffer = (target.cliScreenBuffer || '') + cmdLine + outHtml;

      termPrompt.innerText = res.prompt;

      termScreen.scrollTop = termScreen.scrollHeight;

    };



    termInp?.addEventListener('keydown', (e) => {

      if (e.key === 'Enter') {

        handleTerm();

      } else if (e.key === 'ArrowUp') {

        e.preventDefault();

        if (target.cliHistory.length > 0 && termHistoryIndex > 0) {

          termHistoryIndex--;

          termInp.value = target.cliHistory[termHistoryIndex] || '';

        }

      } else if (e.key === 'ArrowDown') {

        e.preventDefault();

        if (termHistoryIndex < target.cliHistory.length - 1) {

          termHistoryIndex++;

          termInp.value = target.cliHistory[termHistoryIndex] || '';

        } else {

          termHistoryIndex = target.cliHistory.length;

          termInp.value = '';

        }

      }

    });

    termSend?.addEventListener('click', handleTerm);

  }



  _renderAppEditor(body, node) {

    if (!node._notepadDoc) {

      node._notepadDoc = `# Notas de Configuración de ${node.name}\nIP: ${Object.values(node.interfaces)[0]?.ip || '192.168.1.10'}\nGateway: 192.168.1.1\nDNS: 192.168.1.100\n\n# Scripts de automatización:\ninterface FastEthernet0\n ip address 192.168.1.10 255.255.255.0\n no shutdown\n`;

    }



    body.innerHTML = `

      <div style="display:flex;gap:8px;margin-bottom:8px">

        <button class="btn-xs btn-primary" id="btn-editor-new">Nuevo</button>

        <button class="btn-xs btn-secondary" id="btn-editor-save">💾 Guardar</button>

      </div>

      <textarea id="app-editor-text" style="width:100%;height:250px;background:#0f172a;border:1px solid #334155;border-radius:4px;color:#e2e8f0;font-family:var(--font-mono);font-size:12px;padding:10px;resize:none;outline:none">${node._notepadDoc}</textarea>

    `;



    document.getElementById('btn-editor-new')?.addEventListener('click', () => {

      document.getElementById('app-editor-text').value = '';

    });

    document.getElementById('btn-editor-save')?.addEventListener('click', () => {

      node._notepadDoc = document.getElementById('app-editor-text').value;

      this._showToast('📝 Archivo de texto guardado en el escritorio.', 'success');

    });

  }



  _renderAppWiFi(body, node) {

    body.innerHTML = `

      <div style="background:#1e293b;padding:16px;border-radius:6px;border:1px solid #334155">

        <h4 style="color:#38bdf8;margin-bottom:12px">Adaptador Wi-Fi 802.11ax (Wireless0)</h4>

        <div class="ipconfig-field-row">

          <label>Red SSID:</label>

          <input type="text" id="wifi-ssid-inp" value="Cisco-Enterprise-WLAN" style="flex:1">

        </div>

        <div class="ipconfig-field-row">

          <label>Autenticación:</label>

          <select id="wifi-auth-sel" class="select-input" style="flex:1">

            <option value="wpa2" selected>WPA2-Personal (AES)</option>

            <option value="wpa3">WPA3-Enterprise</option>

            <option value="open">Abierta / Sin Clave</option>

          </select>

        </div>

        <div class="ipconfig-field-row">

          <label>Clave PSK:</label>

          <input type="password" value="CiscoPacketTracer2026" style="flex:1">

        </div>

        <div style="margin-top:12px;padding:10px;background:#0f172a;border-radius:4px;font-size:11px;color:#94a3b8">

          Estado del Enlace: <strong style="color:#4ade80">Conectado (100% Calidad de Señal)</strong><br>

          Canal: 6 (2.4 GHz) / 36 (5 GHz) | Velocidad: 866 Mbps

        </div>

        <div style="margin-top:14px">

          <button class="btn-primary" id="btn-save-wifi">Conectar a Red Wi-Fi</button>

        </div>

      </div>

    `;



    document.getElementById('btn-save-wifi')?.addEventListener('click', () => {

      const ssid = document.getElementById('wifi-ssid-inp').value;

      this._showToast(`📶 Conectado exitosamente a la red Wi-Fi '${ssid}'`, 'success');

    });

  }



  _renderAppEmail(body, node) {

    body.innerHTML = `

      <div style="display:flex;gap:12px;height:270px">

        <div style="width:130px;background:#1e293b;border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px">

          <button class="btn-xs btn-primary" id="btn-mail-compose">✏️ Redactar</button>

          <button class="btn-xs btn-secondary" id="btn-mail-inbox">📥 Recibidos (2)</button>

        </div>

        <div style="flex:1;background:#0f172a;border-radius:6px;padding:12px;overflow-y:auto" id="mail-content-pane">

          <h4 style="color:#f8fafc;margin-bottom:8px">Bandeja de Entrada - ${node.name}@jaspe.net</h4>

          <div style="padding:8px;background:#1e293b;border-radius:4px;margin-bottom:6px;font-size:11px;cursor:pointer">

            <strong>Admin Cisco</strong> &lt;admin@cisco.com&gt;<br>

            <span style="color:#94a3b8">Topología OSPF y VLANs verificadas correctamente.</span>

          </div>

          <div style="padding:8px;background:#1e293b;border-radius:4px;font-size:11px;cursor:pointer">

            <strong>Soporte Jaspe</strong> &lt;soporte@jaspe.net&gt;<br>

            <span style="color:#94a3b8">Bienvenido a JASPE PT.</span>

          </div>

        </div>

      </div>

    `;



    document.getElementById('btn-mail-compose')?.addEventListener('click', () => {

      document.getElementById('mail-content-pane').innerHTML = `

        <h4 style="color:#38bdf8;margin-bottom:8px">Nuevo Mensaje de Correo</h4>

        <input type="text" placeholder="Para: user@cisco.com" style="width:100%;margin-bottom:6px;padding:6px;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:4px;font-size:11px">

        <input type="text" placeholder="Asunto:" style="width:100%;margin-bottom:6px;padding:6px;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:4px;font-size:11px">

        <textarea placeholder="Escribe tu mensaje..." style="width:100%;height:110px;padding:6px;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:4px;font-size:11px;resize:none"></textarea>

        <div style="margin-top:6px"><button class="btn-primary btn-xs" id="btn-send-mail">Enviar Correo</button></div>

      `;

      document.getElementById('btn-send-mail')?.addEventListener('click', () => {

        this._showToast('📧 Correo enviado a través de la red (SMTP Puerto 25).', 'success');

        this._renderAppEmail(body, node);

      });

    });



    document.getElementById('btn-mail-inbox')?.addEventListener('click', () => {

      this._renderAppEmail(body, node);

    });

  }



  _renderAppIoT(body, node) {

    body.innerHTML = `

      <div style="background:#1e293b;padding:14px;border-radius:6px">

        <h4 style="color:#38bdf8;margin-bottom:12px">Dashboard de Monitoreo IoT Inteligente</h4>

        <div style="display:grid;grid-template-columns:repeat(2, 1fr);gap:10px">

          <div style="padding:10px;background:#0f172a;border-radius:6px;border:1px solid #334155">

            <div style="font-size:18px;margin-bottom:4px">🌡 Sensor de Temperatura</div>

            <div style="font-size:22px;color:#f59e0b;font-weight:bold" id="iot-temp-val">22.4 °C</div>

            <div style="font-size:10px;color:#94a3b8">Humedad: 48% | Estado: Normal</div>

          </div>

          <div style="padding:10px;background:#0f172a;border-radius:6px;border:1px solid #334155">

            <div style="font-size:18px;margin-bottom:4px">📷 Cámara IP CCTV</div>

            <div style="font-size:12px;color:#4ade80;font-weight:bold" id="iot-cam-status">EN LÍNEA (Grabando)</div>

            <div style="font-size:10px;color:#94a3b8">Resolución: 1080p | PoE Activo</div>

          </div>

          <div style="padding:10px;background:#0f172a;border-radius:6px;border:1px solid #334155">

            <div style="font-size:18px;margin-bottom:4px">📺 Smart TV Sala</div>

            <div style="font-size:12px;color:#38bdf8;font-weight:bold" id="iot-tv-status">Standby</div>

            <button class="btn-xs btn-secondary" style="margin-top:6px" id="btn-toggle-tv">Encender / Apagar</button>

          </div>

          <div style="padding:10px;background:#0f172a;border-radius:6px;border:1px solid #334155">

            <div style="font-size:18px;margin-bottom:4px">💡 Iluminación PoE</div>

            <div style="font-size:12px;color:#eab308;font-weight:bold" id="iot-light-status">Encendida (80%)</div>

            <button class="btn-xs btn-secondary" style="margin-top:6px" id="btn-toggle-light">Conmutar Luz</button>

          </div>

        </div>

      </div>

    `;



    document.getElementById('btn-toggle-tv')?.addEventListener('click', () => {

      const tvEl = document.getElementById('iot-tv-status');

      const isOff = tvEl.innerText.includes('Standby');

      tvEl.innerText = isOff ? 'ACTIVA (Streaming)' : 'Standby';

      tvEl.style.color = isOff ? '#4ade80' : '#38bdf8';

      this._showToast(`Smart TV ${isOff ? 'Encendida' : 'Apagada'}.`, 'info');

    });



    document.getElementById('btn-toggle-light')?.addEventListener('click', () => {

      const lightEl = document.getElementById('iot-light-status');

      const isOff = lightEl.innerText.includes('Apagada');

      lightEl.innerText = isOff ? 'Encendida (100%)' : 'Apagada';

      lightEl.style.color = isOff ? '#eab308' : '#94a3b8';

      this._showToast(`Iluminación PoE ${isOff ? 'Encendida' : 'Apagada'}.`, 'info');

    });

  }





  initAIAssistant() {

    const openBtn = document.getElementById('btn-open-ai');

    const menuBtn = document.getElementById('menu-ai-assistant');

    const wsTab = document.getElementById('ws-tab-ai');

    const closeBtn = document.getElementById('btn-close-ai-modal');

    const modal = document.getElementById('modal-asistente-ia');

    const userInp = document.getElementById('ai-user-input');

    const sendBtn = document.getElementById('btn-ai-send');

    const chatHistory = document.getElementById('ai-chat-history');



    const showAI = (e) => {

      if (e) e.preventDefault();

      this.restoreModal(modal);

      userInp?.focus();

    };

    window.openAIModal = showAI;

    [openBtn, menuBtn, wsTab].forEach(el => el?.addEventListener('click', showAI));

    closeBtn?.addEventListener('click', () => modal?.classList.add('hidden'));



    // Handle suggestion chips

    document.querySelectorAll('.ai-chip-pill, .ai-chip-btn').forEach(chip => {

      chip.addEventListener('click', () => {

        if (userInp) {

          userInp.value = chip.dataset.prompt;

          handleSendAI();

        }

      });

    });



    const handleSendAI = async () => {

      const prompt = userInp?.value.trim();

      if (!prompt) return;



      // Add user message in modern bubble style

      chatHistory.innerHTML += `

        <div class="ai-msg ai-msg-user">

          <div class="ai-msg-bubble">

            <div class="ai-msg-text">${prompt}</div>

          </div>

        </div>

        <div class="ai-msg ai-msg-assistant" id="ai-thinking-msg">

          <div class="ai-msg-avatar">

            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="#38bdf8"/></svg>

          </div>

          <div class="ai-msg-bubble">

            <div class="ai-thinking-row">

              <div class="ai-typing-dots"><span></span><span></span><span></span></div>

              <span>Analizando topología y procesando petición...</span>

            </div>

          </div>

        </div>

      `;

      userInp.value = '';

      chatHistory.scrollTop = chatHistory.scrollHeight;



      try {

        const aiResponse = await window.PacketTracerMCP.callGeminiAI(prompt);

        document.getElementById('ai-thinking-msg')?.remove();



        if (aiResponse) {

          const toolRegex = /\[TOOL:([a-zA-Z0-9_]+)(?:\s*(\{.*?\}))?\]/gs;

          let matches = [...aiResponse.matchAll(toolRegex)];

          let cleanText = aiResponse.replace(toolRegex, '').trim();



          // Autonomous Action Fallback: If AI gave conversational text without tool tags,
          // extract the actionable command so the canvas is never left blank!
          if (matches.length === 0) {
            const pLower = prompt.toLowerCase();
            const isDelete = /\b(elimina|eliminar|eliminarlos|eliminarlo|eliminarla|borra|borrar|borrarlos|borrarlo|quita|quitar|quitarlos|remover|removerlos|suprime|suprimir|deshazte|limpia|limpiar|vaciar|puedes eliminarlos|puedes borrar)\b/i.test(pLower);
            const isAdd = /\b(agrega|agregar|añade|añadir|coloca|colocar|pon|poner|crea|crear|registra|registrar|incorpora|incorporar)\b/i.test(pLower) && !isDelete;

            const isNetBuild = (
              /\b(red|topolog[ií]a|malla|mesh|infraestructura|entorno)\b/i.test(pLower) &&
              /\b(crea|crear|dise[nñ]a|dise[nñ]ar|arma|armar|haz|hacer|construye|construir|monta|montar|realice|realiza|realizar|genera|generar|configura|configurar|despliega|desplegar|prepara|preparar)\b/i.test(pLower)
            ) || (
                /\b(casa|habitaci[oó]n|habitaciones|cuartos|oficina|oficinas|edificio|edificios|campus|hospital|hotel)\b/i.test(pLower) &&
                /\b(red|wifi|mesh|malla|router|switch|laptops?|pcs?|telefonos?|tel[eé]fonos?|dispositivos?)\b/i.test(pLower)
              ) || (
                /\b(red\s+para|topolog[ií]a\s+para|red\s+de|topolog[ií]a\s+de)\b/i.test(pLower)
              );

            if (isNetBuild) {
              matches.push(['', 'pt_full_build', JSON.stringify({ query: prompt })]);
            } else if (isDelete) {
              if (/\b(limpia|vaciar|borra todo|borrar todo|elimina todo|eliminar todo)\b/i.test(pLower)) {
                matches.push(['', 'pt_clear_topology', '{}']);
              } else {
                // Extract quoted names or target device names
                const quotes = [...prompt.matchAll(/["'«]([^"'»]+)["'»]/g)].map(m => m[1].trim());
                const isCatalog = /\b(cat[aá]logo|dock|panel|apartado)\b/i.test(pLower);
                if (quotes.length > 0) {
                  quotes.forEach(qName => {
                    if (isCatalog) {
                      matches.push(['', 'pt_delete_from_catalog', JSON.stringify({ name: qName })]);
                    }
                    matches.push(['', 'pt_delete_device', JSON.stringify({ name: qName })]);
                  });
                } else {
                  // Search among active canvas nodes
                  const nodes = Array.from(this.engine.nodes.values());
                  const foundNode = nodes.find(n => pLower.includes(n.name.toLowerCase()));
                  if (foundNode) {
                    if (isCatalog) {
                      matches.push(['', 'pt_delete_from_catalog', JSON.stringify({ name: foundNode.name })]);
                    }
                    matches.push(['', 'pt_delete_device', JSON.stringify({ name: foundNode.name })]);
                  }
                }
              }
            } else if (isAdd) {
              const isCatalog = pLower.includes('catalogo') || pLower.includes('catálogo');
              const cleanFn = (typeof cleanDeviceBrandAndModel === 'function') ? cleanDeviceBrandAndModel : window.cleanDeviceBrandAndModel;
              const lastDev = window.PacketTracerMCP?.lastMentionedDevices?.[0] || null;
              let parsed = cleanFn ? cleanFn(prompt, lastDev) : null;

              if (parsed && parsed.name && parsed.name.length >= 2 && !['agregalo', 'responde', 'loca', 'elimina'].includes(parsed.name.toLowerCase())) {
                // Check if device is ALREADY in catalog
                let alreadyInCatalog = false;
                let existingCategory = '';
                if (typeof DEVICE_TYPES !== 'undefined') {
                  const normReq = parsed.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                  const normKey = parsed.modelKey.toLowerCase().replace(/[^a-z0-9]/g, '');
                  for (const k of Object.keys(DEVICE_TYPES)) {
                    const d = DEVICE_TYPES[k];
                    if (!d) continue;
                    const normK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const normDName = (d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                    if (normK === normKey || (normReq && (normDName === normReq || normK === normReq))) {
                      alreadyInCatalog = true;
                      existingCategory = d.category || 'Dispositivos';
                      break;
                    }
                  }
                }

                if (!alreadyInCatalog) {
                  matches.push(['', 'pt_add_to_catalog', JSON.stringify({
                    model: parsed.modelKey,
                    name: parsed.name,
                    category: parsed.category,
                    desc: `Equipo ${parsed.name} incorporado con especificaciones técnicas verídicas y modelo 3D estandarizado.`
                  })]);
                } else {
                  this._showToast(`⚠️ "${parsed.name}" ya se encuentra en el catálogo (${existingCategory}). No se duplicará.`, 'info');
                }

                if (pLower.includes('lienzo') || pLower.includes('plano') || pLower.includes('escena') || (!isCatalog && !pLower.includes('catalogo'))) {
                  matches.push(['', 'pt_add_device', JSON.stringify({
                    model: parsed.modelKey,
                    name: parsed.name.replace(/\s+/g, '_') + '_1',
                    x: 350,
                    y: 220
                  })]);
                }
              } else if (pLower.includes('router') && pLower.includes('switch')) {
                matches.push(['', 'pt_add_device', '{"model":"router_2911","name":"Router_1","x":300,"y":200}']);
                matches.push(['', 'pt_add_device', '{"model":"switch_2960","name":"Switch_1","x":480,"y":200}']);
                matches.push(['', 'pt_add_link', '{"device1":"Router_1","device2":"Switch_1","cable":"copper_straight"}']);
              } else if (/\blaptop\b/i.test(pLower)) {
                matches.push(['', 'pt_add_device', '{"model":"laptop"}']);
              } else if (/\b(pc|computadora)\b/i.test(pLower)) {
                matches.push(['', 'pt_add_device', '{"model":"pc"}']);
              } else if (/\b(switch|conmutador)\b/i.test(pLower)) {
                matches.push(['', 'pt_add_device', '{"model":"switch_2960"}']);
              } else if (/\b(router|enrutador)\b/i.test(pLower)) {
                matches.push(['', 'pt_add_device', '{"model":"router_2911"}']);
              } else if (/\b(servidor|server)\b/i.test(pLower)) {
                matches.push(['', 'pt_add_device', '{"model":"server"}']);
              }
            } else if (['revisa', 'audita', 'diagnostica', 'salud', 'falla', 'error'].some(k => pLower.includes(k))) {
              matches.push(['', 'pt_health_check', '{}']);
            }
          }



          let formattedHtml = cleanText

            .replace(/### (.*?)(?:\n|$)/g, '<h4 style="color:#38bdf8;margin:8px 0 4px 0;font-size:12.5px;font-weight:700">$1</h4>')

            .replace(/#### (.*?)(?:\n|$)/g, '<h5 style="color:#f1f5f9;margin:6px 0 2px 0;font-size:11.5px;font-weight:600">$1</h5>')

            .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#f8fafc">$1</strong>')

            .replace(/\*(.*?)\*/g, '<em style="color:#94a3b8">$1</em>')

            .replace(/`([^`]+)`/g, '<code style="background:#090d16;color:#38bdf8;padding:2px 6px;border-radius:3px;font-size:11px;border:1px solid #1e293b">$1</code>')

            .replace(/\n/g, '<br>');



          let actionCardsHtml = '';

          for (const m of matches) {

            const toolName = m[1];

            let toolArgs = {};

            if (m[2]) {

              try { toolArgs = JSON.parse(m[2]); } catch (err) { console.warn('Tool JSON error:', err); }

            }



            const toolResult = await window.PacketTracerMCP.callTool(toolName, toolArgs);

            let detail = '';

            if (toolResult?.alreadyExists) detail = `⚠️ Ya registrado: ${toolResult.message}`;

            else if (toolResult?.error) detail = `⚠️ Error: ${toolResult.error}`;

            else if (toolResult?.message) detail = `➔ ${toolResult.message}`;

            else if (toolResult?.connection) detail = `➔ ${toolResult.connection}`;

            else if (toolResult?.name) detail = `➔ Dispositivo: ${toolResult.name}`;



            actionCardsHtml += `

              <div class="ai-action-card">

                <strong>Acción ejecutada:</strong> <code>${toolName}</code> ${detail}

              </div>

            `;

          }



          chatHistory.innerHTML += `

            <div class="ai-msg ai-msg-assistant">

              <div class="ai-msg-avatar">

                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="#38bdf8"/></svg>

              </div>

              <div class="ai-msg-bubble">

                <div class="ai-msg-name">Asistente IA • Cisco CCIE</div>

                <div class="ai-msg-text">${formattedHtml || 'Petición procesada y aplicada a la topología.'}</div>

                ${actionCardsHtml}

              </div>

            </div>

          `;



          if (matches.length > 0) {

            this.saveUndoSnapshot?.();

            this.updateSceneStats?.();

            this.updateOutlinerUI?.();

            this.updateDiagnosticsUI?.();

            if (this.canvasRenderer?.zoomFit) this.canvasRenderer.zoomFit();

          }



          chatHistory.scrollTop = chatHistory.scrollHeight;

        }

      } catch (err) {

        document.getElementById('ai-thinking-msg')?.remove();

        chatHistory.innerHTML += `

          <div class="ai-msg ai-msg-assistant">

            <div class="ai-msg-avatar">⚠️</div>

            <div class="ai-msg-bubble" style="border-color:#ef4444">

              <div style="color:#f87171"><strong>Error procesando consulta:</strong> ${err.message}</div>

            </div>

          </div>

        `;

        chatHistory.scrollTop = chatHistory.scrollHeight;

      }

    };



    sendBtn?.addEventListener('click', handleSendAI);

    userInp?.addEventListener('keydown', (e) => {

      if (e.key === 'Enter') handleSendAI();

    });

  }



  initMCPConsole() {

    const openBtn = document.getElementById('btn-open-mcp-console');

    const menuBtn = document.getElementById('menu-mcp-server');

    const wsTab = document.getElementById('ws-tab-mcp');

    const closeBtn = document.getElementById('btn-close-mcp-console-modal');

    const modal = document.getElementById('modal-mcp-console');

    const consoleInp = document.getElementById('mcp-console-input');

    const sendBtn = document.getElementById('btn-mcp-console-send');

    const consoleHistory = document.getElementById('mcp-console-history');



    const showMCP = (e) => {
      if (e) e.preventDefault();
      if (modal) {
        if (typeof this.restoreModal === 'function') this.restoreModal(modal);
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        modal.style.pointerEvents = '';
        if (typeof this.bringToFront === 'function') this.bringToFront(modal);
      }
      consoleInp?.focus();
    };

    window.openMCPConsoleModal = showMCP;

    [openBtn, menuBtn, wsTab].forEach(el => el?.addEventListener('click', showMCP));

    closeBtn?.addEventListener('click', () => {
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    });



    if (window.PacketTracerMCP) {

      window.PacketTracerMCP.init(this);

    }



    // Tab Navigation inside MCP Modal (Guide vs Console)

    document.querySelectorAll('.mcp-nav-tab').forEach(tab => {

      tab.addEventListener('click', () => {

        document.querySelectorAll('.mcp-nav-tab').forEach(t => t.classList.remove('active'));

        document.querySelectorAll('.mcp-tab-pane').forEach(p => p.classList.add('hidden'));

        tab.classList.add('active');

        const targetPane = document.getElementById(`pane-mcp-${tab.dataset.mcptab}`);

        targetPane?.classList.remove('hidden');

      });

    });



    // Client Selector in Guide Tab (Antigravity, Claude, OpenCode, Cursor, CLI)

    document.querySelectorAll('.mcp-client-btn').forEach(btn => {

      btn.addEventListener('click', () => {

        document.querySelectorAll('.mcp-client-btn').forEach(b => b.classList.remove('active'));

        document.querySelectorAll('.mcp-client-view').forEach(v => v.classList.add('hidden'));

        btn.classList.add('active');

        const viewEl = document.getElementById(`client-view-${btn.dataset.client}`);

        viewEl?.classList.remove('hidden');

      });

    });



    // One-click Code Copy Buttons

    document.querySelectorAll('.btn-copy-code').forEach(btn => {

      btn.addEventListener('click', () => {

        const targetId = btn.dataset.target;

        const codeEl = document.getElementById(targetId);

        if (codeEl) {

          navigator.clipboard.writeText(codeEl.innerText).then(() => {

            const originalText = btn.innerText;

            btn.innerText = '✅ ¡Copiado!';

            setTimeout(() => { btn.innerText = originalText; }, 2000);

          });

        }

      });

    });



    // Quick Tool Action Buttons in MCP Console Modal

    document.querySelectorAll('.mcp-console-tool-btn').forEach(btn => {

      btn.addEventListener('click', async () => {

        const toolAction = btn.dataset.tool;

        let toolName = toolAction;

        let toolArgs = {};



        if (toolAction === 'pt_full_build_campus') {

          toolName = 'pt_full_build';

          toolArgs = { template: 'enterprise-campus' };

        } else if (toolAction === 'pt_full_build_ospf') {

          toolName = 'pt_full_build';

          toolArgs = { template: 'enterprise-ospf' };

        } else if (toolAction === 'pt_apply_hardening') {

          const firstRouter = Array.from(this.engine.nodes.values()).find(n => n.category === 'routers') || { name: 'Router1' };

          toolArgs = { device_name: firstRouter.name, enable_secret: 'cisco123', banner: 'ACCESO RESTRINGIDO - AUTORIZADO EXCLUSIVAMENTE' };

        }



        consoleInp.value = JSON.stringify({ jsonrpc: '2.0', method: 'tools/call', params: { name: toolName, arguments: toolArgs }, id: Date.now() });

        await executeToolDirect(toolName, toolArgs);

      });

    });



    const executeToolDirect = async (toolName, toolArgs) => {

      try {

        consoleHistory.innerHTML += `

          <div style="color:#fbbf24;margin-top:8px">➔ tools/call: <strong>${toolName}</strong> ${JSON.stringify(toolArgs)}</div>

        `;

        consoleHistory.scrollTop = consoleHistory.scrollHeight;



        let res = null;

        if (window.PacketTracerMCP && typeof window.PacketTracerMCP.callTool === 'function') {

          res = await window.PacketTracerMCP.callTool(toolName, toolArgs);

        } else {

          res = { error: 'Servidor MCP no cargado.' };

        }



        consoleHistory.innerHTML += `

          <pre style="background:#090d16;border:1px solid #1e293b;padding:8px;border-radius:4px;color:#38bdf8;font-size:10.5px;max-height:200px;overflow-y:auto;white-space:pre-wrap;margin:4px 0">${JSON.stringify(res, null, 2)}</pre>

        `;



        this.updateDiagnosticsUI?.();

        this.updateOutlinerUI?.();

        this.updateSceneStats?.();

        this.canvasRenderer?.render?.();

        if (this.canvasRenderer?.zoomFit) this.canvasRenderer.zoomFit();



        consoleHistory.scrollTop = consoleHistory.scrollHeight;

      } catch (err) {

        consoleHistory.innerHTML += `<div style="color:#ef4444">Error: ${err.message}</div>`;

        consoleHistory.scrollTop = consoleHistory.scrollHeight;

      }

    };



    const handleSendRPC = async () => {

      const raw = consoleInp.value.trim();

      if (!raw) return;



      consoleHistory.innerHTML += `

        <div style="color:#e2e8f0;margin-top:8px">➔ [JSON-RPC REQUEST]:</div>

        <pre style="background:#090d16;border:1px solid #334155;padding:6px;border-radius:4px;color:#cbd5e1;font-size:10.5px;white-space:pre-wrap">${raw}</pre>

      `;

      consoleInp.value = '';

      consoleHistory.scrollTop = consoleHistory.scrollHeight;



      try {

        const resp = await window.PacketTracerMCP.handleJsonRpc(raw);

        consoleHistory.innerHTML += `

          <div style="color:#22c55e;margin-top:4px">◀ [JSON-RPC RESPONSE]:</div>

          <pre style="background:#090d16;border:1px solid #1e293b;padding:8px;border-radius:4px;color:#38bdf8;font-size:10.5px;max-height:220px;overflow-y:auto;white-space:pre-wrap">${JSON.stringify(resp, null, 2)}</pre>

        `;

        this.canvasRenderer?.render?.();

        this.updateOutlinerUI?.();

        this.updateSceneStats?.();

        if (this.canvasRenderer?.zoomFit) this.canvasRenderer.zoomFit();

      } catch (e) {

        consoleHistory.innerHTML += `<div style="color:#ef4444">Error en JSON-RPC: ${e.message}</div>`;

      }

      consoleHistory.scrollTop = consoleHistory.scrollHeight;

    };



    sendBtn?.addEventListener('click', handleSendRPC);

    consoleInp?.addEventListener('keydown', (e) => {

      if (e.key === 'Enter') handleSendRPC();

    });

  }



  // Backwards compatibility alias

  onNodeSelected(node, isMulti = false) {

    if (this.activeTool === 'pdu-simple' && node) {
      if (!this.pduSourceNode) {
        this.pduSourceNode = node;
        this.soundEngine?.playPduSend?.();
        this._showToast(`📍 Origen PDU: ${node.name}. Haz clic en el dispositivo DESTINO para enviar ICMP.`, 'info');
        return;
      } else {
        const srcNode = this.pduSourceNode;
        const dstNode = node;
        this.pduSourceNode = null; // Always reset so the tool never gets stuck

        if (srcNode.id === dstNode.id) {
          this._showToast('⚠️ Selecciona un nodo destino diferente al origen.', 'warning');
          return;
        }

        try {
          const srcIf = Object.values(srcNode.interfaces).find(i => i.ip && i.status === 'UP')
            || Object.values(srcNode.interfaces).find(i => i.ip)
            || Object.values(srcNode.interfaces)[0];
          const srcIp = srcIf?.ip || 'Sin IP configurada';
          const srcMac = srcIf?.mac || '00:00:00:00:00:00';

          const dstIf = Object.values(dstNode.interfaces).find(i => i.ip && i.status === 'UP')
            || Object.values(dstNode.interfaces).find(i => i.ip)
            || Object.values(dstNode.interfaces)[0];
          const targetIp = dstIf?.ip;
          const dstMac = dstIf?.mac || '00:00:00:00:00:00';
          let pingRes = null;

          if (targetIp) {
            pingRes = this.engine.startPing(srcNode.id, targetIp);
            if (!pingRes.inFlight) {
              this._showToast(pingRes.msg, pingRes.success ? 'success' : 'error');
              if (!pingRes.success) this.soundEngine?.playPingFail?.();
            }
          } else {
            pingRes = this.engine.startPing(srcNode.id, '0.0.0.0');
            this._showToast(`⚠️ ${dstNode.name} no tiene dirección IP configurada.`, 'warning');
            this.soundEngine?.playPingFail?.();
          }

          const isInFlight = Boolean(targetIp && pingRes?.inFlight);
          this._lastPduWidgetCtx = {
            src: srcNode.name,
            srcIp,
            srcMac,
            dst: dstNode.name,
            dstIp: targetIp || 'Sin IP asignada',
            dstMac
          };
          this.showPduFloatingWidget({
            time: ((this.engine.simTime || (Date.now() % 100000) / 1000)).toFixed(2) + 's',
            src: srcNode.name,
            srcIp: srcIp,
            srcMac: srcMac,
            dst: dstNode.name,
            dstIp: targetIp || 'Sin IP asignada',
            dstMac: dstMac,
            proto: 'ICMP',
            operation: isInFlight
              ? '⏳ Echo Request en tránsito...'
              : (targetIp ? 'Echo Request ➔ Timeout / Inalcanzable' : 'Error: Destino sin IP'),
            detail: isInFlight
              ? `Enviando paquete ICMP salto a salto desde ${srcNode.name} (${srcIp}) hacia ${dstNode.name} (${targetIp})...`
              : (pingRes?.msg || `Fallo de comunicación hacia ${dstNode.name}.`),
            success: isInFlight ? null : false
          });
          this.updatePacketInspectorUI();
          this.canvasRenderer?.render?.();
        } catch (err) {
          console.error('Error enviando PDU:', err);
          this._showToast('Error en simulación PDU: ' + err.message, 'error');
        }
        return;
      }
    }

    if (this.activeTool === 'inspect' && node) {

      this.openDeviceDialog(node);

      return;

    }



    if (this.activeTool === 'delete' && node) {
      this.confirmDeleteNodes([node.id]);
      return;
    }



    if (!isMulti) {

      this.canvasRenderer.selectedNodes.clear();

    }

    this.canvasRenderer.selectedNodes.add(node.id);

    this.selectedNode = node;

    this.updatePropertiesUI(node);

    this.updateOutlinerUI();

    this.canvasRenderer.render();

  }



  onNodeDeselected() {

    this.selectedNode = null;

    this.canvasRenderer.selectedNodes.clear();

    const propSection = document.getElementById('blender-properties-section');

    const outlinerSection = document.getElementById('blender-outliner-section') || document.querySelector('.blender-outliner-section');

    if (propSection) {

      propSection.style.display = 'none';

      propSection.classList.add('empty-selection');

    }

    if (outlinerSection) {

      outlinerSection.style.display = 'flex';

      outlinerSection.classList.add('full-height');

    }

    const propActive = document.getElementById('prop-active-node-container');

    const propEmpty = document.getElementById('prop-empty-state');

    if (propActive) propActive.classList.add('hidden');

    if (propEmpty) propEmpty.classList.remove('hidden');

    this.updateOutlinerUI();

    this.canvasRenderer.render();

  }



  initBlenderUI() {

    // 1. Latia Workspace Tabs (modal tabs only flash on click, never stay stuck selected after close)
    const wsTabs = document.querySelectorAll('.blender-ws-tab');
    wsTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const ws = tab.dataset.ws;
        wsTabs.forEach(t => t.classList.remove('active'));
        if (ws === 'logical' || ws === 'physical') {
          tab.classList.add('active');
        } else {
          // Brief click feedback, then clear so tab never remains stuck active when modal closes/minimizes
          tab.classList.add('active');
          setTimeout(() => tab.classList.remove('active'), 180);
        }

        if (ws === 'logical') {
          this.switchWorkspaceView('logical');
        } else if (ws === 'physical') {
          this.switchWorkspaceView('physical');
        } else if (ws === 'subnet') {
          this.switchWorkspaceView('logical');
          this.openSubnetCalcModal();
        } else if (ws === 'wireshark') {
          this.openWiresharkModal();
        } else if (ws === 'cli') {
          this.switchWorkspaceView('logical');
          if (this.selectedNode) {
            this.openDeviceDialog(this.selectedNode);
            document.querySelector('.dev-dialog-tab[data-devtab="cli"]')?.click();

          } else {

            const firstNode = Array.from(this.engine.nodes.values())[0];

            if (firstNode) {

              this.onNodeSelected(firstNode);

              this.openDeviceDialog(firstNode);

              document.querySelector('.dev-dialog-tab[data-devtab="cli"]')?.click();

            } else {

              window.jaspeModal.alert('Añade un router o switch para acceder a la consola Cisco IOS.', 'Consola Cisco IOS');

            }

          }

        } else if (ws === 'labs') {

          this.openGuidedLabsModal();

        }

      });

    });



    // 2. Outliner search filter

    const searchInp = document.getElementById('outliner-search-input');

    if (searchInp) {

      searchInp.addEventListener('input', (e) => {

        this.updateOutlinerUI(e.target.value.toLowerCase().trim());

      });

    }



    // 3. Properties Panel Tab switching & filtering

    const propTabs = document.querySelectorAll('.blender-prop-tab-btn');

    propTabs.forEach(tab => {

      tab.addEventListener('click', () => {

        propTabs.forEach(t => t.classList.remove('active'));

        tab.classList.add('active');

        const target = tab.dataset.proptab; // 'transform', 'network', 'actions'

        const boxes = document.querySelectorAll('.blender-panel-box');

        boxes.forEach(box => {

          const p = box.dataset.panel;

          if (target === 'transform') {

            box.style.display = (p === 'transform' || p === 'device') ? 'block' : 'none';

          } else if (target === 'network') {

            box.style.display = (p === 'network') ? 'block' : 'none';

          } else if (target === 'actions') {

            box.style.display = (p === 'actions') ? 'block' : 'none';

          } else {

            box.style.display = 'block';

          }

        });

      });

    });



    // Accordion collapse/expand for property boxes

    document.querySelectorAll('.blender-panel-header').forEach(hdr => {

      hdr.style.cursor = 'pointer';

      hdr.addEventListener('click', (e) => {

        if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') return;

        const box = hdr.closest('.blender-panel-box');

        const body = box?.querySelector('.blender-panel-body');

        const chevron = hdr.querySelector('.chevron');

        if (body) {

          const isClosed = body.style.display === 'none';

          body.style.display = isClosed ? 'block' : 'none';

          if (chevron) chevron.innerText = isClosed ? '▼' : '▶';

        }

      });

    });



    // 4. Live Transform X and Y inputs

    const propX = document.getElementById('prop-node-x');

    const propY = document.getElementById('prop-node-y');

    if (propX && propY) {

      const handleCoordChange = () => {

        if (!this.selectedNode) return;

        const newX = parseFloat(propX.value);

        const newY = parseFloat(propY.value);

        if (!isNaN(newX)) this.selectedNode.x = newX;

        if (!isNaN(newY)) this.selectedNode.y = newY;

        this.canvasRenderer.render();

      };

      propX.addEventListener('input', handleCoordChange);

      propY.addEventListener('input', handleCoordChange);

      propX.addEventListener('change', () => this.saveUndoSnapshot());

      propY.addEventListener('change', () => this.saveUndoSnapshot());

    }



    // 5. Device Name and Hostname

    const propName = document.getElementById('prop-node-name');

    const propHostname = document.getElementById('prop-node-hostname');

    if (propName) {

      propName.addEventListener('input', () => {

        if (this.selectedNode) {

          this.selectedNode.name = propName.value.trim() || this.selectedNode.name;

          this.updateOutlinerUI();

          this.canvasRenderer.render();

        }

      });

      propName.addEventListener('change', () => this.saveUndoSnapshot());

    }

    if (propHostname) {

      propHostname.addEventListener('input', () => {

        if (this.selectedNode) {

          this.selectedNode.cliState.hostname = propHostname.value.trim() || this.selectedNode.cliState.hostname;

        }

      });

      propHostname.addEventListener('change', () => this.saveUndoSnapshot());

    }



    // 6. Power Switch Toggle in Properties Panel

    const propPower = document.getElementById('prop-btn-power');

    if (propPower) {

      propPower.addEventListener('click', (e) => {

        e.preventDefault();

        e.stopPropagation();

        if (this.selectedNode) {

          this.toggleNodePower(this.selectedNode);

        }

      });

    }



    // 7. Interfaces IP Apply Button

    const propIfaceSel = document.getElementById('prop-select-interface');

    const propIp = document.getElementById('prop-input-ip');

    const propSubnet = document.getElementById('prop-input-subnet');

    const propApplyIp = document.getElementById('prop-btn-apply-ip');



    if (propIfaceSel) {

      propIfaceSel.addEventListener('change', () => {

        if (!this.selectedNode) return;

        const iface = this.selectedNode.interfaces[propIfaceSel.value];

        if (iface) {

          propIp.value = iface.ip || '';

          propSubnet.value = iface.subnet || '255.255.255.0';

        }

      });

    }



    if (propApplyIp) {

      propApplyIp.addEventListener('click', () => {

        if (!this.selectedNode || !propIfaceSel.value) return;

        const portName = propIfaceSel.value;

        const iface = this.selectedNode.interfaces[portName];

        if (iface) {

          this.saveUndoSnapshot();

          iface.ip = propIp.value.trim();

          iface.subnet = propSubnet.value.trim();
          iface.mask = iface.subnet;

          iface.status = 'UP';

          this.updateDiagnosticsUI();

          this._showToast(`✅ Interfaz ${portName} configurada con IP ${iface.ip}`, 'success');

        }

      });

    }



    // 8. Quick Actions Buttons in Properties

    document.getElementById('prop-btn-open-dialog')?.addEventListener('click', () => {

      if (this.selectedNode) this.openDeviceDialog(this.selectedNode);

    });



    document.getElementById('prop-btn-open-cli')?.addEventListener('click', () => {

      if (this.selectedNode) {

        this.openDeviceDialog(this.selectedNode);

        document.querySelector('.dev-dialog-tab[data-devtab="cli"]')?.click();

      }

    });



    document.getElementById('prop-btn-delete')?.addEventListener('click', () => {
      if (!this.selectedNode) return;
      this.confirmDeleteNodes([this.selectedNode.id]);
    });



    // 9. Template dropdown items in Top Menu

    document.querySelectorAll('[data-template]').forEach(item => {

      item.addEventListener('click', (e) => {

        e.preventDefault();
        if (this.canvasRenderer?.isModificationBlocked?.()) {
          this.canvasRenderer._notifyModificationBlocked();
          return;
        }

        this.saveUndoSnapshot();

        const tpl = item.dataset.template;

        TopologyTemplates.loadTemplate(this.engine, tpl);

        this.selectedNode = null;

        this.updatePropertiesUI(null);

        this.updateOutlinerUI();

        this.updateSceneStats();

        this.updateDiagnosticsUI();

        this.canvasRenderer.zoomFit();

        this._showToast(`🌐 Plantilla '${tpl}' cargada con éxito.`, 'success');
        window.collaborationEngine?.pushLocalTopologyChange?.();

      });

    });

  }



  // =========================================================

  // COPY / PASTE / DUPLICATE / DELETE SELECTED

  // =========================================================



  copySelectedNodes() {

    this.clipboard = [];

    this.canvasRenderer.selectedNodes.forEach(id => {

      const node = this.engine.nodes.get(id);

      if (node) {

        this.clipboard.push({

          typeKey: this._getTypeKeyForNode(node),

          name: node.name,

          x: node.x,

          y: node.y,

          cliHostname: node.cliState.hostname,

          interfaces: JSON.parse(JSON.stringify(node.interfaces))

        });

      }

    });

    if (this.clipboard.length > 0) {

      this._showToast(`📋 ${this.clipboard.length} dispositivo(s) copiado(s).`, 'success');

    }

  }



  pasteNodes() {
    if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
      this.canvasRenderer._notifyModificationBlocked();
      return;
    }

    if (this.clipboard.length === 0) return;

    this.saveUndoSnapshot();

    this.canvasRenderer.selectedNodes.clear();

    const offset = 60;

    this.clipboard.forEach(snap => {

      const newNode = this.engine.createNode(snap.typeKey, snap.x + offset, snap.y + offset);

      // Restore IPs but not connections

      Object.keys(snap.interfaces).forEach(portName => {

        if (newNode.interfaces[portName]) {

          newNode.interfaces[portName].ip = snap.interfaces[portName].ip;

          newNode.interfaces[portName].subnet = snap.interfaces[portName].subnet;

          newNode.interfaces[portName].gateway = snap.interfaces[portName].gateway;

        }

      });

      this.canvasRenderer.selectedNodes.add(newNode.id);

      this.selectedNode = newNode;

    });

    this.updatePropertiesUI(this.selectedNode);

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();

    this._showToast(`📋 ${this.clipboard.length} dispositivo(s) pegado(s).`, 'success');

  }



  duplicateSelectedNodes() {

    this.copySelectedNodes();

    this.pasteNodes();

  }



  _syncPowerUI(node, isTickOnly = false) {
    if (!node) return;
    const isBooting = (node.bootState === 'booting');
    if (!isTickOnly && document.getElementById('physical-view')?.classList.contains('active')) {
      if (this.physicalRenderer?.currentMode === 'rack') {
        this.physicalRenderer.update2DDeviceState?.(node);
      } else if (this.physicalRenderer?.currentMode === 'rack3d') {
        this.physicalRenderer.update3DDeviceState?.(node);
      }
    }

    // 1. Properties Panel power button — ONLY update if this node is the currently selected node!
    const isSelected = Boolean(this.selectedNode && this.selectedNode.id === node.id);
    const propPower = isSelected ? document.getElementById('prop-btn-power') : null;
    if (propPower) {
      if (isBooting) {
        propPower.classList.remove('active');
        propPower.innerText = `⏳ ${node.bootDots || 'Encendiendo...'}`;
        propPower.style.setProperty('background-color', 'rgba(234, 179, 8, 0.28)', 'important');
        propPower.style.setProperty('border-color', '#eab308', 'important');
        propPower.style.setProperty('color', '#fef08a', 'important');
      } else {
        propPower.classList.toggle('active', Boolean(node.powerOn));
        propPower.innerText = node.powerOn ? '⚡ ON / ENCENDIDO' : '🔌 OFF / APAGADO';
        if (node.powerOn) {
          propPower.style.setProperty('background-color', 'rgba(78, 180, 93, 0.25)', 'important');
          propPower.style.setProperty('border-color', 'var(--blender-green)', 'important');
          propPower.style.setProperty('color', '#a7f3d0', 'important');
        } else {
          propPower.style.setProperty('background-color', 'rgba(211, 60, 60, 0.25)', 'important');
          propPower.style.setProperty('border-color', 'var(--blender-red)', 'important');
          propPower.style.setProperty('color', '#fca5a5', 'important');
        }
      }
    }

    // 2. Hardware Dialog power button (never recreate WebGL 3D scene during boot dot ticks!)
    const devWin = this.ciscoDeviceDialogManager?.windows.get(node?.id);
    if (devWin) {
      const winPowerBtn = devWin.get('btn-hw-power-toggle');
      if (winPowerBtn) devWin.updatePowerButtonState(winPowerBtn);
      if (!isTickOnly) devWin.renderPhysical();
    }

    const hwPower = isSelected ? document.getElementById('btn-hw-power-toggle') : null;
    if (hwPower) {
      if (isBooting) {
        hwPower.classList.remove('active');
        hwPower.innerText = `⏳ ${node.bootDots || 'Encendiendo...'}`;
        hwPower.style.setProperty('background-color', 'rgba(234, 179, 8, 0.28)', 'important');
        hwPower.style.setProperty('border-color', '#eab308', 'important');
        hwPower.style.setProperty('color', '#fef08a', 'important');
      } else {
        hwPower.classList.toggle('active', Boolean(node.powerOn));
        hwPower.innerText = node.powerOn ? '⚡ ON / ENCENDIDO' : '🔌 OFF / APAGADO';
        if (node.powerOn) {
          hwPower.style.setProperty('background-color', 'rgba(78, 180, 93, 0.25)', 'important');
          hwPower.style.setProperty('border-color', 'var(--blender-green)', 'important');
          hwPower.style.setProperty('color', '#a7f3d0', 'important');
        } else {
          hwPower.style.setProperty('background-color', 'rgba(211, 60, 60, 0.25)', 'important');
          hwPower.style.setProperty('border-color', 'var(--blender-red)', 'important');
          hwPower.style.setProperty('color', '#fca5a5', 'important');
        }
      }
    }

  }

  toggleNodePower(node = this.selectedNode) {
    if (typeof node === 'string') {
      node = this.engine.nodes.get(node) || (Array.isArray(this.engine.nodes) ? this.engine.nodes.find(n => n.id === node) : null);
    }
    if (!node) return;
    this.saveUndoSnapshot();

    if (node.bootTimer) {
      clearTimeout(node.bootTimer);
      node.bootTimer = null;
    }
    if (node.bootInterval) {
      clearInterval(node.bootInterval);
      node.bootInterval = null;
    }

    // If currently ON or BOOTING -> Power OFF immediately
    if (node.powerOn || node.bootState === 'booting') {
      node.bootState = 'off';
      node.powerOn = false;
      node.bootDots = '';
      try { this.soundEngine?.playPowerSwitch?.(); } catch (e) { }

      this._syncPowerUI(node);
      this.engine.updateLinkStatuses();
      this.updateDiagnosticsUI();
      this.canvasRenderer?.render();
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
      this._showToast(`🔌 ${node.name} apagado (Power OFF)`, 'warning');
      return;
    }

    // Power ON with Realistic Booting Cycle (POST + Firmware / IOS Decompression)
    node.bootState = 'booting';
    node.powerOn = false;
    let dotCount = 1;
    node.bootDots = 'Encendiendo.';
    try { this.soundEngine?.playPowerSwitch?.(); } catch (e) { }

    const isRouter = node.category === 'routers' || (node.type && node.type.toLowerCase().includes('router'));
    const isSwitch = node.category === 'switches' || (node.type && node.type.toLowerCase().includes('switch'));
    const isModem = node.type && (node.type.toLowerCase().includes('modem') || node.type.toLowerCase().includes('wrt'));
    const isServer = node.category === 'servers' || node.type === 'server';
    const isAP = node.category === 'wireless' || (node.type && (node.type.toLowerCase().includes('ap') || node.type.toLowerCase().includes('access_point')));

    // Tiempos reales basados en hardware real Cisco / Enterprise
    let bootDuration = 18000; // PCs y laptops: ~18s (UEFI POST + OS)
    if (isRouter) bootDuration = 65000; // Routers Cisco ISR: ~65s (POST, ROMmon, descompresión IOS DRAM, NVRAM)
    else if (isSwitch) bootDuration = 48000; // Switches Cisco Catalyst: ~48s (POST ASIC, prueba memoria, STP init)
    else if (isServer) bootDuration = 52000; // Servidores: ~52s (POST, RAID init, demonios)
    else if (isAP) bootDuration = 9000; // Puntos de Acceso: 9.0s (Calibración de radio 2.4/5GHz y firmware)
    else if (isModem) bootDuration = 22000; // Módems: ~22s (DOCSIS / RF sync)

    this._syncPowerUI(node);
    this.engine.updateLinkStatuses();
    this.canvasRenderer?.render();
    window.collaborationEngine?.pushLocalTopologyChange?.(true);
    this._showToast(`⏳ ${node.name}: Ejecutando POST de hardware e inicializando sistema...`, 'info');

    // 3 Dots Animation loop (lightweight tick: never rebuilds WebGL 3D scenes)
    node.bootInterval = setInterval(() => {
      dotCount = (dotCount % 3) + 1;
      node.bootDots = 'Encendiendo' + '.'.repeat(dotCount);
      this._syncPowerUI(node, true);
      this.canvasRenderer?.render();
    }, 320);

    node.bootTimer = setTimeout(() => {
      if (node.bootInterval) {
        clearInterval(node.bootInterval);
        node.bootInterval = null;
      }
      node.bootTimer = null;
      node.bootState = 'ready';
      node.powerOn = true;
      node.bootDots = '';

      this._syncPowerUI(node);
      this.engine.updateLinkStatuses();
      this.updateDiagnosticsUI();
      this.canvasRenderer?.render();
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
      try { this.soundEngine?.playPingSuccess?.(); } catch (e) { }
      this._showToast(`⚡ ${node.name} encendido y operativo (POST OK).`, 'success');
    }, bootDuration);
  }



  deleteNode(nodeId) {
    if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
      this.canvasRenderer._notifyModificationBlocked();
      return;
    }

    if (!nodeId || !this.engine.nodes.has(nodeId)) return;

    const node = this.engine.nodes.get(nodeId);

    const nodeName = node.name;

    this.saveUndoSnapshot();

    this.engine.deleteNode(nodeId);
    this.ciscoDeviceDialogManager?.destroyWindow(nodeId);

    this.canvasRenderer.selectedNodes.delete(nodeId);

    if (this.selectedNode?.id === nodeId) {

      this.selectedNode = null;

      this.updatePropertiesUI(null);

    }

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();

    this.engine.updateLinkStatuses();

    this.canvasRenderer.render();

    if (this.physicalRenderer) this.physicalRenderer.render();

    this._showToast(`🗑 Dispositivo "${nodeName}" eliminado.`, 'info');

  }



  deleteLink(linkId) {
    if (this.canvasRenderer && !this.canvasRenderer.canConnectCables()) {
      this.canvasRenderer._notifyModificationBlocked();
      return;
    }

    this.saveUndoSnapshot();

    const ok = this.engine.deleteLink(linkId);

    if (ok) {

      this.updateSceneStats();

      this.updateDiagnosticsUI();

      this.engine.updateLinkStatuses();

      this.canvasRenderer.render();

      this._showToast('🗑 Enlace / Conexión eliminada.', 'info');

    }

  }



  deleteSelectedNodes() {
    if (this.canvasRenderer && !this.canvasRenderer.canAddNodes()) {
      this.canvasRenderer._notifyModificationBlocked();
      return;
    }

    let ids = [...this.canvasRenderer.selectedNodes];

    if (ids.length === 0 && this.selectedNode) {

      ids = [this.selectedNode.id];

    }

    if (ids.length === 0) return;

    this.confirmDeleteNodes(ids);
  }

  confirmDeleteNodes(ids) {
    const cleanIds = Array.from(new Set((ids || []).filter(Boolean)));
    if (cleanIds.length === 0) return;
    const isPlural = cleanIds.length > 1;
    const singleNode = !isPlural ? this.engine?.nodes?.get(cleanIds[0]) : null;
    const msg = isPlural
      ? `¿Seguro que desea eliminar los ${cleanIds.length} dispositivos seleccionados?`
      : `¿Seguro que desea eliminar el dispositivo "${singleNode?.name || 'seleccionado'}"?`;

    document.getElementById('jaspe-confirm-delete-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'jaspe-confirm-delete-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.65);backdrop-filter:blur(4px);z-index:9999999;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = `
      <div style="width:min(420px,92vw);background:var(--blender-dark-850,#181d24);border:1px solid var(--blender-border,#334155);border-top:3px solid #ef4444;border-radius:8px;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,0.6);color:var(--text-primary,#f8fafc);font-family:Inter,sans-serif;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <span style="font-size:20px">⚠️</span>
          <strong style="font-size:14px">Confirmar Eliminación</strong>
        </div>
        <p style="margin:0 0 16px 0;font-size:12.5px;color:var(--text-secondary,#cbd5e1);line-height:1.45">${msg}</p>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" id="jaspe-del-cancel" style="padding:7px 14px;border-radius:5px;border:1px solid var(--blender-border,#475569);background:var(--blender-dark-800,#1e293b);color:var(--text-primary,#f8fafc);font-size:12px;font-weight:600;cursor:pointer">Cancelar</button>
          <button type="button" id="jaspe-del-ok" style="padding:7px 14px;border-radius:5px;border:none;background:#dc2626;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer">Eliminar</button>
        </div>
      </div>
    `;
    overlay.querySelector('#jaspe-del-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('#jaspe-del-ok')?.addEventListener('click', () => {
      overlay.remove();
      this._executeDeleteNodes(cleanIds);
    });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  _executeDeleteNodes(ids) {
    this.saveUndoSnapshot();

    ids.forEach(id => this.deleteNode(id));

    this.canvasRenderer.selectedNodes.clear();

    this.selectedNode = null;

    this.updatePropertiesUI(null);

    this.updateOutlinerUI();

    this.updateSceneStats();

    this.updateDiagnosticsUI();

    this.engine.updateLinkStatuses();

    this.canvasRenderer.render();

    if (this.physicalRenderer) this.physicalRenderer.render();

    this._showToast(`🗑 ${ids.length} dispositivo(s) eliminado(s).`, 'info');

  }



  _getTypeKeyForNode(node) {

    // Try to find the DEVICE_TYPES key matching this node's type

    for (const key of Object.keys(DEVICE_TYPES)) {

      if (DEVICE_TYPES[key].type === node.type) return key;

    }

    return 'ROUTER_GENERIC';

  }



  // =========================================================

  // CONTEXT MENU

  // =========================================================



  initContextMenu() {

    const menu = document.getElementById('canvas-context-menu');

    if (!menu) return;



    // Close on any outside click

    document.addEventListener('click', (e) => {

      if (!menu.contains(e.target)) menu.classList.add('hidden');

    });



    menu.querySelector('#ctx-open-dialog')?.addEventListener('click', () => {

      if (this._ctxNode) this.openDeviceDialog(this._ctxNode);

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-open-cli')?.addEventListener('click', () => {

      if (this._ctxNode) {

        this.openDeviceDialog(this._ctxNode);

        document.querySelector('.dev-dialog-tab[data-devtab="cli"]')?.click();

      }

      menu.classList.add('hidden');

    });


    menu.querySelector('#ctx-toggle-fault')?.addEventListener('click', () => {
      if (this._ctxLink) {
        this.engine.toggleLinkFault(this._ctxLink.id);
        this.canvasRenderer?.draw();
      }
      menu.classList.add('hidden');
    });

    menu.querySelector('#ctx-open-nmap')?.addEventListener('click', () => {

      if (this._ctxNode) {

        const ip = Object.values(this._ctxNode.interfaces || {})[0]?.ip;

        this.openNmapScannerModal(ip && ip !== '0.0.0.0' ? ip : null);

      } else {

        this.openNmapScannerModal();

      }

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-copy')?.addEventListener('click', () => {

      this.copySelectedNodes();

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-paste')?.addEventListener('click', () => {

      this.pasteNodes();

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-duplicate')?.addEventListener('click', () => {

      if (this._ctxNode) {

        this.canvasRenderer.selectedNodes.clear();

        this.canvasRenderer.selectedNodes.add(this._ctxNode.id);

      }

      this.duplicateSelectedNodes();

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-delete')?.addEventListener('click', () => {

      if (this._ctxNode) {

        this.confirmDeleteNodes([this._ctxNode.id]);

      } else {

        this.deleteSelectedNodes();

      }

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-auto-ip')?.addEventListener('click', () => {

      if (this._ctxNode) {

        this.saveUndoSnapshot();

        this.engine.autoAssignIP(this._ctxNode.id);

        this.updatePropertiesUI(this._ctxNode);

        this.updateDiagnosticsUI();

        this._showToast('🌐 IP auto-asignada.', 'success');

      }

      menu.classList.add('hidden');

    });

    menu.querySelector('#ctx-add-note')?.addEventListener('click', () => {
      if (this._ctxWorldPos && window.canvasTextAndTables) {
        window.canvasTextAndTables.addTextAt(Math.round(this._ctxWorldPos.x), Math.round(this._ctxWorldPos.y), '', true);
      }
      menu.classList.add('hidden');
    });



    menu.querySelector('#ctx-select-all')?.addEventListener('click', () => {

      this.canvasRenderer.selectedNodes.clear();

      this.engine.nodes.forEach(n => this.canvasRenderer.selectedNodes.add(n.id));

      this.updateOutlinerUI();

      menu.classList.add('hidden');

    });



    menu.querySelector('#ctx-clear-all')?.addEventListener('click', () => {

      menu.classList.add('hidden');

      document.getElementById('menu-clear')?.click();

    });

  }



  showContextMenu(clientX, clientY, node, worldX, worldY) {

    this._ctxNode = node;

    this._ctxWorldPos = { x: worldX || 200, y: worldY || 200 };

    const menu = document.getElementById('canvas-context-menu');

    if (!menu) return;



    const targetLink = this.canvasRenderer?.getLinkAtWorld(this._ctxWorldPos.x, this._ctxWorldPos.y);
    this._ctxLink = targetLink;
    const faultBtn = menu.querySelector('#ctx-toggle-fault');
    const faultText = menu.querySelector('#ctx-toggle-fault-text');
    if (faultBtn) {
      if (targetLink) {
        faultBtn.style.display = 'flex';
        if (faultText) faultText.innerText = targetLink.isFaulted ? '🔌 Restaurar Enlace Físico' : '✂️ Cortar Enlace (Simular Falla)';
      } else {
        faultBtn.style.display = 'none';
      }
    }

    // Update menu item states

    const nodeItems = menu.querySelectorAll('.ctx-requires-node');

    nodeItems.forEach(el => {

      el.classList.toggle('ctx-disabled', !node);

    });



    menu.classList.remove('hidden');



    // Position within viewport

    const menuW = 190;

    const menuH = menu.offsetHeight || 240;

    let posX = clientX;

    let posY = clientY;

    if (posX + menuW > window.innerWidth) posX = window.innerWidth - menuW - 8;

    if (posY + menuH > window.innerHeight) posY = window.innerHeight - menuH - 8;

    menu.style.left = posX + 'px';

    menu.style.top = posY + 'px';

  }



  // =========================================================

  // TOAST NOTIFICATIONS

  // =========================================================



  _showToast(message, type = 'info') {

    let container = document.getElementById('toast-container');

    if (!container) {

      container = document.createElement('div');

      container.id = 'toast-container';

      document.body.appendChild(container);

    }

    const toast = document.createElement('div');

    toast.className = `pt-toast pt-toast-${type}`;

    toast.textContent = message;

    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {

      toast.classList.remove('show');

      setTimeout(() => toast.remove(), 300);

    }, 3000);

  }



  syncTransformInputs(node) {

    if (this.selectedNode && this.selectedNode.id === node.id) {

      const propX = document.getElementById('prop-node-x');

      const propY = document.getElementById('prop-node-y');

      if (propX && document.activeElement !== propX) propX.value = Math.round(node.x);

      if (propY && document.activeElement !== propY) propY.value = Math.round(node.y);

    }

  }



  updatePropertiesUI(node) {

    const propSection = document.getElementById('blender-properties-section') || document.querySelector('.blender-properties-section');

    const outlinerSection = document.querySelector('.blender-outliner-section');

    const emptyState = document.getElementById('prop-empty-state');

    const activeContainer = document.getElementById('prop-active-node-container');

    if (!emptyState || !activeContainer) return;



    if (!node) {

      if (propSection) {

        propSection.style.display = 'none';

        propSection.classList.add('empty-selection');

      }

      if (outlinerSection) {

        outlinerSection.style.display = 'flex';

        outlinerSection.classList.add('full-height');

      }

      emptyState.classList.remove('hidden');

      activeContainer.classList.add('hidden');

      return;

    }



    // Node is selected: Properties covers the sidebar completely

    if (outlinerSection) {

      outlinerSection.style.display = 'none';

    }

    if (propSection) {

      propSection.style.display = 'flex';

      propSection.style.height = '100%';

      propSection.classList.remove('empty-selection');

    }

    const navTitle = document.getElementById('prop-nav-device-title');

    if (navTitle) {

      navTitle.innerText = node.name || 'Propiedades';

    }

    emptyState.classList.add('hidden');

    activeContainer.classList.remove('hidden');



    // Values

    const xInp = document.getElementById('prop-node-x');

    if (xInp) xInp.value = Math.round(node.x);

    const yInp = document.getElementById('prop-node-y');

    if (yInp) yInp.value = Math.round(node.y);

    const nameInp = document.getElementById('prop-node-name');

    if (nameInp) nameInp.value = node.name;

    const hostInp = document.getElementById('prop-node-hostname');

    if (hostInp) hostInp.value = node.cliState?.hostname || node.name;

    const badgeModel = document.getElementById('prop-badge-model');

    if (badgeModel) badgeModel.innerText = node.modelName || node.type.toUpperCase();



    const powerBtn = document.getElementById('prop-btn-power');

    if (powerBtn) {

      powerBtn.classList.toggle('active', Boolean(node.powerOn));

      powerBtn.innerText = node.powerOn ? 'ON / ENCENDIDO' : 'OFF / APAGADO';

      if (node.powerOn) {

        powerBtn.style.setProperty('background-color', 'rgba(78, 180, 93, 0.25)', 'important');

        powerBtn.style.setProperty('border-color', 'var(--blender-green)', 'important');

        powerBtn.style.setProperty('color', '#a7f3d0', 'important');

      } else {

        powerBtn.style.setProperty('background-color', 'rgba(211, 60, 60, 0.25)', 'important');

        powerBtn.style.setProperty('border-color', 'var(--blender-red)', 'important');

        powerBtn.style.setProperty('color', '#fca5a5', 'important');

      }

    }



    // Populate interface select

    const ifaceSel = document.getElementById('prop-select-interface');

    const propIp = document.getElementById('prop-input-ip');

    const propSubnet = document.getElementById('prop-input-subnet');

    if (ifaceSel) {

      ifaceSel.innerHTML = Object.keys(node.interfaces).map(p => `<option value="${p}">${p}</option>`).join('');

      const firstIface = Object.values(node.interfaces)[0];

      if (firstIface) {

        if (propIp) propIp.value = firstIface.ip || '';

        if (propSubnet) propSubnet.value = firstIface.subnet || '255.255.255.0';

      }

    }

  }



  updateOutlinerUI(filterQuery = '') {
    const container = document.getElementById('outliner-tree-container');
    if (!container) return;

    const nodes = Array.from(this.engine.nodes.values());
    const links = this.engine.links || [];

    const q = filterQuery.toLowerCase().trim();
    const filteredNodes = q
      ? nodes.filter(n => {
        const ipMatch = Object.values(n.interfaces || {}).some(ifc => (ifc.ip || '').includes(q));
        return n.name.toLowerCase().includes(q) ||
          (n.modelName || n.type || '').toLowerCase().includes(q) ||
          (n.category || '').toLowerCase().includes(q) ||
          ipMatch;
      })
      : nodes;

    let html = '';

    const renderNodeItem = (n, tag) => {
      const isSel = (this.selectedNode && this.selectedNode.id === n.id);
      const iconSvg = (typeof getDeviceVectorSVG === 'function')
        ? getDeviceVectorSVG(n.type, n.name, n.color, 14)
        : '';
      return `
        <div class="outliner-tree-node ${isSel ? 'selected' : ''}" data-nodeid="${n.id}">
          <span class="outliner-node-icon">${iconSvg}</span>
          <span class="outliner-node-label" title="${n.name} (${n.modelName || n.type})">${n.name}</span>
          <div class="outliner-node-actions">
            <span class="outliner-tag" title="${tag}">${tag}</span>
          </div>
        </div>
      `;
    };

    // Category 1: Routers Cisco
    const routers = filteredNodes.filter(n => n.category === 'routers' || (n.type && n.type.includes('router')));
    if (routers.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:var(--blender-orange);text-transform:uppercase;letter-spacing:0.3px">
          Routers Cisco (${routers.length})
        </div>
      `;
      routers.forEach(n => { html += renderNodeItem(n, 'ISR'); });
    }

    // Category 2: Switches & Conmutadores
    const switches = filteredNodes.filter(n => n.category === 'switches' || (n.type && n.type.includes('switch')));
    if (switches.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:var(--blender-green);text-transform:uppercase;letter-spacing:0.3px">
          Switches & Conmutadores (${switches.length})
        </div>
      `;
      switches.forEach(n => { html += renderNodeItem(n, n.layer === 3 ? 'L3' : 'L2'); });
    }

    // Category 3: Servidores Corporativos
    const servers = filteredNodes.filter(n => n.type && (n.type.includes('server') || n.type.includes('servidor')));
    if (servers.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:0.3px">
          Servidores Corporativos (${servers.length})
        </div>
      `;
      servers.forEach(n => { html += renderNodeItem(n, 'Server'); });
    }

    // Category 4: Dispositivos Finales (PCs, Laptops, Teléfonos, etc.)
    const hosts = filteredNodes.filter(n => {
      const t = (n.type || '').toLowerCase();
      return (t.includes('pc') || t.includes('laptop') || t.includes('phone') || t.includes('printer') || t.includes('tablet') || t.includes('smart') || t.includes('tv')) && !t.includes('server');
    });
    if (hosts.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:var(--blender-blue);text-transform:uppercase;letter-spacing:0.3px">
          Dispositivos Finales (${hosts.length})
        </div>
      `;
      hosts.forEach(n => { html += renderNodeItem(n, 'Host'); });
    }

    // Category 5: Inalámbricos & IoT
    const iot = filteredNodes.filter(n => {
      const c = (n.category || '').toLowerCase();
      const t = (n.type || '').toLowerCase();
      return c === 'wireless' || c === 'iot' || t.includes('ap') || t.includes('aironet') || t.includes('wlc') || t.includes('sensor') || t.includes('siren') || t.includes('mcu') || t.includes('sbc') || t.includes('iot');
    });
    if (iot.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:#f59e0b;text-transform:uppercase;letter-spacing:0.3px">
          Inalámbricos & IoT (${iot.length})
        </div>
      `;
      iot.forEach(n => { html += renderNodeItem(n, 'IoT'); });
    }

    // Category 6: Seguridad, Módems & WAN
    const secWan = filteredNodes.filter(n => {
      const t = (n.type || '').toLowerCase();
      return t.includes('firewall') || t.includes('asa') || t.includes('modem') || t.includes('hub') || t.includes('bridge') || t.includes('cloud') || t.includes('wan') || t.includes('tower');
    });
    if (secWan.length > 0) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:#ec4899;text-transform:uppercase;letter-spacing:0.3px">
          Seguridad, Módems & WAN (${secWan.length})
        </div>
      `;
      secWan.forEach(n => { html += renderNodeItem(n, 'WAN'); });
    }

    // Group 7: Enlaces / Cables
    if (links.length > 0 && !q) {
      html += `
        <div class="outliner-cat-header" style="padding:5px 8px 3px;font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.3px">
          Enlaces Físicos (${links.length})
        </div>
      `;

      links.forEach(l => {
        const srcN = this.engine.nodes.get(l.srcNodeId);
        const dstN = this.engine.nodes.get(l.dstNodeId);
        if (srcN && dstN) {
          const isUp = Boolean(l.status === 'UP' && srcN.powerOn && dstN.powerOn);
          html += `
            <div class="outliner-tree-node" style="font-size:10.5px;color:var(--text-secondary)">
              <span class="outliner-node-icon">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="${isUp ? '#ea7600' : '#64748b'}" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              </span>
              <span class="outliner-node-label">${srcN.name} ↔ ${dstN.name}</span>
              <span style="font-size:9.5px;color:${isUp ? 'var(--blender-green)' : '#ef4444'};font-weight:700">${isUp ? 'UP' : 'DOWN'}</span>
            </div>
          `;
        }
      });
    }

    if (nodes.length === 0) {
      html = '<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:11px">Escena vacía. Añade dispositivos desde el dock.</div>';
    } else if (filteredNodes.length === 0 && q) {
      html = `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:11px">Sin resultados para "${q}".</div>`;
    }

    container.innerHTML = html;

    container.querySelectorAll('.outliner-tree-node[data-nodeid]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-nodeid');
        const node = this.engine.nodes.get(id);
        if (node) {
          this.onNodeSelected(node);
          this.canvasRenderer.render();
        }
      });
    });
  }

  updateDiagnosticsUI() {
    const list = document.getElementById('diagnostics-list');
    const badge = document.getElementById('error-count-badge');
    const sugBadge = document.getElementById('suggestion-count-badge');
    const allItems = this.engine.runDiagnostics ? this.engine.runDiagnostics() : [];
    const realErrors = allItems.filter(it => it.severity !== 'SUGGESTION');
    const suggestions = allItems.filter(it => it.severity === 'SUGGESTION');

    if (badge) badge.innerText = realErrors.length.toString();
    if (sugBadge) {
      sugBadge.innerText = suggestions.length.toString();
      sugBadge.style.display = suggestions.length > 0 ? 'inline-flex' : 'none';
    }
    if (!list) return;
    list.innerHTML = '';

    if (allItems.length === 0) {
      list.innerHTML = `
        <div class="diag-card success-card">
          <span class="diag-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </span>
          <div class="diag-info">
            <strong>Topología Saludable (Cisco CCIE Auditor)</strong>
            <p>No se han detectado conflictos de IP, bucles L2 ni interfaces desconectadas. Red 100% operativa.</p>
          </div>
        </div>
      `;
      return;
    }

    allItems.forEach(err => {
      const card = document.createElement('div');
      const isDanger = err.severity === 'DANGER';
      const isSuggestion = err.severity === 'SUGGESTION';
      card.className = `diag-card ${isSuggestion ? 'success-card' : (isDanger ? 'danger-card' : 'warning-card')}`;
      const iconSvg = isSuggestion
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`
        : (isDanger
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`);

      card.style.display = 'flex';
      card.style.alignItems = 'center';
      card.style.gap = '12px';
      card.innerHTML = `
        <span class="diag-icon">${iconSvg}</span>
        <div class="diag-info" style="flex:1">
          <strong>${err.title}</strong>
          <p>${err.description}</p>
        </div>
      `;

      const btnFix = document.createElement('button');
      btnFix.className = 'btn-diag-fix';
      btnFix.style.cssText = 'padding:6px 14px;background:#ea7600;color:#fff;border:none;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background 0.2s;flex-shrink:0;';
      btnFix.innerHTML = '⚡ Solucionar';
      btnFix.title = 'Resolver de forma automática y óptima según la topología';
      btnFix.addEventListener('click', (e) => {
        e.stopPropagation();
        btnFix.innerText = '⏳ Solucionando...';
        btnFix.disabled = true;
        setTimeout(() => {
          if (typeof err.fixAction === 'function') {
            err.fixAction();
          } else {
            this._autoFixDiagnosticError(err);
          }
          this.engine.updateLinkStatuses?.();
          this.updateDiagnosticsUI();
          this.canvasRenderer?.render();
          this._showToast(`✅ Problema resuelto: ${err.title}`, 'success');
        }, 350);
      });
      card.appendChild(btnFix);
      list.appendChild(card);
    });
  }

  initPacketFilterEvents() {
    if (this._filterEventsInited) return;
    this._filterEventsInited = true;

    const inp = document.getElementById('packet-filter-input');
    const btnApply = document.getElementById('btn-apply-pkt-filter');
    const btnClear = document.getElementById('btn-clear-pkt-filter');
    const presetBtns = document.querySelectorAll('.pkt-preset-btn');

    btnApply?.addEventListener('click', () => this.updatePacketInspectorUI());
    inp?.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') this.updatePacketInspectorUI();
    });

    btnClear?.addEventListener('click', () => {
      if (inp) inp.value = '';
      presetBtns.forEach(b => b.classList.remove('active'));
      document.querySelector('.pkt-preset-btn[data-filter=""]')?.classList.add('active');
      this.updatePacketInspectorUI();
    });

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (inp) inp.value = btn.getAttribute('data-filter') || '';
        this.updatePacketInspectorUI();
      });
    });
  }

  updatePacketInspectorUI() {
    this.initPacketFilterEvents?.();
    const listTbody = document.getElementById('packet-log-tbody');
    const badgeCount = document.getElementById('pkt-count-badge');
    const detailView = document.getElementById('packet-detail-view');
    const alertBox = document.getElementById('packet-security-alerts');

    let history = this.engine?.packetHistory || [];
    if (badgeCount) badgeCount.innerText = history.length.toString();

    // Security Attacks & Anomalies Real-Time Detection
    if (alertBox) {
      const ipMacMap = new Map();
      let arpAttack = null;
      let emiAttack = null;

      history.forEach(p => {
        if (p.type === 'ARP' && p.srcIp && p.srcMac && p.srcMac !== 'FF:FF:FF:FF:FF:FF') {
          if (!ipMacMap.has(p.srcIp)) ipMacMap.set(p.srcIp, new Set());
          ipMacMap.get(p.srcIp).add(p.srcMac);
          if (ipMacMap.get(p.srcIp).size > 1) {
            arpAttack = { ip: p.srcIp, macs: Array.from(ipMacMap.get(p.srcIp)) };
          }
        }
        if (p.errorReason && p.errorReason.includes('EMI')) {
          emiAttack = p.errorReason;
        }
      });

      if (arpAttack) {
        alertBox.classList.remove('hidden');
        alertBox.innerHTML = `<span style="font-size:14px">🚨</span> <strong>ALERTA DE SEGURIDAD (ARP Poisoning / Spoofing Detectado):</strong> Múltiples direcciones MAC (${arpAttack.macs.join(', ')}) reclamando la IP ${arpAttack.ip}. Se recomienda habilitar DAI (Dynamic ARP Inspection) y Port-Security.`;
      } else if (emiAttack) {
        alertBox.classList.remove('hidden');
        alertBox.innerHTML = `<span style="font-size:14px">⚡</span> <strong>ALERTA FÍSICA (Ruido Electromagnético Severo):</strong> Tramas UTP sufriendo corrupción de bits por motor/transformador. Se requiere apantallamiento en Tubo Metálico EMT.`;
      } else {
        alertBox.classList.add('hidden');
        alertBox.innerHTML = '';
      }
    }

    // Apply Wireshark Display Filter
    const filterQuery = (document.getElementById('packet-filter-input')?.value || '').trim().toLowerCase();
    if (filterQuery) {
      history = history.filter(pkt => {
        const ptype = (pkt.type || pkt.protocol || '').toLowerCase();
        const reason = (pkt.errorReason || '').toLowerCase();
        const status = (pkt.status || '').toLowerCase();
        const srcIp = (pkt.srcIp || '').toLowerCase();
        const dstIp = (pkt.dstIp || '').toLowerCase();

        if (filterQuery === 'icmp') return ptype.includes('icmp');
        if (filterQuery === 'arp') return ptype.includes('arp');
        if (filterQuery === 'dhcp') return ptype.includes('dhcp');
        if (filterQuery === 'emi' || filterQuery === 'error') return reason.includes('emi') || status.includes('err') || status === 'dropped';
        if (filterQuery.startsWith('ip.src ==') || filterQuery.startsWith('ip.src==')) {
          const val = filterQuery.split('==')[1].trim();
          return srcIp === val;
        }
        if (filterQuery.startsWith('ip.dst ==') || filterQuery.startsWith('ip.dst==')) {
          const val = filterQuery.split('==')[1].trim();
          return dstIp === val;
        }
        return ptype.includes(filterQuery) || reason.includes(filterQuery) || srcIp.includes(filterQuery) || dstIp.includes(filterQuery);
      });
    }
    if (badgeCount) badgeCount.innerText = history.length.toString();

    if (!listTbody) return;

    if (history.length === 0) {
      listTbody.innerHTML = '<tr><td colspan="7" class="empty-msg" style="text-align:center;padding:14px;color:#64748b;">No hay captura de paquetes activa. Envíe un PDU Ping o genere tráfico para capturar tramas.</td></tr>';
      if (detailView) {
        detailView.innerHTML = '<h4>Detalle de Tramas por Capa</h4><div class="empty-details" style="color:#64748b;padding:12px;">Selecciona un paquete registrado para inspeccionar sus encabezados.</div>';
      }
      return;
    }

    listTbody.innerHTML = '';
    history.slice(0, 100).forEach((pkt, idx) => {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      tr.style.fontFamily = 'monospace';
      tr.style.fontSize = '11px';

      let protoColor = '#38bdf8';
      let protoBg = 'rgba(56,189,248,0.08)';
      const ptype = (pkt.type || pkt.protocol || '').toUpperCase();
      if (ptype.includes('ICMP')) {
        protoColor = pkt.status?.includes('ERR') ? '#ef4444' : '#0284c7';
        protoBg = pkt.status?.includes('ERR') ? 'rgba(239,68,68,0.12)' : 'rgba(2,132,199,0.12)';
      } else if (ptype.includes('ARP')) {
        protoColor = '#f59e0b';
        protoBg = 'rgba(245,158,11,0.12)';
      } else if (ptype.includes('DHCP')) {
        protoColor = '#3b82f6';
        protoBg = 'rgba(59,130,246,0.12)';
      } else if (ptype.includes('DNS')) {
        protoColor = '#a855f7';
        protoBg = 'rgba(168,85,247,0.12)';
      } else if (ptype.includes('HTTP')) {
        protoColor = '#22c55e';
        protoBg = 'rgba(34,197,94,0.12)';
      }

      tr.style.background = (idx % 2 === 0) ? protoBg : 'transparent';

      const srcNode = this.engine?.nodes?.get(pkt.srcNodeId);
      const dstNode = this.engine?.nodes?.get(pkt.dstNodeId);
      const srcName = srcNode ? `${srcNode.name} (${pkt.srcIp || 'L2'})` : (pkt.srcIp || 'Origen');
      const dstName = dstNode ? `${dstNode.name} (${pkt.dstIp || 'L2'})` : (pkt.dstIp || 'Broadcast');

      let layerOSI = 'Capa 3 (Red)';
      if (ptype.includes('ARP')) layerOSI = 'Capa 2 (Enlace)';
      else if (ptype.includes('HTTP') || ptype.includes('DNS') || ptype.includes('DHCP')) layerOSI = 'Capa 7 (Aplicación)';

      let infoText = pkt.info || pkt.protocol || pkt.type || 'Frame';
      if (pkt.errorReason && !infoText.includes(pkt.errorReason)) infoText += ` [FALLO: ${pkt.errorReason}]`;
      else if (pkt.status === 'DELIVERED' && ptype === 'ICMP' && !pkt.info) infoText += ' [Echo OK]';
      else if (pkt.status === 'IN_FLIGHT') infoText += ' [Tránsito en enlace físico]';

      tr.innerHTML = `
        <td style="padding:4px 8px;font-weight:700;">${history.length - idx}</td>
        <td style="padding:4px 8px;color:#94a3b8;">${pkt.time || new Date().toLocaleTimeString()}</td>
        <td style="padding:4px 8px;color:#cbd5e1;">${srcName}</td>
        <td style="padding:4px 8px;color:#cbd5e1;">${dstName}</td>
        <td style="padding:4px 8px;color:${protoColor};font-weight:700;">${pkt.type || 'IP'}</td>
        <td style="padding:4px 8px;color:#94a3b8;">${layerOSI}</td>
        <td style="padding:4px 8px;color:#f8fafc;">${infoText}</td>
      `;

      tr.addEventListener('click', () => {
        listTbody.querySelectorAll('tr').forEach(r => r.style.outline = 'none');
        tr.style.outline = '2px solid #38bdf8';
        this.renderPacketDetails(pkt);
      });

      listTbody.appendChild(tr);
    });

    if (history.length > 0) {
      this.renderPacketDetails(history[0]);
    }
  }

  renderPacketDetails(pkt) {
    const detailView = document.getElementById('packet-detail-view');
    if (!detailView || !pkt) return;

    const srcNode = this.engine?.nodes?.get(pkt.srcNodeId);
    const dstNode = this.engine?.nodes?.get(pkt.dstNodeId);
    const pType = (pkt.protocol || pkt.type || 'IP').toUpperCase();

    const srcMac = pkt.srcMac || (srcNode ? Object.values(srcNode.interfaces || {})[0]?.mac : '00:01:C7:A1:B2:C3') || '00:01:C7:A1:B2:C3';
    const dstMac = pkt.dstMac || (dstNode ? Object.values(dstNode.interfaces || {})[0]?.mac : (pType.includes('ARP') || pType.includes('DHCP') ? 'FF:FF:FF:FF:FF:FF' : '00:01:C7:DF:88:99')) || 'FF:FF:FF:FF:FF:FF';
    const srcIp = pkt.srcIp || '0.0.0.0';
    const dstIp = pkt.dstIp || '255.255.255.255';

    let specificLayerHtml = '';

    if (pType.includes('TCP') || pType.includes('HTTP')) {
      const isHttp = pType.includes('HTTP');
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#38bdf8; font-weight:700;">▶ Transmission Control Protocol (TCP), Src Port: 54120, Dst Port: ${isHttp ? 80 : 5201}</div>
          <div style="color:#94a3b8; padding-left:14px;">Source Port: 54120</div>
          <div style="color:#94a3b8; padding-left:14px;">Destination Port: ${isHttp ? '80 (http)' : '5201 (iperf3)'}</div>
          <div style="color:#94a3b8; padding-left:14px;">Sequence Number: 0 (relative sequence number)</div>
          <div style="color:#94a3b8; padding-left:14px;">Acknowledgment Number: 1 (relative ack number)</div>
          <div style="color:#94a3b8; padding-left:14px;">Flags: 0x018 (PSH, ACK) [Window size value: 65535]</div>
          <div style="color:#94a3b8; padding-left:14px;">Checksum: 0x7a3f [unverified] | Urgent Pointer: 0</div>
        </div>
      `;
      if (isHttp) {
        specificLayerHtml += `
          <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
            <div style="color:#22c55e; font-weight:700;">▶ Hypertext Transfer Protocol (HTTP/1.1)</div>
            <div style="color:#94a3b8; padding-left:14px;">Request Method: GET / HTTP/1.1</div>
            <div style="color:#94a3b8; padding-left:14px;">Host: ${dstIp} | User-Agent: Cisco-PacketTracer-Browser/8.2</div>
            <div style="color:#94a3b8; padding-left:14px;">Response: HTTP/1.1 200 OK (text/html; charset=UTF-8)</div>
          </div>
        `;
      }
    } else if (pType.includes('UDP')) {
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#38bdf8; font-weight:700;">▶ User Datagram Protocol (UDP), Src Port: 54210, Dst Port: 5201</div>
          <div style="color:#94a3b8; padding-left:14px;">Source Port: 54210 | Destination Port: 5201</div>
          <div style="color:#94a3b8; padding-left:14px;">Length: 1478 bytes | Checksum: 0x1f42 [correct]</div>
        </div>
      `;
    } else if (pType.includes('ARP')) {
      const isReply = (pkt.info || '').toLowerCase().includes('reply');
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#f59e0b; font-weight:700;">▶ Address Resolution Protocol (${isReply ? 'reply' : 'request'})</div>
          <div style="color:#94a3b8; padding-left:14px;">Hardware type: Ethernet (1) | Protocol type: IPv4 (0x0800)</div>
          <div style="color:#94a3b8; padding-left:14px;">Hardware size: 6 | Protocol size: 4</div>
          <div style="color:#94a3b8; padding-left:14px;">Opcode: ${isReply ? 'reply (2)' : 'request (1)'}</div>
          <div style="color:#94a3b8; padding-left:14px;">Sender MAC address: ${srcMac}</div>
          <div style="color:#94a3b8; padding-left:14px;">Sender IP address: ${srcIp}</div>
          <div style="color:#94a3b8; padding-left:14px;">Target MAC address: ${dstMac}</div>
          <div style="color:#94a3b8; padding-left:14px;">Target IP address: ${dstIp}</div>
        </div>
      `;
    } else if (pType.includes('DHCP')) {
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#22c55e; font-weight:700;">▶ Dynamic Host Configuration Protocol (DHCP)</div>
          <div style="color:#94a3b8; padding-left:14px;">Message type: Boot ${srcIp === '0.0.0.0' ? 'Request (1)' : 'Reply (2)'} | Hardware type: Ethernet (0x01)</div>
          <div style="color:#94a3b8; padding-left:14px;">Transaction ID: 0x3d7b4201 | Hops: 0</div>
          <div style="color:#94a3b8; padding-left:14px;">Client IP address: ${srcIp} | Your (client) IP address: ${dstIp}</div>
          <div style="color:#94a3b8; padding-left:14px;">Client MAC address: ${srcMac}</div>
          <div style="color:#38bdf8; padding-left:14px; margin-top:4px;">Option: (53) DHCP Message Type (${pkt.info || 'DORA Transaction'})</div>
          <div style="color:#94a3b8; padding-left:14px;">Option: (1) Subnet Mask: 255.255.255.0</div>
          <div style="color:#94a3b8; padding-left:14px;">Option: (3) Router (Gateway): 192.168.1.1</div>
          <div style="color:#94a3b8; padding-left:14px;">Option: (6) Domain Name Server: 192.168.1.100</div>
        </div>
      `;
    } else if (pType.includes('DNS')) {
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#ec4899; font-weight:700;">▶ Domain Name System (${dstIp === '8.8.8.8' || dstIp.endsWith('.100') ? 'query' : 'response'})</div>
          <div style="color:#94a3b8; padding-left:14px;">Transaction ID: 0x1a2b | Flags: 0x0100 Standard query</div>
          <div style="color:#94a3b8; padding-left:14px;">Questions: 1 | Answer RRs: 1 | Authority RRs: 0</div>
          <div style="color:#94a3b8; padding-left:14px;">Queries: Name: cisco.com | Type: A (Host Address) (1) | Class: IN (0x0001)</div>
          <div style="color:#22c55e; padding-left:14px;">Answers: cisco.com: type A, class IN, addr ${dstIp}</div>
        </div>
      `;
    } else if (pType.includes('STP')) {
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#eab308; font-weight:700;">▶ Spanning Tree Protocol (IEEE 802.1D BPDU)</div>
          <div style="color:#94a3b8; padding-left:14px;">Protocol Identifier: Spanning Tree (0x0000) | Version: 0</div>
          <div style="color:#94a3b8; padding-left:14px;">BPDU Type: Configuration (0x00) | BPDU flags: 0x00</div>
          <div style="color:#94a3b8; padding-left:14px;">Root Bridge ID: Priority 32768, MAC: ${srcMac}</div>
          <div style="color:#94a3b8; padding-left:14px;">Root Path Cost: 19 (FastEthernet) | Bridge ID: Priority 32768</div>
          <div style="color:#94a3b8; padding-left:14px;">Port ID: 0x8001 | Message Age: 0 | Max Age: 20 | Hello Time: 2 | Forward Delay: 15</div>
        </div>
      `;
    } else {
      // Default ICMP Echo
      specificLayerHtml = `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#ec4899; font-weight:700;">▶ Internet Control Message Protocol (ICMP)</div>
          <div style="color:#94a3b8; padding-left:14px;">Type: ${pkt.status === 'DELIVERED' ? '0 (Echo Reply)' : (pkt.status?.includes('ERR') ? '3 (Destination Unreachable)' : '8 (Echo Request)')}</div>
          <div style="color:#94a3b8; padding-left:14px;">Code: 0 | Checksum: 0x4f2a [correct]</div>
          <div style="color:#94a3b8; padding-left:14px;">Identifier (BE): 1 (0x0001) | Sequence Number (BE): ${pkt.num || 1}</div>
          <div style="color:#94a3b8; padding-left:14px;">Estado de entrega: <strong style="color:${pkt.status === 'DELIVERED' ? '#22c55e' : (pkt.status?.includes('ERR') ? '#ef4444' : '#38bdf8')}">${pkt.status || 'PROCESSED'}</strong></div>
          ${pkt.errorReason ? `<div style="color:#ef4444; padding-left:14px; font-weight:700;">Diagnóstico de Error: ${pkt.errorReason}</div>` : ''}
          <div style="color:#94a3b8; padding-left:14px;">Data Payload (${pkt.payload?.data?.length || 32} bytes): ${pkt.payload?.data || 'abcdefghijklmnopqrstuvwabcdefghi'}</div>
        </div>
      `;
    }

    detailView.innerHTML = `
      <div style="font-size:12px; font-weight:700; color:#38bdf8; margin-bottom:8px; border-bottom:1px solid #334155; padding-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
        <span>🦈 Wireshark Packet Dissector: Trama #${pkt.num || pkt.id || 1} (${pType})</span>
        <span style="font-size:10.5px; color:#94a3b8; font-weight:normal;">${pkt.time || ''}</span>
      </div>
      <div class="wireshark-layers" style="display:flex; flex-direction:column; gap:6px; font-family:monospace; font-size:11px;">
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#f59e0b; font-weight:700;">▶ Frame ${pkt.num || pkt.id || 1}: 64 bytes on wire (${pkt.srcPort || 'eth0'}), 64 bytes captured</div>
          <div style="color:#94a3b8; padding-left:14px;">Arrival Time: ${pkt.time || new Date().toLocaleTimeString()} | Protocols in frame: eth:ethertype:ip:${pType.toLowerCase()}</div>
        </div>

        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#38bdf8; font-weight:700;">▶ Ethernet II, Src: ${srcMac} (${srcNode?.name || 'Origen'}), Dst: ${dstMac} (${dstNode?.name || 'Destino'})</div>
          <div style="color:#94a3b8; padding-left:14px;">Destination: ${dstMac}</div>
          <div style="color:#94a3b8; padding-left:14px;">Source: ${srcMac}</div>
          <div style="color:#94a3b8; padding-left:14px;">Type: ${pType.includes('ARP') ? 'ARP (0x0806)' : 'IPv4 (0x0800)'}</div>
        </div>

        ${!pType.includes('ARP') && !pType.includes('STP') ? `
        <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 10px;">
          <div style="color:#22c55e; font-weight:700;">▶ Internet Protocol Version 4, Src: ${srcIp}, Dst: ${dstIp}</div>
          <div style="color:#94a3b8; padding-left:14px;">Version: 4 | Header Length: 20 bytes | Differentiated Services: 0x00</div>
          <div style="color:#94a3b8; padding-left:14px;">Time to Live (TTL): ${pkt.payload?.ttl || 64} | Protocol: ${pType}</div>
          <div style="color:#94a3b8; padding-left:14px;">Header Checksum: 0x2b4a [correct]</div>
        </div>` : ''}

        ${specificLayerHtml}
      </div>
    `;
  }

  openDrawerTab(tabId) {
    if (tabId === 'packet-inspector' || tabId === 'wireshark') {
      this.openWiresharkModal();
      return;
    }

    document.querySelectorAll('.drawer-tab').forEach(t => t.classList.remove('active'));

    document.querySelectorAll('.drawer-pane').forEach(p => p.classList.remove('active'));



    const tab = document.querySelector(`.drawer-tab[data-tab="${tabId}"]`);

    const pane = document.getElementById(`pane-${tabId}`);

    if (tab) tab.classList.add('active');

    if (pane) pane.classList.add('active');
    if (tabId === 'flow-graph') this.renderFlowGraph();
    if (tabId === 'diagnostics') this.updateDiagnosticsUI();



    const drawer = document.getElementById('dock-bottom-drawer');

    const chevronBtn = document.getElementById('btn-toggle-drawer');

    const closeBtn = document.getElementById('btn-close-drawer-dock');



    if (drawer) {

      drawer.classList.remove('drawer-collapsed');

      drawer.classList.add('drawer-expanded');

    }

    if (chevronBtn) chevronBtn.style.display = 'none';

    if (closeBtn) closeBtn.style.display = 'inline-flex';

  }



  closeDrawer() {

    const drawer = document.getElementById('dock-bottom-drawer');

    const chevronBtn = document.getElementById('btn-toggle-drawer');

    const closeBtn = document.getElementById('btn-close-drawer-dock');



    if (drawer) {

      drawer.classList.add('drawer-collapsed');

      drawer.classList.remove('drawer-expanded');

    }

    if (chevronBtn) chevronBtn.style.display = 'inline-flex';

    if (closeBtn) closeBtn.style.display = 'none';

  }




  _autoFixDiagnosticError(err) {
    if (!err) return;
    if (err.type === 'DEVICE_OFFLINE' && err.node) {
      err.node.powerOn = true;
      err.node.bootState = 'ready';
    } else if (err.type === 'ADMIN_DOWN' && err.iface) {
      err.iface.status = 'UP';
    } else if (err.type === 'UNASSIGNED_IP' && err.node && err.port) {
      const p = err.node.interfaces[err.port];
      if (p) {
        p.ip = '192.168.1.15';
        p.mask = '255.255.255.0';
        p.gateway = '192.168.1.1';
        p.status = 'UP';
      }
    } else if (err.type === 'IP_CONFLICT' && err.node && err.port) {
      const p = err.node.interfaces[err.port];
      if (p) {
        const parts = (p.ip || '192.168.1.10').split('.');
        parts[3] = (parseInt(parts[3], 10) + 12).toString();
        p.ip = parts.join('.');
      }
    }
  }

  runNmapScan(srcNode, targetIp, profile = 'syn') {
    if (!targetIp) targetIp = '192.168.1.1';
    targetIp = targetIp.trim();

    let targetNode = null;
    let targetPort = null;
    if (this.engine && this.engine.nodes) {
      for (const n of this.engine.nodes.values()) {
        for (const [pName, ifc] of Object.entries(n.interfaces || {})) {
          if (ifc && ifc.ip && ifc.ip.trim() === targetIp) {
            targetNode = n;
            targetPort = pName;
            break;
          }
        }
        if (targetNode) break;
      }
    }

    if (!targetNode || !targetNode.powerOn) {
      return {
        rawText: `Note: Host ${targetIp} seems down. If it is really up, but blocking our ping probes, try -Pn\nNmap done: 1 IP address (0 hosts up) scanned in 0.85 seconds.`,
        ports: []
      };
    }

    // Check physical Layer 1/2/3 reachability
    const nmapPath = (srcNode && targetNode && this.engine) ? this.engine.findPath(srcNode.id, targetNode.id) : null;
    if (srcNode && (!nmapPath || nmapPath.length < 2)) {
      return {
        rawText: `Starting Nmap 7.94 ( https://nmap.org ) at ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}\nNote: Host ${targetIp} seems down (cable cortado o sin ruta física hacia el destino).\nNmap done: 1 IP address (0 hosts up) scanned in 1.20 seconds.`,
        ports: []
      };
    }

    const ports = [];
    const cat = (targetNode.category || '').toLowerCase();
    const type = (targetNode.type || '').toLowerCase();
    const model = (targetNode.modelName || '').toLowerCase();

    const isRouter = cat === 'routers' || type.includes('router') || model.includes('router');
    const isSwitch = cat === 'switches' || type.includes('switch') || model.includes('switch');
    const isServer = cat === 'servers' || type.includes('server') || model.includes('server');
    const isPC = cat === 'hosts' || type.includes('pc') || type.includes('laptop');
    const isAP = cat === 'wireless' || type.includes('ap') || type.includes('wrt');
    const isASA = cat === 'security' || type.includes('asa');

    if (isRouter) {
      ports.push({ port: '22/tcp', state: 'open', service: 'ssh', version: 'Cisco SSH 1.25 (protocol 2.0)', risk: 'Bajo' });
      ports.push({ port: '23/tcp', state: 'open', service: 'telnet', version: 'Cisco IOS telnetd (Inseguro - Texto claro)', risk: 'Alto' });
      ports.push({ port: '80/tcp', state: 'open', service: 'http', version: 'Cisco IOS HTTP server 1.1', risk: 'Medio' });
      ports.push({ port: '443/tcp', state: 'open', service: 'ssl/https', version: 'Cisco IOS HTTPS server (TLSv1.3)', risk: 'Bajo' });
      ports.push({ port: '161/udp', state: 'open', service: 'snmp', version: 'SNMPv2c/v3 engine', risk: 'Medio' });
    } else if (isSwitch) {
      ports.push({ port: '22/tcp', state: 'open', service: 'ssh', version: 'Cisco IOS Catalyst SSH 1.25', risk: 'Bajo' });
      ports.push({ port: '23/tcp', state: 'open', service: 'telnet', version: 'Cisco Catalyst telnetd', risk: 'Alto' });
      ports.push({ port: '161/udp', state: 'open', service: 'snmp', version: 'Cisco SNMP agent', risk: 'Medio' });
    } else if (isServer) {
      const srvs = targetNode.services || {};
      if (srvs.ftp?.enabled) {
        ports.push({ port: '21/tcp', state: 'open', service: 'ftp', version: 'vsftpd 3.0.3 (Anónimo deshabilitado)', risk: 'Medio' });
      }
      if (srvs.ssh?.enabled || (!targetNode.services && srvs.ssh?.enabled !== false)) {
        ports.push({ port: '22/tcp', state: 'open', service: 'ssh', version: 'OpenSSH 8.9p1 Ubuntu', risk: 'Bajo' });
      }
      if (srvs.dns?.enabled) {
        ports.push({ port: '53/tcp', state: 'open', service: 'domain', version: 'ISC BIND 9.18.1', risk: 'Bajo' });
      }
      if (srvs.http?.enabled !== false && (srvs.web?.enabled !== false || srvs.http?.enabled === true)) {
        ports.push({ port: '80/tcp', state: 'open', service: 'http', version: 'Apache httpd 2.4.52 (Ubuntu Linux)', risk: 'Bajo' });
      }
      if (srvs.https?.enabled || (srvs.web?.enabled !== false && srvs.http?.enabled !== false)) {
        ports.push({ port: '443/tcp', state: 'open', service: 'ssl/https', version: 'Apache OpenSSL 3.0.2', risk: 'Bajo' });
      }
      if (srvs.dhcp?.enabled) {
        ports.push({ port: '67/udp', state: 'open', service: 'dhcps', version: 'ISC DHCP Server 4.4.1', risk: 'Bajo' });
      }
      if (srvs.tftp?.enabled) {
        ports.push({ port: '69/udp', state: 'open', service: 'tftp', version: 'tftpd-hpa 5.2', risk: 'Medio' });
      }
    } else if (isPC) {
      ports.push({ port: '135/tcp', state: 'open', service: 'msrpc', version: 'Microsoft Windows RPC', risk: 'Medio' });
      ports.push({ port: '445/tcp', state: 'open', service: 'microsoft-ds', version: 'Windows SMBv3 File Sharing', risk: 'Medio' });
      ports.push({ port: '3389/tcp', state: 'open', service: 'ms-wbt-server', version: 'Microsoft Terminal Services (RDP)', risk: 'Medio' });
    } else if (isASA) {
      ports.push({ port: '22/tcp', state: 'open', service: 'ssh', version: 'Cisco ASA Adaptive Security Appliance SSH', risk: 'Bajo' });
      ports.push({ port: '443/tcp', state: 'open', service: 'ssl/https', version: 'Cisco ASDM HTTPS Management (TLSv1.3)', risk: 'Bajo' });
    } else if (isAP) {
      ports.push({ port: '53/udp', state: 'open', service: 'domain', version: 'dnsmasq 2.86', risk: 'Bajo' });
      ports.push({ port: '80/tcp', state: 'open', service: 'http', version: 'Linksys / OpenWrt LuCI HTTP 1.1', risk: 'Bajo' });
      ports.push({ port: '443/tcp', state: 'open', service: 'ssl/https', version: 'Embedded uHTTPd TLS', risk: 'Bajo' });
    } else {
      ports.push({ port: '80/tcp', state: 'open', service: 'http', version: 'Embedded HTTP Service', risk: 'Bajo' });
    }

    let raw = `Starting Nmap 7.94 ( https://nmap.org ) at ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}\n`;
    raw += `Nmap scan report for ${targetIp} (${targetNode.name})\n`;
    raw += `Host is up (0.0014s latency).\n`;
    const targetMac = targetNode.interfaces[targetPort]?.mac || '0001.42A3.89B1';
    raw += `MAC Address: ${targetMac} (Cisco System Hardware)\n`;
    raw += `Not shown: ${1000 - ports.length} closed tcp ports (reset)\n\n`;
    raw += `PORT      STATE SERVICE    VERSION\n`;
    ports.forEach(p => {
      const pStr = p.port.padEnd(9, ' ');
      const sStr = p.state.padEnd(6, ' ');
      const srvStr = p.service.padEnd(10, ' ');
      raw += `${pStr} ${sStr} ${srvStr} ${p.version}\n`;
    });
    raw += `\nNmap done: 1 IP address (1 host up) scanned in 0.42 seconds.`;

    return { rawText: raw, ports, targetNode };
  }

  openNmapScannerModal(defaultTargetIp = null) {
    const modal = document.getElementById('modal-nmap-scanner');
    if (!modal) return;
    if (typeof this.restoreModal === 'function') this.restoreModal(modal);
    document.getElementById('min-chip-modal-nmap-scanner')?.remove();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.pointerEvents = 'auto';
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('minimized');
      box.style.display = '';
      box.style.flexDirection = 'column';
      box.style.pointerEvents = 'auto';
    }
    this.bringToFront(modal);

    const srcSel = document.getElementById('nmap-source-select');
    const targetInp = document.getElementById('nmap-target-input');
    const profileSel = document.getElementById('nmap-profile-select');
    const previewCmd = document.getElementById('nmap-cmd-preview');
    const runBtn = document.getElementById('btn-run-nmap-scan');
    const termView = document.getElementById('nmap-view-terminal');
    const matrixView = document.getElementById('nmap-view-matrix');
    const matrixTbody = document.getElementById('nmap-matrix-tbody');
    const closeBtn = document.getElementById('btn-close-nmap-modal');

    // Populate source hosts
    if (srcSel && this.engine?.nodes) {
      const hosts = Array.from(this.engine.nodes.values()).filter(n => n.category === 'hosts' || (n.type && (n.type.includes('pc') || n.type.includes('laptop'))));
      if (hosts.length === 0) {
        srcSel.innerHTML = '<option value="">(Ingeniero Auditor Externo)</option>';
      } else {
        srcSel.innerHTML = hosts.map(h => `<option value="${h.id}">${h.name} (${h.interfaces['FastEthernet0']?.ip || 'Sin IP'})</option>`).join('');
      }
    }

    if (defaultTargetIp && targetInp) {
      targetInp.value = defaultTargetIp;
    }

    const updateCmd = () => {
      const prof = profileSel ? profileSel.value : 'syn';
      const flag = (prof === 'syn') ? '-sS' : (prof === 'service' ? '-sV -sC' : (prof === 'intense' ? '-T4 -A -v' : (prof === 'ping' ? '-sn' : '-F')));
      if (previewCmd) previewCmd.innerText = `nmap ${flag} ${targetInp?.value.trim() || '192.168.1.1'}`;
    };

    updateCmd();

    if (!modal._nmapInitialized) {
      modal._nmapInitialized = true;

      targetInp?.addEventListener('input', updateCmd);
      profileSel?.addEventListener('change', updateCmd);

      // Tab buttons inside Nmap modal
      modal.querySelectorAll('.nmap-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          modal.querySelectorAll('.nmap-tab-btn').forEach(b => {
            b.classList.remove('active');
            b.style.background = '#0f172a';
            b.style.color = '#94a3b8';
          });
          btn.classList.add('active');
          btn.style.background = '#1e293b';
          btn.style.color = '#38bdf8';

          if (btn.dataset.tab === 'terminal') {
            termView.classList.remove('hidden');
            matrixView.classList.add('hidden');
          } else {
            matrixView.classList.remove('hidden');
            termView.classList.add('hidden');
          }
        });
      });

      closeBtn?.addEventListener('click', () => {
        modal.classList.add('hidden');
      });

      runBtn?.addEventListener('click', () => {
        runBtn.disabled = true;
        runBtn.innerText = '⏳ Escaneando...';
        const target = targetInp?.value.trim() || '192.168.1.1';
        const prof = profileSel?.value || 'syn';

        setTimeout(() => {
          const res = this.runNmapScan(null, target, prof);
          runBtn.disabled = false;
          runBtn.innerHTML = '<span>⚡ Iniciar Escaneo Nmap</span>';

          if (termView) termView.innerText = res.rawText;

          if (matrixTbody) {
            if (res.ports.length === 0) {
              matrixTbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:16px;color:#ef4444">No se detectaron puertos abiertos (Host apagado o inaccesible).</td></tr>';
            } else {
              matrixTbody.innerHTML = res.ports.map(p => {
                const riskColor = p.risk === 'Alto' ? '#ef4444' : (p.risk === 'Medio' ? '#f59e0b' : '#22c55e');
                return `
                  <tr style="border-bottom:1px solid #1e293b">
                    <td style="padding:6px;color:#38bdf8;font-weight:700">${p.port}</td>
                    <td style="padding:6px;color:#22c55e">${p.state}</td>
                    <td style="padding:6px;color:#f8fafc">${p.service}</td>
                    <td style="padding:6px;color:#cbd5e1">${p.version}</td>
                    <td style="padding:6px;color:${riskColor};font-weight:700">${p.risk}</td>
                  </tr>
                `;
              }).join('');
            }
          }
          this._showToast(`Escaneo Nmap a ${target} finalizado.`, 'info');
        }, 400);
      });
    }
  }

  reassignLinkPort(link, nodeId, newPortName) {
    const node = this.engine.nodes.get(nodeId);
    if (!node || !link) return;
    const isSrc = (link.srcNodeId === nodeId);
    const oldPort = isSrc ? link.srcPort : link.dstPort;
    const peerNodeId = isSrc ? link.dstNodeId : link.srcNodeId;
    const peerPort = isSrc ? link.dstPort : link.srcPort;

    if (node.interfaces[oldPort]) {
      delete node.interfaces[oldPort].connectedTo;
      node.interfaces[oldPort].status = 'DOWN';
    }

    if (isSrc) link.srcPort = newPortName;
    else link.dstPort = newPortName;

    node.interfaces[newPortName].connectedTo = { nodeId: peerNodeId, portName: peerPort };
    node.interfaces[newPortName].status = node.powerOn ? 'UP' : 'DOWN';

    const peerNode = this.engine.nodes.get(peerNodeId);
    if (peerNode && peerNode.interfaces[peerPort]) {
      peerNode.interfaces[peerPort].connectedTo = { nodeId: node.id, portName: newPortName };
    }

    // Dynamic cable type mutation based on connected port media and device layers
    const oldCable = link.cableType;
    const optimalCable = this.engine.determineOptimalCableType(node, newPortName, peerNode, peerPort, link.cableType);
    link.cableType = optimalCable;

    this.engine.updateLinkStatuses();
    this.canvasRenderer?.render();
    this.updateDiagnosticsUI();

    const cableLabels = {
      'serial': 'Cable Serial V.35 (Rojo WAN)',
      'crossover': 'Cable de Cobre Cruzado (Crossover)',
      'straight': 'Cable de Cobre Directo (Straight-Through)',
      'fiber': 'Cable de Fibra Óptica (SFP)',
      'console': 'Cable de Consola Rollover (Celeste)'
    };
    const cName = cableLabels[link.cableType] || link.cableType;
    if (oldCable !== optimalCable) {
      this._showToast(`🔌 Conexión movida a ${newPortName}. Cable mutado automáticamente a ${cName} por compatibilidad física.`, 'success');
    } else {
      this._showToast(`Conexión movida a ${newPortName} en ${node.name} (${cName}).`, 'success');
    }
  }




  // =========================================================================
  // CISCO IOS PROVISIONING & BATCH CONFIGURATION EXPORTER MODAL
  // =========================================================================

  // =========================================================================
  // CANALETAS & CABLEADO ESTRUCTURADO (ANSI/TIA-569 CONDUIT ENGINE)
  // =========================================================================
  finishConduit(type, points) {
    if (!points || points.length < 2) return;
    let distPx = 0;
    for (let i = 0; i < points.length - 1; i++) {
      distPx += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    }
    const meters = this.canvasRenderer?.blueprintManager ? this.canvasRenderer.blueprintManager.pixelsToMeters(distPx) : (distPx / 20).toFixed(1);
    const conduit = this.engine.addConduit({
      type,
      points,
      lengthMeters: parseFloat(meters)
    });
    this.saveUndoSnapshot();
    if (this.canvasRenderer) {
      this.canvasRenderer.selectedConduitId = conduit.id;
      this.canvasRenderer.render();
    }
    // Auto-enclose any existing cables intersecting or along this conduit
    this.autoEncloseCablesInConduit(conduit);
    this.canvasRenderer?.render();

    // Immediately open the conduit manager modal
    this.openConduitModal(conduit);
  }


  // =========================================================================
  // GEOMETRIC BIDIRECTIONAL CONTAINMENT (CANALETA / TUBO <-> CABLES)
  // =========================================================================
  _distPointToSeg(p, a, b) {
    const l2 = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
    if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    let t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
  }

  _segIntersects(p1, p2, p3, p4) {
    function ccw(a, b, c) {
      return (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
    }
    return (ccw(p1, p3, p4) !== ccw(p2, p3, p4)) && (ccw(p1, p2, p3) !== ccw(p1, p2, p4));
  }

  _checkLinkOverlapWithConduit(link, conduit, tolerance = 45) {
    if (!link || !conduit || !conduit.points || conduit.points.length < 2) return false;
    const srcNode = this.engine.nodes.get(link.srcNodeId);
    const dstNode = this.engine.nodes.get(link.dstNodeId);
    if (!srcNode || !dstNode) return false;

    const linkPts = [srcNode, ...(link.waypoints || []), dstNode];
    const cPts = conduit.points;

    for (let i = 0; i < linkPts.length - 1; i++) {
      const l1 = linkPts[i], l2 = linkPts[i + 1];
      for (let j = 0; j < cPts.length - 1; j++) {
        const c1 = cPts[j], c2 = cPts[j + 1];
        if (this._segIntersects(l1, l2, c1, c2)) return true;

        const mid = { x: (l1.x + l2.x) / 2, y: (l1.y + l2.y) / 2 };
        if (this._distPointToSeg(mid, c1, c2) <= tolerance) return true;
        if (this._distPointToSeg(c1, l1, l2) <= tolerance || this._distPointToSeg(c2, l1, l2) <= tolerance) return true;

        const cMid = { x: (c1.x + c2.x) / 2, y: (c1.y + c2.y) / 2 };
        if (this._distPointToSeg(cMid, l1, l2) <= tolerance) return true;
      }
    }
    return false;
  }

  autoEncloseCablesInConduit(conduit) {
    if (!conduit || !this.engine.links) return;
    if (!conduit.cables) conduit.cables = [];
    while (conduit.cables.length < 6) conduit.cables.push(null);

    let countAdded = 0;
    this.engine.links.forEach(link => {
      if (this._checkLinkOverlapWithConduit(link, conduit)) {
        if (!conduit.cables.includes(link.id)) {
          const firstFree = conduit.cables.findIndex(c => !c);
          if (firstFree !== -1 && firstFree < 6) {
            conduit.cables[firstFree] = link.id;
            link.enclosedInConduitId = conduit.id;
            link.isProtected = true;
            countAdded++;
            // Route link through conduit points neatly oriented src -> dst
            const srcNode = this.engine.nodes.get(link.srcNodeId);
            const cPts = conduit.points || [];
            if (srcNode && cPts.length >= 2) {
              const dStart = Math.hypot(srcNode.x - cPts[0].x, srcNode.y - cPts[0].y);
              const dEnd = Math.hypot(srcNode.x - cPts[cPts.length - 1].x, srcNode.y - cPts[cPts.length - 1].y);
              const orientedPts = (dEnd < dStart) ? [...cPts].reverse() : [...cPts];
              link.waypoints = orientedPts.map(p => ({ x: p.x, y: p.y }));
            } else {
              link.waypoints = cPts.map(p => ({ x: p.x, y: p.y }));
            }
          }
        }
      }
    });

    if (countAdded > 0) {
      this._showToast(`🛡️ ${countAdded} cable(s) ingresaron y quedaron protegidos automáticamente dentro de ${conduit.name}.`, 'success');
    }
  }

  checkCableEnclosureInExistingConduits(link) {
    if (!link || !this.engine.conduits) return;
    for (const conduit of this.engine.conduits.values()) {
      if (this._checkLinkOverlapWithConduit(link, conduit)) {
        if (!conduit.cables) conduit.cables = [];
        while (conduit.cables.length < 6) conduit.cables.push(null);

        const firstFree = conduit.cables.findIndex(c => !c);
        if (firstFree !== -1 && firstFree < 6) {
          conduit.cables[firstFree] = link.id;
          link.enclosedInConduitId = conduit.id;
          link.isProtected = true;
          const srcNode = this.engine.nodes.get(link.srcNodeId);
          const cPts = conduit.points || [];
          if (srcNode && cPts.length >= 2) {
            const dStart = Math.hypot(srcNode.x - cPts[0].x, srcNode.y - cPts[0].y);
            const dEnd = Math.hypot(srcNode.x - cPts[cPts.length - 1].x, srcNode.y - cPts[cPts.length - 1].y);
            const orientedPts = (dEnd < dStart) ? [...cPts].reverse() : [...cPts];
            link.waypoints = orientedPts.map(p => ({ x: p.x, y: p.y }));
          } else {
            link.waypoints = cPts.map(p => ({ x: p.x, y: p.y }));
          }
          this._showToast(`🛡️ Cable canalizado en Línea ${firstFree + 1} de ${conduit.name}.`, 'success');
        } else {
          this._showToast(`⚠️ ${conduit.name} alcanzó su capacidad máxima (6/6 cables). Cable no pudo ingresar.`, 'warning');
        }
        break;
      }
    }
  }

  closeConduitModal() {
    this.activeConduit = null;
    const modal = document.getElementById('modal-conduit-manager');
    if (modal) modal.classList.add('hidden');
    if (this.canvasRenderer) this.canvasRenderer.render();
  }

  openConduitModal(conduit) {
    if (!conduit) return;
    this.activeConduit = conduit;
    const modal = document.getElementById('modal-conduit-manager');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.renderConduitModal(conduit);
  }

  renderConduitModal(conduit) {
    if (!conduit) conduit = this.activeConduit;
    if (!conduit) return;

    if (!conduit.cables) conduit.cables = [];
    while (conduit.cables.length < 6) conduit.cables.push(null);

    const titleEl = document.getElementById('conduit-modal-title');
    const badgeEl = document.getElementById('conduit-modal-badge');
    const lenEl = document.getElementById('conduit-length-display');
    const fillEl = document.getElementById('conduit-fill-display');
    const slotsContainer = document.getElementById('conduit-slots-container');

    if (titleEl) titleEl.innerText = `${conduit.name} • (ID: ${conduit.id})`;
    if (badgeEl) badgeEl.innerText = (conduit.type === 'conduit_emt' ? 'ANSI/TIA-569 EMT' : 'ANSI/TIA-569 PVC');
    if (lenEl) lenEl.innerText = `${conduit.lengthMeters || 0} m`;

    const occCount = (conduit.cables || []).filter(c => c !== null).length;
    const fillPercent = Math.round((occCount / 6) * 100);
    if (fillEl) {
      fillEl.innerText = `${occCount} / 6 cables ocupados (Factor de llenado: ${fillPercent}%)`;
      fillEl.style.color = occCount >= 6 ? '#ef4444' : (occCount > 3 ? '#eab308' : '#22c55e');
    }

    if (!slotsContainer) return;
    slotsContainer.innerHTML = '';

    const allLinks = this.engine.links || [];

    for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
      const assignedLinkId = conduit.cables[slotIdx];
      const link = assignedLinkId ? allLinks.find(l => l.id === assignedLinkId) : null;

      const slotCard = document.createElement('div');
      slotCard.style.cssText = 'background:#0f172a;border:1px solid ' + (link ? '#0284c7' : '#1e293b') + ';border-radius:6px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;transition:all 0.15s';

      if (link) {
        const srcNode = this.engine.nodes.get(link.srcNodeId) || { name: 'Origen', interfaces: {} };
        const dstNode = this.engine.nodes.get(link.dstNodeId) || { name: 'Destino', interfaces: {} };
        const srcIp = srcNode.interfaces[link.srcPort]?.ip || 'Sin IP (L2)';
        const dstIp = dstNode.interfaces[link.dstPort]?.ip || 'Sin IP (L2)';
        const cableName = (link.cableType || 'straight').toUpperCase();

        const cableLen = link.lengthMeters ? `${link.lengthMeters} m` : '---';

        slotCard.innerHTML = `
          <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:0">
            <div style="width:28px;height:28px;border-radius:50%;background:#0284c7;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px">
              ${slotIdx + 1}
            </div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="color:#f8fafc;font-size:12px">Línea ${slotIdx + 1}: ${cableName}</strong>
                <span style="font-size:9.5px;padding:1px 6px;border-radius:10px;background:rgba(56,189,248,0.2);color:#38bdf8;font-weight:700">Canalizado</span>
                <span style="font-size:9.5px;padding:1px 6px;border-radius:10px;background:rgba(34,197,94,0.18);color:#4ade80;font-weight:700;border:1px solid rgba(34,197,94,0.3)">📏 Longitud: ${cableLen}</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:2px;display:flex;gap:12px;flex-wrap:wrap">
                <span>Extremo A: <strong style="color:#f8fafc">${srcNode.name}</strong> (${link.srcPort}) - <code style="color:#22c55e">${srcIp}</code></span>
                <span>↔</span>
                <span>Extremo B: <strong style="color:#f8fafc">${dstNode.name}</strong> (${link.dstPort}) - <code style="color:#38bdf8">${dstIp}</code></span>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <button class="tb-btn btn-up-slot" data-slot="${slotIdx}" style="background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:3px 7px;font-size:11px;cursor:pointer;border-radius:4px;${slotIdx === 0 ? 'opacity:0.3;cursor:not-allowed;' : ''}" title="Mover cable hacia arriba (Línea ${slotIdx})">
              ▲
            </button>
            <button class="tb-btn btn-down-slot" data-slot="${slotIdx}" style="background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:3px 7px;font-size:11px;cursor:pointer;border-radius:4px;${slotIdx === 5 ? 'opacity:0.3;cursor:not-allowed;' : ''}" title="Mover cable hacia abajo (Línea ${slotIdx + 2})">
              ▼
            </button>
            <button class="tb-btn btn-remove-slot" data-slot="${slotIdx}" style="background:#450a0a;border:1px solid #dc2626;color:#fca5a5;padding:4px 10px;font-size:11px;cursor:pointer;border-radius:4px" title="Extraer cable de esta línea">
              Extraer
            </button>
          </div>
        `;
      } else {
        const availableLinks = allLinks.filter(l => !conduit.cables.includes(l.id));

        slotCard.innerHTML = `
          <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:0">
            <div style="width:28px;height:28px;border-radius:50%;background:#1e293b;color:#64748b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px">
              ${slotIdx + 1}
            </div>
            <div style="flex:1;min-width:0">
              <span style="font-size:11.5px;color:#64748b;font-weight:600">Línea ${slotIdx + 1}: Ranura disponible</span>
              <div style="margin-top:4px">
                <select class="conduit-assign-select" data-slot="${slotIdx}" style="background:#020617;border:1px solid #334155;color:#f8fafc;padding:4px 8px;border-radius:4px;font-size:11px;max-width:440px;width:100%">
                  <option value="">-- Seleccionar cable del mapa para canalizar --</option>
                  ${availableLinks.map(l => {
          const sn = this.engine.nodes.get(l.srcNodeId)?.name || 'Origen';
          const dn = this.engine.nodes.get(l.dstNodeId)?.name || 'Destino';
          return `<option value="${l.id}">${sn} (${l.srcPort}) ↔ ${dn} (${l.dstPort}) [${(l.cableType || '').toUpperCase()}]` + '</option>';
        }).join('')}
                </select>
              </div>
            </div>
          </div>
          <button class="tb-btn btn-assign-slot" data-slot="${slotIdx}" style="background:#064e3b;border:1px solid #059669;color:#6ee7b7;padding:4px 12px;font-size:11px;cursor:pointer;border-radius:4px" title="Asignar cable a esta ranura">
            Asignar
          </button>
        `;
      }

      slotsContainer.appendChild(slotCard);
    }

    slotsContainer.querySelectorAll('.btn-up-slot').forEach(btn => {
      btn.onclick = () => {
        const slot = parseInt(btn.dataset.slot);
        if (slot > 0) {
          const temp = conduit.cables[slot];
          conduit.cables[slot] = conduit.cables[slot - 1];
          conduit.cables[slot - 1] = temp;
          this.saveUndoSnapshot();
          if (this.canvasRenderer) this.canvasRenderer.render();
          this.renderConduitModal(conduit);
        }
      };
    });

    slotsContainer.querySelectorAll('.btn-down-slot').forEach(btn => {
      btn.onclick = () => {
        const slot = parseInt(btn.dataset.slot);
        if (slot < 5) {
          const temp = conduit.cables[slot];
          conduit.cables[slot] = conduit.cables[slot + 1];
          conduit.cables[slot + 1] = temp;
          this.saveUndoSnapshot();
          if (this.canvasRenderer) this.canvasRenderer.render();
          this.renderConduitModal(conduit);
        }
      };
    });

    slotsContainer.querySelectorAll('.btn-assign-slot').forEach(btn => {
      btn.onclick = () => {
        const slot = parseInt(btn.dataset.slot);
        const select = slotsContainer.querySelector(`.conduit-assign-select[data-slot="${slot}"]`);
        const linkId = select?.value;
        if (!linkId) return;
        this.engine.assignCableToConduit(conduit.id, slot, linkId);
        this.saveUndoSnapshot();
        if (this.canvasRenderer) this.canvasRenderer.render();
        this.renderConduitModal(conduit);
      };
    });

    slotsContainer.querySelectorAll('.btn-remove-slot').forEach(btn => {
      btn.onclick = () => {
        const slot = parseInt(btn.dataset.slot);
        this.engine.removeCableFromConduit(conduit.id, slot);
        this.saveUndoSnapshot();
        if (this.canvasRenderer) this.canvasRenderer.render();
        this.renderConduitModal(conduit);
      };
    });

    const btnDel = document.getElementById('btn-delete-conduit');
    if (btnDel) {
      btnDel.onclick = () => {
        this.engine.deleteConduit(conduit.id);
        this.saveUndoSnapshot();
        if (this.canvasRenderer) {
          this.canvasRenderer.selectedConduitId = null;
          this.canvasRenderer.render();
        }
        document.getElementById('modal-conduit-manager')?.classList.add('hidden');
      };
    }
  }

  initUniversalWindowControls() {
    const dock = document.getElementById('minimized-windows-dock') || document.getElementById('pt-minimized-taskbar');

    // Attach resizer and draggable to ALL modal boxes across the entire program
    document.querySelectorAll('.modal-box').forEach(box => {
      const header = box.querySelector('.modal-header') || box.querySelector('.device-dialog-header') || box.firstElementChild;
      if (header && typeof window.makeWindowDraggable === 'function') {
        window.makeWindowDraggable(header, box);
      }
      if (typeof window.makeWindowResizable === 'function') {
        window.makeWindowResizable(box, { minWidth: 380, minHeight: 260 });
      }
    });

    // Wire all minimize buttons
    document.querySelectorAll('.win-btn-min').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const modal = btn.closest('.modal-overlay') || btn.closest('.modal-dialog-backdrop');
        const box = btn.closest('.modal-box') || btn.closest('.suite-modal-window');
        if (!modal || !box) return;

        const titleText = box.querySelector('.modal-header h3, .device-dialog-title h3, .suite-modal-title, h3')?.innerText || 'Ventana';
        modal.classList.add('hidden');
        modal.style.display = 'none';
        box.classList.remove('maximized');

        const badgeId = 'min-chip-' + modal.id;
        if (!document.getElementById(badgeId) && dock) {
          const chip = document.createElement('button');
          chip.id = badgeId;
          chip.className = 'minimized-window-bar';
          chip.innerHTML = `<span style="color:var(--blender-orange, #ea7600)">⧉</span><span style="max-width:140px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${titleText}</span><span style="color:#ef4444;font-size:12px;margin-left:4px" data-close="true">×</span>`;
          chip.onclick = (ev) => {
            if (ev.target.dataset.close === 'true' || ev.target.innerText === '×') {
              chip.remove();
            } else {
              modal.classList.remove('hidden');
              modal.style.display = 'flex';
              modal.style.zIndex = '100000';
              chip.remove();
            }
          };
          dock.appendChild(chip);
        }
      };
    });

    // Wire all maximize / restore buttons
    document.querySelectorAll('.win-btn-max').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const box = btn.closest('.modal-box') || btn.closest('.suite-modal-window');
        if (!box) return;
        box.classList.toggle('maximized');
        btn.innerText = box.classList.contains('maximized') ? '❐' : '□';
      };
    });

    // Wire all close buttons
    document.querySelectorAll('.win-btn-close, #btn-close-conduit-modal, #btn-close-conduit-footer').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const modal = btn.closest('.modal-overlay') || btn.closest('.modal-dialog-backdrop');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.display = 'none';
          document.getElementById('min-chip-' + modal.id)?.remove();
        }
      };
    });
  }

  openCiscoProvisioningModal() {
    const modal = document.getElementById('modal-cisco-provisioning');
    if (!modal) return;

    const select = document.getElementById('cisco-prov-dev-select');
    const textarea = document.getElementById('cisco-prov-text');
    if (!select || !textarea) return;

    // Populate dropdown with all devices
    select.innerHTML = '<option value="all">⚡ TODAS LAS CONFIGURACIONES CONSOLIDADAS (Batch Deployment Package)</option>';
    const nodes = Array.from(this.engine.nodes.values());
    nodes.forEach(n => {
      const catLabel = n.category === 'router' ? 'Router ISR' : (n.category === 'switch' ? 'Catalyst Switch' : (n.category === 'server' ? 'Servidor' : 'Host PC'));
      select.innerHTML += `<option value="${n.id}">${n.name} (${catLabel})</option>`;
    });

    select.value = 'all';
    textarea.value = ExportImportManager.exportCiscoIOS(this.engine, 'all');

    modal.classList.remove('hidden');
    // toast removed
  }

  // =========================================================================
  // WIRESHARK PACKET INSPECTOR FLOATING WINDOW (MODAL INDEPENDIENTE)
  // =========================================================================
  openWiresharkModal() {
    const modal = document.getElementById('modal-wireshark');
    if (!modal) return;
    if (typeof this.restoreModal === 'function') this.restoreModal(modal);
    document.getElementById('min-chip-modal-wireshark')?.remove();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.background = 'transparent';
    modal.style.pointerEvents = 'none';
    modal.style.zIndex = '100000';
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('minimized');
      box.style.display = 'flex';
      box.style.pointerEvents = 'auto';
    }
    this.bringToFront(modal);
    this.updatePacketInspectorUI();
    this.initPacketFilterEvents();
  }

  closeWiresharkModal() {
    const modal = document.getElementById('modal-wireshark');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.style.display = 'none';
    document.getElementById('min-chip-modal-wireshark')?.remove();
    document.getElementById('ws-tab-wireshark')?.classList.remove('active');
  }

  minimizeWiresharkModal() {
    const modal = document.getElementById('modal-wireshark');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.style.display = 'none';
    document.getElementById('ws-tab-wireshark')?.classList.remove('active');

    const dock = document.getElementById('minimized-windows-dock');
    const chipId = 'min-chip-modal-wireshark';
    if (!document.getElementById(chipId) && dock) {
      const chip = document.createElement('button');
      chip.id = chipId;
      chip.className = 'minimized-window-bar';
      chip.innerHTML = `<span style="color:#38bdf8">🦈</span><span>Wireshark</span><span style="color:#ef4444;font-size:12px;margin-left:4px" data-close="true">×</span>`;
      chip.onclick = (e) => {
        if (e.target.dataset.close === 'true' || e.target.innerText === '×') {
          chip.remove();
        } else {
          chip.remove();
          this.openWiresharkModal();
        }
      };
      dock.appendChild(chip);
    }
  }

  initPduWidgetDraggable() {
    const widget = document.getElementById('pdu-floating-mini-widget');
    const header = widget?.querySelector('.pdu-mini-header');
    if (!widget || !header || widget._pduDragInit) return;
    widget._pduDragInit = true;

    // Make PDU widget cleanly resizable (bottom-right handle + flex body)
    widget.style.display = '';
    widget.style.minWidth = '340px';
    widget.style.minHeight = '170px';
    widget.style.maxWidth = '92vw';
    widget.style.maxHeight = '82vh';
    const bodyEl = widget.querySelector('.pdu-mini-body');
    if (bodyEl) {
      bodyEl.style.flex = '1 1 auto';
      bodyEl.style.overflow = 'auto';
      bodyEl.style.maxHeight = 'none';
    }
    if (!widget.querySelector('.pdu-mini-resizer')) {
      const resizer = document.createElement('div');
      resizer.className = 'pdu-mini-resizer';
      resizer.title = 'Arrastra para redimensionar ventana PDU';
      resizer.style.cssText = 'position:absolute;right:0;bottom:0;width:14px;height:14px;cursor:nwse-resize;z-index:20;background:linear-gradient(135deg,transparent 50%,rgba(234,118,0,0.8) 50%);border-bottom-right-radius:6px';
      widget.appendChild(resizer);

      let isResizing = false, rStartX = 0, rStartY = 0, rInitW = 0, rInitH = 0;
      resizer.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        isResizing = true;
        rStartX = e.clientX;
        rStartY = e.clientY;
        const r = widget.getBoundingClientRect();
        rInitW = r.width;
        rInitH = r.height;
      });
      window.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        const nextW = Math.max(340, Math.min(window.innerWidth - 40, Math.round(rInitW + (e.clientX - rStartX))));
        const nextH = Math.max(170, Math.min(window.innerHeight - 100, Math.round(rInitH + (e.clientY - rStartY))));
        widget.style.width = nextW + 'px';
        widget.style.height = nextH + 'px';
      });
      window.addEventListener('mouseup', () => { isResizing = false; });
    }

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      header.style.cursor = 'grabbing';

      const rect = widget.getBoundingClientRect();
      const parentRect = widget.offsetParent ? widget.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      const curLeft = rect.left - parentRect.left;
      const curTop = rect.top - parentRect.top;

      widget.style.transform = 'none';
      widget.style.right = 'auto';
      widget.style.bottom = 'auto';
      widget.style.left = curLeft + 'px';
      widget.style.top = curTop + 'px';

      startX = e.clientX;
      startY = e.clientY;
      initialLeft = curLeft;
      initialTop = curTop;

      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      const parentW = widget.offsetParent ? widget.offsetParent.clientWidth : window.innerWidth;
      const parentH = widget.offsetParent ? widget.offsetParent.clientHeight : window.innerHeight;
      const maxLeft = Math.max(10, parentW - widget.offsetWidth - 10);
      const maxTop = Math.max(10, parentH - widget.offsetHeight - 10);

      const newLeft = Math.max(10, Math.min(maxLeft, initialLeft + dx));
      const newTop = Math.max(10, Math.min(maxTop, initialTop + dy));

      widget.style.left = newLeft + 'px';
      widget.style.top = newTop + 'px';
    });

    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        header.style.cursor = 'grab';
      }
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

  onPduResolved(pkt, success, detail) {
    const tbody = document.getElementById('pdu-mini-tbody');
    const drawerContent = document.getElementById('pdu-drawer-content');
    const row = tbody?.querySelector('tr.pdu-row');
    if (row) {
      const opCell = row.children[4];
      const badge = row.querySelector('.pdu-status-badge');
      if (opCell) opCell.textContent = success ? 'Echo Request ➔ Echo Reply (OK)' : 'Echo Request ➔ Fallido';
      if (badge) {
        badge.className = 'pdu-status-badge ' + (success ? 'pdu-status-success' : 'pdu-status-fail');
        badge.textContent = success ? 'ÉXITO' : 'FALLIDO';
      }
    }
    if (drawerContent) {
      drawerContent.innerHTML = `
        <div style="background:var(--blender-dark-800,#1e293b);padding:6px 8px;border-radius:4px;border-left:3px solid ${success ? '#22c55e' : '#ef4444'}">
          <strong>⚡ Operación Realizada:</strong> ${this.escapeHtml(detail || (success ? 'Envío bidireccional exitoso.' : 'Fallo en el envío.'))}
        </div>
      `;
    }
  }

  showPduFloatingWidget(info) {
    const widget = document.getElementById('pdu-floating-mini-widget');
    const tbody = document.getElementById('pdu-mini-tbody');
    const drawerContent = document.getElementById('pdu-drawer-content');
    if (!widget || !tbody) return;

    widget.classList.remove('hidden');

    const emptyRow = tbody.querySelector('td[colspan]');
    if (emptyRow) tbody.innerHTML = '';

    const tr = document.createElement('tr');
    tr.className = 'pdu-row selected';
    const timeStr = info.time || '0.00s';
    const srcStr = info.src || 'Dispositivo A';
    const dstStr = info.dst || 'Dispositivo B';
    const protoStr = info.proto || 'ICMP';
    const opStr = info.operation || (info.success === null ? '⏳ En tránsito...' : (info.success ? 'Echo Request ➔ Echo Reply' : 'Echo Timeout'));
    const statusClass = info.success === null ? '' : (info.success ? 'pdu-status-success' : 'pdu-status-fail');
    const statusText = info.success === null ? 'EN TRÁNSITO' : (info.success ? 'ÉXITO' : 'FALLIDO');

    tr.innerHTML = `
      <td>${timeStr}</td>
      <td style="font-weight:600;color:var(--text-primary,#f8fafc)">${this.escapeHtml(srcStr)}</td>
      <td style="font-weight:600;color:var(--text-primary,#f8fafc)">${this.escapeHtml(dstStr)}</td>
      <td style="color:#38bdf8">${protoStr}</td>
      <td style="color:var(--text-secondary,#cbd5e1);font-size:10px">${this.escapeHtml(opStr)}</td>
      <td>
        <span class="pdu-status-badge ${statusClass}" style="${info.success === null ? 'background:rgba(56,189,248,0.2);color:#38bdf8;border:1px solid #38bdf8' : ''}">
          ${statusText}
        </span>
      </td>
    `;

    const detailHtml = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
        <div><strong>⏱️ Tiempo:</strong> ${timeStr}</div>
        <div><strong>🌐 Protocolo:</strong> ${protoStr} (RFC 792 - Capa 3 Red)</div>
        <div><strong>📍 Punto de Origen:</strong> ${this.escapeHtml(srcStr)} ${info.srcIp ? `(${info.srcIp})` : ''}</div>
        <div><strong>🎯 Punto de Destino:</strong> ${this.escapeHtml(dstStr)} ${info.dstIp ? `(${info.dstIp})` : ''}</div>
      </div>
      <div style="background:var(--blender-dark-800,#1e293b);padding:6px 8px;border-radius:4px;border-left:3px solid ${info.success === null ? '#38bdf8' : (info.success ? '#22c55e' : '#ef4444')}">
        <strong>⚡ Operación Realizada:</strong> ${this.escapeHtml(info.detail || (info.success ? 'Envío exitoso.' : 'Fallo en la recepción del paquete ICMP.'))}
      </div>
    `;

    if (drawerContent) {
      drawerContent.innerHTML = detailHtml;
    }

    tr.onclick = () => {
      tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
      tr.classList.add('selected');
      if (drawerContent) drawerContent.innerHTML = detailHtml;
    };

    tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
    tbody.prepend(tr);

    while (tbody.children.length > 8) {
      tbody.removeChild(tbody.lastChild);
    }
  }

  // =========================================================================
  // WIRESHARK FLOW GRAPH (SEQUENCE DIAGRAM) FLOATING WINDOW
  // =========================================================================
  openFlowGraphModal() {
    const modal = document.getElementById('modal-flow-graph');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.renderFlowGraph();
    // toast removed
  }

  renderFlowGraph() {
    const container = document.getElementById('flow-graph-svg-container');
    if (!container) return;

    const nodes = Array.from(this.engine.nodes.values());
    const rawPackets = this.engine.packetHistory || [];
    const filterEl = document.getElementById('flow-graph-filter');
    const filterVal = filterEl ? filterEl.value : 'all';

    // Filter packets
    let packets = [...rawPackets];
    if (filterVal !== 'all') {
      packets = packets.filter(p => {
        const proto = (p.protocol || p.type || '').toUpperCase();
        if (filterVal === 'TCP') return proto.includes('TCP') || proto.includes('HTTP');
        if (filterVal === 'ICMP') return proto.includes('ICMP');
        if (filterVal === 'ARP') return proto.includes('ARP');
        if (filterVal === 'DHCP') return proto.includes('DHCP');
        if (filterVal === 'DNS') return proto.includes('DNS');
        if (filterVal === 'STP') return proto.includes('STP');
        return true;
      });
    }

    // Chronological order: reverse so oldest is at top, newest at bottom
    packets = packets.slice(0, 50).reverse();

    if (nodes.length === 0) {
      container.innerHTML = `<div style="text-align:center;padding:60px 20px;color:#64748b;font-size:13px">
        No hay dispositivos creados en la topología. Agrega routers, switches o PCs para ver el flujo.
      </div>`;
      return;
    }

    if (packets.length === 0) {
      container.innerHTML = `<div style="text-align:center;padding:60px 20px;color:#94a3b8;font-size:13px;line-height:1.6">
        <div style="font-size:32px;margin-bottom:10px">📈</div>
        <strong style="color:#f8fafc;font-size:15px">Sin tramas registradas para el filtro seleccionado (${filterVal})</strong><br>
        Genera tráfico en la red mediante Ping (ICMP), Navegación Web (HTTP/DNS), DHCP o iPerf para visualizar las flechas temporales en tiempo real.<br>
        <button id="btn-flow-generate-ping" style="margin-top:14px;background:#0284c7;border:none;color:#fff;padding:6px 14px;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">
          ⚡ Enviar Ping de Demostración
        </button>
      </div>`;
      container.querySelector('#btn-flow-generate-ping')?.addEventListener('click', () => {
        const p1 = nodes.find(n => n.category === 'hosts' || n.category === 'pc' || n.category === 'laptop') || nodes[0];
        const p2 = nodes.find(n => n.id !== p1?.id) || nodes[1];
        if (p1 && p2) {
          const ip2 = Object.values(p2.interfaces || {})[0]?.ip || '192.168.1.1';
          this.engine.startPing(p1.id, ip2);
          this.renderFlowGraph();
          this.updatePacketInspectorUI?.();
        }
      });
      return;
    }

    // Geometry layout
    const colWidth = 170;
    const startX = 90;
    const headerHeight = 70;
    const rowHeight = 44;
    const totalWidth = Math.max(800, startX + nodes.length * colWidth + 60);
    const totalHeight = headerHeight + (packets.length + 1) * rowHeight + 40;

    const colMap = new Map();
    nodes.forEach((n, idx) => {
      colMap.set(n.id, startX + idx * colWidth + colWidth / 2);
    });

    let svg = `<svg width="${totalWidth}" height="${totalHeight}" xmlns="http://www.w3.org/2000/svg" style="font-family:Consolas, monospace;background:#030712">
      <defs>
        <marker id="arrow-tcp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="arrow-icmp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
        </marker>
        <marker id="arrow-arp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="arrow-dhcp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
        </marker>
        <marker id="arrow-dns" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#ec4899" />
        </marker>
        <marker id="arrow-stp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#eab308" />
        </marker>
        <marker id="arrow-default" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
        </marker>
      </defs>`;

    // Draw Column Headers & Vertical Lifelines
    nodes.forEach((n, idx) => {
      const cx = colMap.get(n.id);
      const icon = n.category === 'router' ? '🌐' : (n.category === 'switch' ? '🔀' : (n.category === 'server' ? '🖧' : '🖥️'));
      const ip = Object.values(n.interfaces || {})[0]?.ip || 'Sin IP';

      // Header Box
      svg += `
        <g transform="translate(${cx - 70}, 12)">
          <rect width="140" height="46" rx="6" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />
          <text x="70" y="19" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="bold">${icon} ${n.name}</text>
          <text x="70" y="34" text-anchor="middle" fill="#38bdf8" font-size="10">${ip}</text>
        </g>
        <!-- Lifeline -->
        <line x1="${cx}" y1="${headerHeight}" x2="${cx}" y2="${totalHeight - 20}" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="4,4" />
      `;
    });

    // Draw Packet Rows
    packets.forEach((p, idx) => {
      const y = headerHeight + (idx + 1) * rowHeight;
      const proto = (p.protocol || p.type || 'IP').toUpperCase();

      let color = '#94a3b8';
      let markerId = 'arrow-default';
      if (proto.includes('TCP') || proto.includes('HTTP')) { color = '#38bdf8'; markerId = 'arrow-tcp'; }
      else if (proto.includes('ICMP')) { color = '#c084fc'; markerId = 'arrow-icmp'; }
      else if (proto.includes('ARP')) { color = '#f59e0b'; markerId = 'arrow-arp'; }
      else if (proto.includes('DHCP')) { color = '#22c55e'; markerId = 'arrow-dhcp'; }
      else if (proto.includes('DNS')) { color = '#ec4899'; markerId = 'arrow-dns'; }
      else if (proto.includes('STP')) { color = '#eab308'; markerId = 'arrow-stp'; }

      // Resolve coordinates
      let x1 = p.srcNodeId ? colMap.get(p.srcNodeId) : null;
      let x2 = p.dstNodeId ? colMap.get(p.dstNodeId) : null;

      if (!x1 && p.srcIp) {
        for (const [nid, n] of this.engine.nodes) {
          if (Object.values(n.interfaces || {}).some(i => i.ip === p.srcIp)) { x1 = colMap.get(nid); break; }
        }
      }
      if (!x2 && p.dstIp) {
        for (const [nid, n] of this.engine.nodes) {
          if (Object.values(n.interfaces || {}).some(i => i.ip === p.dstIp)) { x2 = colMap.get(nid); break; }
        }
      }

      // Default fallback coordinates if unmapped
      if (!x1) x1 = startX + 40;
      if (!x2) x2 = totalWidth - 100;

      // Time label on left
      svg += `<text x="12" y="${y + 4}" fill="#64748b" font-size="10.5">${p.time || '00:00:00'}</text>`;

      // Horizontal Row Alternate Background
      svg += `<rect x="0" y="${y - 18}" width="${totalWidth}" height="${rowHeight}" fill="${idx % 2 === 0 ? 'rgba(255,255,255,0.015)' : 'transparent'}" />`;

      if (x1 === x2) {
        // Self loop
        svg += `
          <path d="M ${x1} ${y} C ${x1 + 35} ${y - 15}, ${x1 + 35} ${y + 15}, ${x1 + 8} ${y + 4}" fill="none" stroke="${color}" stroke-width="2" marker-end="url(#${markerId})" />
          <text x="${x1 + 42}" y="${y + 4}" fill="${color}" font-size="10.5" font-weight="600">[#${p.num}] ${proto}: ${p.info || ''}</text>
        `;
      } else {
        const isLeftToRight = x2 > x1;
        const midX = (x1 + x2) / 2;
        const targetX = isLeftToRight ? (x2 - 6) : (x2 + 6);

        svg += `
          <g class="flow-packet-row" data-pkt-num="${p.num}" style="cursor:pointer">
            <line x1="${x1}" y1="${y}" x2="${targetX}" y2="${y}" stroke="${color}" stroke-width="2" marker-end="url(#${markerId})" />
            <rect x="${midX - 70}" y="${y - 16}" width="140" height="15" rx="3" fill="#090d16" stroke="${color}" stroke-width="0.8" opacity="0.9" />
            <text x="${midX}" y="${y - 5}" text-anchor="middle" fill="${color}" font-size="10" font-weight="bold">[#${p.num}] ${proto}</text>
            <text x="${midX}" y="${y + 13}" text-anchor="middle" fill="#cbd5e1" font-size="9.5">${(p.info || '').slice(0, 32)}</text>
          </g>
        `;
      }
    });

    svg += '</svg>';
    container.innerHTML = svg;

    // Click handler on packet rows to highlight in Wireshark inspector
    container.querySelectorAll('.flow-packet-row').forEach(row => {
      row.addEventListener('click', () => {
        const pNum = parseInt(row.getAttribute('data-pkt-num'));
        this.openDrawerTab('packet-inspector');
        const targetPkt = this.engine?.packetHistory?.find(p => p.num === pNum) || this.engine?.packetHistory?.[0];
        if (targetPkt) {
          this.renderPacketDetails(targetPkt);
          const listTbody = document.getElementById('packet-log-tbody');
          if (listTbody) {
            listTbody.querySelectorAll('tr').forEach(r => {
              const firstTd = r.querySelector('td');
              if (firstTd && parseInt(firstTd.innerText) === pNum) {
                r.style.outline = '2px solid #38bdf8';
                r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              } else {
                r.style.outline = 'none';
              }
            });
          }
        }
        this._showToast(`🦈 Inspeccionando trama #${pNum} (${targetPkt?.protocol || 'Packet'}) en Wireshark.`, 'info');
      });
    });
  }



  // =========================================================================
  // PILLAR 3 & 4: 7-LAYER OSI MODEL INSPECTOR, PCAP EXPORT & LAB GRADER
  // =========================================================================

  openOsiInspector(packet = null) {
    const modal = document.getElementById('modal-osi-inspector');
    if (!modal) return;

    if (!packet) {
      packet = this.currentSelectedPacket || this.lastCapturedPacket || (this.engine.packetHistory && this.engine.packetHistory[this.engine.packetHistory.length - 1]) || {
        id: 'pkt_sample',
        timestamp: Date.now(),
        srcIp: '192.168.1.10',
        dstIp: '192.168.2.50',
        srcMac: '0050.7966.6801',
        dstMac: '0001.42A3.89B1',
        proto: 'ICMP',
        srcPortName: 'FastEthernet0/1',
        dstPortName: 'GigabitEthernet0/0',
        deviceName: 'Router1',
        info: 'Echo (ping) request  id=0x0001, seq=1/256, ttl=128',
        length: 74,
        ttl: 128
      };
    }
    this.currentInspectedPacket = packet;
    this.currentOsiTab = 'layers';

    const devBadge = document.getElementById('osi-modal-device-badge');
    if (devBadge) {
      devBadge.innerText = `Dispositivo: ${packet.deviceName || 'Router1'}`;
    }

    modal.classList.remove('hidden');
    this.renderOsiInspectorContent();
    // toast removed
  }

  renderOsiInspectorContent() {
    const container = document.getElementById('osi-tab-content');
    if (!container) return;

    const pkt = this.currentInspectedPacket || {};
    const tab = this.currentOsiTab || 'layers';

    if (tab === 'layers') {
      container.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;min-height:100%;box-sizing:border-box">
          <!-- IN LAYERS -->
          <div style="background:#090d16;border:1px solid #1e293b;border-radius:6px;padding:14px;display:flex;flex-direction:column;gap:10px;overflow-y:auto">
            <div style="font-size:12px;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid #1e293b;padding-bottom:6px;display:flex;align-items:center;gap:6px">
              <span style="color:#38bdf8;font-weight:bold">▼</span> Capas Entrantes (In Layers)
            </div>

            <!-- Layer 1 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#ea7600;color:#ffffff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">Capa 1</span>
                <span>Física (Puerto ${pkt.srcPortName || 'FastEthernet0/1'})</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. El puerto ${pkt.srcPortName || 'FastEthernet0/1'} recibe la trama física y sincroniza el preámbulo binario.<br>
                2. Nivel de señal y polaridad correctas. El medio transmite la trama a la Capa 2.
              </div>
            </div>

            <!-- Layer 2 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#ea7600;color:#ffffff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">Capa 2</span>
                <span>Enlace de Datos (Ethernet II)</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. Dirección MAC Destino: <code style="color:#38bdf8">${pkt.dstMac || '0001.42A3.89B1'}</code>.<br>
                2. La MAC coincide con la dirección de la interfaz o es una trama Broadcast.<br>
                3. Verificación FCS / CRC: Válido (0 errores). El dispositivo extrae el paquete y lo pasa a Capa 3.
              </div>
            </div>

            <!-- Layer 3 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#ea7600;color:#ffffff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">Capa 3</span>
                <span>Red (IPv4 / Enrutamiento)</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. Cabecera IPv4: Origen <code style="color:#22c55e">${pkt.srcIp || '192.168.1.10'}</code> → Destino <code style="color:#f59e0b">${pkt.dstIp || '192.168.2.50'}</code>.<br>
                2. El dispositivo consulta su tabla de enrutamiento interna.<br>
                3. Ruta coincidente encontrada hacia la subred destino. El TTL decrece en 1 (${pkt.ttl || 128} → ${(pkt.ttl || 128) - 1}).
              </div>
            </div>

            <!-- Layer 4 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#ea7600;color:#ffffff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">Capa 4</span>
                <span>Transporte (${pkt.proto || 'ICMP'})</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. Protocolo detectado: <strong style="color:#f8fafc">${pkt.proto || 'ICMP'}</strong>.<br>
                2. Segmento verificado con Checksum válido. Sin congestión en socket.
              </div>
            </div>

            <!-- Layer 7 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#ea7600;color:#ffffff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">Capa 7</span>
                <span>Aplicación (${pkt.proto || 'ICMP'} Payload)</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                ${pkt.info || 'Echo (ping) request PDU - Solicitud de conectividad de extremo a extremo.'}
              </div>
            </div>
          </div>

          <!-- OUT LAYERS -->
          <div style="background:#090d16;border:1px solid #1e293b;border-radius:6px;padding:14px;display:flex;flex-direction:column;gap:10px;overflow-y:auto">
            <div style="font-size:12px;font-weight:800;color:#22c55e;text-transform:uppercase;border-bottom:1px solid #1e293b;padding-bottom:6px;display:flex;align-items:center;gap:6px">
              <span style="color:#22c55e;font-weight:bold">▲</span> Capas Salientes (Out Layers)
            </div>

            <!-- Out Layer 7 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#22c55e;color:#090d16;padding:2px 8px;border-radius:10px;font-size:10px">Capa 7</span>
                <span>Aplicación</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. El proceso envía la PDU de respuesta o reenvío hacia la capa inferior.
              </div>
            </div>

            <!-- Out Layer 4 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#22c55e;color:#090d16;padding:2px 8px;border-radius:10px;font-size:10px">Capa 4</span>
                <span>Transporte</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. Se encapsula la PDU en el protocolo de transporte correspondiente (${pkt.proto || 'ICMP'}).
              </div>
            </div>

            <!-- Out Layer 3 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#22c55e;color:#090d16;padding:2px 8px;border-radius:10px;font-size:10px">Capa 3</span>
                <span>Red (Próximo Salto)</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. La dirección IP de destino es <code style="color:#f59e0b">${pkt.dstIp || '192.168.2.50'}</code>.<br>
                2. Próximo salto determinado en la tabla FIB. Salida asignada por <code style="color:#38bdf8">${pkt.dstPortName || 'GigabitEthernet0/0'}</code>.<br>
                3. Se calcula el nuevo checksum IPv4.
              </div>
            </div>

            <!-- Out Layer 2 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#22c55e;color:#090d16;padding:2px 8px;border-radius:10px;font-size:10px">Capa 2</span>
                <span>Enlace de Datos (Encapsulación MAC)</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. El dispositivo busca la MAC del próximo salto en su tabla ARP.<br>
                2. Entrada ARP encontrada. Se encapsula el paquete en una trama Ethernet II con MAC Origen <code style="color:#38bdf8">${pkt.srcMac || '0050.7966.6801'}</code>.<br>
                3. Se añade el campo FCS (Frame Check Sequence) al final de la trama.
              </div>
            </div>

            <!-- Out Layer 1 -->
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px">
              <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;color:#f8fafc">
                <span style="background:#22c55e;color:#090d16;padding:2px 8px;border-radius:10px;font-size:10px">Capa 1</span>
                <span>Física (Transmisión por ${pkt.dstPortName || 'GigabitEthernet0/0'})</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.45">
                1. El puerto ${pkt.dstPortName || 'GigabitEthernet0/0'} modula la trama en señales electromagnéticas.<br>
                2. La trama viaja por el enlace físico hacia el siguiente nodo de la red.
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div style="background:#090d16;border:1px solid #1e293b;border-radius:6px;padding:16px;color:#f8fafc;font-family:monospace">
          <div style="font-size:13px;font-weight:800;color:#38bdf8;margin-bottom:12px;display:flex;align-items:center;gap:8px">
            <span>📦</span> Cabeceras de Trama ${tab === 'inbound' ? 'Entrante (Inbound PDU)' : 'Saliente (Outbound PDU)'}
          </div>

          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:4px;padding:10px;margin-bottom:12px">
            <div style="color:#22c55e;font-weight:700;margin-bottom:6px">ETHERNET II FRAME</div>
            <div style="font-size:11px;color:#94a3b8;display:grid;grid-template-columns:120px 1fr;gap:4px">
              <span>PREAMBLE:</span><span style="color:#f8fafc">0x55555555555555D5</span>
              <span>DEST MAC:</span><span style="color:#38bdf8">${pkt.dstMac || '00:01:42:A3:89:B1'}</span>
              <span>SRC MAC:</span><span style="color:#38bdf8">${pkt.srcMac || '00:50:79:66:68:01'}</span>
              <span>TYPE:</span><span style="color:#f59e0b">0x0800 (IPv4 - Internet Protocol version 4)</span>
            </div>
          </div>

          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:4px;padding:10px;margin-bottom:12px">
            <div style="color:#38bdf8;font-weight:700;margin-bottom:6px">INTERNET PROTOCOL VERSION 4 (IPv4)</div>
            <div style="font-size:11px;color:#94a3b8;display:grid;grid-template-columns:120px 1fr;gap:4px">
              <span>VERSION:</span><span style="color:#f8fafc">4 (IHL: 5 / 20 bytes)</span>
              <span>DIFF SERVICES:</span><span style="color:#f8fafc">0x00 (DSCP: CS0, ECN: Not-ECT)</span>
              <span>TOTAL LENGTH:</span><span style="color:#f8fafc">${pkt.length || 74} bytes</span>
              <span>IDENTIFICATION:</span><span style="color:#f8fafc">0x14F2 (5362)</span>
              <span>FLAGS / FRAG:</span><span style="color:#f8fafc">0x4000 (Don't Fragment, Offset 0)</span>
              <span>TIME TO LIVE:</span><span style="color:#f8fafc">${pkt.ttl || 128}</span>
              <span>PROTOCOL:</span><span style="color:#f59e0b">${pkt.proto === 'TCP' ? '6 (TCP)' : (pkt.proto === 'UDP' ? '17 (UDP)' : '1 (ICMP)')}</span>
              <span>CHECKSUM:</span><span style="color:#22c55e">0x4A1E [Correcto]</span>
              <span>SOURCE IP:</span><span style="color:#22c55e">${pkt.srcIp || '192.168.1.10'}</span>
              <span>DEST IP:</span><span style="color:#f59e0b">${pkt.dstIp || '192.168.2.50'}</span>
            </div>
          </div>

          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:4px;padding:10px">
            <div style="color:#f59e0b;font-weight:700;margin-bottom:6px">${pkt.proto || 'ICMP'} PROTOCOL DATA</div>
            <div style="font-size:11px;color:#94a3b8;line-height:1.5">
              ${pkt.info || 'Echo (ping) request  id=0x0001, seq=1/256, ttl=128, data=32 bytes'}<br>
              <div style="margin-top:8px;padding:6px;background:#030712;border-radius:4px;color:#64748b;font-size:10px;word-break:break-all">
                61 62 63 64 65 66 67 68 69 6a 6b 6c 6d 6e 6f 70 71 72 73 74 75 76 77 61 62 63 64 65 66 67 68 69
              </div>
            </div>
          </div>
        </div>
      `;
    }
  }

  exportSimulationToPCAP() {
    const packets = this.engine?.packetHistory || [];
    if (packets.length === 0) {
      this._showToast('⚠️ No hay paquetes capturados en la sesión para exportar.', 'warning');
      return;
    }

    const globalHeader = new Uint8Array(24);
    const gView = new DataView(globalHeader.buffer);
    gView.setUint32(0, 0xa1b2c3d4, true);
    gView.setUint16(4, 2, true);
    gView.setUint16(6, 4, true);
    gView.setInt32(8, 0, true);
    gView.setUint32(12, 0, true);
    gView.setUint32(16, 65535, true);
    gView.setUint32(20, 1, true);

    const chunks = [];
    let totalLen = 24;
    const baseSec = Math.floor(Date.now() / 1000) - packets.length;

    packets.forEach((p, idx) => {
      const frame = new Uint8Array(64);
      frame[0] = 0x00; frame[1] = 0x01; frame[2] = 0x42; frame[3] = 0xa3; frame[4] = 0x89; frame[5] = 0xb1;
      frame[6] = 0x00; frame[7] = 0x50; frame[8] = 0x79; frame[9] = 0x66; frame[10] = 0x68; frame[11] = 0x01;
      const pKind = (p.proto || p.type || 'ICMP').toUpperCase();
      frame[12] = pKind.includes('ARP') ? 0x08 : 0x08;
      frame[13] = pKind.includes('ARP') ? 0x06 : 0x00;
      frame[14] = 0x45; frame[15] = 0x00;
      frame[16] = 0x00; frame[17] = 0x32;
      frame[18] = 0x12; frame[19] = 0x34;
      frame[20] = 0x40; frame[21] = 0x00;
      frame[22] = p.ttl || 64;
      frame[23] = (pKind.includes('TCP') || pKind.includes('HTTP')) ? 0x06 : ((pKind.includes('UDP') || pKind.includes('DHCP') || pKind.includes('DNS')) ? 0x11 : 0x01);
      frame[24] = 0x00; frame[25] = 0x00;

      const parseIp = (ipStr, offset) => {
        const octets = (ipStr || '192.168.1.1').split('.').map(Number);
        for (let i = 0; i < 4; i++) frame[offset + i] = octets[i] || 0;
      };
      parseIp(p.srcIp || '192.168.1.10', 26);
      parseIp(p.dstIp || '192.168.2.50', 30);

      const recHeader = new Uint8Array(16);
      const rView = new DataView(recHeader.buffer);
      rView.setUint32(0, baseSec + idx, true);
      rView.setUint32(4, (idx * 50000) % 1000000, true);
      rView.setUint32(8, frame.length, true);
      rView.setUint32(12, frame.length, true);

      chunks.push(recHeader, frame);
      totalLen += 16 + frame.length;
    });

    const fullBuf = new Uint8Array(totalLen);
    fullBuf.set(globalHeader, 0);
    let off = 24;
    chunks.forEach(c => {
      fullBuf.set(c, off);
      off += c.length;
    });

    const blob = new Blob([fullBuf], { type: 'application/vnd.tcpdump.pcap' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jaspe_traffic_capture_${Date.now()}.pcap`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this._showToast(`💾 Captura PCAP descargada (${packets.length} tramas). Ábrela en Wireshark real.`, 'success');
  }

  openLabGraderModal() {
    const modal = document.getElementById('modal-lab-grader');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.renderLabGraderContent();
    // toast removed
  }

  renderLabGraderContent() {
    const mgr = window.app?.guidedLabsManager || window.app?.guidedLabs;
    const currentLab = mgr?.getCurrentLab?.() || (window.GUIDED_LABS && window.GUIDED_LABS[0]);
    const ev = mgr?.evaluateLab?.(currentLab) || { percent: 0, completed: 0, total: 0, taskStates: [] };

    const titleEl = document.getElementById('lab-grader-modal-title');
    if (titleEl && currentLab) {
      titleEl.innerText = `Evaluación: ${currentLab.title || 'Laboratorio CCNA'}`;
    }

    const pctEl = document.getElementById('grader-score-percent');
    if (pctEl) pctEl.innerText = `${ev.percent}%`;

    const countsEl = document.getElementById('grader-score-counts');
    if (countsEl) countsEl.innerText = `${ev.completed} / ${ev.total}`;

    const fillEl = document.getElementById('grader-score-fill');
    if (fillEl) fillEl.style.width = `${ev.percent}%`;

    const listEl = document.getElementById('grader-checklist-container');
    if (listEl) {
      if (!ev.taskStates || ev.taskStates.length === 0) {
        listEl.innerHTML = `<div style="text-align:center;color:#64748b;padding:30px">No hay una práctica guiada activa. Selecciona una en el menú de Prácticas para calificarla.</div>`;
      } else {
        listEl.innerHTML = ev.taskStates.map((t, idx) => `
          <div style="background:#0f172a;border:1px solid ${t.done ? '#1e3a5f' : '#334155'};border-left:4px solid ${t.done ? '#22c55e' : '#ef4444'};border-radius:6px;padding:12px;margin-bottom:10px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
            <div style="flex:1">
              <div style="font-size:12px;font-weight:700;color:${t.done ? '#38bdf8' : '#f8fafc'};display:flex;align-items:center;gap:6px">
                <span>${t.done ? '✓' : '✕'}</span>
                <span>Objetivo ${idx + 1}: ${t.label}</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;margin-top:4px;line-height:1.4">
                ${t.hint || t.tutorial || 'Configuración pendiente en la topología.'}
              </div>
            </div>
            <span style="background:${t.done ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'};color:${t.done ? '#22c55e' : '#ef4444'};border:1px solid ${t.done ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'};padding:2px 8px;border-radius:12px;font-size:10.5px;font-weight:700">
              ${t.done ? 'Cumplido' : 'Pendiente'}
            </span>
          </div>
        `).join('');
      }
    }
  }

  initAdvancedCiscoFeatures() {
    // OSI modal tabs
    const setOsiTab = (tab) => {
      this.currentOsiTab = tab;
      document.querySelectorAll('.osi-nav-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === tab || b.id.includes(tab));
        b.style.background = b.classList.contains('active') ? '#0284c7' : '#1e293b';
        b.style.color = b.classList.contains('active') ? '#fff' : '#94a3b8';
      });
      this.renderOsiInspectorContent();
    };

    document.getElementById('osi-tab-btn-layers')?.addEventListener('click', () => setOsiTab('layers'));
    document.getElementById('osi-tab-btn-inbound')?.addEventListener('click', () => setOsiTab('inbound'));
    document.getElementById('osi-tab-btn-outbound')?.addEventListener('click', () => setOsiTab('outbound'));

    document.getElementById('btn-close-osi-inspector')?.addEventListener('click', () => {
      document.getElementById('modal-osi-inspector')?.classList.add('hidden');
    });
    document.getElementById('btn-osi-close-footer')?.addEventListener('click', () => {
      document.getElementById('modal-osi-inspector')?.classList.add('hidden');
    });

    document.getElementById('btn-open-osi-inspector')?.addEventListener('click', () => {
      this.openOsiInspector();
    });

    document.getElementById('btn-export-pcap')?.addEventListener('click', () => {
      this.exportSimulationToPCAP();
    });

    document.getElementById('btn-modal-open-osi')?.addEventListener('click', () => {
      this.openOsiInspector();
    });

    document.getElementById('btn-modal-export-pcap')?.addEventListener('click', () => {
      this.exportSimulationToPCAP();
    });

    document.getElementById('btn-close-wireshark')?.addEventListener('click', () => {
      this.closeWiresharkModal();
    });

    document.getElementById('btn-min-wireshark')?.addEventListener('click', () => {
      this.minimizeWiresharkModal();
    });

    document.getElementById('btn-max-wireshark')?.addEventListener('click', () => {
      const box = document.querySelector('#modal-wireshark .modal-box');
      box?.classList.toggle('maximized');
    });

    // Grader buttons
    document.getElementById('tb-lab-grader')?.addEventListener('click', () => {
      this.openLabGraderModal();
    });
    document.getElementById('btn-grader-refresh')?.addEventListener('click', () => {
      this.renderLabGraderContent();
      this._showToast('🔄 Evaluación de laboratorio recalculada.', 'info');
    });
    document.getElementById('btn-close-lab-grader')?.addEventListener('click', () => {
      document.getElementById('modal-lab-grader')?.classList.add('hidden');
    });
    document.getElementById('btn-grader-close-footer')?.addEventListener('click', () => {
      document.getElementById('modal-lab-grader')?.classList.add('hidden');
    });
  }

}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
  });
} else {
  window.app = new App();
}


App.prototype.exportToJSON = function () {
  if (typeof ExportImportManager !== 'undefined' && ExportImportManager.exportToJSON) {
    return ExportImportManager.exportToJSON(this.engine);
  }
  return JSON.stringify({
    version: '2026.1',
    nodes: Array.from(this.engine.nodes.values()),
    links: this.engine.links
  });
};

App.prototype.importFromJSON = function (jsonStr) {
  if (typeof ExportImportManager !== 'undefined' && ExportImportManager.importFromJSON) {
    const res = ExportImportManager.importFromJSON(this.engine, typeof jsonStr === 'string' ? jsonStr : JSON.stringify(jsonStr));
    this.selectedNode = null;
    this.updatePropertiesUI?.(null);
    this.updateOutlinerUI?.();
    this.updateSceneStats?.();
    this.updateDiagnosticsUI?.();
    this.canvasRenderer?.render();
    if (this.physicalRenderer) this.physicalRenderer.render();
    return res;
  }
  return { success: false };
};

App.prototype.loadTemplate = function (tpl) {
  if (this.canvasRenderer?.isModificationBlocked?.()) {
    this.canvasRenderer._notifyModificationBlocked();
    return;
  }
  if (typeof TopologyTemplates !== 'undefined' && TopologyTemplates.loadTemplate) {
    TopologyTemplates.loadTemplate(this.engine, tpl);
    this.selectedNode = null;
    this.updatePropertiesUI?.(null);
    this.updateOutlinerUI?.();
    this.updateSceneStats?.();
    this.updateDiagnosticsUI?.();
    this.canvasRenderer?.render();
    window.collaborationEngine?.pushLocalTopologyChange?.();
  }
};

App.prototype.openGuidedLabs = function () {
  return this.openGuidedLabsModal();
};

App.prototype.cutLink = function (linkId) {
  const res = this.engine.toggleLinkFault(linkId);
  this.canvasRenderer?.render();
  return res;
};

App.prototype.restoreLink = function (linkId) {
  const link = this.engine.links.find(l => l.id === linkId);
  if (link && link.isFaulted) {
    const res = this.engine.toggleLinkFault(linkId);
    this.canvasRenderer?.render();
    return res;
  }
  return false;
};

