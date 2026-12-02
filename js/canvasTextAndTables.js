/**
 * ============================================================================
 * JASPE NETWORK SUITE — TRANSPARENT CANVAS TEXT & WORD-STYLE TABLES
 * - 100% locked to world (x, y) via animate() transform (zero pan/zoom drift)
 * - Direct drag when unselected, double-click to edit inline (never eaten)
 * - Font sizes 10..34 (numbers only, no "px"), full border color/style/width
 * - Word-style resizable/colorable tables (only grid shows when unselected;
 *   double-click restores title bar, +Fila, +Col, ×, resize handle & format bar)
 * - Shift+Click & Marquee multi-selection paired with devices
 * - Delete/Backspace blocked from deleting element while typing
 * - Direct "Tabla IP" button inside format bar + Google Docs grid & Draw Table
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
        textColor: isLight ? '#0f172a' : '#f8fafc',
        tableBg: isLight ? 'rgba(255,255,255,0.94)' : 'rgba(15,23,42,0.88)',
        tableHeaderBg: isLight ? '#e2e8f0' : '#0f172a',
        tableHeaderColor: accent,
        tableBorderColor: isLight ? '#cbd5e1' : '#334155'
      };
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
      tblBtn.title = 'Tabla (Cuadrícula estilo Google Docs o Dibujar Tabla)';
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
      const bar = document.createElement('div');
      bar.id = 'canvas-text-format-bar';
      bar.style.cssText = 'position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:99960;background:var(--blender-dark-850,rgba(18,22,30,0.96));border:1px solid var(--blender-border-light,#334155);border-radius:10px;padding:5px 10px;display:none;align-items:center;gap:6px;box-shadow:0 10px 28px rgba(0,0,0,0.65);color:var(--text-primary,#f1f5f9);font-size:11.5px;flex-wrap:wrap;max-width:95vw';

      const sizeOpts = FONT_SIZES.map(sz => `<option value="${sz}">${sz}</option>`).join('');

      bar.innerHTML = `
        <select id="ct-font-family" title="Fuente" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 6px;font-size:11px">
          <option value="Inter, system-ui, sans-serif">Inter</option>
          <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
          <option value="Arial, sans-serif">Arial</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Courier New', monospace">Courier New</option>
        </select>
        <select id="ct-font-size" title="Tamaño de letra (10 a 34)" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 6px;font-size:11px">
          ${sizeOpts}
        </select>
        <input type="color" id="ct-font-color" value="#f8fafc" title="Color de texto" style="width:24px;height:24px;border:1px solid #334155;background:transparent;cursor:pointer;border-radius:4px;padding:0">
        <button id="ct-btn-bold" title="Negrita" style="background:#1e293b;border:1px solid #334155;color:#fff;font-weight:800;width:24px;height:24px;border-radius:4px;cursor:pointer">B</button>
        <button id="ct-btn-italic" title="Cursiva" style="background:#1e293b;border:1px solid #334155;color:#fff;font-style:italic;width:24px;height:24px;border-radius:4px;cursor:pointer">I</button>
        <button id="ct-btn-underline" title="Subrayado" style="background:#1e293b;border:1px solid #334155;color:#fff;text-decoration:underline;width:24px;height:24px;border-radius:4px;cursor:pointer">U</button>
        <select id="ct-align" title="Alineación" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 5px;font-size:11px">
          <option value="left">Izq</option>
          <option value="center">Centro</option>
          <option value="right">Der</option>
        </select>
        <span style="width:1px;height:18px;background:#334155"></span>
        <button id="ct-btn-border" title="Activar o quitar borde" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;padding:3px 7px;border-radius:4px;font-size:11px;cursor:pointer">${ICONS.border}<span>Borde</span></button>
        <input type="color" id="ct-border-color" value="#64748b" title="Color de borde" style="width:22px;height:22px;border:1px solid #334155;background:transparent;cursor:pointer;border-radius:4px;padding:0">
        <select id="ct-border-style" title="Tipo de borde" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 5px;font-size:11px">
          <option value="solid">Sólido</option>
          <option value="dashed">Rayado</option>
          <option value="dotted">Punteado</option>
        </select>
        <select id="ct-border-width" title="Grosor del borde" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 5px;font-size:11px">
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
        </select>
        <span id="ct-table-colors-wrap" style="display:none;align-items:center;gap:4px">
          <label title="Fondo de encabezado de tabla" style="font-size:10px;color:#94a3b8;display:inline-flex;align-items:center;gap:2px">Enc:<input type="color" id="ct-tbl-hdr-bg" value="#0f172a" style="width:20px;height:20px;border:1px solid #334155;background:transparent;cursor:pointer;padding:0"></label>
          <label title="Fondo de celdas de tabla" style="font-size:10px;color:#94a3b8;display:inline-flex;align-items:center;gap:2px">Celdas:<input type="color" id="ct-tbl-cell-bg" value="#0f172a" style="width:20px;height:20px;border:1px solid #334155;background:transparent;cursor:pointer;padding:0"></label>
        </span>
        <span style="width:1px;height:18px;background:#334155"></span>
        <button id="ct-btn-ip-table-direct" title="Insertar Tabla IP desde Topología" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">${ICONS.ipNet}<span>Tabla IP</span></button>
        <button id="ct-btn-table-menu" title="Insertar o dibujar tabla" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">${ICONS.table}<span>Tabla</span>${ICONS.chevDown}</button>
        <button id="ct-btn-delete-sel" title="Eliminar seleccionado" style="display:inline-flex;align-items:center;justify-content:center;background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;width:26px;height:24px;border-radius:4px;cursor:pointer">${ICONS.trash}</button>
      `;
      document.body.appendChild(bar);
      this.formatBarEl = bar;

      const applyStyleChange = (mutator, desc) => {
        const item = this._getSelectedItem();
        if (!item) return;
        window.app?.saveStateForUndo?.();
        mutator(item);
        this.render();
        this._syncOut(desc);
      };

      bar.querySelector('#ct-font-family').onchange = (e) => applyStyleChange(it => { it.fontFamily = e.target.value; }, 'Cambió fuente');
      bar.querySelector('#ct-font-size').onchange = (e) => applyStyleChange(it => { it.fontSize = Number(e.target.value); }, 'Cambió tamaño de letra');
      bar.querySelector('#ct-font-color').oninput = (e) => applyStyleChange(it => { it.color = e.target.value; }, 'Cambió color de texto');
      bar.querySelector('#ct-btn-bold').onclick = () => applyStyleChange(it => { it.bold = !it.bold; }, 'Cambió negrita');
      bar.querySelector('#ct-btn-italic').onclick = () => applyStyleChange(it => { it.italic = !it.italic; }, 'Cambió cursiva');
      bar.querySelector('#ct-btn-underline').onclick = () => applyStyleChange(it => { it.underline = !it.underline; }, 'Cambió subrayado');
      bar.querySelector('#ct-align').onchange = (e) => applyStyleChange(it => { it.align = e.target.value; }, 'Cambió alineación');
      bar.querySelector('#ct-btn-border').onclick = () => {
        applyStyleChange(it => { it.hasBorder = !it.hasBorder; }, 'Activó/desactivó borde');
        this._refreshFormatBarState();
      };
      bar.querySelector('#ct-border-color').oninput = (e) => applyStyleChange(it => { it.borderColor = e.target.value; }, 'Cambió color de borde');
      bar.querySelector('#ct-border-style').onchange = (e) => applyStyleChange(it => { it.borderStyle = e.target.value; }, 'Cambió tipo de borde');
      bar.querySelector('#ct-border-width').onchange = (e) => applyStyleChange(it => { it.borderWidth = Number(e.target.value); }, 'Cambió grosor del borde');
      bar.querySelector('#ct-tbl-hdr-bg').oninput = (e) => applyStyleChange(it => { it.headerBg = e.target.value; }, 'Cambió fondo encabezado tabla');
      bar.querySelector('#ct-tbl-cell-bg').oninput = (e) => applyStyleChange(it => { it.cellBg = e.target.value; }, 'Cambió fondo celdas tabla');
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
      if (!this.tableDropdownEl) {
        const dd = document.createElement('div');
        dd.id = 'canvas-table-dropdown';
        dd.style.cssText = 'position:fixed;z-index:99970;background:#161920;border:1px solid #334155;border-radius:8px;padding:10px;box-shadow:0 14px 36px rgba(0,0,0,0.78);color:#f1f5f9;font-size:11.5px;width:220px';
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
      dd.style.left = Math.max(10, Math.min(window.innerWidth - 235, r.right + 6 > window.innerWidth - 230 ? r.left : r.right + 6)) + 'px';
      dd.style.top = Math.max(50, Math.min(window.innerHeight - 310, r.top)) + 'px';
      dd.style.display = 'block';

      let gridCellsHtml = '';
      for (let row = 1; row <= 8; row++) {
        for (let col = 1; col <= 8; col++) {
          gridCellsHtml += `<div class="gd-grid-cell" data-r="${row}" data-c="${col}" style="width:20px;height:20px;border:1px solid #334155;border-radius:2px;background:#0f172a;cursor:pointer"></div>`;
        }
      }

      dd.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:#cbd5e1;margin-bottom:6px;display:flex;justify-content:space-between">
          <span>Insertar Tabla</span>
          <span id="gd-grid-label" style="color:#ff9d33;font-family:monospace">0 × 0</span>
        </div>
        <div id="gd-grid-box" style="display:grid;grid-template-columns:repeat(8,20px);gap:3px;justify-content:center;padding:4px 0 8px">
          ${gridCellsHtml}
        </div>
        <div style="border-top:1px solid #262e3d;padding-top:7px;display:flex;flex-direction:column;gap:5px">
          <button id="dd-btn-draw-table" style="display:flex;align-items:center;gap:7px;width:100%;background:#1e293b;border:1px solid #334155;color:#f8fafc;padding:6px 9px;border-radius:5px;cursor:pointer;font-size:11.5px;text-align:left">
            ${ICONS.drawPen}<span>Dibujar tabla (líneas rectas)</span>
          </button>
          <button id="dd-btn-ip-table" style="display:flex;align-items:center;gap:7px;width:100%;background:#1e293b;border:1px solid #334155;color:#f8fafc;padding:6px 9px;border-radius:5px;cursor:pointer;font-size:11.5px;text-align:left">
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
            c.style.background = active ? 'rgba(234,118,0,0.45)' : '#0f172a';
            c.style.borderColor = active ? '#EA7600' : '#334155';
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

    startDrawTableMode() {
      if (!this._canEditNotes()) return;
      this.stopDrawTableMode(false);
      const canvas = document.getElementById('network-canvas') || window.app?.canvasRenderer?.canvas;
      if (!canvas || !canvas.parentElement) return;
      const parent = canvas.parentElement;

      const overlay = document.createElement('canvas');
      overlay.id = 'draw-table-overlay-canvas';
      overlay.width = parent.clientWidth || window.innerWidth;
      overlay.height = parent.clientHeight || window.innerHeight;
      overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:45;cursor:crosshair';
      parent.appendChild(overlay);

      const hud = document.createElement('div');
      hud.id = 'draw-table-hud';
      hud.style.cssText = 'position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:99975;background:rgba(15,23,42,0.96);border:1px solid #EA7600;color:#f8fafc;padding:6px 14px;border-radius:18px;font-size:11.5px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,0.7)';
      hud.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:6px;color:#ffaa55;font-weight:700">${ICONS.drawPen} Dibujar Tabla:</span>
        <span id="draw-table-hint">1) Arrastra para trazar el marco exterior, luego traza líneas (se enderezan solas)</span>
        <button id="btn-draw-table-finish" style="display:inline-flex;align-items:center;gap:4px;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer">${ICONS.check} Crear Tabla</button>
        <button id="btn-draw-table-cancel" style="background:#334155;color:#e2e8f0;border:none;border-radius:10px;padding:3px 9px;font-size:11px;cursor:pointer">Cancelar</button>
      `;
      document.body.appendChild(hud);

      const ctx = overlay.getContext('2d');
      const state = { overlay, hud, frame: null, hLines: [], vLines: [], dragging: false, startX: 0, startY: 0, curX: 0, curY: 0 };
      this._drawMode = state;

      const redraw = () => {
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (state.frame) {
          const f = state.frame;
          ctx.fillStyle = 'rgba(15,23,42,0.45)';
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
            ctx.strokeRect(Math.min(state.startX, state.curX), Math.min(state.startY, state.curY), Math.abs(state.curX - state.startX), Math.abs(state.curY - state.startY));
          } else {
            const dx = Math.abs(state.curX - state.startX);
            const dy = Math.abs(state.curY - state.startY);
            ctx.beginPath();
            if (dx >= dy) {
              const yMid = Math.round((state.startY + state.curY) / 2);
              ctx.moveTo(state.frame.x, yMid); ctx.lineTo(state.frame.x + state.frame.w, yMid);
            } else {
              const xMid = Math.round((state.startX + state.curX) / 2);
              ctx.moveTo(xMid, state.frame.y); ctx.lineTo(xMid, state.frame.y + state.frame.h);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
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
          if (rw >= 60 && rh >= 36) {
            state.frame = { x: rx, y: ry, w: rw, h: rh };
            const hint = hud.querySelector('#draw-table-hint');
            if (hint) hint.textContent = '2) Traza líneas adentro (se enderezan solas) y pulsa Crear Tabla';
          }
        } else {
          const dx = Math.abs(state.curX - state.startX), dy = Math.abs(state.curY - state.startY);
          if (Math.max(dx, dy) >= 15) {
            if (dx >= dy) {
              const yMid = Math.round((state.startY + state.curY) / 2);
              if (yMid > state.frame.y + 14 && yMid < state.frame.y + state.frame.h - 14) state.hLines.push(yMid);
            } else {
              const xMid = Math.round((state.startX + state.curX) / 2);
              if (xMid > state.frame.x + 24 && xMid < state.frame.x + state.frame.w - 24) state.vLines.push(xMid);
            }
          }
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
        const numRows = Math.max(2, st.hLines.length + 1);
        const numCols = Math.max(2, st.vLines.length + 1);
        const dataRows = [];
        for (let r = 0; r < numRows; r++) {
          const row = [];
          for (let c = 0; c < numCols; c++) row.push(r === 0 ? `Col ${c + 1}` : '');
          dataRows.push(row);
        }
        const cr = window.app?.canvasRenderer;
        const world = cr?.screenToWorld ? cr.screenToWorld(st.frame.x, st.frame.y) : { x: st.frame.x, y: st.frame.y };
        window.app?.saveStateForUndo?.();
        const tbl = {
          id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          x: Math.round(world.x),
          y: Math.round(world.y),
          title: 'Tabla',
          rows: dataRows,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 12,
          color: this._getThemeDefaults().textColor,
          width: Math.max(220, Math.round(st.frame.w)),
          height: null,
          borderStyle: 'solid',
          borderWidth: 1,
          borderColor: this._getThemeDefaults().tableBorderColor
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
        // CRITICAL: Never delete the box/table if the user is actively typing inside it!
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
      this.addTableAtCenter('Tabla de Direccionamiento IP', rows);
    }

    addTableAtCenter(title, rows) {
      window.app?.saveStateForUndo?.();
      const cr = window.app?.canvasRenderer;
      const w = cr?.canvas?.width || 800;
      const h = cr?.canvas?.height || 600;
      const world = cr?.screenToWorld ? cr.screenToWorld(w / 2 - 140, h / 2 - 80) : { x: 0, y: 0 };
      const defs = this._getThemeDefaults();
      const tbl = {
        id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(world.x),
        y: Math.round(world.y),
        title: title || 'Tabla',
        rows,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
        color: defs.textColor,
        headerBg: defs.tableHeaderBg,
        cellBg: 'transparent',
        borderColor: defs.tableBorderColor,
        borderStyle: 'solid',
        borderWidth: 1,
        width: 320,
        height: null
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
      this.formatBarEl.querySelector('#ct-font-family').value = item.fontFamily || 'Inter, system-ui, sans-serif';
      this.formatBarEl.querySelector('#ct-font-size').value = String(item.fontSize || 14);
      this.formatBarEl.querySelector('#ct-font-color').value = item.color || '#f8fafc';
      this.formatBarEl.querySelector('#ct-border-color').value = item.borderColor || '#64748b';
      this.formatBarEl.querySelector('#ct-border-style').value = item.borderStyle || 'solid';
      this.formatBarEl.querySelector('#ct-border-width').value = String(item.borderWidth || 1);

      const borderBtn = this.formatBarEl.querySelector('#ct-btn-border');
      const tblColors = this.formatBarEl.querySelector('#ct-table-colors-wrap');
      if (this.selectedKind === 'text') {
        if (borderBtn) {
          borderBtn.style.display = 'inline-flex';
          borderBtn.style.borderColor = item.hasBorder ? '#EA7600' : '#334155';
          borderBtn.style.background = item.hasBorder ? 'rgba(234,118,0,0.22)' : '#1e293b';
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

      // 1. 100% Transparent Direct-on-Canvas Text Boxes
      this.texts.forEach(t => {
        const isSel = (this.selectedKind === 'text' && this.selectedId === t.id) || this.selectedTexts.has(t.id);
        const isEditing = canEdit && this.editingTextId === t.id;
        const borderCss = t.hasBorder
          ? `${t.borderWidth || 1}px ${t.borderStyle || 'solid'} ${t.borderColor || '#64748b'}`
          : (isSel ? '1px dashed rgba(234,118,0,0.9)' : '1px solid transparent');

        const box = document.createElement('div');
        box.dataset.textId = t.id;
        box.style.cssText = `position:absolute;left:${t.x}px;top:${t.y}px;pointer-events:auto;min-width:44px;padding:3px 6px;border-radius:3px;border:${borderCss};background:transparent;cursor:${isEditing ? 'text' : (canEdit ? 'move' : 'default')};user-select:${isEditing ? 'text' : 'none'}`;

        const body = document.createElement('div');
        body.className = 'ct-editable-body';
        body.contentEditable = isEditing ? 'true' : 'false';
        body.spellcheck = false;
        body.style.cssText = `outline:none;min-width:36px;min-height:18px;white-space:pre-wrap;word-break:break-word;font-family:${t.fontFamily};font-size:${t.fontSize}px;color:${t.color || defs.textColor};font-weight:${t.bold ? '700' : '400'};font-style:${t.italic ? 'italic' : 'normal'};text-decoration:${t.underline ? 'underline' : 'none'};text-align:${t.align || 'left'}`;
        if (isEditing) {
          body.innerText = t.text || '';
        } else {
          body.innerText = t.text || 'Doble clic para escribir';
          if (!t.text) body.style.opacity = '0.48';
        }
        this._attachAntiImageGuards(body);
        box.appendChild(body);

        if (canEdit) {
          box.onmousedown = (e) => {
            if (this.editingTextId === t.id) return;
            e.stopPropagation();
            if (e.shiftKey) {
              if (this.selectedTexts.has(t.id)) this.selectedTexts.delete(t.id);
              else this.selectedTexts.add(t.id);
            } else if (!this.selectedTexts.has(t.id)) {
              window.app?.canvasRenderer?.selectedNodes?.clear();
              this.selectedTexts.clear();
              this.selectedTables.clear();
              this.selectedTexts.add(t.id);
            }
            this.editingTableId = null;
            this.selectItem('text', t.id);
            this._updateSelectionVisuals();

            const cr = window.app?.canvasRenderer;
            const rect = cr?.canvas?.getBoundingClientRect();
            const startWorld = (cr && rect)
              ? cr.screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
              : { x: e.clientX, y: e.clientY };
            this.beginGroupDrag(startWorld.x, startWorld.y);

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
              if (moved) this._syncOut('Movió texto en el lienzo');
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
          body.onblur = () => {
            t.text = body.innerText;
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

      // 2. Word-Style Resizable & Customizable Tables
      // Unselected: ONLY clean rows & columns on the canvas (title bar, +Fila/+Col/×, resize handle hidden!)
      // Double-click: reveals edit controls, title, +Fila/+Col/×, resize handle, and color/font formatting!
      this.tables.forEach(tb => {
        const isEditing = canEdit && this.editingTableId === tb.id;
        const isSel = this.selectedTables.has(tb.id) || (this.selectedKind === 'table' && this.selectedId === tb.id);
        const bStyle = tb.borderStyle || 'solid';
        const bWidth = tb.borderWidth || 1;
        const bColor = tb.borderColor || defs.tableBorderColor;

        const wrap = document.createElement('div');
        wrap.dataset.tableId = tb.id;
        wrap.style.cssText = `position:absolute;left:${tb.x}px;top:${tb.y}px;pointer-events:auto;width:${tb.width ? tb.width + 'px' : 'auto'};${tb.height ? 'height:' + tb.height + 'px;' : ''}background:${tb.cellBg && tb.cellBg !== 'transparent' ? tb.cellBg : 'transparent'};border:${isEditing || isSel ? '1.5px solid #EA7600' : 'none'};border-radius:4px;font-family:${tb.fontFamily || 'Inter,sans-serif'};font-size:${tb.fontSize || 12}px;color:${tb.color || defs.textColor};cursor:${isEditing ? 'default' : (canEdit ? 'move' : 'default')}`;

        // Header Bar (+Fila, +Col, ×) ONLY visible while double-clicked/editing!
        let hdr = null;
        if (isEditing) {
          hdr = document.createElement('div');
          hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;background:#1e293b;border-bottom:1px solid #334155;cursor:move;user-select:none;font-size:11px;font-weight:700;color:#cbd5e1';
          hdr.innerHTML = `
            <span class="ct-tbl-title-edit" contenteditable="true" spellcheck="false" style="display:inline-flex;align-items:center;gap:5px;outline:none">${tb.title || 'Tabla'}</span>
            <div style="display:flex;gap:4px">
              <button class="ct-tbl-add-row" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Fila</button>
              <button class="ct-tbl-add-col" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Col</button>
              <button class="ct-tbl-del" title="Eliminar tabla" style="background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;font-size:11px;padding:1px 6px;border-radius:3px;cursor:pointer">×</button>
            </div>
          `;
          wrap.appendChild(hdr);
        }

        const tableEl = document.createElement('table');
        tableEl.style.cssText = 'border-collapse:collapse;width:100%;height:100%;min-width:180px';
        tb.rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          row.forEach((cellVal, cIdx) => {
            const td = document.createElement(rIdx === 0 ? 'th' : 'td');
            td.contentEditable = isEditing ? 'true' : 'false';
            td.spellcheck = false;
            const bg = rIdx === 0 ? (tb.headerBg || defs.tableHeaderBg) : (tb.cellBg || 'transparent');
            td.style.cssText = `border:${bWidth}px ${bStyle} ${bColor};padding:4px 8px;min-width:56px;outline:none;background:${bg};font-weight:${rIdx === 0 ? '700' : (tb.bold ? '700' : '400')};font-style:${tb.italic ? 'italic' : 'normal'};text-decoration:${tb.underline ? 'underline' : 'none'};color:${rIdx === 0 ? (tb.color || defs.tableHeaderColor) : (tb.color || defs.textColor)};user-select:${isEditing ? 'text' : 'none'}`;
            td.innerText = cellVal || '';
            this._attachAntiImageGuards(td);
            if (isEditing) {
              td.oninput = () => {
                tb.rows[rIdx][cIdx] = td.innerText;
                window.collaborationEngine?.pushLocalTopologyChange?.();
              };
              td.onblur = () => this._syncOut(`Editó tabla «${tb.title}»`);
            }
            tr.appendChild(td);
          });
          tableEl.appendChild(tr);
        });
        wrap.appendChild(tableEl);

        if (canEdit) {
          // Single-click & drag on non-editing table (or its header) moves it + multi-selection
          const dragTrigger = isEditing ? hdr : wrap;
          dragTrigger.onmousedown = (e) => {
            if (e.target.closest('button') || e.target.classList.contains('ct-tbl-title-edit')) return;
            e.stopPropagation();
            if (e.shiftKey) {
              if (this.selectedTables.has(tb.id)) this.selectedTables.delete(tb.id);
              else this.selectedTables.add(tb.id);
            } else if (!this.selectedTables.has(tb.id)) {
              window.app?.canvasRenderer?.selectedNodes?.clear();
              this.selectedTexts.clear();
              this.selectedTables.clear();
              this.selectedTables.add(tb.id);
            }
            this.selectItem('table', tb.id);

            const cr = window.app?.canvasRenderer;
            const rect = cr?.canvas?.getBoundingClientRect();
            const startW = (cr && rect) ? cr.screenToWorld(e.clientX - rect.left, e.clientY - rect.top) : { x: e.clientX, y: e.clientY };
            this.beginGroupDrag(startW.x, startW.y);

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
              if (moved) this._syncOut(`Movió tabla «${tb.title}»`);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          };

          // Double-click ANY row/cell enters Table Edit mode & shows controls + resize handle!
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
              this.render();
              this._syncOut(`Agregó fila a tabla «${tb.title}»`);
            };
            hdr.querySelector('.ct-tbl-add-col').onclick = (e) => {
              e.stopPropagation();
              window.app?.saveStateForUndo?.();
              tb.rows.forEach((r, idx) => r.push(idx === 0 ? `Col ${r.length + 1}` : ''));
              this.render();
              this._syncOut(`Agregó columna a tabla «${tb.title}»`);
            };
            hdr.querySelector('.ct-tbl-del').onclick = (e) => {
              e.stopPropagation();
              this.selectedKind = 'table';
              this.selectedId = tb.id;
              this.deleteSelected();
            };

            // Bottom-right Word-style table resize handle
            const resizer = document.createElement('div');
            resizer.title = 'Arrastra para redimensionar la tabla';
            resizer.style.cssText = 'position:absolute;right:0;bottom:0;width:12px;height:12px;background:#EA7600;cursor:nwse-resize;border-top-left-radius:3px';
            wrap.appendChild(resizer);
            resizer.onmousedown = (e) => {
              e.stopPropagation();
              window.app?.saveStateForUndo?.();
              const z = window.app?.canvasRenderer?.zoom || 1;
              const startX = e.clientX, startY = e.clientY;
              const origW = wrap.getBoundingClientRect().width / z;
              const origH = wrap.getBoundingClientRect().height / z;
              const onMv = (mv) => {
                tb.width = Math.max(180, Math.round(origW + (mv.clientX - startX) / z));
                tb.height = Math.max(64, Math.round(origH + (mv.clientY - startY) / z));
                wrap.style.width = tb.width + 'px';
                wrap.style.height = tb.height + 'px';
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
