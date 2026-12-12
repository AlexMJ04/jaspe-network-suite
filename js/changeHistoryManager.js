/**
 * ============================================================================
 * JASPE NETWORK SUITE — UNIVERSAL FLOATING CHANGE HISTORY MANAGER
 * - Targeted single-item Restore (restores ONLY the deleted device/cable/text/table
 *   without reverting the rest of the topology!)
 * - Removes "Restaurar" button once an entry is restored
 * - Non-blocking draggable/resizable/minimizable/maximizable window
 * ============================================================================
 */
(function (window) {
  'use strict';

  const HIST_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#ff9d33"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l3 2"></path></svg>`;

  function safeClone(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return null; }
  }

  class ChangeHistoryManager {
    constructor() {
      this.entries = []; // [{ id, actorUser, actorName, action, category, timestamp, snapshot, restoreDelta, restored }]
      this.activeFilter = 'all';
      this.isOpen = false;
      this.isMinimized = false;
      this.isMaximized = false;
      this._savedRect = null;
      this._hooksInstalled = false;

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.init());
      } else {
        this.init();
      }
    }

    init() {
      this._injectToolbarButton();
      setTimeout(() => this._installAppHooks(), 800);
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen) {
          this.toggleWindow(false);
        }
      });
    }

    _esc(str) {
      return String(str || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }

    _injectToolbarButton() {
      if (document.getElementById('btn-open-change-history')) return;
      const nmapBtn = document.getElementById('tb-nmap-scanner');
      const toolbarGroup = nmapBtn ? nmapBtn.parentElement : document.getElementById('main-toolbar');
      if (!toolbarGroup) return;

      const btn = document.createElement('button');
      btn.id = 'btn-open-change-history';
      btn.className = 'tb-btn';
      btn.title = 'Historial de Cambios (Ver actividad y restaurar elementos)';
      btn.innerHTML = `${HIST_ICON_SVG}<span style="margin-left:4px">Historial</span>`;
      btn.onclick = () => this.toggleWindow();
      toolbarGroup.appendChild(btn);
    }

    _installAppHooks() {
      if (this._hooksInstalled || !window.app || !window.app.engine) return;
      this._hooksInstalled = true;

      const app = window.app;
      const eng = app.engine;

      // 1. Hook node creation (covers BOTH dock click createNode AND drag-drop spawnNodeAt)
      if (typeof eng.createNode === 'function' && !eng._histWrappedCreate) {
        eng._histWrappedCreate = true;
        const origCreate = eng.createNode.bind(eng);
        eng.createNode = (...args) => {
          const res = origCreate(...args);
          if (res && !window.collaborationEngine?._suppressOutboundSync) {
            this.record(`Agregó ${res.name || args[0]}`, 'nodes', false);
          }
          return res;
        };
      }

      // 2. Hook node delete with TARGETED DELTA (ONLY that node + its connected links)
      if (typeof app.deleteNode === 'function' && !app._histWrappedDelete) {
        app._histWrappedDelete = true;
        const origDel = app.deleteNode.bind(app);
        app.deleteNode = (nodeId) => {
          const node = eng.nodes.get(nodeId);
          let delta = null;
          if (node) {
            const nodeCopy = safeClone(node);
            const relLinks = safeClone((eng.links || []).filter(l => l.srcNodeId === nodeId || l.dstNodeId === nodeId)) || [];
            delta = { kind: 'node-delete', node: nodeCopy, links: relLinks };
          }
          const res = origDel(nodeId);
          if (node && !eng.nodes.has(nodeId) && !window.collaborationEngine?._suppressOutboundSync) {
            this.record(`Eliminó ${node.name || nodeId}`, 'nodes', false, null, delta);
          }
          return res;
        };
      }

      // 3. Hook power toggle
      if (typeof app.toggleNodePower === 'function' && !app._histWrappedPower) {
        app._histWrappedPower = true;
        const origPow = app.toggleNodePower.bind(app);
        app.toggleNodePower = (node) => {
          const wasOn = Boolean(node?.powerOn || node?.bootState === 'booting');
          const res = origPow(node);
          if (node && !window.collaborationEngine?._suppressOutboundSync) {
            this.record(`${wasOn ? 'Apagó' : 'Encendió'} ${node.name}`, 'config', false);
          }
          return res;
        };
      }

      // 4. Hook cable connect & disconnect (with targeted link delta)
      if (typeof eng.connectPorts === 'function' && !eng._histWrappedConnect) {
        eng._histWrappedConnect = true;
        const origConn = eng.connectPorts.bind(eng);
        eng.connectPorts = (srcId, srcPort, dstId, dstPort, cableType, waypoints) => {
          const ok = origConn(srcId, srcPort, dstId, dstPort, cableType, waypoints);
          if (ok && cableType !== 'wireless' && !window.collaborationEngine?._suppressOutboundSync) {
            const s = eng.nodes.get(srcId)?.name || srcId;
            const d = eng.nodes.get(dstId)?.name || dstId;
            this.record(`Conectó ${s} (${srcPort}) ↔ ${d} (${dstPort})`, 'cables', false);
          }
          return ok;
        };
      }

      if (typeof eng.disconnectLink === 'function' && !eng._histWrappedDisconnect) {
        eng._histWrappedDisconnect = true;
        const origDisc = eng.disconnectLink.bind(eng);
        eng.disconnectLink = (nodeId, portName) => {
          const n = eng.nodes.get(nodeId);
          const conn = n?.interfaces?.[portName]?.connectedTo;
          let delta = null;
          if (conn) {
            const existingLink = (eng.links || []).find(l =>
              (l.srcNodeId === nodeId && l.srcPort === portName) ||
              (l.dstNodeId === nodeId && l.dstPort === portName)
            );
            if (existingLink) delta = { kind: 'link-delete', link: safeClone(existingLink) };
          }
          const res = origDisc(nodeId, portName);
          if (delta && !window.collaborationEngine?._suppressOutboundSync) {
            this.record(`Desconectó cable en ${n?.name || nodeId} (${portName})`, 'cables', false, null, delta);
          }
          return res;
        };
      }
    }

    record(action, category = 'general', captureCurrentSnapshot = false, customSnapshot = null, restoreDelta = null) {
      if (window.app?.canvasRenderer?.isLockedByBroadcast) return;
      const u = window.authManager?.getCurrentUser();
      const actorUser = u ? (u.username || u.stationId || 'local') : 'invitado';
      const actorName = u ? (u.fullName || u.username || 'Usuario') : 'Invitado';
      const snapshot = customSnapshot || (captureCurrentSnapshot ? window.collaborationEngine?.serializeCurrentTopology?.() : null);

      const entry = {
        id: 'hist_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        actorUser,
        actorName,
        action: String(action || 'Cambio realizado').slice(0, 180),
        category,
        timestamp: new Date().toISOString(),
        snapshot,
        restoreDelta,
        restored: false
      };

      this.entries.unshift(entry);
      if (this.entries.length > 120) this.entries.length = 120;

      const ce = window.collaborationEngine;
      if (ce && u && !u.isGuest) {
        ce.sendRaw({
          type: 'HISTORY_ENTRY_ADD',
          id: entry.id,
          action: entry.action,
          category: entry.category,
          timestamp: entry.timestamp,
          snapshot: entry.snapshot,
          restoreDelta: entry.restoreDelta,
          roomId: ce.activeCollabRoom || null,
          groupId: ce.activeGroupId || null
        });
      }

      if (this.isOpen) this.renderList();
    }

    onRemoteHistoryEntry(entry) {
      if (!entry || !entry.id) return;
      if (this.entries.some(e => e.id === entry.id)) return;
      this.entries.unshift(entry);
      if (this.entries.length > 120) this.entries.length = 120;
      if (this.isOpen) this.renderList();
    }

    async loadRemoteHistory(scope, scopeId) {
      if (!scope || !scopeId || !window.collaborationEngine) return;
      try {
        const base = window.collaborationEngine.getApiBase();
        const resp = await fetch(`${base}/api/history?scope=${encodeURIComponent(scope)}&id=${encodeURIComponent(scopeId)}`);
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data.entries)) {
            this.entries = data.entries;
            if (this.isOpen) this.renderList();
          }
        }
      } catch (e) { }
    }

    clearLocalHistory() {
      this.entries = [];
      if (this.isOpen) this.renderList();
    }

    toggleWindow() {
      if (this.isOpen) this.closeWindow();
      else this.openWindow();
    }

    openWindow() {
      this.isOpen = true;
      this.isMinimized = false;

      const ce = window.collaborationEngine;
      const cm = window.classroomManager;
      if (cm?.isObservingStudent && cm.observedTargetKey) {
        this.loadRemoteHistory('student', cm.observedTargetKey);
      } else if (ce?.activeCollabRoom) {
        this.loadRemoteHistory('room', ce.activeCollabRoom);
      } else if (ce?.activeGroupId) {
        this.loadRemoteHistory('group', ce.activeGroupId);
      }

      let win = document.getElementById('floating-change-history-window');
      if (!win) {
        win = document.createElement('div');
        win.id = 'floating-change-history-window';
        win.style.cssText = 'position:fixed;top:86px;right:24px;width:400px;height:470px;min-width:290px;min-height:230px;max-width:96vw;max-height:88vh;resize:both;overflow:hidden;background:var(--blender-dark-800,#161920);border:1px solid var(--blender-border-light,#334155);border-radius:10px;box-shadow:var(--blender-shadow-popup,0 16px 42px rgba(0,0,0,0.55));z-index:99980;display:flex;flex-direction:column;color:var(--text-primary,#f1f5f9);font-family:Inter,system-ui,sans-serif';
        document.body.appendChild(win);
      }
      win.style.display = 'flex';
      document.getElementById('floating-history-minimized-pill')?.remove();

      win.innerHTML = `
        <div id="hist-win-drag-header" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:var(--blender-dark-850,#1e2430);border-bottom:1px solid var(--blender-border-dark,#2e3748);cursor:move;user-select:none">
          <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--text-primary,#ffffff)">
            ${HIST_ICON_SVG}
            <span>Historial de Cambios</span>
            <span id="hist-scope-badge" style="font-size:10px;background:rgba(234,118,0,0.16);color:var(--blender-orange,#ea7600);border:1px solid rgba(234,118,0,0.45);padding:1px 7px;border-radius:10px"></span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button id="hist-btn-min" title="Minimizar" style="background:var(--blender-dark-700,#262f3f);border:1px solid var(--blender-border-light,#3b475e);color:var(--text-primary,#cbd5e1);width:24px;height:22px;border-radius:4px;cursor:pointer;font-size:12px;line-height:1">—</button>
            <button id="hist-btn-max" title="Expandir / Restaurar tamaño" style="background:var(--blender-dark-700,#262f3f);border:1px solid var(--blender-border-light,#3b475e);color:var(--text-primary,#cbd5e1);width:24px;height:22px;border-radius:4px;cursor:pointer;font-size:11px;line-height:1">▢</button>
            <button id="hist-btn-close" title="Cerrar" style="background:#dc2626;border:1px solid #b91c1c;color:#ffffff;width:24px;height:22px;border-radius:4px;cursor:pointer;font-size:13px;line-height:1">×</button>
          </div>
        </div>
        <div style="display:flex;gap:4px;padding:7px 10px;background:var(--blender-dark-900,#12151b);border-bottom:1px solid var(--blender-border-dark,#262e3d);flex-wrap:wrap">
          <button class="hist-filter-btn" data-filter="all" style="font-size:10.5px;padding:3px 8px;border-radius:10px;border:1px solid var(--blender-orange,#EA7600);background:rgba(234,118,0,0.18);color:var(--blender-orange,#EA7600);font-weight:700;cursor:pointer">Todos</button>
          <button class="hist-filter-btn" data-filter="nodes" style="font-size:10.5px;padding:3px 8px;border-radius:10px;border:1px solid var(--blender-border-light,#334155);background:var(--blender-dark-800,#1e2430);color:var(--text-secondary,#94a3b8);cursor:pointer">Equipos</button>
          <button class="hist-filter-btn" data-filter="cables" style="font-size:10.5px;padding:3px 8px;border-radius:10px;border:1px solid var(--blender-border-light,#334155);background:var(--blender-dark-800,#1e2430);color:var(--text-secondary,#94a3b8);cursor:pointer">Cables</button>
          <button class="hist-filter-btn" data-filter="config" style="font-size:10.5px;padding:3px 8px;border-radius:10px;border:1px solid var(--blender-border-light,#334155);background:var(--blender-dark-800,#1e2430);color:var(--text-secondary,#94a3b8);cursor:pointer">Config/CLI</button>
          <button class="hist-filter-btn" data-filter="notes" style="font-size:10.5px;padding:3px 8px;border-radius:10px;border:1px solid var(--blender-border-light,#334155);background:var(--blender-dark-800,#1e2430);color:var(--text-secondary,#94a3b8);cursor:pointer">Textos/Tablas</button>
        </div>
        <div id="hist-entries-list" style="flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;background:var(--blender-dark-800,#161920)"></div>
        <div style="padding:6px 10px;background:var(--blender-dark-900,#12151b);border-top:1px solid var(--blender-border-dark,#262e3d);display:flex;justify-content:space-between;align-items:center;font-size:10.5px;color:var(--text-secondary,#64748b)">
          <span>Restaurar recupera solo ese elemento sin perder tu trabajo</span>
          <span id="hist-count-label">0 cambios</span>
        </div>
      `;

      this._bindWindowControls(win);
      this.renderList();
    }

    _bindWindowControls(win) {
      const header = win.querySelector('#hist-win-drag-header');
      let dragging = false, offX = 0, offY = 0;
      header.onmousedown = (e) => {
        if (e.target.closest('button')) return;
        dragging = true;
        const r = win.getBoundingClientRect();
        offX = e.clientX - r.left;
        offY = e.clientY - r.top;
        win.style.right = 'auto';
        win.style.left = r.left + 'px';
        win.style.top = r.top + 'px';
      };
      const onMove = (e) => {
        if (!dragging) return;
        win.style.left = Math.max(4, Math.min(window.innerWidth - 100, e.clientX - offX)) + 'px';
        win.style.top = Math.max(4, Math.min(window.innerHeight - 60, e.clientY - offY)) + 'px';
      };
      const onUp = () => { dragging = false; };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);

      win.querySelector('#hist-btn-close').onclick = () => this.closeWindow();
      win.querySelector('#hist-btn-min').onclick = () => this.minimizeWindow();
      win.querySelector('#hist-btn-max').onclick = () => this.toggleMaximizeWindow();

      win.querySelectorAll('.hist-filter-btn').forEach(btn => {
        btn.onclick = () => {
          this.activeFilter = btn.dataset.filter;
          win.querySelectorAll('.hist-filter-btn').forEach(b => {
            const active = b.dataset.filter === this.activeFilter;
            b.style.borderColor = active ? 'var(--blender-orange,#EA7600)' : 'var(--blender-border-light,#334155)';
            b.style.background = active ? 'rgba(234,118,0,0.18)' : 'var(--blender-dark-800,#1e2430)';
            b.style.color = active ? 'var(--blender-orange,#EA7600)' : 'var(--text-secondary,#94a3b8)';
            b.style.fontWeight = active ? '700' : '400';
          });
          this.renderList();
        };
      });
    }

    minimizeWindow() {
      const win = document.getElementById('floating-change-history-window');
      if (win) win.style.display = 'none';
      this.isMinimized = true;
      let pill = document.getElementById('floating-history-minimized-pill');
      if (!pill) {
        pill = document.createElement('button');
        pill.id = 'floating-history-minimized-pill';
        pill.style.cssText = 'position:fixed;bottom:18px;right:18px;z-index:99980;background:#1e2430;border:1px solid #EA7600;color:#ffaa55;padding:7px 14px;border-radius:20px;font-size:11.5px;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,0.7);display:flex;align-items:center;gap:6px';
        pill.innerHTML = `${HIST_ICON_SVG} Historial de Cambios`;
        pill.onclick = () => this.openWindow();
        document.body.appendChild(pill);
      }
    }

    toggleMaximizeWindow() {
      const win = document.getElementById('floating-change-history-window');
      if (!win) return;
      if (!this.isMaximized) {
        const r = win.getBoundingClientRect();
        this._savedRect = { left: r.left, top: r.top, width: r.width, height: r.height };
        win.style.left = '36px';
        win.style.top = '52px';
        win.style.right = 'auto';
        win.style.width = 'calc(100vw - 72px)';
        win.style.height = 'calc(100vh - 96px)';
        this.isMaximized = true;
      } else {
        if (this._savedRect) {
          win.style.left = this._savedRect.left + 'px';
          win.style.top = this._savedRect.top + 'px';
          win.style.width = this._savedRect.width + 'px';
          win.style.height = this._savedRect.height + 'px';
        }
        this.isMaximized = false;
      }
    }

    closeWindow() {
      this.isOpen = false;
      this.isMinimized = false;
      const win = document.getElementById('floating-change-history-window');
      if (win) win.style.display = 'none';
      document.getElementById('floating-history-minimized-pill')?.remove();
    }

    _applyRestoreEntry(entry) {
      if (!entry || entry.restored) return;
      const eng = window.app?.engine;
      if (!eng) return;

      window.app?.saveStateForUndo?.();

      const d = entry.restoreDelta;
      if (d && d.kind === 'node-delete' && d.node) {
        // Restore ONLY that single deleted node + its links whose other endpoint still exists!
        const restoredNode = safeClone(d.node);
        restoredNode.macTable = new Map();
        restoredNode.arpTable = new Map();
        if (restoredNode.interfaces) {
          Object.values(restoredNode.interfaces).forEach(ifc => { if (ifc) ifc.connectedTo = null; });
        }
        eng.nodes.set(restoredNode.id, restoredNode);
        if (Array.isArray(d.links)) {
          d.links.forEach(l => {
            if (eng.nodes.has(l.srcNodeId) && eng.nodes.has(l.dstNodeId)) {
              eng.connectPorts(l.srcNodeId, l.srcPort, l.dstNodeId, l.dstPort, l.cableType, l.waypoints || []);
            }
          });
        }
        eng.runDiagnostics?.();
        window.app.updateOutlinerUI?.();
        window.app.updateSceneStats?.();
        window.app.updateDiagnosticsUI?.();
        window.app.canvasRenderer?.render?.();
        window.app?._showToast?.(`Elemento «${restoredNode.name}» restaurado sin alterar el resto del proyecto.`, 'success');
      } else if (d && d.kind === 'link-delete' && d.link) {
        const l = d.link;
        if (eng.nodes.has(l.srcNodeId) && eng.nodes.has(l.dstNodeId)) {
          eng.connectPorts(l.srcNodeId, l.srcPort, l.dstNodeId, l.dstPort, l.cableType, l.waypoints || []);
          window.app?._showToast?.('Conexión restaurada.', 'success');
        } else {
          window.app?._showToast?.('Uno de los equipos de esa conexión ya no existe.', 'warning');
          return;
        }
      } else if (d && d.kind === 'text-delete' && d.item && window.canvasTextAndTables) {
        window.canvasTextAndTables.texts.push(safeClone(d.item));
        window.canvasTextAndTables.render();
        window.app?._showToast?.('Cuadro de texto restaurado.', 'success');
      } else if (d && d.kind === 'table-delete' && d.item && window.canvasTextAndTables) {
        window.canvasTextAndTables.tables.push(safeClone(d.item));
        window.canvasTextAndTables.render();
        window.app?._showToast?.('Tabla restaurada.', 'success');
      } else if (entry.snapshot) {
        window.collaborationEngine?.applyRemoteTopologySilently?.(entry.snapshot);
        window.app?._showToast?.('Estado restaurado desde el historial.', 'success');
      }

      // Remove Restore button from this entry once restored!
      entry.restored = true;
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
      this.record(`Restauró: ${entry.action}`, entry.category || 'general', false);
      this.renderList();
    }

    renderList() {
      const listEl = document.getElementById('hist-entries-list');
      const countEl = document.getElementById('hist-count-label');
      const scopeEl = document.getElementById('hist-scope-badge');
      if (!listEl) return;

      const ce = window.collaborationEngine;
      const cm = window.classroomManager;
      const u = window.authManager?.getCurrentUser();
      const myUser = (u?.username || '').toLowerCase();
      const canRestore = !window.app?.canvasRenderer?.isReadOnly &&
        !window.app?.canvasRenderer?.isLockedByBroadcast &&
        (!ce?.activeCollabRoom || (ce.activeRoomMeta && (ce.activeRoomMeta.owner || '').toLowerCase() === myUser));

      if (scopeEl) {
        if (cm?.isObservingStudent) scopeEl.textContent = `Supervisando: ${cm.observedLabel || 'Alumno'}`;
        else if (ce?.activeCollabRoom) scopeEl.textContent = `Nube: ${ce.activeRoomMeta?.name || ce.activeCollabRoom}`;
        else if (ce?.activeGroupId) scopeEl.textContent = `Grupo: ${ce.activeGroupName || 'Equipo'}`;
        else scopeEl.textContent = 'Sesión Local';
      }

      const filtered = this.activeFilter === 'all'
        ? this.entries
        : this.entries.filter(e => e.category === this.activeFilter);

      if (countEl) countEl.textContent = `${filtered.length} cambios`;

      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div style="text-align:center;padding:32px 16px;color:#64748b;font-size:12px">
            No hay cambios registrados en esta categoría todavía.<br>Cada equipo, cable, configuración o texto aparecerá aquí.
          </div>
        `;
        return;
      }

      listEl.innerHTML = filtered.map(e => {
        const isMe = myUser && (e.actorUser || '').toLowerCase() === myUser;
        const timeStr = new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const hasRestorablePayload = Boolean(e.restoreDelta || e.snapshot);
        return `
          <div style="background:var(--blender-dark-850,#1c212c);border:1px solid var(--blender-border-dark,#2b3446);border-left:3px solid ${isMe ? 'var(--blender-orange,#EA7600)' : '#0284c7'};border-radius:6px;padding:8px 10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--text-secondary,#94a3b8);margin-bottom:3px">
                <strong style="color:${isMe ? 'var(--blender-orange,#EA7600)' : '#0284c7'}">${isMe ? 'Tú' : this._esc(e.actorName || e.actorUser)}</strong>
                <span>•</span>
                <span>${timeStr}</span>
              </div>
              <div style="font-size:12px;color:var(--text-primary,#f1f5f9);word-break:break-word">${this._esc(e.action)}</div>
            </div>
            ${e.restored ? `<span style="font-size:10px;color:#16a34a;padding:2px 6px;border-radius:4px;background:rgba(34,197,94,0.14);font-weight:700;white-space:nowrap">Restaurado</span>` :
            (canRestore && hasRestorablePayload ? `
                <button class="btn-restore-history" data-entry-id="${this._esc(e.id)}" title="Restaurar este elemento" style="background:var(--blender-dark-700,#1e293b);border:1px solid var(--blender-border-light,#38bdf8);color:var(--text-primary,#7dd3fc);font-size:10px;font-weight:600;padding:3px 7px;border-radius:4px;cursor:pointer;white-space:nowrap">↩ Restaurar</button>
              ` : '')}
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('.btn-restore-history').forEach(btn => {
        btn.onclick = () => {
          const entry = this.entries.find(it => it.id === btn.dataset.entryId);
          if (entry) this._applyRestoreEntry(entry);
        };
      });
    }
  }

  window.changeHistoryManager = new ChangeHistoryManager();
})(window);
