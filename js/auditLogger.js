/**
 * ============================================================================
 * JASPE NETWORK SUITE — REAL SESSION AUDIT LOGGER
 * Scoped per active user session | Zero invented history
 * ============================================================================
 */
(function (window) {
  'use strict';

  class AuditLogger {
    constructor() {
      this.memoryLogs = [];
    }

    _getStorageKey() {
      const u = window.authManager && window.authManager.getCurrentUser();
      if (!u || u.isGuest) return null;
      return 'jaspe_audit_logs_' + (u.username || 'session');
    }

    getLogs() {
      const key = this._getStorageKey();
      if (!key) return this.memoryLogs;
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

    log(category, action) {
      const u = (window.authManager && window.authManager.getCurrentUser()) || { username: 'invitado' };
      const entry = {
        id: 'aud-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        user: u.fullName || u.username || 'Usuario',
        username: u.username || 'invitado',
        category: category || 'Sistema',
        action: action || '',
        timestamp: new Date().toISOString()
      };

      const key = this._getStorageKey();
      if (!key) {
        this.memoryLogs.unshift(entry);
        if (this.memoryLogs.length > 100) this.memoryLogs.length = 100;
        return;
      }

      try {
        const list = this.getLogs();
        list.unshift(entry);
        if (list.length > 100) list.length = 100;
        localStorage.setItem(key, JSON.stringify(list));
      } catch (e) {}
    }

    clear() {
      const key = this._getStorageKey();
      this.memoryLogs = [];
      if (key) {
        try { localStorage.removeItem(key); } catch (e) {}
      }
    }

    showModal() {
      let modal = document.getElementById('modal-audit-history');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-audit-history';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      const logs = this.getLogs();
      const rowsHtml = logs.length > 0 ? logs.map(item => `
        <div class="audit-entry-row">
          <div>
            <span class="audit-entry-user">[${this._esc(item.category)}] ${this._esc(item.user)}:</span>
            <span class="audit-entry-action">${this._esc(item.action)}</span>
          </div>
          <span class="audit-entry-time">${new Date(item.timestamp).toLocaleTimeString()}</span>
        </div>
      `).join('') : `
        <div style="text-align:center;padding:28px;color:#888888;font-size:12px">
          No hay eventos registrados en el historial de esta sesión todavía.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:620px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Historial de Auditoría y Eventos de Sesión</h3>
            <button class="suite-modal-close" id="btn-close-audit-modal">×</button>
          </div>
          <div class="suite-modal-body" style="max-height:65vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
            ${rowsHtml}
          </div>
          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-clear-audit-logs" style="border-color:#ef4444;color:#f87171">Limpiar Historial</button>
            <button class="hub-btn-open-proj" id="btn-close-audit-footer">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-audit-modal').onclick = close;
      modal.querySelector('#btn-close-audit-footer').onclick = close;
      modal.querySelector('#btn-clear-audit-logs').onclick = () => {
        this.clear();
        this.showModal();
      };
    }

    _esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
  }

  window.AuditLogger = AuditLogger;
  window.auditLogger = new AuditLogger();
})(window);
