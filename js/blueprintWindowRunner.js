// Blueprint Window Runner for Independent Native Window in Jaspe Packet Tracer
const { ipcRenderer } = require('electron');

let currentData = {
  scale: 0.48,
  opacity: 0.7,
  isLocked: false,
  pixelsPerMeter: 25,
  unit: 'm',
  hasImage: false
};

// Request current state from main simulation
ipcRenderer.send('request-blueprint-init');

ipcRenderer.on('init-blueprint-data', (event, data) => {
  currentData = { ...currentData, ...data };
  updateUI();
});

function updateUI() {
  // 1. Scale
  const scalePercent = Math.round((currentData.scale || 0.48) * 100);
  const scaleSlider = document.getElementById('bp-scale-slider');
  const scaleVal = document.getElementById('bp-scale-val');
  if (scaleSlider) scaleSlider.value = scalePercent;
  if (scaleVal) scaleVal.innerText = `${scalePercent}%`;

  document.querySelectorAll('.bp-preset-btn').forEach(btn => {
    const pVal = Math.round(parseFloat(btn.dataset.scale) * 100);
    btn.classList.toggle('active', pVal === scalePercent);
  });

  // 2. Calibration & Unit
  const ppmDisplay = document.getElementById('bp-ppm-display');
  if (ppmDisplay) {
    const ppm = (currentData.pixelsPerMeter || 25).toFixed(1);
    ppmDisplay.innerText = `1 ${currentData.unit || 'm'} = ${ppm} px`;
  }
  const selUnit = document.getElementById('bp-sel-unit');
  if (selUnit) selUnit.value = currentData.unit || 'm';

  // 3. Status Image
  const statusText = document.getElementById('bp-status-text');
  if (statusText) {
    if (currentData.hasImage) {
      statusText.style.color = '#22c55e';
      statusText.innerText = `Plano Activo (${currentData.imageWidth} x ${currentData.imageHeight} px)`;
    } else {
      statusText.style.color = '#f59e0b';
      statusText.innerText = 'No hay plano cargado';
    }
  }

  // 4. Opacity
  const opPercent = Math.round((currentData.opacity || 0.7) * 100);
  const opSlider = document.getElementById('bp-opacity-slider');
  const opVal = document.getElementById('bp-opacity-val');
  if (opSlider) opSlider.value = opPercent;
  if (opVal) opVal.innerText = `${opPercent}%`;

  // 5. Lock
  const chkLock = document.getElementById('bp-chk-lock');
  if (chkLock) chkLock.checked = Boolean(currentData.isLocked);
}

// Event Listeners

// Scale Slider
document.getElementById('bp-scale-slider')?.addEventListener('input', (e) => {
  const percent = parseInt(e.target.value);
  document.getElementById('bp-scale-val').innerText = `${percent}%`;
  currentData.scale = percent / 100;
  
  document.querySelectorAll('.bp-preset-btn').forEach(btn => {
    const pVal = Math.round(parseFloat(btn.dataset.scale) * 100);
    btn.classList.toggle('active', pVal === percent);
  });

  ipcRenderer.send('blueprint-action', {
    action: 'set-scale',
    payload: { scale: currentData.scale }
  });
});

// Preset Buttons
document.querySelectorAll('.bp-preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const scale = parseFloat(btn.dataset.scale);
    currentData.scale = scale;
    updateUI();
    ipcRenderer.send('blueprint-action', {
      action: 'set-scale',
      payload: { scale }
    });
  });
});

// Calibration Start
document.getElementById('btn-start-calibration')?.addEventListener('click', () => {
  ipcRenderer.send('blueprint-action', {
    action: 'start-calibration',
    payload: {}
  });
});

// Unit Change
document.getElementById('bp-sel-unit')?.addEventListener('change', (e) => {
  const unit = e.target.value;
  currentData.unit = unit;
  ipcRenderer.send('blueprint-action', {
    action: 'set-unit',
    payload: { unit }
  });
  updateUI();
});

// Upload Blueprint
const fileInput = document.getElementById('bp-file-input');
document.getElementById('btn-upload-bp')?.addEventListener('click', () => {
  fileInput?.click();
});

fileInput?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const dataUrl = event.target.result;
    currentData.hasImage = true;
    ipcRenderer.send('blueprint-action', {
      action: 'load-image-data',
      payload: { dataUrl }
    });
    const statusText = document.getElementById('bp-status-text');
    if (statusText) {
      statusText.style.color = '#22c55e';
      statusText.innerText = `Cargado: ${file.name}`;
    }
  };
  reader.readAsDataURL(file);
});

// Clear Blueprint
document.getElementById('btn-clear-bp')?.addEventListener('click', () => {
  currentData.hasImage = false;
  ipcRenderer.send('blueprint-action', {
    action: 'clear-image',
    payload: {}
  });
  updateUI();
});

// Opacity Slider
document.getElementById('bp-opacity-slider')?.addEventListener('input', (e) => {
  const percent = parseInt(e.target.value);
  document.getElementById('bp-opacity-val').innerText = `${percent}%`;
  currentData.opacity = percent / 100;

  ipcRenderer.send('blueprint-action', {
    action: 'set-opacity',
    payload: { opacity: currentData.opacity }
  });
});

// Lock Checkbox
document.getElementById('bp-chk-lock')?.addEventListener('change', (e) => {
  const isLocked = e.target.checked;
  currentData.isLocked = isLocked;

  ipcRenderer.send('blueprint-action', {
    action: 'set-lock',
    payload: { isLocked }
  });
});

