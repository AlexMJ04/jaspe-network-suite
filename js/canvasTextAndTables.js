/**
 * ============================================================================
 * JASPE NETWORK SUITE — DIRECT ON-CANVAS RICH TEXT & EDITABLE TABLES
 * Replaces buggy sticky notes with clean Packet-Tracer-style direct canvas text,
 * font/size/color/bold/italic/underline/align formatting, editable tables
 * (including 1-click IP Addressing Table generator), and STRICT anti-image paste.
 * ============================================================================
 */
(function (window) {
  'use strict';

  class CanvasTextAndTablesManager {
    constructor() {
      this.texts = [];  // [{ id, x, y, text, fontFamily, fontSize, color, bold, italic, underline, align }]
      this.tables = []; // [{ id, x, y, title, rows: [[cell,...]], fontFamily, fontSize }]
      this.selectedKind = null; // 'text' | 'table' | null
      this.selectedId = null;
      this.layerEl = null;
      this.formatBarEl = null;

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
        this._hookNoteToolAndCanvas();
      }, 600);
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

    _ensureFormatBar() {
      if (this.formatBarEl && document.body.contains(this.formatBarEl)) return this.formatBarEl;
      const bar = document.createElement('div');
      bar.id = 'canvas-text-format-bar';
      bar.style.cssText = 'position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:99960;background:rgba(18,22,30,0.96);border:1px solid #334155;border-radius:10px;padding:6px 10px;display:none;align-items:center;gap:6px;box-shadow:0 10px 28px rgba(0,0,0,0.7);color:#f1f5f9;font-size:11.5px;flex-wrap:wrap';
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
        <span style="width:1px;height:18px;background:#334155"></span>
        <button id="ct-btn-insert-table" title="Insertar tabla vacía en el lienzo" style="background:#0369a1;border:1px solid #0284c7;color:#fff;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">📊 + Tabla</button>
        <button id="ct-btn-auto-ip-table" title="Generar tabla de direccionamiento IP desde la topología" style="background:#15803d;border:1px solid #16a34a;color:#fff;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">⚡ Tabla IP</button>
        <button id="ct-btn-delete-sel" title="Eliminar elemento seleccionado" style="background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">🗑</button>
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
      bar.querySelector('#ct-btn-insert-table').onclick = () => this.promptInsertTable();
      bar.querySelector('#ct-btn-auto-ip-table').onclick = () => this.insertIpAddressingTable();
      bar.querySelector('#ct-btn-delete-sel').onclick = () => this.deleteSelected();

      return bar;
    }

    _hookNoteToolAndCanvas() {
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

      // Override legacy sticky-note button (#tool-note) so clicking canvas places direct text cleanly
      const noteBtn = document.getElementById('tool-note');
      if (noteBtn) {
        noteBtn.title = 'Texto y Tablas en el Lienzo (Clic en el lienzo para escribir directamente)';
        noteBtn.addEventListener('click', () => {
          if (!this._canEditNotes()) {
            window.app?._showToast?.('No tienes permiso para editar textos o tablas.', 'warning');
            return;
          }
          if (this.formatBarEl) this.formatBarEl.style.display = 'flex';
        });
      }

      // Intercept canvas click when tool === 'note' to place direct rich text instead of buggy sticky note
      const canvas = document.getElementById('network-canvas');
      if (canvas) {
        canvas.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (window.app?.currentTool === 'note' || window.app?.canvasRenderer?.currentTool === 'note') {
            if (!this._canEditNotes()) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const world = window.app?.canvasRenderer?.screenToWorld
              ? window.app.canvasRenderer.screenToWorld(sx, sy)
              : { x: sx, y: sy };
            this.addTextAt(world.x, world.y);
            // Return to select tool so user can type and move naturally
            document.getElementById('tool-select')?.click();
          } else {
            // Clicking empty canvas deselects active text/table
            if (this.selectedId) {
              this.selectedId = null;
              this.selectedKind = null;
              if (this.formatBarEl) this.formatBarEl.style.display = 'none';
              this.render();
            }
          }
        }, true);
      }

      // Keyboard Delete/Backspace when a text/table container is selected (not actively typing)
      document.addEventListener('keydown', (e) => {
        if (!this.selectedId) return;
        const active = document.activeElement;
        if (active && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          this.deleteSelected();
        }
      });
    }

    _attachAntiImageGuards(el) {
      // Strictly block pasting or dropping images/files — ONLY plain text allowed!
      el.addEventListener('paste', (e) => {
        const dt = e.clipboardData;
        if (!dt) return;
        const hasFiles = (dt.files && dt.files.length > 0) ||
          Array.from(dt.items || []).some(it => it.kind === 'file' || (it.type && it.type.startsWith('image/')));
        e.preventDefault();
        if (hasFiles) {
          window.app?._showToast?.('🚫 No se permiten imágenes ni archivos en textos o tablas. Usa la herramienta Planos para imágenes o PDF.', 'warning');
          return;
        }
        const plain = dt.getData('text/plain') || '';
        document.execCommand('insertText', false, plain);
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        window.app?._showToast?.('🚫 No se pueden arrastrar imágenes o archivos dentro del texto. Usa la herramienta Planos.', 'warning');
      });
    }

    addTextAt(wx, wy, initialText = '') {
      if (!this._canEditNotes()) return null;
      const item = {
        id: 'txt_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        x: Math.round(wx),
        y: Math.round(wy),
        text: initialText,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 13,
        color: '#f8fafc',
        bold: false,
        italic: false,
        underline: false,
        align: 'left'
      };
      this.texts.push(item);
      this.selectItem('text', item.id);
      this.render();
      setTimeout(() => {
        const ed = this.layerEl?.querySelector(`[data-text-id="${item.id}"] .ct-editable-body`);
        if (ed) ed.focus();
      }, 20);
      this._syncOut('Agregó texto en el lienzo');
      return item;
    }

    promptInsertTable() {
      if (!this._canEditNotes()) return;
      const rows = Math.max(2, Math.min(15, parseInt(prompt('Número de filas (incluyendo encabezado):', '4'), 10) || 4));
      const cols = Math.max(2, Math.min(8, parseInt(prompt('Número de columnas:', '4'), 10) || 4));
      const dataRows = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push(r === 0 ? `Columna ${c + 1}` : '');
        }
        dataRows.push(row);
      }
      this.addTableAtCenter('Tabla de Red', dataRows);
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

    selectItem(kind, id) {
      this.selectedKind = kind;
      this.selectedId = id;
      const item = this._getSelectedItem();
      if (this.formatBarEl && item && this._canEditNotes()) {
        this.formatBarEl.style.display = 'flex';
        this.formatBarEl.querySelector('#ct-font-family').value = item.fontFamily || 'Inter, system-ui, sans-serif';
        this.formatBarEl.querySelector('#ct-font-size').value = String(item.fontSize || 13);
        this.formatBarEl.querySelector('#ct-font-color').value = item.color || '#f8fafc';
        if (kind === 'text') {
          this.formatBarEl.querySelector('#ct-align').value = item.align || 'left';
        }
      }
    }

    deleteSelected() {
      if (!this.selectedId || !this._canEditNotes()) return;
      if (this.selectedKind === 'text') {
        this.texts = this.texts.filter(t => t.id !== this.selectedId);
        this._syncOut('Eliminó un texto del lienzo');
      } else if (this.selectedKind === 'table') {
        this.tables = this.tables.filter(t => t.id !== this.selectedId);
        this._syncOut('Eliminó una tabla del lienzo');
      }
      this.selectedId = null;
      this.selectedKind = null;
      if (this.formatBarEl) this.formatBarEl.style.display = 'none';
      this.render();
    }

    _worldToScreen(wx, wy) {
      const cr = window.app?.canvasRenderer;
      if (cr && typeof cr.worldToScreen === 'function') {
        return cr.worldToScreen(wx, wy);
      }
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

      // 1. Render Direct Canvas Text Boxes
      this.texts.forEach(t => {
        const isSel = this.selectedKind === 'text' && this.selectedId === t.id;
        const box = document.createElement('div');
        box.dataset.textId = t.id;
        box.style.cssText = `position:absolute;pointer-events:auto;min-width:90px;padding:3px 6px;border-radius:4px;border:${isSel ? '1px dashed #EA7600' : '1px solid transparent'};background:${isSel ? 'rgba(15,23,42,0.55)' : 'transparent'}`;

        const handle = document.createElement('div');
        handle.style.cssText = `display:${isSel && canEdit ? 'flex' : 'none'};align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px;font-size:10px;color:#94a3b8;cursor:move;user-select:none`;
        handle.innerHTML = `<span>⋮⋮ Mover</span><button class="ct-del-x" style="background:none;border:none;color:#f87171;cursor:pointer;font-weight:700;padding:0 2px">×</button>`;
        box.appendChild(handle);

        const body = document.createElement('div');
        body.className = 'ct-editable-body';
        body.contentEditable = canEdit ? 'true' : 'false';
        body.spellcheck = false;
        body.dataset.placeholder = 'Escribe aquí...';
        body.style.cssText = `outline:none;min-width:75px;min-height:18px;white-space:pre-wrap;word-break:break-word;font-family:${t.fontFamily};font-size:${t.fontSize}px;color:${t.color};font-weight:${t.bold ? '700' : '400'};font-style:${t.italic ? 'italic' : 'normal'};text-decoration:${t.underline ? 'underline' : 'none'};text-align:${t.align || 'left'}`;
        body.innerText = t.text || '';
        this._attachAntiImageGuards(body);
        box.appendChild(body);

        body.onfocus = () => {
          if (this.selectedId !== t.id) {
            this.selectItem('text', t.id);
            box.style.border = '1px dashed #EA7600';
            box.style.background = 'rgba(15,23,42,0.55)';
            handle.style.display = canEdit ? 'flex' : 'none';
          }
        };
        body.oninput = () => {
          t.text = body.innerText;
          window.collaborationEngine?.pushLocalTopologyChange?.();
        };
        body.onblur = () => {
          if (t.text !== body.innerText) t.text = body.innerText;
          this._syncOut('Editó texto en el lienzo');
        };

        handle.querySelector('.ct-del-x').onclick = (e) => {
          e.stopPropagation();
          this.selectedKind = 'text';
          this.selectedId = t.id;
          this.deleteSelected();
        };
        this._attachDrag(handle, t, 'text');
        layer.appendChild(box);
      });

      // 2. Render Editable Tables on Canvas
      this.tables.forEach(tb => {
        const isSel = this.selectedKind === 'table' && this.selectedId === tb.id;
        const wrap = document.createElement('div');
        wrap.dataset.tableId = tb.id;
        wrap.style.cssText = `position:absolute;pointer-events:auto;background:rgba(15,23,42,0.92);border:1.5px solid ${isSel ? '#EA7600' : '#334155'};border-radius:6px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,0.55);font-family:${tb.fontFamily || 'Inter,sans-serif'};font-size:${tb.fontSize || 12}px;color:${tb.color || '#f1f5f9'}`;

        const hdr = document.createElement('div');
        hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;background:#1e293b;border-bottom:1px solid #334155;cursor:move;user-select:none;font-size:11px;font-weight:700;color:#7dd3fc';
        hdr.innerHTML = `
          <span>⋮⋮ ${tb.title || 'Tabla'}</span>
          ${canEdit ? `<div style="display:flex;gap:4px">
            <button class="ct-tbl-add-row" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Fila</button>
            <button class="ct-tbl-add-col" style="background:#0f172a;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 5px;border-radius:3px;cursor:pointer">+Col</button>
            <button class="ct-tbl-del" style="background:#7f1d1d;border:none;color:#fecaca;font-size:10px;padding:1px 6px;border-radius:3px;cursor:pointer">×</button>
          </div>` : ''}
        `;
        wrap.appendChild(hdr);

        const tableEl = document.createElement('table');
        tableEl.style.cssText = 'border-collapse:collapse;min-width:240px';
        tb.rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          row.forEach((cellVal, cIdx) => {
            const td = document.createElement(rIdx === 0 ? 'th' : 'td');
            td.contentEditable = canEdit ? 'true' : 'false';
            td.spellcheck = false;
            td.style.cssText = `border:1px solid #334155;padding:4px 8px;min-width:68px;outline:none;background:${rIdx === 0 ? '#0f172a' : 'transparent'};font-weight:${rIdx === 0 ? '700' : '400'};color:${rIdx === 0 ? '#ffaa55' : (tb.color || '#f1f5f9')}`;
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
            const cols = tb.rows[0]?.length || 3;
            tb.rows.push(new Array(cols).fill(''));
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
        }

        this._attachDrag(hdr, tb, 'table');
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
        this._syncOut(kind === 'table' ? `Movió tabla «${item.title}»` : 'Movió texto en el lienzo');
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
      return {
        canvasTexts: this.texts,
        canvasTables: this.tables
      };
    }

    applySynced(texts, tables) {
      this.texts = Array.isArray(texts) ? texts : [];
      this.tables = Array.isArray(tables) ? tables : [];
      this.render();
    }
  }

  window.canvasTextAndTables = new CanvasTextAndTablesManager();
})(window);
