/* ==========================================================================
   JASPE PACKET TRACER GOD EDITION - BLUEPRINT & REAL SCALE ENGINE
   Supports architectural floor plans (PNG, JPG, WEBP, SVG, PDF), interactive
   metric grid, scale calibration (pixels/meter), and real-time distance measurements.
   ========================================================================== */

class BlueprintManager {
  constructor(canvasRenderer) {
    this.canvasRenderer = canvasRenderer;
    this.image = null;
    this.fileName = '';
    this.x = 0;
    this.y = 0;
    this.scale = 1.0;
    this.opacity = 0.70;
    this.visible = true;
    this.width = 0;
    this.height = 0;

    // Real-world scale calibration: Default 25 pixels = 1.0 meter
    // (e.g. 100 pixels = 4 meters; typical architectural CAD scale 1:50 or 1:100)
    this.pxPerMeter = 85.0;

    // Grid settings
    this.showGrid = true;
    this.snapToGrid = false;
    this.gridSpacingMeters = 1.0; // 1 square = 1 meter
    this.majorGridMeters = 5.0;   // Bolder line every 5 meters

    // Calibration tool state
    this.isCalibrating = false;
    this.calibrationPoints = [];
    this.targetCalibrationMeters = 5.0;

    // Initialize PDF.js worker if available locally
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
    }
  }

  // Set real-world scale directly
  setScalePixelsPerMeter(pxPerMeter) {
    if (pxPerMeter > 1 && pxPerMeter < 500) {
      this.pxPerMeter = Number(pxPerMeter);
      if (this.canvasRenderer) this.canvasRenderer.render();
      window.collaborationEngine?.pushLocalTopologyChange?.(true);
    }
  }

  pixelsToMeters(px) {
    return Number((Math.abs(px) / this.pxPerMeter).toFixed(2));
  }

  metersToPixels(m) {
    return Number(m) * this.pxPerMeter;
  }

  // Load blueprint from File input (Image or PDF)
  async loadFromFile(file) {
    if (!file) return;
    this.fileName = file.name;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      await this._loadPdfFile(file);
    } else {
      await this._loadImageFile(file);
    }
  }

  _loadImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          this.image = img;
          this.width = img.naturalWidth || img.width;
          this.height = img.naturalHeight || img.height;

          this.crispCanvas = null;

          // Center blueprint on canvas world origin (0, 0)
          this.x = -this.width / 2;
          this.y = -this.height / 2;
          this.visible = true;
          this.vectorizedPath = null;
          this.isVectorized = false;
          this._cachedSyncSrc = null;
          this._cachedSyncDataUrl = null;
          if (this.canvasRenderer) this.canvasRenderer.render();
          window.collaborationEngine?.pushLocalTopologyChange?.(true);
          resolve(true);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async _loadPdfFile(file) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      if (!window.pdfjsLib) {
        throw new Error("PDF.js library is not loaded.");
      }
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(1);

      // Render at high DPI (scale 2.0) for crystal-clear architectural lines
      const viewport = page.getViewport({ scale: 2.0 });
      const offCanvas = document.createElement('canvas');
      offCanvas.width = viewport.width;
      offCanvas.height = viewport.height;
      const ctx = offCanvas.getContext('2d');

      await page.render({ canvasContext: ctx, viewport }).promise;

      const dataUrl = offCanvas.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        this.image = img;
        this.width = img.width;
        this.height = img.height;
        this.x = -this.width / 2;
        this.y = -this.height / 2;
        this.visible = true;
        this._cachedSyncSrc = null;
        this._cachedSyncDataUrl = null;
        if (this.canvasRenderer) this.canvasRenderer.render();
        window.collaborationEngine?.pushLocalTopologyChange?.(true);
      };
      img.src = dataUrl;
      return true;
    } catch (err) {
      console.error("Error loading PDF blueprint:", err);
      throw err;
    }
  }

  // Serialize blueprint (compressed & cached) for live sync / supervision / save
  serializeForSync() {
    if (!this.image || !this.image.src) return null;
    try {
      let dataUrl = this._cachedSyncDataUrl;
      if (!dataUrl || this._cachedSyncSrc !== this.image.src) {
        const maxDim = 1400;
        const w = this.image.naturalWidth || this.width || 800;
        const h = this.image.naturalHeight || this.height || 600;
        const ratio = Math.min(1, maxDim / Math.max(w, h, 1));
        const cw = Math.max(1, Math.round(w * ratio));
        const ch = Math.max(1, Math.round(h * ratio));
        const off = document.createElement('canvas');
        off.width = cw;
        off.height = ch;
        const ctx = off.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(this.image, 0, 0, cw, ch);
        dataUrl = off.toDataURL('image/jpeg', 0.80);
        this._cachedSyncSrc = this.image.src;
        this._cachedSyncDataUrl = dataUrl;
      }
      return {
        fileName: this.fileName || 'Plano',
        x: this.x,
        y: this.y,
        scale: this.scale,
        opacity: this.opacity,
        visible: this.visible,
        width: this.width,
        height: this.height,
        pxPerMeter: this.pxPerMeter,
        showGrid: this.showGrid,
        dataUrl
      };
    } catch (e) {
      return null;
    }
  }

  // Apply remote blueprint state (broadcast / supervision / project load)
  applySyncedState(bpData) {
    if (!bpData || !bpData.dataUrl) {
      if (this.image) {
        this.image = null;
        this.fileName = '';
        this.width = 0;
        this.height = 0;
        this.visible = false;
        this._lastAppliedDataUrl = null;
        if (this.canvasRenderer) this.canvasRenderer.render();
      }
      return;
    }
    this.fileName = bpData.fileName || 'Plano';
    this.x = Number(bpData.x || 0);
    this.y = Number(bpData.y || 0);
    this.scale = Number(bpData.scale || 1.0);
    this.opacity = typeof bpData.opacity === 'number' ? bpData.opacity : 0.70;
    this.visible = bpData.visible !== false;
    this.width = Number(bpData.width || 0);
    this.height = Number(bpData.height || 0);
    if (bpData.pxPerMeter) this.pxPerMeter = Number(bpData.pxPerMeter);
    if (typeof bpData.showGrid === 'boolean') this.showGrid = bpData.showGrid;

    if (this._lastAppliedDataUrl === bpData.dataUrl && this.image) {
      if (this.canvasRenderer) this.canvasRenderer.render();
      return;
    }
    this._lastAppliedDataUrl = bpData.dataUrl;
    const img = new Image();
    img.onload = () => {
      this.image = img;
      if (!this.width) this.width = img.naturalWidth || img.width;
      if (!this.height) this.height = img.naturalHeight || img.height;
      this.crispCanvas = null;
      if (this.canvasRenderer) this.canvasRenderer.render();
    };
    img.src = bpData.dataUrl;
  }

  // Clear current blueprint completely from canvas
  clearBlueprint() {
    this.image = null;
    this.fileName = '';
    this.vectorizedPath = null;
    this.isVectorized = false;
    this.crispCanvas = null;
    this._cachedSyncSrc = null;
    this._cachedSyncDataUrl = null;
    this._lastAppliedDataUrl = null;
    this.width = 0;
    this.height = 0;
    this.visible = false;
    const quickInput = document.getElementById('blueprint-quick-file-input');
    if (quickInput) quickInput.value = '';
    const bpInput = document.getElementById('bp-file-input');
    if (bpInput) bpInput.value = '';
    const fnLabel = document.getElementById('bp-file-name');
    if (fnLabel) fnLabel.textContent = 'Ningún plano cargado';
    if (this.canvasRenderer) {
      if (this.canvasRenderer.blueprint) this.canvasRenderer.blueprint = null;
      this.canvasRenderer.render();
    }
    window.collaborationEngine?.pushLocalTopologyChange?.(true);
    if (window.app?._showToast) {
      window.app._showToast('Plano arquitectónico retirado completamente del lienzo.', 'info');
    }
  }

  // Interactive 2-point calibration
  startCalibration(targetMeters = 5.0) {
    this.isCalibrating = true;
    this.calibrationPoints = [];
    this.targetCalibrationMeters = targetMeters;
    if (window.app && window.app._showToast) {
      window.app._showToast(`📐 Modo Calibración: Haz clic en el PRIMER punto de referencia en el plano.`, 'info');
    }
  }

  handleCalibrationClick(worldX, worldY) {
    if (!this.isCalibrating) return false;

    this.calibrationPoints.push({ x: worldX, y: worldY });

    if (this.calibrationPoints.length === 1) {
      if (window.app && window.app._showToast) {
        window.app._showToast(`📐 Haz clic en el SEGUNDO punto de referencia en el plano.`, 'info');
      }
      return true;
    }

    if (this.calibrationPoints.length >= 2) {
      const p1 = this.calibrationPoints[0];
      const p2 = this.calibrationPoints[1];
      const distPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);

      if (distPx > 5) {
        this.pxPerMeter = distPx / this.targetCalibrationMeters;
        if (window.app && window.app._showToast) {
          window.app._showToast(`✅ Escala calibrada: ${distPx.toFixed(1)} px = ${this.targetCalibrationMeters} m (${this.pxPerMeter.toFixed(2)} px/m).`, 'success');
        }
      }

      this.isCalibrating = false;
      this.calibrationPoints = [];
      if (this.canvasRenderer) this.canvasRenderer.render();
      return true;
    }

    return false;
  }

  vectorizeCurrentBlueprint() {
    if (!this.image) {
      if (window.app?._showToast) window.app._showToast('Carga primero una imagen de plano para vectorizarla.', 'warning');
      return false;
    }

    try {
      const w = Math.min(this.width || 1200, 2400);
      const h = Math.min(this.height || 800, 2400);
      const offCanvas = document.createElement('canvas');
      offCanvas.width = w;
      offCanvas.height = h;
      const oCtx = offCanvas.getContext('2d');
      oCtx.drawImage(this.image, 0, 0, w, h);
      const imgData = oCtx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const path = new Path2D();
      const step = 2;
      const threshold = 125;
      const scaleX = (this.width * this.scale) / w;
      const scaleY = (this.height * this.scale) / h;

      for (let y = 0; y < h; y += step) {
        let inSegment = false;
        let startX = 0;
        for (let x = 0; x < w; x += step) {
          const idx = (y * w + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          const isLine = lum < threshold;

          if (isLine) {
            if (!inSegment) {
              inSegment = true;
              startX = x;
            }
          } else {
            if (inSegment) {
              inSegment = false;
              if (x - startX >= step * 2) {
                path.moveTo(this.x + startX * scaleX, this.y + y * scaleY);
                path.lineTo(this.x + x * scaleX, this.y + y * scaleY);
              }
            }
          }
        }
        if (inSegment && w - startX >= step * 2) {
          path.moveTo(this.x + startX * scaleX, this.y + y * scaleY);
          path.lineTo(this.x + w * scaleX, this.y + y * scaleY);
        }
      }

      this.vectorizedPath = path;
      this.isVectorized = true;
      if (this.canvasRenderer) this.canvasRenderer.render();
      if (window.app?._showToast) {
        window.app._showToast('⚡ Plano vectorizado en curvas SVG de alta definición (Zoom infinito nítido).', 'success');
      }
      return true;
    } catch (err) {
      console.error('Error vectorizing blueprint:', err);
      if (window.app?._showToast) window.app._showToast('Error vectorizando plano: ' + err.message, 'error');
      return false;
    }
  }

  // Render the blueprint layer below network devices
  drawBlueprint(ctx) {
    if (!this.visible || !this.image) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1.0, this.opacity));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const renderW = this.width * this.scale;
    const renderH = this.height * this.scale;

    ctx.drawImage(this.image, this.x, this.y, renderW, renderH);

    // Bounding border when calibrating
    if (this.isCalibrating) {
      ctx.strokeStyle = '#ea7600';
      ctx.lineWidth = 2 / (this.canvasRenderer?.getEffectiveZoom() || 1);
      ctx.strokeRect(this.x, this.y, renderW, renderH);
    }

    ctx.restore();
  }

  // Render metric grid with meter scale markings ON TOP of blueprint
  drawGrid(ctx, canvasWidth, canvasHeight, panX, panY, zoom) {
    if (!this.showGrid) return;

    const z = Math.max(zoom || 1.0, 0.1);
    const viewLeft = -(panX || 0) / z;
    const viewTop = -(panY || 0) / z;
    const viewRight = ((canvasWidth || 800) - (panX || 0)) / z;
    const viewBottom = ((canvasHeight || 600) - (panY || 0)) / z;

    const gridPx = this.pxPerMeter * this.gridSpacingMeters; // 1m in pixels
    if (gridPx * z < 8) return; // Avoid excessive moiré lines

    const startX = Math.floor(viewLeft / gridPx) * gridPx;
    const endX = Math.ceil(viewRight / gridPx) * gridPx;
    const startY = Math.floor(viewTop / gridPx) * gridPx;
    const endY = Math.ceil(viewBottom / gridPx) * gridPx;

    const majorStepMeters = (zoom > 1.2) ? 2.0 : (zoom < 0.5 ? 10.0 : 5.0);
    const majorStepPx = this.pxPerMeter * majorStepMeters;

    ctx.save();
    ctx.lineWidth = 1 / zoom;

    // 1. Minor 1-meter grid lines (adapts to Light & Dark themes)
    const isLight = document.body?.classList.contains('theme-light-mode');
    ctx.beginPath();
    ctx.strokeStyle = this.image
      ? 'rgba(56, 189, 248, 0.28)'
      : (isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.05)');
    for (let x = startX; x <= endX; x += gridPx) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridPx) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // 2. Major 5-meter grid lines
    ctx.beginPath();
    ctx.strokeStyle = this.image
      ? 'rgba(234, 118, 0, 0.45)'
      : (isLight ? 'rgba(15, 23, 42, 0.20)' : 'rgba(234, 118, 0, 0.20)');
    const majorStartX = Math.floor(viewLeft / majorStepPx) * majorStepPx;
    const majorEndX = Math.ceil(viewRight / majorStepPx) * majorStepPx;
    const majorStartY = Math.floor(viewTop / majorStepPx) * majorStepPx;
    const majorEndY = Math.ceil(viewBottom / majorStepPx) * majorStepPx;

    for (let x = majorStartX; x <= majorEndX; x += majorStepPx) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = majorStartY; y <= majorEndY; y += majorStepPx) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // 3. Grid metric coordinate markers (at major intersections when reasonably zoomed in)
    if (zoom >= 0.75) {
      ctx.fillStyle = 'rgba(234, 118, 0, 0.45)';
      ctx.font = `${9 / zoom}px monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      for (let x = majorStartX; x <= majorEndX; x += majorStepPx * 2) {
        const metersX = (x / this.pxPerMeter).toFixed(0);
        ctx.fillText(`${metersX}m`, x + 3 / zoom, majorStartY + 3 / zoom);
      }
    }

    // 4. Calibration points active feedback
    if (this.isCalibrating && this.calibrationPoints.length > 0) {
      ctx.fillStyle = '#ea7600';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 / zoom;

      this.calibrationPoints.forEach((pt, idx) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6 / zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillText(`P${idx + 1}`, pt.x + 8 / zoom, pt.y - 8 / zoom);
      });
    }

    ctx.restore();
  }

  // Draw fixed screen scale bar on bottom-left corner
  drawScaleLegend(ctx, screenW, screenH) {
    ctx.save();
    // Choose nice round metric scale length: 5m, 10m, or 2m
    const zoom = this.canvasRenderer ? (this.canvasRenderer.getEffectiveZoom ? this.canvasRenderer.getEffectiveZoom() : this.canvasRenderer.zoom) : 1.0;
    let targetMeters = 5;
    let barPx = targetMeters * this.pxPerMeter * zoom;

    if (barPx > 220) {
      targetMeters = 2;
      barPx = targetMeters * this.pxPerMeter * zoom;
    } else if (barPx < 60) {
      targetMeters = 10;
      barPx = targetMeters * this.pxPerMeter * zoom;
    }

    const marginX = 24;
    const marginY = screenH - 22;

    // Background pill
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(234, 118, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    this._roundRect(ctx, marginX - 8, marginY - 18, barPx + 16, 28, 4);
    ctx.fill();
    ctx.stroke();

    // Scale line with end ticks
    ctx.strokeStyle = '#ea7600';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(marginX, marginY);
    ctx.lineTo(marginX + barPx, marginY);
    // Left tick
    ctx.moveTo(marginX, marginY - 4);
    ctx.lineTo(marginX, marginY + 4);
    // Right tick
    ctx.moveTo(marginX + barPx, marginY - 4);
    ctx.lineTo(marginX + barPx, marginY + 4);
    ctx.stroke();

    // Text
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${targetMeters} metros (Escala Real)`, marginX + barPx / 2, marginY - 3);

    ctx.restore();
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

  // Toggle Blueprint & Scale Settings Dialog (Open if closed, close if open)
  toggleBlueprintModal() {
    const modal = document.getElementById('modal-blueprint-settings');
    const modalBox = modal?.querySelector('.modal-box');
    if (modal && !modal.classList.contains('hidden') && modal.style.display !== 'none' && !modalBox?.classList.contains('minimized')) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
      return;
    }
    this.openBlueprintModal();
  }

  // Open Blueprint & Scale Settings Dialog
  openBlueprintModal() {
    let modal = document.getElementById('modal-blueprint-settings');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-blueprint-settings';
      modal.className = 'modal-overlay hidden';
      modal.innerHTML = `
        <div class="modal-box bp-dialog-box" style="width: 540px; max-width: 95vw; background: var(--blender-dark-850, #181d24); border: 1px solid var(--blender-border-dark, #334155); border-radius: 8px; box-shadow: 0 16px 40px rgba(0,0,0,0.85); overflow: hidden; display: flex; flex-direction: column; min-width: 460px; min-height: 380px; position: relative; box-sizing: border-box;">
          <div class="modal-header" style="background: var(--blender-dark-900, #0f172a); border-bottom: 1px solid var(--blender-border-dark, #334155); padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; user-select: none; cursor: grab;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="color:var(--blender-orange, #ea7600); font-size:16px;">📐</span>
              <h3 style="font-size:12.5px; font-weight:700; color:#f8fafc; margin:0;">Escala Real y Calibración de Plano</h3>
            </div>
            <div class="window-controls" style="display:flex; align-items:center; gap:5px;">
              <button class="win-btn win-btn-min" id="btn-min-bp-modal" title="Minimizar ventana" style="background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:3px; width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; font-size:11px; font-weight:bold; line-height:1;">—</button>
              <button class="win-btn win-btn-max" id="btn-max-bp-modal" title="Maximizar / Restaurar" style="background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:3px; width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; font-size:11px; line-height:1;">▢</button>
              <button class="win-btn win-btn-close" id="btn-close-bp-modal" title="Cerrar ventana" style="background:#1e293b; border:1px solid #334155; color:#ef4444; border-radius:3px; width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; font-size:15px; font-weight:bold; line-height:1;">&times;</button>
            </div>
          </div>

          <div class="modal-body" style="padding: 16px 18px; max-height: 75vh; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;">
            
            <!-- 1. ESCALA DE DISPOSITIVOS / OBJETOS -->
            <div style="background: var(--blender-dark-800, #1e293b); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 12px 14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 8px;">
                <label style="font-size: 11.5px; font-weight: 700; color: #f8fafc;">🔍 Tamaño de los Objetos en el Plano</label>
                <span id="bp-device-scale-val" style="font-size: 11px; font-weight: 700; color: #38bdf8; font-family: monospace;">55%</span>
              </div>
              <input type="range" id="bp-device-scale-slider" min="30" max="100" step="5" value="55" style="width: 100%; accent-color: var(--blender-orange, #ea7600); cursor: pointer;" />
              <div style="display:flex; gap: 6px; margin-top: 8px;">
                <button class="bp-preset-btn" data-scale="0.40" style="flex:1; padding: 4px 6px; font-size: 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; border-radius: 4px; cursor:pointer;">40% Ultra</button>
                <button class="bp-preset-btn" data-scale="0.48" style="flex:1; padding: 4px 6px; font-size: 10px; background: rgba(234,118,0,0.2); border: 1px solid #ea7600; color: #f8fafc; border-radius: 4px; cursor:pointer; font-weight:700;">48% Recomendado</button>
                <button class="bp-preset-btn" data-scale="0.75" style="flex:1; padding: 4px 6px; font-size: 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; border-radius: 4px; cursor:pointer;">75% Mediano</button>
                <button class="bp-preset-btn" data-scale="1.00" style="flex:1; padding: 4px 6px; font-size: 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; border-radius: 4px; cursor:pointer;">100% Grande</button>
              </div>
              <p style="font-size: 10px; color: #94a3b8; margin: 6px 0 0 0;">Reduce las dimensiones de routers, switches y equipos para que no cubran habitaciones enteras en el plano arquitectónico.</p>
            </div>

            <!-- 2. ESCALA MÉTRICA (PX POR METRO) -->
            <div style="background: var(--blender-dark-800, #1e293b); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 12px 14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 8px;">
                <label style="font-size: 11.5px; font-weight: 700; color: #f8fafc;">📏 Escala Métrica Real (Píxeles por Metro)</label>
                <span id="bp-px-meter-val" style="font-size: 11px; font-weight: 700; color: #22c55e; font-family: monospace;">85.0 px/m</span>
              </div>
              <input type="range" id="bp-px-meter-slider" min="10" max="150" step="1" value="85" style="width: 100%; accent-color: #22c55e; cursor: pointer;" />
              <div id="bp-metric-legend" style="font-size: 10px; color: #cbd5e1; margin-top: 6px; font-family: monospace;">
                1 metro = 85 px  |  Habitación 5m = 425 px  |  Edificio 25m = 2125 px  |  Tendido 15m = 1275 px
              </div>
            </div>

            <!-- 3. TAMAÑO Y OPACIDAD DE LA IMAGEN DEL PLANO -->
            <div style="background: var(--blender-dark-800, #1e293b); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px;">
                  <label style="font-size: 11px; font-weight: 600; color: #e2e8f0;">🖼️ Escala de la Imagen del Plano</label>
                  <span id="bp-img-scale-val" style="font-size: 10.5px; color: #cbd5e1; font-family: monospace;">100% (1.0x)</span>
                </div>
                <input type="range" id="bp-img-scale-slider" min="25" max="250" step="5" value="100" style="width: 100%; cursor: pointer;" />
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px;">
                  <label style="font-size: 11px; font-weight: 600; color: #e2e8f0;">👁️ Opacidad del Plano</label>
                  <span id="bp-opacity-val" style="font-size: 10.5px; color: #cbd5e1; font-family: monospace;">70%</span>
                </div>
                <input type="range" id="bp-opacity-slider" min="10" max="100" step="5" value="70" style="width: 100%; cursor: pointer;" />
              </div>

              <div style="display:flex; align-items:center; gap: 8px; margin-top: 2px;">
                <input type="checkbox" id="bp-show-grid-check" checked style="accent-color: #ea7600; cursor: pointer;" />
                <label for="bp-show-grid-check" style="font-size: 11px; color: #e2e8f0; cursor: pointer;">Mostrar Cuadrícula Métrica Interactiva (1m / 5m)</label>
              </div>
            </div>

            <!-- 4. BOTONES DE ACCIÓN -->
            <div style="display:flex; gap: 8px; flex-wrap: wrap;">
              <button id="bp-btn-vectorize" style="display:none" style="flex:1; min-width:140px; padding: 7px 10px; background: rgba(16, 185, 129, 0.18); border: 1px solid #10b981; color: #a7f3d0; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer; display:flex; align-items:center; justify-content:center; gap:6px;" title="Convierte la imagen en vectores matemáticos para zoom infinito sin pixelación">
                <span>⚡</span> Vectorizar Plano (SVG)
              </button>
              <button id="bp-btn-calibrate" style="flex:1; min-width:140px; padding: 7px 10px; background: rgba(56, 189, 248, 0.15); border: 1px solid #38bdf8; color: #38bdf8; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer; display:flex; align-items:center; justify-content:center; gap:6px;">
                Calibrar con 2 Puntos
              </button>
              <button id="bp-btn-upload-new" style="flex:1; min-width:140px; padding: 7px 10px; background: rgba(234, 118, 0, 0.2); border: 1px solid #ea7600; color: #f8fafc; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer; display:flex; align-items:center; justify-content:center; gap:6px;">
                Cargar Nuevo Plano
              </button>
              <button id="bp-btn-clear" style="padding: 7px 10px; background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; color: #ef4444; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
                Quitar Plano
              </button>
            </div>

          </div>
        </div>
      `;
      document.body.appendChild(modal);

      // Event listeners for modal
      // Make modal draggable by header
      const modalBox = modal.querySelector('.modal-box');
      const header = modal.querySelector('.modal-header');
      if (header && modalBox) {
        header.style.cursor = 'grab';
        header.style.userSelect = 'none';
        let isDragging = false;
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;

        header.addEventListener('mousedown', (e) => {
          if (e.target.closest('#btn-close-bp-modal')) return;
          isDragging = true;
          header.style.cursor = 'grabbing';
          startX = e.clientX;
          startY = e.clientY;

          const rect = modalBox.getBoundingClientRect();
          initialLeft = rect.left;
          initialTop = rect.top;

          modalBox.style.position = 'fixed';
          modalBox.style.left = `${initialLeft}px`;
          modalBox.style.top = `${initialTop}px`;
          modalBox.style.margin = '0';
          modalBox.style.transform = 'none';

          const onMouseMove = (ev) => {
            if (!isDragging) return;
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            const newL = Math.max(10, Math.min(window.innerWidth - modalBox.offsetWidth - 10, initialLeft + dx));
            const newT = Math.max(10, Math.min(window.innerHeight - modalBox.offsetHeight - 10, initialTop + dy));
            modalBox.style.left = `${newL}px`;
            modalBox.style.top = `${newT}px`;
          };

          const onMouseUp = () => {
            isDragging = false;
            header.style.cursor = 'grab';
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
          };

          window.addEventListener('mousemove', onMouseMove);
          window.addEventListener('mouseup', onMouseUp);
        });
      }

      const closeBtn = modal.querySelector('#btn-close-bp-modal');
      closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        modal.classList.add('hidden');
        modal.style.display = 'none';
        const taskbar = document.getElementById('pt-minimized-taskbar');
        if (taskbar) {
          const pill = taskbar.querySelector(`.minimized-window-bar[data-overlay-id="${modal.id}"]`);
          if (pill) pill.remove();
        }
      });

      const btnMin = modal.querySelector('#btn-min-bp-modal');
      btnMin?.addEventListener('click', (e) => {
        e.stopPropagation();
        modal.classList.add('hidden');
        modal.style.display = 'none';
        modalBox.classList.add('minimized');
        modalBox.style.display = 'none';
        const appInst = this.canvasRenderer?.app || this.app || window.app;
        if (appInst && typeof appInst._createMinimizedDockItem === 'function') {
          appInst._createMinimizedDockItem(modal, modalBox);
        }
      });

      const btnMax = modal.querySelector('#btn-max-bp-modal');
      btnMax?.addEventListener('click', (e) => {
        e.stopPropagation();
        modalBox.classList.toggle('maximized');
        modalBox.classList.remove('minimized');
        if (modalBox.classList.contains('maximized')) {
          modalBox.dataset.prevLeft = modalBox.style.left;
          modalBox.dataset.prevTop = modalBox.style.top;
          modalBox.dataset.prevWidth = modalBox.style.width;
          modalBox.style.position = 'fixed';
          modalBox.style.left = '16px';
          modalBox.style.top = '16px';
          modalBox.style.width = 'calc(100vw - 32px)';
          modalBox.style.height = 'calc(100vh - 70px)';
          modalBox.style.maxWidth = '100vw';
        } else {
          modalBox.style.left = modalBox.dataset.prevLeft || '';
          modalBox.style.top = modalBox.dataset.prevTop || '';
          modalBox.style.width = modalBox.dataset.prevWidth || '520px';
          modalBox.style.height = '';
          modalBox.style.maxWidth = '95vw';
        }
      });

      modalBox.addEventListener('mousedown', () => {
        let maxZ = 99999;
        document.querySelectorAll('.modal-overlay').forEach(m => {
          const z = parseInt(m.style.zIndex || 99999, 10);
          if (z > maxZ) maxZ = z;
        });
        modal.style.zIndex = maxZ + 1;
      });

      // 1. Device Scale Slider & Presets
      const devScaleSlider = modal.querySelector('#bp-device-scale-slider');
      const devScaleVal = modal.querySelector('#bp-device-scale-val');
      const updateDevScale = (s) => {
        const val = parseFloat(s);
        if (this.canvasRenderer) {
          this.canvasRenderer.setDeviceScale(val);
        }
        devScaleSlider.value = Math.round(val * 100);
        devScaleVal.innerText = `${Math.round(val * 100)}%`;
        modal.querySelectorAll('.bp-preset-btn').forEach(b => {
          const bScale = parseFloat(b.dataset.scale);
          if (Math.abs(bScale - val) < 0.04) {
            b.style.background = 'rgba(234,118,0,0.2)';
            b.style.borderColor = '#ea7600';
            b.style.fontWeight = '700';
          } else {
            b.style.background = 'rgba(255,255,255,0.06)';
            b.style.borderColor = 'rgba(255,255,255,0.12)';
            b.style.fontWeight = 'normal';
          }
        });
      };

      devScaleSlider?.addEventListener('input', (e) => {
        updateDevScale(e.target.value / 100);
      });

      modal.querySelectorAll('.bp-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          updateDevScale(btn.dataset.scale);
        });
      });

      // 2. Metric Scale (px/meter)
      const pxSlider = modal.querySelector('#bp-px-meter-slider');
      const pxVal = modal.querySelector('#bp-px-meter-val');
      const metricLegend = modal.querySelector('#bp-metric-legend');
      pxSlider?.addEventListener('input', (e) => {
        const px = parseFloat(e.target.value);
        this.pxPerMeter = px;
        pxVal.innerText = `${px.toFixed(1)} px/m`;
        metricLegend.innerText = `1 metro = ${px} px  |  Habitación 4m = ${px * 4} px  |  Tendido 10m = ${px * 10} px`;
        if (this.canvasRenderer) this.canvasRenderer.render();
      });

      // 3. Image Scale & Opacity & Grid
      const imgScaleSlider = modal.querySelector('#bp-img-scale-slider');
      const imgScaleVal = modal.querySelector('#bp-img-scale-val');
      imgScaleSlider?.addEventListener('input', (e) => {
        const factor = parseFloat(e.target.value) / 100;
        this.scale = factor;
        imgScaleVal.innerText = `${Math.round(factor * 100)}% (${factor.toFixed(2)}x)`;
        if (this.canvasRenderer) this.canvasRenderer.render();
      });

      const opacitySlider = modal.querySelector('#bp-opacity-slider');
      const opacityVal = modal.querySelector('#bp-opacity-val');
      opacitySlider?.addEventListener('input', (e) => {
        const op = parseFloat(e.target.value) / 100;
        this.opacity = op;
        opacityVal.innerText = `${Math.round(op * 100)}%`;
        if (this.canvasRenderer) this.canvasRenderer.render();
      });

      const gridCheck = modal.querySelector('#bp-show-grid-check');
      gridCheck?.addEventListener('change', (e) => {
        this.showGrid = e.target.checked;
        if (this.canvasRenderer) this.canvasRenderer.render();
      });

      // 4. Action Buttons
      modal.querySelector('#bp-btn-vectorize')?.addEventListener('click', () => {
        this.vectorizeCurrentBlueprint();
      });

      modal.querySelector('#bp-btn-calibrate')?.addEventListener('click', () => {
        modal.classList.add('hidden');
        this.startCalibration(5.0);
      });

      modal.querySelector('#bp-btn-upload-new')?.addEventListener('click', () => {
        document.getElementById('blueprint-quick-file-input')?.click();
      });

      modal.querySelector('#bp-btn-clear')?.addEventListener('click', () => {
        this.clearBlueprint();
        modal.classList.add('hidden');
      });
    }

    // Sync current values to modal controls
    const curDevScale = this.canvasRenderer?.deviceScale || 0.48;
    const curPx = this.pxPerMeter || 85.0;
    const curImgScale = this.scale || 1.0;
    const curOpacity = this.opacity || 0.70;

    const devSlider = modal.querySelector('#bp-device-scale-slider');
    const devVal = modal.querySelector('#bp-device-scale-val');
    if (devSlider) devSlider.value = Math.round(curDevScale * 100);
    if (devVal) devVal.innerText = `${Math.round(curDevScale * 100)}%`;

    const pxSlider = modal.querySelector('#bp-px-meter-slider');
    const pxVal = modal.querySelector('#bp-px-meter-val');
    if (pxSlider) pxSlider.value = Math.round(curPx);
    if (pxVal) pxVal.innerText = `${curPx.toFixed(1)} px/m`;

    const imgScaleSlider = modal.querySelector('#bp-img-scale-slider');
    const imgScaleVal = modal.querySelector('#bp-img-scale-val');
    if (imgScaleSlider) imgScaleSlider.value = Math.round(curImgScale * 100);
    if (imgScaleVal) imgScaleVal.innerText = `${Math.round(curImgScale * 100)}% (${curImgScale.toFixed(2)}x)`;

    const opSlider = modal.querySelector('#bp-opacity-slider');
    const opVal = modal.querySelector('#bp-opacity-val');
    if (opSlider) opSlider.value = Math.round(curOpacity * 100);
    if (opVal) opVal.innerText = `${Math.round(curOpacity * 100)}%`;

    const gridCheck = modal.querySelector('#bp-show-grid-check');
    if (gridCheck) gridCheck.checked = Boolean(this.showGrid);

    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    const activeBox = modal.querySelector('.modal-box');
    if (activeBox) {
      activeBox.classList.remove('minimized');
      activeBox.style.display = '';
      if (window.makeWindowResizable) {
        window.makeWindowResizable(activeBox, { minWidth: 460, minHeight: 380 });
      }
    }
    const tb = document.getElementById('pt-minimized-taskbar');
    if (tb) {
      const p = tb.querySelector('.minimized-window-bar[data-overlay-id="modal-blueprint-settings"]');
      if (p) p.remove();
    }
    if (this.app?.bringToFront) this.app.bringToFront(modal);
    const curBox = modal.querySelector('.modal-box');
    if (curBox) {
      curBox.classList.remove('minimized');
      curBox.style.display = 'flex';
    }
    const curTaskbar = document.getElementById('pt-minimized-taskbar');
    if (curTaskbar) {
      const p = curTaskbar.querySelector(`.minimized-window-bar[data-overlay-id="${modal.id}"]`);
      if (p) p.remove();
    }
  }

}

window.BlueprintManager = BlueprintManager;

