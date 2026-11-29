// Preload script for Jaspe Packet Tracer GOD Edition
const { ipcRenderer } = require('electron');

window.isElectronApp = true;
window.electronAPI = {
  openDeviceWindow: (node, initialTab) => {
    const model = (node.modelName || '').trim();
    const name = (node.name || '').trim();
    const cleanTitle = (!model || model.toLowerCase() === name.toLowerCase() || name.toLowerCase().includes(model.toLowerCase()))
      ? (name || model || 'Dispositivo Cisco')
      : `${model} - ${name}`;
    ipcRenderer.send('open-device-window', {
      nodeId: node.id,
      nodeTitle: cleanTitle,
      initialTab: initialTab || 'physical'
    });
  },
  openBlueprintWindow: () => {
    ipcRenderer.send('open-blueprint-window');
  },
  sendDeviceSync: (data) => {
    ipcRenderer.send('sync-device-state', data);
  },
  discoverLanServer: () => ipcRenderer.invoke('discover-lan-server'),
  ensureMasterServer: () => ipcRenderer.invoke('ensure-master-server'),
  openExternalOAuth: (url) => ipcRenderer.invoke('open-external-oauth', url)
};

window.addEventListener('DOMContentLoaded', () => {
  // Listen for actions from Electron Menu
  ipcRenderer.on('menu-action', (event, action) => {
    if (!window.app) return;
    switch (action) {
      case 'new':
        if (confirm('¿Deseas iniciar una nueva topología? Los cambios no guardados se perderán.')) {
          window.app.engine?.nodes?.clear();
          window.app.engine?.links?.splice(0, window.app.engine.links.length);
          window.app.canvasRenderer?.render();
        }
        break;
      case 'save':
        document.getElementById('tb-save')?.click();
        break;
      case 'toggle-sim':
        document.getElementById('btn-sim-play')?.click();
        break;
      case 'step-sim':
        document.getElementById('btn-sim-step')?.click();
        break;
      case 'reset-sim':
        document.getElementById('btn-sim-reset')?.click();
        break;
      case 'open-blueprint':
        window.app?.blueprintManager?.toggleBlueprintModal();
        break;
    }
  });

  ipcRenderer.on('file-opened', (event, { path, content }) => {
    try {
      if (window.app?.importTopologyJSON) {
        window.app.importTopologyJSON(content);
        window.app._showToast('Topología cargada desde: ' + path, 'success');
      }
    } catch (e) {
      alert('Error al abrir archivo de topología: ' + e.message);
    }
  });

  // Relay: Provide node data to device window
  ipcRenderer.on('get-node-for-window', (event, { nodeId, targetWindowId }) => {
    if (!window.app || !window.app.engine) return;
    const node = window.app.engine.nodes.get(nodeId);
    if (!node) return;

    // Create clean serializable representation of node
    const serializableNode = {
      id: node.id,
      name: node.name,
      modelName: node.modelName || node.name,
      type: node.type,
      category: node.category,
      powerOn: node.powerOn !== false,
      serialNumber: node.serialNumber,
      assetTag: node.assetTag,
      rackLocation: node.rackLocation,
      notes: node.notes || '',
      iosVersion: node.iosVersion,
      powerWatts: node.powerWatts,
      mtbf: node.mtbf,
      slots: node.slots || {},
      interfaces: node.interfaces || {},
      cliState: node.cliState || { hostname: node.name },
      cliScreenBuffer: node.cliScreenBuffer || '',
      cliPrompt: node.cliPrompt || (node.cliState?.hostname || node.name) + '#',
      targetTemperature: node.targetTemperature || 22,
      digitalPins: node.digitalPins || {}
    };

    // Render complete authentic hardware faceplate & modules HTML using window.app
    let faceplateHtml = '';
    let modulesHtml = '';
    try {
      const tempFp = document.createElement('div');
      const tempMc = document.createElement('div');
      if (typeof window.app?.renderHardwareFaceplate === 'function') {
        window.app.renderHardwareFaceplate(node, tempFp, tempMc);
        faceplateHtml = tempFp.innerHTML;
        modulesHtml = tempMc.innerHTML;
      }
    } catch (e) {
      console.error('Error rendering hardware faceplate for window:', e);
    }

    ipcRenderer.send('node-data-response', {
      targetWindowId,
      nodeData: {
        ...serializableNode,
        faceplateHtml,
        modulesHtml
      }
    });
  });

  // Relay: Execute device action in main engine
  ipcRenderer.on('execute-device-action', (event, { nodeId, action, payload, senderWindowId }) => {
    if (!window.app || !window.app.engine) return;
    const node = window.app.engine.nodes.get(nodeId);
    if (!node) return;

    if (action === 'cli-command') {
      const cmd = (payload.cmd || '').trim();
      if (!node.cliHistory) node.cliHistory = [];
      if (cmd) node.cliHistory.push(cmd);

      const host = node.cliState?.hostname || node.name || 'Router';
      node.cliState = node.cliState || {};

      let outputLines = [];
      const lower = cmd.toLowerCase();

      if (lower === 'enable' || lower === 'en') {
        node.cliState.privileged = true;
      } else if (lower === 'disable') {
        node.cliState.privileged = false;
        node.cliState.configMode = null;
      } else if (lower === 'configure terminal' || lower === 'conf t' || lower === 'config t') {
        node.cliState.privileged = true;
        node.cliState.configMode = 'global';
        outputLines.push('Enter configuration commands, one per line. End with CNTL/Z.');
      } else if (lower === 'exit' || lower === 'end') {
        if (node.cliState.configMode) {
          node.cliState.configMode = null;
        } else if (node.cliState.privileged) {
          node.cliState.privileged = false;
        }
      } else if (lower.startsWith('hostname ')) {
        const parts = cmd.split(/\s+/);
        if (parts[1]) {
          const newHost = parts[1];
          node.cliState.hostname = newHost;
          node.name = newHost;
          window.app.canvasRenderer?.render();
        }
      } else if (lower === 'show ip interface brief' || lower === 'sh ip int br') {
        outputLines.push('Interface                  IP-Address      OK? Method Status                Protocol');
        Object.values(node.interfaces || {}).forEach(i => {
          const ip = (i.ip || 'unassigned').padEnd(16);
          const st = (i.status === 'UP' ? 'up' : 'down').padEnd(22);
          outputLines.push(`${i.name.padEnd(27)}${ip}YES manual ${st}${i.status === 'UP' ? 'up' : 'down'}`);
        });
      } else if (lower === 'show version' || lower === 'sh ver') {
        outputLines.push('Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.7(3)M2');
        outputLines.push('ROM: System Bootstrap, Version 15.0(1r)M16, RELEASE SOFTWARE (fc1)');
        outputLines.push(`${host} uptime is 2 hours, 45 minutes, 10 seconds`);
        outputLines.push('System image file is "flash0:c2900-universalk9-mz.SPA.157-3.M2.bin"');
      } else if (lower === '') {
        // Just pressed Return
      } else {
        outputLines.push(`% Invalid input detected at '^' marker for command: "${cmd}"`);
      }

      let promptStr = host + '>';
      if (node.cliState?.configMode === 'global') promptStr = host + '(config)#';
      else if (node.cliState?.privileged) promptStr = host + '#';

      node.cliPrompt = promptStr;
      if (!node.cliScreenBuffer) node.cliScreenBuffer = '';
      node.cliScreenBuffer += `<div class="cli-line user-cmd"><span class="prompt-sym">${promptStr}</span> ${cmd}</div>`;
      outputLines.forEach(l => {
        node.cliScreenBuffer += `<div class="cli-line">${l}</div>`;
      });

      ipcRenderer.send('sync-device-state', {
        targetWindowId: senderWindowId,
        nodeId,
        action: 'cli-response',
        screenBuffer: node.cliScreenBuffer,
        prompt: promptStr
      });
    } else if (action === 'power-toggle') {
      window.app.toggleNodePower?.(node);
      let faceplateHtml = '';
      let modulesHtml = '';
      try {
        const tempFp = document.createElement('div');
        const tempMc = document.createElement('div');
        window.app?.renderHardwareFaceplate?.(node, tempFp, tempMc);
        faceplateHtml = tempFp.innerHTML;
        modulesHtml = tempMc.innerHTML;
      } catch (e) { }

      ipcRenderer.send('sync-device-state', {
        targetWindowId: senderWindowId,
        nodeId,
        action: 'power-response',
        powerOn: Boolean(node.powerOn),
        interfaces: node.interfaces,
        faceplateHtml,
        modulesHtml
      });
    } else if (action === 'insert-module') {
      const res = window.app?.engine?.insertModule?.(node.id, payload.slotId, payload.moduleKey) || {};
      window.app?.canvasRenderer?.render();
      let faceplateHtml = '';
      let modulesHtml = '';
      try {
        const tempFp = document.createElement('div');
        const tempMc = document.createElement('div');
        window.app?.renderHardwareFaceplate?.(node, tempFp, tempMc);
        faceplateHtml = tempFp.innerHTML;
        modulesHtml = tempMc.innerHTML;
      } catch (e) { }

      ipcRenderer.send('sync-device-state', {
        targetWindowId: senderWindowId,
        nodeId,
        action: 'faceplate-updated',
        faceplateHtml,
        modulesHtml,
        interfaces: node.interfaces,
        slots: node.slots,
        message: res.error || res.message,
        isError: Boolean(res.error)
      });
    } else if (action === 'remove-module') {
      const res = window.app?.engine?.removeModule?.(node.id, payload.slotId) || {};
      window.app?.canvasRenderer?.render();
      let faceplateHtml = '';
      let modulesHtml = '';
      try {
        const tempFp = document.createElement('div');
        const tempMc = document.createElement('div');
        window.app?.renderHardwareFaceplate?.(node, tempFp, tempMc);
        faceplateHtml = tempFp.innerHTML;
        modulesHtml = tempMc.innerHTML;
      } catch (e) { }

      ipcRenderer.send('sync-device-state', {
        targetWindowId: senderWindowId,
        nodeId,
        action: 'faceplate-updated',
        faceplateHtml,
        modulesHtml,
        interfaces: node.interfaces,
        slots: node.slots,
        message: res.error || res.message,
        isError: Boolean(res.error)
      });
    } else if (action === 'save-config') {
      if (payload.name) node.name = payload.name;
      if (payload.hostname) {
        node.cliState = node.cliState || {};
        node.cliState.hostname = payload.hostname;
      }
      if (payload.defaultGateway) node.defaultGateway = payload.defaultGateway;
      if (payload.dnsServer) node.dnsServer = payload.dnsServer;
      window.app.canvasRenderer?.render();
      window.app._showToast('Configuración guardada en ' + node.name, 'success');
    } else if (action === 'save-interface') {
      const iface = node.interfaces?.[payload.portName];
      if (iface) {
        if (payload.ip !== undefined) iface.ip = payload.ip;
        if (payload.mask !== undefined) iface.mask = payload.mask;
        if (payload.status !== undefined) iface.status = payload.status;
        window.app.engine?.runDiagnostics?.();
        window.app.canvasRenderer?.render();
        window.app._showToast(`Puerto ${payload.portName} configurado (${iface.status}).`, 'info');
      }
    } else if (action === 'save-attributes') {
      if (payload.assetTag !== undefined) node.assetTag = payload.assetTag;
      if (payload.rackLocation !== undefined) node.rackLocation = payload.rackLocation;
      if (payload.notes !== undefined) node.notes = payload.notes;
      window.app.saveUndoSnapshot?.();
      window.app._showToast('Atributos de ' + node.name + ' guardados con éxito.', 'success');
    } else if (action === 'iot-slider') {
      node.targetTemperature = payload.value;
      window.app.canvasRenderer?.render();
    }
  });

  // Relay: Provide Blueprint data to blueprint window
  ipcRenderer.on('get-blueprint-for-window', (event, { targetWindowId }) => {
    const bpm = window.app?.canvasRenderer?.blueprintManager;
    ipcRenderer.send('blueprint-data-response', {
      targetWindowId,
      data: {
        scale: bpm ? bpm.deviceScale : 0.48,
        opacity: bpm ? bpm.blueprintOpacity : 0.7,
        isLocked: bpm ? Boolean(bpm.isLocked) : false,
        pixelsPerMeter: bpm ? (bpm.pixelsPerMeter || 25) : 25,
        unit: bpm ? (bpm.unit || 'm') : 'm',
        hasImage: !!(bpm && bpm.blueprintImage),
        imageWidth: bpm && bpm.blueprintImage ? bpm.blueprintImage.width : 0,
        imageHeight: bpm && bpm.blueprintImage ? bpm.blueprintImage.height : 0
      }
    });
  });

  // Relay: Execute Blueprint actions from blueprint window
  ipcRenderer.on('execute-blueprint-action', (event, { action, payload }) => {
    const bpm = window.app?.canvasRenderer?.blueprintManager;
    if (!bpm) return;

    if (action === 'set-scale') {
      bpm.deviceScale = parseFloat(payload.scale) || 0.48;
      window.app.canvasRenderer?.render();
    } else if (action === 'set-opacity') {
      bpm.blueprintOpacity = parseFloat(payload.opacity) || 0.7;
      window.app.canvasRenderer?.render();
    } else if (action === 'set-lock') {
      bpm.isLocked = Boolean(payload.isLocked);
      window.app.canvasRenderer?.render();
    } else if (action === 'set-ppm') {
      bpm.setScalePixelsPerMeter(parseFloat(payload.pixelsPerMeter) || 25);
      window.app.canvasRenderer?.render();
    } else if (action === 'set-unit') {
      bpm.unit = payload.unit || 'm';
      window.app.canvasRenderer?.render();
    } else if (action === 'start-calibration') {
      bpm.startCalibration();
      window.app.canvasRenderer?.render();
      window.app._showToast('Modo calibración de regla activo: haz 2 clics en el plano.', 'info');
    } else if (action === 'clear-image') {
      bpm.clearBlueprint();
      window.app.canvasRenderer?.render();
      window.app._showToast('Plano de fondo eliminado.', 'warning');
    } else if (action === 'load-image-data') {
      const img = new Image();
      img.onload = () => {
        bpm.blueprintImage = img;
        window.app.canvasRenderer?.centerOrigin();
        window.app.canvasRenderer?.render();
        window.app._showToast('Plano cargado exitosamente (' + img.width + 'x' + img.height + 'px).', 'success');
      };
      img.src = payload.dataUrl;
    }
  });
});
