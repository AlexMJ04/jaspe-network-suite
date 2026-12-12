/**
 * ============================================================================
 * JASPE NETWORK SUITE — REAL-TIME COLLABORATION & MULTI-STATION SYNC ENGINE
 * WebSocket + HTTP + BroadcastChannel Real-Time Transport
 *  - Online Particular / Online Student: Real Friends (@username), Shared Rooms & Permissions
 *  - LAN & Online Classrooms: Live Student Station Telemetry, Group Sync & Mandatory Teacher Broadcast
 * Zero Mock / Zero Invented Contacts or Workstations
 * ============================================================================
 */

(function (window) {
  'use strict';

  class CollaborationEngine {
    constructor() {
      this.currentRoomId = 'SALA-' + Math.floor(1000 + Math.random() * 9000);
      this.activeCollabRoom = null;
      this.activeRoomMeta = null;
      this.activeRoomPeers = [];
      this.activeGroupId = null;
      this.activeGroupName = null;

      this.defaultPermissions = {
        canMoveNodes: true,
        canAddNodes: true,
        canConnectCables: true
      };
      this.enforcedRoomPermissions = null; // Non-null when guest inside someone else's room

      this.lanStations = [];
      this.lanGroups = [];
      this.lanGrades = {};
      this.lanMaster = { claimed: false, masterStationId: null };
      this.onlineUsers = [];

      this.isBroadcastingClass = false;
      this._studentSavedTopologyBeforeBroadcast = null;
      this._suppressOutboundSync = false;
      this._syncDebounceTimer = null;

      this.ws = null;
      this._reconnectTimer = null;
      this.bc = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('jaspe_realtime_bus_v3') : null;

      this.init();
    }

    init() {
      this._initBroadcastChannel();
      this._connectWebSocket();

      // Keep-alive ping every 5 minutes so active sessions stay awake on Render
      if (!this._keepAliveTimer) {
        this._keepAliveTimer = setInterval(() => {
          const base = (window.authManager?.getApiBase?.() || '').replace(/\/+$/, '');
          fetch(base + '/api/ping').catch(() => {});
        }, 5 * 60 * 1000);
      }

      if (window.authManager) {
        window.authManager.on('login', () => {
          this.reconnectForCurrentMode();
          this.updateTeacherBroadcastButtonState();
        });
        window.authManager.on('logout', () => {
          if (this.isBroadcastingClass) this.stopTeacherBroadcast();
          this.resetSessionRooms();
          this.reconnectForCurrentMode();
          this.updateTeacherBroadcastButtonState();
        });
        window.authManager.on('profileUpdate', () => {
          this.sendHello();
          this.updateTeacherBroadcastButtonState();
        });
      }

      // Check URL ?room=SALA-XXXX auto-join for online users
      setTimeout(() => {
        try {
          const params = new URLSearchParams(window.location.search);
          const roomParam = params.get('room');
          const u = window.authManager?.getCurrentUser();
          if (roomParam && u && !u.isGuest && !u.isLanMode && u.role !== 'docente') {
            this.joinOnlineRoom(roomParam.trim().toUpperCase());
          }
        } catch (e) { }
      }, 600);
    }

    getApiBase() {
      if (window.JASPE_NET_CONFIG) {
        return window.JASPE_NET_CONFIG.getApiBase();
      }
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        return window.location.origin;
      }
      return 'http://localhost:8080';
    }

    getWsUrl(forceLan = null) {
      const effectiveForce = forceLan !== null ? forceLan : (typeof this._forceLan === 'boolean' ? this._forceLan : null);
      if (window.JASPE_NET_CONFIG) {
        return window.JASPE_NET_CONFIG.getWsUrl(effectiveForce);
      }
      if (window.location.protocol === 'https:') {
        return 'wss://' + window.location.host + '/ws';
      }
      if (window.location.protocol === 'http:') {
        return 'ws://' + window.location.host + '/ws';
      }
      return 'ws://localhost:8080/ws';
    }

    reconnectForCurrentMode(forceLan = null) {
      this._forceLan = forceLan !== null ? Boolean(forceLan) : null;
      const targetWsUrl = this.getWsUrl(this._forceLan);
      if (this.ws && this._connectedWsUrl === targetWsUrl && this.ws.readyState === WebSocket.OPEN) {
        this.sendHello();
        return;
      }
      if (this.ws) {
        try { this.ws.close(); } catch (e) { }
        this.ws = null;
      }
      this._connectWebSocket(this._forceLan);
    }

    /* ------------------------------------------------------------------------
       1. WEBSOCKET & BROADCAST-CHANNEL TRANSPORT
       ------------------------------------------------------------------------ */
    _connectWebSocket(forceLan = null) {
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        return;
      }
      try {
        const wsUrl = this.getWsUrl(forceLan);
        this._connectedWsUrl = wsUrl;
        const ws = new WebSocket(wsUrl);
        this.ws = ws;

        ws.onopen = () => {
          if (this._reconnectTimer) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
          }
          if (this._keepaliveTimer) clearInterval(this._keepaliveTimer);
          this._keepaliveTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try { this.ws.send(JSON.stringify({ type: 'PING', ts: Date.now() })); } catch (e) { }
            }
          }, 20000);

          this.sendHello();

          // Auto-rejoin active collaboration room / workgroup after any reconnect
          if (this.activeCollabRoom) {
            const u = window.authManager?.getCurrentUser();
            try {
              ws.send(JSON.stringify({
                type: 'JOIN_COLLAB_ROOM',
                roomId: this.activeCollabRoom,
                username: u?.username || 'guest',
                fullName: u?.fullName || 'Usuario'
              }));
            } catch (e) { }
          }

          // Auto-resume active Teacher Live Broadcast after any reconnect
          if (this.isBroadcastingClass) {
            try {
              ws.send(JSON.stringify({
                type: 'TEACHER_BROADCAST_START',
                topology: this.serializeCurrentTopology()
              }));
              this._lastTeacherUiHash = '';
            } catch (e) { }
          }

          // Auto-resubscribe teacher supervision target after any reconnect
          if (window.classroomManager?.isObservingStudent && window.classroomManager?.observedTargetKey) {
            try {
              ws.send(JSON.stringify({
                type: 'REQUEST_SUPERVISE_TARGET',
                targetKey: window.classroomManager.observedTargetKey
              }));
            } catch (e) { }
          }
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg && msg.type === 'PONG') return;
            this._handleIncomingMessage(msg);
          } catch (e) { }
        };

        ws.onclose = () => {
          if (this._keepaliveTimer) {
            clearInterval(this._keepaliveTimer);
            this._keepaliveTimer = null;
          }
          this.ws = null;
          this._scheduleReconnect();
        };

        ws.onerror = () => {
          try { ws.close(); } catch (e) { }
        };
      } catch (e) {
        this._scheduleReconnect();
      }
    }

    _scheduleReconnect() {
      if (this._reconnectTimer) return;
      this._reconnectTimer = setTimeout(() => {
        this._reconnectTimer = null;
        this._connectWebSocket();
      }, 1500);
    }

    _initBroadcastChannel() {
      if (!this.bc) return;
      this.bc.onmessage = (ev) => {
        // Strictly restrict BroadcastChannel to offline file:// mode so separate HTTP/HTTPS tabs never bleed
        if (window.location.protocol !== 'file:') return;
        if (this.ws && this.ws.readyState === WebSocket.OPEN) return;
        if (ev.data && typeof ev.data === 'object') {
          this._handleIncomingMessage(ev.data);
        }
      };
    }

    sendRaw(obj) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify(obj));
          return true;
        } catch (e) { }
      }
      if (this.bc && window.location.protocol === 'file:') {
        try { this.bc.postMessage(obj); } catch (e) { }
      }
      return false;
    }

    serializeCurrentTopology() {
      if (!window.app || !window.app.engine) return null;
      try {
        if (typeof ExportImportManager !== 'undefined' && ExportImportManager.exportToJSON) {
          return ExportImportManager.exportToJSON(window.app.engine);
        }
        return JSON.stringify({
          version: '2026.1',
          nodes: Array.from(window.app.engine.nodes.values()),
          links: window.app.engine.links
        });
      } catch (e) {
        return null;
      }
    }

    applyRemoteTopologySilently(topologyData) {
      if (!topologyData || !window.app || !window.app.engine) return;
      this._suppressOutboundSync = true;
      try {
        const jsonStr = typeof topologyData === 'string' ? topologyData : JSON.stringify(topologyData);
        const prevSelId = window.app.selectedNode?.id || null;
        if (typeof ExportImportManager !== 'undefined' && ExportImportManager.importFromJSON) {
          ExportImportManager.importFromJSON(window.app.engine, jsonStr);
        }
        if (prevSelId) {
          window.app.selectedNode = window.app.engine.nodes.get(prevSelId) || null;
          window.app.updatePropertiesUI?.(window.app.selectedNode);
        }
        window.app.updateOutlinerUI?.();
        window.app.updateSceneStats?.();
        window.app.updateDiagnosticsUI?.();
        window.app.canvasRenderer?.render();
        if (window.app.physicalRenderer) window.app.physicalRenderer.render();
      } catch (e) {
        console.warn('[CollabEngine] Error applying remote topology:', e);
      } finally {
        setTimeout(() => { this._suppressOutboundSync = false; }, 60);
      }
    }

    sendHello() {
      const u = window.authManager?.getCurrentUser();
      const stationId = window.authManager?.getStationId() || 'ST-LOCAL';
      const isMaster = Boolean(u?.isLanMode && (u?.isMasterStation || window.authManager?.isThisStationPermanentMaster()));

      this.sendRaw({
        type: 'HELLO',
        stationId,
        username: u ? u.username : '',
        fullName: u ? u.fullName : '',
        role: u ? u.role : '',
        isLanMode: Boolean(u && u.isLanMode),
        isGuest: Boolean(!u || u.isGuest),
        isMasterStation: isMaster,
        activeCollabRoom: this.activeCollabRoom,
        activeGroupId: this.activeGroupId,
        supervisingTarget: window.classroomManager?.observedTargetKey || null,
        topology: (u && !u.isGuest) ? this.serializeCurrentTopology() : null
      });
    }

    /* ------------------------------------------------------------------------
       2. OUTBOUND REAL-TIME TOPOLOGY STREAMING
       ------------------------------------------------------------------------ */
    pushLocalTopologyChange(immediate = false) {
      if (this._suppressOutboundSync) return;
      // Never push changes if user is in Read-Only supervision or locked by teacher broadcast
      if (window.app?.canvasRenderer?.isReadOnly || window.app?.canvasRenderer?.isLockedByBroadcast) return;

      // Auto-save active personal project (Cloud or Local) seamlessly on any edit
      window.homeHub?.scheduleAutoSave?.();

      const u = window.authManager?.getCurrentUser();
      if (!u || u.isGuest) return;

      const transmit = () => {
        const topo = this.serializeCurrentTopology();
        if (!topo) return;

        // 1. Teacher broadcasting mandatory live class
        if (this.isBroadcastingClass) {
          this.sendRaw({
            type: 'TEACHER_BROADCAST_UPDATE',
            topology: topo
          });
        }

        // 2. Active Online Collaborative Room
        if (this.activeCollabRoom) {
          this.sendRaw({
            type: 'ROOM_TOPOLOGY_UPDATE',
            roomId: this.activeCollabRoom,
            topology: topo
          });
        }

        // 2b. Report live student activity summary for Teacher Supervision banner
        if (u.role === 'estudiante' && window.app?.engine) {
          const nCount = window.app.engine.nodes.size;
          const lCount = window.app.engine.links.length;
          this.sendRaw({
            type: 'STUDENT_ACTIVITY_LOG',
            action: `Editando topología (${nCount} equipos, ${lCount} enlaces)`
          });
        }

        // 3. Active Student Work Group (LAN or Online Classroom)
        if (this.activeGroupId) {
          this.sendRaw({
            type: 'GROUP_TOPOLOGY_UPDATE',
            groupId: this.activeGroupId,
            topology: topo
          });
        }

        // 4. Individual Student live station stream (so Teacher can supervise blank projects in real time!)
        if (!u.isMasterStation && u.role !== 'docente') {
          this.sendRaw({
            type: 'STATION_TOPOLOGY_UPDATE',
            topology: topo
          });
        }
      };

      if (immediate) {
        if (this._syncDebounceTimer) clearTimeout(this._syncDebounceTimer);
        transmit();
      } else {
        if (this._syncDebounceTimer) clearTimeout(this._syncDebounceTimer);
        this._syncDebounceTimer = setTimeout(transmit, 90);
      }
    }

    /* ------------------------------------------------------------------------
       3. INBOUND REAL-TIME MESSAGE ROUTER
       ------------------------------------------------------------------------ */
    _handleIncomingMessage(msg) {
      if (!msg || !msg.type) return;

      switch (msg.type) {
        case 'WELCOME_STATE': {
          this.lanMaster = msg.lanMaster || this.lanMaster;
          this.lanStations = msg.lanStations || [];
          this.lanGroups = msg.lanGroups || [];
          this.lanGrades = msg.lanGrades || {};
          this.onlineUsers = msg.onlineUsers || [];
          window.classroomManager?.onRealtimeLanUpdate?.(this);
          break;
        }

        case 'LAN_MASTER_CLAIMED': {
          this.lanMaster = msg.lanMaster || { claimed: true };
          try { localStorage.setItem('jaspe_lan_master_claimed', 'true'); } catch (e) { }
          window.dispatchEvent(new CustomEvent('jaspe-lan-master-claimed-remote', { detail: this.lanMaster }));
          break;
        }

        case 'LAN_STATIONS_UPDATED': {
          this.lanStations = msg.stations || [];
          this.lanGroups = msg.lanGroups || [];
          this.lanGrades = msg.lanGrades || {};
          if (msg.lanMaster) this.lanMaster = msg.lanMaster;
          window.classroomManager?.onRealtimeLanUpdate?.(this);
          break;
        }

        case 'REQUEST_STUDENT_FRESH_SNAPSHOT': {
          this.pushLocalTopologyChange(true);
          break;
        }

        case 'STUDENT_ACTIVITY_LIVE': {
          window.classroomManager?.onStudentActivityReceived?.(msg.action, msg.fullName || msg.username);
          break;
        }

        case 'PRESENCE_UPDATED': {
          this.onlineUsers = msg.onlineUsers || [];
          const modal = document.getElementById('modal-collaboration-suite');
          if (modal && modal.style.display === 'flex') {
            this.refreshModalContactsOnly();
          }
          break;
        }

        case 'SUPERVISE_INITIAL_TOPOLOGY':
        case 'STUDENT_TOPOLOGY_LIVE': {
          window.classroomManager?.onSupervisedTopologyReceived?.(msg.topology);
          break;
        }

        case 'GROUP_TOPOLOGY_LIVE': {
          if (window.classroomManager?.isObservingStudent && window.classroomManager?.observedTargetKey === msg.groupId) {
            window.classroomManager.onSupervisedTopologyReceived(msg.topology);
          } else if (this.activeGroupId === msg.groupId) {
            this.applyRemoteTopologySilently(msg.topology);
          }
          break;
        }

        case 'WORK_GROUP_ASSIGNED': {
          if (msg.group) {
            this.enterWorkGroupSpace(msg.group, false);
            this.showToast(`👥 El docente te asignó al grupo «${msg.group.name}». Espacio sincronizado activado.`, 'success');
          }
          break;
        }

        case 'WORK_GROUP_DISSOLVED': {
          if (this.activeGroupId === msg.groupId) {
            this.leaveWorkGroupSpace();
            this.showToast('El grupo de trabajo fue disuelto por el docente.', 'info');
          }
          break;
        }

        case 'STUDENT_REMOVED_FROM_CLASS': {
          if (this.activeGroupId) this.leaveWorkGroupSpace();
          this.showToast('Has sido retirado del aula por el docente.', 'warning');
          break;
        }

        case 'GRADE_UPDATED': {
          if (msg.grade !== null && msg.grade !== undefined) {
            this.showToast(`📝 Nueva calificación recibida: ${msg.grade}/20`, 'success');
          }
          break;
        }

        case 'CLASSROOMS_UPDATED': {
          window.classroomManager?.refreshOpenModals?.();
          break;
        }

        // MANDATORY TEACHER LIVE CLASS BROADCAST
        case 'TEACHER_BROADCAST_ACTIVE': {
          this._applyMandatoryTeacherBroadcast(msg);
          break;
        }

        case 'TEACHER_BROADCAST_STOPPED': {
          this._releaseMandatoryTeacherBroadcast();
          break;
        }

        case 'TEACHER_BROADCAST_STATUS': {
          if (msg.active === false && this.isReceivingTeacherBroadcast) {
            this._releaseMandatoryTeacherBroadcast();
          }
          break;
        }

        case 'TEACHER_CURSOR_AND_DRAG_LIVE': {
          this._applyTeacherCursorAndDragLive(msg);
          break;
        }

        case 'TEACHER_UI_STATE_LIVE': {
          this._applyTeacherUiStateLive(msg);
          break;
        }

        case 'REQUEST_TEACHER_UI_REFRESH': {
          if (this.isBroadcastingClass) {
            this.pushLocalTopologyChange(true);
            this._pushTeacherUiDiffIfChanged(true);
            if (this._teacherVideoStream) {
              this.sendRaw({ type: 'WEBRTC_SCREEN_ANNOUNCE' });
            }
          }
          break;
        }

        case 'WEBRTC_SCREEN_AVAILABLE': {
          if (this.isReceivingTeacherBroadcast) {
            this._studentRequestTeacherVideo(msg.teacherSocketId, msg.teacherUser);
          }
          break;
        }

        case 'WEBRTC_SCREEN_STOPPED': {
          this._stopStudentVideoReceiver();
          break;
        }

        case 'WEBRTC_STUDENT_READY': {
          if (this.isBroadcastingClass && this._teacherVideoStream && msg.studentSocketId) {
            this._teacherCreatePeerForStudent(msg.studentSocketId);
          }
          break;
        }

        case 'WEBRTC_OFFER': {
          if (this.isReceivingTeacherBroadcast && msg.sdp && msg.fromSocketId) {
            this._studentHandleWebRtcOffer(msg.fromSocketId, msg.sdp);
          }
          break;
        }

        case 'WEBRTC_ANSWER': {
          if (this.isBroadcastingClass && msg.sdp && msg.fromSocketId) {
            this._teacherHandleWebRtcAnswer(msg.fromSocketId, msg.sdp);
          }
          break;
        }

        case 'WEBRTC_ICE': {
          if (msg.candidate && msg.fromSocketId) {
            this._handleWebRtcIce(msg.fromSocketId, msg.candidate);
          }
          break;
        }

        case 'HISTORY_ENTRY_LIVE': {
          if (msg.entry) {
            window.changeHistoryManager?.onRemoteHistoryEntry?.(msg.entry);
          }
          break;
        }

        // ONLINE P2P COLLABORATIVE ROOMS
        case 'COLLAB_ROOM_JOINED': {
          this.activeCollabRoom = msg.room.id;
          this.activeRoomMeta = msg.room;
          this.activeRoomPeers = msg.peers || [];
          const u = window.authManager?.getCurrentUser();
          const myKey = (u?.username || '').toLowerCase();
          const isOwner = Boolean(myKey && (msg.room.owner || '').toLowerCase() === myKey);
          const myPerms = msg.room.memberPermissions?.[myKey] || msg.room.permissions || this.defaultPermissions;
          this.enforcedRoomPermissions = isOwner ? null : myPerms;
          if (window.changeHistoryManager && Array.isArray(msg.room.history)) {
            window.changeHistoryManager.entries = msg.room.history.slice();
            if (window.changeHistoryManager.isOpen) window.changeHistoryManager.renderList();
          }

          const localNodesCount = window.app?.engine?.nodes?.size || 0;
          if (msg.room.topology && (!isOwner || localNodesCount === 0)) {
            this.applyRemoteTopologySilently(msg.room.topology);
            setTimeout(() => window.app?.canvasRenderer?.zoomFit?.(), 80);
          } else if (isOwner && localNodesCount > 0) {
            this.pushLocalTopologyChange(true);
          }
          this._renderActiveRoomBanner();
          break;
        }

        case 'COLLAB_ROOM_PEERS_UPDATED': {
          if (this.activeCollabRoom === msg.roomId) {
            const prevCount = (this.activeRoomPeers || []).length;
            const newPeers = msg.peers || [];
            if (newPeers.length > prevCount) {
              const u = window.authManager?.getCurrentUser();
              if (u && this.activeRoomMeta && this.activeRoomMeta.owner === u.username && window.app?.engine?.nodes?.size > 0) {
                this.pushLocalTopologyChange(true);
              }
            }
            this.activeRoomMeta = msg.room || this.activeRoomMeta;
            this.activeRoomPeers = msg.peers || [];
            this._renderActiveRoomBanner();
          }
          break;
        }

        case 'ROOM_TOPOLOGY_LIVE': {
          if (this.activeCollabRoom === msg.roomId) {
            const u = window.authManager?.getCurrentUser();
            if (msg.permissions && (!u || this.activeRoomMeta?.owner !== u.username)) {
              this.enforcedRoomPermissions = msg.permissions;
              window.app?.ciscoDeviceDialogManager?.syncAllWindowsReadOnlyState?.();
            }
            this.applyRemoteTopologySilently(msg.topology);
          }
          break;
        }

        case 'ROOM_PERMISSIONS_CHANGED': {
          if (this.activeCollabRoom === msg.roomId) {
            const u = window.authManager?.getCurrentUser();
            const myKey = (u?.username || '').toLowerCase();
            if (this.activeRoomMeta && msg.memberPermissions) {
              this.activeRoomMeta.memberPermissions = msg.memberPermissions;
            }
            const isOwner = Boolean(myKey && (this.activeRoomMeta?.owner || '').toLowerCase() === myKey);
            const targetKey = (msg.targetUsername || '').toLowerCase().replace(/^@/, '');
            if (!isOwner && (!targetKey || targetKey === myKey)) {
              this.enforcedRoomPermissions = msg.permissions;
              this._renderActiveRoomBanner();
              window.app?.ciscoDeviceDialogManager?.syncAllWindowsReadOnlyState?.();
              this.showToast('El dueño actualizó tus permisos en este proyecto en la nube.', 'info');
            }
          }
          break;
        }

        case 'COLLAB_INVITE_RECEIVED': {
          this._showIncomingInviteBanner(msg);
          break;
        }

        case 'FRIEND_ADDED': {
          this.showToast(`🤝 @${msg.fromUser} (${msg.fromName}) te agregó a sus contactos de colaboración.`, 'info');
          break;
        }
      }
    }

    /* ------------------------------------------------------------------------
       4. MANDATORY TEACHER LIVE CLASS BROADCAST (Teacher Push -> Student Lock)
       ------------------------------------------------------------------------ */
    toggleTeacherBroadcast() {
      if (this.isBroadcastingClass) {
        this.stopTeacherBroadcast();
      } else {
        this.startTeacherBroadcast();
      }
    }

    startTeacherBroadcast() {
      const u = window.authManager?.getCurrentUser();
      const isMaster = Boolean(u?.isLanMode && (u?.isMasterStation || window.authManager?.isThisStationPermanentMaster()));
      if (!u || (u.role !== 'docente' && !isMaster)) return;

      if (window.classroomManager?.isObservingStudent) {
        window.classroomManager.exitSupervisionCleanly();
      }

      this.isBroadcastingClass = true;
      this.updateTeacherBroadcastButtonState();

      // Switch teacher to canvas if they triggered broadcast from modal
      if (window.homeHub && document.body.classList.contains('in-hub')) {
        window.homeHub.hide();
      }

      const topo = this.serializeCurrentTopology();
      this.sendRaw({
        type: 'TEACHER_BROADCAST_START',
        topology: topo
      });
      this._startTeacherUiStreaming();
      this._renderTeacherVideoControlBar();

      this.showToast('📡 Transmitiendo tu pantalla en vivo a los estudiantes (puedes activar Video HD tipo Discord arriba).', 'success');
    }

    stopTeacherBroadcast() {
      if (!this.isBroadcastingClass) return;
      this.isBroadcastingClass = false;
      this._stopTeacherUiStreaming();
      this.stopTeacherHdVideoStream(true);
      document.getElementById('teacher-broadcast-video-bar')?.remove();
      this.updateTeacherBroadcastButtonState();
      this.sendRaw({ type: 'TEACHER_BROADCAST_STOP' });
      this.showToast('Transmisión de clase en vivo finalizada. Los estudiantes recuperaron sus lienzos.', 'info');
    }

    _collectScrolls(rootEl) {
      if (!rootEl) return [];
      const out = [];
      const all = [rootEl, ...rootEl.querySelectorAll('div, pre, section, main, textarea, ul')];
      for (let i = 0; i < all.length && out.length < 18; i++) {
        const el = all[i];
        if (el.scrollHeight > el.clientHeight + 4 || el.scrollWidth > el.clientWidth + 4) {
          if (el.scrollTop > 0 || el.scrollLeft > 0) {
            out.push([i, Math.round(el.scrollTop), Math.round(el.scrollLeft)]);
          }
        }
      }
      return out;
    }

    _applyScrolls(rootEl, scrolls) {
      if (!rootEl || !Array.isArray(scrolls) || scrolls.length === 0) return;
      const all = [rootEl, ...rootEl.querySelectorAll('div, pre, section, main, textarea, ul')];
      for (const item of scrolls) {
        const [idx, top, left] = item;
        const el = all[idx];
        if (el) {
          if (Math.abs(el.scrollTop - top) > 2) el.scrollTop = top;
          if (Math.abs(el.scrollLeft - left) > 2) el.scrollLeft = left;
        }
      }
    }

    _collectFields(rootEl) {
      if (!rootEl) return [];
      const out = [];
      const inputs = rootEl.querySelectorAll('input:not([type="file"]):not([type="password"]), select, textarea');
      for (let i = 0; i < inputs.length && out.length < 40; i++) {
        const el = inputs[i];
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        const key = el.dataset.field || el.id || String(i);
        if (el.type === 'checkbox' || el.type === 'radio') {
          out.push([key, el.checked ? '1' : '0', 'chk']);
        } else if (el.value !== '') {
          out.push([key, String(el.value).slice(0, 120), 'val']);
        }
      }
      return out;
    }

    _applyFields(rootEl, fields) {
      if (!rootEl || !Array.isArray(fields) || fields.length === 0) return;
      const inputs = rootEl.querySelectorAll('input:not([type="file"]):not([type="password"]), select, textarea');
      const byKey = new Map();
      inputs.forEach((el, i) => {
        if (el.dataset.field) byKey.set(el.dataset.field, el);
        if (el.id) byKey.set(el.id, el);
        byKey.set(String(i), el);
      });
      for (const [key, val, kind] of fields) {
        const el = byKey.get(key);
        if (!el) continue;
        if (kind === 'chk') {
          const b = val === '1';
          if (el.checked !== b) el.checked = b;
        } else if (el.value !== val) {
          el.value = val;
        }
      }
    }

    _detectDraggedWindow(e) {
      const target = e?.target;
      if (!target || !target.closest) return null;
      // Check Cisco Device Window first
      const devOv = target.closest('[id^="modal-device-"]');
      if (devOv && devOv.dataset.nodeId) {
        const box = devOv.querySelector('.cisco-modal-window, .modal-content, .device-modal-box') || devOv.firstElementChild;
        if (box) {
          const rect = box.getBoundingClientRect();
          return {
            kind: 'device',
            id: devOv.dataset.nodeId,
            nx: Number((rect.left / Math.max(1, window.innerWidth)).toFixed(4)),
            ny: Number((rect.top / Math.max(1, window.innerHeight)).toFixed(4)),
            nw: Number((rect.width / Math.max(1, window.innerWidth)).toFixed(4)),
            nh: Number((rect.height / Math.max(1, window.innerHeight)).toFixed(4))
          };
        }
      }
      // Check any open program modal / floating window
      const progEl = target.closest('.modal-overlay, #wireshark-floating-window, .floating-window');
      if (progEl && progEl.id && !progEl.classList.contains('hidden')) {
        const box = progEl.querySelector('.modal-content, .modal-box, .suite-modal-window, .floating-window-content') || progEl;
        const rect = box.getBoundingClientRect();
        return {
          kind: 'modal',
          id: progEl.id,
          nx: Number((rect.left / Math.max(1, window.innerWidth)).toFixed(4)),
          ny: Number((rect.top / Math.max(1, window.innerHeight)).toFixed(4)),
          nw: Number((rect.width / Math.max(1, window.innerWidth)).toFixed(4)),
          nh: Number((rect.height / Math.max(1, window.innerHeight)).toFixed(4))
        };
      }
      return null;
    }

    _captureTeacherUiSnapshot(cursorCoords = null, clickPulse = false) {
      const is3D = Boolean(document.getElementById('btn-dimension-3d')?.classList.contains('active'));
      const isPhysical = Boolean(document.getElementById('btn-view-physical')?.classList.contains('active'));
      const wifiRfOn = Boolean(window.app?.canvasRenderer?.wifiEngine?.enabled);

      // Canvas camera (zoom + pan relative to center so it adapts cleanly across resolutions)
      let camera = null;
      const cr = window.app?.canvasRenderer;
      if (cr && cr.canvas) {
        camera = {
          zoom: Number((cr.zoom || 1).toFixed(3)),
          relPanX: Math.round((cr.panX || 0) - (cr.canvas.width || 800) / 2),
          relPanY: Math.round((cr.panY || 0) - (cr.canvas.height || 600) / 2)
        };
      }

      // Active bottom dock category
      const activeDockBtn = document.querySelector('#pt-device-dock .dock-cat-btn.active, #pt-device-dock .category-tab.active, #pt-device-dock [data-category].active');
      const dockCategory = activeDockBtn ? (activeDockBtn.dataset.category || activeDockBtn.dataset.cat || activeDockBtn.id || activeDockBtn.innerText.trim()) : null;

      // Capture ALL real open Cisco Device Windows (Physical / Config / CLI / Desktop / Services / IoT) + scrolls + inputs
      const openDeviceWindows = [];
      const mgr = window.app?.ciscoDeviceDialogManager;
      if (mgr && mgr.windows && mgr.windows instanceof Map) {
        mgr.windows.forEach((winInst, nodeId) => {
          const ov = winInst?.overlay;
          if (!ov || ov.classList.contains('hidden') || window.getComputedStyle(ov).display === 'none') return;
          const box = ov.querySelector('.cisco-modal-window, .modal-content, .device-modal-box') || ov.firstElementChild;
          const rect = box ? box.getBoundingClientRect() : null;
          // Exact CLI elements in index.html: dialog-cli-screen, dialog-cli-prompt, dialog-cli-input
          const cliScreen = winInst.get ? winInst.get('dialog-cli-screen') : ov.querySelector('.cli-output');
          const cliPrompt = winInst.get ? winInst.get('dialog-cli-prompt') : ov.querySelector('.cli-prompt');
          const cliIn = winInst.get ? winInst.get('dialog-cli-input') : ov.querySelector('input[data-field="dialog-cli-input"]');

          // Desktop tab app container (CMD, IP Config, Browser, Email, etc.)
          const deskAppEl = winInst.get ? winInst.get('desktop-app-window-container') : null;
          const deskAppOpen = Boolean(deskAppEl && !deskAppEl.classList.contains('hidden') && window.getComputedStyle(deskAppEl).display !== 'none');

          // Active Config interface or subview table HTML
          const activeCfgNav = ov.querySelector('.cfg-nav-item.active');
          const activeCfgInterface = activeCfgNav?.dataset?.iface || activeCfgNav?.dataset?.port || null;
          const activeCfgPane = ov.querySelector('.cfg-subview:not(.hidden)');

          openDeviceWindows.push({
            nodeId,
            activeTab: winInst.activeTab || 'physical',
            activeCfgSubview: winInst.activeCfgSubview || 'settings',
            activeCfgInterface,
            zIndex: Number(ov.style.zIndex || 1000),
            rect: rect ? {
              nx: Number((rect.left / Math.max(1, window.innerWidth)).toFixed(4)),
              ny: Number((rect.top / Math.max(1, window.innerHeight)).toFixed(4)),
              nw: Number((rect.width / Math.max(1, window.innerWidth)).toFixed(4)),
              nh: Number((rect.height / Math.max(1, window.innerHeight)).toFixed(4))
            } : null,
            scrolls: this._collectScrolls(box || ov),
            fields: this._collectFields(box || ov),
            cliHtml: cliScreen ? cliScreen.innerHTML.slice(-7000) : '',
            cliPrompt: cliPrompt ? (cliPrompt.innerText || '') : '',
            cliInput: cliIn ? (cliIn.value || '') : '',
            deskAppOpen,
            deskAppHtml: (deskAppOpen && deskAppEl) ? deskAppEl.innerHTML.slice(-7000) : '',
            cfgPaneHtml: (winInst.activeTab === 'config' && activeCfgPane && ['static', 'rip', 'vlan', 'interface'].includes(winInst.activeCfgSubview))
              ? activeCfgPane.innerHTML.slice(-6000) : ''
          });
        });
      }

      // Capture ALL real open Program Modals & Floating Tool Windows + exact drag rect + scrolls + fields + dynamic body HTML
      const modalIds = [
        'modal-asistente-ia', 'modal-mcp-console', 'modal-guided-labs', 'modal-nmap-scanner',
        'modal-subnet-calc', 'modal-flow-graph', 'modal-cisco-provisioning', 'modal-osi-inspector',
        'modal-conduit-manager', 'modal-export', 'modal-port-select', 'modal-help-guide',
        'modal-help-shortcuts', 'modal-pref', 'wireshark-floating-window', 'subnet-view'
      ];
      const dynamicBodyMap = {
        'modal-asistente-ia': 'ai-chat-history',
        'modal-subnet-calc': 'subnet-modal-body',
        'subnet-view': 'subnet-content-area',
        'modal-flow-graph': 'flow-graph-svg-container',
        'modal-nmap-scanner': 'nmap-view-terminal'
      };
      const openModals = [];
      for (const id of modalIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const st = window.getComputedStyle(el);
        if (!el.classList.contains('hidden') && st.display !== 'none' && st.visibility !== 'hidden') {
          const box = el.querySelector('.modal-content, .modal-box, .suite-modal-window, .floating-window-content') || el;
          const rect = box.getBoundingClientRect();
          const item = {
            id,
            rect: {
              nx: Number((rect.left / Math.max(1, window.innerWidth)).toFixed(4)),
              ny: Number((rect.top / Math.max(1, window.innerHeight)).toFixed(4)),
              nw: Number((rect.width / Math.max(1, window.innerWidth)).toFixed(4)),
              nh: Number((rect.height / Math.max(1, window.innerHeight)).toFixed(4))
            },
            scrolls: this._collectScrolls(box),
            fields: this._collectFields(box)
          };
          const dynId = dynamicBodyMap[id];
          if (dynId) {
            const dynEl = document.getElementById(dynId);
            if (dynEl) item.dynHtml = { targetId: dynId, html: dynEl.innerHTML.slice(-7000) };
          } else if (id === 'wireshark-floating-window' || id === 'modal-guided-labs') {
            const bodyEl = box.querySelector('.modal-body, .wireshark-body, table tbody');
            if (bodyEl) item.bodyHtml = bodyEl.innerHTML.slice(-7000);
          }
          if (id === 'modal-nmap-scanner') {
            item.nmapTarget = document.getElementById('nmap-target-input')?.value || '';
          }
          openModals.push(item);
        }
      }

      return {
        cursor: cursorCoords || this._lastTeacherCursor || null,
        clickPulse,
        camera,
        viewMode: { dim: is3D ? '3d' : '2d', view: isPhysical ? 'physical' : 'logical', wifiRf: wifiRfOn },
        dockCategory,
        openDeviceWindows,
        openModals
      };
    }

    _pushTeacherUiDiffIfChanged(force = false) {
      if (!this.isBroadcastingClass) return;
      const snap = this._captureTeacherUiSnapshot(null, false);
      const hash = JSON.stringify({
        c: snap.camera,
        v: snap.viewMode,
        d: snap.dockCategory,
        w: snap.openDeviceWindows,
        m: snap.openModals
      });
      const now = Date.now();
      if (!force && hash === this._lastTeacherUiHash && (now - (this._lastFullUiSentAt || 0)) < 2500) {
        return;
      }
      this._lastTeacherUiHash = hash;
      this._lastFullUiSentAt = now;
      this.sendRaw({ type: 'TEACHER_UI_STATE', ...snap });
    }

    _startTeacherUiStreaming() {
      this._stopTeacherUiStreaming();
      this._lastTeacherUiHash = '';
      this._lastFullUiSentAt = 0;
      let lastFastSent = 0;

      // Ultra-lightweight stream for cursor + real-time window dragging (~22fps, ~120 bytes)
      this._teacherMouseHandler = (e) => {
        if (!this.isBroadcastingClass) return;
        const now = Date.now();
        this._lastTeacherCursor = {
          nx: Number(Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth))).toFixed(4)),
          ny: Number(Math.max(0, Math.min(1, e.clientY / Math.max(1, window.innerHeight))).toFixed(4))
        };
        if (now - lastFastSent < 45) return;
        lastFastSent = now;
        const draggedWin = (e.buttons === 1) ? this._detectDraggedWindow(e) : null;
        this.sendRaw({
          type: 'TEACHER_CURSOR_AND_DRAG',
          cursor: this._lastTeacherCursor,
          clickPulse: false,
          draggedWin
        });
      };

      this._teacherClickHandler = (e) => {
        if (!this.isBroadcastingClass) return;
        this._lastTeacherCursor = {
          nx: Number(Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth))).toFixed(4)),
          ny: Number(Math.max(0, Math.min(1, e.clientY / Math.max(1, window.innerHeight))).toFixed(4))
        };
        this.sendRaw({
          type: 'TEACHER_CURSOR_AND_DRAG',
          cursor: this._lastTeacherCursor,
          clickPulse: true,
          draggedWin: this._detectDraggedWindow(e)
        });
        setTimeout(() => this._pushTeacherUiDiffIfChanged(false), 60);
      };

      // Instant mirror on scroll or typing inside any window
      let scrollDebounce = null;
      this._teacherScrollHandler = () => {
        if (!this.isBroadcastingClass) return;
        if (scrollDebounce) return;
        scrollDebounce = setTimeout(() => {
          scrollDebounce = null;
          this._pushTeacherUiDiffIfChanged(false);
        }, 70);
      };

      this._teacherKeyHandler = (e) => {
        if (!this.isBroadcastingClass) return;
        if (e.key === 'Enter') {
          setTimeout(() => this._pushTeacherUiDiffIfChanged(false), 55);
        }
      };

      document.addEventListener('mousemove', this._teacherMouseHandler, { passive: true });
      document.addEventListener('mousedown', this._teacherClickHandler, { passive: true });
      document.addEventListener('scroll', this._teacherScrollHandler, { capture: true, passive: true });
      document.addEventListener('input', this._teacherScrollHandler, { capture: true, passive: true });
      document.addEventListener('keydown', this._teacherKeyHandler, { capture: true, passive: true });

      this._teacherUiTimer = setInterval(() => {
        this._pushTeacherUiDiffIfChanged(false);
      }, 220);

      // Push initial state immediately
      this._pushTeacherUiDiffIfChanged(true);
    }

    _stopTeacherUiStreaming() {
      if (this._teacherMouseHandler) {
        document.removeEventListener('mousemove', this._teacherMouseHandler);
        this._teacherMouseHandler = null;
      }
      if (this._teacherClickHandler) {
        document.removeEventListener('mousedown', this._teacherClickHandler);
        this._teacherClickHandler = null;
      }
      if (this._teacherScrollHandler) {
        document.removeEventListener('scroll', this._teacherScrollHandler, { capture: true });
        document.removeEventListener('input', this._teacherScrollHandler, { capture: true });
        this._teacherScrollHandler = null;
      }
      if (this._teacherKeyHandler) {
        document.removeEventListener('keydown', this._teacherKeyHandler, { capture: true });
        this._teacherKeyHandler = null;
      }
      if (this._teacherUiTimer) {
        clearInterval(this._teacherUiTimer);
        this._teacherUiTimer = null;
      }
    }

    _renderTeacherRemoteCursor(cursor, clickPulse) {
      if (!cursor || typeof cursor.nx !== 'number' || typeof cursor.ny !== 'number') return;
      let cur = document.getElementById('teacher-remote-cursor');
      if (!cur) {
        cur = document.createElement('div');
        cur.id = 'teacher-remote-cursor';
        cur.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483645;transition:left 40ms linear,top 40ms linear;width:22px;height:22px';
        cur.innerHTML = `
          <svg width="22" height="22" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.75))">
            <path d="M4 2 L4 19 L8.6 14.6 L11.8 21 L14.1 19.9 L10.9 13.5 L17.2 13.5 Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
          </svg>
        `;
        document.body.appendChild(cur);
      }
      const px = Math.round(cursor.nx * window.innerWidth);
      const py = Math.round(cursor.ny * window.innerHeight);
      cur.style.display = 'block';
      cur.style.left = px + 'px';
      cur.style.top = py + 'px';

      if (clickPulse) {
        const ring = document.createElement('div');
        ring.style.cssText = `position:fixed;left:${px - 10}px;top:${py - 10}px;width:20px;height:20px;border-radius:50%;border:2px solid #38bdf8;pointer-events:none;z-index:2147483644;transform:scale(0.5);opacity:0.95;transition:transform 260ms ease-out,opacity 260ms ease-out`;
        document.body.appendChild(ring);
        requestAnimationFrame(() => { ring.style.transform = 'scale(1.8)'; ring.style.opacity = '0'; });
        setTimeout(() => ring.remove(), 280);
      }
    }

    _applyTeacherCursorAndDragLive(msg) {
      if (!this.isReceivingTeacherBroadcast) return;
      if (document.body.classList.contains('in-hub')) return;
      this._renderTeacherRemoteCursor(msg.cursor, msg.clickPulse);

      // Glide dragged window (device OR program modal) smoothly in real time
      const d = msg.draggedWin;
      if (d && d.id && typeof d.nx === 'number' && typeof d.ny === 'number') {
        let box = null;
        if (d.kind === 'device') {
          const ov = document.getElementById('modal-device-' + d.id);
          box = ov ? (ov.querySelector('.cisco-modal-window, .modal-content, .device-modal-box') || ov.firstElementChild) : null;
        } else if (d.kind === 'modal') {
          const el = document.getElementById(d.id);
          box = el ? (el.querySelector('.modal-content, .modal-box, .suite-modal-window, .floating-window-content') || el) : null;
        }
        if (box) {
          box.style.position = 'fixed';
          box.style.margin = '0';
          box.style.left = Math.round(d.nx * window.innerWidth) + 'px';
          box.style.top = Math.round(d.ny * window.innerHeight) + 'px';
        }
      }
    }

    _applyTeacherUiStateLive(msg) {
      if (!this.isReceivingTeacherBroadcast) return;
      if (document.body.classList.contains('in-hub')) return;

      // 1. Cursor
      this._renderTeacherRemoteCursor(msg.cursor, msg.clickPulse);

      // 2. Mirror Canvas Camera (Pan + Zoom)
      if (msg.camera && window.app?.canvasRenderer?.canvas) {
        const cr = window.app.canvasRenderer;
        const targetZoom = Number(msg.camera.zoom || 1);
        const targetPanX = Math.round((cr.canvas.width || 800) / 2 + (msg.camera.relPanX || 0));
        const targetPanY = Math.round((cr.canvas.height || 600) / 2 + (msg.camera.relPanY || 0));
        if (Math.abs(cr.zoom - targetZoom) > 0.005 || Math.abs(cr.panX - targetPanX) > 2 || Math.abs(cr.panY - targetPanY) > 2) {
          cr.zoom = targetZoom;
          cr.panX = targetPanX;
          cr.panY = targetPanY;
          const hud = document.getElementById('canvas-zoom-hud');
          if (hud) hud.innerText = `${Math.round(cr.zoom * 100)}%`;
          cr.render();
        }
      }

      // 3. Mirror 2D/3D, Lógica/Racks 19", and Wi-Fi RF overlay
      if (msg.viewMode) {
        if (msg.viewMode.dim === '3d' && !document.getElementById('btn-dimension-3d')?.classList.contains('active')) {
          document.getElementById('btn-dimension-3d')?.click();
        } else if (msg.viewMode.dim === '2d' && !document.getElementById('btn-dimension-2d')?.classList.contains('active')) {
          document.getElementById('btn-dimension-2d')?.click();
        }
        if (msg.viewMode.view === 'physical' && !document.getElementById('btn-view-physical')?.classList.contains('active')) {
          document.getElementById('btn-view-physical')?.click();
        } else if (msg.viewMode.view === 'logical' && !document.getElementById('btn-view-logical')?.classList.contains('active')) {
          document.getElementById('btn-view-logical')?.click();
        }
        if (typeof msg.viewMode.wifiRf === 'boolean' && window.app?.canvasRenderer?.wifiEngine) {
          if (window.app.canvasRenderer.wifiEngine.enabled !== msg.viewMode.wifiRf) {
            window.app.canvasRenderer.wifiEngine.enabled = msg.viewMode.wifiRf;
            window.app.canvasRenderer.render();
          }
        }
      }

      // 4. Mirror Bottom Dock Category
      if (msg.dockCategory && msg.dockCategory !== this._lastMirroredDockCat) {
        this._lastMirroredDockCat = msg.dockCategory;
        const dockBtn = document.querySelector(`#pt-device-dock [data-category="${CSS.escape(msg.dockCategory)}"], #pt-device-dock [data-cat="${CSS.escape(msg.dockCategory)}"]`);
        if (dockBtn && !dockBtn.classList.contains('active')) {
          dockBtn.click();
        }
      }

      // 5. Mirror ALL Real Cisco Device Windows (exact window, drag position, tab, subview, scrolls, fields, live CLI!)
      const mgr = window.app?.ciscoDeviceDialogManager;
      const incomingWins = Array.isArray(msg.openDeviceWindows) ? msg.openDeviceWindows : [];
      if (mgr && window.app?.engine) {
        const incomingIds = new Set(incomingWins.map(w => w.nodeId));
        if (!this._mirroredDeviceWindowIds) this._mirroredDeviceWindowIds = new Set();

        this._mirroredDeviceWindowIds.forEach(oldId => {
          if (!incomingIds.has(oldId)) {
            mgr.closeWindow?.(oldId);
            this._mirroredDeviceWindowIds.delete(oldId);
          }
        });

        incomingWins.forEach(w => {
          const stuNode = window.app.engine.nodes.get(w.nodeId);
          if (!stuNode) return;
          const stuWin = mgr.openDialog(stuNode, w.activeTab);
          if (!stuWin || !stuWin.overlay) return;
          this._mirroredDeviceWindowIds.add(w.nodeId);

          // Lock interaction on mirrored device window (student can NEVER click or close it)
          stuWin.overlay.style.pointerEvents = 'none';
          stuWin.overlay.style.zIndex = String(Math.min(999999, Number(w.zIndex || 10000)));

          if (stuWin.activeTab !== w.activeTab && typeof stuWin.switchTab === 'function') {
            stuWin.switchTab(w.activeTab);
          }
          if (w.activeTab === 'config' && w.activeCfgSubview && stuWin.activeCfgSubview !== w.activeCfgSubview && typeof stuWin.activateCfgSubview === 'function') {
            stuWin.activateCfgSubview(w.activeCfgSubview);
          }

          const box = stuWin.overlay.querySelector('.cisco-modal-window, .modal-content, .device-modal-box') || stuWin.overlay.firstElementChild;
          if (box && w.rect) {
            box.style.position = 'fixed';
            box.style.margin = '0';
            box.style.left = Math.round(w.rect.nx * window.innerWidth) + 'px';
            box.style.top = Math.round(w.rect.ny * window.innerHeight) + 'px';
          }

          // Mirror live scrolling & form inputs inside the device window
          this._applyScrolls(box || stuWin.overlay, w.scrolls);
          this._applyFields(box || stuWin.overlay, w.fields);

          // Mirror live CLI screen (exact ID: dialog-cli-screen), prompt (dialog-cli-prompt), and draft input
          const cliScreen = stuWin.get ? stuWin.get('dialog-cli-screen') : stuWin.overlay.querySelector('.cli-output');
          if (cliScreen && w.cliHtml && cliScreen.innerHTML !== w.cliHtml) {
            cliScreen.innerHTML = this._sanitizeMirroredHtml(w.cliHtml);
            cliScreen.scrollTop = cliScreen.scrollHeight;
          }
          const cliPrompt = stuWin.get ? stuWin.get('dialog-cli-prompt') : stuWin.overlay.querySelector('.cli-prompt');
          if (cliPrompt && w.cliPrompt && cliPrompt.innerText !== w.cliPrompt) {
            cliPrompt.innerText = w.cliPrompt;
          }
          const cliIn = stuWin.get ? stuWin.get('dialog-cli-input') : stuWin.overlay.querySelector('input[data-field="dialog-cli-input"]');
          if (cliIn && typeof w.cliInput === 'string' && cliIn.value !== w.cliInput) {
            cliIn.value = w.cliInput;
          }

          // Mirror Desktop apps (CMD, IP Config, Web Browser, Email, etc.)
          const deskIcons = stuWin.get ? stuWin.get('desktop-icons-container') : null;
          const deskAppEl = stuWin.get ? stuWin.get('desktop-app-window-container') : null;
          if (deskAppEl && w.activeTab === 'desktop') {
            if (w.deskAppOpen) {
              deskAppEl.classList.remove('hidden');
              deskAppEl.style.display = 'block';
              if (deskIcons) deskIcons.classList.add('hidden');
              if (w.deskAppHtml && deskAppEl.innerHTML !== w.deskAppHtml) {
                deskAppEl.innerHTML = this._sanitizeMirroredHtml(w.deskAppHtml);
              }
            } else {
              deskAppEl.classList.add('hidden');
              if (deskIcons) deskIcons.classList.remove('hidden');
            }
          }

          // Mirror Config subview tables / interface view
          if (w.activeTab === 'config' && w.cfgPaneHtml) {
            const activeCfgPane = stuWin.overlay.querySelector('.cfg-subview:not(.hidden)');
            if (activeCfgPane && activeCfgPane.innerHTML !== w.cfgPaneHtml) {
              activeCfgPane.innerHTML = this._sanitizeMirroredHtml(w.cfgPaneHtml);
              this._applyFields(activeCfgPane, w.fields);
            }
          }
        });
      }

      // 6. Mirror ALL Real Program Modals & Floating Tools (drag position, scroll, fields, content!)
      const incomingModals = Array.isArray(msg.openModals) ? msg.openModals : [];
      const incomingModalIds = new Set(incomingModals.map(m => m.id));
      if (!this._mirroredModalIds) this._mirroredModalIds = new Set();

      this._mirroredModalIds.forEach(oldMid => {
        if (!incomingModalIds.has(oldMid)) {
          const el = document.getElementById(oldMid);
          if (el) {
            el.classList.add('hidden');
            el.style.display = 'none';
            el.style.pointerEvents = '';
          }
          this._mirroredModalIds.delete(oldMid);
        }
      });

      incomingModals.forEach(m => {
        const el = document.getElementById(m.id);
        if (!el) return;
        const wasHidden = el.classList.contains('hidden') || window.getComputedStyle(el).display === 'none';
        if (wasHidden) {
          const openers = {
            'modal-guided-labs': 'ws-tab-labs',
            'modal-subnet-calc': 'ws-tab-subnet',
            'modal-asistente-ia': 'ws-tab-ai',
            'modal-mcp-console': 'ws-tab-mcp',
            'modal-nmap-scanner': 'tb-nmap-scanner',
            'modal-flow-graph': 'tb-flow-graph',
            'wireshark-floating-window': 'ws-tab-wireshark'
          };
          const btnId = openers[m.id];
          if (btnId && document.getElementById(btnId)) {
            document.getElementById(btnId).click();
          } else {
            el.classList.remove('hidden');
            el.style.display = 'flex';
          }
        }
        el.style.pointerEvents = 'none';
        const box = el.querySelector('.modal-content, .modal-box, .suite-modal-window, .floating-window-content') || el;
        if (box && m.rect) {
          box.style.position = 'fixed';
          box.style.margin = '0';
          box.style.left = Math.round(m.rect.nx * window.innerWidth) + 'px';
          box.style.top = Math.round(m.rect.ny * window.innerHeight) + 'px';
        }
        this._applyScrolls(box, m.scrolls);
        this._applyFields(box, m.fields);

        if (m.dynHtml && m.dynHtml.targetId) {
          const dynEl = document.getElementById(m.dynHtml.targetId);
          if (dynEl && dynEl.innerHTML !== m.dynHtml.html) {
            dynEl.innerHTML = m.dynHtml.html;
          }
        } else if (m.bodyHtml) {
          const bodyEl = box.querySelector('.modal-body, .wireshark-body, table tbody');
          if (bodyEl && bodyEl.innerHTML !== m.bodyHtml) {
            bodyEl.innerHTML = m.bodyHtml;
          }
        }
        if (m.id === 'modal-nmap-scanner') {
          const inp = document.getElementById('nmap-target-input');
          if (inp && typeof m.nmapTarget === 'string') inp.value = m.nmapTarget;
        }
        this._mirroredModalIds.add(m.id);
      });
    }

    updateTeacherBroadcastButtonState() {
      const btn = document.getElementById('btn-broadcast-teacher-screen');
      if (!btn) return;
      if (this.isBroadcastingClass) {
        btn.style.background = 'rgba(239, 68, 68, 0.22)';
        btn.style.borderColor = '#ef4444';
        btn.style.color = '#fca5a5';
        btn.innerHTML = `<span style="font-weight:700">🔴 Detener Transmisión en Vivo</span>`;
      } else {
        btn.style.background = 'rgba(56, 189, 248, 0.12)';
        btn.style.borderColor = '#38bdf8';
        btn.style.color = '#38bdf8';
        btn.innerHTML = `
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/></svg>
          <span style="margin-left:4px;font-weight:700">📡 Compartir a Estudiantes</span>
        `;
      }
    }

    _applyMandatoryTeacherBroadcast(msg) {
      const u = window.authManager?.getCurrentUser();
      if (!u || u.isGuest) return;
      const isTeacher = u.role === 'docente' || (u.isLanMode && (u.isMasterStation || window.authManager?.isThisStationPermanentMaster()));
      if (isTeacher) return;

      this.isReceivingTeacherBroadcast = true;
      this._activeTeacherName = msg.teacherName || 'Docente';

      // Backup student's own topology the first moment broadcast begins
      if (this._studentSavedTopologyBeforeBroadcast === null) {
        this._studentSavedTopologyBeforeBroadcast = this.serializeCurrentTopology();
      }

      // Force student view onto Simulation Canvas immediately
      if (window.homeHub && document.body.classList.contains('in-hub')) {
        window.homeHub.hide();
      }

      // Close any open Hub/Classroom modals so student sees teacher's live explanation
      ['modal-classroom-student', 'modal-join-class-dialog', 'modal-practice-templates-catalog'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });

      if (window.app && window.app.canvasRenderer) {
        window.app.canvasRenderer.isReadOnly = true;
        window.app.canvasRenderer.isLockedByBroadcast = true;
        window.app.canvasRenderer.cancelCableMode?.();
      }

      // Full-screen unbreakable lockout shield ABOVE all 999999 Cisco dialogs & modals (only Hub Principal clickable)
      let shield = document.getElementById('student-broadcast-lock-shield');
      if (!shield) {
        shield = document.createElement('div');
        shield.id = 'student-broadcast-lock-shield';
        shield.style.cssText = 'position:fixed;inset:0;z-index:2147483640;background:transparent;cursor:default;pointer-events:auto';
        shield.title = 'Modo Espectador Veyon: viendo pantalla del docente en vivo (usa Hub Principal para salir)';
        ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart'].forEach(evName => {
          shield.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
        });
        document.body.appendChild(shield);
      }
      shield.style.display = document.body.classList.contains('in-hub') ? 'none' : 'block';

      const hubBtn = document.getElementById('btn-nav-home-hub');
      if (hubBtn) {
        hubBtn.style.position = 'relative';
        hubBtn.style.zIndex = '2147483646';
      }

      if (msg.topology) {
        this.applyRemoteTopologySilently(msg.topology);
      }

      let banner = document.getElementById('student-teacher-broadcast-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'student-teacher-broadcast-banner';
        banner.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.94);border:1px solid #38bdf8;color:#f8fafc;padding:4px 14px;border-radius:16px;font-size:11px;font-weight:700;display:flex;align-items:center;gap:8px;z-index:2147483647;box-shadow:0 4px 16px rgba(0,0,0,0.7);pointer-events:auto;white-space:nowrap';
        document.body.appendChild(banner);
      }
      banner.style.display = document.body.classList.contains('in-hub') ? 'none' : 'flex';
      banner.innerHTML = `
        <span style="width:8px;height:8px;border-radius:50%;background:#ef4444;box-shadow:0 0 6px #ef4444;display:inline-block"></span>
        <span style="color:#38bdf8">EN VIVO:</span>
        <span>${this._esc(msg.teacherName || 'Docente')}</span>
        <button id="btn-broadcast-goto-hub" style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:2px 8px;font-size:10.5px;cursor:pointer"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>Hub</button>
      `;
      const goHub = banner.querySelector('#btn-broadcast-goto-hub');
      if (goHub) goHub.onclick = () => window.homeHub?.show?.();

      // If teacher already has HD WebRTC video running, request stream immediately
      if (msg.hasVideoStream) {
        this._studentRequestTeacherVideo(msg.teacherSocketId || null, msg.teacherUser || null);
      }
    }

    /* ------------------------------------------------------------------------
       4B. DISCORD / VEYON-STYLE LIVE HD VIDEO STREAMING (WebRTC getDisplayMedia)
       ------------------------------------------------------------------------ */
    _getRtcConfig() {
      return {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      };
    }

    _renderTeacherVideoControlBar() {
      let bar = document.getElementById('teacher-broadcast-video-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'teacher-broadcast-video-bar';
        bar.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.95);border:1px solid #38bdf8;border-radius:18px;padding:4px 12px;display:flex;align-items:center;gap:8px;z-index:2147483647;box-shadow:0 4px 18px rgba(0,0,0,0.7);font-size:11px;color:#f8fafc';
        document.body.appendChild(bar);
      }
      const isVideoOn = Boolean(this._teacherVideoStream);
      bar.innerHTML = `
        <span style="width:8px;height:8px;border-radius:50%;background:#ef4444;display:inline-block"></span>
        <span>Transmitiendo a Alumnos</span>
        <button id="btn-toggle-hd-video-stream" style="display:inline-flex;align-items:center;gap:5px;background:${isVideoOn ? '#dc2626' : '#0284c7'};color:#fff;border:none;border-radius:12px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${isVideoOn ? '<rect x="6" y="6" width="12" height="12" rx="1"></rect>' : '<polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>'}</svg>
          <span>${isVideoOn ? 'Detener Video HD' : 'Activar Video HD'}</span>
        </button>
      `;
      bar.querySelector('#btn-toggle-hd-video-stream').onclick = () => {
        if (this._teacherVideoStream) {
          this.stopTeacherHdVideoStream(false);
        } else {
          this.startTeacherHdVideoStream();
        }
      };
    }

    async startTeacherHdVideoStream() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        this.showToast('Tu navegador no soporta captura de pantalla WebRTC; se mantiene el espejo automático.', 'warning');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: 30, max: 30 } },
          audio: false
        });
        this._teacherVideoStream = stream;
        this._teacherPeers = new Map();
        const track = stream.getVideoTracks()[0];
        if (track) {
          track.onended = () => this.stopTeacherHdVideoStream(false);
        }
        this._renderTeacherVideoControlBar();
        this.sendRaw({ type: 'WEBRTC_SCREEN_ANNOUNCE' });
        this.showToast('🎥 Video HD en vivo activado: los alumnos están viendo tu pantalla en tiempo real tipo Discord.', 'success');
      } catch (e) {
        this.showToast('Captura de video cancelada. Se continúa con el espejo interactivo automático.', 'info');
      }
    }

    stopTeacherHdVideoStream(silent = false) {
      if (this._teacherPeers) {
        this._teacherPeers.forEach(pc => { try { pc.close(); } catch (e) { } });
        this._teacherPeers.clear();
      }
      if (this._teacherVideoStream) {
        this._teacherVideoStream.getTracks().forEach(t => { try { t.stop(); } catch (e) { } });
        this._teacherVideoStream = null;
        this.sendRaw({ type: 'WEBRTC_SCREEN_STOP' });
        if (!silent) {
          this.showToast('Video HD detenido. Los alumnos vuelven al espejo automático del simulador.', 'info');
        }
      }
      if (this.isBroadcastingClass) {
        this._renderTeacherVideoControlBar();
      }
    }

    async _teacherCreatePeerForStudent(studentSocketId) {
      if (!this._teacherVideoStream || !studentSocketId) return;
      if (!this._teacherPeers) this._teacherPeers = new Map();
      const oldPc = this._teacherPeers.get(studentSocketId);
      if (oldPc) { try { oldPc.close(); } catch (e) { } }

      const pc = new RTCPeerConnection(this._getRtcConfig());
      this._teacherPeers.set(studentSocketId, pc);
      this._teacherVideoStream.getTracks().forEach(track => pc.addTrack(track, this._teacherVideoStream));

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          this.sendRaw({ type: 'WEBRTC_ICE', targetSocketId: studentSocketId, candidate: ev.candidate });
        }
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          this._teacherPeers?.delete(studentSocketId);
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.sendRaw({ type: 'WEBRTC_OFFER', targetSocketId: studentSocketId, sdp: pc.localDescription });
    }

    async _teacherHandleWebRtcAnswer(studentSocketId, sdp) {
      const pc = this._teacherPeers?.get(studentSocketId);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (e) { }
    }

    _studentRequestTeacherVideo(teacherSocketId, teacherUser) {
      this.sendRaw({
        type: 'WEBRTC_STUDENT_READY',
        teacherSocketId: teacherSocketId || null,
        teacherUser: teacherUser || null
      });
    }

    async _studentHandleWebRtcOffer(teacherSocketId, sdp) {
      this._stopStudentVideoReceiver();
      const pc = new RTCPeerConnection(this._getRtcConfig());
      this._studentVideoPc = pc;
      this._studentVideoTeacherSockId = teacherSocketId;

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          this.sendRaw({ type: 'WEBRTC_ICE', targetSocketId: teacherSocketId, candidate: ev.candidate });
        }
      };
      pc.ontrack = (ev) => {
        const stream = ev.streams && ev.streams[0];
        if (!stream) return;
        let wrap = document.getElementById('student-webrtc-video-overlay');
        if (!wrap) {
          wrap = document.createElement('div');
          wrap.id = 'student-webrtc-video-overlay';
          wrap.style.cssText = 'position:fixed;inset:0;background:#020617;z-index:2147483641;display:flex;align-items:center;justify-content:center;pointer-events:none';
          wrap.innerHTML = `<video id="student-webrtc-video-el" autoplay playsinline muted style="width:100%;height:100%;object-fit:contain;background:#020617"></video>`;
          document.body.appendChild(wrap);
        }
        wrap.style.display = document.body.classList.contains('in-hub') ? 'none' : 'flex';
        const vid = wrap.querySelector('#student-webrtc-video-el');
        if (vid) {
          vid.srcObject = stream;
          vid.play().catch(() => { });
        }
      };

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendRaw({ type: 'WEBRTC_ANSWER', targetSocketId: teacherSocketId, sdp: pc.localDescription });
      } catch (e) { }
    }

    async _handleWebRtcIce(fromSocketId, candidate) {
      try {
        if (this.isBroadcastingClass && this._teacherPeers?.has(fromSocketId)) {
          await this._teacherPeers.get(fromSocketId).addIceCandidate(new RTCIceCandidate(candidate));
        } else if (this._studentVideoPc) {
          await this._studentVideoPc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (e) { }
    }

    _stopStudentVideoReceiver() {
      if (this._studentVideoPc) {
        try { this._studentVideoPc.close(); } catch (e) { }
        this._studentVideoPc = null;
      }
      document.getElementById('student-webrtc-video-overlay')?.remove();
    }

    _releaseMandatoryTeacherBroadcast() {
      this.isReceivingTeacherBroadcast = false;
      this._activeTeacherName = null;
      this._lastMirroredDockCat = null;
      this._stopStudentVideoReceiver();
      if (this._mirroredDeviceWindowIds && window.app?.ciscoDeviceDialogManager) {
        this._mirroredDeviceWindowIds.forEach(id => {
          const w = window.app.ciscoDeviceDialogManager.windows?.get(id);
          if (w && w.overlay) w.overlay.style.pointerEvents = '';
          window.app.ciscoDeviceDialogManager.closeWindow?.(id);
        });
        this._mirroredDeviceWindowIds.clear();
      }
      if (this._mirroredModalIds) {
        this._mirroredModalIds.forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            el.classList.add('hidden');
            el.style.display = 'none';
            el.style.pointerEvents = '';
          }
        });
        this._mirroredModalIds.clear();
      }
      document.getElementById('student-teacher-broadcast-banner')?.remove();
      document.getElementById('student-broadcast-lock-shield')?.remove();
      document.getElementById('teacher-remote-cursor')?.remove();
      document.getElementById('student-mirror-overlay')?.remove();
      const hubBtn = document.getElementById('btn-nav-home-hub');
      if (hubBtn) {
        hubBtn.style.position = '';
        hubBtn.style.zIndex = '';
      }
      if (window.app && window.app.canvasRenderer) {
        window.app.canvasRenderer.isReadOnly = false;
        window.app.canvasRenderer.isLockedByBroadcast = false;
      }
      if (this._studentSavedTopologyBeforeBroadcast !== null) {
        this.applyRemoteTopologySilently(this._studentSavedTopologyBeforeBroadcast);
        this._studentSavedTopologyBeforeBroadcast = null;
      }
      if (document.body.classList.contains('in-hub')) {
        window.homeHub?.render?.();
      }
      this.showToast('La transmisión explicativa del docente finalizó. Tu proyecto ha sido restaurado.', 'info');
    }

    /* ------------------------------------------------------------------------
       5. STUDENT WORK GROUP SPACE & ONLINE COLLABORATION ROOMS
       ------------------------------------------------------------------------ */
    enterWorkGroupSpace(group, switchToCanvas = true) {
      if (!group || !group.id) return;
      this.leaveOnlineRoom(true);
      this.activeGroupId = group.id;
      this.activeGroupName = group.name || 'Grupo de Trabajo';
      this.sendHello();

      if (group.topology) {
        this.applyRemoteTopologySilently(group.topology);
      }
      if (switchToCanvas && window.homeHub) {
        window.homeHub.hide();
      }
      this._renderActiveRoomBanner();
    }

    leaveWorkGroupSpace() {
      this.activeGroupId = null;
      this.activeGroupName = null;
      this._renderActiveRoomBanner();
      this.sendHello();
    }

    joinOnlineRoom(roomId, roomName = null) {
      const cleanId = (roomId || '').trim().toUpperCase();
      if (!cleanId) return;
      this.leaveWorkGroupSpace();
      this.currentRoomId = cleanId;
      this.activeCollabRoom = cleanId;

      if (window.homeHub && document.body.classList.contains('in-hub')) {
        window.homeHub.hide();
      }

      this.sendRaw({
        type: 'JOIN_COLLAB_ROOM',
        roomId: cleanId,
        roomName: roomName || `Proyecto Compartido ${cleanId}`,
        topology: this.serializeCurrentTopology()
      });
    }

    leaveOnlineRoom(silent = false) {
      if (!this.activeCollabRoom) return;
      this.sendRaw({ type: 'LEAVE_COLLAB_ROOM', roomId: this.activeCollabRoom });
      this.activeCollabRoom = null;
      this.activeRoomMeta = null;
      this.activeRoomPeers = [];
      this.enforcedRoomPermissions = null;
      this._renderActiveRoomBanner();
      if (!silent) {
        this.showToast('Has salido de la sala colaborativa online.', 'info');
      }
    }

    resetSessionRooms() {
      this.leaveOnlineRoom(true);
      this.leaveWorkGroupSpace();
      this._studentSavedTopologyBeforeBroadcast = null;
      this.isBroadcastingClass = false;
    }

    canUserPerform(permKey) {
      if (window.app?.canvasRenderer?.isReadOnly || window.app?.canvasRenderer?.isLockedByBroadcast) {
        return false;
      }
      if (this.activeCollabRoom && this.enforcedRoomPermissions) {
        return this.enforcedRoomPermissions[permKey] !== false;
      }
      return true;
    }

    _renderActiveRoomBanner() {
      // Remove legacy floating bottom-right banner so canvas stays 100% unobstructed
      document.getElementById('collab-live-room-banner')?.remove();
      const slot = document.getElementById('hud-collab-inline-badge');
      if (!slot) return;
      if (!this.activeCollabRoom && !this.activeGroupId) {
        slot.style.display = 'none';
        slot.innerHTML = '';
        return;
      }

      const isLight = document.body?.classList.contains('theme-light-mode');
      const pillBg = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.82)';
      const pillBorder = this.activeGroupId ? '#0284c7' : '#9333ea';
      const txtCol = isLight ? '#0f172a' : '#f1f5f9';
      slot.style.display = 'inline-flex';
      slot.style.cssText = `display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:12px;background:${pillBg};border:1px solid ${pillBorder};color:${txtCol};font-size:10.5px;font-weight:600;pointer-events:auto`;

      if (this.activeGroupId) {
        slot.innerHTML = `
          <span style="color:#22c55e">●</span>
          <span>${this._esc(this.activeGroupName)}</span>
          <button id="btn-exit-live-room-banner" title="Trabajar Individual" style="background:transparent;border:none;color:${txtCol};cursor:pointer;font-size:11px;padding:0 2px;opacity:0.75">×</button>
        `;
        slot.querySelector('#btn-exit-live-room-banner').onclick = () => this.leaveWorkGroupSpace();
      } else {
        const peerCount = Math.max(1, this.activeRoomPeers.length);
        const u = window.authManager?.getCurrentUser();
        const myKey = (u?.username || '').toLowerCase();
        const isOwner = Boolean(myKey && (this.activeRoomMeta?.owner || '').toLowerCase() === myKey);
        slot.innerHTML = `
          <span style="color:#22c55e">●</span>
          <span>En línea: <strong>${this._esc(this.activeRoomMeta?.name || this.activeCollabRoom)}</strong> (${peerCount})</span>
          ${isOwner ? `<button id="btn-open-member-perms" title="Permisos de sala" style="background:transparent;border:1px solid #0284c7;color:#0284c7;border-radius:4px;padding:0 5px;font-size:10px;cursor:pointer">Permisos</button>` : ''}
          <button id="btn-save-detached-local-copy" title="Guardar copia local independiente" style="background:transparent;border:1px solid #16a34a;color:#16a34a;border-radius:4px;padding:0 5px;font-size:10px;cursor:pointer">Copia Local</button>
          <button id="btn-exit-live-room-banner" title="Salir de la sala" style="background:transparent;border:none;color:${txtCol};cursor:pointer;font-size:11px;padding:0 2px;opacity:0.75">×</button>
        `;
        const btnPerms = slot.querySelector('#btn-open-member-perms');
        if (btnPerms) btnPerms.onclick = () => this.openMemberPermissionsModal();
        const btnCopy = slot.querySelector('#btn-save-detached-local-copy');
        if (btnCopy) {
          btnCopy.onclick = () => {
            const copyName = `${this.activeRoomMeta?.name || this.activeCollabRoom} (Copia Local)`;
            if (window.homeHub && typeof window.homeHub.saveCurrentProject === 'function') {
              window.homeHub.saveCurrentProject(copyName);
            }
          };
        }
        slot.querySelector('#btn-exit-live-room-banner').onclick = () => this.leaveOnlineRoom();
      }
    }

    openMemberPermissionsModal() {
      const room = this.activeRoomMeta;
      const u = window.authManager?.getCurrentUser();
      if (!room || !u) return;
      const myKey = (u.username || '').toLowerCase();
      if ((room.owner || '').toLowerCase() !== myKey) return;

      const collaborators = (room.members || []).filter(m => m.toLowerCase() !== myKey);
      let modal = document.getElementById('modal-cloud-member-perms');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-cloud-member-perms';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      const rowsHtml = collaborators.length > 0 ? collaborators.map(col => {
        const key = col.toLowerCase();
        const p = Object.assign({
          preset: 'editor',
          canMoveNodes: true, canAddNodes: true, canDeleteNodes: true,
          canConnectCables: true, canConfigCli: true, canEditNotes: true, canInvite: false
        }, room.memberPermissions?.[key] || {});
        return `
          <div class="perm-member-row" data-member="${this._esc(key)}" style="background:#161b26;border:1px solid #2b3548;border-radius:8px;padding:12px;margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
              <strong style="color:#f8fafc;font-size:12.5px">🤝 @${this._esc(col)}</strong>
              <div style="display:flex;gap:5px">
                <button class="btn-perm-preset" data-preset="readonly" style="font-size:10.5px;padding:3px 8px;border-radius:4px;border:1px solid #475569;background:${p.preset === 'readonly' ? '#0284c7' : '#1e293b'};color:#fff;cursor:pointer">Solo Lectura</button>
                <button class="btn-perm-preset" data-preset="editor" style="font-size:10.5px;padding:3px 8px;border-radius:4px;border:1px solid #475569;background:${p.preset === 'editor' ? '#16a34a' : '#1e293b'};color:#fff;cursor:pointer">Editor</button>
                <button class="btn-perm-preset" data-preset="coadmin" style="font-size:10.5px;padding:3px 8px;border-radius:4px;border:1px solid #475569;background:${p.preset === 'coadmin' ? '#9333ea' : '#1e293b'};color:#fff;cursor:pointer">Co-Admin</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px;font-size:11.5px;color:#cbd5e1">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-move" ${p.canMoveNodes ? 'checked' : ''}> Mover/Colocar equipos</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-del" ${p.canDeleteNodes ? 'checked' : ''}> Eliminar equipos</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-cable" ${p.canConnectCables ? 'checked' : ''}> Conectar cables</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-cli" ${p.canConfigCli ? 'checked' : ''}> Configurar CLI / IPs</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-notes" ${p.canEditNotes ? 'checked' : ''}> Editar Textos / Tablas</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="chk-p-invite" ${p.canInvite ? 'checked' : ''}> Invitar colaboradores</label>
            </div>
            <div style="margin-top:8px;text-align:right">
              <button class="btn-save-member-perm hub-btn-open-proj" style="font-size:11px;padding:4px 12px;background:#0284c7">Guardar Permisos de @${this._esc(col)}</button>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;padding:24px;color:#94a3b8;font-size:12px">Aún no has invitado colaboradores a este proyecto en la nube. Invita amigos desde el menú Colaboración para asignarles permisos individuales.</div>`;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:640px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">⚙️ Permisos por Colaborador — ${this._esc(room.name || room.id)}</h3>
            <button class="suite-modal-close" id="btn-close-member-perms">×</button>
          </div>
          <div class="suite-modal-body" style="max-height:72vh;overflow-y:auto;padding:16px">
            <div style="font-size:11.5px;color:#94a3b8;margin-bottom:12px">
              Tú eres el <strong style="color:#ffaa55">👑 Dueño</strong> de este proyecto en la nube. Asigna exactamente qué puede hacer cada colaborador en tiempo real:
            </div>
            ${rowsHtml}
          </div>
          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-member-perms-ft">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-member-perms').onclick = close;
      modal.querySelector('#btn-close-member-perms-ft').onclick = close;

      modal.querySelectorAll('.perm-member-row').forEach(row => {
        const target = row.dataset.member;
        const setPreset = (preset) => {
          const isRo = preset === 'readonly';
          const isCo = preset === 'coadmin';
          row.querySelector('.chk-p-move').checked = !isRo;
          row.querySelector('.chk-p-del').checked = !isRo;
          row.querySelector('.chk-p-cable').checked = !isRo;
          row.querySelector('.chk-p-cli').checked = !isRo;
          row.querySelector('.chk-p-notes').checked = !isRo;
          row.querySelector('.chk-p-invite').checked = isCo;
          row.dataset.preset = preset;
        };
        row.querySelectorAll('.btn-perm-preset').forEach(btn => {
          btn.onclick = () => setPreset(btn.dataset.preset);
        });
        row.querySelector('.btn-save-member-perm').onclick = async () => {
          const canMove = row.querySelector('.chk-p-move').checked;
          const perms = {
            preset: row.dataset.preset || 'custom',
            canMoveNodes: canMove,
            canAddNodes: canMove,
            canDeleteNodes: row.querySelector('.chk-p-del').checked,
            canConnectCables: row.querySelector('.chk-p-cable').checked,
            canConfigCli: row.querySelector('.chk-p-cli').checked,
            canEditNotes: row.querySelector('.chk-p-notes').checked,
            canInvite: row.querySelector('.chk-p-invite').checked
          };
          const resp = await fetch(`${this.getApiBase()}/api/collab/member-permissions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: room.id, ownerUsername: myKey, targetUsername: target, permissions: perms })
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.room) this.activeRoomMeta = data.room;
            this.showToast(`✅ Permisos actualizados en vivo para @${target}.`, 'success');
          }
        };
      });
    }

    _showIncomingInviteBanner(msg) {
      let box = document.getElementById('collab-incoming-invite-popup');
      if (!box) {
        box = document.createElement('div');
        box.id = 'collab-incoming-invite-popup';
        box.style.cssText = 'position:fixed;top:52px;right:20px;background:#1e1b2e;border:1.5px solid #a855f7;color:#ffffff;padding:14px 18px;border-radius:8px;z-index:10000005;box-shadow:0 12px 30px rgba(0,0,0,0.75);max-width:340px';
        document.body.appendChild(box);
      }
      box.innerHTML = `
        <div style="font-size:12.5px;font-weight:700;color:#c084fc;margin-bottom:4px">🤝 Invitación a Proyecto Colaborativo</div>
        <div style="font-size:12px;color:#e2e8f0;line-height:1.4;margin-bottom:10px">
          <strong>${this._esc(msg.fromName)}</strong> (@${this._esc(msg.fromUser)}) te invitó a trabajar en vivo en <strong>${this._esc(msg.roomName)}</strong> (<code>${this._esc(msg.roomId)}</code>).
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button id="btn-decline-collab-inv" class="hub-section-action-btn" style="font-size:11px">Ignorar</button>
          <button id="btn-accept-collab-inv" class="hub-btn-open-proj" style="background:#7e22ce;border-color:#a855f7;font-size:11px">Unirse en Vivo</button>
        </div>
      `;
      box.querySelector('#btn-decline-collab-inv').onclick = () => box.remove();
      box.querySelector('#btn-accept-collab-inv').onclick = () => {
        box.remove();
        const modal = document.getElementById('modal-collaboration-suite');
        if (modal) modal.style.display = 'none';
        this.joinOnlineRoom(msg.roomId, msg.roomName);
      };
    }

    /* ------------------------------------------------------------------------
       6. ONLINE COLLABORATION & FRIENDS MODAL (STRICTLY ONLINE ACCOUNTS ONLY)
       ------------------------------------------------------------------------ */
    async showModal() {
      const user = window.authManager?.getCurrentUser();
      if (!user || user.isGuest) {
        this.showToast('La colaboración en línea no está disponible en Modo Invitado.', 'warning');
        return;
      }
      if (user.isLanMode) {
        // LAN mode uses Classroom / LAN Stations directly (no online @username rooms)
        window.classroomManager?.showStudentClassroomModal?.();
        return;
      }
      if (user.role === 'docente') {
        window.classroomManager?.showTeacherModal?.();
        return;
      }

      let modal = document.getElementById('modal-collaboration-suite');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-collaboration-suite';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      let friends = [];
      let rooms = [];
      try {
        const resp = await fetch(`${this.getApiBase()}/api/collab/overview?username=${encodeURIComponent(user.username)}`);
        if (resp.ok) {
          const data = await resp.json();
          friends = data.friends || [];
          rooms = data.rooms || [];
        }
      } catch (e) { }

      this._renderOnlineCollabModalContent(modal, user, friends, rooms);
    }

    async refreshModalContactsOnly() {
      const modal = document.getElementById('modal-collaboration-suite');
      if (!modal || modal.style.display !== 'flex') return;
      const user = window.authManager?.getCurrentUser();
      if (!user || user.isLanMode || user.isGuest) return;
      try {
        const resp = await fetch(`${this.getApiBase()}/api/collab/overview?username=${encodeURIComponent(user.username)}`);
        if (resp.ok) {
          const data = await resp.json();
          this._renderOnlineCollabModalContent(modal, user, data.friends || [], data.rooms || []);
        }
      } catch (e) { }
    }

    _renderOnlineCollabModalContent(modal, user, friends, rooms) {
      const activeRoom = this.activeCollabRoom || this.currentRoomId;

      const friendsHtml = friends.length > 0 ? friends.map(f => `
        <div class="hub-project-item" style="padding:10px 14px;background:var(--blender-dark-800,#181818);border:1px solid var(--blender-border,#333333);margin-bottom:6px">
          <div>
            <div style="font-size:12.5px;font-weight:700;color:var(--text-primary,#ffffff)">
              <span style="color:${f.online ? '#16a34a' : '#64748b'}">●</span> ${this._esc(f.fullName)}
              <span style="color:var(--text-secondary,#888888);font-weight:400;font-size:11px">(@${this._esc(f.username)})</span>
            </div>
            <div style="font-size:10.5px;color:${f.online ? '#16a34a' : 'var(--text-secondary,#94a3b8)'}">
              ${f.online ? 'En línea ahora — Disponible para colaborar' : 'Desconectado — Recibirá acceso al proyecto compartido'}
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="hub-btn-open-proj" data-action="invite-friend" data-username="${this._esc(f.username)}" style="background:#265787;color:#ffffff;font-size:11px;padding:5px 10px">
              Trabajar Juntos en Sala
            </button>
            <button class="hub-section-action-btn" data-action="remove-friend" data-username="${this._esc(f.username)}" style="border-color:#ef4444;color:#ef4444;font-size:11px;padding:4px 8px" title="Eliminar de mis amigos">
              ✕
            </button>
          </div>
        </div>
      `).join('') : `
        <div style="text-align:center;padding:20px 16px;background:var(--blender-dark-850,#141414);border:1px dashed var(--blender-border,#333333);border-radius:6px;color:var(--text-secondary,#888888);font-size:12px">
          No tienes amigos agregados todavía. Agrega a tus compañeros usando su <strong>@username</strong> real registrado arriba.
        </div>
      `;

      const sharedRoomsHtml = rooms.length > 0 ? rooms.map(r => `
        <div class="hub-project-item" style="padding:10px 14px;background:var(--blender-dark-800,#181818);border:1px solid ${this.activeCollabRoom === r.id ? '#a855f7' : 'var(--blender-border,#333333)'};margin-bottom:6px">
          <div>
            <div style="font-size:12.5px;font-weight:700;color:var(--text-primary,#ffffff)">
              ${this._esc(r.name)} <span style="font-family:monospace;font-size:11px;color:#9333ea">(${this._esc(r.id)})</span>
            </div>
            <div style="font-size:10.5px;color:var(--text-secondary,#9ca3af);margin-top:2px">
              Integrantes: ${(r.members || []).map(m => '@' + this._esc(m)).join(', ')} • ${r.nodesCount || 0} equipos
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="hub-btn-open-proj" data-action="open-shared-room" data-room-id="${this._esc(r.id)}" data-room-name="${this._esc(r.name)}" style="background:#6b21a8;border-color:#a855f7;color:#ffffff;font-size:11px;padding:5px 10px">
              ${this.activeCollabRoom === r.id ? '● En Sala' : 'Entrar al Proyecto'}
            </button>
            <button class="hub-section-action-btn" data-action="delete-shared-room" data-room-id="${this._esc(r.id)}" style="border-color:#ef4444;color:#ef4444;font-size:11px;padding:4px 8px" title="Salir o eliminar sala">
              🗑
            </button>
          </div>
        </div>
      `).join('') : `
        <div style="text-align:center;padding:16px;background:var(--blender-dark-850,#141414);border:1px dashed var(--blender-border,#333333);border-radius:6px;color:var(--text-secondary,#888888);font-size:11.5px">
          Aún no participas en proyectos colaborativos compartidos.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:680px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              Colaboración y Amigos — Trabajo Remoto Online
            </h3>
            <button class="suite-modal-close" id="btn-close-collab-modal">×</button>
          </div>

          <div class="suite-modal-body" style="max-height:76vh;overflow-y:auto;padding:18px 20px;gap:16px">
            <!-- 1. Active Room / Join by Code -->
            <div style="background:var(--blender-dark-800,#181818);border:1px solid var(--blender-border,#333333);border-radius:6px;padding:12px 14px;display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                <div>
                  <span style="font-size:10.5px;color:var(--text-secondary,#9ca3af);text-transform:uppercase;font-weight:700">Tu Código de Sala Colaborativa Online</span>
                  <div style="font-size:18px;font-weight:800;color:var(--text-primary,#ffffff);letter-spacing:1px;font-family:'JetBrains Mono',monospace;margin-top:2px" id="collab-room-id-display">
                    ${this._esc(activeRoom)}
                  </div>
                </div>
                <div style="display:flex;gap:8px">
                  <button class="hub-section-action-btn" id="btn-copy-room-link" style="font-size:11px;padding:6px 12px">Copiar Enlace</button>
                  <button class="hub-btn-open-proj" id="btn-activate-my-room" style="background:#6b21a8;border-color:#a855f7;color:#ffffff;font-size:11px;padding:6px 12px">
                    ${this.activeCollabRoom === activeRoom ? '● Sala Sincronizada' : 'Iniciar Sala en Vivo'}
                  </button>
                </div>
              </div>

              <div style="display:flex;gap:8px;border-top:1px solid var(--blender-border-subtle,#2a2a2a);padding-top:10px">
                <input type="text" class="auth-input" id="input-join-remote-room-code" placeholder="¿Tienes el código de sala de un amigo? Ej: SALA-4821" style="font-family:monospace;font-size:12px">
                <button class="hub-btn-open-proj" id="btn-join-remote-room" style="white-space:nowrap;font-size:11.5px;padding:0 14px;color:#ffffff">Unirse a Sala</button>
              </div>
            </div>

            <!-- 2. Add Real Friend by @username -->
            <div class="auth-form-group">
              <label class="auth-label">Agregar Amigo Registrado por Usuario (@username)</label>
              <div style="display:flex;gap:8px">
                <input type="text" class="auth-input" id="input-collab-add-friend" placeholder="Ej. @companero_redes (debe ser una cuenta real registrada)">
                <button class="hub-section-action-btn" id="btn-collab-add-friend" style="border-color:var(--blender-orange);color:var(--blender-orange,#ea7600);font-weight:700;white-space:nowrap;padding:0 14px">
                  + Agregar Amigo
                </button>
              </div>
              <div id="collab-friend-feedback" style="display:none;font-size:11.5px;margin-top:4px"></div>
            </div>

            <!-- 3. Added Friends List -->
            <div class="auth-form-group">
              <label class="auth-label">Mis Amigos Agregados (${friends.length})</label>
              <div id="online-contacts-list-container">${friendsHtml}</div>
            </div>

            <!-- 4. Shared Collaborative Projects -->
            <div class="auth-form-group">
              <label class="auth-label">Proyectos Colaborativos Compartidos (${rooms.length})</label>
              <div id="shared-projects-list-container">${sharedRoomsHtml}</div>
            </div>

            <!-- 5. Room Permissions -->
            <div class="auth-form-group">
              <label class="auth-label">Permisos para Invitados en Mi Sala</label>
              <div class="permissions-list">
                <label class="permission-item">
                  <input type="checkbox" id="perm-move" ${this.defaultPermissions.canMoveNodes ? 'checked' : ''}>
                  <div class="permission-label-group">
                    <span class="permission-label-title">Mover y Reorganizar Equipos</span>
                    <span class="permission-label-desc">Permite desplazar routers, switches y PCs en el lienzo compartido.</span>
                  </div>
                </label>
                <label class="permission-item">
                  <input type="checkbox" id="perm-add" ${this.defaultPermissions.canAddNodes ? 'checked' : ''}>
                  <div class="permission-label-group">
                    <span class="permission-label-title">Agregar Nuevos Dispositivos</span>
                    <span class="permission-label-desc">Permite colocar equipamiento desde el catálogo inferior.</span>
                  </div>
                </label>
                <label class="permission-item">
                  <input type="checkbox" id="perm-cables" ${this.defaultPermissions.canConnectCables ? 'checked' : ''}>
                  <div class="permission-label-group">
                    <span class="permission-label-title">Conectar y Retirar Cables</span>
                    <span class="permission-label-desc">Permite cablear interfaces físicas entre dispositivos.</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-collab-footer">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-collab-modal').onclick = close;
      modal.querySelector('#btn-close-collab-footer').onclick = close;

      modal.querySelector('#btn-copy-room-link').onclick = () => {
        const link = this.getApiBase() + '/?room=' + activeRoom;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(() => {
            this.showToast(`Enlace de sala ${activeRoom} copiado al portapapeles.`, 'success');
          });
        } else {
          window.jaspeModal.prompt('Comparte este código o enlace con tu compañero:', link, 'Enlace de Sala Colaborativa');
        }
      };

      modal.querySelector('#btn-activate-my-room').onclick = () => {
        close();
        this.joinOnlineRoom(activeRoom, `Proyecto de @${user.username}`);
        this.showToast(`Sala colaborativa ${activeRoom} activa en vivo.`, 'success');
      };

      modal.querySelector('#btn-join-remote-room').onclick = () => {
        const code = modal.querySelector('#input-join-remote-room-code').value.trim().toUpperCase();
        if (!code) {
          this.showToast('Ingresa un código de sala válido.', 'warning');
          return;
        }
        close();
        this.joinOnlineRoom(code);
        this.showToast(`Conectado en tiempo real a la sala ${code}.`, 'success');
      };

      // Add real friend
      modal.querySelector('#btn-collab-add-friend').onclick = async () => {
        const inp = modal.querySelector('#input-collab-add-friend');
        const fb = modal.querySelector('#collab-friend-feedback');
        const target = (inp.value || '').trim().replace(/^@/, '');
        if (!target) return;

        try {
          const resp = await fetch(`${this.getApiBase()}/api/friends/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user.username, friendUsername: target })
          });
          const data = await resp.json();
          if (resp.ok && data.success) {
            inp.value = '';
            this.showToast(`Amigo @${data.friend.username} agregado correctamente.`, 'success');
            this.showModal();
          } else {
            fb.style.display = 'block';
            fb.style.color = '#f87171';
            fb.textContent = data.message || 'No se encontró ese usuario.';
          }
        } catch (e) {
          fb.style.display = 'block';
          fb.style.color = '#f87171';
          fb.textContent = 'Error de red al verificar usuario.';
        }
      };

      // Invite friend & start live room together
      modal.querySelectorAll('[data-action="invite-friend"]').forEach(btn => {
        btn.onclick = async () => {
          const targetUser = btn.dataset.username;
          const roomName = `Proyecto de @${user.username} y @${targetUser}`;
          try {
            await fetch(`${this.getApiBase()}/api/collab/invite`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                username: user.username,
                targetUsername: targetUser,
                roomId: activeRoom,
                roomName,
                permissions: this.defaultPermissions,
                topology: this.serializeCurrentTopology()
              })
            });
            close();
            this.joinOnlineRoom(activeRoom, roomName);
            this.showToast(`Invitación enviada a @${targetUser}. Sala ${activeRoom} abierta en vivo.`, 'success');
          } catch (e) { }
        };
      });

      // Remove friend
      modal.querySelectorAll('[data-action="remove-friend"]').forEach(btn => {
        btn.onclick = async () => {
          const targetUser = btn.dataset.username;
          await fetch(`${this.getApiBase()}/api/friends/remove`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user.username, friendUsername: targetUser })
          });
          this.showModal();
        };
      });

      // Open shared project room
      modal.querySelectorAll('[data-action="open-shared-room"]').forEach(btn => {
        btn.onclick = () => {
          const rId = btn.dataset.roomId;
          const rName = btn.dataset.roomName;
          close();
          this.joinOnlineRoom(rId, rName);
          this.showToast(`Proyecto colaborativo «${rName}» sincronizado en vivo.`, 'success');
        };
      });

      // Delete / leave shared room
      modal.querySelectorAll('[data-action="delete-shared-room"]').forEach(btn => {
        btn.onclick = async () => {
          const rId = btn.dataset.roomId;
          if (this.activeCollabRoom === rId) this.leaveOnlineRoom(true);
          await fetch(`${this.getApiBase()}/api/collab/delete-room`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user.username, roomId: rId })
          });
          this.showModal();
        };
      });

      // Permissions live update
      const syncPerms = () => {
        this.defaultPermissions = {
          canMoveNodes: Boolean(modal.querySelector('#perm-move')?.checked),
          canAddNodes: Boolean(modal.querySelector('#perm-add')?.checked),
          canConnectCables: Boolean(modal.querySelector('#perm-cables')?.checked)
        };
        if (this.activeCollabRoom) {
          this.sendRaw({
            type: 'ROOM_PERMISSIONS_UPDATE',
            roomId: this.activeCollabRoom,
            permissions: this.defaultPermissions
          });
        }
      };
      ['#perm-move', '#perm-add', '#perm-cables'].forEach(sel => {
        modal.querySelector(sel)?.addEventListener('change', syncPerms);
      });
    }

    _sanitizeMirroredHtml(rawHtml) {
      if (!rawHtml || typeof rawHtml !== 'string') return '';
      const tpl = document.createElement('template');
      tpl.innerHTML = rawHtml;
      tpl.content.querySelectorAll('script,iframe,object,embed,link[rel="import"]').forEach(el => el.remove());
      tpl.content.querySelectorAll('*').forEach(el => {
        for (const attr of Array.from(el.attributes)) {
          const n = attr.name.toLowerCase();
          if (n.startsWith('on') || ((n === 'href' || n === 'src' || n === 'xlink:href') && /^\s*javascript:/i.test(attr.value))) {
            el.removeAttribute(attr.name);
          }
        }
      });
      return tpl.innerHTML;
    }

    showToast(msg, type = 'info') {
      if (window.app && window.app._showToast) {
        window.app._showToast(msg, type);
      }
    }

    _esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
  }

  window.CollaborationEngine = CollaborationEngine;
  window.collaborationEngine = new CollaborationEngine();
})(window);
