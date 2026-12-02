/**
 * ============================================================================
 * JASPE NETWORK SUITE — TRANSPARENT CANVAS TEXT & GOOGLE-DOCS / DRAW TABLES
 * - 100% transparent direct-on-canvas text (optional border toggle)
 * - Direct drag on canvas (like devices) + double-click to edit text
 * - Google Docs-style interactive Grid Picker (Filas x Columnas)
 * - Straight-Line Draw Table mode (auto-straightens any tilted stroke to H/V)
 * - Auto IP Addressing Table + strict anti-image paste blocker
 * - Unified thin-stroke SVG icon palette (zero mismatched emojis)
 * ============================================================================
 */
(function (window) {
  'use strict';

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
      this.texts = [];  // [{ id, x, y, text, fontFamily, fontSize, color, bold, italic, underline, align, hasBorder, borderColor }]
      this.tables = []; // [{ id, x, y, title, rows: [[cell,...]], fontFamily, fontSize, color, width, height }]
      this.selectedKind = null; // 'text' | 'table' | null
      this.selectedId = null;
      this.editingTextId = null;
      this.layerEl = null;
      this.formatBarEl = null;
      this.tableDropdownEl = null;
      this._drawMode = null;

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
        this._hookCanvasAndKeyboard();
      }, 500);
    }

    _canEditNotes() {
      if (window.app?.canvasRenderer?.isReadOnly || window.app?.canvasRenderer?.isLockedByBroadcast) return false;
      const perms = window.collaborationEngine?.enforcedRoomPermissions;
      if (perms && perms.canEditNotes === false) return false;
      return true;
    }

    _ensureLayer() {
      if (this.layerEl && document.body.contains(this.layerEl)) return this.layerEl;
      const canvas = document.getElementById('network-canvas') || window.app?.canvasRenderer?.canvas;
      const parent = canvas ? canvas.parentElement : document.body;
      if (parent && window.getComputedStyle(parent).position === 'static') {
        parent.style.position = 'relative';
      }
      const layer = document.createElement('div');
      layer.id = 'canvas-rich-annotations-layer';
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:25';
      parent.appendChild(layer);
      this.layerEl = layer;
      return layer;
    }

    _injectLeftToolbarTableButton() {
      if (document.getElementById('tool-table-dropdown')) return;
      const noteBtn = document.getElementById('tool-note');
      if (!noteBtn || !noteBtn.parentElement) return;
      noteBtn.title = 'Cuadro de Texto Transparente (Clic en el lienzo para escribir)';

      const tblBtn = document.createElement('button');
      tblBtn.id = 'tool-table-dropdown';
      tblBtn.className = 'ws-tool-btn';
      tblBtn.title = 'Insertar o Dibujar Tabla en el Lienzo';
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
      bar.style.cssText = 'position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:99960;background:rgba(18,22,30,0.96);border:1px solid #334155;border-radius:10px;padding:5px 10px;display:none;align-items:center;gap:6px;box-shadow:0 10px 28px rgba(0,0,0,0.7);color:#f1f5f9;font-size:11.5px;flex-wrap:wrap';
      bar.innerHTML = `
        <select id="ct-font-family" title="Tipo de fuente" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 6px;font-size:11px">
          <option value="Inter, system-ui, sans-serif">Inter</option>
          <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
          <option value="Arial, sans-serif">Arial</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Courier New', monospace">Courier New</option>
        </select>
        <select id="ct-font-size" title="Tamaño de letra" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 6px;font-size:11px">
          <option value="11">11px</option>
          <option value="13" selected>13px</option>
          <option value="15">15px</option>
          <option value="18">18px</option>
          <option value="22">22px</option>
          <option value="28">28px</option>
        </select>
        <input type="color" id="ct-font-color" value="#f8fafc" title="Color de texto" style="width:24px;height:24px;border:1px solid #334155;background:transparent;cursor:pointer;border-radius:4px;padding:0">
        <button id="ct-btn-bold" title="Negrita" style="background:#1e293b;border:1px solid #334155;color:#fff;font-weight:800;width:26px;height:24px;border-radius:4px;cursor:pointer">B</button>
        <button id="ct-btn-italic" title="Cursiva" style="background:#1e293b;border:1px solid #334155;color:#fff;font-style:italic;width:26px;height:24px;border-radius:4px;cursor:pointer">I</button>
        <button id="ct-btn-underline" title="Subrayado" style="background:#1e293b;border:1px solid #334155;color:#fff;text-decoration:underline;width:26px;height:24px;border-radius:4px;cursor:pointer">U</button>
        <select id="ct-align" title="Alineación" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:3px 5px;font-size:11px">
          <option value="left">Izq</option>
          <option value="center">Centro</option>
          <option value="right">Der</option>
        </select>
        <button id="ct-btn-border" title="Activar o quitar borde del cuadro de texto" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">${ICONS.border}<span>Borde</span></button>
        <span style="width:1px;height:18px;background:#334155"></span>
        <button id="ct-btn-table-menu" title="Insertar o dibujar tabla" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">${ICONS.table}<span>Tabla</span>${ICONS.chevDown}</button>
        <button id="ct-btn-delete-sel" title="Eliminar seleccionado" style="display:inline-flex;align-items:center;justify-content:center;background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;width:28px;height:24px;border-radius:4px;cursor:pointer">${ICONS.trash}</button>
      `;
      document.body.appendChild(bar);
      this.formatBarEl = bar;

      const applyStyleChange = (mutator, desc) => {
        const item = this._getSelectedItem();
        if (!item) return;
        mutator(item);
        this.render();
        this._syncOut(desc);
      };

      bar.querySelector('#ct-font-family').onchange = (e) => applyStyleChange(it => { it.fontFamily = e.target.value; }, 'Cambió fuente de texto/tabla');
      bar.querySelector('#ct-font-size').onchange = (e) => applyStyleChange(it => { it.fontSize = Number(e.target.value); }, 'Cambió tamaño de letra');
      bar.querySelector('#ct-font-color').oninput = (e) => applyStyleChange(it => { it.color = e.target.value; }, 'Cambió color de texto');
      bar.querySelector('#ct-btn-bold').onclick = () => applyStyleChange(it => { it.bold = !it.bold; }, 'Cambió negrita en texto');
      bar.querySelector('#ct-btn-italic').onclick = () => applyStyleChange(it => { it.italic = !it.italic; }, 'Cambió cursiva en texto');
      bar.querySelector('#ct-btn-underline').onclick = () => applyStyleChange(it => { it.underline = !it.underline; }, 'Cambió subrayado en texto');
      bar.querySelector('#ct-align').onchange = (e) => applyStyleChange(it => { it.align = e.target.value; }, 'Cambió alineación de texto');
      bar.querySelector('#ct-btn-border').onclick = () => {
        applyStyleChange(it => { it.hasBorder = !it.hasBorder; }, 'Cambió borde del cuadro de texto');
        this._refreshFormatBarState();
      };
      bar.querySelector('#ct-btn-table-menu').onclick = (e) => {
        e.stopPropagation();
        this.toggleTableDropdown(bar.querySelector('#ct-btn-table-menu'));
      };
      bar.querySelector('#ct-btn-delete-sel').onclick = () => this.deleteSelected();

      return bar;
    }

    /* ------------------------------------------------------------------------
       GOOGLE-DOCS-STYLE TABLE DROPDOWN (GRID PICKER + STRAIGHT-LINE DRAW TABLE)
       ------------------------------------------------------------------------ */
    toggleTableDropdown(anchorBtn) {
      if (this.tableDropdownEl && this.tableDropdownEl.style.display === 'block') {
        this.tableDropdownEl.style.display = 'none';
        return;
      }
      if (!this.tableDropdownEl) {
        const dd = document.createElement('div');
        dd.id = 'canvas-table-dropdown';
        dd.style.cssText = 'position:fixed;z-index:99970;background:#161920;border:1px solid #334155;border-radius:8px;padding:10px;box-shadow:0 14px 36px rgba(0,0,0,0.78);color:#f1f5f9;font-size:11.5px;width:214px';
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
      dd.style.left = Math.max(10, Math.min(window.innerWidth - 230, r.right + 6 > window.innerWidth - 220 ? r.left : r.right + 6)) + 'px';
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

    /* ------------------------------------------------------------------------
       STRAIGHT-LINE DRAW TABLE MODE (Auto-straightens any tilted stroke to H/V)
       ------------------------------------------------------------------------ */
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
      const state = {
        overlay,
        hud,
        frame: null, // { x, y, w, h } in overlay pixels
        hLines: [],  // y coordinates inside frame
        vLines: [],  // x coordinates inside frame
        dragging: false,
        startX: 0,
        startY: 0,
        curX: 0,
        curY: 0
      };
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
          state.hLines.forEach(ly => {
            ctx.beginPath(); ctx.moveTo(f.x, ly); ctx.lineTo(f.x + f.w, ly); ctx.stroke();
          });
          state.vLines.forEach(lx => {
            ctx.beginPath(); ctx.moveTo(lx, f.y); ctx.lineTo(lx, f.y + f.h); ctx.stroke();
          });
        }
        if (state.dragging) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          if (!state.frame) {
            const rx = Math.min(state.startX, state.curX);
            const ry = Math.min(state.startY, state.curY);
            const rw = Math.abs(state.curX - state.startX);
            const rh = Math.abs(state.curY - state.startY);
            ctx.strokeRect(rx, ry, rw, rh);
          } else {
            // Auto-straighten ANY diagonal stroke to perfectly Horizontal or Vertical!
            const dx = Math.abs(state.curX - state.startX);
            const dy = Math.abs(state.curY - state.startY);
            ctx.beginPath();
            if (dx >= dy) {
              const yMid = Math.round((state.startY + state.curY) / 2);
              ctx.moveTo(state.frame.x, yMid);
              ctx.lineTo(state.frame.x + state.frame.w, yMid);
            } else {
              const xMid = Math.round((state.startX + state.curX) / 2);
              ctx.moveTo(xMid, state.frame.y);
              ctx.lineTo(xMid, state.frame.y + state.frame.h);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      };

      overlay.onmousedown = (e) => {
        const r = overlay.getBoundingClientRect();
        state.dragging = true;
        state.startX = e.clientX - r.left;
        state.startY = e.clientY - r.top;
        state.curX = state.startX;
        state.curY = state.startY;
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
          const rx = Math.min(state.startX, state.curX);
          const ry = Math.min(state.startY, state.curY);
          const rw = Math.abs(state.curX - state.startX);
          const rh = Math.abs(state.curY - state.startY);
          if (rw >= 60 && rh >= 36) {
            state.frame = { x: rx, y: ry, w: rw, h: rh };
            const hint = hud.querySelector('#draw-table-hint');
            if (hint) hint.textContent = '2) Traza líneas horizontales o verticales adentro (se enderezan solas) y pulsa Crear Tabla';
          }
        } else {
          const dx = Math.abs(state.curX - state.startX);
          const dy = Math.abs(state.curY - state.startY);
          if (Math.max(dx, dy) >= 15) {
            if (dx >= dy) {
              const yMid = Math.round((state.startY + state.curY) / 2);
              if (yMid > state.frame.y + 14 && yMid < state.frame.y + state.frame.h - 14) {
                state.hLines.push(yMid);
              }
            } else {
              const xMid = Math.round((state.startX + state.curX) / 2);
              if (xMid > state.frame.x + 24 && xMid < state.frame.x + state.frame.w - 24) {
                state.vLines.push(xMid);
              }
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
        const tbl = {
          id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          x: Math.round(world.x),
          y: Math.round(world.y),
          title: 'Tabla',
          rows: dataRows,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 12,
          color: '#f1f5f9',
          minWidth: Math.max(220, Math.round(st.frame.w))
        };
        this.tables.push(tbl);
        this.selectItem('table', tbl.id);
        this.render();
        this._syncOut(`Dibujó tabla (${numRows}×${numCols}) en el lienzo`);
      }
    }

    _hookCanvasAndKeyboard() {
      const cr = window.app?.canvasRenderer;
      if (cr && typeof cr.render === 'function' && !cr._richAnnotationsWrapped) {
        cr._richAnnotationsWrapped = true;
        const origRender = cr.render.bind(cr);
        cr.render = (...args) => {
          const r = origRender(...args);
          this._repositionAll();
          return r;
        };
      }

      const canvas = document.getElementById('network-canvas');
      if (canvas) {
        canvas.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (window.app?.activeTool !== 'note' && this.selectedId) {
            this.selectedId = null;
            this.selectedKind = null;
            this.editingTextId = null;
            if (this.formatBarEl) this.formatBarEl.style.display = 'none';
            this.render();
          }
        });
      }

      document.addEventListener('keydown', (e) => {
        if (this._drawMode) {
          if (e.key === 'Escape') this.stopDrawTableMode(false);
          if (e.key === 'Enter') this.stopDrawTableMode(true);
          return;
        }
        if (!this.selectedId) return;
        const active = document.activeElement;
        if (active && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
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
          window.app?._showToast?.('No se permiten imágenes ni archivos en textos o tablas. Usa la herramienta Planos para imágenes o PDF.', 'warning');
          return;
        }
        const plain = dt.getData('text/plain') || '';
        document.execCommand('insertText', false, plain);
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        window.app?._showToast?.('No se pueden arrastrar imágenes o archivos dentro del texto. Usa la herramienta Planos.', 'warning');
      });
    }

    addTextAt(wx, wy, initialText = '', focusImmediately = true) {
      if (!this._canEditNotes()) return null;
      const item = {
        id: 'txt_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(wx),
        y: Math.round(wy),
        text: initialText || '',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 14,
        color: '#f8fafc',
        bold: false,
        italic: false,
        underline: false,
        align: 'left',
        hasBorder: false
      };
      this.texts.push(item);
      this.editingTextId = focusImmediately ? item.id : null;
      this.selectItem('text', item.id);
      this.render();
      if (focusImmediately) {
        setTimeout(() => {
          const ed = this.layerEl?.querySelector(`[data-text-id="${item.id}"] .ct-editable-body`);
          if (ed) ed.focus();
        }, 20);
      }
      this._syncOut('Agregó texto en el lienzo');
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
      const cr = window.app?.canvasRenderer;
      const w = cr?.canvas?.width || 800;
      const h = cr?.canvas?.height || 600;
      const world = cr?.screenToWorld ? cr.screenToWorld(w / 2 - 140, h / 2 - 80) : { x: 0, y: 0 };
      const tbl = {
        id: 'tbl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(world.x),
        y: Math.round(world.y),
        title: title || 'Tabla',
        rows,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
        color: '#f1f5f9'
      };
      this.tables.push(tbl);
      this.selectItem('table', tbl.id);
      this.render();
      this._syncOut(`Insertó tabla «${tbl.title}» en el lienzo`);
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
      const borderBtn = this.formatBarEl.querySelector('#ct-btn-border');
      if (borderBtn) {
        borderBtn.style.display = this.selectedKind === 'text' ? 'inline-flex' : 'none';
        borderBtn.style.borderColor = item.hasBorder ? '#EA7600' : '#334155';
        borderBtn.style.background = item.hasBorder ? 'rgba(234,118,0,0.22)' : '#1e293b';
      }
      if (this.selectedKind === 'text') {
        this.formatBarEl.querySelector('#ct-align').value = item.align || 'left';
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
      if (this.selectedKind === 'text') {
        this.texts = this.texts.filter(t => t.id !== this.selectedId);
        this._syncOut('Eliminó texto del lienzo');
      } else if (this.selectedKind === 'table') {
        this.tables = this.tables.filter(t => t.id !== this.selectedId);
        this._syncOut('Eliminó tabla del lienzo');
      }
      this.selectedId = null;
      this.selectedKind = null;
      this.editingTextId = null;
      if (this.formatBarEl) this.formatBarEl.style.display = 'none';
      this.render();
    }

    _worldToScreen(wx, wy) {
      const cr = window.app?.canvasRenderer;
      if (cr && typeof cr.worldToScreen === 'function') return cr.worldToScreen(wx, wy);
      return { x: wx, y: wy };
    }

    _repositionAll() {
      if (!this.layerEl) return;
      const z = window.app?.canvasRenderer?.zoom || 1;
      this.texts.forEach(t => {
        const el = this.layerEl.querySelector(`[data-text-id="${t.id}"]`);
        if (!el) return;
        const p = this._worldToScreen(t.x, t.y);
        el.style.left = Math.round(p.x) + 'px';
        el.style.top = Math.round(p.y) + 'px';
        el.style.transform = `scale(${z})`;
        el.style.transformOrigin = 'top left';
      });
      this.tables.forEach(tb => {
        const el = this.layerEl.querySelector(`[data-table-id="${tb.id}"]`);
        if (!el) return;
        const p = this._worldToScreen(tb.x, tb.y);
        el.style.left = Math.round(p.x) + 'px';
        el.style.top = Math.round(p.y) + 'px';
        el.style.transform = `scale(${z})`;
        el.style.transformOrigin = 'top left';
      });
    }

    render() {
      const layer = this._ensureLayer();
      const canEdit = this._canEditNotes();
      layer.innerHTML = '';

      // 1. 100% Transparent Direct-on-Canvas Text Boxes (drag directly when not editing, dblclick to edit!)
      this.texts.forEach(t => {
        const isSel = this.selectedKind === 'text' && this.selectedId === t.id;
        const isEditing = canEdit && this.editingTextId === t.id;

        const borderCss = t.hasBorder
          ? `1.5px solid ${t.color || '#94a3b8'}`
          : (isSel ? '1px dashed rgba(234,118,0,0.85)' : '1px solid transparent');

        const box = document.createElement('div');
        box.dataset.textId = t.id;
        box.style.cssText = `position:absolute;pointer-events:auto;min-width:44px;padding:3px 6px;border-radius:3px;border:${borderCss};background:transparent;cursor:${isEditing ? 'text' : (canEdit ? 'move' : 'default')};user-select:${isEditing ? 'text' : 'none'}`;

        const body = document.createElement('div');
        body.className = 'ct-editable-body';
        body.contentEditable = isEditing ? 'true' : 'false';
        body.spellcheck = false;
        body.style.cssText = `outline:none;min-width:36px;min-height:18px;white-space:pre-wrap;word-break:break-word;font-family:${t.fontFamily};font-size:${t.fontSize}px;color:${t.color};font-weight:${t.bold ? '700' : '400'};font-style:${t.italic ? 'italic' : 'normal'};text-decoration:${t.underline ? 'underline' : 'none'};text-align:${t.align || 'left'}`;
        body.innerText = t.text || (isEditing ? '' : 'Doble clic para escribir');
        if (!t.text && !isEditing) body.style.opacity = '0.45';
        this._attachAntiImageGuards(body);
        box.appendChild(body);

        if (canEdit) {
          // Single click + drag moves the text directly on canvas (like any device!)
          box.onmousedown = (e) => {
            if (this.editingTextId === t.id) return;
            e.stopPropagation();
            this.selectItem('text', t.id);
            let moved = false;
            const startX = e.clientX, startY = e.clientY, origX = t.x, origY = t.y;
            const onMove = (mv) => {
              const dx = mv.clientX - startX, dy = mv.clientY - startY;
              if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
              if (!moved) return;
              const z = window.app?.canvasRenderer?.zoom || 1;
              t.x = Math.round(origX + dx / z);
              t.y = Math.round(origY + dy / z);
              this._repositionAll();
            };
            const onUp = () => {
              document.removeEventListener('mousemove', onMove);
              document.removeEventListener('mouseup', onUp);
              if (moved) this._syncOut('Movió texto en el lienzo');
              else this.render();
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          };

          // Double-click enters inline text editing mode
          box.ondblclick = (e) => {
            e.stopPropagation();
            this.editingTextId = t.id;
            this.selectItem('text', t.id);
            this.render();
            setTimeout(() => {
              const ed = this.layerEl?.querySelector(`[data-text-id="${t.id}"] .ct-editable-body`);
              if (ed) ed.focus();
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
              this.selectedId = null;
              this.selectedKind = null;
              if (this.formatBarEl) this.formatBarEl.style.display = 'none';
            }
            this.render();
            this._syncOut('Editó texto en el lienzo');
          };
        }

        layer.appendChild(box);
      });

      // 2. Editable Tables on Canvas
      this.tables.forEach(tb => {
        const isSel = this.selectedKind === 'table' && this.selectedId === tb.id;
        const wrap = document.createElement('div');
        wrap.dataset.tableId = tb.id;
        wrap.style.cssText = `position:absolute;pointer-events:auto;background:rgba(15,23,42,0.88);border:1.5px solid ${isSel ? '#EA7600' : '#334155'};border-radius:5px;overflow:hidden;box-shadow:0 8px 22px rgba(0,0,0,0.5);font-family:${tb.fontFamily || 'Inter,sans-serif'};font-size:${tb.fontSize || 12}px;color:${tb.color || '#f1f5f9'}`;

        const hdr = document.createElement('div');
        hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;background:#1e293b;border-bottom:1px solid #334155;cursor:move;user-select:none;font-size:11px;font-weight:700;color:#cbd5e1';
        hdr.innerHTML = `
          <span style="display:inline-flex;align-items:center;gap:5px">${ICONS.table} ${tb.title || 'Tabla'}</span>
          ${canEdit ? `<div style="display:flex;gap:4px">
            <button class="ct-tbl-add-row" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Fila</button>
            <button class="ct-tbl-add-col" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Col</button>
            <button class="ct-tbl-del" style="background:#3b1d22;border:1px solid #7f1d1d;color:#fca5a5;font-size:10px;padding:1px 6px;border-radius:3px;cursor:pointer">×</button>
          </div>` : ''}
        `;
        wrap.appendChild(hdr);

        const tableEl = document.createElement('table');
        tableEl.style.cssText = `border-collapse:collapse;min-width:${tb.minWidth || 240}px`;
        tb.rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          row.forEach((cellVal, cIdx) => {
            const td = document.createElement(rIdx === 0 ? 'th' : 'td');
            td.contentEditable = canEdit ? 'true' : 'false';
            td.spellcheck = false;
            td.style.cssText = `border:1px solid #334155;padding:4px 8px;min-width:64px;outline:none;background:${rIdx === 0 ? '#0f172a' : 'transparent'};font-weight:${rIdx === 0 ? '700' : '400'};color:${rIdx === 0 ? '#ffaa55' : (tb.color || '#f1f5f9')}`;
            td.innerText = cellVal || '';
            this._attachAntiImageGuards(td);
            td.onfocus = () => this.selectItem('table', tb.id);
            td.oninput = () => {
              tb.rows[rIdx][cIdx] = td.innerText;
              window.collaborationEngine?.pushLocalTopologyChange?.();
            };
            td.onblur = () => this._syncOut(`Editó tabla «${tb.title}»`);
            tr.appendChild(td);
          });
          tableEl.appendChild(tr);
        });
        wrap.appendChild(tableEl);

        if (canEdit) {
          hdr.querySelector('.ct-tbl-add-row').onclick = (e) => {
            e.stopPropagation();
            tb.rows.push(new Array(tb.rows[0]?.length || 3).fill(''));
            this.render();
            this._syncOut(`Agregó fila a tabla «${tb.title}»`);
          };
          hdr.querySelector('.ct-tbl-add-col').onclick = (e) => {
            e.stopPropagation();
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
          this._attachDrag(hdr, tb, 'table');
        }
        layer.appendChild(wrap);
      });

      this._repositionAll();
    }

    _attachDrag(handleEl, item, kind) {
      let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
      handleEl.onmousedown = (e) => {
        if (e.target.closest('button') || !this._canEditNotes()) return;
        e.stopPropagation();
        this.selectItem(kind, item.id);
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        origX = item.x;
        origY = item.y;
      };
      const onMove = (e) => {
        if (!dragging) return;
        const z = window.app?.canvasRenderer?.zoom || 1;
        item.x = Math.round(origX + (e.clientX - startX) / z);
        item.y = Math.round(origY + (e.clientY - startY) / z);
        this._repositionAll();
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        this._syncOut(`Movió tabla «${item.title}»`);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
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
