const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Launch Desktop App
const env = Object.assign({}, process.env);
delete env.ELECTRON_RUN_AS_NODE;

const unpackedExe = path.normalize('C:/Users/User/Desktop/Jaspe Packet Tracer Compilado/win-unpacked/Jaspe Packet Tracer GOD Edition.exe');
const devElectronExe = path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe');

let targetExe = devElectronExe;
let targetArgs = ['.'];

if (fs.existsSync(unpackedExe)) {
  targetExe = unpackedExe;
  targetArgs = [];
}

const child = spawn(targetExe, targetArgs, {
  env,
  detached: true,
  stdio: 'ignore',
  windowsHide: false
});
child.unref();

console.log(`Desktop app started successfully: ${targetExe} (PID: ${child.pid})`);

