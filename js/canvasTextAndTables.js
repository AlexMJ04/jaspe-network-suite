/**
 * ============================================================================
 * JASPE NETWORK SUITE — TRANSPARENT CANVAS TEXT & WORD/GOOGLE-DOCS TABLES
 * - 100% locked to world (x, y) via animate() transform (zero pan/zoom drift)
 * - Single-line theme-aware format bar (never closes/deletes empty text box)
 * - Word-style resizable & auto-fitting transparent text boxes (E / S / SE handles)
 * - Word/Google-Docs tables: drag ANY column or row border to resize with
 *   smart text-content minimum-size limits (never crushes text)
 * - Word-style Pencil "Dibujar tabla" tool: straightened H/V lines auto-snap
 *   and build exact proportional columns & rows
 * - Shift+Click & Marquee multi-selection paired with devices
 * - Delete/Backspace blocked from deleting element while typing
 * ============================================================================
 */
(function (window) {
  'use strict';

  const FONT_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30, 32, 34];

  const ICONS = {
    table: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line></svg>',
    drawPen: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path></svg>',
    ipNet: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
    border: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 2"></rect></svg>',
    trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
    chevDown: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"></polyline></svg>'
  };

  const PENCIL_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23EA7600' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z' fill='%231e293b'/%3E%3C/svg%3E") 2 22, crosshair`;

  class CanvasTextAndTablesManager {
    constructor() {
      this.texts = [];
      this.tables = [];
      this.selectedKind = null;
      this.selectedId = null;
      this.selectedTexts = new Set();
      this.selectedTables = new Set();
      this.editingTextId = null;
      this.editingTableId = null;
      this.layerEl = null;
      this.worldEl = null;
      this.formatBarEl = null;
      this.tableDropdownEl = null;
      this._drawMode = null;
      this._groupDragOffsets = null;
      this._lastTransform = '';
      this._interactingWithBar = false;
      this._measureCanvas = null;

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.init());
      } else {
        this.init();
      }
    }

    init() {
      setTimeout(() => {
        this._ensureLayer();
        this._ensureFormatBar();
        this._injectLeftToolbarTableButton();
        this._hookKeyboard();
        this.render();
      }, 450);
    }

    _canEditNotes() {
      if (window.app?.canvasRenderer?.isReadOnly || window.app?.canvasRenderer?.isLockedByBroadcast) return false;
      const perms = window.collaborationEngine?.enforcedRoomPermissions;
      if (perms && perms.canEditNotes === false) return false;
      return true;
    }

    _getThemeDefaults() {
      const isLight = document.body?.classList.contains('theme-light-mode');
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--blender-orange').trim() || '#ea7600';
      return {
        isLight,
        accent,
        textColor: isLight ? '#0f172a' : '#f8fafc',
        tableBg: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(15,23,42,0.88)',
        tableHeaderBg: isLight ? '#e2e8f0' : '#0f172a',
        tableHeaderColor: isLight ? '#0f172a' : accent,
        tableBorderColor: isLight ? '#94a3b8' : '#334155',
        barBg: isLight ? 'rgba(255,255,255,0.98)' : 'rgba(18,22,30,0.97)',
        barBorder: isLight ? '#cbd5e1' : '#334155',
        ctrlBg: isLight ? '#f1f5f9' : '#0f172a',
        btnBg: isLight ? '#f8fafc' : '#1e293b',
        ctrlText: isLight ? '#0f172a' : '#f8fafc',
        ctrlBorder: isLight ? '#cbd5e1' : '#334155'
      };
    }

    _resolveAdaptiveColor(item, fallbackColor) {
      const defs = this._getThemeDefaults();
      if (!item || !item.color || item.colorMode === 'auto') return fallbackColor || defs.textColor;
      const c = String(item.color).trim().toLowerCase();
      // Monochrome theme defaults automatically adapt between Light & Dark users!
      const autoDefaults = new Set([
        '#f8fafc', '#f1f5f9', '#ffffff', '#eceff4', '#cdd6f4', '#ebdbb2', '#e0def4', '#eee8d5', '#fcfcfa', '#abb2bf', '#c0caf5',
        '#0f172a', '#000000', '#1f2328', '#2e3440', '#3c3836', '#073642', '#111827', '#4c4f69', '#383a42', '#575279', '#575f66'
      ]);
      if (autoDefaults.has(c)) return fallbackColor || defs.textColor;
      return item.color;
    }

    _measureTextWidth(text, fontSize, fontFamily, bold) {
      if (!this._measureCanvas) this._measureCanvas = document.createElement('canvas');
      const ctx = this._measureCanvas.getContext('2d');
      ctx.font = `${bold ? '700' : '400'} ${fontSize || 12}px ${fontFamily || 'Inter, sans-serif'}`;
      const lines = String(text || '').split(/\r?\n/);
      let maxW = 0;
      lines.forEach(line => {
        // Check longest word so column never cuts a word mid-character
        const words = line.split(/\s+/).filter(Boolean);
        words.forEach(w => {
          const mw = ctx.measureText(w).width;
          if (mw > maxW) maxW = mw;
        });
      });
      return Math.ceil(maxW);
    }

    _getMinColWidth(tb, cIdx) {
      let minW = 44;
      (tb.rows || []).forEach((row, rIdx) => {
        const val = String(row[cIdx] || '').trim();
        if (val) {
          const wordW = this._measureTextWidth(val, tb.fontSize || 12, tb.fontFamily, rIdx === 0 || tb.bold);
          minW = Math.max(minW, wordW + 20);
        }
      });
      return minW;
    }

    _getMinRowHeight(tableEl, rIdx, tb) {
      let minH = 24;
      const tr = tableEl?.rows?.[rIdx];
      if (!tr) return minH;
      const rowData = tb.rows?.[rIdx] || [];
      Array.from(tr.cells).forEach((cell, cIdx) => {
        const txt = String(rowData[cIdx] || cell.innerText || '').trim();
        if (txt) {
          // Measure natural content height using Range over cell contents
          try {
            const range = document.createRange();
            range.selectNodeContents(cell);
            const z = window.app?.canvasRenderer?.getEffectiveZoom?.() || window.app?.canvasRenderer?.zoom || 1;
            const rectH = range.getBoundingClientRect().height / z;
            minH = Math.max(minH, Math.ceil(rectH) + 12);
          } catch (e) {
            minH = Math.max(minH, (tb.fontSize || 12) + 14);
          }
        }
      });
      return minH;
    }

    _ensureLayer() {
      if (this.layerEl && document.body.contains(this.layerEl) && this.worldEl) return this.worldEl;
      const canvas = document.getElementById('network-canvas') || window.app?.canvasRenderer?.canvas;
      const parent = canvas ? canvas.parentElement : document.body;
      if (parent && window.getComputedStyle(parent).position === 'static') {
        parent.style.position = 'relative';
      }
      const layer = document.createElement('div');
      layer.id = 'canvas-rich-annotations-layer';
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:25';

      const world = document.createElement('div');
      world.id = 'canvas-rich-annotations-world';
      world.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;pointer-events:none';
      layer.appendChild(world);

      parent.appendChild(layer);
      this.layerEl = layer;
      this.worldEl = world;
      return world;
    }

    syncWorldTransform(panX, panY, effZoom) {
      if (!this.worldEl) return;
      const key = `${Math.round(panX * 10) / 10},${Math.round(panY * 10) / 10},${Math.round(effZoom * 1000) / 1000}`;
      if (key !== this._lastTransform) {
        this._lastTransform = key;
        this.worldEl.style.transform = `translate(${panX}px, ${panY}px) scale(${effZoom})`;
      }
    }

    _injectLeftToolbarTableButton() {
      if (document.getElementById('tool-table-dropdown')) return;
      const noteBtn = document.getElementById('tool-note');
      if (!noteBtn || !noteBtn.parentElement) return;
      noteBtn.title = 'Cuadro de Texto Transparente (Clic en el lienzo para escribir)';

      const tblBtn = document.createElement('button');
      tblBtn.id = 'tool-table-dropdown';
      tblBtn.className = 'ws-tool-btn';
      tblBtn.title = 'Tabla (Cuadrícula estilo Google Docs o Lápiz Dibujar Tabla)';
      tblBtn.innerHTML = ICONS.table;
      tblBtn.onclick = (e) => {
        e.stopPropagation();
        if (!this._canEditNotes()) {
          window.app?._showToast?.('No tienes permiso para insertar tablas.', 'warning');
          return;
        }
        this.toggleTableDropdown(tblBtn);
      };
      noteBtn.insertAdjacentElement('afterend', tblBtn);
    }

    _ensureFormatBar() {
      if (this.formatBarEl && document.body.contains(this.formatBarEl)) return this.formatBarEl;
      if (!document.getElementById('ct-format-bar-reset-css')) {
        const st = document.createElement('style');
        st.id = 'ct-format-bar-reset-css';
        st.textContent = `
          #canvas-text-format-bar select {
            height: 26px !important;
            min-height: 26px !important;
            padding: 0 4px !important;
            margin: 0 !important;
            line-height: 1.2 !important;
            font-size: 11.5px !important;
            box-sizing: border-box !important;
            vertical-align: middle !important;
          }
          #canvas-text-format-bar button {
            height: 26px !important;
            min-height: 26px !important;
            padding: 0 6px !important;
            margin: 0 !important;
            line-height: 1 !important;
            box-sizing: border-box !important;
          }
          #canvas-text-format-bar #ct-btn-bold,
          #canvas-text-format-bar #ct-btn-italic,
          #canvas-text-format-bar #ct-btn-underline,
          #canvas-text-format-bar #ct-btn-delete-sel {
            padding: 0 !important;
            width: 26px !important;
          }
        `;
        document.head.appendChild(st);
      }
      const bar = document.createElement('div');
      bar.id = 'canvas-text-format-bar';
      // Strictly ONE SINGLE HORIZONTAL LINE (flex-wrap: nowrap)
      bar.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:99960;background:var(--blender-dark-850,rgba(18,22,30,0.97));border:1px solid var(--blender-border-light,#334155);border-radius:8px;padding:4px 8px;display:none;align-items:center;gap:4px;box-shadow:0 8px 24px rgba(0,0,0,0.45);color:var(--text-primary,#f1f5f9);font-size:11px;flex-wrap:nowrap;white-space:nowrap;max-width:calc(100vw - 24px);overflow-x:auto';

      const sizeOpts = FONT_SIZES.map(sz => `<option value="${sz}">${sz}</option>`).join('');

      bar.innerHTML = `
        <select id="ct-font-family" title="Fuente" style="border-radius:4px;padding:0 5px;font-size:11px;height:26px;line-height:24px;box-sizing:border-box;max-width:108px;flex-shrink:0">
          <option value="Inter, system-ui, sans-serif">Inter</option>
          <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
          <option value="Arial, sans-serif">Arial</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Courier New', monospace">Courier New</option>
        </select>
        <select id="ct-font-size" title="Tamaño de letra (10 a 34)" style="border-radius:4px;padding:0 4px;font-size:11px;height:26px;line-height:24px;box-sizing:border-box;width:48px;flex-shrink:0">
          ${sizeOpts}
        </select>
        <input type="color" id="ct-font-color" value="#f8fafc" title="Color de texto" style="width:24px;height:24px;background:transparent;cursor:pointer;border-radius:4px;padding:0;flex-shrink:0">
        <button id="ct-btn-bold" title="Negrita" style="font-weight:800;width:24px;height:25px;border-radius:4px;cursor:pointer;flex-shrink:0;padding:0">B</button>
        <button id="ct-btn-italic" title="Cursiva" style="font-style:italic;width:24px;height:25px;border-radius:4px;cursor:pointer;flex-shrink:0;padding:0">I</button>
        <button id="ct-btn-underline" title="Subrayado" style="text-decoration:underline;width:24px;height:25px;border-radius:4px;cursor:pointer;flex-shrink:0;padding:0">U</button>
        <select id="ct-align" title="Alineación" style="border-radius:4px;padding:0 4px;font-size:11px;height:26px;line-height:24px;box-sizing:border-box;width:62px;flex-shrink:0">
          <option value="left">Izq</option>
          <option value="center">Centro</option>
          <option value="right">Der</option>
        </select>
        <span style="width:1px;height:16px;background:var(--blender-border-light,#334155);flex-shrink:0;margin:0 1px"></span>
        <button id="ct-btn-border" title="Activar o quitar borde" style="display:inline-flex;align-items:center;gap:3px;padding:0 7px;height:25px;border-radius:4px;font-size:11px;cursor:pointer;flex-shrink:0">${ICONS.border}<span>Borde</span></button>
        <input type="color" id="ct-border-color" value="#64748b" title="Color de borde" style="width:22px;height:22px;background:transparent;cursor:pointer;border-radius:4px;padding:0;flex-shrink:0">
        <select id="ct-border-style" title="Tipo de borde" style="border-radius:4px;padding:0 4px;font-size:11px;height:26px;line-height:24px;box-sizing:border-box;width:74px;flex-shrink:0">
          <option value="solid">Sólido</option>
          <option value="dashed">Rayado</option>
          <option value="dotted">Punteado</option>
        </select>
        <select id="ct-border-width" title="Grosor del borde" style="border-radius:4px;padding:0 4px;font-size:11px;height:26px;line-height:24px;box-sizing:border-box;width:40px;flex-shrink:0">
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
        </select>
        <span id="ct-table-colors-wrap" style="display:none;align-items:center;gap:4px;flex-shrink:0">
          <label title="Fondo de encabezado de tabla" style="font-size:10.5px;display:inline-flex;align-items:center;gap:2px;cursor:pointer">Enc:<input type="color" id="ct-tbl-hdr-bg" value="#0f172a" style="width:20px;height:20px;background:transparent;cursor:pointer;padding:0"></label>
          <label title="Fondo de celdas de tabla" style="font-size:10.5px;display:inline-flex;align-items:center;gap:2px;cursor:pointer">Celdas:<input type="color" id="ct-tbl-cell-bg" value="#0f172a" style="width:20px;height:20px;background:transparent;cursor:pointer;padding:0"></label>
        </span>
        <span style="width:1px;height:16px;background:var(--blender-border-light,#334155);flex-shrink:0;margin:0 1px"></span>
        <button id="ct-btn-ip-table-direct" title="Insertar Tabla IP desde Topología" style="display:inline-flex;align-items:center;gap:3px;padding:0 7px;height:25px;border-radius:4px;font-size:11px;cursor:pointer;flex-shrink:0">${ICONS.ipNet}<span>Tabla IP</span></button>
        <button id="ct-btn-table-menu" title="Insertar o dibujar tabla" style="display:inline-flex;align-items:center;gap:3px;padding:0 7px;height:25px;border-radius:4px;font-size:11px;cursor:pointer;flex-shrink:0">${ICONS.table}<span>Tabla</span>${ICONS.chevDown}</button>
        <button id="ct-btn-delete-sel" title="Eliminar seleccionado" style="display:inline-flex;align-items:center;justify-content:center;background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;width:25px;height:25px;border-radius:4px;cursor:pointer;flex-shrink:0;padding:0">${ICONS.trash}</button>
      `;
      document.body.appendChild(bar);
      this.formatBarEl = bar;

      // CRITICAL: Prevent interacting with the format bar from closing/deleting an empty text box!
      bar.addEventListener('mousedown', (e) => {
        this._interactingWithBar = true;
        e.stopPropagation();
        // Prevent focus loss on buttons so active text box stays focused & open
        if (e.target.closest('button')) {
          e.preventDefault();
        }
        setTimeout(() => { this._interactingWithBar = false; }, 350);
      });

      const applyStyleChange = (mutator, desc, keepFocus = true) => {
        const item = this._getSelectedItem();
        if (!item) return;
        const wasEditingText = this.editingTextId;
        window.app?.saveStateForUndo?.();
        mutator(item);
        this.render();
        this._refreshFormatBarState();
        if (keepFocus && wasEditingText && this.selectedKind === 'text') {
          this.editingTextId = wasEditingText;
          setTimeout(() => {
            const ed = this.worldEl?.querySelector(`[data-text-id="${wasEditingText}"] .ct-editable-body`);
            if (ed) ed.focus();
          }, 15);
        }
        this._syncOut(desc);
      };

      bar.querySelector('#ct-font-family').onchange = (e) => applyStyleChange(it => { it.fontFamily = e.target.value; }, 'Cambió fuente');
      bar.querySelector('#ct-font-size').onchange = (e) => applyStyleChange(it => { it.fontSize = Number(e.target.value); }, 'Cambió tamaño de letra');
      bar.querySelector('#ct-font-color').oninput = (e) => applyStyleChange(it => { it.color = e.target.value; it.colorMode = 'custom'; }, 'Cambió color de texto', false);
      bar.querySelector('#ct-btn-bold').onclick = () => applyStyleChange(it => { it.bold = !it.bold; }, 'Cambió negrita');
      bar.querySelector('#ct-btn-italic').onclick = () => applyStyleChange(it => { it.italic = !it.italic; }, 'Cambió cursiva');
      bar.querySelector('#ct-btn-underline').onclick = () => applyStyleChange(it => { it.underline = !it.underline; }, 'Cambió subrayado');
      bar.querySelector('#ct-align').onchange = (e) => applyStyleChange(it => { it.align = e.target.value; }, 'Cambió alineación');
      bar.querySelector('#ct-btn-border').onclick = () => applyStyleChange(it => { it.hasBorder = !it.hasBorder; }, 'Activó/desactivó borde');
      bar.querySelector('#ct-border-color').oninput = (e) => applyStyleChange(it => { it.borderColor = e.target.value; }, 'Cambió color de borde', false);
      bar.querySelector('#ct-border-style').onchange = (e) => applyStyleChange(it => { it.borderStyle = e.target.value; }, 'Cambió tipo de borde');
      bar.querySelector('#ct-border-width').onchange = (e) => applyStyleChange(it => { it.borderWidth = Number(e.target.value); }, 'Cambió grosor del borde');
      bar.querySelector('#ct-tbl-hdr-bg').oninput = (e) => applyStyleChange(it => { it.headerBg = e.target.value; }, 'Cambió fondo encabezado tabla', false);
      bar.querySelector('#ct-tbl-cell-bg').oninput = (e) => applyStyleChange(it => { it.cellBg = e.target.value; }, 'Cambió fondo celdas tabla', false);
      bar.querySelector('#ct-btn-ip-table-direct').onclick = () => this.insertIpAddressingTable();
      bar.querySelector('#ct-btn-table-menu').onclick = (e) => {
        e.stopPropagation();
        this.toggleTableDropdown(bar.querySelector('#ct-btn-table-menu'));
      };
      bar.querySelector('#ct-btn-delete-sel').onclick = () => this.deleteSelected();

      return bar;
    }

    toggleTableDropdown(anchorBtn) {
      if (this.tableDropdownEl && this.tableDropdownEl.style.display === 'block') {
        this.tableDropdownEl.style.display = 'none';
        return;
      }
      const defs = this._getThemeDefaults();
      if (!this.tableDropdownEl) {
        const dd = document.createElement('div');
        dd.id = 'canvas-table-dropdown';
        dd.style.cssText = 'position:fixed;z-index:99970;border-radius:8px;padding:10px;box-shadow:0 14px 36px rgba(0,0,0,0.45);font-size:11.5px;width:224px';
        dd.addEventListener('mousedown', (ev) => {
          this._interactingWithBar = true;
          ev.stopPropagation();
          setTimeout(() => { this._interactingWithBar = false; }, 350);
        });
        document.body.appendChild(dd);
        this.tableDropdownEl = dd;
        document.addEventListener('mousedown', (ev) => {
          if (this.tableDropdownEl && this.tableDropdownEl.style.display === 'block' &&
            !this.tableDropdownEl.contains(ev.target) &&
            ev.target.id !== 'tool-table-dropdown' &&
            !ev.target.closest?.('#tool-table-dropdown') &&
            !ev.target.closest?.('#ct-btn-table-menu')) {
            this.tableDropdownEl.style.display = 'none';
          }
        });
      }

      const r = anchorBtn.getBoundingClientRect();
      const dd = this.tableDropdownEl;
      dd.style.background = defs.barBg;
      dd.style.border = `1px solid ${defs.barBorder}`;
      dd.style.color = defs.ctrlText;
      const openBelow = r.top < 140;
      dd.style.left = Math.max(10, Math.min(window.innerWidth - 238, openBelow ? r.left : (r.right + 6 > window.innerWidth - 235 ? r.left : r.right + 6))) + 'px';
      dd.style.top = Math.max(48, Math.min(window.innerHeight - 315, openBelow ? r.bottom + 6 : r.top)) + 'px';
      dd.style.display = 'block';

      let gridCellsHtml = '';
      for (let row = 1; row <= 8; row++) {
        for (let col = 1; col <= 8; col++) {
          gridCellsHtml += `<div class="gd-grid-cell" data-r="${row}" data-c="${col}" style="width:20px;height:20px;border:1px solid ${defs.ctrlBorder};border-radius:2px;background:${defs.ctrlBg};cursor:pointer"></div>`;
        }
      }

      dd.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:${defs.ctrlText};margin-bottom:6px;display:flex;justify-content:space-between">
          <span>Insertar Tabla</span>
          <span id="gd-grid-label" style="color:${defs.accent};font-family:monospace">0 × 0</span>
        </div>
        <div id="gd-grid-box" style="display:grid;grid-template-columns:repeat(8,20px);gap:3px;justify-content:center;padding:4px 0 8px">
          ${gridCellsHtml}
        </div>
        <div style="border-top:1px solid ${defs.ctrlBorder};padding-top:7px;display:flex;flex-direction:column;gap:5px">
          <button id="dd-btn-draw-table" style="display:flex;align-items:center;gap:7px;width:100%;background:${defs.btnBg};border:1px solid ${defs.ctrlBorder};color:${defs.ctrlText};padding:6px 9px;border-radius:5px;cursor:pointer;font-size:11.5px;text-align:left">
            ${ICONS.drawPen}<span>Dibujar tabla (Lápiz Word)</span>
          </button>
          <button id="dd-btn-ip-table" style="display:flex;align-items:center;gap:7px;width:100%;background:${defs.btnBg};border:1px solid ${defs.ctrlBorder};color:${defs.ctrlText};padding:6px 9px;border-radius:5px;cursor:pointer;font-size:11.5px;text-align:left">
            ${ICONS.ipNet}<span>Tabla IP desde topología</span>
          </button>
        </div>
      `;

      const labelEl = dd.querySelector('#gd-grid-label');
      const cells = dd.querySelectorAll('.gd-grid-cell');
      cells.forEach(cell => {
        cell.onmouseenter = () => {
          const hr = Number(cell.dataset.r);
          const hc = Number(cell.dataset.c);
          labelEl.textContent = `${hr} × ${hc}`;
          cells.forEach(c => {
            const active = Number(c.dataset.r) <= hr && Number(c.dataset.c) <= hc;
            c.style.background = active ? 'rgba(234,118,0,0.40)' : defs.ctrlBg;
            c.style.borderColor = active ? '#EA7600' : defs.ctrlBorder;
          });
        };
        cell.onclick = () => {
          const rows = Number(cell.dataset.r);
          const cols = Number(cell.dataset.c);
          dd.style.display = 'none';
          const dataRows = [];
          for (let i = 0; i < rows; i++) {
            const rowArr = [];
            for (let j = 0; j < cols; j++) rowArr.push(i === 0 ? `Columna ${j + 1}` : '');
            dataRows.push(rowArr);
          }
          this.addTableAtCenter('Tabla', dataRows);
        };
      });

      dd.querySelector('#dd-btn-draw-table').onclick = () => {
        dd.style.display = 'none';
        this.startDrawTableMode();
      };
      dd.querySelector('#dd-btn-ip-table').onclick = () => {
        dd.style.display = 'none';
        this.insertIpAddressingTable();
      };
    }

    /* ========================================================================
       WORD-STYLE PENCIL "DIBUJAR TABLA" TOOL
       - Pencil cursor; draw outer rectangle OR straight H/V lines that snap
       - Every slanted stroke auto-straightens to crisp horizontal or vertical
       - Preserves exact proportional colWidths & rowHeights drawn by user
       ======================================================================== */
    startDrawTableMode() {
      if (!this._canEditNotes()) return;
      this.stopDrawTableMode(false);
      // Cleanly close any empty text box edit so pencil works independently
      if (this.editingTextId) {
        const curT = this.texts.find(x => x.id === this.editingTextId);
        if (curT && !curT.text.trim()) {
          this.texts = this.texts.filter(x => x.id !== curT.id);
        }
        this.editingTextId = null;
      }
      if (this.formatBarEl) this.formatBarEl.style.display = 'none';

      const canvas = document.getElementById('network-canvas') || window.app?.canvasRenderer?.canvas;
      if (!canvas || !canvas.parentElement) return;
      const parent = canvas.parentElement;

      const overlay = document.createElement('canvas');
      overlay.id = 'draw-table-overlay-canvas';
      overlay.width = parent.clientWidth || window.innerWidth;
      overlay.height = parent.clientHeight || window.innerHeight;
      overlay.style.cssText = `position:absolute;inset:0;width:100%;height:100%;z-index:45;cursor:${PENCIL_CURSOR}`;
      parent.appendChild(overlay);

      const hud = document.createElement('div');
      hud.id = 'draw-table-hud';
      hud.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:99975;background:rgba(15,23,42,0.96);border:1px solid #EA7600;color:#f8fafc;padding:5px 12px;border-radius:18px;font-size:11px;display:flex;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,0.65);white-space:nowrap';
      hud.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:5px;color:#ffaa55;font-weight:700">${ICONS.drawPen} Lápiz de Tabla:</span>
        <span id="draw-table-hint">Arrastra en diagonal para el marco exterior, luego traza líneas dentro para dividir celdas</span>
        <span id="draw-table-dim" style="font-family:monospace;color:#38bdf8;font-weight:700"></span>
        <button id="btn-draw-table-undo" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:10px;padding:2px 8px;font-size:10.5px;cursor:pointer">↩ Línea</button>
        <button id="btn-draw-table-finish" style="display:inline-flex;align-items:center;gap:4px;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer">${ICONS.check} Crear Tabla</button>
        <button id="btn-draw-table-cancel" style="background:#334155;color:#e2e8f0;border:none;border-radius:10px;padding:3px 9px;font-size:11px;cursor:pointer">Cancelar</button>
      `;
      document.body.appendChild(hud);

      const ctx = overlay.getContext('2d');
      const state = {
        overlay, hud, frame: null,
        hLines: [], vLines: [], history: [],
        dragging: false, startX: 0, startY: 0, curX: 0, curY: 0
      };
      this._drawMode = state;

      const updateDimLabel = () => {
        const dimEl = hud.querySelector('#draw-table-dim');
        if (!dimEl) return;
        if (!state.frame) { dimEl.textContent = ''; return; }
        const r = state.hLines.length + 1;
        const c = state.vLines.length + 1;
        dimEl.textContent = `[${r} filas × ${c} cols]`;
      };

      const redraw = () => {
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (state.frame) {
          const f = state.frame;
          ctx.fillStyle = 'rgba(234,118,0,0.08)';
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeStyle = '#EA7600';
          ctx.lineWidth = 2;
          ctx.strokeRect(f.x, f.y, f.w, f.h);

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          state.hLines.forEach(ly => { ctx.beginPath(); ctx.moveTo(f.x, ly); ctx.lineTo(f.x + f.w, ly); ctx.stroke(); });
          state.vLines.forEach(lx => { ctx.beginPath(); ctx.moveTo(lx, f.y); ctx.lineTo(lx, f.y + f.h); ctx.stroke(); });
        }
        if (state.dragging) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          if (!state.frame) {
            ctx.strokeRect(
              Math.min(state.startX, state.curX),
              Math.min(state.startY, state.curY),
              Math.abs(state.curX - state.startX),
              Math.abs(state.curY - state.startY)
            );
          } else {
            const dx = Math.abs(state.curX - state.startX);
            const dy = Math.abs(state.curY - state.startY);
            ctx.beginPath();
            if (dx >= dy) {
              const yMid = Math.max(state.frame.y + 18, Math.min(state.frame.y + state.frame.h - 18, Math.round((state.startY + state.curY) / 2)));
              ctx.moveTo(state.frame.x, yMid); ctx.lineTo(state.frame.x + state.frame.w, yMid);
            } else {
              const xMid = Math.max(state.frame.x + 36, Math.min(state.frame.x + state.frame.w - 36, Math.round((state.startX + state.curX) / 2)));
              ctx.moveTo(xMid, state.frame.y); ctx.lineTo(xMid, state.frame.y + state.frame.h);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
        updateDimLabel();
      };

      overlay.onmousedown = (e) => {
        const r = overlay.getBoundingClientRect();
        state.dragging = true;
        state.startX = state.curX = e.clientX - r.left;
        state.startY = state.curY = e.clientY - r.top;
        redraw();
      };
      overlay.onmousemove = (e) => {
        if (!state.dragging) return;
        const r = overlay.getBoundingClientRect();
        state.curX = e.clientX - r.left;
        state.curY = e.clientY - r.top;
        redraw();
      };
      overlay.onmouseup = () => {
        if (!state.dragging) return;
        state.dragging = false;
        if (!state.frame) {
          const rx = Math.min(state.startX, state.curX), ry = Math.min(state.startY, state.curY);
          const rw = Math.abs(state.curX - state.startX), rh = Math.abs(state.curY - state.startY);
          if (rw >= 60 && rh >= 32) {
            state.frame = { x: rx, y: ry, w: rw, h: rh };
            const hint = hud.querySelector('#draw-table-hint');
            if (hint) hint.textContent = 'Traza líneas horizontales o verticales adentro (se enderezan y conectan solas)';
          }
        } else {
          const dx = Math.abs(state.curX - state.startX), dy = Math.abs(state.curY - state.startY);
          if (Math.max(dx, dy) >= 14) {
            if (dx >= dy) {
              const yMid = Math.round((state.startY + state.curY) / 2);
              if (yMid > state.frame.y + 18 && yMid < state.frame.y + state.frame.h - 18 &&
                !state.hLines.some(y => Math.abs(y - yMid) < 16)) {
                state.hLines.push(yMid);
                state.history.push({ axis: 'h', val: yMid });
              }
            } else {
              const xMid = Math.round((state.startX + state.curX) / 2);
              if (xMid > state.frame.x + 36 && xMid < state.frame.x + state.frame.w - 36 &&
                !state.vLines.some(x => Math.abs(x - xMid) < 28)) {
                state.vLines.push(xMid);
                state.history.push({ axis: 'v', val: xMid });
              }
            }
          }
        }
        redraw();
      };

      hud.querySelector('#btn-draw-table-undo').onclick = () => {
        const last = state.history.pop();
        if (last) {
          if (last.axis === 'h') state.hLines = state.hLines.filter(v => v !== last.val);
          else state.vLines = state.vLines.filter(v => v !== last.val);
        } else if (state.frame) {
          state.frame = null;
          const hint = hud.querySelector('#draw-table-hint');
          if (hint) hint.textContent = 'Arrastra en diagonal para el marco exterior, luego traza líneas dentro para dividir celdas';
        }
        redraw();
      };
      hud.querySelector('#btn-draw-table-finish').onclick = () => this.stopDrawTableMode(true);
      hud.querySelector('#btn-draw-table-cancel').onclick = () => this.stopDrawTableMode(false);
    }

    stopDrawTableMode(commit = false) {
      if (!this._drawMode) return;
      const st = this._drawMode;
      this._drawMode = null;
      st.overlay?.remove();
      st.hud?.remove();

      if (commit && st.frame) {
        const cr = window.app?.canvasRenderer;
        const z = cr?.getEffectiveZoom ? cr.getEffectiveZoom() : (cr?.zoom || 1);
        const sortedH = [...st.hLines].sort((a, b) => a - b);
        const sortedV = [...st.vLines].sort((a, b) => a - b);

        const yStops = [st.frame.y, ...sortedH, st.frame.y + st.frame.h];
        const xStops = [st.frame.x, ...sortedV, st.frame.x + st.frame.w];

        const rowHeights = [];
        for (let i = 0; i < yStops.length - 1; i++) rowHeights.push(Math.max(26, Math.round((yStops[i + 1] - yStops[i]) / z)));
        const colWidths = [];
        for (let i = 0; i < xStops.length - 1; i++) colWidths.push(Math.max(54, Math.round((xStops[i + 1] - xStops[i]) / z)));

        const numRows = rowHeights.length;
        const numCols = colWidths.length;
        const dataRows = [];
        for (let r = 0; r < numRows; r++) {
          const row = [];
          for (let c = 0; c < numCols; c++) row.push(r === 0 ? `Col ${c + 1}` : '');
          dataRows.push(row);
        }

        const world = cr?.screenToWorld ? cr.screenToWorld(st.frame.x, st.frame.y) : { x: st.frame.x, y: st.frame.y };
        const defs = this._getThemeDefaults();
        window.app?.saveStateForUndo?.();
        const tbl = {
          id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          x: Math.round(world.x),
          y: Math.round(world.y),
          title: 'Tabla',
          rows: dataRows,
          colWidths,
          rowHeights,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 12,
          color: defs.textColor,
          headerBg: defs.tableHeaderBg,
          cellBg: 'transparent',
          borderStyle: 'solid',
          borderWidth: 1,
          borderColor: defs.tableBorderColor
        };
        this.tables.push(tbl);
        this.editingTableId = tbl.id;
        this.selectItem('table', tbl.id);
        this.render();
        this._syncOut(`Dibujó tabla (${numRows}×${numCols})`);
      }
    }

    _hookKeyboard() {
      document.addEventListener('keydown', (e) => {
        if (this._drawMode) {
          if (e.key === 'Escape') this.stopDrawTableMode(false);
          if (e.key === 'Enter') this.stopDrawTableMode(true);
          return;
        }
        if (!this.selectedId) return;
        const active = document.activeElement;
        if (this.editingTextId || (active && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA'))) {
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          this.deleteSelected();
        }
      });
    }

    _attachAntiImageGuards(el) {
      el.addEventListener('paste', (e) => {
        const dt = e.clipboardData;
        if (!dt) return;
        const hasFiles = (dt.files && dt.files.length > 0) ||
          Array.from(dt.items || []).some(it => it.kind === 'file' || (it.type && it.type.startsWith('image/')));
        e.preventDefault();
        if (hasFiles) {
          window.app?._showToast?.('No se permiten imágenes ni archivos en textos o tablas. Usa Planos.', 'warning');
          return;
        }
        const plain = dt.getData('text/plain') || '';
        document.execCommand('insertText', false, plain);
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        window.app?._showToast?.('No se pueden arrastrar imágenes o archivos dentro del texto. Usa Planos.', 'warning');
      });
    }

    /* ------------------------------------------------------------------------
       MULTI-SELECTION & GROUP DRAG (SHIFT + CLICK / BOX SELECT WITH DEVICES)
       ------------------------------------------------------------------------ */
    clearSelection() {
      const hadAnything = Boolean(this.selectedId || this.selectedTexts.size || this.selectedTables.size || this.editingTextId || this.editingTableId);
      // Clean up empty text boxes when user explicitly clicks away onto the canvas
      if (this.editingTextId) {
        const edT = this.texts.find(x => x.id === this.editingTextId);
        if (edT && !String(edT.text || '').trim()) {
          this.texts = this.texts.filter(x => x.id !== edT.id);
        }
      }
      this.selectedId = null;
      this.selectedKind = null;
      this.selectedTexts.clear();
      this.selectedTables.clear();
      this.editingTextId = null;
      this.editingTableId = null;
      if (this.formatBarEl) this.formatBarEl.style.display = 'none';
      if (hadAnything) this.render();
    }

    selectInWorldBox(minX, maxX, minY, maxY, addToExisting = false) {
      if (!addToExisting) {
        this.selectedTexts.clear();
        this.selectedTables.clear();
      }
      this.texts.forEach(t => {
        if (t.x >= minX && t.x <= maxX && t.y >= minY && t.y <= maxY) this.selectedTexts.add(t.id);
      });
      this.tables.forEach(tb => {
        if (tb.x >= minX && tb.x <= maxX && tb.y >= minY && tb.y <= maxY) this.selectedTables.add(tb.id);
      });
      this._updateSelectionVisuals();
    }

    beginGroupDrag(worldX, worldY) {
      this._groupDragOffsets = { texts: new Map(), tables: new Map(), nodes: new Map() };
      this.selectedTexts.forEach(id => {
        const t = this.texts.find(x => x.id === id);
        if (t) this._groupDragOffsets.texts.set(id, { dx: t.x - worldX, dy: t.y - worldY });
      });
      this.selectedTables.forEach(id => {
        const tb = this.tables.find(x => x.id === id);
        if (tb) this._groupDragOffsets.tables.set(id, { dx: tb.x - worldX, dy: tb.y - worldY });
      });
      const cr = window.app?.canvasRenderer;
      if (cr && cr.selectedNodes) {
        cr.selectedNodes.forEach(nid => {
          const n = cr.engine?.nodes?.get(nid);
          if (n) this._groupDragOffsets.nodes.set(nid, { dx: n.x - worldX, dy: n.y - worldY });
        });
      }
    }

    applyGroupDrag(worldX, worldY, includeNodes = false) {
      if (!this._groupDragOffsets) return;
      this._groupDragOffsets.texts.forEach((off, id) => {
        const t = this.texts.find(x => x.id === id);
        if (t) {
          t.x = Math.round(worldX + off.dx);
          t.y = Math.round(worldY + off.dy);
          const el = this.worldEl?.querySelector(`[data-text-id="${id}"]`);
          if (el) { el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; }
        }
      });
      this._groupDragOffsets.tables.forEach((off, id) => {
        const tb = this.tables.find(x => x.id === id);
        if (tb) {
          tb.x = Math.round(worldX + off.dx);
          tb.y = Math.round(worldY + off.dy);
          const el = this.worldEl?.querySelector(`[data-table-id="${id}"]`);
          if (el) { el.style.left = tb.x + 'px'; el.style.top = tb.y + 'px'; }
        }
      });
      if (includeNodes && window.app?.canvasRenderer) {
        const cr = window.app.canvasRenderer;
        this._groupDragOffsets.nodes.forEach((off, nid) => {
          const n = cr.engine?.nodes?.get(nid);
          if (n) {
            n.x = Math.round(worldX + off.dx);
            n.y = Math.round(worldY + off.dy);
          }
        });
      }
    }

    endGroupDrag() {
      this._groupDragOffsets = null;
    }

    /* ------------------------------------------------------------------------
       ADD / EDIT / DELETE TEXT & TABLES
       ------------------------------------------------------------------------ */
    addTextAt(wx, wy, initialText = '', focusImmediately = true) {
      if (!this._canEditNotes()) return null;
      window.app?.saveStateForUndo?.();
      const item = {
        id: 'txt_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(wx),
        y: Math.round(wy),
        text: initialText || '',
        width: null,   // null = auto-fit to text width naturally!
        height: null,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 14,
        color: this._getThemeDefaults().textColor,
        bold: false,
        italic: false,
        underline: false,
        align: 'left',
        hasBorder: false,
        borderColor: '#64748b',
        borderStyle: 'solid',
        borderWidth: 1
      };
      this.texts.push(item);
      this.selectedTexts.clear();
      this.selectedTexts.add(item.id);
      this.editingTextId = focusImmediately ? item.id : null;
      this.editingTableId = null;
      this.selectItem('text', item.id);
      this.render();
      if (focusImmediately) {
        setTimeout(() => {
          const ed = this.worldEl?.querySelector(`[data-text-id="${item.id}"] .ct-editable-body`);
          if (ed) ed.focus();
        }, 20);
      }
      this._syncOut('Agregó cuadro de texto en el lienzo');
      return item;
    }

    insertIpAddressingTable() {
      if (!this._canEditNotes()) return;
      const rows = [['Dispositivo', 'Interfaz', 'Dirección IP', 'Máscara', 'Estado']];
      const nodes = window.app?.engine?.nodes ? Array.from(window.app.engine.nodes.values()) : [];
      nodes.forEach(n => {
        Object.values(n.interfaces || {}).forEach(ifc => {
          if (ifc.ip && ifc.ip !== '0.0.0.0') {
            rows.push([n.name || n.id, ifc.name, ifc.ip, ifc.mask || ifc.subnet || '255.255.255.0', ifc.status || 'UP']);
          }
        });
      });
      if (rows.length === 1) {
        rows.push(['Router0', 'GigabitEthernet0/0', '192.168.1.1', '255.255.255.0', 'UP']);
        rows.push(['PC0', 'FastEthernet0', '192.168.1.10', '255.255.255.0', 'UP']);
      }
      this.addTableAtCenter('Tabla de Direccionamiento IP', rows, [110, 140, 115, 115, 70]);
    }

    addTableAtCenter(title, rows, defaultColWidths = null) {
      window.app?.saveStateForUndo?.();
      // Remove any empty open text box so inserting a table never leaves a stray empty text box behind
      this.texts = this.texts.filter(t => String(t.text || '').trim().length > 0);
      this.selectedTexts.clear();
      this.editingTextId = null;

      const cr = window.app?.canvasRenderer;
      const w = cr?.canvas?.width || 800;
      const h = cr?.canvas?.height || 600;
      const world = cr?.screenToWorld ? cr.screenToWorld(w / 2 - 150, h / 2 - 80) : { x: 0, y: 0 };
      const defs = this._getThemeDefaults();
      const numCols = rows[0]?.length || 3;
      const colWidths = defaultColWidths || new Array(numCols).fill(105);
      const rowHeights = rows.map((_, i) => (i === 0 ? 30 : 28));
      const tbl = {
        id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(world.x),
        y: Math.round(world.y),
        title: title || 'Tabla',
        rows,
        colWidths,
        rowHeights,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
        color: defs.textColor,
        headerBg: defs.tableHeaderBg,
        cellBg: 'transparent',
        borderColor: defs.tableBorderColor,
        borderStyle: 'solid',
        borderWidth: 1
      };
      this.tables.push(tbl);
      this.selectedTables.clear();
      this.selectedTables.add(tbl.id);
      this.editingTableId = tbl.id;
      this.editingTextId = null;
      this.selectItem('table', tbl.id);
      this.render();
      this._syncOut(`Insertó tabla «${tbl.title}»`);
      return tbl;
    }

    _getSelectedItem() {
      if (this.selectedKind === 'text') return this.texts.find(t => t.id === this.selectedId) || null;
      if (this.selectedKind === 'table') return this.tables.find(t => t.id === this.selectedId) || null;
      return null;
    }

    _refreshFormatBarState() {
      const item = this._getSelectedItem();
      if (!this.formatBarEl || !item) return;
      const defs = this._getThemeDefaults();
      this.formatBarEl.style.background = defs.barBg;
      this.formatBarEl.style.borderColor = defs.barBorder;
      this.formatBarEl.style.color = defs.ctrlText;

      this.formatBarEl.querySelectorAll('select').forEach(s => {
        s.style.background = defs.ctrlBg;
        s.style.color = defs.ctrlText;
        s.style.border = `1px solid ${defs.ctrlBorder}`;
      });
      this.formatBarEl.querySelectorAll('button:not(#ct-btn-delete-sel)').forEach(b => {
        b.style.background = defs.btnBg;
        b.style.color = defs.ctrlText;
        b.style.border = `1px solid ${defs.ctrlBorder}`;
      });

      this.formatBarEl.querySelector('#ct-font-family').value = item.fontFamily || 'Inter, system-ui, sans-serif';
      this.formatBarEl.querySelector('#ct-font-size').value = String(item.fontSize || 14);
      this.formatBarEl.querySelector('#ct-font-color').value = item.color || defs.textColor;
      this.formatBarEl.querySelector('#ct-border-color').value = item.borderColor || '#64748b';
      this.formatBarEl.querySelector('#ct-border-style').value = item.borderStyle || 'solid';
      this.formatBarEl.querySelector('#ct-border-width').value = String(item.borderWidth || 1);

      const highlightToggle = (id, active) => {
        const b = this.formatBarEl.querySelector(id);
        if (!b) return;
        if (active) {
          b.style.borderColor = defs.accent;
          b.style.background = 'rgba(234,118,0,0.22)';
          b.style.color = defs.isLight ? '#b45309' : '#ffaa55';
        }
      };
      highlightToggle('#ct-btn-bold', Boolean(item.bold));
      highlightToggle('#ct-btn-italic', Boolean(item.italic));
      highlightToggle('#ct-btn-underline', Boolean(item.underline));

      const borderBtn = this.formatBarEl.querySelector('#ct-btn-border');
      const tblColors = this.formatBarEl.querySelector('#ct-table-colors-wrap');
      if (this.selectedKind === 'text') {
        if (borderBtn) {
          borderBtn.style.display = 'inline-flex';
          highlightToggle('#ct-btn-border', Boolean(item.hasBorder));
        }
        if (tblColors) tblColors.style.display = 'none';
        this.formatBarEl.querySelector('#ct-align').value = item.align || 'left';
      } else {
        if (borderBtn) borderBtn.style.display = 'none';
        if (tblColors) tblColors.style.display = 'inline-flex';
        const hdrInp = this.formatBarEl.querySelector('#ct-tbl-hdr-bg');
        const cellInp = this.formatBarEl.querySelector('#ct-tbl-cell-bg');
        if (hdrInp && item.headerBg?.startsWith('#')) hdrInp.value = item.headerBg;
        if (cellInp && item.cellBg?.startsWith('#')) cellInp.value = item.cellBg;
      }
    }

    selectItem(kind, id) {
      this.selectedKind = kind;
      this.selectedId = id;
      if (this.formatBarEl && this._canEditNotes()) {
        this.formatBarEl.style.display = 'flex';
        this._refreshFormatBarState();
      }
    }

    deleteSelected() {
      if (!this.selectedId || !this._canEditNotes()) return;
      window.app?.saveStateForUndo?.();
      if (this.selectedKind === 'text') {
        const deleted = this.texts.find(t => t.id === this.selectedId);
        this.texts = this.texts.filter(t => t.id !== this.selectedId);
        this.selectedTexts.delete(this.selectedId);
        if (deleted) {
          window.changeHistoryManager?.record?.('Eliminó cuadro de texto', 'notes', false, null, { kind: 'text-delete', item: JSON.parse(JSON.stringify(deleted)) });
        }
      } else if (this.selectedKind === 'table') {
        const deleted = this.tables.find(t => t.id === this.selectedId);
        this.tables = this.tables.filter(t => t.id !== this.selectedId);
        this.selectedTables.delete(this.selectedId);
        if (deleted) {
          window.changeHistoryManager?.record?.(`Eliminó tabla «${deleted.title}»`, 'notes', false, null, { kind: 'table-delete', item: JSON.parse(JSON.stringify(deleted)) });
        }
      }
      this.selectedId = null;
      this.selectedKind = null;
      this.editingTextId = null;
      this.editingTableId = null;
      if (this.formatBarEl) this.formatBarEl.style.display = 'none';
      this.render();
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
    }

    _updateSelectionVisuals() {
      if (!this.worldEl) return;
      this.texts.forEach(t => {
        const box = this.worldEl.querySelector(`[data-text-id="${t.id}"]`);
        if (!box) return;
        const isSel = (this.selectedKind === 'text' && this.selectedId === t.id) || this.selectedTexts.has(t.id);
        box.style.border = t.hasBorder
          ? `${t.borderWidth || 1}px ${t.borderStyle || 'solid'} ${t.borderColor || '#64748b'}`
          : (isSel ? '1px dashed rgba(234,118,0,0.9)' : '1px solid transparent');
      });
    }

    render() {
      const world = this._ensureLayer();
      const canEdit = this._canEditNotes();
      const defs = this._getThemeDefaults();
      world.innerHTML = '';

      // ======================================================================
      // 1. TRANSPARENT WORD-STYLE RESIZABLE & AUTO-FITTING TEXT BOXES
      // ======================================================================
      this.texts.forEach(t => {
        const isSel = (this.selectedKind === 'text' && this.selectedId === t.id) || this.selectedTexts.has(t.id);
        const isEditing = canEdit && this.editingTextId === t.id;
        const borderCss = t.hasBorder
          ? `${t.borderWidth || 1}px ${t.borderStyle || 'solid'} ${t.borderColor || '#64748b'}`
          : (isSel || isEditing ? '1px dashed rgba(234,118,0,0.9)' : '1px solid transparent');

        const box = document.createElement('div');
        box.dataset.textId = t.id;
        const widthCss = t.width ? `width:${t.width}px;` : 'width:max-content;min-width:96px;';
        const heightCss = t.height ? `min-height:${t.height}px;` : '';
        box.style.cssText = `position:absolute;left:${t.x}px;top:${t.y}px;${widthCss}${heightCss}box-sizing:border-box;pointer-events:auto;padding:4px 8px;border-radius:3px;border:${borderCss};background:transparent;cursor:${isEditing ? 'text' : (canEdit ? 'move' : 'default')};user-select:${isEditing ? 'text' : 'none'}`;

        const body = document.createElement('div');
        body.className = 'ct-editable-body';
        body.contentEditable = isEditing ? 'true' : 'false';
        body.spellcheck = false;
        const wrapCss = t.width ? 'white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;' : 'white-space:pre;';
        body.style.cssText = `outline:none;min-width:60px;min-height:20px;${wrapCss}font-family:${t.fontFamily};font-size:${t.fontSize}px;line-height:1.35;color:${this._resolveAdaptiveColor(t, defs.textColor)};font-weight:${t.bold ? '700' : '400'};font-style:${t.italic ? 'italic' : 'normal'};text-decoration:${t.underline ? 'underline' : 'none'};text-align:${t.align || 'left'}`;
        if (isEditing) {
          body.innerText = t.text || '';
        } else {
          body.innerText = t.text || 'Doble clic para escribir';
          if (!t.text) body.style.opacity = '0.48';
        }
        this._attachAntiImageGuards(body);
        box.appendChild(body);

        // Word-style resize handles (Right, Bottom, Bottom-Right) when selected or editing
        if (canEdit && (isSel || isEditing)) {
          const addResizeHandle = (mode, cssText, cursor) => {
            const h = document.createElement('div');
            h.className = 'ct-text-resize-handle';
            h.style.cssText = `position:absolute;${cssText};cursor:${cursor};z-index:5`;
            h.onmousedown = (e) => {
              e.stopPropagation();
              e.preventDefault();
              window.app?.saveStateForUndo?.();
              const z = window.app?.canvasRenderer?.getEffectiveZoom?.() || window.app?.canvasRenderer?.zoom || 1;
              const startX = e.clientX, startY = e.clientY;
              const rect = box.getBoundingClientRect();
              const origW = rect.width / z;
              const origH = rect.height / z;
              const onMv = (mv) => {
                if (mode === 'e' || mode === 'se') {
                  t.width = Math.max(80, Math.round(origW + (mv.clientX - startX) / z));
                  box.style.width = t.width + 'px';
                  body.style.whiteSpace = 'pre-wrap';
                  body.style.overflowWrap = 'break-word';
                }
                if (mode === 's' || mode === 'se') {
                  t.height = Math.max(28, Math.round(origH + (mv.clientY - startY) / z));
                  box.style.minHeight = t.height + 'px';
                }
              };
              const onUp = () => {
                document.removeEventListener('mousemove', onMv);
                document.removeEventListener('mouseup', onUp);
                this._syncOut('Redimensionó cuadro de texto');
              };
              document.addEventListener('mousemove', onMv);
              document.addEventListener('mouseup', onUp);
            };
            box.appendChild(h);
          };
          addResizeHandle('e', 'right:-4px;top:6px;bottom:6px;width:8px', 'ew-resize');
          addResizeHandle('s', 'bottom:-4px;left:6px;right:6px;height:8px', 'ns-resize');
          addResizeHandle('se', 'right:-4px;bottom:-4px;width:9px;height:9px;background:#EA7600;border:1px solid #fff;border-radius:2px', 'nwse-resize');
        }

        if (canEdit) {
          box.onmousedown = (e) => {
            if (e.target.classList.contains('ct-text-resize-handle')) return;
            if (this.editingTextId === t.id) return;
            e.stopPropagation();
            const wasAlreadySelected = (this.selectedKind === 'text' && this.selectedId === t.id);

            // Prepare group drag (include this box temporarily if unselected so dragging works directly)
            const cr = window.app?.canvasRenderer;
            const rect = cr?.canvas?.getBoundingClientRect();
            const startWorld = (cr && rect)
              ? cr.screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
              : { x: e.clientX, y: e.clientY };

            if (!this.selectedTexts.has(t.id) && !e.shiftKey) {
              this._groupDragOffsets = { texts: new Map([[t.id, { dx: t.x - startWorld.x, dy: t.y - startWorld.y }]]), tables: new Map(), nodes: new Map() };
            } else {
              this.beginGroupDrag(startWorld.x, startWorld.y);
            }

            let moved = false;
            const startX = e.clientX, startY = e.clientY;
            const onMove = (mv) => {
              if (!moved && (Math.abs(mv.clientX - startX) > 3 || Math.abs(mv.clientY - startY) > 3)) {
                moved = true;
                window.app?.saveStateForUndo?.();
              }
              if (!moved) return;
              const curW = (cr && rect)
                ? cr.screenToWorld(mv.clientX - rect.left, mv.clientY - rect.top)
                : { x: mv.clientX, y: mv.clientY };
              this.applyGroupDrag(curW.x, curW.y, true);
            };
            const onUp = () => {
              document.removeEventListener('mousemove', onMove);
              document.removeEventListener('mouseup', onUp);
              this.endGroupDrag();
              if (moved) {
                // Dragging an unselected text box just moves it — never pops up format bar!
                this._syncOut('Movió texto en el lienzo');
              } else {
                // Clean click without dragging: select & open format bar + resize handles
                if (e.shiftKey) {
                  if (this.selectedTexts.has(t.id)) this.selectedTexts.delete(t.id);
                  else this.selectedTexts.add(t.id);
                } else {
                  window.app?.canvasRenderer?.selectedNodes?.clear();
                  this.selectedTexts.clear();
                  this.selectedTables.clear();
                  this.selectedTexts.add(t.id);
                }
                this.editingTableId = null;
                this.selectItem('text', t.id);
                if (!wasAlreadySelected) this.render();
                else this._updateSelectionVisuals();
              }
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          };

          box.ondblclick = (e) => {
            e.stopPropagation();
            window.app?.saveStateForUndo?.();
            this.editingTextId = t.id;
            this.editingTableId = null;
            this.selectItem('text', t.id);
            this.render();
            setTimeout(() => {
              const ed = this.worldEl?.querySelector(`[data-text-id="${t.id}"] .ct-editable-body`);
              if (ed) {
                ed.focus();
                const sel = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(ed);
                range.collapse(false);
                sel?.removeAllRanges();
                sel?.addRange(range);
              }
            }, 15);
          };

          body.oninput = () => {
            t.text = body.innerText;
            window.collaborationEngine?.pushLocalTopologyChange?.();
          };
          body.onblur = (ev) => {
            t.text = body.innerText;
            const rel = ev.relatedTarget;
            // CRITICAL: Never close or delete the text box if the user clicked on the format bar or dropdown!
            if (this._interactingWithBar || (rel && (this.formatBarEl?.contains(rel) || this.tableDropdownEl?.contains(rel)))) {
              return;
            }
            this.editingTextId = null;
            if (!t.text.trim()) {
              this.texts = this.texts.filter(x => x.id !== t.id);
              this.selectedTexts.delete(t.id);
              this.selectedId = null;
              this.selectedKind = null;
              if (this.formatBarEl) this.formatBarEl.style.display = 'none';
            }
            this.render();
            this._syncOut('Editó texto en el lienzo');
          };
        }

        world.appendChild(box);
      });

      // ======================================================================
      // 2. WORD / GOOGLE DOCS TABLES
      // - Unselected: ONLY clean rows & columns
      // - Hover ANY column or row border -> col-resize / row-resize with smart
      //   text-content minimum-size limits (never crushes text!)
      // - Double-click: reveals edit controls, title, +Fila/+Col/× & format bar
      // ======================================================================
      this.tables.forEach(tb => {
        const isEditing = canEdit && this.editingTableId === tb.id;
        const isSel = this.selectedTables.has(tb.id) || (this.selectedKind === 'table' && this.selectedId === tb.id);
        const bStyle = tb.borderStyle || 'solid';
        const bWidth = tb.borderWidth || 1;
        const bColor = tb.borderColor || defs.tableBorderColor;

        const numCols = tb.rows[0]?.length || 1;
        if (!Array.isArray(tb.colWidths) || tb.colWidths.length !== numCols) {
          const perCol = Math.max(85, Math.round((tb.width || (numCols * 105)) / numCols));
          tb.colWidths = new Array(numCols).fill(perCol);
        }
        if (!Array.isArray(tb.rowHeights) || tb.rowHeights.length !== tb.rows.length) {
          tb.rowHeights = tb.rows.map((_, i) => (i === 0 ? 30 : 28));
        }
        const totalTableW = tb.colWidths.reduce((a, b) => a + b, 0);

        const wrap = document.createElement('div');
        wrap.dataset.tableId = tb.id;
        wrap.style.cssText = `position:absolute;left:${tb.x}px;top:${tb.y}px;pointer-events:auto;width:${totalTableW}px;background:${tb.cellBg && tb.cellBg !== 'transparent' ? tb.cellBg : 'transparent'};border:${isEditing || isSel ? '1.5px solid #EA7600' : 'none'};border-radius:4px;font-family:${tb.fontFamily || 'Inter,sans-serif'};font-size:${tb.fontSize || 12}px;color:${tb.color || defs.textColor};cursor:${isEditing ? 'default' : (canEdit ? 'move' : 'default')}`;

        let hdr = null;
        if (isEditing) {
          hdr = document.createElement('div');
          hdr.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;background:${defs.isLight ? '#e2e8f0' : '#1e293b'};border-bottom:1px solid ${defs.ctrlBorder};cursor:move;user-select:none;font-size:11px;font-weight:700;color:${defs.ctrlText}`;
          hdr.innerHTML = `
            <span class="ct-tbl-title-edit" contenteditable="true" spellcheck="false" style="display:inline-flex;align-items:center;gap:5px;outline:none">${tb.title || 'Tabla'}</span>
            <div style="display:flex;gap:4px">
              <button class="ct-tbl-add-row" style="background:${defs.btnBg};border:1px solid ${defs.ctrlBorder};color:${defs.ctrlText};font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Fila</button>
              <button class="ct-tbl-add-col" style="background:${defs.btnBg};border:1px solid ${defs.ctrlBorder};color:${defs.ctrlText};font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Col</button>
              <button class="ct-tbl-del" title="Eliminar tabla" style="background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;font-size:11px;padding:1px 6px;border-radius:3px;cursor:pointer">×</button>
            </div>
          `;
          wrap.appendChild(hdr);
        }

        const tableEl = document.createElement('table');
        tableEl.style.cssText = `border-collapse:collapse;table-layout:fixed;width:${totalTableW}px`;

        const colgroup = document.createElement('colgroup');
        tb.colWidths.forEach(cw => {
          const col = document.createElement('col');
          col.style.width = cw + 'px';
          colgroup.appendChild(col);
        });
        tableEl.appendChild(colgroup);

        tb.rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          tr.style.height = (tb.rowHeights[rIdx] || 28) + 'px';

          row.forEach((cellVal, cIdx) => {
            const td = document.createElement(rIdx === 0 ? 'th' : 'td');
            td.contentEditable = isEditing ? 'true' : 'false';
            td.spellcheck = false;
            const bg = rIdx === 0 ? (tb.headerBg || defs.tableHeaderBg) : (tb.cellBg || 'transparent');
            td.style.cssText = `position:relative;border:${bWidth}px ${bStyle} ${bColor};padding:4px 8px;height:${tb.rowHeights[rIdx] || 28}px;box-sizing:border-box;outline:none;background:${bg};font-weight:${rIdx === 0 ? '700' : (tb.bold ? '700' : '400')};font-style:${tb.italic ? 'italic' : 'normal'};text-decoration:${tb.underline ? 'underline' : 'none'};color:${rIdx === 0 ? this._resolveAdaptiveColor(tb, defs.tableHeaderColor) : this._resolveAdaptiveColor(tb, defs.textColor)};user-select:${isEditing ? 'text' : 'none'};vertical-align:middle;overflow-wrap:break-word;word-break:normal`;
            td.innerText = cellVal || '';
            this._attachAntiImageGuards(td);

            if (isEditing) {
              td.oninput = () => {
                tb.rows[rIdx][cIdx] = td.innerText;
                window.collaborationEngine?.pushLocalTopologyChange?.();
              };
              td.onblur = () => this._syncOut(`Editó tabla «${tb.title}»`);
            }

            // Word / Google Docs per-cell border hover & drag resizing — ONLY when table is in Edit mode!
            if (canEdit && isEditing) {
              td.addEventListener('mousemove', (e) => {
                if (td._resizing) return;
                const r = td.getBoundingClientRect();
                const nearRight = (r.right - e.clientX) <= 6;
                const nearBottom = (r.bottom - e.clientY) <= 6;
                if (nearRight && nearBottom) td.style.cursor = 'nwse-resize';
                else if (nearRight) td.style.cursor = 'col-resize';
                else if (nearBottom) td.style.cursor = 'row-resize';
                else td.style.cursor = 'text';
              });

              td.addEventListener('mousedown', (e) => {
                const r = td.getBoundingClientRect();
                const nearRight = (r.right - e.clientX) <= 6;
                const nearBottom = (r.bottom - e.clientY) <= 6;
                if (!nearRight && !nearBottom) return;

                e.stopPropagation();
                e.preventDefault();
                window.app?.saveStateForUndo?.();
                const z = window.app?.canvasRenderer?.getEffectiveZoom?.() || window.app?.canvasRenderer?.zoom || 1;
                const startX = e.clientX, startY = e.clientY;
                const origColW = tb.colWidths[cIdx];
                const origRowH = tb.rowHeights[rIdx];
                const minColW = nearRight ? this._getMinColWidth(tb, cIdx) : 44;
                const minRowH = nearBottom ? this._getMinRowHeight(tableEl, rIdx, tb) : 24;

                const onMv = (mv) => {
                  if (nearRight) {
                    const nextW = Math.max(minColW, Math.round(origColW + (mv.clientX - startX) / z));
                    tb.colWidths[cIdx] = nextW;
                    const colEl = colgroup.children[cIdx];
                    if (colEl) colEl.style.width = nextW + 'px';
                    const sumW = tb.colWidths.reduce((a, b) => a + b, 0);
                    tableEl.style.width = sumW + 'px';
                    wrap.style.width = sumW + 'px';
                  }
                  if (nearBottom) {
                    const nextH = Math.max(minRowH, Math.round(origRowH + (mv.clientY - startY) / z));
                    tb.rowHeights[rIdx] = nextH;
                    tr.style.height = nextH + 'px';
                    Array.from(tr.cells).forEach(c => { c.style.height = nextH + 'px'; });
                  }
                };
                const onUp = () => {
                  document.removeEventListener('mousemove', onMv);
                  document.removeEventListener('mouseup', onUp);
                  this._syncOut(`Ajustó tamaño de celda en «${tb.title}»`);
                };
                document.addEventListener('mousemove', onMv);
                document.addEventListener('mouseup', onUp);
              });
            }

            tr.appendChild(td);
          });
          tableEl.appendChild(tr);
        });
        wrap.appendChild(tableEl);

        if (canEdit) {
          const dragTrigger = isEditing ? hdr : wrap;
          dragTrigger.onmousedown = (e) => {
            if (e.target.closest('button') || e.target.classList.contains('ct-tbl-title-edit')) return;
            e.stopPropagation();

            const cr = window.app?.canvasRenderer;
            const rect = cr?.canvas?.getBoundingClientRect();
            const startW = (cr && rect) ? cr.screenToWorld(e.clientX - rect.left, e.clientY - rect.top) : { x: e.clientX, y: e.clientY };

            if (!this.selectedTables.has(tb.id) && !e.shiftKey) {
              this._groupDragOffsets = { texts: new Map(), tables: new Map([[tb.id, { dx: tb.x - startW.x, dy: tb.y - startW.y }]]), nodes: new Map() };
            } else {
              this.beginGroupDrag(startW.x, startW.y);
            }

            let moved = false;
            const startX = e.clientX, startY = e.clientY;
            const onMove = (mv) => {
              if (!moved && (Math.abs(mv.clientX - startX) > 3 || Math.abs(mv.clientY - startY) > 3)) {
                moved = true;
                window.app?.saveStateForUndo?.();
              }
              if (!moved) return;
              const curW = (cr && rect) ? cr.screenToWorld(mv.clientX - rect.left, mv.clientY - rect.top) : { x: mv.clientX, y: mv.clientY };
              this.applyGroupDrag(curW.x, curW.y, true);
            };
            const onUp = () => {
              document.removeEventListener('mousemove', onMove);
              document.removeEventListener('mouseup', onUp);
              this.endGroupDrag();
              if (moved) {
                // Dragging an unselected table ONLY moves it — never pops up format bar or header!
                this._syncOut(`Movió tabla «${tb.title}»`);
              } else if (!isEditing) {
                // Clean click on an unselected table: enter Edit mode -> shows header (+Fila/+Col/×), format bar & cell-border resize!
                if (e.shiftKey) {
                  if (this.selectedTables.has(tb.id)) this.selectedTables.delete(tb.id);
                  else this.selectedTables.add(tb.id);
                } else {
                  window.app?.canvasRenderer?.selectedNodes?.clear();
                  this.selectedTexts.clear();
                  this.selectedTables.clear();
                  this.selectedTables.add(tb.id);
                }
                this.editingTableId = tb.id;
                this.editingTextId = null;
                this.selectItem('table', tb.id);
                this.render();
              }
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          };

          wrap.ondblclick = (e) => {
            e.stopPropagation();
            if (this.editingTableId === tb.id) return;
            this.editingTableId = tb.id;
            this.editingTextId = null;
            this.selectItem('table', tb.id);
            this.render();
          };

          if (isEditing && hdr) {
            const titleEd = hdr.querySelector('.ct-tbl-title-edit');
            titleEd.oninput = () => { tb.title = titleEd.innerText.trim() || 'Tabla'; };
            hdr.querySelector('.ct-tbl-add-row').onclick = (e) => {
              e.stopPropagation();
              window.app?.saveStateForUndo?.();
              const cols = tb.rows[0]?.length || 3;
              tb.rows.push(new Array(cols).fill(''));
              tb.rowHeights.push(28);
              this.render();
              this._syncOut(`Agregó fila a tabla «${tb.title}»`);
            };
            hdr.querySelector('.ct-tbl-add-col').onclick = (e) => {
              e.stopPropagation();
              window.app?.saveStateForUndo?.();
              tb.rows.forEach((r, idx) => r.push(idx === 0 ? `Col ${r.length + 1}` : ''));
              tb.colWidths.push(100);
              this.render();
              this._syncOut(`Agregó columna a tabla «${tb.title}»`);
            };
            hdr.querySelector('.ct-tbl-del').onclick = (e) => {
              e.stopPropagation();
              this.selectedKind = 'table';
              this.selectedId = tb.id;
              this.deleteSelected();
            };

            // Bottom-right overall proportional table resize handle (respecting cell text minimums)
            const resizer = document.createElement('div');
            resizer.title = 'Arrastra para redimensionar toda la tabla';
            resizer.style.cssText = 'position:absolute;right:-4px;bottom:-4px;width:10px;height:10px;background:#EA7600;border:1px solid #fff;cursor:nwse-resize;border-radius:2px;z-index:6';
            wrap.appendChild(resizer);
            resizer.onmousedown = (e) => {
              e.stopPropagation();
              e.preventDefault();
              window.app?.saveStateForUndo?.();
              const z = window.app?.canvasRenderer?.getEffectiveZoom?.() || window.app?.canvasRenderer?.zoom || 1;
              const startX = e.clientX, startY = e.clientY;
              const origCols = [...tb.colWidths];
              const origRows = [...tb.rowHeights];
              const origTotalW = origCols.reduce((a, b) => a + b, 0);
              const origTotalH = origRows.reduce((a, b) => a + b, 0);
              const minCols = origCols.map((_, ci) => this._getMinColWidth(tb, ci));
              const minRows = origRows.map((_, ri) => this._getMinRowHeight(tableEl, ri, tb));

              const onMv = (mv) => {
                const scaleX = Math.max(0.3, (origTotalW + (mv.clientX - startX) / z) / origTotalW);
                const scaleY = Math.max(0.3, (origTotalH + (mv.clientY - startY) / z) / origTotalH);
                tb.colWidths = origCols.map((w, ci) => Math.max(minCols[ci], Math.round(w * scaleX)));
                tb.rowHeights = origRows.map((h, ri) => Math.max(minRows[ri], Math.round(h * scaleY)));
                const sumW = tb.colWidths.reduce((a, b) => a + b, 0);
                tb.colWidths.forEach((w, ci) => { if (colgroup.children[ci]) colgroup.children[ci].style.width = w + 'px'; });
                tableEl.style.width = sumW + 'px';
                wrap.style.width = sumW + 'px';
                tb.rowHeights.forEach((h, ri) => {
                  const rowEl = tableEl.rows[ri];
                  if (rowEl) {
                    rowEl.style.height = h + 'px';
                    Array.from(rowEl.cells).forEach(c => { c.style.height = h + 'px'; });
                  }
                });
              };
              const onUp = () => {
                document.removeEventListener('mousemove', onMv);
                document.removeEventListener('mouseup', onUp);
                this._syncOut(`Redimensionó tabla «${tb.title}»`);
              };
              document.addEventListener('mousemove', onMv);
              document.addEventListener('mouseup', onUp);
            };
          }
        }
        world.appendChild(wrap);
      });

      const cr = window.app?.canvasRenderer;
      if (cr) this.syncWorldTransform(cr.panX, cr.panY, cr.getEffectiveZoom ? cr.getEffectiveZoom() : (cr.zoom || 1));
    }

    _syncOut(historyAction) {
      window.homeHub?.scheduleAutoSave?.();
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
      if (historyAction) {
        window.changeHistoryManager?.record?.(historyAction, 'notes', false);
      }
    }

    serialize() {
      return { canvasTexts: this.texts, canvasTables: this.tables };
    }

    applySynced(texts, tables) {
      this.texts = Array.isArray(texts) ? texts : [];
      this.tables = Array.isArray(tables) ? tables : [];
      this.render();
    }
  }

  window.canvasTextAndTables = new CanvasTextAndTablesManager();
})(window);
