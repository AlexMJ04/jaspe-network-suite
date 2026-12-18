/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - CANVAS RENDERING & PACKET ANIMATION
   Latia 0.x Dark Theme | Rich Cisco Device Cards | Multi-Select | Copy/Paste
   ========================================================================== */

class CanvasRenderer {
  constructor(canvasElement, engine) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.engine = engine;

    this.zoom = 1.0;
    this.VIEWPORT_SCALE = 0.60; // Panoramic architectural scale: 100% zoom gives comfortable field-of-view
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.startPanX = 0;
    this.startPanY = 0;

    // Single node drag
    this.draggedNode = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    // Multi-select drag (dragging all selected nodes)
    this.isDraggingSelection = false;
    this.dragStartWorldX = 0;
    this.dragStartWorldY = 0;
    this.selectionDragOffsets = new Map(); // nodeId -> {dx,dy}

    // Box-select (rubber band selection)
    this.isBoxSelecting = false;
    this.boxSelectStart = null;
    this.boxSelectCurrent = null;

    // Multi-select set
    this.selectedNodes = new Set(); // Set of node IDs

    this.activeCableType = null;
    this.cableSourceNode = null;
    this.hoveredLink = null;
    this.mouseWorldX = 0;
    this.mouseWorldY = 0;

    this.showPortLabels = true;
    this.showGrid = true;

    // Device Scale Factor: allows compact architectural sizing on floor plans (default 55%)
    this.deviceScale = 1.0;
    this.CARD_W = 120;
    this.CARD_H = 72;

    // Render Mode: '2d' (schematic cards) or '3d' (realistic isometric hardware models)
    this.renderMode = '2d';

    // Authentic 3D Isometric Hardware Sprites
    this.sprites3D = {};
    this._svgIconCache = {};
    this._load3DSprites();

    // Intermediate waypoints for cable routing
    this.pendingWaypoints = [];
    this.mouseScreenX = 0;
    this.mouseScreenY = 0;

    // Advanced Blueprint & RF Coverage Engines
    if (typeof BlueprintManager !== 'undefined') {
      this.blueprintManager = new BlueprintManager(this);
    }
    if (typeof WifiCoverageEngine !== 'undefined') {
      this.wifiEngine = new WifiCoverageEngine(this);
    }

    this.resizeCanvas();
    this.centerOrigin();
    this.initEvents();
    this.animate();
  }

  centerOrigin() {
    const parent = this.canvas.parentElement;
    const w = (parent && parent.clientWidth > 0) ? parent.clientWidth : (this.canvas.width || 800);
    const h = (parent && parent.clientHeight > 0) ? parent.clientHeight : (this.canvas.height || 600);
    this.panX = Math.round(w / 2);
    this.panY = Math.round(h / 2);
    this.zoom = 1.0;
    this._updateZoomHud();
  }

  setRenderMode(mode) {
    this.renderMode = (mode === '3d') ? '3d' : '2d';
  }

  getEffectiveZoom() {
    return this.zoom;
  }

  setDeviceScale(scale) {
    this.deviceScale = Math.max(0.2, Math.min(3.0, scale));
    this.CARD_W = Math.round(120 * this.deviceScale);
    this.CARD_H = Math.round(72 * this.deviceScale);
    this.render();
  }

  draw() { }
  render() {
    this._linkPtsCache = new Map();
    // Animation loop runs continuously; this provides API compatibility
  }

  zoomFit() {
    const nodes = Array.from(this.engine.nodes.values());
    if (nodes.length === 0) {
      this.centerOrigin();
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      minX = Math.min(minX, n.x - this.CARD_W / 2);
      maxX = Math.max(maxX, n.x + this.CARD_W / 2);
      minY = Math.min(minY, n.y - this.CARD_H / 2);
      maxY = Math.max(maxY, n.y + this.CARD_H / 2);
    });
    const padding = 100;
    const boxW = Math.max(maxX - minX + padding * 2, 200);
    const boxH = Math.max(maxY - minY + padding * 2, 200);
    const scaleX = (this.canvas.width || 800) / boxW;
    const scaleY = (this.canvas.height || 600) / boxH;
    const targetEff = Math.min(Math.max(Math.min(scaleX, scaleY), 0.25), 2.0);
    this.zoom = targetEff;
    const z = this.getEffectiveZoom();
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    this.panX = (this.canvas.width || 800) / 2 - midX * z;
    this.panY = (this.canvas.height || 600) / 2 - midY * z;
    this._updateZoomHud();
  }

  _updateZoomHud() {
    const hud = document.getElementById('hud-zoom-val');
    if (hud) hud.innerText = `${Math.round(this.zoom * 100)}%`;
  }

  resizeCanvas() {
    const parent = this.canvas.parentElement;
    if (parent) {
      this.canvas.width = parent.clientWidth;
      this.canvas.height = parent.clientHeight;
    }
  }

  screenToWorld(screenX, screenY) {
    const z = this.getEffectiveZoom();
    return {
      x: (screenX - this.panX) / z,
      y: (screenY - this.panY) / z
    };
  }

  worldToScreen(worldX, worldY) {
    const z = this.getEffectiveZoom();
    return {
      x: worldX * z + this.panX,
      y: worldY * z + this.panY
    };
  }

  // Hit test with bounding box (supports both 2D cards and 3D hardware models)
  isNodeSelected(node) {
    if (!node) return false;
    const id = typeof node === 'object' ? node.id : node;
    return Boolean(this.selectedNodes && this.selectedNodes.has(id));
  }

  cancelCableMode() {
    this.activeCableType = null;
    this.cableSourceNode = null;
    this.cableSourcePort = null;
    this.pendingWaypoints = [];
    if (this.canvas) this.canvas.style.cursor = 'default';
  }

  getNodeAtWorld(worldX, worldY) {
    const scaleFactor = this.deviceScale || 1.0;
    const hw = (this.renderMode === '3d') ? Math.max(24, Math.round(72 * scaleFactor)) : Math.max(16, Math.round(60 * scaleFactor));
    const hh = (this.renderMode === '3d') ? Math.max(20, Math.round(54 * scaleFactor)) : Math.max(12, Math.round(36 * scaleFactor));
    const nodesArr = Array.from(this.engine.nodes.values());
    for (let i = nodesArr.length - 1; i >= 0; i--) {
      const node = nodesArr[i];
      if (
        worldX >= node.x - hw &&
        worldX <= node.x + hw &&
        worldY >= node.y - hh &&
        worldY <= node.y + hh
      ) {
        return node;
      }
    }
    return null;
  }

  getNodeAtScreen(screenX, screenY) {
    const worldPos = this.screenToWorld(screenX, screenY);
    return this.getNodeAtWorld(worldPos.x, worldPos.y);
  }

  // Compute rendered geometry points for links (supports parallel multi-cable fan-out & conduit slots)
  getLinkRenderPoints(link) {
    if (!link || !this.engine) return [];
    if (this._linkPtsCache && this._linkPtsCache.has(link.id)) {
      return this._linkPtsCache.get(link.id);
    }
    const pts = this._computeLinkRenderPoints(link);
    if (this._linkPtsCache) this._linkPtsCache.set(link.id, pts);
    return pts;
  }

  _computeLinkRenderPoints(link) {
    if (!link || !this.engine) return [];
    const srcNode = this.engine.nodes.get(link.srcNodeId);
    const dstNode = this.engine.nodes.get(link.dstNodeId);
    if (!srcNode || !dstNode) return [];

    // 1. Enclosed inside a physical conduit (Canaleta PVC or Tubo EMT)
    if (link.enclosedInConduitId && this.engine.conduits) {
      const conduit = this.engine.conduits.get(link.enclosedInConduitId);
      if (conduit && conduit.points && conduit.points.length >= 2) {
        const cPts = conduit.points;
        let slotIdx = 0;
        if (conduit.cables && Array.isArray(conduit.cables)) {
          const idx = conduit.cables.indexOf(link.id);
          slotIdx = (idx >= 0) ? idx : 0;
        }
        // Lateral offset across the conduit channel (-7px to +7px across 6 slots)
        const lateralOffset = (slotIdx - 2.5) * 2.8;

        // Orient conduit points from srcNode towards dstNode
        const dStart = Math.hypot(srcNode.x - cPts[0].x, srcNode.y - cPts[0].y);
        const dEnd = Math.hypot(srcNode.x - cPts[cPts.length - 1].x, srcNode.y - cPts[cPts.length - 1].y);
        const orientedPts = (dEnd < dStart) ? [...cPts].reverse() : [...cPts];

        // Shift each point along normal to produce parallel tracks inside the conduit
        const innerTrack = [];
        for (let i = 0; i < orientedPts.length; i++) {
          let tx = 0, ty = 0;
          if (i < orientedPts.length - 1) {
            tx += (orientedPts[i + 1].x - orientedPts[i].x);
            ty += (orientedPts[i + 1].y - orientedPts[i].y);
          }
          if (i > 0) {
            tx += (orientedPts[i].x - orientedPts[i - 1].x);
            ty += (orientedPts[i].y - orientedPts[i - 1].y);
          }
          const tLen = Math.hypot(tx, ty) || 1;
          const nx = -ty / tLen;
          const ny = tx / tLen;
          innerTrack.push({
            x: orientedPts[i].x + nx * lateralOffset,
            y: orientedPts[i].y + ny * lateralOffset
          });
        }

        // Compute entry and exit normals
        const inDx = innerTrack[0].x - srcNode.x;
        const inDy = innerTrack[0].y - srcNode.y;
        const inLen = Math.hypot(inDx, inDy) || 1;
        const inNx = -inDy / inLen;
        const inNy = inDx / inLen;

        const outDx = dstNode.x - innerTrack[innerTrack.length - 1].x;
        const outDy = dstNode.y - innerTrack[innerTrack.length - 1].y;
        const outLen = Math.hypot(outDx, outDy) || 1;
        const outNx = -outDy / outLen;
        const outNy = outDx / outLen;

        return [
          { x: srcNode.x + inNx * lateralOffset * 1.2, y: srcNode.y + inNy * lateralOffset * 1.2 },
          ...innerTrack,
          { x: dstNode.x + outNx * lateralOffset * 1.2, y: dstNode.y + outNy * lateralOffset * 1.2 }
        ];
      }
    }

    // 2. Multi-link parallel fan-out (when 2 or more cables connect between the same devices)
    const pairKey = [link.srcNodeId, link.dstNodeId].sort().join('___');
    const groupLinks = (this.engine.links || []).filter(l =>
      !l.enclosedInConduitId && [l.srcNodeId, l.dstNodeId].sort().join('___') === pairKey
    );

    let offset = 0;
    if (groupLinks.length > 1) {
      groupLinks.sort((a, b) => a.id.localeCompare(b.id));
      const idx = groupLinks.findIndex(l => l.id === link.id);
      const count = groupLinks.length;
      // 18px lateral spacing gives clear visual separation, distinct LED endpoints and clickable paths
      const spacing = 18;
      offset = (idx - (count - 1) / 2) * spacing;
    }

    // 3. Per-node directional fan-out when multiple links exit the same side of a device toward different peers
    const getNodeSideOffset = (node, peer, isSrcSide) => {
      if (groupLinks.length > 1) return 0; // already separated as parallel pair
      const myAngle = Math.atan2(peer.y - node.y, peer.x - node.x);
      const nearby = (this.engine.links || []).filter(l => {
        if (l.enclosedInConduitId) return false;
        const pId = l.srcNodeId === node.id ? l.dstNodeId : (l.dstNodeId === node.id ? l.srcNodeId : null);
        if (!pId) return false;
        const pNode = this.engine.nodes.get(pId);
        if (!pNode) return false;
        let diff = Math.abs(Math.atan2(pNode.y - node.y, pNode.x - node.x) - myAngle);
        if (diff > Math.PI) diff = 2 * Math.PI - diff;
        return diff < 0.35; // ~20 deg cone
      });
      if (nearby.length <= 1) return 0;
      nearby.sort((a, b) => a.id.localeCompare(b.id));
      const idx = nearby.findIndex(l => l.id === link.id);
      return (idx - (nearby.length - 1) / 2) * 14 * (isSrcSide ? 1 : -1);
    };

    const srcFan = getNodeSideOffset(srcNode, dstNode, true);
    const dstFan = getNodeSideOffset(dstNode, srcNode, false);
    const rawWaypoints = link.waypoints || [];

    // If single link with no waypoints and no offset
    if (offset === 0 && srcFan === 0 && dstFan === 0 && rawWaypoints.length === 0) {
      return [
        { x: srcNode.x, y: srcNode.y },
        { x: dstNode.x, y: dstNode.y }
      ];
    }

    // Canonical normal vector between the pair
    const isDirect = (link.srcNodeId < link.dstNodeId);
    const nodeA = isDirect ? srcNode : dstNode;
    const nodeB = isDirect ? dstNode : srcNode;

    const dx = nodeB.x - nodeA.x;
    const dy = nodeB.y - nodeA.y;
    const len = Math.hypot(dx, dy) || 1;
    const canonicalNx = -dy / len;
    const canonicalNy = dx / len;

    const actualNx = canonicalNx * (isDirect ? 1 : -1);
    const actualNy = canonicalNy * (isDirect ? 1 : -1);
    const srcOff = offset + srcFan;
    const dstOff = offset + dstFan;

    if (rawWaypoints.length > 0) {
      return [
        { x: srcNode.x + srcOff * actualNx, y: srcNode.y + srcOff * actualNy },
        ...rawWaypoints.map(wp => ({
          x: wp.x + offset * actualNx,
          y: wp.y + offset * actualNy
        })),
        { x: dstNode.x + dstOff * actualNx, y: dstNode.y + dstOff * actualNy }
      ];
    }

    return [
      { x: srcNode.x + srcOff * actualNx, y: srcNode.y + srcOff * actualNy },
      { x: dstNode.x + dstOff * actualNx, y: dstNode.y + dstOff * actualNy }
    ];
  }

  // Hit test for connection links (with support for parallel multi-cable separation & conduit slots)
  getLinkAtWorld(worldX, worldY) {
    const z = this.getEffectiveZoom();
    const threshold = 18 / Math.max(z, 0.5);
    let closestLink = null;
    let minDistance = threshold;

    for (const link of this.engine.links) {
      const srcNode = this.engine.nodes.get(link.srcNodeId);
      const dstNode = this.engine.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) continue;

      const pts = this.getLinkRenderPoints(link);
      if (pts.length < 2) continue;

      // If link is enclosed in a conduit:
      // The intermediate segments are inside the physical conduit and cannot be hovered.
      // Only the exposed leads outside the conduit (leading to srcNode and dstNode) can be hit.
      const isEnclosed = Boolean(link.enclosedInConduitId);
      const segIndices = [];
      if (isEnclosed && pts.length >= 4) {
        segIndices.push(0); // Lead connecting to srcNode
        segIndices.push(pts.length - 2); // Lead connecting to dstNode
      } else if (!isEnclosed) {
        for (let i = 0; i < pts.length - 1; i++) segIndices.push(i);
      }

      for (const i of segIndices) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
        if (l2 === 0) continue;
        let t = ((worldX - p1.x) * (p2.x - p1.x) + (worldY - p1.y) * (p2.y - p1.y)) / l2;
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * (p2.x - p1.x);
        const projY = p1.y + t * (p2.y - p1.y);
        const dist = Math.hypot(worldX - projX, worldY - projY);
        if (dist < minDistance) {
          minDistance = dist;
          closestLink = link;
        }
      }
    }
    return closestLink;
  }


  // Hit test for conduits / canaletas
  getConduitAtWorld(worldX, worldY) {
    if (!this.engine.conduits) return null;
    const z = this.getEffectiveZoom();
    const threshold = 18 / Math.max(z, 0.5);
    for (const conduit of this.engine.conduits.values()) {
      const pts = conduit.points || [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
        if (l2 === 0) continue;
        let t = ((worldX - p1.x) * (p2.x - p1.x) + (worldY - p1.y) * (p2.y - p1.y)) / l2;
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * (p2.x - p1.x);
        const projY = p1.y + t * (p2.y - p1.y);
        const dist = Math.hypot(worldX - projX, worldY - projY);
        if (dist <= threshold) {
          return conduit;
        }
      }
    }
    return null;
  }

  // Didactic Cable Advisor for Students
  getCableAdvisorAdvice(srcNode, dstNode, cableType) {
    if (!srcNode || !dstNode) return { advice: '', isOptimal: true };
    const isSrcHost = srcNode.layer === 7 || srcNode.type.includes('pc') || srcNode.type.includes('laptop') || srcNode.type.includes('server');
    const isDstHost = dstNode.layer === 7 || dstNode.type.includes('pc') || dstNode.type.includes('laptop') || dstNode.type.includes('server');
    const isSrcSwitch = srcNode.type.includes('switch') && !srcNode.type.includes('l3');
    const isDstSwitch = dstNode.type.includes('switch') && !dstNode.type.includes('l3');
    const isSrcRouter = srcNode.type.includes('router') || srcNode.type.includes('l3');
    const isDstRouter = dstNode.type.includes('router') || dstNode.type.includes('l3');

    if (isSrcHost && isDstHost) {
      if (cableType === 'crossover') {
        return { advice: 'Óptimo: Cable Cruzado (Crossover) correcto para enlazar 2 PCs/Hosts directamente.', isOptimal: true };
      } else {
        return { advice: 'Didáctico: Dos equipos iguales (PC a PC) en Cisco requieren Cable Cruzado (Crossover).', isOptimal: false, recommended: 'crossover' };
      }
    }

    if (isSrcSwitch && isDstSwitch) {
      if (cableType === 'crossover' || cableType === 'fiber') {
        return { advice: 'Óptimo: Conexión troncal entre Switches con Cable Cruzado o Fibra.', isOptimal: true };
      } else {
        return { advice: 'Didáctico: Conectar dos Switches entre sí requiere Cable Cruzado o Fibra Óptica.', isOptimal: false, recommended: 'crossover' };
      }
    }

    if (isSrcRouter && isDstRouter) {
      if (cableType === 'serial' || cableType === 'crossover') {
        return { advice: 'Óptimo: Enlace Router a Router WAN con Serial o Ethernet Cruzado.', isOptimal: true };
      }
    }

    if ((isSrcHost || isSrcRouter) && isDstSwitch) {
      if (cableType === 'straight') {
        return { advice: 'Óptimo: Cable Directo (Straight-Through) correcto entre Host/Router y Switch.', isOptimal: true };
      } else {
        return { advice: 'Didáctico: Dispositivos de diferente capa (Host a Switch) usan Cable Directo.', isOptimal: false, recommended: 'straight' };
      }
    }

    if (isSrcSwitch && (isDstHost || isDstRouter)) {
      if (cableType === 'straight') {
        return { advice: 'Óptimo: Cable Directo (Straight-Through) correcto entre Switch y Host/Router.', isOptimal: true };
      } else {
        return { advice: 'Didáctico: Dispositivos de diferente capa (Switch a Host) usan Cable Directo.', isOptimal: false, recommended: 'straight' };
      }
    }

    return { advice: 'Enlace compatible entre interfaces de red.', isOptimal: true };
  }

  isModificationBlocked() {
    return Boolean(this.isReadOnly || this.isLockedByBroadcast);
  }

  canMoveNodes() {
    return !this.isModificationBlocked() && (!window.collaborationEngine || window.collaborationEngine.canUserPerform('canMoveNodes'));
  }

  canAddNodes() {
    return !this.isModificationBlocked() && (!window.collaborationEngine || window.collaborationEngine.canUserPerform('canAddNodes'));
  }

  canConnectCables() {
    return !this.isModificationBlocked() && (!window.collaborationEngine || window.collaborationEngine.canUserPerform('canConnectCables'));
  }

  _notifyModificationBlocked(customMsg = null) {
    const msg = customMsg || (this.isLockedByBroadcast
      ? '📡 Clase explicativa del docente activa: El lienzo está en modo observación.'
      : (this.isReadOnly
        ? '🔒 Modo Supervisión Docente (Solo Lectura): Puedes inspeccionar equipos y hacer pruebas de red, pero no modificar la topología.'
        : '🔒 El anfitrión de la sala restringió este permiso de edición.'));
    window.app?._showToast?.(msg, 'warning');
  }

  initEvents() {
    window.addEventListener('resize', () => this.resizeCanvas());

    // ---- MOUSE DOWN ----
    this.canvas.addEventListener('mousedown', (e) => {
      // Blur active input or search bar so hotkeys (Delete/Backspace) work immediately
      if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      // Hide context menu
      const ctxMenu = document.getElementById('canvas-context-menu');
      if (ctxMenu) ctxMenu.classList.add('hidden');

      const rect = this.canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const worldPos = this.screenToWorld(screenX, screenY);

      // Right-click context menu
      if (e.button === 2) {
        const clickedNode = this.getNodeAtScreen(screenX, screenY);
        const clickedConduit = this.getConduitAtWorld(worldPos.x, worldPos.y);
        if (clickedConduit && !clickedNode) {
          this.selectedConduitId = clickedConduit.id;
          window.app?.openConduitModal(clickedConduit);
          this.render();
          return;
        }

        e.preventDefault();
        if (window.app) window.app.showContextMenu(e.clientX, e.clientY, clickedNode, worldPos.x, worldPos.y);
        return;
      }

      if (e.button !== 0) return;

      // Check if user clicked an interface connection LED dot to switch port dynamically
      // (only when outside the device's inner body so clicking a 3D device never triggers port switcher)
      const hitNodeForCheck = this.getNodeAtScreen(screenX, screenY);
      const endpointClick = this.getLinkEndpointAtWorld(worldPos.x, worldPos.y);
      if (endpointClick && !hitNodeForCheck && !this.activeCableType) {
        if (!this.canConnectCables()) {
          this._notifyModificationBlocked();
          return;
        }
        this.showPortSwitcherPopover(endpointClick, e.clientX, e.clientY);
        return;
      }

      // Check if user clicked an in-flight packet envelope in Simulation Mode
      if (this.engine && this.engine.packetQueue && this.engine.packetQueue.length > 0) {
        const effZoom = this.getEffectiveZoom();
        for (const pkt of this.engine.packetQueue) {
          const srcNode = this.engine.nodes.get(pkt.currentNodeId || pkt.srcNodeId);
          const dstNode = this.engine.nodes.get(pkt.dstNodeId);
          if (srcNode && dstNode) {
            const p = Math.max(0, Math.min(1, pkt.progress || 0));
            const px = srcNode.x + (dstNode.x - srcNode.x) * p;
            const py = srcNode.y + (dstNode.y - srcNode.y) * p;
            if (Math.hypot(worldPos.x - px, worldPos.y - py) <= 18 / effZoom) {
              if (window.app) {
                window.app.openDrawerTab('packet-inspector');
                window.app.renderPacketDetails(pkt);
                window.app._showToast(`PDU #${pkt.id || 1} seleccionado (${pkt.type || 'ICMP'})`, 'info');
              }
              return;
            }
          }
        }
      }

      // Primary Left-Click: Inspect Wi-Fi coverage wave ring on click
      if (this.wifiEngine && this.wifiEngine.enabled) {
        const clickedRing = this.wifiEngine.inspectClickedWifi(worldPos.x, worldPos.y, this.blueprintManager, screenX, screenY);
        if (clickedRing) {
          this.wifiEngine.selectedCircumference = clickedRing;
          this.render();
          return;
        } else if (!this.getNodeAtScreen(screenX, screenY)) {
          // Clicked on empty canvas: dismiss pinned Wi-Fi ring HUD
          this.wifiEngine.selectedCircumference = null;
        }
      }

      // Calibration click for blueprint real-world scale
      if (this.blueprintManager && this.blueprintManager.isCalibrating) {
        if (this.blueprintManager.handleCalibrationClick(worldPos.x, worldPos.y)) {
          return;
        }
      }

      // --- CABLE MODE WITH INTERMEDIATE WAYPOINTS (BEND CORNERS) ---
      if (this.activeCableType) {
        if (!this.canConnectCables()) {
          this.cancelCableMode();
          this._notifyModificationBlocked();
          return;
        }
        const clickedNode = this.getNodeAtScreen(screenX, screenY);
        if (clickedNode) {
          if (!this.cableSourceNode) {
            this.cableSourceNode = clickedNode;
            this.pendingWaypoints = [];
            this._lastHoveredTargetId = null;
            const spec = (typeof getCableSpec === 'function')
              ? getCableSpec(this.activeCableType)
              : (CABLE_TYPES[this.activeCableType] || { name: this.activeCableType, color: '#e07a1e' });
            this.setCableBanner(`<span>Origen: <strong style="color:var(--blender-orange)">${clickedNode.name}</strong> (${spec.name}). Haz clic para fijar <strong>esquinas/vértices</strong> o en el <strong>equipo destino</strong>.</span>`);
          } else if (this.cableSourceNode.id !== clickedNode.id) {
            const srcNodeId = this.cableSourceNode.id;
            const dstNodeId = clickedNode.id;
            const cableType = this.activeCableType;
            const waypoints = this.pendingWaypoints ? [...this.pendingWaypoints] : [];
            this.cancelCableMode();
            this.cancelConduitMode();
            this.selectedConduitId = null;
            if (window.app) {
              window.app.openPortModal(srcNodeId, dstNodeId, cableType, waypoints);
            }
          }
        } else if (this.cableSourceNode) {
          // User clicked on empty canvas: add intermediate corner (waypoint)
          if (!this.pendingWaypoints) this.pendingWaypoints = [];
          this.pendingWaypoints.push({ x: Math.round(worldPos.x), y: Math.round(worldPos.y) });

          let distPx = 0;
          let prev = { x: this.cableSourceNode.x, y: this.cableSourceNode.y };
          for (const wp of this.pendingWaypoints) {
            distPx += Math.hypot(wp.x - prev.x, wp.y - prev.y);
            prev = wp;
          }
          const meters = this.blueprintManager ? this.blueprintManager.pixelsToMeters(distPx) : (distPx / 20).toFixed(1);
          this.setCableBanner(`<span>Vértice #${this.pendingWaypoints.length} fijado (Distancia: <strong style="color:#38bdf8">${meters}m</strong>). Haz clic para más esquinas o en el <strong>equipo destino</strong>. (Backspace para deshacer)</span>`);
        }
        return;
      }

      // --- CONDUIT DRAWING MODE (Canaleta PVC / Tubo Conduit EMT) ---
      if (this.activeConduitType) {
        if (!this.canAddNodes()) {
          this.cancelConduitMode();
          this._notifyModificationBlocked();
          return;
        }
        if (!this.pendingConduitPoints) this.pendingConduitPoints = [];
        const newPt = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
        this.pendingConduitPoints.push(newPt);

        const count = this.pendingConduitPoints.length;
        const name = this.activeConduitType === 'conduit_emt' ? 'Tubo Conduit EMT 3/4"' : 'Canaleta PVC 40x25mm';

        if (count === 1) {
          this.setCableBanner(`<span>Inicio de <strong style="color:var(--blender-orange)">${name}</strong> fijado. Haz clic en el <strong>siguiente punto / esquina</strong>.</span>
            <button id="btn-cancel-conduit-banner" class="tb-btn" style="height:22px;line-height:20px;padding:0 8px;font-size:11px;background:#7f1d1d;color:#fca5a5;border:1px solid #ef4444;cursor:pointer;">✕ Cancelar</button>
          `);
          document.getElementById('btn-cancel-conduit-banner')?.addEventListener('click', () => this.cancelConduitMode());
        } else {
          let distPx = 0;
          for (let i = 0; i < count - 1; i++) {
            distPx += Math.hypot(this.pendingConduitPoints[i + 1].x - this.pendingConduitPoints[i].x, this.pendingConduitPoints[i + 1].y - this.pendingConduitPoints[i].y);
          }
          const meters = this.blueprintManager ? this.blueprintManager.pixelsToMeters(distPx) : (distPx / 20).toFixed(1);
          this.setCableBanner(`<span>Tramo #${count} de <strong style="color:var(--blender-orange)">${name}</strong> (${meters}m). Haz clic para más esquinas o finaliza el tramo.</span>
            <button id="btn-finish-conduit-banner" class="tb-btn" style="height:22px;line-height:20px;padding:0 8px;font-size:11px;background:#166534;color:#86efac;border:1px solid #22c55e;font-weight:700;cursor:pointer;margin-right:4px;">✓ Finalizar Tramo</button>
            <button id="btn-cancel-conduit-banner" class="tb-btn" style="height:22px;line-height:20px;padding:0 8px;font-size:11px;background:#7f1d1d;color:#fca5a5;border:1px solid #ef4444;cursor:pointer;">✕ Cancelar</button>
          `);
          document.getElementById('btn-finish-conduit-banner')?.addEventListener('click', () => {
            const type = this.activeConduitType;
            const pts = [...this.pendingConduitPoints];
            this.cancelConduitMode();
            window.app?.finishConduit(type, pts);
          });
          document.getElementById('btn-cancel-conduit-banner')?.addEventListener('click', () => this.cancelConduitMode());
        }
        this.render();
        return;
      }

      const clickedNode = this.getNodeAtScreen(screenX, screenY);

      // Delete Tool
      if (window.app?.activeTool === 'delete') {
        if (this.isModificationBlocked() || !this.canAddNodes()) {
          this._notifyModificationBlocked();
          return;
        }
        if (clickedNode) {
          window.app.deleteNode(clickedNode.id);
          return;
        }

        const clickedEmi = this.getEmiSourceAtWorld(worldPos.x, worldPos.y);
        if (clickedEmi) {
          this.engine.deleteEmiSource(clickedEmi.id);
          window.app?._showToast('🗑 Fuente de Ruido EMI eliminada.', 'info');
          this.render();
          return;
        }
        const clickedConduit = this.getConduitAtWorld(worldPos.x, worldPos.y);
        if (clickedConduit) {
          this.engine.deleteConduit(clickedConduit.id);
          this.render();
          return;
        }
        const clickedLink = this.getLinkAtWorld(worldPos.x, worldPos.y);
        if (clickedLink) {
          window.app.deleteLink(clickedLink.id);
          return;
        }
        if (this.engine.notes) {
          const clickedNote = this.engine.notes.find(n => Math.hypot(n.x - worldPos.x, n.y - worldPos.y) < 35);
          if (clickedNote) {
            this.engine.deleteNote(clickedNote.id);
            window.app.saveUndoSnapshot();
            window.app._showToast('🗑 Nota eliminada.', 'info');
            return;
          }
        }
        return;
      }

      // Cut / Toggle Link Fault Tool (Simulación de Falla Física en Cable)
      if (window.app?.activeTool === 'cut-link') {
        if (this.isModificationBlocked() || !this.canConnectCables()) {
          this._notifyModificationBlocked();
          return;
        }
        const clickedLink = this.getLinkAtWorld(worldPos.x, worldPos.y);
        if (clickedLink) {
          const isFault = this.engine.toggleLinkFault(clickedLink.id);
          this.draw();
          const fromNode = this.engine.nodes.get(clickedLink.srcNodeId)?.name || 'N1';
          const toNode = this.engine.nodes.get(clickedLink.dstNodeId)?.name || 'N2';
          if (isFault) {
            window.app?._showToast(`✂️ Enlace cortado: ${fromNode} (${clickedLink.srcPort}) ↔ ${toNode} (${clickedLink.dstPort}). Simulación de falla física activa.`, 'warning');
          } else {
            window.app?._showToast(`🔌 Enlace restablecido: ${fromNode} ↔ ${toNode}. STP convergiendo a Forwarding.`, 'success');
          }
          window.app?.updateDiagnosticsUI?.();
          return;
        }
      }

      // Inspect Tool
      if (window.app?.activeTool === 'inspect' && clickedNode) {
        window.app.openDeviceDialog(clickedNode);
        return;
      }

      // Note / Direct Transparent Text Tool (replaces legacy yellow sticky note)
      if (window.app?.activeTool === 'note') {
        if (this.isModificationBlocked() || !this.canAddNodes()) {
          this._notifyModificationBlocked();
          return;
        }
        if (window.canvasTextAndTables && typeof window.canvasTextAndTables.addTextAt === 'function') {
          window.canvasTextAndTables.addTextAt(Math.round(worldPos.x), Math.round(worldPos.y), '', true);
          window.app.activeTool = 'select';
          document.querySelectorAll('.ws-tool-btn').forEach(b => b.classList.remove('active'));
          document.getElementById('tool-select')?.classList.add('active');
        }
        return;
      }

      if (clickedNode) {
        const isSelected = this.selectedNodes.has(clickedNode.id);

        if (e.shiftKey) {
          // Shift+click: toggle this node in multi-selection
          if (isSelected) {
            this.selectedNodes.delete(clickedNode.id);
          } else {
            this.selectedNodes.add(clickedNode.id);
          }
          if (window.app) window.app.onNodeSelected(clickedNode, true);
        } else {
          if (!isSelected) {
            // Click on unselected node: select only this one
            this.selectedNodes.clear();
            this.selectedNodes.add(clickedNode.id);
            if (window.app) window.app.onNodeSelected(clickedNode, false);
          }
          // If already selected (single or multi), start dragging all selected (only if move permission allowed)
          if (this.canMoveNodes()) {
            this.isDraggingSelection = true;
            this.dragStartWorldX = worldPos.x;
            this.dragStartWorldY = worldPos.y;
            this.selectionDragOffsets.clear();
            this.selectedNodes.forEach(id => {
              const n = this.engine.nodes.get(id);
              if (n) this.selectionDragOffsets.set(id, { dx: n.x - worldPos.x, dy: n.y - worldPos.y });
            });
            window.canvasTextAndTables?.beginGroupDrag?.(worldPos.x, worldPos.y);
          }
        }
      } else {
        const clickedEmi = this.getEmiSourceAtWorld(worldPos.x, worldPos.y);
        if (clickedEmi) {
          this.selectedEmiId = clickedEmi.id;
          this.selectedConduitId = null;
          this.selectedNodes.clear();
          if (this.canMoveNodes()) {
            this.isDraggingEmi = true;
            this.draggedEmi = clickedEmi;
            this.dragEmiStartX = worldPos.x;
            this.dragEmiStartY = worldPos.y;
            this.dragEmiOrigX = clickedEmi.x;
            this.dragEmiOrigY = clickedEmi.y;
          }
          this.render();
          return;
        }
        this.selectedEmiId = null;
        const clickedConduit = this.getConduitAtWorld(worldPos.x, worldPos.y);
        if (clickedConduit) {
          this.selectedConduitId = clickedConduit.id;
          // Open conduit modal immediately on click without intrusive toasts
          window.app?.openConduitModal(clickedConduit);
          this.render();
          return;
        }
        this.selectedConduitId = null;
        // Click on empty canvas
        if (!e.shiftKey) {
          this.selectedNodes.clear();
          window.canvasTextAndTables?.clearSelection?.();
          if (window.app) window.app.onNodeDeselected();
        }
        // Begin box-select or pan
        if (e.shiftKey) {
          // Shift + drag on empty space = box select
          this.isBoxSelecting = true;
          this.boxSelectStart = { x: worldPos.x, y: worldPos.y };
          this.boxSelectCurrent = { x: worldPos.x, y: worldPos.y };
        } else {
          this.isPanning = true;
          this.startPanX = screenX - this.panX;
          this.startPanY = screenY - this.panY;
        }
      }
    });
    // ---- MOUSE MOVE ----
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const worldPos = this.screenToWorld(screenX, screenY);
      this.mouseWorldX = worldPos.x;
      this.mouseWorldY = worldPos.y;
      this.mouseScreenX = screenX;
      this.mouseScreenY = screenY;
      this.mouseWorldPos = { x: worldPos.x, y: worldPos.y };

      // Wi-Fi RF Inspection on hover
      if (this.wifiEngine) {
        this.wifiEngine.inspectHoveredWifi(worldPos.x, worldPos.y, this.blueprintManager);
      }

      // Handle active node dragging
      if (this.isDraggingSelection) {
        this._linkPtsCache = null;
        this.selectedNodes.forEach(id => {
          const n = this.engine.nodes.get(id);
          const offset = this.selectionDragOffsets.get(id);
          if (n && offset) {
            n.x = Math.round(worldPos.x + offset.dx);
            n.y = Math.round(worldPos.y + offset.dy);
            if (window.app && typeof window.app.syncTransformInputs === 'function') {
              window.app.syncTransformInputs(n);
            }
          }
        });
        window.canvasTextAndTables?.applyGroupDrag?.(worldPos.x, worldPos.y);
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      // Handle dragging EMI source
      if (this.isDraggingEmi && this.draggedEmi) {
        this.draggedEmi.x = Math.round(this.dragEmiOrigX + (worldPos.x - this.dragEmiStartX));
        this.draggedEmi.y = Math.round(this.dragEmiOrigY + (worldPos.y - this.dragEmiStartY));
        this.canvas.style.cursor = 'grabbing';
        this.render();
        return;
      }

      // Handle canvas panning
      if (this.isPanning) {
        this.panX = screenX - this.startPanX;
        this.panY = screenY - this.startPanY;
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      // Handle rubber-band box select
      if (this.isBoxSelecting) {
        this.boxSelectCurrent = { x: worldPos.x, y: worldPos.y };
        this.canvas.style.cursor = 'crosshair';
        return;
      }

      const hovered = this.getNodeAtScreen(screenX, screenY);

      if (this.activeCableType) {
        if (hovered && hovered !== this.cableSourceNode) {
          if (hovered.id !== this._lastHoveredTargetId) {
            this._lastHoveredTargetId = hovered.id;
            const targetColor = hovered.color || '#38bdf8';
            this.setCableBanner(`
              <span>Conectar a: <strong style="color:${targetColor}">${hovered.name}</strong> (${hovered.modelName || hovered.type}). Haz clic para elegir interfaz.</span>
            `);
          }
        } else if (this.cableSourceNode && !hovered && this._lastHoveredTargetId) {
          this._lastHoveredTargetId = null;
          const spec = (typeof getCableSpec === 'function') ? getCableSpec(this.activeCableType) : (CABLE_TYPES[this.activeCableType] || { name: this.activeCableType, color: '#e07a1e' });
          this.setCableBanner(`<span>Origen: <strong style="color:var(--blender-orange)">${this.cableSourceNode.name}</strong> (${spec.name}). Haz clic en el <strong>segundo dispositivo (destino)</strong>.</span>`);
        }
      } else if (this.activeConduitType) {
        this.canvas.style.cursor = 'crosshair';
      } else if (hovered) {
        this.canvas.style.cursor = 'pointer';
        this.hoveredLink = null;
      } else {
        const hoveredConduit = this.getConduitAtWorld(worldPos.x, worldPos.y);
        this.hoveredConduit = hoveredConduit;
        if (hoveredConduit) {
          // Over conduit: cables inside are protected and not directly hovered
          this.hoveredLink = null;
          this.canvas.style.cursor = 'pointer';
        } else {
          this.hoveredLink = this.getLinkAtWorld(worldPos.x, worldPos.y);
          this.canvas.style.cursor = this.hoveredLink ? 'pointer' : 'default';
        }
      }
    });
    // ---- DOUBLE CLICK: Open device dialog ----
    this.canvas.addEventListener('dblclick', (e) => {
      if (this.activeConduitType && this.pendingConduitPoints && this.pendingConduitPoints.length >= 2) {
        const type = this.activeConduitType;
        const pts = [...this.pendingConduitPoints];
        this.cancelConduitMode();
        window.app?.finishConduit(type, pts);
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const worldPos = this.screenToWorld(screenX, screenY);
      const clickedNode = this.getNodeAtScreen(screenX, screenY);
      if (clickedNode && window.app) {
        window.app.openDeviceDialog(clickedNode);
        return;
      }
      const clickedConduit = this.getConduitAtWorld(worldPos.x, worldPos.y);
      if (clickedConduit && window.app) {
        window.app.openConduitModal(clickedConduit);
        return;
      }
    });

    // ---- MOUSE UP ----
    window.addEventListener('mouseup', (e) => {
      this.isDraggingEmi = false;
      this.draggedEmi = null;
      if (this.isBoxSelecting && this.boxSelectStart && this.boxSelectCurrent) {
        this._finishBoxSelect(e.shiftKey);
      }
      if (this.isDraggingSelection || this.isPanning) {
        if (window.app && typeof window.app.resetConsecutiveSpawn === 'function') {
          window.app.resetConsecutiveSpawn();
        }
      }
      if (this.isDraggingSelection) {
        window.canvasTextAndTables?.endGroupDrag?.();
        window.collaborationEngine?.pushLocalTopologyChange?.();
      }
      this.isDraggingSelection = false;
      this.selectionDragOffsets.clear();
      this.isPanning = false;
      this.isBoxSelecting = false;
      this.boxSelectStart = null;
      this.boxSelectCurrent = null;
    });

    // ---- WHEEL: Zoom (Strictly Centered on Mouse Cursor) ----
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.12 : (1 / 1.12);
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // 1. Exact world coordinates under the mouse cursor BEFORE zooming
      const worldPos = this.screenToWorld(mouseX, mouseY);

      // 2. Clamp new zoom level
      const newZoom = Math.min(Math.max(0.15, this.zoom * zoomFactor), 5.0);
      this.zoom = newZoom;

      // 3. Re-anchor pan so that the world point remains exactly under (mouseX, mouseY)
      const newEffZoom = this.getEffectiveZoom();
      this.panX = mouseX - worldPos.x * newEffZoom;
      this.panY = mouseY - worldPos.y * newEffZoom;

      this._updateZoomHud();
      this.render();
    }, { passive: false });

    // ---- GIZMO RESET ----
    const gizmo = document.getElementById('btn-gizmo-reset');
    if (gizmo) {
      gizmo.addEventListener('click', () => {
        this.centerOrigin();
      });
    }

    // ---- KEYBOARD SHORTCUTS (DYNAMIC & RECONFIGURABLE) ----
    window.addEventListener('keydown', (e) => {
      // Helper to match custom or default shortcut
      const matchShortcut = (actionId, defaultCheck) => {
        if (window.authManager && typeof window.authManager.getCustomShortcuts === 'function') {
          const sc = window.authManager.getCustomShortcuts()[actionId];
          if (sc && sc.combo) {
            const parts = sc.combo.split('+').map(p => p.trim().toUpperCase());
            const hasCtrl = parts.includes('CTRL');
            const hasAlt = parts.includes('ALT');
            const hasShift = parts.includes('SHIFT');
            const mainKey = parts.filter(p => !['CTRL', 'ALT', 'SHIFT'].includes(p))[0];
            const eventKey = (e.key === ' ' ? 'SPACE' : e.key).toUpperCase();

            if (hasCtrl !== (e.ctrlKey || e.metaKey)) return false;
            if (hasAlt !== e.altKey) return false;
            if (hasShift !== e.shiftKey) return false;
            return mainKey === eventKey;
          }
        }
        return defaultCheck();
      };
      if (e.key === "Enter" && this.activeConduitType && this.pendingConduitPoints && this.pendingConduitPoints.length >= 2) {
        e.preventDefault();
        const type = this.activeConduitType;
        const pts = [...this.pendingConduitPoints];
        this.cancelConduitMode();
        window.app?.finishConduit(type, pts);
        return;
      }

      // Undo last waypoint when routing cable
      if (this.activeCableType && this.pendingWaypoints && this.pendingWaypoints.length > 0 && e.key === 'Backspace' && !this._isInputFocused()) {
        e.preventDefault();
        this.pendingWaypoints.pop();
        let distPx = 0;
        let prev = { x: this.cableSourceNode.x, y: this.cableSourceNode.y };
        for (const wp of this.pendingWaypoints) {
          distPx += Math.hypot(wp.x - prev.x, wp.y - prev.y);
          prev = wp;
        }
        const meters = this.blueprintManager ? this.blueprintManager.pixelsToMeters(distPx) : (distPx / 20).toFixed(1);
        this.setCableBanner(`<span>Vértice eliminado. Vértices restantes: ${this.pendingWaypoints.length} (${meters}m).</span>`);
        return;
      }

      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m => m.classList.add('hidden'));
        document.getElementById('canvas-context-menu')?.classList.add('hidden');
        this.cancelCableMode();
        this.cancelConduitMode();
        this.selectedConduitId = null;
        this.selectedNodes.clear();
        this.isBoxSelecting = false;
        if (window.app) window.app.onNodeDeselected();
      }

      // Ctrl+C - Copy
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        if (window.app) window.app.copySelectedNodes();
      }

      // Ctrl+V - Paste
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        if (window.app) window.app.pasteNodes();
      }

      // Ctrl+D - Duplicate (like Packet Tracer)
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        if (window.app) window.app.duplicateSelectedNodes();
      }

      // Delete / Supr - Delete selected nodes (ONLY when NOT typing in any input/text/table and NOT editing/selecting text box)
      const isDeleteKey = e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Supr' || e.key === 'Del' || e.code === 'Delete' || e.code === 'Backspace';
      const isEditingRichText = Boolean(window.canvasTextAndTables?.editingTextId || window.canvasTextAndTables?.editingTableId || window.canvasTextAndTables?.selectedId);
      if (isDeleteKey && !this._isInputFocused() && !isEditingRichText) {
        if (this.selectedEmiId) {
          e.preventDefault();
          this.engine.deleteEmiSource(this.selectedEmiId);
          this.selectedEmiId = null;
          this.render();
          window.app?._showToast("🗑 Fuente de Ruido EMI eliminada.", "info");
          return;
        }
        if (this.selectedConduitId) {
          e.preventDefault();
          this.engine.deleteConduit(this.selectedConduitId);
          this.selectedConduitId = null;
          this.render();
          window.app?._showToast("🗑️ Canalización eliminada. Cables liberados.", "info");
          return;
        }
        e.preventDefault();
        if (window.app && typeof window.app.deleteSelectedNodes === 'function') {
          window.app.deleteSelectedNodes();
        } else if (this.selectedNodes && this.selectedNodes.size > 0) {
          const ids = Array.from(this.selectedNodes);
          ids.forEach(id => this.engine.removeNode(id));
          this.selectedNodes.clear();
          this.draw();
        }
      }

      const activeEl = document.activeElement;
      const isTextEditing = Boolean(activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT' || activeEl.isContentEditable));

      // Ctrl+A - Select All (only on canvas, never when typing in text/input)
      if (!isTextEditing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        this.selectedNodes.clear();
        this.engine.nodes.forEach(n => this.selectedNodes.add(n.id));
        if (window.app) window.app.updateOutlinerUI();
      }
      // Ctrl+Z - Undo (let native text undo restore deleted words inside text/table editing!)
      if (!isTextEditing && matchShortcut('undo', () => (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey)) {
        e.preventDefault();
        if (window.app && typeof window.app.undo === 'function') window.app.undo();
      }

      // Ctrl+Y or Ctrl+Shift+Z - Redo
      if (!isTextEditing && matchShortcut('redo', () => (e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')))) {
        e.preventDefault();
        if (window.app && typeof window.app.redo === 'function') window.app.redo();
      }

      // Ctrl+S - Save
      if (matchShortcut('save', () => (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's')) {
        e.preventDefault();
        document.getElementById('menu-save')?.click();
      }

      // Ctrl+O - Open
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        document.getElementById('menu-open')?.click();
      }

      // Ctrl+N - New
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        document.getElementById('menu-new')?.click();
      }

      // Ctrl+P - PDU Ping tool (requires Ctrl so typing plain letters never triggers tools)
      if (!this._isInputFocused() && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        document.getElementById('tool-pdu-simple')?.click();
      }

      // Ctrl+Shift+N - Note tool (requires Ctrl so typing plain letters never triggers tools)
      if (!this._isInputFocused() && (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        document.getElementById('tool-note')?.click();
      }
    });

    // ---- DRAG AND DROP FROM DOCK ----
    this.canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });
    this.canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const key = e.dataTransfer.getData('text/plain');
      if (key === 'conduit:emi_source') {
        const rect = this.canvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const worldPos = this.screenToWorld(screenX, screenY);
        this.engine.addEmiSource({ x: Math.round(worldPos.x), y: Math.round(worldPos.y) });
        window.app?._showToast('⚡ Fuente de Ruido EMI (Motor/Transformador) colocada en el plano.', 'warning');
        this.render();
        return;
      }
      if (key && key.startsWith('conduit:')) {
        const cType = key.split(':')[1] || 'raceway_pvc';
        const rect = this.canvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const worldPos = this.screenToWorld(screenX, screenY);
        const halfL = 80;
        const p1 = { x: Math.round(worldPos.x - halfL), y: Math.round(worldPos.y) };
        const p2 = { x: Math.round(worldPos.x + halfL), y: Math.round(worldPos.y) };
        window.app?.finishConduit(cType, [p1, p2]);
        const name = (cType === 'conduit_emt') ? 'Tubo Conduit EMT 3/4"' : 'Canaleta PVC 40x25mm';
        window.app?._showToast(`🛡️ ${name} colocado en el plano.`, 'success');
        return;
      }
      if (key && window.app && typeof DEVICE_TYPES !== 'undefined' && DEVICE_TYPES[key]) {
        const rect = this.canvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const worldPos = this.screenToWorld(screenX, screenY);
        window.app.spawnNodeAt(key, Math.round(worldPos.x), Math.round(worldPos.y));
      }
    });

    // Prevent browser context menu on canvas
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _isInputFocused() {
    const el = document.activeElement;
    if (!el) return false;
    return Boolean(
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable ||
      el.closest?.('[contenteditable="true"]')
    );
  }
  _finishBoxSelect(addToExisting) {
    if (!this.boxSelectStart || !this.boxSelectCurrent) return;
    const minX = Math.min(this.boxSelectStart.x, this.boxSelectCurrent.x);
    const maxX = Math.max(this.boxSelectStart.x, this.boxSelectCurrent.x);
    const minY = Math.min(this.boxSelectStart.y, this.boxSelectCurrent.y);
    const maxY = Math.max(this.boxSelectStart.y, this.boxSelectCurrent.y);

    if (!addToExisting) this.selectedNodes.clear();

    this.engine.nodes.forEach(node => {
      if (node.x >= minX && node.x <= maxX && node.y >= minY && node.y <= maxY) {
        this.selectedNodes.add(node.id);
      }
    });
    window.canvasTextAndTables?.selectInWorldBox?.(minX, maxX, minY, maxY, addToExisting);

    if (window.app) window.app.updateOutlinerUI();
  }

  setCableBanner(htmlContent) {
    const banner = document.getElementById('cable-status-banner');
    if (!banner) return;
    banner.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        ${htmlContent}
      </div>
      <button class="btn-cancel-cable" id="btn-cancel-cable">Cancelar (Esc)</button>
    `;
    document.getElementById('btn-cancel-cable')?.addEventListener('click', () => {
      this.cancelCableMode();
      this.cancelConduitMode();
    });
    banner.classList.remove('hidden');
  }

  startCableMode(cableTypeId) {
    this.activeCableType = cableTypeId;
    this.activeConduitType = null;
    this.cableSourceNode = null;
    this.pendingWaypoints = [];
    this._lastHoveredTargetId = null;
    const spec = (typeof getCableSpec === 'function') ? getCableSpec(cableTypeId) : (CABLE_TYPES[cableTypeId] || { name: cableTypeId, color: '#e07a1e' });
    this.setCableBanner(`<span>Conectando: <strong style="color:${spec.color || 'var(--blender-orange)'}">${spec.name}</strong>. Haz clic en el <strong>primer dispositivo (origen)</strong>.</span>`);
  }


  startConduitMode(conduitType) {
    this.activeConduitType = conduitType;
    this.pendingConduitPoints = [];
    this.activeCableType = null;
    this.selectedConduitId = null;
    if (this.canvas) this.canvas.style.cursor = 'crosshair';
    const name = conduitType === 'conduit_emt' ? 'Tubo Conduit EMT 3/4"' : (conduitType === 'cable_tray' ? 'Bandeja Portacables' : 'Canaleta PVC 40x25mm');
    this.setCableBanner(`<span>Trazando: <strong style="color:var(--blender-orange)">${name}</strong>. Haz clic en el plano para marcar inicio y esquinas.</span>
      <button id="btn-quick-center-conduit" class="tb-btn" style="height:22px;line-height:20px;padding:0 8px;font-size:11px;background:#0284c7;color:#fff;border:1px solid #38bdf8;font-weight:600;cursor:pointer;">Colocar en centro del plano</button>
    `);
    document.getElementById('btn-quick-center-conduit')?.addEventListener('click', () => {
      const center = this.screenToWorld(this.canvas.width / 2, this.canvas.height / 2);
      const p1 = { x: Math.round(center.x - 90), y: Math.round(center.y) };
      const p2 = { x: Math.round(center.x + 90), y: Math.round(center.y) };
      const cType = this.activeConduitType || conduitType;
      this.cancelConduitMode();
      window.app?.finishConduit(cType, [p1, p2]);
      window.app?._showToast(`🛡️ ${name} colocado en el centro del plano.`, 'success');
    });
  }

  cancelConduitMode() {
    this.activeConduitType = null;
    this.pendingConduitPoints = [];
    const banner = document.getElementById('cable-status-banner');
    if (banner) banner.classList.add('hidden');
    if (this.canvas) this.canvas.style.cursor = 'default';
    this.render();
  }


  drawEmiSources() {
    if (!this.engine.emiSources || this.engine.emiSources.size === 0) return;
    const ctx = this.ctx;
    const now = Date.now();
    const pulseOffset = (now / 45) % 25;

    for (const emi of this.engine.emiSources.values()) {
      if (!emi.active) continue;
      ctx.save();

      // 1. Radial pulsing magnetic gradient
      const rGrad = ctx.createRadialGradient(emi.x, emi.y, 10, emi.x, emi.y, emi.radius);
      rGrad.addColorStop(0.0, 'rgba(239, 68, 68, 0.28)');
      rGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.15)');
      rGrad.addColorStop(0.85, 'rgba(245, 158, 11, 0.05)');
      rGrad.addColorStop(1.0, 'rgba(245, 158, 11, 0.0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.arc(emi.x, emi.y, emi.radius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Animated expanding electromagnetic wave rings
      const numRings = 3;
      for (let k = 1; k <= numRings; k++) {
        const ringR = ((emi.radius / numRings) * k + pulseOffset) % emi.radius;
        ctx.beginPath();
        ctx.arc(emi.x, emi.y, Math.max(12, ringR), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Outer boundary ring
      ctx.beginPath();
      ctx.arc(emi.x, emi.y, emi.radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Central Industrial Motor / Transformer Box
      const boxW = 44, boxH = 44;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(emi.x - boxW / 2, emi.y - boxH / 2, boxW, boxH, 6);
      else ctx.rect(emi.x - boxW / 2, emi.y - boxH / 2, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      // Industrial hazard stripes on bottom edge
      ctx.fillStyle = '#eab308';
      ctx.fillRect(emi.x - boxW / 2 + 2, emi.y + boxH / 2 - 6, boxW - 4, 4);

      // Transformer coil / lightning icon in center
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', emi.x, emi.y - 1);

      // 4. Label Badge: "MOTOR / TRANSFORMADOR EMI" & Distance radius
      const emiMeters = this.blueprintManager
        ? parseFloat(this.blueprintManager.pixelsToMeters(emi.radius))
        : parseFloat((emi.radius / 20).toFixed(1));
      const badgeText = `⚡ EMI 60Hz: ${emi.name || 'Motor Trifásico'} (${emiMeters}m)`;
      ctx.font = 'bold 9.5px monospace';
      const tw = ctx.measureText(badgeText).width;
      const bw = tw + 14;
      const bh = 17;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(emi.x - bw / 2, emi.y + boxH / 2 + 4, bw, bh, 4);
      else ctx.rect(emi.x - bw / 2, emi.y + boxH / 2 + 4, bw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.fillText(badgeText, emi.x, emi.y + boxH / 2 + 12);

      ctx.restore();
    }
  }

  getEmiSourceAtWorld(worldX, worldY) {
    if (!this.engine.emiSources) return null;
    for (const emi of this.engine.emiSources.values()) {
      if (!emi.active) continue;
      const dist = Math.hypot(worldX - emi.x, worldY - emi.y);
      if (dist <= 36) return emi;
      // Also allow clicking the label badge directly beneath the EMI icon
      if (Math.abs(worldX - emi.x) <= 135 && worldY >= emi.y + 18 && worldY <= emi.y + 44) return emi;
    }
    return null;
  }

  drawConduits() {
    if (!this.engine.conduits) return;
    const ctx = this.ctx;

    // A. Draw finished conduits
    for (const conduit of this.engine.conduits.values()) {
      const pts = conduit.points || [];
      if (pts.length < 2) continue;

      ctx.save();
      const isSelected = (this.selectedConduitId === conduit.id);
      const isPVC = (conduit.type === 'raceway_pvc');

      if (isPVC) {
        // ===================================================================
        // CANALETA PVC: BARRA BLANCA RECTANGULAR LIMPIA
        // ===================================================================
        // 1. Sombra base sutil
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.lineCap = 'square';
        ctx.lineJoin = 'miter';
        ctx.lineWidth = 18;
        ctx.strokeStyle = isSelected ? '#ea7600' : 'rgba(0, 0, 0, 0.35)';
        ctx.stroke();

        // 2. Barra Blanca principal de PVC
        ctx.lineWidth = 15;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // 3. Línea longitudinal de tapa desmontable (ranura de ensamble)
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#e2e8f0';
        ctx.stroke();

        // 4. Esquinas y codos de unión de canaleta
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, 8, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = isSelected ? '#ea7600' : '#cbd5e1';
          ctx.stroke();
        }

        // 5. Cable canalizado en su interior y boquillas terminales
        const occCount = (conduit.cables || []).length;
        if (occCount > 0) {
          [pts[0], pts[pts.length - 1]].forEach(p => {
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
          });
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
          ctx.setLineDash([5, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

      } else {
        // ===================================================================
        // TUBO CONDUIT PVC / EMT: BARRA BLANCA CON EFECTO CILÍNDRICO 3D
        // ===================================================================
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i], p2 = pts[i + 1];
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          if (len === 0) continue;
          const nx = -dy / len;
          const ny = dx / len;
          const halfW = 8; // ancho 16px

          // Sombra inferior
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = 18;
          ctx.strokeStyle = isSelected ? '#ea7600' : 'rgba(0,0,0,0.4)';
          ctx.stroke();

          // Degradado transversal de tubo cilíndrico blanco
          const grad = ctx.createLinearGradient(
            p1.x - nx * halfW, p1.y - ny * halfW,
            p1.x + nx * halfW, p1.y + ny * halfW
          );
          grad.addColorStop(0.0, '#94a3b8'); // Sombra borde externo
          grad.addColorStop(0.2, '#e2e8f0'); // Curvatura cilíndrica
          grad.addColorStop(0.5, '#ffffff'); // Brillo especular central del cilindro
          grad.addColorStop(0.8, '#e2e8f0'); // Curvatura cilíndrica
          grad.addColorStop(1.0, '#64748b'); // Sombra opuesta

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = 15;
          ctx.strokeStyle = grad;
          ctx.stroke();
        }

        // Codos y uniones cilíndricas redondeadas
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, 8, 0, Math.PI * 2);
          const rGrad = ctx.createRadialGradient(pts[i].x - 2, pts[i].y - 2, 1, pts[i].x, pts[i].y, 8);
          rGrad.addColorStop(0.0, '#ffffff');
          rGrad.addColorStop(0.5, '#e2e8f0');
          rGrad.addColorStop(1.0, '#64748b');
          ctx.fillStyle = rGrad;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = isSelected ? '#ea7600' : '#475569';
          ctx.stroke();
        }

        // Terminales y cable interior alojado en tubo conduit
        const occCount = (conduit.cables || []).length;
        if (occCount > 0) {
          [pts[0], pts[pts.length - 1]].forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#e2e8f0';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#475569';
            ctx.stroke();
          });
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
          ctx.stroke();
        }
      }

      // Insignia métrica de canaleta (Longitud real en metros & capacidad)
      let conduitDistPx = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        conduitDistPx += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      }
      const conduitMeters = this.blueprintManager
        ? parseFloat(this.blueprintManager.pixelsToMeters(conduitDistPx))
        : parseFloat((conduitDistPx / 20).toFixed(1));
      conduit.lengthMeters = conduitMeters;

      const midTarget = conduitDistPx / 2;
      let accum = 0;
      let midX = (pts[0].x + pts[pts.length - 1].x) / 2;
      let midY = (pts[0].y + pts[pts.length - 1].y) / 2;
      for (let i = 0; i < pts.length - 1; i++) {
        const segDist = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        if (accum + segDist >= midTarget) {
          const t = (midTarget - accum) / (segDist || 1);
          midX = pts[i].x + t * (pts[i + 1].x - pts[i].x);
          midY = pts[i].y + t * (pts[i + 1].y - pts[i].y);
          break;
        }
        accum += segDist;
      }

      const occCount = (conduit.cables || []).filter(Boolean).length;
      const badgeText = occCount > 0
        ? `🛡️ ${conduitMeters}m (${occCount}/6)`
        : `📏 ${conduitMeters}m`;

      ctx.save();
      ctx.font = 'bold 9.5px monospace';
      const tw = ctx.measureText(badgeText).width;
      const bw = tw + 12;
      const bh = 17;
      ctx.fillStyle = isSelected ? 'rgba(234, 118, 0, 0.95)' : 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = isSelected ? '#fed7aa' : (isPVC ? '#ffffff' : '#94a3b8');
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(midX - bw / 2, midY - bh / 2, bw, bh, 4);
      else ctx.rect(midX - bw / 2, midY - bh / 2, bw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, midX, midY);
      ctx.restore();

      ctx.restore();
    }

    // B. Draw pending conduit during interactive drawing
    if (this.activeConduitType && this.pendingConduitPoints && this.pendingConduitPoints.length > 0) {
      const pts = [...this.pendingConduitPoints];
      if (this.mouseWorldPos) {
        pts.push(this.mouseWorldPos);
      }
      if (pts.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#ffffff';
        ctx.setLineDash([8, 4]);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  animate() {
    const parent = this.canvas.parentElement;
    if (parent && parent.clientWidth > 0 && parent.clientHeight > 0) {
      if (this.canvas.width !== parent.clientWidth || this.canvas.height !== parent.clientHeight) {
        this.canvas.width = parent.clientWidth;
        this.canvas.height = parent.clientHeight;
      }
    }

    if (this.canvas.width === 0 || this.canvas.height === 0) {
      requestAnimationFrame(() => this.animate());
      return;
    }

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    const effZoom = this.getEffectiveZoom();
    this.ctx.save();
    try {
      this.ctx.translate(this.panX, this.panY);
      this.ctx.scale(effZoom, effZoom);

      // 1. Architectural Blueprint (PDF/IMG base layer)
      if (this.blueprintManager) {
        this.blueprintManager.drawBlueprint(this.ctx);
      }

      // 2. Interactive Metric Grid (Drawn ON TOP of blueprint image)
      if (this.blueprintManager && (this.blueprintManager.showGrid || this.blueprintManager.showMetricGrid)) {
        this.blueprintManager.drawGrid(this.ctx, this.canvas.width, this.canvas.height, this.panX, this.panY, effZoom);
      } else {
        this.drawGrid();
      }

      // 4. Wi-Fi RF Propagation Waves & Heatmaps
      if (this.wifiEngine) {
        this.wifiEngine.drawCoverageWaves(this.ctx, this.blueprintManager);
      }

      // 5. Physical Network Elements
      this.drawEmiSources();
      this.drawLinks();
      this.drawConduits();
      this.drawActiveCableLine();
      this.drawNotes();
      this.drawNodes();
      this.drawPackets();
      this.drawBoxSelect();

      // Interactive CAD Snipping Overlay (Option A Crop Mode)
      if (window.app?.budgetAndZoneManager?.drawSnipOverlay) {
        window.app.budgetAndZoneManager.drawSnipOverlay(this.ctx);
      }
    } catch (err) {
      console.error('Error in canvas world render:', err);
    } finally {
      this.ctx.restore();
    }

    // Screen-space HUDs:
    // Scale bar legend (bottom-left)
    if (this.blueprintManager) {
      this.blueprintManager.drawScaleLegend(this.ctx, this.canvas.width, this.canvas.height);
    }

    // Link hover details
    this.drawHoveredLinkHUD();

    // Wi-Fi coverage hover inspector tooltip (dBm, mW, frequency, throughput)
    if (this.wifiEngine) {
      this.wifiEngine.drawSelectedTooltip(this.ctx, effZoom);
    }

    // Pixel-locked transform sync for transparent canvas texts & Word-style tables
    if (window.canvasTextAndTables && typeof window.canvasTextAndTables.syncWorldTransform === 'function') {
      window.canvasTextAndTables.syncWorldTransform(this.panX, this.panY, effZoom);
    }

    this.engine.stepSimulation(0.016);
    requestAnimationFrame(() => this.animate());
  }

  drawHoveredLinkHUD() {
    if (!this.hoveredLink || this.activeCableType) return;
    const link = this.hoveredLink;
    const srcNode = this.engine.nodes.get(link.srcNodeId);
    const dstNode = this.engine.nodes.get(link.dstNodeId);
    if (!srcNode || !dstNode) return;

    // Convert world midpoint of link to screen coordinates
    const midWorldX = (srcNode.x + dstNode.x) / 2;
    const midWorldY = (srcNode.y + dstNode.y) / 2;
    const screenPos = this.worldToScreen(midWorldX, midWorldY);

    const spec = (typeof getCableSpec === 'function')
      ? getCableSpec(link.cableType)
      : { name: link.cableType, color: '#38bdf8' };

    const getEndpointIpInfo = (node, portName) => {
      const iface = node.interfaces[portName];
      if (iface?.ip) return `${iface.ip}`;
      if (node.category === 'switch') {
        const sviIp = node.svi?.ip || node.interfaces['Vlan1']?.ip;
        const vlan = iface?.vlan || 1;
        return sviIp ? `VLAN ${vlan} (SVI: ${sviIp})` : `L2 Switchport (VLAN ${vlan})`;
      }
      const primaryIp = Object.values(node.interfaces || {}).find(i => i.ip)?.ip;
      if (primaryIp) return `${primaryIp} (DHCP/Host)`;
      return 'Sin IP asignada';
    };

    const srcIp = getEndpointIpInfo(srcNode, link.srcPort);
    const dstIp = getEndpointIpInfo(dstNode, link.dstPort);
    const srcPortUp = Boolean(srcNode.powerOn) && (srcNode.interfaces[link.srcPort]?.status === 'UP') && !link.isFaulted;
    const dstPortUp = Boolean(dstNode.powerOn) && (dstNode.interfaces[link.dstPort]?.status === 'UP') && !link.isFaulted;
    const isUp = (link.status === 'UP') && srcPortUp && dstPortUp && !link.isFaulted;

    const text1 = `${srcNode.name} [${link.srcPort}] ⇄ ${dstNode.name} [${link.dstPort}]`;
    const mStr = link.lengthMeters ? `${link.lengthMeters}m` : '---';
    const isExceeded = ['straight', 'crossover', 'console'].includes(link.cableType) && (link.lengthMeters > 100);
    const statusLabel = link.isFaulted ? '✂️ ENLACE FÍSICO CORTADO (FALLA)' : (isExceeded ? '⚠️ EXCESO >100M (ATENUACIÓN)' : (isUp ? 'ACTIVO (UP)' : 'INACTIVO (DOWN)'));
    const speedLabel = (link.cableType === 'serial') ? '1.544 Mbps T1' : (link.cableType === 'fiber' ? '1000 Mbps FD' : '100 Mbps FD');
    const text2 = `${spec.name} (${mStr}) | ${statusLabel} | ${speedLabel}`;
    const text3 = `IPs: ${srcNode.name}: ${srcIp} ↔ ${dstNode.name}: ${dstIp}`;

    this.ctx.save();
    this.ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const w1 = this.ctx.measureText(text1).width;
    this.ctx.font = '10px monospace';
    const w2 = this.ctx.measureText(text2).width;
    const w3 = this.ctx.measureText(text3).width;
    const w = Math.max(w1, w2, w3) + 32;
    const h = 58;

    // Position tooltip above the link, clamped to viewport boundaries
    let x = screenPos.x - w / 2;
    let y = screenPos.y - h - 18;
    if (x < 12) x = 12;
    if (x + w > this.canvas.width - 12) x = this.canvas.width - w - 12;
    if (y < 12) y = screenPos.y + 24;

    // Card background with dark glass shadow
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    this.ctx.shadowBlur = 18;
    this.ctx.shadowOffsetX = 0;
    this.ctx.shadowOffsetY = 4;

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.97)';
    this.ctx.strokeStyle = isUp ? (spec.color || '#38bdf8') : '#ef4444';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    if (this.ctx.roundRect) {
      this.ctx.roundRect(x, y, w, h, 8);
    } else {
      this.ctx.rect(x, y, w, h);
    }
    this.ctx.fill();
    this.ctx.shadowBlur = 0;
    this.ctx.stroke();

    // Node & Interface titles
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    this.ctx.fillText(text1, x + 12, y + 17);

    // Link state & spec badge
    this.ctx.fillStyle = isUp ? '#4ade80' : '#f87171';
    this.ctx.font = '10px monospace';
    this.ctx.fillText(text2, x + 12, y + 33);

    // IP address configuration
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = '10px monospace';
    this.ctx.fillText(text3, x + 12, y + 48);

    this.ctx.restore();
  }

  drawPackets() {
    if (!this.engine || !this.engine.packetQueue) return;
    const ctx = this.ctx;

    this.engine.packetQueue.forEach(pkt => {
      let srcNode = null;
      let dstNode = null;

      if (pkt.fullPath && pkt.fullPath.length > 1) {
        const curId = pkt.fullPath[pkt.hopIndex] || pkt.srcNodeId;
        const nextId = pkt.fullPath[pkt.hopIndex + 1] || pkt.dstNodeId;
        srcNode = this.engine.nodes.get(curId);
        dstNode = this.engine.nodes.get(nextId);
      } else {
        srcNode = this.engine.nodes.get(pkt.currentNodeId || pkt.srcNodeId);
        dstNode = this.engine.nodes.get(pkt.dstNodeId);
      }

      if (!srcNode || !dstNode) return;

      let px, py;
      let link = null;
      if (pkt.linkId) {
        link = this.engine.links?.find(l => l.id === pkt.linkId);
      }
      if (!link && this.engine.links) {
        link = this.engine.links.find(l =>
          (l.srcNodeId === srcNode.id && l.dstNodeId === dstNode.id) ||
          (l.srcNodeId === dstNode.id && l.dstNodeId === srcNode.id)
        );
      }

      if (link) {
        let pts = this.getLinkRenderPoints(link);
        if (link.srcNodeId === dstNode.id) {
          pts = [...pts].reverse();
        }
        let totalLen = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          totalLen += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        }
        const targetDist = totalLen * Math.max(0, Math.min(1, pkt.progress || 0));
        let accum = 0;
        px = pts[0].x;
        py = pts[0].y;
        for (let i = 0; i < pts.length - 1; i++) {
          const segDist = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
          if (accum + segDist >= targetDist) {
            const t = (targetDist - accum) / (segDist || 1);
            px = pts[i].x + t * (pts[i + 1].x - pts[i].x);
            py = pts[i].y + t * (pts[i + 1].y - pts[i].y);
            break;
          }
          accum += segDist;
        }
      } else {
        const p = Math.max(0, Math.min(1, pkt.progress || 0));
        px = srcNode.x + (dstNode.x - srcNode.x) * p;
        py = srcNode.y + (dstNode.y - srcNode.y) * p;
      }

      ctx.save();
      ctx.shadowColor = pkt.type === 'ARP' ? '#f59e0b' : '#38bdf8';
      ctx.shadowBlur = 8;

      const pw = 14, ph = 10;
      ctx.fillStyle = pkt.type === 'ARP' ? '#d97706' : '#0284c7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      this._roundRect(ctx, px - pw / 2, py - ph / 2, pw, ph, 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px - pw / 2, py - ph / 2);
      ctx.lineTo(px, py + 1);
      ctx.lineTo(px + pw / 2, py - ph / 2);
      ctx.stroke();

      ctx.restore();
    });
  }

  drawBoxSelect() {
    if (!this.isBoxSelecting || !this.boxSelectStart || !this.boxSelectCurrent) return;
    const ctx = this.ctx;
    const x = Math.min(this.boxSelectStart.x, this.boxSelectCurrent.x);
    const y = Math.min(this.boxSelectStart.y, this.boxSelectCurrent.y);
    const w = Math.abs(this.boxSelectCurrent.x - this.boxSelectStart.x);
    const h = Math.abs(this.boxSelectCurrent.y - this.boxSelectStart.y);

    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  drawGrid() {
    if (!this.showGrid) return;
    const gridSize = 40;
    const z = this.getEffectiveZoom();
    const startX = Math.floor((-this.panX / z) / gridSize) * gridSize;
    const endX = startX + (this.canvas.width / z) + gridSize;
    const startY = Math.floor((-this.panY / z) / gridSize) * gridSize;
    const endY = startY + (this.canvas.height / z) + gridSize;

    // Latia fine grid (adapts cleanly to Light & Dark themes)
    const isLight = document.body?.classList.contains('theme-light-mode');
    this.ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.04)';
    this.ctx.lineWidth = 1;
    for (let x = startX; x < endX; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, endY);
      this.ctx.stroke();
    }
    for (let y = startY; y < endY; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
      this.ctx.stroke();
    }

    // Latia major grid (every 5th line)
    this.ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.13)' : 'rgba(255, 255, 255, 0.07)';
    for (let x = startX; x < endX; x += gridSize * 5) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, endY);
      this.ctx.stroke();
    }
    for (let y = startY; y < endY; y += gridSize * 5) {
      this.ctx.beginPath();
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
      this.ctx.stroke();
    }

    // Latia Origin Axes
    this.ctx.beginPath();
    this.ctx.moveTo(startX, 0);
    this.ctx.lineTo(endX, 0);
    this.ctx.strokeStyle = 'rgba(204, 61, 61, 0.55)';
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(0, startY);
    this.ctx.lineTo(0, endY);
    this.ctx.strokeStyle = 'rgba(78, 180, 93, 0.55)';
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();
  }

  drawLinksWithCtx(targetCtx, scale = 1) {
    if (!targetCtx) return;
    const oldCtx = this.ctx;
    this.ctx = targetCtx;
    try {
      this.drawLinks();
    } finally {
      this.ctx = oldCtx;
    }
  }

  drawNodesWithCtx(targetCtx, scale = 1) {
    if (!targetCtx) return;
    const oldCtx = this.ctx;
    this.ctx = targetCtx;
    try {
      this.drawNodes();
    } finally {
      this.ctx = oldCtx;
    }
  }

  drawLinks() {
    this.engine.links.forEach(link => {
      const srcNode = this.engine.nodes.get(link.srcNodeId);
      const dstNode = this.engine.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) return;

      const cableSpec = (typeof getCableSpec === 'function')
        ? getCableSpec(link.cableType)
        : (CABLE_TYPES[link.cableType] || CABLE_TYPES.straight || { id: 'straight', color: '#10b981', dash: [] });

      const srcPortUp = Boolean(srcNode.powerOn) && (srcNode.interfaces[link.srcPort]?.status !== 'DOWN');
      const dstPortUp = Boolean(dstNode.powerOn) && (dstNode.interfaces[link.dstPort]?.status !== 'DOWN');
      const isUp = (link.status === 'UP') && srcPortUp && dstPortUp;

      const pts = this.getLinkRenderPoints(link);
      if (pts.length < 2) return;

      // Calculate real total length along polyline
      let totalDistPx = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        totalDistPx += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      }
      const meters = this.blueprintManager ? parseFloat(this.blueprintManager.pixelsToMeters(totalDistPx)) : parseFloat((totalDistPx / 20).toFixed(1));
      link.lengthMeters = meters;

      // Distance limit & attenuation check (100m for UTP)
      const isUTP = ['straight', 'crossover', 'console', 'rollover', 'auto'].includes(link.cableType);
      const isExceeded = isUTP && (meters > 100);

      // Draw polyline
      this.ctx.beginPath();
      this.ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        this.ctx.lineTo(pts[i].x, pts[i].y);
      }

      let cableColor = cableSpec.color;
      if (link.isFaulted) {
        cableColor = '#ef4444';
      } else if (!isUp) {
        cableColor = '#475569';
      } else if (isExceeded) {
        cableColor = '#ef4444';
      } else if (link.trafficLoad && link.trafficLoad > 0) {
        if (link.trafficLoad > 90) {
          const pulse = Math.sin(Date.now() / 120) > 0;
          cableColor = pulse ? '#ef4444' : '#f97316';
        } else if (link.trafficLoad > 75) {
          cableColor = '#ea580c';
        } else if (link.trafficLoad > 50) {
          cableColor = '#eab308';
        }
      }

      this.ctx.strokeStyle = cableColor;
      const effZoom = this.getEffectiveZoom();
      const isSaturated = Boolean(link.trafficLoad && link.trafficLoad > 80);
      this.ctx.lineWidth = ((isExceeded || link.isFaulted || isSaturated) ? 3.5 : 2.5) / effZoom * Math.max(effZoom, 0.5);

      if (link.isFaulted) {
        this.ctx.setLineDash([8, 5]);
      } else if (!isUp) {
        this.ctx.setLineDash([5, 4]);
      } else if (isExceeded) {
        this.ctx.setLineDash([8, 4]);
      } else if (cableSpec.dash) {
        this.ctx.setLineDash(cableSpec.dash);
      } else {
        this.ctx.setLineDash([]);
      }
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Draw waypoint bend handles
      if (pts.length > 2 && link.waypoints && link.waypoints.length > 0 && !link.enclosedInConduitId) {
        this.ctx.fillStyle = isExceeded ? '#ef4444' : (cableSpec.color || '#38bdf8');
        for (let i = 1; i < pts.length - 1; i++) {
          const wp = pts[i];
          this.ctx.beginPath();
          this.ctx.arc(wp.x, wp.y, 3.5 / Math.max(effZoom, 0.5), 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      // Cable real-time distance badge along polyline (staggered for parallel links, outside conduit)
      if (effZoom > 0.3) {
        let midX = null, midY = null;

        if (link.enclosedInConduitId && pts.length >= 4) {
          // For cables inside conduits, place badge exclusively on the exposed outer lead outside the conduit
          const srcLeadDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const dstLeadDist = Math.hypot(pts[pts.length - 1].x - pts[pts.length - 2].x, pts[pts.length - 1].y - pts[pts.length - 2].y);
          if (srcLeadDist >= 24) {
            midX = (pts[0].x + pts[1].x) / 2;
            midY = (pts[0].y + pts[1].y) / 2;
          } else if (dstLeadDist >= 24) {
            midX = (pts[pts.length - 1].x + pts[pts.length - 2].x) / 2;
            midY = (pts[pts.length - 1].y + pts[pts.length - 2].y) / 2;
          }
        } else if (!link.enclosedInConduitId) {
          const pairKey = [link.srcNodeId, link.dstNodeId].sort().join('___');
          const groupLinks = (this.engine.links || []).filter(l =>
            !l.enclosedInConduitId && [l.srcNodeId, l.dstNodeId].sort().join('___') === pairKey
          );
          let badgeFraction = 0.5;
          if (groupLinks.length > 1) {
            groupLinks.sort((a, b) => a.id.localeCompare(b.id));
            const idx = groupLinks.findIndex(l => l.id === link.id);
            badgeFraction = 0.32 + (idx / Math.max(1, groupLinks.length - 1)) * 0.36; // 32% to 68%
          }

          let midTarget = totalDistPx * badgeFraction;
          midX = (pts[0].x + pts[pts.length - 1].x) / 2;
          midY = (pts[0].y + pts[pts.length - 1].y) / 2;
          let accum = 0;
          for (let i = 0; i < pts.length - 1; i++) {
            const segDist = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
            if (accum + segDist >= midTarget) {
              const t = (midTarget - accum) / (segDist || 1);
              midX = pts[i].x + t * (pts[i + 1].x - pts[i].x);
              midY = pts[i].y + t * (pts[i + 1].y - pts[i].y);
              break;
            }
            accum += segDist;
          }
        }

        if (midX !== null && midY !== null) {
          this.ctx.save();
          let badgeText = `${meters}m`;
          if (link.isFaulted) {
            badgeText = `✂️ CORTADO (${meters}m)`;
          } else if (isExceeded) {
            badgeText = `⚠️ ${meters}m (>100m)`;
          } else if (link.trafficLoad && link.trafficLoad > 0) {
            badgeText = `⚡ ${meters}m • ${link.trafficLoad}% Carga`;
          }
          this.ctx.font = `bold ${Math.max(9, Math.min(12, 10 / effZoom))}px monospace`;
          const tw = this.ctx.measureText(badgeText).width;
          const bw = tw + 8;
          const bh = 14 / effZoom;
          this.ctx.fillStyle = isExceeded ? 'rgba(239, 68, 68, 0.95)' : 'rgba(15, 23, 42, 0.85)';
          this.ctx.strokeStyle = isExceeded ? '#fca5a5' : 'rgba(255, 255, 255, 0.2)';
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          if (this.ctx.roundRect) {
            this.ctx.roundRect(midX - bw / 2, midY - bh / 2, bw, bh, 3);
          } else {
            this.ctx.rect(midX - bw / 2, midY - bh / 2, bw, bh);
          }
          this.ctx.fill();
          this.ctx.stroke();

          this.ctx.fillStyle = '#ffffff';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(badgeText, midX, midY);
          this.ctx.restore();
        }
      }

      // Status LED Lights at Link Endpoints
      const pFirst = pts[0];
      const pSecond = pts[1] || pts[0];
      const pLast = pts[pts.length - 1];
      const pPrev = pts[pts.length - 2] || pts[pts.length - 1];

      const dx1 = pSecond.x - pFirst.x;
      const dy1 = pSecond.y - pFirst.y;
      const len1 = Math.hypot(dx1, dy1);
      const dx2 = pLast.x - pPrev.x;
      const dy2 = pLast.y - pPrev.y;
      const len2 = Math.hypot(dx2, dy2);

      if (len1 > 0 && len2 > 0) {
        const offset = this._getLinkEndpointOffset();
        const srcLedX = pFirst.x + (dx1 / len1) * Math.min(offset, len1 * 0.35);
        const srcLedY = pFirst.y + (dy1 / len1) * Math.min(offset, len1 * 0.35);
        const dstLedX = pLast.x - (dx2 / len2) * Math.min(offset, len2 * 0.35);
        const dstLedY = pLast.y - (dy2 / len2) * Math.min(offset, len2 * 0.35);

        const srcStp = (srcNode?.category === 'switches' && link.stpStatus === 'BLOCKING') ? 'BLOCKING' : (link.stpStatus || 'FORWARDING');
        const dstStp = (dstNode?.category === 'switches' && link.stpStatus === 'BLOCKING') ? 'BLOCKING' : (link.stpStatus || 'FORWARDING');
        this.drawLinkLED(srcLedX, srcLedY, isUp && srcPortUp, link.isFaulted ? 'DOWN' : srcStp);
        this.drawLinkLED(dstLedX, dstLedY, isUp && dstPortUp, link.isFaulted ? 'DOWN' : dstStp);

        if (this.showPortLabels && effZoom > 0.45) {
          this.ctx.fillStyle = '#909090';
          this.ctx.font = `${8 / effZoom * Math.max(effZoom, 0.6)}px var(--font-mono, monospace)`;
          this.ctx.fillText(link.srcPort, srcLedX + 5, srcLedY - 5);
          this.ctx.fillText(link.dstPort, dstLedX + 5, dstLedY - 5);
        }
      }
    });
  }

  drawLinkLED(x, y, isUp, stpState = 'FORWARDING') {
    this.ctx.beginPath();
    this.ctx.arc(x, y, 4, 0, Math.PI * 2);

    let color = '#4eb45d';
    let glow = '#4eb45d';

    if (!isUp || stpState === 'DOWN') {
      color = '#ef4444';
      glow = '#ef4444';
    } else if (stpState === 'BLOCKING') {
      color = '#f59e0b';
      glow = '#f59e0b';
    } else if (stpState === 'LISTENING' || stpState === 'LEARNING') {
      const blink = Math.floor(Date.now() / 250) % 2 === 0;
      color = blink ? '#f59e0b' : '#78350f';
      glow = '#f59e0b';
    }

    this.ctx.fillStyle = color;
    this.ctx.shadowColor = glow;
    this.ctx.shadowBlur = 7;
    this.ctx.fill();
    this.ctx.shadowBlur = 0;
  }

  drawActiveCableLine() {
    if (this.activeCableType && this.cableSourceNode) {
      const cableSpec = (typeof getCableSpec === 'function')
        ? getCableSpec(this.activeCableType)
        : (CABLE_TYPES[this.activeCableType] || CABLE_TYPES.straight || { color: '#e07a1e' });

      const pts = [this.cableSourceNode, ...(this.pendingWaypoints || []), { x: this.mouseWorldX, y: this.mouseWorldY }];

      let totalDistPx = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        totalDistPx += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      }
      const meters = this.blueprintManager ? parseFloat(this.blueprintManager.pixelsToMeters(totalDistPx)) : parseFloat((totalDistPx / 20).toFixed(1));
      const isUTP = ['straight', 'crossover', 'console', 'rollover', 'auto'].includes(this.activeCableType);
      const isExceeded = isUTP && (meters > 100);

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        this.ctx.lineTo(pts[i].x, pts[i].y);
      }
      this.ctx.strokeStyle = isExceeded ? '#ef4444' : (cableSpec.color || '#e07a1e');
      this.ctx.lineWidth = 2.5;
      this.ctx.setLineDash([6, 5]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Draw intermediate waypoint dots
      if (this.pendingWaypoints && this.pendingWaypoints.length > 0) {
        this.ctx.fillStyle = '#38bdf8';
        for (const wp of this.pendingWaypoints) {
          this.ctx.beginPath();
          this.ctx.arc(wp.x, wp.y, 4, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      // Live floating distance badge at mouse
      const badgeText = isExceeded ? `⚠️ ${meters}m (>100m Atenuación)` : `📏 ${meters}m`;
      this.ctx.font = 'bold 11px monospace';
      const tw = this.ctx.measureText(badgeText).width;
      const bx = this.mouseWorldX + 15;
      const by = this.mouseWorldY - 20;

      this.ctx.fillStyle = isExceeded ? 'rgba(239, 68, 68, 0.95)' : 'rgba(15, 23, 42, 0.9)';
      this.ctx.strokeStyle = isExceeded ? '#fca5a5' : '#38bdf8';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      if (this.ctx.roundRect) {
        this.ctx.roundRect(bx - 6, by - 12, tw + 12, 20, 4);
      } else {
        this.ctx.rect(bx - 6, by - 12, tw + 12, 20);
      }
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = '#ffffff';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(badgeText, bx, by - 2);

      this.ctx.restore();
    }
  }

  drawNotes() {
    if (!this.engine.notes) return;
    const ctx = this.ctx;
    this.engine.notes.forEach(note => {
      const x = note.x;
      const y = note.y;
      const w = 150;
      const h = 65;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = note.color || '#fef08a';
      this._roundRect(ctx, x, y, w, h, 4);
      ctx.fill();

      // Top decorative tape
      ctx.fillStyle = 'rgba(234, 179, 8, 0.45)';
      this._roundRect(ctx, x + 25, y - 4, w - 50, 7, 2);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const lines = (note.text || '').split('\n');
      let lineY = y + 10;
      lines.slice(0, 3).forEach(line => {
        ctx.fillText(this._truncate(line, 22), x + 8, lineY);
        lineY += 15;
      });

      ctx.restore();
    });
  }

  // Render nodes according to selected mode (2D Cards vs 3D Isometric Hardware)
  drawNodes() {
    if (this.renderMode === '3d') {
      this.drawNodes3D();
    } else {
      this.drawNodes2D();
    }
  }

  _getOrLoadDeviceVectorImage(node) {
    if (!this._vectorIconCache) this._vectorIconCache = {};
    const key = `${node.type || ''}_${node.modelName || node.name || ''}_${node.color || '#38bdf8'}`;
    if (this._vectorIconCache[key]) {
      return this._vectorIconCache[key];
    }
    if (typeof getDeviceVectorSVG === 'function') {
      const svgStr = getDeviceVectorSVG(node.type, node.modelName || node.name, node.color || '#38bdf8', 32);
      if (svgStr) {
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        this._vectorIconCache[key] = img;
        return img;
      }
    }
    return null;
  }

  drawNodes2D() {
    const scale = this.deviceScale || 1.0;
    const W = Math.round(120 * scale);
    const H = Math.round(72 * scale);
    const R = Math.max(3, Math.round(6 * scale));
    const headerH = Math.round(22 * scale);

    this.engine.nodes.forEach(node => {
      const selected = this.isNodeSelected(node);
      const isBooting = (node.bootState === 'booting');
      const cx = node.x;
      const cy = node.y;
      const x = cx - W / 2;
      const y = cy - H / 2;

      this.ctx.save();

      // 1. Card Background with Glow / Shadow
      if (selected) {
        this.ctx.shadowColor = 'rgba(234, 118, 0, 0.75)';
        this.ctx.shadowBlur = 14;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0; // Centered glow around entire card
      } else if (isBooting) {
        this.ctx.shadowColor = 'rgba(234, 179, 8, 0.65)';
        this.ctx.shadowBlur = 12;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
      } else {
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        this.ctx.shadowBlur = 7;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 3;
      }
      this.ctx.fillStyle = selected ? '#1e293b' : '#0f172a';
      this._roundRect(this.ctx, x, y, W, H, R);
      this.ctx.fill();

      // CRITICAL: Reset ALL shadow parameters IMMEDIATELY before stroking!
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
      this.ctx.shadowOffsetX = 0;
      this.ctx.shadowOffsetY = 0;

      // 2. Stroke the Card Outline (SINGLE crisp border, perfectly clean)
      this.ctx.strokeStyle = selected ? '#ea7600' : (isBooting ? '#eab308' : (node.color || '#334155'));
      this.ctx.lineWidth = selected ? 2.2 : (isBooting ? 1.8 : 1.2);
      this._roundRect(this.ctx, x, y, W, H, R);
      this.ctx.stroke();

      // Top Header Bar
      this.ctx.fillStyle = selected ? 'rgba(234, 118, 0, 0.20)' : (isBooting ? 'rgba(234, 179, 8, 0.18)' : 'rgba(255, 255, 255, 0.04)');
      this._roundRect(this.ctx, x, y, W, headerH, [R, R, 0, 0]);
      this.ctx.fill();

      // Header bottom divider line
      this.ctx.strokeStyle = selected ? 'rgba(234, 118, 0, 0.40)' : (isBooting ? 'rgba(234, 179, 8, 0.35)' : 'rgba(255, 255, 255, 0.08)');
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(x, y + headerH);
      this.ctx.lineTo(x + W, y + headerH);
      this.ctx.stroke();

      // Power indicator LED in header
      this.ctx.beginPath();
      this.ctx.arc(x + 10 * scale, y + headerH / 2, Math.max(2.5, 3.5 * scale), 0, Math.PI * 2);
      this.ctx.fillStyle = isBooting ? '#f59e0b' : (node.powerOn ? '#22c55e' : '#ef4444');
      this.ctx.shadowColor = isBooting ? '#f59e0b' : (node.powerOn ? '#22c55e' : '#ef4444');
      this.ctx.shadowBlur = isBooting ? 8 : 5;
      this.ctx.fill();
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;

      // Device Name Label (Header)
      this.ctx.fillStyle = '#f8fafc';
      this.ctx.font = `bold ${Math.max(8, Math.round(10 * scale))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      const maxNameLen = 14;
      const displayName = node.name.length > maxNameLen ? node.name.slice(0, maxNameLen - 1) + '…' : node.name;
      this.ctx.fillText(displayName, x + Math.round(20 * scale), y + headerH / 2);

      // Body Area: Left side icon
      const iconCenterX = x + Math.round(24 * scale);
      const iconCenterY = y + headerH + (H - headerH) / 2;
      const iconImg = this._getOrLoadDeviceVectorImage(node);
      const iconSize = Math.max(16, Math.round(28 * scale));
      if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
        this.ctx.drawImage(iconImg, iconCenterX - iconSize / 2, iconCenterY - iconSize / 2, iconSize, iconSize);
      } else {
        this._drawVectorDeviceIcon(this.ctx, node, iconCenterX, iconCenterY, iconSize);
      }

      // Body Area: Right side Data Block
      const dataX = x + Math.round(46 * scale);
      let textY = y + headerH + Math.round(12 * scale);

      // 1. IP Address or Booting status
      if (isBooting) {
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.font = `bold ${Math.max(7, Math.round(9.5 * scale))}px monospace`;
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'alphabetic';
        this.ctx.fillText(node.bootDots || 'Encendiendo...', dataX, textY);
      } else {
        let primaryIp = 'Sin IP';
        if (node.interfaces) {
          for (const ifc of Object.values(node.interfaces)) {
            if (ifc && ifc.ip) { primaryIp = ifc.ip; break; }
          }
        }
        this.ctx.fillStyle = (primaryIp !== 'Sin IP') ? '#38bdf8' : '#64748b';
        this.ctx.font = `bold ${Math.max(7, Math.round(9.5 * scale))}px monospace`;
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'alphabetic';
        this.ctx.fillText(primaryIp, dataX, textY);
      }

      // 2. Hardware Model
      textY += Math.round(13 * scale);
      const modelDisplay = (node.modelName || node.type || '').toUpperCase();
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = `${Math.max(6.5, Math.round(8.5 * scale))}px -apple-system, BlinkMacSystemFont, sans-serif`;
      const maxModelLen = 11;
      const dispModel = modelDisplay.length > maxModelLen ? modelDisplay.slice(0, maxModelLen - 1) + '…' : modelDisplay;
      this.ctx.fillText(dispModel, dataX, textY);

      // 3. Status Badge
      textY += Math.round(13 * scale);
      if (isBooting) {
        this.ctx.fillStyle = '#eab308';
        this.ctx.font = `bold ${Math.max(6, Math.round(8 * scale))}px monospace`;
        this.ctx.fillText('POST / BOOT', dataX, textY);
      } else if (!node.powerOn) {
        this.ctx.fillStyle = '#ef4444';
        this.ctx.font = `bold ${Math.max(6, Math.round(8 * scale))}px monospace`;
        this.ctx.fillText('APAGADO', dataX, textY);
      } else {
        let hasActiveLink = false;
        if (this.engine && this.engine.links) {
          for (const link of this.engine.links.values()) {
            if (link.status === 'UP' && (link.srcNodeId === node.id || link.dstNodeId === node.id)) {
              const peerId = (link.srcNodeId === node.id) ? link.dstNodeId : link.srcNodeId;
              const peerNode = this.engine.nodes.get(peerId);
              if (peerNode && peerNode.powerOn) {
                hasActiveLink = true;
                break;
              }
            }
          }
        }
        if (hasActiveLink) {
          this.ctx.fillStyle = '#10b981';
          this.ctx.font = `bold ${Math.max(6, Math.round(8 * scale))}px monospace`;
          this.ctx.fillText('ENLACE ACTIVO', dataX, textY);
        } else {
          this.ctx.fillStyle = '#94a3b8';
          this.ctx.font = `bold ${Math.max(6, Math.round(8 * scale))}px monospace`;
          this.ctx.fillText('SIN CONEXIÓN', dataX, textY);
        }
      }

      this.ctx.restore();
    });
  }

  // Authentic Cisco Packet Tracer Vector Icon Renderer for 2D Canvas Cards
  _drawVectorDeviceIcon(ctx, node, x, y, size = 26) {
    const type = (node.type || '').toLowerCase();
    const model = (node.modelName || '').toLowerCase();

    ctx.save();

    // 0. PT-HUB CONCENTRADOR L1 (8-Port Ethernet Hub with Collision Indicator & Shared Bus)
    if (type.includes('hub') || model.includes('hub')) {
      this._roundRect(ctx, x - 12, y - 7, 24, 15, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Top shared collision bus line
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x - 9, y - 5, 18, 1.5);

      // Collision Warning LED (Red)
      ctx.beginPath();
      ctx.arc(x - 7, y - 1, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();

      // 6 Front RJ-45 ports in a row
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(x - 5.5 + i * 2.3, y + 2, 1.6, 2.8);
      }
      ctx.restore();
      return;
    }

    // 0b. CISCO WLC 3504 (Wireless LAN Controller with mGig & Management Waves)
    if (type.includes('wlc') || model.includes('wlc') || model.includes('3504')) {
      this._roundRect(ctx, x - 12, y - 7, 24, 14, 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cisco blue logo badge
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x - 10, y - 5, 3.5, 1.8);

      // Wireless waves
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x - 4, y - 3, 2, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();

      // 4 mGig ports + SFP cage
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x + 1 + i * 2.2, y - 4, 1.6, 2.5);
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 1, y + 1, 4, 2.5);
      ctx.restore();
      return;
    }

    // 0c. CISCO AIRONET 3702 (Square AP with Beveled Vents & Center Diamond LED)
    if (type.includes('aironet') || model.includes('3702')) {
      this._roundRect(ctx, x - 10, y - 10, 20, 20, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // CleanAir perimeter vent slits
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x - 8, y - 8, 16, 16);

      // Center diamond tricolor LED
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(x, y - 3); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 3); ctx.lineTo(x - 3, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // 0d. CISCO CATALYST AP 9115 (Pillowed Pearl Dome AP)
    if (type.includes('ap') && !type.includes('laptop')) {
      this._roundRect(ctx, x - 11, y - 11, 22, 22, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cisco Bridge Emblem in blue
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 3); ctx.lineTo(x - 4, y);
      ctx.moveTo(x - 2, y - 4); ctx.lineTo(x - 2, y);
      ctx.moveTo(x, y - 5); ctx.lineTo(x, y);
      ctx.moveTo(x + 2, y - 4); ctx.lineTo(x + 2, y);
      ctx.moveTo(x + 4, y - 3); ctx.lineTo(x + 4, y);
      ctx.stroke();

      // Status LED Bar
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(x - 3, y + 3, 6, 1.4);
      ctx.restore();
      return;
    }

    // 0e. MÓDEM BANDA ANCHA DSL (Horizontal Desktop Modem with RJ11 + DSL Sync LEDs)
    if (type.includes('modem_dsl') || (type.includes('modem') && !type.includes('cable') && !model.includes('cable')) || model.includes('dsl')) {
      this._roundRect(ctx, x - 11, y - 6, 22, 12, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cooling vent lines
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 3); ctx.lineTo(x + 8, y - 3);
      ctx.moveTo(x - 8, y - 1); ctx.lineTo(x + 8, y - 1);
      ctx.stroke();

      // DSL LEDs: Power, DSL, Internet
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x - 6, y + 2.5, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x - 2, y + 2.5, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x + 2, y + 2.5, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 0f. MÓDEM CABLE COAXIAL (Vertical Standing Fin/Tower with Brass F-Connector & DOCSIS LEDs)
    if (type.includes('modem_cable') || model.includes('cable') || model.includes('coaxial')) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 8);
      ctx.quadraticCurveTo(x, y - 10, x + 4, y - 8);
      ctx.lineTo(x + 5, y + 7);
      ctx.lineTo(x - 5, y + 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Vertical LED Column
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x, y - 5, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x, y - 2, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x, y + 1, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x, y + 4, 0.7, 0, Math.PI * 2); ctx.fill();

      // Golden F-Connector
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x - 7.5, y + 2, 2.5, 2);
      ctx.restore();
      return;
    }

    // 0g. SENSOR IOT AMBIENTAL (Wall-Mounted Telemetry Unit with OLED Readout & Air Vents)
    if (type.includes('sensor') || model.includes('sensor') || type.includes('iotsensor')) {
      this._roundRect(ctx, x - 9, y - 11, 18, 22, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Mini OLED Readout Display
      this._roundRect(ctx, x - 7, y - 8, 14, 8, 1);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 0.6;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 5px monospace';
      ctx.fillText('24°', x - 5.5, y - 2.5);

      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.arc(x, y + 3, 1.4, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 6.5); ctx.lineTo(x + 5, y + 6.5);
      ctx.moveTo(x - 4, y + 8.5); ctx.lineTo(x + 4, y + 8.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 0h. ACTUADOR IOT SIRENA/RELÉ (Industrial Warning Strobe Siren with Acoustic Horn)
    if (type.includes('actuator') || type.includes('siren') || model.includes('siren') || model.includes('sirena') || model.includes('actuador')) {
      this._roundRect(ctx, x - 9, y, 18, 10, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 3); ctx.lineTo(x + 6, y + 3);
      ctx.moveTo(x - 5, y + 5.5); ctx.lineTo(x + 5, y + 5.5);
      ctx.moveTo(x - 4, y + 8); ctx.lineTo(x + 4, y + 8);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 7, Math.PI, 0, false);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 6); ctx.lineTo(x - 10, y - 8);
      ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 11);
      ctx.moveTo(x + 8, y - 6); ctx.lineTo(x + 10, y - 8);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 0i. CISCO 819 IOT HARDENED ROUTER (Dual Cellular Dipole Antennas + RSSI Signal Bars)
    if (model.includes('819') || type.includes('819')) {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 5); ctx.lineTo(x - 6, y - 11);
      ctx.moveTo(x + 6, y - 5); ctx.lineTo(x + 6, y - 11);
      ctx.stroke();

      this._roundRect(ctx, x - 10, y - 5, 20, 16, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // RSSI 4 green bars
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 7, y + 5, 1.2, 2);
      ctx.fillRect(x - 5, y + 3.5, 1.2, 3.5);
      ctx.fillRect(x - 3, y + 2, 1.2, 5);
      ctx.fillRect(x - 1, y + 0.5, 1.2, 6.5);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y - 2, 2.5, 3.5);
      ctx.fillRect(x + 5.5, y - 2, 2.5, 3.5);
      ctx.fillRect(x + 2, y + 3, 2.5, 3.5);
      ctx.fillRect(x + 5.5, y + 3, 2.5, 3.5);
      ctx.restore();
      return;
    }

    // 1. ROUTER: Authentic Cisco Disc with 4 Directional Arrows (2 In, 2 Out)

    // 1. ROUTER: Authentic Cisco Disc with 4 Directional Arrows (2 In, 2 Out)
    if (type.includes('router') || model.includes('router') || model.includes('2911') || model.includes('1941') || model.includes('4331') || model.includes('2811')) {
      const r = 12;
      const grad = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, r);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.5, '#0284c7');
      grad.addColorStop(1, '#0369a1');

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#38bdf8';
      ctx.stroke();

      // Inner dashed decorative ring
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.setLineDash([2, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 Cisco Arrows (2 pointing in, 2 pointing out)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Top arrow (inward)
      ctx.beginPath();
      ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 3);
      ctx.moveTo(x - 2, y - 5); ctx.lineTo(x, y - 3); ctx.lineTo(x + 2, y - 5);
      ctx.stroke();

      // Bottom arrow (inward)
      ctx.beginPath();
      ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 3);
      ctx.moveTo(x - 2, y + 5); ctx.lineTo(x, y + 3); ctx.lineTo(x + 2, y + 5);
      ctx.stroke();

      // Left arrow (outward)
      ctx.beginPath();
      ctx.moveTo(x - 3, y); ctx.lineTo(x - 8, y);
      ctx.moveTo(x - 6, y - 2); ctx.lineTo(x - 8, y); ctx.lineTo(x - 6, y + 2);
      ctx.stroke();

      // Right arrow (outward)
      ctx.beginPath();
      ctx.moveTo(x + 3, y); ctx.lineTo(x + 8, y);
      ctx.moveTo(x + 6, y - 2); ctx.lineTo(x + 8, y); ctx.lineTo(x + 6, y + 2);
      ctx.stroke();

      // Center hub
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
      return;
    }

    // 2. MULTILAYER / L3 SWITCH
    if (type.includes('3560') || type.includes('3650') || model.includes('3560') || model.includes('3650') || type.includes('l3')) {
      this._roundRect(ctx, x - 11, y - 8, 22, 16, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#f59e0b';
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6);
      ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
      ctx.moveTo(x - 2, y - 4); ctx.lineTo(x, y - 6); ctx.lineTo(x + 2, y - 4);
      ctx.moveTo(x - 2, y + 4); ctx.lineTo(x, y + 6); ctx.lineTo(x + 2, y + 4);
      ctx.moveTo(x - 4, y - 2); ctx.lineTo(x - 6, y); ctx.lineTo(x - 4, y + 2);
      ctx.moveTo(x + 4, y - 2); ctx.lineTo(x + 6, y); ctx.lineTo(x + 4, y + 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.restore();
      return;
    }

    // 3. SWITCH (Catalyst 2960, 2950, etc.)
    if (type.includes('switch') || model.includes('switch') || model.includes('2960') || model.includes('2950') || type.includes('bridge')) {
      this._roundRect(ctx, x - 12, y - 8, 24, 16, 2);
      const grad = ctx.createLinearGradient(x, y - 8, x, y + 8);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#0284c7';
      ctx.stroke();

      // 4 horizontal track arrows
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Upper track: left and right
      ctx.moveTo(x - 7, y - 3); ctx.lineTo(x - 2, y - 3);
      ctx.moveTo(x - 5, y - 5); ctx.lineTo(x - 7, y - 3); ctx.lineTo(x - 5, y - 1);
      ctx.moveTo(x + 2, y - 3); ctx.lineTo(x + 7, y - 3);
      ctx.moveTo(x + 5, y - 5); ctx.lineTo(x + 7, y - 3); ctx.lineTo(x + 5, y - 1);
      // Lower track: right and left
      ctx.moveTo(x - 7, y + 2); ctx.lineTo(x - 2, y + 2);
      ctx.moveTo(x - 4, y); ctx.lineTo(x - 2, y + 2); ctx.lineTo(x - 4, y + 4);
      ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + 7, y + 2);
      ctx.moveTo(x + 4, y); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + 4, y + 4);
      ctx.stroke();

      // Port LEDs
      ctx.fillStyle = '#22c55e';
      [-8, -4, 0, 4, 8].forEach(px => {
        ctx.beginPath();
        ctx.arc(x + px, y + 5.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      return;
    }

    // 4. CCTV SECURITY CAMERA (Real surveillance bullet camera)
    if (type.includes('camera') || model.includes('camera') || model.includes('cámara') || model.includes('cctv')) {
      // Wall plate
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x - 11, y - 6, 2.5, 11);

      // Articulated mounting arm
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 1);
      ctx.lineTo(x - 3, y + 2);
      ctx.stroke();

      // Camera bullet body
      this._roundRect(ctx, x - 3, y - 2, 13, 8, 2);
      ctx.fillStyle = '#f1f5f9';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      // Sunshield hood / visor
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 4);
      ctx.lineTo(x + 11, y - 1);
      ctx.lineTo(x + 10, y + 1);
      ctx.lineTo(x - 4, y - 2);
      ctx.closePath();
      ctx.fill();

      // Front lens barrel & iris
      ctx.beginPath();
      ctx.ellipse(x + 10, y + 2, 2.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 10, y + 2, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();

      // Red recording / IR LED
      ctx.beginPath();
      ctx.arc(x + 6, y - 1, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 4;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
      return;
    }

    // 5. SMART TV (16:9 widescreen flat panel display with dual feet)
    if (type.includes('tv') || model.includes('tv') || model.includes('smarttv') || model.includes('televisor')) {
      // TV Frame (16:9)
      this._roundRect(ctx, x - 12, y - 7, 24, 14, 1.5);
      ctx.fillStyle = '#090d16';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#475569';
      ctx.stroke();

      // Screen interior
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 11, y - 6, 22, 12);

      // Smart UI cards / wallpaper
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x - 9, y - 4, 5, 4);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 3, y - 4, 4, 4);
      ctx.fillRect(x + 2, y - 4, 4, 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 9, y + 1, 15, 3);

      // Dual table feet
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 7); ctx.lineTo(x - 11, y + 10);
      ctx.moveTo(x + 8, y + 7); ctx.lineTo(x + 11, y + 10);
      ctx.stroke();

      // Power LED dot
      ctx.beginPath();
      ctx.arc(x, y + 7, 0.7, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();

      ctx.restore();
      return;
    }

    // 6. LAPTOP
    if (type.includes('laptop') || model.includes('laptop') || model.includes('portatil') || model.includes('portátil')) {
      // Screen lid
      this._roundRect(ctx, x - 9, y - 9, 18, 12, 1);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      // Glowing terminal screen
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x - 7.5, y - 7.5, 15, 9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 5.5, y - 5.5); ctx.lineTo(x - 1, y - 5.5);
      ctx.moveTo(x - 5.5, y - 3.5); ctx.lineTo(x + 3, y - 3.5);
      ctx.moveTo(x - 5.5, y - 1.5); ctx.lineTo(x + 1, y - 1.5);
      ctx.stroke();

      // Keyboard deck base
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 6);
      ctx.lineTo(x - 9, y + 3);
      ctx.lineTo(x + 9, y + 3);
      ctx.lineTo(x + 12, y + 6);
      ctx.closePath();
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Trackpad
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 2.5, y + 4.2, 5, 1.5);

      ctx.restore();
      return;
    }

    // 7. SERVER (2U Rack Chassis)
    if (type.includes('server') || model.includes('server') || model.includes('servidor') || model.includes('ucs')) {
      this._roundRect(ctx, x - 12, y - 8, 24, 16, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#0284c7';
      ctx.stroke();

      // 3 Drive bays
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 9, y - 6, 12, 2.5);
      ctx.fillRect(x - 9, y - 2, 12, 2.5);
      ctx.fillRect(x - 9, y + 2, 12, 2.5);

      // Status LEDs
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x + 6, y - 4.8, 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x + 6, y - 0.8, 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(x + 6, y + 3.2, 1, 0, Math.PI * 2); ctx.fill();

      // Screws
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 11, y - 6, 1, 1);
      ctx.fillRect(x - 11, y + 5, 1, 1);
      ctx.fillRect(x + 10, y - 6, 1, 1);
      ctx.fillRect(x + 10, y + 5, 1, 1);

      ctx.restore();
      return;
    }

    // 8. LASER PRINTER
    if (type.includes('printer') || model.includes('printer') || model.includes('impresora')) {
      // Paper emerging
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 5, y - 8, 10, 5);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(x - 5, y - 8, 10, 5);

      // Printer Body
      this._roundRect(ctx, x - 10, y - 3, 20, 12, 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      // Output slot
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 7, y - 1, 14, 3);

      // LCD
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 3, y - 2, 3, 2);

      ctx.restore();
      return;
    }

    // 9. IP PHONE (Cisco 7960)
    if ((type.includes('phone') || model.includes('phone') || model.includes('teléfono') || model.includes('7960')) && !type.includes('smart') && !model.includes('smart')) {
      // Body
      this._roundRect(ctx, x - 10, y - 7, 20, 15, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.stroke();

      // Handset
      this._roundRect(ctx, x - 8, y - 6, 4, 13, 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      // LCD
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x - 2, y - 5, 9, 5);

      // Keypad dots
      ctx.fillStyle = '#cbd5e1';
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.arc(x - 1 + c * 3, y + 2 + r * 2.5, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      return;
    }


    ctx.restore();
  }
  // =========================================================================
  // TOPOLOGÍA 3D: Auténticos Modelos de Hardware Isométrico (Cisco / Redes 3D)
  // Sprites isométricos de alta definición extraídos sin halos ni bordes blancos
  // =========================================================================

  _load3DSprites() {
    this.sprites3D = {};
    const spriteKeys = [
      'router_default', 'router_2911', 'router_4331', 'switch_default', 'switch_2960', 'switch_3560',
      'firewall_asa', 'meraki_mx64', 'wireless_router', 'home_gateway', 'access_point', 'wlc_3504',
      'hub_pt', 'bridge', 'modem_dsl', 'modem_cable', 'cell_tower', 'cloud_pt',
      'server_pt', 'server_web', 'server_dns', 'server_dhcp', 'server_mail',
      'server_aaa', 'server_storage', 'server_syslog', 'server_ntp', 'server_iot',
      'server_blade', 'server_rack', 'server_tower',
      'pc', 'laptop', 'printer', 'ip_phone', 'voip_phone', 'tablet', 'smartphone',
      'smart_tv', 'cctv_camera', 'pda', 'smart_device',
      'iot_lamp', 'iot_fan', 'iot_thermostat', 'iot_door', 'iot_motion',
      'iot_smoke', 'iot_camera', 'iot_window', 'iot_mcu', 'iot_sbc',
      'iot_garage', 'iot_valve', 'iot_sensor', 'iot_actuator', 'ap_aironet', 'ap_catalyst'
    ];

    spriteKeys.forEach(k => {
      const img = new Image();
      img.src = `assets/devices_3d/${k}.png`;
      this.sprites3D[k] = img;
    });
  }

  _resolve3DSpriteKey(node) {
    const t = (node.type || '').toLowerCase();
    const m = (node.modelName || node.modelId || '').toLowerCase();
    const n = (node.name || '').toLowerCase();
    const cat = (node.category || '').toLowerCase();

    // 0. Domótica, Sensores, Actuadores y Microcontroladores IoT
    if (t.startsWith('iot_door') || n.includes('puerta') || t === 'iot_door') return 'iot_door';
    if (t.startsWith('iot_garage') || n.includes('garaje') || t.includes('garage') || n.includes('garage')) return 'iot_garage';
    if (t.startsWith('iot_fan') || n.includes('ventilador') || t === 'iot_fan') return 'iot_fan';
    if (t.startsWith('iot_lamp') || n.includes('lámpara') || n.includes('lampara') || n.includes('luminaria') || t === 'iot_street_lamp') return 'iot_lamp';
    if (t.startsWith('iot_motion') || n.includes('movimiento') || n.includes('pir')) return 'iot_motion';
    if (t.startsWith('iot_smoke') || n.includes('humo')) return 'iot_smoke';
    if (t.startsWith('iot_thermostat') || n.includes('termostato')) return 'iot_thermostat';
    if (t.startsWith('iot_window') || n.includes('ventana')) return 'iot_window';
    if (t.startsWith('iot_valve') || n.includes('válvula') || n.includes('valvula') || n.includes('aspersor') || t.includes('sprinkler')) return 'iot_valve';
    if (t.startsWith('iot_mcu') || t.includes('mcu') || n.includes('mcu') || n.includes('arduino')) return 'iot_mcu';
    if (t.startsWith('iot_sbc') || t.includes('sbc') || n.includes('sbc') || n.includes('raspberry')) return 'iot_sbc';
    if (t.includes('cctv') || (t.includes('camera') && !t.includes('iot')) || n.includes('cctv') || n.includes('cámara ip') || n.includes('camara ip')) return 'cctv_camera';
    if (t.includes('iot_camera') || (t.includes('camera') && t.includes('iot')) || n.includes('cámara inteligente')) return 'iot_camera';
    if (t.includes('siren') || n.includes('sirena') || n.includes('batería') || n.includes('bateria') || t.includes('battery') || t.includes('traffic_light') || n.includes('semáforo') || n.includes('semaforo') || t === 'iotactuator' || t === 'iot_actuator' || t.includes('actuator')) return 'iot_actuator';
    if (t.includes('solar') || t.includes('power_meter') || t.includes('rfid') || n.includes('medidor') || t.includes('sensor') || n.includes('sensor') || t === 'iotsensor' || t === 'iot_sensor') return 'iot_sensor';
    if (t.includes('wind') || n.includes('eólica') || n.includes('eolica')) return 'iot_fan';

    // 1. Telecomunicaciones Celulares y WAN
    if (t.includes('cell_tower') || t.includes('tower') || n.includes('torre')) return 'cell_tower';
    if (t.includes('co_server') || n.includes('central office')) return 'server_tower';
    if (t.includes('cloud') || t.includes('wan') || n.includes('nube')) return 'cloud_pt';
    if (t === 'modem_cable' || (t.includes('modem') && (t.includes('cable') || m.includes('cable') || m.includes('coax'))) || n.includes('cable modem') || n.includes('módem cable')) return 'modem_cable';
    if (t.includes('modem') || m.includes('dsl') || n.includes('dsl')) return 'modem_dsl';

    // 2. Dispositivos Finales (Hosts)
    if (t.includes('laptop') || m.includes('laptop') || n.includes('laptop') || n.includes('portatil') || n.includes('portátil')) return 'laptop';
    if (t.includes('smartphone') || n.includes('smartphone') || n.includes('móvil') || n.includes('movil') || (n.includes('celular') && !n.includes('torre'))) return 'smartphone';
    if (t.includes('tablet')) return 'tablet';
    if (t.includes('printer') || n.includes('impresora')) return 'printer';
    if (t.includes('tv') || n.includes('televisor')) return 'smart_tv';
    if (t === 'pc' || m.includes('pc') || n.includes('pc') || t.includes('workstation') || n.includes('workstation')) return 'pc';
    if (t.includes('sniffer') || n.includes('sniffer')) return 'server_blade';
    if (t.includes('ata') || t.includes('voip') || m.includes('voip') || n.includes('voip')) return 'voip_phone';
    if (t === 'ipphone' || t === 'ip_phone' || t.includes('analog_phone') || (t.includes('phone') && !t.includes('smart')) || m.includes('7960') || m.includes('8845') || n.includes('teléfono') || n.includes('telefono')) return 'ip_phone';
    if (t.includes('pda')) return 'pda';
    if (t.includes('smart_device') || m.includes('smart device')) return 'smart_device';

    // 3. Servidores Dedicados y de Gestión
    if (t.includes('server') || m.includes('server') || n.includes('server') || n.includes('servidor')) {
      if (t.includes('meraki') || n.includes('meraki')) return 'server_rack';
      if (t.includes('web') || m.includes('web') || n.includes('web') || n.includes('http')) return 'server_web';
      if (t.includes('dns') || m.includes('dns') || n.includes('dns')) return 'server_dns';
      if (t.includes('dhcp') || m.includes('dhcp') || n.includes('dhcp')) return 'server_dhcp';
      if (t.includes('mail') || m.includes('mail') || n.includes('mail') || n.includes('correo')) return 'server_mail';
      if (t.includes('aaa') || m.includes('aaa') || n.includes('aaa') || t.includes('auth')) return 'server_aaa';
      if (t.includes('storage') || m.includes('storage') || t.includes('ftp') || m.includes('ftp') || n.includes('almacenamiento')) return 'server_storage';
      if (t.includes('syslog') || m.includes('syslog') || t.includes('log') || n.includes('registro')) return 'server_syslog';
      if (t.includes('ntp') || m.includes('ntp') || t.includes('time') || n.includes('hora')) return 'server_ntp';
      if (t.includes('iot') || m.includes('iot') || n.includes('iot')) return 'server_iot';
      if (t.includes('blade') || m.includes('blade') || n.includes('chasis')) return 'server_blade';
      if (t.includes('rack') || m.includes('rack') || n.includes('rack')) return 'server_rack';
      if (t.includes('tower') || m.includes('tower') || n.includes('torre')) return 'server_tower';
      return 'server_pt';
    }

    // 4. Seguridad Perimetral y Firewalls
    if (t.includes('meraki') || m.includes('meraki') || n.includes('meraki')) return 'meraki_mx64';
    if (t.includes('firewall') || m.includes('asa') || n.includes('asa') || t.includes('asa')) return 'firewall_asa';

    // 5. Routers Cisco ISR y Gateways Wi-Fi
    const isWifiRouter = t.includes('homerouter') || t.includes('home_router') ||
      t.includes('router_wifi') || t.includes('wifi_router') ||
      t.includes('wireless_router') ||
      t.includes('wrt') || m.includes('wrt') ||
      t.includes('tenda') || m.includes('tenda') ||
      t.includes('mercusys') || m.includes('mercusys') ||
      t.includes('archer') || m.includes('archer') ||
      t.includes('819') || m.includes('819') || t.includes('829') || m.includes('829') ||
      ((t.includes('router') || m.includes('router') || cat === 'wireless') && (t.includes('wifi') || m.includes('wifi') || n.includes('wifi') || t.includes('wireless') || m.includes('wireless')));

    if (isWifiRouter) return 'wireless_router';
    if (t.includes('home_gateway') || m.includes('home_gateway') || m.includes('gateway') || n.includes('gateway')) return 'home_gateway';

    if (t.includes('2911') || m.includes('2911') || t.includes('2901') || m.includes('2901')) return 'router_2911';
    if (t.includes('4331') || m.includes('4331') || t.includes('4321') || m.includes('4321')) return 'router_4331';
    if (cat === 'routers' || t.includes('router') || m.includes('router') || n.includes('router') || t.includes('enrutador') || t.includes('cisco') || t.includes('mikrotik')) return 'router_default';

    // 6. Switches Cisco Catalyst, Hubs y Puentes L1/L2
    if (t.includes('3560') || m.includes('3560') || t.includes('3650') || m.includes('3650') || t.includes('multicapa') || m.includes('l3')) return 'switch_3560';
    if (t.includes('2960') || m.includes('2960') || t.includes('2950') || m.includes('2950')) return 'switch_2960';
    if (t.includes('bridge') || m.includes('bridge') || n.includes('puente')) return 'bridge';
    if (t.includes('splitter') || m.includes('splitter') || n.includes('divisor')) return 'bridge';
    if (t.includes('repeater') || m.includes('repeater') || n.includes('repetidor') || t.includes('hub') || m.includes('hub') || n.includes('concentrador')) return 'hub_pt';
    if (t.includes('switch') || m.includes('switch') || n.includes('switch') || t.includes('conmutador') || cat === 'switches') return 'switch_default';

    // 7. Controladores Wireless y Puntos de Acceso
    if (t.includes('wlc') || m.includes('wlc') || t.includes('controller') || m.includes('controller')) return 'wlc_3504';
    if (t.includes('catalyst') || m.includes('catalyst') || m.includes('9115') || n.includes('9115') || t.includes('9115')) return 'ap_catalyst';
    if (m.includes('3702') || n.includes('3702') || t.includes('3702') || m.includes('aironet') || t.includes('aironet')) return 'ap_aironet';
    if (t === 'ap' || t.startsWith('ap_') || t.includes('lap') || t.includes('access_point') || n.includes('access point') || n.includes('punto de acceso')) return 'access_point';

    // 8. Elementos de Canalización
    if (cat === 'conduits') return 'bridge';

    return 'router_default';
  }

  drawNodes3D() {
    const ctx = this.ctx;

    // Renderizar nodos ordenados por profundidad Y (los más lejanos primero)
    const sortedNodes = Array.from(this.engine.nodes.values()).sort((a, b) => a.y - b.y);

    sortedNodes.forEach(node => {
      const selected = this.isNodeSelected(node);
      const cx = node.x;
      const cy = node.y;

      ctx.save();
      this._drawNode3DSprite(ctx, cx, cy, node, selected);
      this._drawNode3DBadge(ctx, cx, cy, node, selected);
      ctx.restore();
    });
  }

  _drawNode3DSprite(ctx, cx, cy, node, selected) {
    const key = this._resolve3DSpriteKey(node);
    const scale = this.deviceScale || 1.0;

    // 1. Sombra de contacto natural y suave sin artefactos
    ctx.save();
    ctx.beginPath();
    const isTall = (key === 'server_rack' || key === 'cell_tower');
    const shadowY = isTall ? (cy + 24 * scale) : (cy + 18 * scale);
    const shadowRx = (isTall ? 32 : 48) * scale;
    const shadowRy = (isTall ? 11 : 14) * scale;
    ctx.ellipse(cx, shadowY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();
    ctx.restore();

    // 2. Halo de selección
    if (selected) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, shadowY, shadowRx + 8 * scale, shadowRy + 3 * scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ea7600';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#ea7600';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Renderizado de Hardware 3D exclusivamente con modelos Blender GLB (nunca mostrar sprites viejos)
    const glbSnap = window.Model3DManager?.getNode3DSnapshot?.(node);
    if (glbSnap && glbSnap.complete && glbSnap.naturalWidth > 0) {
      const img = glbSnap;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const isRack = (key === 'server_rack');
      const isTower = (key === 'cell_tower');
      const isPhone = (key === 'ip_phone' || key === 'voip_phone');
      const isIoT = key.startsWith('iot_');

      // Mitad del tamaño anterior para que al 100% de zoom en el lienzo se vea proporcionado
      let targetW = 180 * scale;
      if (isRack) targetW = 125 * scale;
      else if (isTower) targetW = 130 * scale;
      else if (isPhone) targetW = 130 * scale;
      else if (isIoT) targetW = 135 * scale;

      const targetH = (img.naturalHeight / img.naturalWidth) * targetW;
      const drawY = isRack ? (cy - targetH * 0.54) : (isTower ? (cy - targetH * 0.56) : (cy - targetH * 0.52));

      // Coordenadas redondeadas para eliminar aliasing y desenfoque por subpíxeles
      ctx.drawImage(img, Math.round(cx - targetW / 2), Math.round(drawY), Math.round(targetW), Math.round(targetH));
    }
  }

  _drawProceduralIsometric3D(ctx, cx, cy, key, node, selected) {
    const isPowerOn = Boolean(node.powerOn);
    const scale = this.deviceScale || 1.0;

    if (key.startsWith('router')) {
      const rx = 32 * scale, ry = 14 * scale, h = 18 * scale;
      const topY = cy - 2 * scale;

      ctx.fillStyle = '#080d16';
      ctx.beginPath();
      ctx.ellipse(cx, topY + h, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      const wallGrad = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      wallGrad.addColorStop(0, '#0f172a');
      wallGrad.addColorStop(0.3, '#1e293b');
      wallGrad.addColorStop(0.7, '#1e293b');
      wallGrad.addColorStop(1, '#0f172a');

      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.ellipse(cx, topY + h, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(cx - rx, topY);
      ctx.ellipse(cx, topY, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < 3; i++) {
        const px = cx - 14 * scale + i * 14 * scale;
        const py = topY + 8 * scale;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(px - 5 * scale, py - 3 * scale, 10 * scale, 6 * scale);
        ctx.fillStyle = isPowerOn ? '#22c55e' : (node.bootState === 'booting' ? '#f59e0b' : '#64748b');
        ctx.fillRect(px - 3 * scale, py - 4.5 * scale, 2.5 * scale, 1.5 * scale);
      }

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.stroke();
    } else {
      const rx = 30 * scale, ry = 12 * scale, h = 14 * scale;
      const topY = cy - 2 * scale;

      ctx.fillStyle = '#080d16';
      ctx.beginPath();
      ctx.ellipse(cx, topY + h, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, topY + h, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(cx - rx, topY);
      ctx.ellipse(cx, topY, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.stroke();
    }
  }

  _drawNode3DBadge(ctx, cx, cy, node, selected) {
    const scale = this.deviceScale || 1.0;
    const badgeY = cy + Math.round(36 * scale);
    const badgeW = Math.round(142 * scale);
    const badgeH = Math.round(24 * scale);
    const bx = cx - badgeW / 2;
    const by = badgeY;

    ctx.save();

    // Fondo del Badge (Glassmorphism oscuro pulido)
    this._roundRect(ctx, bx, by, badgeW, badgeH, Math.max(3, Math.round(5 * scale)));
    ctx.fillStyle = selected ? 'rgba(15, 23, 42, 0.95)' : 'rgba(10, 15, 26, 0.9)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ea7600' : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = selected ? 1.5 : 1;
    ctx.stroke();

    // LED indicador de estado físico / alimentación / arranque
    const isBooting = (node.bootState === 'booting');
    const dotX = bx + Math.round(10 * scale);
    const dotY = by + badgeH / 2;
    ctx.beginPath();
    ctx.arc(dotX, dotY, Math.max(2, 3 * scale), 0, Math.PI * 2);
    ctx.fillStyle = isBooting ? '#f59e0b' : (node.powerOn ? '#22c55e' : '#ef4444');
    ctx.shadowColor = isBooting ? '#f59e0b' : (node.powerOn ? '#22c55e' : '#ef4444');
    ctx.shadowBlur = isBooting ? 8 : 4;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Nombre del Dispositivo
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${Math.max(7, Math.round(9 * scale))}px Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let displayName = node.name || 'Nodo';
    if (displayName.length > 21) displayName = displayName.substring(0, 20) + '…';
    ctx.fillText(displayName, dotX + Math.round(7 * scale), by + 7.5 * scale);

    // Dirección IP o Estado de Encendido
    if (isBooting) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = `bold ${Math.max(6.5, Math.round(8 * scale))}px monospace`;
      ctx.fillText(node.bootDots || 'Encendiendo...', dotX + Math.round(7 * scale), by + 14.5 * scale);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = `${Math.max(6.5, Math.round(8 * scale))}px monospace`;
      const firstIface = Object.values(node.interfaces || {}).find(i => i?.ip) || Object.values(node.interfaces || {})[0];
      const ipStr = firstIface?.ip ? firstIface.ip : (node.powerOn ? 'Sin IP' : 'Apagado');
      ctx.fillText(ipStr, dotX + Math.round(7 * scale), by + 14.5 * scale);
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r = 4) {
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  _truncate(str, maxLen = 16) {
    if (!str) return '';
    return str.length > maxLen ? str.slice(0, maxLen - 1) + '…' : str;
  }

  _fitText(ctx, text, maxW) {
    if (!text) return '';
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) {
      t = t.slice(0, -1);
    }
    return t + '…';
  }

  _getLinkEndpointOffset() {
    if (this.renderMode === '3d') {
      const s = this.deviceScale || 1.0;
      return Math.max(102 * s, (this.CARD_W / 2) + 6);
    }
    return (this.CARD_W / 2) + 6;
  }

  // Hit test for connection endpoints / port indicator LEDs
  getLinkEndpointAtWorld(worldX, worldY) {
    const z = this.getEffectiveZoom();
    const threshold = 18 / Math.max(z, 0.5);
    const offset = this._getLinkEndpointOffset();

    let closestEndpoint = null;
    let minDistance = threshold;

    for (const link of this.engine.links) {
      const srcNode = this.engine.nodes.get(link.srcNodeId);
      const dstNode = this.engine.nodes.get(link.dstNodeId);
      if (!srcNode || !dstNode) continue;

      const pts = this.getLinkRenderPoints(link);
      if (pts.length < 2) continue;

      const pFirst = pts[0];
      const pSecond = pts[1] || pts[0];
      const pLast = pts[pts.length - 1];
      const pPrev = pts[pts.length - 2] || pts[pts.length - 1];

      const dx1 = pSecond.x - pFirst.x;
      const dy1 = pSecond.y - pFirst.y;
      const len1 = Math.hypot(dx1, dy1) || 1;
      const dx2 = pLast.x - pPrev.x;
      const dy2 = pLast.y - pPrev.y;
      const len2 = Math.hypot(dx2, dy2) || 1;

      const x1 = pFirst.x + (dx1 / len1) * Math.min(offset, len1 * 0.35);
      const y1 = pFirst.y + (dy1 / len1) * Math.min(offset, len1 * 0.35);
      const x2 = pLast.x - (dx2 / len2) * Math.min(offset, len2 * 0.35);
      const y2 = pLast.y - (dy2 / len2) * Math.min(offset, len2 * 0.35);

      const d1 = Math.hypot(worldX - x1, worldY - y1);
      if (d1 < minDistance) {
        minDistance = d1;
        closestEndpoint = { link, node: srcNode, isSrc: true, port: link.srcPort, peerNode: dstNode, peerPort: link.dstPort };
      }
      const d2 = Math.hypot(worldX - x2, worldY - y2);
      if (d2 < minDistance) {
        minDistance = d2;
        closestEndpoint = { link, node: dstNode, isSrc: false, port: link.dstPort, peerNode: srcNode, peerPort: link.srcPort };
      }
    }
    return closestEndpoint;
  }

  showPortSwitcherPopover(endpoint, clientX, clientY) {
    const existing = document.getElementById('port-switcher-popover');
    if (existing) existing.remove();

    const { link, node, isSrc, port } = endpoint;
    const pop = document.createElement('div');
    pop.id = 'port-switcher-popover';
    pop.style.cssText = 'position:fixed; z-index:11000; background:var(--blender-dark-850,#0f172a); border:1.5px solid var(--blender-orange,#ea7600); border-radius:8px; padding:12px; box-shadow:0 14px 35px rgba(0,0,0,0.45); font-family:sans-serif; color:var(--text-primary,#f8fafc); min-width:230px; font-size:11px;';

    const occupiedPorts = new Set();
    this.engine.links.forEach(l => {
      if (l.srcNodeId === node.id) occupiedPorts.add(l.srcPort);
      if (l.dstNodeId === node.id) occupiedPorts.add(l.dstPort);
    });

    const ifaces = Object.keys(node.interfaces || {});
    let portItemsHtml = '';
    ifaces.forEach(pName => {
      const isCurrent = (pName === port);
      const isOccupied = occupiedPorts.has(pName) && !isCurrent;
      if (isCurrent) {
        portItemsHtml += `<div style="padding:5px 8px;background:rgba(245,158,11,0.15);border:1px solid #f59e0b;border-radius:4px;font-family:monospace;color:#fbbf24;display:flex;align-items:center;justify-content:space-between"><span>● ${pName}</span><span style="font-size:9.5px;font-weight:700">Actual</span></div>`;
      } else if (isOccupied) {
        portItemsHtml += `<div style="padding:5px 8px;background:var(--blender-dark-800,#1e293b);border-radius:4px;font-family:monospace;color:var(--text-secondary,#64748b);display:flex;align-items:center;justify-content:space-between"><span>○ ${pName}</span><span style="font-size:9.5px">En uso</span></div>`;
      } else {
        portItemsHtml += `<button class="btn-sw-port" data-port="${pName}" style="padding:6px 8px;background:var(--blender-dark-800,#1e293b);border:1px solid var(--blender-border,#334155);border-radius:4px;font-family:monospace;color:var(--text-primary,#38bdf8);cursor:pointer;display:flex;align-items:center;justify-content:space-between;transition:background 0.15s"><span>⇄ ${pName}</span><span style="font-size:9.5px;color:#16a34a;font-weight:700">Libre</span></button>`;
      }
    });

    pop.innerHTML = `
      <div style="font-size:12px;font-weight:700;color:var(--blender-orange,#38bdf8);margin-bottom:4px;display:flex;align-items:center;justify-content:space-between">
        <span>Cambiar Puerto de Conexión</span>
        <button id="btn-close-port-sw" style="background:none;border:none;color:var(--text-secondary,#94a3b8);font-size:14px;cursor:pointer">&times;</button>
      </div>
      <div style="font-size:10px;color:var(--text-secondary,#94a3b8);margin-bottom:8px">
        Dispositivo: <strong style="color:var(--text-primary,#fff)">${node.name}</strong> (${node.modelName || node.type})
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;max-height:190px;overflow-y:auto;padding-right:2px">
        ${portItemsHtml}
      </div>
    `;

    let posX = clientX + 12;
    let posY = clientY - 40;
    if (posX + 250 > window.innerWidth) posX = window.innerWidth - 260;
    if (posY + 230 > window.innerHeight) posY = window.innerHeight - 240;
    pop.style.left = Math.max(10, posX) + 'px';
    pop.style.top = Math.max(10, posY) + 'px';

    document.body.appendChild(pop);

    pop.querySelectorAll('.btn-sw-port').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const newPort = btn.dataset.port;
        if (window.app?.reassignLinkPort) {
          window.app.reassignLinkPort(link, node.id, newPort);
        }
        pop.remove();
      });
    });

    pop.querySelector('#btn-close-port-sw')?.addEventListener('click', () => pop.remove());

    const onDismiss = (e) => {
      if (!pop.contains(e.target)) {
        pop.remove();
        window.removeEventListener('mousedown', onDismiss);
      }
    };
    setTimeout(() => window.addEventListener('mousedown', onDismiss), 50);
  }

}
