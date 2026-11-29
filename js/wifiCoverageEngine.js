/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - WI-FI COVERAGE & RF PROPAGATION ENGINE
   Real-world wireless RF propagation, Log-Distance Path Loss, 2.4GHz / 5GHz bands,
   precise concentric distance circles, animated expanding waves, and interactive
   circumference line hover detection with signal metrics (dBm / mW / MB/s).
   ========================================================================== */

class WifiCoverageEngine {
  constructor(canvasRenderer) {
    this.canvasRenderer = canvasRenderer;
    this.enabled = false; // Toggle for rendering Wi-Fi coverage bubbles
    this.hoveredCircumference = null;
    this.selectedCircumference = null;
    this.wavePhase = 0; // Continuous phase for expanding RF waves (0.0 to 1.0)

    // Start high-performance animation loop for expanding waves
    this._startWaveAnimation();
  }

  _startWaveAnimation() {
    setInterval(() => {
      if (this.enabled && this.hasWirelessNodes()) {
        this.wavePhase = (this.wavePhase + 0.015) % 1.0;
        if (this.canvasRenderer) {
          this.canvasRenderer.render();
        }
      }
    }, 40);

    // Continuous background wireless & IoT association loop (works even when RF bubbles are hidden)
    setInterval(() => {
      this.processClientRoaming();
    }, 1200);
  }

  toggleCoverage() {
    this.enabled = !this.enabled;
    if (this.canvasRenderer) this.canvasRenderer.render();
    return this.enabled;
  }

  hasWirelessNodes() {
    if (!this.canvasRenderer?.engine?.nodes) return false;
    for (const node of this.canvasRenderer.engine.nodes.values()) {
      if (this.isWirelessNode(node) && Boolean(node.powerOn)) return true;
    }
    return false;
  }

  // Check if a node is an RF transmitter (Router Wi-Fi, AP, Home Gateway, etc.)
  isWirelessNode(node) {
    if (!node) return false;
    const cat = (node.category || '').toLowerCase();
    const t = (node.type || '').toLowerCase();
    const m = (node.modelName || node.modelId || '').toLowerCase();
    const n = (node.name || '').toLowerCase();

    // STRICT EXCLUSION: End-user client devices NEVER radiate infrastructure Wi-Fi coverage waves!
    if (cat === 'hosts' || t.includes('laptop') || m.includes('laptop') || n.includes('laptop') ||
        t === 'pc' || m.includes('pc') || t === 'smartphone' || t === 'tablet' || t.includes('printer') ||
        t.includes('camera') || t.includes('sensor') || t.includes('actuator')) {
      return false;
    }

    // Only infrastructure transmitters: Wi-Fi routers, APs, Home Gateways
    return (
      t === 'ap' || t.startsWith('ap_') || t.includes('ap') || t.includes('access_point') || n.startsWith('ap') ||
      t.includes('homerouter') || t.includes('home_router') ||
      t.includes('router_wifi') || t.includes('wifi_router') ||
      t.includes('wireless_router') || t.includes('wrt') ||
      t.includes('aironet') || t.includes('catalyst_ap') ||
      m.includes('wrt') || m.includes('aironet') || m.includes('access point') ||
      (cat === 'wireless' && (t.includes('router') || m.includes('router') || n.includes('router') || t.includes('gateway') || t.includes('tenda') || t.includes('mercusys') || t.includes('archer') || t.includes('mr80x') || t.includes('mr70x') || t.includes('tx2')))
    );
  }

  // Technical RF specifications per device model (calibrated to 12m x 8m school lab scale)
  getDeviceRfSpecs(node) {
    const rawName = node.modelName || node.name || 'Router Wi-Fi';
    const cleanModel = rawName.replace(/\s*\(\d+\)$/, '').trim();
    const m = (node.modelName || node.modelId || node.name || '').toLowerCase();

    const isWifi6 = m.includes('ax') || m.includes('wifi 6') || m.includes('wi-fi 6') || m.includes('mr80x') || m.includes('mr70x') || m.includes('tx2') || m.includes('9115');
    const isAP = m.includes('aironet') || m.includes('catalyst') || m.includes('ap') || m.includes('access point');

    return {
      model: cleanModel,
      antennas: isWifi6 ? '4x Antenas de Alta Ganancia 5dBi con Beamforming' : (isAP ? '4x Antenas Internas Omnidireccionales MIMO' : '3x Antenas Omnidireccionales MIMO'),
      standards: isWifi6 ? '802.11ax/ac/n (Wi-Fi 6 Dual-Band)' : '802.11ac/n Dual-Band',
      txPower24Dbm: 20, // 100 mW
      txPower5Dbm: isWifi6 ? 23 : 21, // 200 mW / 125 mW
      maxThroughput5G: isWifi6 ? 2402 : 867, // Mbps
      maxThroughput24G: isWifi6 ? 574 : 300,
      maxSpeedMBps: isWifi6 ? 20.0 : 12.0, // MB/s en proximidad inmediata
      rangeMeters: 10.0 // Proporcional al aula de computación (12m x 8m)
    };
  }

  // Get discrete marked reference rings for a given router specifications
  getMarkedRings(specs) {
    const maxR = specs.rangeMeters || 10.0;
    return [
      { meters: 1.5, label: '1.5m • Proximidad (~100%)', color: '#22c55e', dash: [] },
      { meters: 3.0, label: '3.0m • Excelente (~80%)', color: '#06b6d4', dash: [] },
      { meters: 5.0, label: '5.0m • Buena (~60%)', color: '#38bdf8', dash: [4, 3] },
      { meters: 7.5, label: '7.5m • Aceptable (~40%)', color: '#f59e0b', dash: [5, 4] },
      { meters: maxR, label: `${maxR.toFixed(1)}m • Límite (~1 MB/s)`, color: '#ef4444', dash: [6, 4] }
    ];
  }

  /**
   * Log-Distance Path Loss Model for Indoor Environment:
   * PL(d) = PL(d0) + 10 * n * log10(d / d0)
   * Calculates signal power in dBm, milliwatts, and accurate speed in MB/s and Mbps.
   * At the outermost wave circumference, link speed falls to 1 MB/s.
   */
  calculateSignalMetrics(distanceMeters, specs) {
    const d = Math.max(0.5, distanceMeters);
    const n = 2.85; // Indoor path loss exponent (residential / office walls)
    const maxR = specs.rangeMeters || 15.0;

    // Dual-band calculation
    const pl24 = 40.0 + 10 * n * Math.log10(d);
    const pl5 = 46.5 + 10 * n * Math.log10(d);

    const rx24Dbm = Number((specs.txPower24Dbm - pl24).toFixed(1));
    const rx5Dbm = Number((specs.txPower5Dbm - pl5).toFixed(1));

    // Active power on the primary connection (5GHz for short range, fallback to 2.4GHz at long distance)
    const is5GActive = (d <= 9.0 && rx5Dbm >= -75);
    const primaryDbm = is5GActive ? rx5Dbm : rx24Dbm;
    const primaryBand = is5GActive ? '5 GHz' : '2.4 GHz';
    const primaryMw = Number(Math.pow(10, primaryDbm / 10).toFixed(6));

    // Realistic throughput fall-off in Megabytes/s (MB/s) and Megabits/s (Mbps):
    // Near: 10 to 15 MB/s (approx 80-300+ Mbps)
    // Edge (outermost ring): drops to 1 MB/s (8 Mbps)
    let speedMBps = 1.0;
    let speedMbps = 8;
    let qualityLabel = 'Excelente';
    let qualityColor = '#22c55e';

    const ratio = Math.min(1.0, d / maxR);

    if (ratio <= 0.20) {
      // Very close: 0 - 3m
      speedMBps = specs.maxSpeedMBps; // 10 - 15 MB/s
      speedMbps = is5GActive ? specs.maxThroughput5G : specs.maxThroughput24G;
      qualityLabel = 'Excelente (100%)';
      qualityColor = '#22c55e';
    } else if (ratio <= 0.40) {
      // 3 - 6m
      speedMBps = Math.round(specs.maxSpeedMBps * 0.75 * 10) / 10; // ~8 MB/s
      speedMbps = Math.round(is5GActive ? specs.maxThroughput5G * 0.70 : 150);
      qualityLabel = 'Muy Buena (85%)';
      qualityColor = '#10b981';
    } else if (ratio <= 0.65) {
      // 6 - 10m
      speedMBps = Math.round(specs.maxSpeedMBps * 0.45 * 10) / 10; // ~5 MB/s
      speedMbps = is5GActive ? 54 : 48;
      qualityLabel = 'Buena (65%)';
      qualityColor = '#38bdf8';
    } else if (ratio <= 0.85) {
      // 10 - 13m
      speedMBps = Math.round(specs.maxSpeedMBps * 0.22 * 10) / 10; // ~2.5 MB/s
      speedMbps = 24;
      qualityLabel = 'Aceptable (40%)';
      qualityColor = '#f59e0b';
    } else if (ratio <= 1.0) {
      // Outermost wave circumference (13 - 16m): drops to 1 MB/s!
      speedMBps = 1.0; // 1 MB/s as specifically requested by user!
      speedMbps = 8;
      qualityLabel = 'Límite de Cobertura (15%)';
      qualityColor = '#ef4444';
    } else {
      // Beyond outer edge
      speedMBps = 0.0;
      speedMbps = 0;
      qualityLabel = 'Fuera de Cobertura';
      qualityColor = '#64748b';
    }

    return {
      distanceMeters: Number(d.toFixed(2)),
      rxDbm: primaryDbm,
      rxMw: primaryMw,
      rx24Dbm,
      rx5Dbm,
      activeBand: primaryBand,
      speedMBps,
      speedMbps,
      qualityLabel,
      qualityColor,
      is5GActive
    };
  }

  // Draw concentric propagation waves for all active wireless transmitters
  drawCoverageWaves(ctx, blueprintManager) {
    if (!this.enabled || !this.canvasRenderer?.engine?.nodes) return;
    const pxPerMeter = blueprintManager ? blueprintManager.pxPerMeter : 85.0;
    const zoom = this.canvasRenderer?.getEffectiveZoom ? this.canvasRenderer.getEffectiveZoom() : (this.canvasRenderer?.zoom || 1.0);

    this.canvasRenderer.engine.nodes.forEach(node => {
      if (!this.isWirelessNode(node) || !node.powerOn) return;

      const specs = this.getDeviceRfSpecs(node);
      const cx = node.x;
      const cy = node.y;
      const maxRadiusPx = specs.rangeMeters * pxPerMeter;
      const markedRings = this.getMarkedRings(specs);

      ctx.save();

      // 1. REAL-TIME EXPANDING WAVES (Pulsing outwards from antenna)
      // 3 expanding wave fronts traveling smoothly from center to maxRadius
      const waveCount = 3;
      for (let i = 0; i < waveCount; i++) {
        const offset = (this.wavePhase + i / waveCount) % 1.0;
        const waveRadiusPx = offset * maxRadiusPx;
        if (waveRadiusPx < 8) continue;

        // Wave fades out smoothly as it approaches outer boundary
        const waveAlpha = Math.max(0, 0.40 * (1.0 - offset));
        ctx.beginPath();
        ctx.arc(cx, cy, waveRadiusPx, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = (1.8 / zoom);
        ctx.stroke();
      }

      // 2. DISCRETE MARKED REFERENCE RINGS (Circunferencias métricas concéntricas)
      markedRings.forEach(ring => {
        const rPx = ring.meters * pxPerMeter;
        const isSelected = (this.selectedCircumference &&
          this.selectedCircumference.node === node &&
          this.selectedCircumference.ringMeters === ring.meters);

        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);

        if (isSelected) {
          // Highlighted ring when hovering directly over the circumference line
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = (3.2 / zoom);
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = (1.4 / zoom);
          ctx.shadowColor = 'transparent';
          ctx.setLineDash(ring.dash.map(v => v / zoom));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowColor = 'transparent';

        // Draw small metric badge on top of each marked circumference
        if (zoom >= 0.5) {
          const badgeY = cy - rPx;
          ctx.fillStyle = isSelected ? '#38bdf8' : 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = 1 / zoom;

          const labelText = ring.label;
          ctx.font = `bold ${10 / zoom}px var(--font-mono, monospace)`;
          const textW = ctx.measureText(labelText).width;
          const pad = 4 / zoom;

          ctx.beginPath();
          this._roundRect(ctx, cx - textW / 2 - pad, badgeY - (7 / zoom), textW + pad * 2, 14 / zoom, 3 / zoom);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isSelected ? '#0f172a' : '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, cx, badgeY);
        }
      });

      // 3. Central RF beacon icon at transmitter center
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.85)';
      ctx.lineWidth = 1.6 / zoom;
      ctx.stroke();

      // If hovering this node's circumference, draw intersection dot on the line
      if (this.hoveredCircumference && this.hoveredCircumference.node === node) {
        const h = this.hoveredCircumference;
        const angle = Math.atan2(this.canvasRenderer.mouseWorldY - cy, this.canvasRenderer.mouseWorldX - cx);
        const dotX = cx + h.ringRadiusPx * Math.cos(angle);
        const dotY = cy + h.ringRadiusPx * Math.sin(angle);

        // Glowing focal intersection bead
        ctx.beginPath();
        ctx.arc(dotX, dotY, 5 / zoom, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(dotX, dotY, 9 / zoom, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5 / zoom;
        ctx.stroke();
        ctx.shadowColor = 'transparent';
      }

      ctx.restore();
    });
  }

  // Detect if mouse cursor is positioned EXACTLY on the circumference of a Wi-Fi circle
    // On mousemove: completely disable hover tooltip to eliminate visual clutter and confusion
  inspectHoveredWifi(worldX, worldY, blueprintManager) {
    this.hoveredCircumference = null;
    return null;
  }

  // Detect when user explicitly CLICKS directly ON a Wi-Fi circumference line
  inspectClickedWifi(worldX, worldY, blueprintManager, screenX, screenY) {
    if (!this.enabled || !this.canvasRenderer?.engine?.nodes) {
      return null;
    }

    const pxPerMeter = (blueprintManager && blueprintManager.pxPerMeter) ? blueprintManager.pxPerMeter : 85.0;
    const zoom = this.canvasRenderer?.getEffectiveZoom ? this.canvasRenderer.getEffectiveZoom() : (this.canvasRenderer?.zoom || 1.0);
    const hitTolerancePx = Math.max(6.0, 8.0 / zoom);

    let matchedRing = null;
    let closestDiff = Infinity;

    for (const node of this.canvasRenderer.engine.nodes.values()) {
      if (!this.isWirelessNode(node) || !node.powerOn) continue;

      const distPx = Math.hypot(worldX - node.x, worldY - node.y);
      // If user clicked right on the device icon, delegate to node selection
      if (distPx < 28) continue;

      const specs = this.getDeviceRfSpecs(node);
      const markedRings = this.getMarkedRings(specs);

      // Match ONLY when clicking directly on the ring circumference line
      for (const ring of markedRings) {
        const ringPx = ring.meters * pxPerMeter;
        const diff = Math.abs(distPx - ringPx);
        if (diff <= hitTolerancePx && diff < closestDiff) {
          closestDiff = diff;
          const metrics = this.calculateSignalMetrics(ring.meters, specs);
          matchedRing = {
            node,
            specs,
            metrics,
            ringMeters: ring.meters,
            ringRadiusPx: ringPx,
            ringLabel: ring.label,
            isMarkedRing: true,
            clickScreenX: screenX,
            clickScreenY: screenY,
            clickWorldX: worldX,
            clickWorldY: worldY
          };
        }
      }

      if (matchedRing) break;
    }

    return matchedRing;
  }

  // Draw floating enterprise RF tooltip when mouse hovers EXACTLY on a circumference line
  drawSelectedTooltip(ctx, zoom) {
    if (!this.selectedCircumference) return;

    const { node, specs, metrics, ringMeters, ringLabel, clickScreenX, clickScreenY } = this.selectedCircumference;
    const padding = 12;
    const boxW = 310;
    const boxH = 152;

    const cWidth = this.canvasRenderer?.canvas?.width || 1200;
    const cHeight = this.canvasRenderer?.canvas?.height || 800;

    let x = (clickScreenX || 200) + 16;
    let y = (clickScreenY || 200) - boxH - 12;

    if (x + boxW > cWidth - 20) x = (clickScreenX || 200) - boxW - 16;
    if (y < 20) y = (clickScreenY || 200) + 20;
    if (y + boxH > cHeight - 20) y = cHeight - boxH - 20;
    if (x < 20) x = 20;

    ctx.save();
    // Shadow & Background Container
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.97)';
    ctx.strokeStyle = metrics.qualityColor || '#38bdf8';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    this._roundRect(ctx, x, y, boxW, boxH, 8);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    // 1. Header: Circunferencia / Onda Wi-Fi
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`📶 Onda Wi-Fi • ${ringLabel} (${ringMeters}m)`, x + padding, y + padding);

    // Close Hint Badge
    ctx.fillStyle = '#64748b';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Clic fuera para cerrar ✕', x + boxW - padding, y + padding + 1);

    // 2. Hardware Model & IP
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Inter, sans-serif';
    const ipStr = node.ip || (node.interfaces?.FastEthernet0?.ip) || (node.interfaces?.Wlan0?.ip) || '192.168.1.1';
    ctx.fillText(`${specs.model} | IP: ${ipStr}`, x + padding, y + padding + 18);

    // Divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + padding, y + 46);
    ctx.lineTo(x + boxW - padding, y + 46);
    ctx.stroke();

    // 3. Technical RF Rows
    ctx.font = '10px var(--font-mono, monospace)';

    // Row 1: Potencia de Señal (dBm y mW)
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Potencia:', x + padding, y + 54);
    ctx.fillStyle = metrics.qualityColor;
    ctx.font = 'bold 11px var(--font-mono, monospace)';
    ctx.fillText(`${metrics.rxDbm} dBm  (${metrics.rxMw} mW)`, x + 110, y + 54);

    // Row 2: Frecuencia de Operación
    ctx.font = '10px var(--font-mono, monospace)';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Frecuencia:', x + padding, y + 72);
    ctx.fillStyle = '#e2e8f0';
    const freqDetails = metrics.is5GActive
      ? '5 GHz (Canal 36, 80 MHz, AX/AC)'
      : '2.4 GHz (Canal 6, 20 MHz, N/B/G)';
    ctx.fillText(freqDetails, x + 110, y + 72);

    // Row 3: Velocidad Teórica / Tasa de Enlace
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Tasa de Enlace:', x + padding, y + 90);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`${metrics.speedMbps} Mbps (~ ${metrics.speedMBSec} MB/s)`, x + 110, y + 90);

    // Row 4: Atenuación / FSPL
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Atenuación Espacial:', x + padding, y + 108);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`${metrics.fspl} dB de pérdida en ${ringMeters}m`, x + 110, y + 108);

    // Row 5: Estado de Cobertura
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Calidad de Señal:', x + padding, y + 126);
    ctx.fillStyle = metrics.qualityColor;
    ctx.font = 'bold 10.5px Inter, sans-serif';
    ctx.fillText(`● ${metrics.qualityText}`, x + 110, y + 126);

    ctx.restore();
  }


  // =========================================================================
  // CO-CHANNEL INTERFERENCE (CCI) & SPECTRUM ANALYSIS
  // =========================================================================
  calculateCciInterference() {
    const conflicts = [];
    if (!this.canvasRenderer?.engine?.nodes) return conflicts;
    const apList = [];
    this.canvasRenderer.engine.nodes.forEach(node => {
      if (this.isWirelessNode(node) && node.powerOn) {
        const specs = this.getDeviceRfSpecs(node);
        const channel = node.wirelessConfig?.channel || 6;
        apList.push({ node, specs, channel, x: node.x, y: node.y, range: specs.rangeMeters || 10.0 });
      }
    });

    for (let i = 0; i < apList.length; i++) {
      for (let j = i + 1; j < apList.length; j++) {
        const ap1 = apList[i];
        const ap2 = apList[j];
        if (ap1.channel === ap2.channel) {
          const distPx = Math.hypot(ap2.x - ap1.x, ap2.y - ap1.y);
          const distM = this.canvasRenderer.blueprintManager
            ? parseFloat(this.canvasRenderer.blueprintManager.pixelsToMeters(distPx))
            : (distPx / 20);
          const overlapThreshold = (ap1.range + ap2.range) * 0.95;
          if (distM < overlapThreshold) {
            conflicts.push({
              ap1: ap1.node,
              ap2: ap2.node,
              channel: ap1.channel,
              distM: parseFloat(distM.toFixed(1)),
              sinrDegradation: Math.min(50, Math.round((1 - distM / overlapThreshold) * 45 + 10))
            });
          }
        }
      }
    }
    return conflicts;
  }

  // =========================================================================
  // DYNAMIC CLIENT ROAMING (802.11k/v/r FAST ROAMING)
  // =========================================================================
  processClientRoaming() {
    if (!this.canvasRenderer?.engine?.nodes) return;
    const engine = this.canvasRenderer.engine;
    const apList = [];
    const clientList = [];

    engine.nodes.forEach(n => {
      if (!n.powerOn) return;
      if (this.isWirelessNode(n)) {
        apList.push(n);
      } else {
        const t = (n.type || '').toLowerCase();
        const cat = (n.category || '').toLowerCase();
        const hasWirelessPort = Object.keys(n.interfaces || {}).some(k => k.toLowerCase().startsWith('wireless') || k.toLowerCase().startsWith('wlan'));
        if (hasWirelessPort || cat === 'iot' || t.includes('laptop') || t.includes('phone') || t.includes('tablet') ||
            t.includes('camera') || t.includes('sensor') || t.includes('actuator') || t.includes('smart')) {
          clientList.push(n);
        }
      }
    });

    if (apList.length === 0) {
      clientList.forEach(client => {
        if (client.connectedWifiNodeId) {
          client.connectedWifiNodeId = null;
          engine.removeWirelessLinksFor?.(client.id);
        }
      });
      return;
    }
    if (clientList.length === 0) return;

    clientList.forEach(client => {
      const desiredSsid = client.wirelessConfig?.ssid || '';
      let currentAp = client.connectedWifiNodeId ? engine.nodes.get(client.connectedWifiNodeId) : null;
      let currentRssiDbm = -999;
      if (currentAp && currentAp.powerOn) {
        const distPx = Math.hypot(currentAp.x - client.x, currentAp.y - client.y);
        const distM = this.canvasRenderer.blueprintManager
          ? parseFloat(this.canvasRenderer.blueprintManager.pixelsToMeters(distPx))
          : (distPx / 20);
        const specs = this.getDeviceRfSpecs(currentAp);
        const metrics = this.calculateSignalMetrics(distM, specs);
        currentRssiDbm = metrics.rxDbm;
      }

      // Check if candidate AP offers a significantly stronger signal (and matching SSID if configured)
      let bestAp = currentAp;
      let bestRssiDbm = currentRssiDbm;

      apList.forEach(candAp => {
        const candSsid = candAp.wirelessConfig?.ssid || 'Cisco-Enterprise-WLAN';
        if (desiredSsid && desiredSsid !== candSsid) return;
        const distPx = Math.hypot(candAp.x - client.x, candAp.y - client.y);
        const distM = this.canvasRenderer.blueprintManager
          ? parseFloat(this.canvasRenderer.blueprintManager.pixelsToMeters(distPx))
          : (distPx / 20);
        const specs = this.getDeviceRfSpecs(candAp);
        const metrics = this.calculateSignalMetrics(distM, specs);
        const candRssi = metrics.rxDbm;
        if (candRssi > bestRssiDbm + 6 || (currentRssiDbm < -75 && candRssi > -70)) {
          bestAp = candAp;
          bestRssiDbm = candRssi;
        }
      });

      if (bestAp && bestRssiDbm >= -82) {
        if (!currentAp || bestAp.id !== currentAp.id) {
          const oldName = currentAp ? currentAp.name : 'Ninguno';
          client.connectedWifiNodeId = bestAp.id;
          engine.ensureWirelessLink?.(client.id, bestAp.id);
          if (window.app && currentAp) {
            window.app._showToast(
              `🔄 Roaming 802.11r: ${client.name} conmutó a ${bestAp.name} (${bestRssiDbm} dBm, antes: ${oldName}).`,
              'info'
            );
          }
        } else {
          engine.ensureWirelessLink?.(client.id, bestAp.id);
        }
      } else if (client.connectedWifiNodeId) {
        client.connectedWifiNodeId = null;
        engine.removeWirelessLinksFor?.(client.id);
      }
    });
  }

  // Validate Wi-Fi credentials (SSID & WPA2-PSK)
  validateWifiCredentials(clientNode, targetApNode, ssid, psk) {
    if (!targetApNode || !targetApNode.powerOn) {
      return { success: false, msg: 'Punto de Acceso apagado o fuera de servicio.' };
    }
    const targetSsid = targetApNode.wirelessConfig?.ssid || 'Cisco-Enterprise-WLAN';
    const targetPsk = targetApNode.wirelessConfig?.psk || 'CiscoPacketTracer2026';
    const authType = targetApNode.wirelessConfig?.auth || 'wpa2';

    if (ssid !== targetSsid) {
      return { success: false, msg: `Red SSID '${ssid}' no encontrada en el radio de alcance.` };
    }

    if (authType !== 'open' && psk !== targetPsk) {
      return { success: false, msg: 'Autenticación fallida: Clave WPA2-PSK incorrecta.' };
    }

    clientNode.connectedWifiNodeId = targetApNode.id;
    return { success: true, msg: `Conectado exitosamente a ${targetSsid} en ${targetApNode.name}.` };
  }

  _roundRect(ctx, x, y, w, h, r) {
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
}

window.WifiCoverageEngine = WifiCoverageEngine;
