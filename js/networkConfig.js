/**
 * ============================================================================
 * JASPE NETWORK SUITE — DUAL-MODE SERVER & OAUTH CONFIGURATION
 * Handles automatic routing between:
 *  - Red Local LAN: UDP-discovered Master PC server (http://<master-ip>:8080)
 *  - Modo Online: Hosted cloud server (Render) or current HTTP origin
 * ============================================================================
 */
(function (window) {
  'use strict';

  const CONFIG = {
    // Public free cloud server URL (Render Free Web Service - $0/month)
    ONLINE_SERVER_URL: 'https://jaspe-network-suite.onrender.com',
    // Official Google Cloud OAuth 2.0 Web Client ID
    DEFAULT_GOOGLE_CLIENT_ID: '362686070448-6uhnulub0tn70dnb773bg511t3j0amd5.apps.googleusercontent.com',
    // Discovered LAN Master server URL (auto-populated via UDP broadcast in Electron)
    LAN_SERVER_URL: ''
  };

  function getOnlineBaseUrl() {
    const savedOverride = (localStorage.getItem('jaspe_online_server_url') || '').trim();
    if (savedOverride) return savedOverride.replace(/\/+$/, '');
    if (CONFIG.ONLINE_SERVER_URL) return CONFIG.ONLINE_SERVER_URL.replace(/\/+$/, '');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
    return 'http://localhost:8080';
  }

  function getLanBaseUrl() {
    if (CONFIG.LAN_SERVER_URL) return CONFIG.LAN_SERVER_URL.replace(/\/+$/, '');
    const savedLan = (localStorage.getItem('jaspe_discovered_lan_url') || '').trim();
    if (savedLan) return savedLan.replace(/\/+$/, '');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
    return 'http://localhost:8080';
  }

  function getApiBase(forceLan = null) {
    const u = window.authManager && window.authManager.getCurrentUser();
    const useLan = forceLan !== null ? Boolean(forceLan) : Boolean(u && u.isLanMode);
    return useLan ? getLanBaseUrl() : getOnlineBaseUrl();
  }

  function getWsUrl(forceLan = null) {
    const base = getApiBase(forceLan);
    if (base.startsWith('https://')) return 'wss://' + base.slice(8) + '/ws';
    if (base.startsWith('http://')) return 'ws://' + base.slice(7) + '/ws';
    return 'ws://localhost:8080/ws';
  }

  async function ensureLanServerConnection() {
    // 1. If opened directly in browser via http://<master-ip>:8080, origin is already the LAN server
    if ((window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
        !window.location.hostname.includes('onrender.com') &&
        !window.location.hostname.includes('tauri.localhost')) {
      CONFIG.LAN_SERVER_URL = window.location.origin;
      return CONFIG.LAN_SERVER_URL;
    }

    // 2. If running in Electron desktop app, discover Master server via UDP broadcast
    if (window.electronAPI && typeof window.electronAPI.discoverLanServer === 'function') {
      try {
        const res = await window.electronAPI.discoverLanServer();
        if (res && res.found && res.url) {
          CONFIG.LAN_SERVER_URL = res.url;
          try { localStorage.setItem('jaspe_discovered_lan_url', res.url); } catch (e) {}
          return res.url;
        }
        // No Master responded on the LAN yet -> ensure embedded server starts locally on port 8080
        if (typeof window.electronAPI.ensureMasterServer === 'function') {
          const started = await window.electronAPI.ensureMasterServer();
          if (started && started.success) {
            CONFIG.LAN_SERVER_URL = started.localUrl || 'http://localhost:8080';
            return CONFIG.LAN_SERVER_URL;
          }
        }
      } catch (e) {}
    }

    return getLanBaseUrl();
  }

  window.JASPE_NET_CONFIG = {
    CONFIG,
    getOnlineBaseUrl,
    getLanBaseUrl,
    getApiBase,
    getWsUrl,
    ensureLanServerConnection
  };
})(window);
