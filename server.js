/**
 * ============================================================================
 * JASPE NETWORK SUITE — REAL-TIME COLLABORATION, LAN & CLASSROOM SERVER
 * Static Asset Server + REST API + RFC 6455 WebSocket Relay + UDP LAN Beacon
 * Zero invented/mock data — 100% real multi-station & online P2P state
 * ============================================================================
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dgram = require('dgram');
const os = require('os');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update((process.env.SUPABASE_KEY || '') + __dirname + 'jaspe_suite_v3').digest('hex');

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain || ''), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plain, stored) {
  if (!stored || typeof stored !== 'string') return false;
  if (stored.startsWith('scrypt:')) {
    const parts = stored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(String(plain || ''), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy plaintext migration support
  const a = Buffer.from(String(plain || ''), 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(user) {
  const payload = Buffer.from(JSON.stringify({
    username: (user.username || '').toLowerCase(),
    role: user.role || 'profesional',
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || !parsed.username || (parsed.exp && Date.now() > parsed.exp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getAuthSession(req) {
  const authHdr = req.headers['authorization'] || '';
  if (authHdr.startsWith('Bearer ')) {
    const t = verifySessionToken(authHdr.slice(7).trim());
    if (t) return t;
  }
  const cookieHdr = req.headers['cookie'] || '';
  const match = cookieHdr.match(/(?:^|;\s*)jaspe_session=([^;]+)/);
  if (match) {
    return verifySessionToken(decodeURIComponent(match[1]));
  }
  return null;
}

function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', `jaspe_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 24 * 60 * 60}`);
}

function verifyGoogleIdToken(idToken) {
  return new Promise((resolve) => {
    if (!idToken) return resolve(null);
    const req = https.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, { timeout: 6000 }, (resp) => {
      let raw = '';
      resp.on('data', d => raw += d);
      resp.on('end', () => {
        if (resp.statusCode !== 200) return resolve(null);
        try {
          const info = JSON.parse(raw);
          if (info && info.email && (info.email_verified === 'true' || info.email_verified === true)) resolve(info);
          else resolve(null);
        } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

const PORT = Number(process.env.PORT) || 8080;
const UDP_DISCOVERY_PORT = 41234;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'suite_runtime_db.json');
const DEFAULT_GOOGLE_CLIENT_ID = process.env.JASPE_GOOGLE_CLIENT_ID || '362686070448-6uhnulub0tn70dnb773bg511t3j0amd5.apps.googleusercontent.com';
const pendingOAuthResults = new Map(); // state -> { user, createdAt }

if (!fs.existsSync(DATA_DIR)) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf'
};

// ============================================================================
// PERSISTENT DATABASE (Zero Mock / Zero Invented Data)
// ============================================================================
function createEmptyDb() {
  return {
    users: {},        // username -> { fullName, username, email, birthdate, password, role, avatar, authProvider, createdAt }
    friends: {},      // username -> [friendUsername, ...]
    collabRooms: {},  // roomId -> { id, name, owner, members: [], permissions: { canMoveNodes, canAddNodes, canConnectCables }, topology: null, updatedAt }
    userProjects: {}, // username -> [{ id, name, storage: 'cloud', updatedAt, nodesCount, linksCount, data }]
    classrooms: [],   // [{ id, code, name, teacher, teacherName, isLan, students: [], groups: [] }]
    lanGrades: {},    // stationKey/username -> { name, username, stationId, grade, feedback, updatedAt }
    lanGroups: [],    // [{ id, name, members: [stationIdOrUsername], topology: null, createdAt }]
    lanMaster: {
      claimed: false,
      masterStationId: null,
      masterUsername: null,
      masterName: null,
      claimedAt: null
    }
  };
}

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return Object.assign(createEmptyDb(), parsed);
    }
  } catch (e) {
    console.warn('[Server] Initializing clean DB:', e.message);
  }
  return createEmptyDb();
}

let db = loadDb();
let saveTimer = null;
let supabaseSaveTimer = null;

// Dual-Storage Engine: Supabase Free (Cloud/Render) + Local JSON (LAN/Offline)
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_KEY = (process.env.SUPABASE_KEY || '').trim();
function isSupabaseEnabled() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

async function loadDbFromSupabase() {
  if (!isSupabaseEnabled()) return;
  try {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/jaspe_cloud_state?key=eq.main_db&select=data`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: 'application/json'
      }
    });
    if (resp.ok) {
      const rows = await resp.json();
      if (Array.isArray(rows) && rows[0] && rows[0].data && typeof rows[0].data === 'object') {
        db = Object.assign(createEmptyDb(), rows[0].data);
        try { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8'); } catch (e) { }
        console.log('☁️ [Supabase] Estado en la nube cargado correctamente.');
      }
    } else {
      console.warn('⚠️ [Supabase] No se pudo leer estado inicial:', resp.status);
    }
  } catch (e) {
    console.warn('⚠️ [Supabase] Error al conectar al inicio (usando respaldo JSON):', e.message);
  }
}

let lastSupabaseSyncAt = null;
let lastSupabaseError = null;

async function flushDbToSupabase() {
  if (!isSupabaseEnabled()) return false;
  try {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/jaspe_cloud_state?on_conflict=key`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        key: 'main_db',
        data: db,
        updated_at: new Date().toISOString()
      })
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      lastSupabaseError = `HTTP ${resp.status}: ${errText.slice(0, 200)}`;
      console.warn('⚠️ [Supabase] Error guardando estado en la nube:', lastSupabaseError);
      return false;
    }
    lastSupabaseSyncAt = new Date().toISOString();
    lastSupabaseError = null;
    return true;
  } catch (e) {
    lastSupabaseError = e.message;
    console.warn('⚠️ [Supabase] Error guardando estado en la nube:', e.message);
    return false;
  }
}

// Keep-alive & periodic backup for Supabase Free Tier (prevents auto-pause + keeps rolling backup)
if (isSupabaseEnabled()) {
  setInterval(async () => {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/jaspe_cloud_state?key=eq.main_db&select=key`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      });
      if (Object.keys(db.users || {}).length > 0 || (db.projects || []).length > 0) {
        await flushDbToSupabase();
      }
    } catch (_) { }
  }, 6 * 60 * 60 * 1000);
}

let supabaseReadyPromise = isSupabaseEnabled() ? loadDbFromSupabase() : Promise.resolve();

async function findUserAccountAsync(rawUsername) {
  const clean = (rawUsername || '').trim().toLowerCase().replace(/^@/, '');
  if (!clean) return null;
  let foundKey = Object.keys(db.users || {}).find(k => k.toLowerCase() === clean);
  if (!foundKey && isSupabaseEnabled()) {
    await loadDbFromSupabase();
    foundKey = Object.keys(db.users || {}).find(k => k.toLowerCase() === clean);
  }
  return foundKey ? { key: foundKey, account: db.users[foundKey] } : null;
}

if (process.env.RENDER) {
  const keepAliveTarget = (process.env.RENDER_EXTERNAL_URL || 'https://jaspe-network-suite.onrender.com').replace(/\/+$/, '') + '/api/ping';
  setInterval(() => {
    try {
      const mod = keepAliveTarget.startsWith('https') ? https : http;
      const reqPing = mod.get(keepAliveTarget, { timeout: 10000 }, (r) => {
        r.resume();
      });
      reqPing.on('error', () => { });
    } catch { }
  }, 5 * 60 * 1000);
}

function saveDb(immediate = false) {
  const writeNow = () => {
    try {
      const serialized = JSON.stringify(db, null, 2);
      fs.writeFileSync(DB_FILE, serialized, 'utf8');
      fs.writeFileSync(DB_FILE.replace(/\.json$/i, '.backup.json'), serialized, 'utf8');
    } catch (e) {
      console.warn('[Server] Error saving DB:', e.message);
    }
    if (isSupabaseEnabled()) {
      if (immediate) {
        if (supabaseSaveTimer) clearTimeout(supabaseSaveTimer);
        flushDbToSupabase();
      } else {
        if (supabaseSaveTimer) clearTimeout(supabaseSaveTimer);
        supabaseSaveTimer = setTimeout(flushDbToSupabase, 650);
      }
    }
  };
  if (immediate) {
    if (saveTimer) clearTimeout(saveTimer);
    writeNow();
  } else {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 250);
  }
}

// ============================================================================
// LIVE REAL-TIME RUNTIME STATE (Connected Sockets, Real LAN Stations, Broadcasts)
// ============================================================================
const wsClients = new Set(); // Socket instances with .meta
const liveStationTopologies = new Map(); // key (stationId or username) -> topology JSON string
const liveStationHistory = new Map(); // key (stationId or username) -> [entry, ...]

let lanBroadcastState = {
  active: false,
  teacherUser: null,
  teacherName: null,
  topology: null,
  timestamp: 0
};

const classBroadcastStates = new Map(); // classId/code -> { active, teacherUser, teacherName, topology, timestamp }

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  let ip = (xff ? xff.split(',')[0].trim() : req.socket.remoteAddress) || '127.0.0.1';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  return ip;
}

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

function getLiveLanStations() {
  const byStation = new Map();
  for (const sock of wsClients) {
    const m = sock.meta;
    if (!m || !m.isLanMode || !m.stationId) continue;
    const grp = db.lanGroups.find(g => g.members.includes(m.stationId) || g.members.includes(m.username));
    const topoStr = liveStationTopologies.get(m.stationId) || liveStationTopologies.get(m.username) || null;
    let nodesCount = 0, linksCount = 0;
    if (topoStr) {
      try {
        const t = typeof topoStr === 'string' ? JSON.parse(topoStr) : topoStr;
        nodesCount = Array.isArray(t.nodes) ? t.nodes.length : 0;
        linksCount = Array.isArray(t.links) ? t.links.length : 0;
      } catch (e) { }
    }
    const gradeRec = db.lanGrades[m.username] || db.lanGrades[m.stationId] || null;
    byStation.set(m.stationId, {
      stationId: m.stationId,
      username: m.username,
      name: m.fullName || m.username,
      ip: m.ip || '127.0.0.1',
      isMaster: Boolean(m.isMasterStation || (db.lanMaster.claimed && db.lanMaster.masterStationId === m.stationId)),
      status: 'online',
      groupId: grp ? grp.id : null,
      groupName: grp ? grp.name : null,
      nodesCount,
      linksCount,
      grade: gradeRec ? gradeRec.grade : null,
      feedback: gradeRec ? gradeRec.feedback : null,
      lastSeen: Date.now()
    });
  }
  return Array.from(byStation.values());
}

function getOnlineUsernamesSet() {
  const set = new Set();
  for (const sock of wsClients) {
    if (sock.meta && sock.meta.username && !sock.meta.isGuest) {
      set.add(sock.meta.username.toLowerCase());
    }
  }
  return set;
}

// ============================================================================
// RFC 6455 WEBSOCKET ENCODER & DECODER (Supports arbitrary payload sizes)
// ============================================================================
function encodeWsFrame(payloadStr, opcode = 0x01) {
  const payload = Buffer.isBuffer(payloadStr) ? payloadStr : Buffer.from(String(payloadStr), 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function wsSend(sock, obj) {
  if (!sock || sock.destroyed || !sock.writable) return;
  try {
    const frame = encodeWsFrame(JSON.stringify(obj), 0x01);
    sock.write(frame);
  } catch (e) { }
}

function wsBroadcast(obj, filterFn = null) {
  let frame = null;
  for (const sock of wsClients) {
    if (!sock || sock.destroyed || !sock.writable) continue;
    if (filterFn && !filterFn(sock)) continue;
    if (!frame) frame = encodeWsFrame(JSON.stringify(obj), 0x01);
    try { sock.write(frame); } catch (e) { }
  }
}

function broadcastLanStationsUpdate() {
  const stations = getLiveLanStations();
  wsBroadcast({
    type: 'LAN_STATIONS_UPDATED',
    stations,
    lanGroups: db.lanGroups,
    lanGrades: db.lanGrades,
    lanMaster: db.lanMaster
  }, (s) => s.meta && s.meta.isLanMode);
}

function broadcastPresenceUpdate() {
  const onlineUsers = Array.from(getOnlineUsernamesSet());
  wsBroadcast({
    type: 'PRESENCE_UPDATED',
    onlineUsers
  });
}

// ============================================================================
// WEBSOCKET MESSAGE HANDLER
// ============================================================================
function handleWsMessage(sock, msg) {
  if (!msg || typeof msg !== 'object') return;
  const m = sock.meta;

  switch (msg.type) {
    case 'HELLO': {
      m.stationId = msg.stationId || m.stationId || ('st-' + crypto.randomUUID().slice(0, 8));
      m.username = (msg.username || '').trim().toLowerCase();
      m.fullName = (msg.fullName || m.username || 'Usuario').trim();
      m.role = msg.role || 'profesional';
      m.isLanMode = Boolean(msg.isLanMode);
      m.isGuest = Boolean(msg.isGuest);
      m.isMasterStation = Boolean(msg.isMasterStation && db.lanMaster.claimed && db.lanMaster.masterStationId === m.stationId);
      m.activeCollabRoom = msg.activeCollabRoom || null;
      m.activeGroupId = msg.activeGroupId || null;
      m.supervisingTarget = msg.supervisingTarget || null;

      if (msg.topology) {
        if (m.stationId) liveStationTopologies.set(m.stationId, msg.topology);
        if (m.username) liveStationTopologies.set(m.username, msg.topology);
      }

      // Send initial authoritative state to this client
      wsSend(sock, {
        type: 'WELCOME_STATE',
        lanMaster: db.lanMaster,
        lanStations: m.isLanMode ? getLiveLanStations() : [],
        lanGroups: m.isLanMode ? db.lanGroups : [],
        lanGrades: m.isLanMode ? db.lanGrades : {},
        lanBroadcast: m.isLanMode ? lanBroadcastState : null,
        onlineUsers: Array.from(getOnlineUsernamesSet())
      });

      // If LAN student joins while teacher broadcast is active, push immediately
      let studentHasActiveBroadcast = false;
      if (m.isLanMode && !m.isMasterStation && lanBroadcastState.active) {
        studentHasActiveBroadcast = true;
        wsSend(sock, {
          type: 'TEACHER_BROADCAST_ACTIVE',
          ...lanBroadcastState
        });
      }

      // If online student is in a class with active broadcast, push immediately
      if (!m.isLanMode && m.username && m.role === 'estudiante') {
        for (const cls of db.classrooms) {
          if (cls.students.some(s => s.username === m.username)) {
            const bState = classBroadcastStates.get(cls.id);
            if (bState && bState.active) {
              studentHasActiveBroadcast = true;
              wsSend(sock, { type: 'TEACHER_BROADCAST_ACTIVE', ...bState });
            }
          }
        }
      }

      if (!studentHasActiveBroadcast && m.role !== 'docente' && !m.isMasterStation) {
        wsSend(sock, { type: 'TEACHER_BROADCAST_STATUS', active: false });
      }

      if (m.isLanMode) broadcastLanStationsUpdate();
      broadcastPresenceUpdate();
      break;
    }

    case 'STATION_TOPOLOGY_UPDATE': {
      if (!msg.topology) break;
      if (m.stationId) liveStationTopologies.set(m.stationId, msg.topology);
      if (m.username) liveStationTopologies.set(m.username, msg.topology);

      // Update student's live node counts on LAN stations if needed & stream to any supervising teacher
      wsBroadcast({
        type: 'STUDENT_TOPOLOGY_LIVE',
        stationId: m.stationId,
        username: m.username,
        fullName: m.fullName,
        topology: msg.topology,
        timestamp: Date.now()
      }, (target) => {
        if (target === sock || !target.meta) return false;
        const sup = target.meta.supervisingTarget;
        return sup && (sup === m.stationId || sup === m.username);
      });

      if (m.isLanMode) {
        broadcastLanStationsUpdate();
      }
      break;
    }

    case 'PING': {
      wsSend(sock, { type: 'PONG', ts: Date.now() });
      break;
    }

    case 'HISTORY_ENTRY_ADD': {
      const entry = {
        id: msg.id || ('hist_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
        actorUser: m.username || m.stationId || 'local',
        actorName: m.fullName || m.username || 'Usuario',
        action: String(msg.action || 'Cambio en topología').slice(0, 180),
        category: String(msg.category || 'general'),
        timestamp: msg.timestamp || new Date().toISOString(),
        snapshot: msg.snapshot || null,
        restoreDelta: msg.restoreDelta || null,
        restored: Boolean(msg.restored)
      };

      // 1. Persist in active Cloud Room
      const roomId = (msg.roomId || m.activeCollabRoom || '').trim().toUpperCase();
      if (roomId && db.collabRooms[roomId]) {
        if (!Array.isArray(db.collabRooms[roomId].history)) db.collabRooms[roomId].history = [];
        db.collabRooms[roomId].history.unshift(entry);
        if (db.collabRooms[roomId].history.length > 120) db.collabRooms[roomId].history.length = 120;
        saveDb();
        wsBroadcast({ type: 'HISTORY_ENTRY_LIVE', scope: 'room', scopeId: roomId, entry },
          (s) => s !== sock && s.meta && s.meta.activeCollabRoom === roomId);
      }

      // 2. Persist in active LAN/Class Group
      const groupId = msg.groupId || m.activeGroupId;
      if (groupId) {
        const lanGrp = db.lanGroups.find(g => g.id === groupId);
        if (lanGrp) {
          if (!Array.isArray(lanGrp.history)) lanGrp.history = [];
          lanGrp.history.unshift(entry);
          if (lanGrp.history.length > 120) lanGrp.history.length = 120;
          saveDb();
        }
        wsBroadcast({ type: 'HISTORY_ENTRY_LIVE', scope: 'group', scopeId: groupId, entry },
          (s) => s !== sock && s.meta && (s.meta.activeGroupId === groupId || s.meta.supervisingTarget === groupId));
      }

      // 3. Store in live student station history (so supervising teacher sees it!)
      const stKeys = [m.stationId, m.username].filter(Boolean);
      stKeys.forEach(k => {
        const list = liveStationHistory.get(k) || [];
        list.unshift(entry);
        if (list.length > 100) list.length = 100;
        liveStationHistory.set(k, list);
      });
      wsBroadcast({ type: 'HISTORY_ENTRY_LIVE', scope: 'student', scopeId: m.stationId || m.username, entry },
        (target) => target !== sock && target.meta && target.meta.supervisingTarget &&
          (target.meta.supervisingTarget === m.stationId || target.meta.supervisingTarget === m.username));
      break;
    }

    case 'STUDENT_ACTIVITY_LOG': {
      wsBroadcast({
        type: 'STUDENT_ACTIVITY_LIVE',
        stationId: m.stationId,
        username: m.username,
        fullName: m.fullName,
        action: String(msg.action || '').slice(0, 140),
        timestamp: Date.now()
      }, (target) => {
        if (target === sock || !target.meta) return false;
        const sup = target.meta.supervisingTarget;
        return sup && (sup === m.stationId || sup === m.username);
      });
      break;
    }

    case 'REQUEST_SUPERVISE_TARGET': {
      const targetKey = msg.targetKey; // stationId, username, or groupId
      m.supervisingTarget = targetKey;
      let topo = null;

      // Check LAN group first
      const lanGrp = db.lanGroups.find(g => g.id === targetKey);
      if (lanGrp) {
        topo = lanGrp.topology;
      } else {
        // Check classroom group
        for (const cls of db.classrooms) {
          const cg = (cls.groups || []).find(g => g.id === targetKey);
          if (cg) { topo = cg.topology; break; }
        }
      }
      if (!topo) {
        topo = liveStationTopologies.get(targetKey) || null;
      }

      wsSend(sock, {
        type: 'SUPERVISE_INITIAL_TOPOLOGY',
        targetKey,
        topology: topo
      });
      // Ask the live student station(s) to push a fresh snapshot immediately
      wsBroadcast({
        type: 'REQUEST_STUDENT_FRESH_SNAPSHOT',
        targetKey
      }, (target) => {
        if (target === sock || !target.meta) return false;
        return target.meta.stationId === targetKey || target.meta.username === targetKey || target.meta.activeGroupId === targetKey;
      });
      break;
    }

    case 'STOP_SUPERVISING': {
      m.supervisingTarget = null;
      break;
    }

    case 'GROUP_TOPOLOGY_UPDATE': {
      const { groupId, topology } = msg;
      if (!groupId || !topology) break;

      // Persist in LAN group or Classroom group
      const lanGrp = db.lanGroups.find(g => g.id === groupId);
      if (lanGrp) {
        lanGrp.topology = topology;
        saveDb();
      } else {
        for (const cls of db.classrooms) {
          const cg = (cls.groups || []).find(g => g.id === groupId);
          if (cg) {
            cg.topology = topology;
            saveDb();
            break;
          }
        }
      }

      if (m.stationId) liveStationTopologies.set(m.stationId, topology);
      if (m.username) liveStationTopologies.set(m.username, topology);

      // Broadcast to all members of this group AND any teacher supervising this group
      wsBroadcast({
        type: 'GROUP_TOPOLOGY_LIVE',
        groupId,
        senderUser: m.username,
        senderStation: m.stationId,
        topology,
        timestamp: Date.now()
      }, (target) => {
        if (target === sock || !target.meta) return false;
        if (target.meta.supervisingTarget === groupId) return true;
        if (target.meta.activeGroupId === groupId) return true;
        if (lanGrp && (lanGrp.members.includes(target.meta.stationId) || lanGrp.members.includes(target.meta.username))) return true;
        return false;
      });
      break;
    }

    case 'JOIN_COLLAB_ROOM': {
      const roomId = (msg.roomId || '').trim().toUpperCase();
      if (!roomId) break;
      m.activeCollabRoom = roomId;
      let room = db.collabRooms[roomId];
      if (!room) {
        room = {
          id: roomId,
          name: msg.roomName || `Proyecto Colaborativo ${roomId}`,
          owner: m.username || 'host',
          members: m.username ? [m.username] : [],
          permissions: { canMoveNodes: true, canAddNodes: true, canConnectCables: true },
          topology: msg.topology || null,
          updatedAt: new Date().toISOString()
        };
        db.collabRooms[roomId] = room;
        saveDb();
      } else if (m.username && !room.members.includes(m.username)) {
        room.members.push(m.username);
        room.updatedAt = new Date().toISOString();
        saveDb();
      }

      const peers = [];
      for (const s of wsClients) {
        if (s.meta && s.meta.activeCollabRoom === roomId) {
          peers.push({ username: s.meta.username, fullName: s.meta.fullName });
        }
      }

      wsSend(sock, {
        type: 'COLLAB_ROOM_JOINED',
        room,
        peers
      });

      wsBroadcast({
        type: 'COLLAB_ROOM_PEERS_UPDATED',
        roomId,
        room,
        peers
      }, (s) => s !== sock && s.meta && s.meta.activeCollabRoom === roomId);
      break;
    }

    case 'LEAVE_COLLAB_ROOM': {
      const prevRoom = m.activeCollabRoom;
      m.activeCollabRoom = null;
      if (prevRoom && db.collabRooms[prevRoom]) {
        const peers = [];
        for (const s of wsClients) {
          if (s.meta && s.meta.activeCollabRoom === prevRoom) {
            peers.push({ username: s.meta.username, fullName: s.meta.fullName });
          }
        }
        wsBroadcast({
          type: 'COLLAB_ROOM_PEERS_UPDATED',
          roomId: prevRoom,
          room: db.collabRooms[prevRoom],
          peers
        }, (s) => s.meta && s.meta.activeCollabRoom === prevRoom);
      }
      break;
    }

    case 'ROOM_TOPOLOGY_UPDATE': {
      const roomId = (msg.roomId || m.activeCollabRoom || '').trim().toUpperCase();
      if (!roomId || !msg.topology) break;
      const room = db.collabRooms[roomId];
      if (!room) break;

      room.topology = msg.topology;
      room.updatedAt = new Date().toISOString();
      saveDb();

      wsBroadcast({
        type: 'ROOM_TOPOLOGY_LIVE',
        roomId,
        senderUser: m.username,
        senderName: m.fullName,
        topology: msg.topology,
        permissions: room.permissions,
        timestamp: Date.now()
      }, (s) => s !== sock && s.meta && s.meta.activeCollabRoom === roomId);
      break;
    }

    case 'ROOM_PERMISSIONS_UPDATE': {
      const roomId = (msg.roomId || m.activeCollabRoom || '').trim().toUpperCase();
      const room = db.collabRooms[roomId];
      if (!room || room.owner !== m.username) break;
      room.permissions = Object.assign(room.permissions, msg.permissions || {});
      room.updatedAt = new Date().toISOString();
      saveDb();

      wsBroadcast({
        type: 'ROOM_PERMISSIONS_CHANGED',
        roomId,
        permissions: room.permissions
      }, (s) => s.meta && s.meta.activeCollabRoom === roomId);
      break;
    }

    case 'TEACHER_BROADCAST_START':
    case 'TEACHER_BROADCAST_UPDATE': {
      const payload = {
        active: true,
        teacherUser: m.username || 'docente',
        teacherName: m.fullName || m.username || 'Docente',
        topology: msg.topology || null,
        classId: msg.classId || null,
        timestamp: Date.now()
      };

      if (m.isLanMode && (m.isMasterStation || m.role === 'docente')) {
        lanBroadcastState = payload;
        wsBroadcast({
          type: 'TEACHER_BROADCAST_ACTIVE',
          ...payload
        }, (s) => s !== sock && s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
      } else if (!m.isLanMode && m.role === 'docente') {
        // Broadcast to all classrooms owned by this teacher (or specific classId)
        const teacherKey = (m.username || '').toLowerCase();
        const targetClasses = db.classrooms.filter(c => (c.teacher || '').toLowerCase() === teacherKey && (!msg.classId || c.id === msg.classId));
        const allowedStudents = new Set();
        targetClasses.forEach(c => {
          classBroadcastStates.set(c.id, payload);
          (c.students || []).forEach(st => allowedStudents.add((st.username || '').toLowerCase()));
        });
        wsBroadcast({
          type: 'TEACHER_BROADCAST_ACTIVE',
          ...payload
        }, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has((s.meta.username || '').toLowerCase()));
      }
      break;
    }

    case 'REQUEST_JOIN_ACTIVE_BROADCAST': {
      let foundState = null;
      if (m.isLanMode && !m.isMasterStation && lanBroadcastState.active) {
        foundState = lanBroadcastState;
      } else if (!m.isLanMode && m.username) {
        const stuKey = m.username.toLowerCase();
        for (const cls of db.classrooms) {
          if (msg.classId && cls.id !== msg.classId) continue;
          if ((cls.students || []).some(st => (st.username || '').toLowerCase() === stuKey)) {
            const bState = classBroadcastStates.get(cls.id);
            if (bState && bState.active) {
              foundState = bState;
              break;
            }
          }
        }
      }
      if (foundState) {
        wsSend(sock, { type: 'TEACHER_BROADCAST_ACTIVE', ...foundState });
        // Ask teacher to push fresh UI/windows snapshot immediately
        wsBroadcast({ type: 'REQUEST_TEACHER_UI_REFRESH' }, (s) => s.meta && (
          (m.isLanMode && s.meta.isLanMode && s.meta.isMasterStation) ||
          (!m.isLanMode && (s.meta.username || '').toLowerCase() === (foundState.teacherUser || '').toLowerCase())
        ));
      } else {
        wsSend(sock, { type: 'TEACHER_BROADCAST_STATUS', active: false });
      }
      break;
    }

    case 'TEACHER_CURSOR_AND_DRAG': {
      const fastPayload = {
        type: 'TEACHER_CURSOR_AND_DRAG_LIVE',
        cursor: msg.cursor || null,
        clickPulse: Boolean(msg.clickPulse),
        draggedWin: msg.draggedWin || null,
        timestamp: Date.now()
      };
      if (m.isLanMode && (m.isMasterStation || m.role === 'docente')) {
        wsBroadcast(fastPayload, (s) => s !== sock && s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
      } else if (!m.isLanMode && m.role === 'docente') {
        const teacherKey = (m.username || '').toLowerCase();
        const targetClasses = db.classrooms.filter(c => (c.teacher || '').toLowerCase() === teacherKey && (!msg.classId || c.id === msg.classId));
        const allowedStudents = new Set();
        targetClasses.forEach(c => (c.students || []).forEach(st => allowedStudents.add((st.username || '').toLowerCase())));
        wsBroadcast(fastPayload, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has((s.meta.username || '').toLowerCase()));
      }
      break;
    }

    case 'TEACHER_UI_STATE': {
      const uiPayload = {
        type: 'TEACHER_UI_STATE_LIVE',
        teacherUser: m.username || 'docente',
        teacherName: m.fullName || m.username || 'Docente',
        cursor: msg.cursor || null,
        clickPulse: Boolean(msg.clickPulse),
        camera: msg.camera || null,
        viewMode: msg.viewMode || null,
        dockCategory: msg.dockCategory || null,
        openDeviceWindows: Array.isArray(msg.openDeviceWindows) ? msg.openDeviceWindows : [],
        openModals: Array.isArray(msg.openModals) ? msg.openModals : [],
        timestamp: Date.now()
      };
      if (m.isLanMode && (m.isMasterStation || m.role === 'docente')) {
        wsBroadcast(uiPayload, (s) => s !== sock && s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
      } else if (!m.isLanMode && m.role === 'docente') {
        const teacherKey = (m.username || '').toLowerCase();
        const targetClasses = db.classrooms.filter(c => (c.teacher || '').toLowerCase() === teacherKey && (!msg.classId || c.id === msg.classId));
        const allowedStudents = new Set();
        targetClasses.forEach(c => (c.students || []).forEach(st => allowedStudents.add((st.username || '').toLowerCase())));
        wsBroadcast(uiPayload, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has((s.meta.username || '').toLowerCase()));
      }
      break;
    }

    case 'WEBRTC_SCREEN_ANNOUNCE': {
      const announcePayload = {
        type: 'WEBRTC_SCREEN_AVAILABLE',
        teacherSocketId: m.socketId,
        teacherUser: m.username || 'docente',
        teacherName: m.fullName || m.username || 'Docente'
      };
      if (m.isLanMode && (m.isMasterStation || m.role === 'docente')) {
        lanBroadcastState.hasVideoStream = true;
        lanBroadcastState.teacherSocketId = m.socketId;
        wsBroadcast(announcePayload, (s) => s !== sock && s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
      } else if (!m.isLanMode && m.role === 'docente') {
        const teacherKey = (m.username || '').toLowerCase();
        const targetClasses = db.classrooms.filter(c => (c.teacher || '').toLowerCase() === teacherKey);
        const allowedStudents = new Set();
        targetClasses.forEach(c => {
          const st = classBroadcastStates.get(c.id);
          if (st) { st.hasVideoStream = true; st.teacherSocketId = m.socketId; }
          (c.students || []).forEach(stu => allowedStudents.add((stu.username || '').toLowerCase()));
        });
        wsBroadcast(announcePayload, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has((s.meta.username || '').toLowerCase()));
      }
      break;
    }

    case 'WEBRTC_SCREEN_STOP': {
      if (m.isLanMode) {
        lanBroadcastState.hasVideoStream = false;
        wsBroadcast({ type: 'WEBRTC_SCREEN_STOPPED' }, (s) => s !== sock && s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
      } else {
        const teacherKey = (m.username || '').toLowerCase();
        const targetClasses = db.classrooms.filter(c => (c.teacher || '').toLowerCase() === teacherKey);
        const allowedStudents = new Set();
        targetClasses.forEach(c => {
          const st = classBroadcastStates.get(c.id);
          if (st) st.hasVideoStream = false;
          (c.students || []).forEach(stu => allowedStudents.add((stu.username || '').toLowerCase()));
        });
        wsBroadcast({ type: 'WEBRTC_SCREEN_STOPPED' }, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has((s.meta.username || '').toLowerCase()));
      }
      break;
    }

    case 'WEBRTC_STUDENT_READY': {
      const targetTeacherSock = Array.from(wsClients).find(s => s.meta && (
        (msg.teacherSocketId && s.meta.socketId === msg.teacherSocketId) ||
        (m.isLanMode && s.meta.isLanMode && s.meta.isMasterStation) ||
        (!m.isLanMode && msg.teacherUser && (s.meta.username || '').toLowerCase() === String(msg.teacherUser).toLowerCase())
      ));
      if (targetTeacherSock) {
        wsSend(targetTeacherSock, {
          type: 'WEBRTC_STUDENT_READY',
          studentSocketId: m.socketId,
          studentUser: m.username || m.stationId
        });
      }
      break;
    }

    case 'WEBRTC_OFFER':
    case 'WEBRTC_ANSWER':
    case 'WEBRTC_ICE': {
      const targetSock = Array.from(wsClients).find(s => s.meta && s.meta.socketId === msg.targetSocketId);
      if (targetSock) {
        wsSend(targetSock, {
          type: msg.type,
          fromSocketId: m.socketId,
          sdp: msg.sdp || null,
          candidate: msg.candidate || null
        });
      }
      break;
    }

    case 'TEACHER_BROADCAST_STOP': {
      if (m.isLanMode) {
        lanBroadcastState = { active: false, teacherUser: null, teacherName: null, topology: null, hasVideoStream: false, timestamp: Date.now() };
        wsBroadcast({
          type: 'TEACHER_BROADCAST_STOPPED'
        }, (s) => s !== sock && s.meta && s.meta.isLanMode);
      } else {
        const targetClasses = db.classrooms.filter(c => c.teacher === m.username);
        const allowedStudents = new Set();
        targetClasses.forEach(c => {
          classBroadcastStates.delete(c.id);
          (c.students || []).forEach(st => allowedStudents.add(st.username));
        });
        wsBroadcast({
          type: 'TEACHER_BROADCAST_STOPPED'
        }, (s) => s !== sock && s.meta && !s.meta.isLanMode && allowedStudents.has(s.meta.username));
      }
      break;
    }
  }
}

// ============================================================================
// HTTP JSON BODY HELPER & REST API ROUTER
// ============================================================================
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 15 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

async function handleApiRequest(req, res, parsedUrl) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  await supabaseReadyPromise;

  const route = parsedUrl.pathname;
  if (route === '/api/ping' || route === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      status: 'awake',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  }

  try {
    // 0. PUBLIC AUTH CONFIG & ELECTRON EXTERNAL OAUTH HANDOFF
    if (route === '/api/auth/config' && req.method === 'GET') {
      return sendJson(res, 200, {
        googleClientId: DEFAULT_GOOGLE_CLIENT_ID
      });
    }

    if (route === '/api/auth/oauth-complete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body.state && body.user && body.user.email) {
        pendingOAuthResults.set(String(body.state), {
          user: body.user,
          createdAt: Date.now()
        });
        // Cleanup old entries > 5 mins
        for (const [k, v] of pendingOAuthResults.entries()) {
          if (Date.now() - v.createdAt > 300000) pendingOAuthResults.delete(k);
        }
      }
      return sendJson(res, 200, { success: true });
    }

    if (route === '/api/auth/oauth-poll' && req.method === 'GET') {
      const state = parsedUrl.searchParams.get('state') || '';
      const entry = pendingOAuthResults.get(state);
      if (entry) {
        pendingOAuthResults.delete(state);
        return sendJson(res, 200, { ready: true, user: entry.user });
      }
      return sendJson(res, 200, { ready: false });
    }

    // 1. LAN MASTER STATUS & ATOMIC CLAIMING
    if (route === '/api/lan/status' && req.method === 'GET') {
      const stationId = parsedUrl.searchParams.get('stationId') || '';
      return sendJson(res, 200, {
        claimed: db.lanMaster.claimed,
        masterStationId: db.lanMaster.masterStationId,
        masterName: db.lanMaster.masterName,
        isThisStationMaster: Boolean(db.lanMaster.claimed && stationId && db.lanMaster.masterStationId === stationId),
        stations: getLiveLanStations(),
        lanGroups: db.lanGroups,
        lanBroadcast: lanBroadcastState,
        serverLanIp: getLocalLanIp()
      });
    }

    if (route === '/api/lan/claim-master' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const stationId = (body.stationId || '').trim();
      if (!stationId) return sendJson(res, 400, { success: false, message: 'stationId requerido.' });

      if (db.lanMaster.claimed && db.lanMaster.masterStationId !== stationId) {
        return sendJson(res, 409, {
          success: false,
          alreadyClaimed: true,
          lanMaster: db.lanMaster,
          message: 'Otra computadora del laboratorio ya fue asignada permanentemente como Estación MÁSTER.'
        });
      }

      db.lanMaster = {
        claimed: true,
        masterStationId: stationId,
        masterUsername: body.username || 'DOCENTE-MASTER',
        masterName: body.fullName || 'Estación Máster (Docente)',
        claimedAt: db.lanMaster.claimedAt || new Date().toISOString()
      };
      saveDb(true);

      wsBroadcast({
        type: 'LAN_MASTER_CLAIMED',
        lanMaster: db.lanMaster
      });
      broadcastLanStationsUpdate();

      return sendJson(res, 200, { success: true, lanMaster: db.lanMaster });
    }

    // Factory reset (protected: requires ALLOW_FACTORY_RESET=true or authenticated docente session)
    if (route === '/api/lan/factory-reset' && req.method === 'POST') {
      const sess = getAuthSession(req);
      if (process.env.ALLOW_FACTORY_RESET !== 'true' && (!sess || sess.role !== 'docente')) {
        return sendJson(res, 403, { success: false, message: 'Acción protegida: requiere permisos de docente autenticado.' });
      }
      const body = await readJsonBody(req);
      if (body.resetAll) {
        db = createEmptyDb();
        liveStationTopologies.clear();
        lanBroadcastState = { active: false, teacherUser: null, teacherName: null, topology: null, timestamp: 0 };
        classBroadcastStates.clear();
      } else {
        db.lanMaster = { claimed: false, masterStationId: null, masterUsername: null, masterName: null, claimedAt: null };
        db.lanGroups = [];
        db.lanGrades = {};
        lanBroadcastState = { active: false, teacherUser: null, teacherName: null, topology: null, timestamp: 0 };
      }
      saveDb(true);
      broadcastLanStationsUpdate();
      return sendJson(res, 200, { success: true });
    }

    // 2. USER ACCOUNTS & REAL REGISTRATION / LOGIN
    if (route === '/api/auth/sync-users' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const incoming = body.users || {};
      let changed = false;
      for (const [k, u] of Object.entries(incoming)) {
        const cleanKey = k.trim().toLowerCase();
        if (['profesor', 'estudiante', 'admin'].includes(cleanKey) &&
          ['Prof. Carlos Mendoza', 'Juan Pérez', 'Ingeniero de Redes'].includes(u.fullName)) {
          continue;
        }
        if (u && u.username && !db.users[cleanKey]) {
          const sanitized = Object.assign({}, u);
          sanitized.password = u.password && !String(u.password).startsWith('scrypt:')
            ? hashPassword(u.password)
            : (u.password || hashPassword(crypto.randomUUID()));
          db.users[cleanKey] = sanitized;
          changed = true;
        }
      }
      if (changed) saveDb();
      return sendJson(res, 200, { success: true });
    }

    if (route === '/api/auth/register' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cleanUser = (body.username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (!body.fullName || cleanUser.length < 3 || !body.password) {
        return sendJson(res, 400, { success: false, message: 'Datos de registro incompletos o inválidos.' });
      }
      if (db.users[cleanUser]) {
        return sendJson(res, 409, { success: false, message: `La cuenta @${cleanUser} ya está registrada. Inicia sesión.` });
      }
      if (body.email && body.email.trim()) {
        const cleanMail = body.email.trim().toLowerCase();
        const dupMail = Object.values(db.users).some(u => u.email && u.email.toLowerCase() === cleanMail);
        if (dupMail) {
          return sendJson(res, 409, { success: false, message: `El correo ${cleanMail} ya está registrado.` });
        }
      }
      const newUser = {
        fullName: body.fullName.trim(),
        username: cleanUser,
        email: (body.email || '').trim(),
        birthdate: body.birthdate || '',
        password: hashPassword(body.password),
        role: body.role || 'profesional',
        avatar: body.avatar || 'avatar-1',
        authProvider: body.authProvider || 'local',
        createdAt: new Date().toISOString()
      };
      db.users[cleanUser] = newUser;
      saveDb(true);
      const safeUser = Object.assign({}, newUser);
      delete safeUser.password;
      const token = signSessionToken(safeUser);
      setSessionCookie(res, token);
      return sendJson(res, 200, { success: true, user: safeUser, sessionToken: token });
    }

    if (route === '/api/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cleanId = (body.userOrEmail || '').trim().toLowerCase().replace(/^@/, '');
      let found = Object.values(db.users).find(u =>
        u.username.toLowerCase() === cleanId || (u.email && u.email.toLowerCase() === cleanId)
      );
      if (!found && isSupabaseEnabled()) {
        await loadDbFromSupabase();
        found = Object.values(db.users).find(u =>
          u.username.toLowerCase() === cleanId || (u.email && u.email.toLowerCase() === cleanId)
        );
      }
      if (!found) {
        return sendJson(res, 404, { success: false, message: 'Usuario no registrado. Regístrate en la pestaña «Registrarse».' });
      }
      if (!verifyPassword(body.password, found.password)) {
        return sendJson(res, 401, { success: false, message: 'Contraseña incorrecta.' });
      }
      // Migrate legacy plaintext password to scrypt on first successful login
      if (found.password && !String(found.password).startsWith('scrypt:')) {
        found.password = hashPassword(body.password);
        saveDb(true);
      }
      const safeUser = Object.assign({}, found);
      delete safeUser.password;
      const token = signSessionToken(safeUser);
      setSessionCookie(res, token);
      return sendJson(res, 200, { success: true, user: safeUser, sessionToken: token });
    }

    if (route === '/api/auth/google-upsert' && req.method === 'POST') {
      const body = await readJsonBody(req);
      let verifiedInfo = null;
      if (body.idToken || body.credential) {
        verifiedInfo = await verifyGoogleIdToken(body.idToken || body.credential);
        if (!verifiedInfo) {
          return sendJson(res, 401, { success: false, message: 'Token de Google inválido o expirado.' });
        }
      }
      const email = ((verifiedInfo?.email || body.email) || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { success: false, message: 'Token de Google inválido.' });
      }
      let cleanUser = (body.username || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUser.length < 3) cleanUser = 'user_' + cleanUser;
      let existing = Object.values(db.users).find(u => u.email && u.email.toLowerCase() === email);
      if (!existing) {
        if (db.users[cleanUser]) cleanUser = cleanUser + '_' + Math.floor(Math.random() * 899 + 100);
        existing = {
          fullName: verifiedInfo?.name || body.fullName || cleanUser,
          username: cleanUser,
          email,
          birthdate: '',
          password: hashPassword(crypto.randomUUID()),
          role: body.role || 'profesional',
          avatar: body.avatar || 'avatar-1',
          theme: body.theme || '',
          customThemeColors: body.customThemeColors || null,
          authProvider: 'google',
          createdAt: new Date().toISOString()
        };
        db.users[cleanUser] = existing;
      } else {
        if (!existing.fullName && (verifiedInfo?.name || body.fullName)) existing.fullName = verifiedInfo?.name || body.fullName;
        if (!existing.avatar && body.avatar) existing.avatar = body.avatar;
      }
      saveDb(true);
      const safeUser = Object.assign({}, existing);
      delete safeUser.password;
      const token = signSessionToken(safeUser);
      setSessionCookie(res, token);
      return sendJson(res, 200, { success: true, user: safeUser, sessionToken: token });
    }

    if (route === '/api/auth/profile' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const oldUser = (body.oldUsername || body.username || '').trim().toLowerCase();
      const sess = getAuthSession(req);
      if (db.users[oldUser] && sess && sess.username !== oldUser) {
        return sendJson(res, 403, { success: false, message: 'No autorizado para modificar otro perfil.' });
      }
      const newUserKey = (body.username || oldUser).trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || oldUser;
      const email = (body.email || '').trim().toLowerCase();
      let rec = db.users[oldUser] || (email ? Object.values(db.users).find(u => u.email && u.email.toLowerCase() === email) : null);
      if (rec) {
        const currentKey = (rec.username || oldUser).toLowerCase();
        if (newUserKey && newUserKey !== currentKey && db.users[newUserKey]) {
          return sendJson(res, 409, { success: false, message: `El usuario @${newUserKey} ya está en uso.` });
        }
        if (body.fullName !== undefined && body.fullName !== '') rec.fullName = body.fullName;
        if (body.birthdate !== undefined) rec.birthdate = body.birthdate;
        if (body.role !== undefined && body.role !== '') rec.role = body.role;
        if (body.avatar !== undefined && body.avatar !== '') rec.avatar = body.avatar;
        if (body.theme !== undefined && body.theme !== '') rec.theme = body.theme;
        if (body.customThemeColors !== undefined) rec.customThemeColors = body.customThemeColors;
        if (newUserKey && newUserKey !== currentKey) {
          rec.username = newUserKey;
          db.users[newUserKey] = rec;
          delete db.users[currentKey];
        }
        saveDb(true);
      } else if (newUserKey) {
        rec = {
          fullName: body.fullName || newUserKey,
          username: newUserKey,
          email,
          birthdate: body.birthdate || '',
          password: hashPassword(crypto.randomUUID()),
          role: body.role || 'profesional',
          avatar: body.avatar || 'avatar-1',
          theme: body.theme || '',
          customThemeColors: body.customThemeColors || null,
          authProvider: email ? 'google' : 'local',
          createdAt: new Date().toISOString()
        };
        db.users[newUserKey] = rec;
        saveDb(true);
      }
      const safeUser = rec ? Object.assign({}, rec) : null;
      if (safeUser) delete safeUser.password;
      return sendJson(res, 200, { success: true, user: safeUser });
    }

    // 2.5 PERSONAL CLOUD PROJECTS (Per-User Cloud Persistence + Auto-Save)
    if (route === '/api/projects/list' && req.method === 'GET') {
      const u = (parsedUrl.searchParams.get('username') || '').trim().toLowerCase();
      if (!db.userProjects) db.userProjects = {};
      const list = Array.isArray(db.userProjects[u]) ? db.userProjects[u] : [];
      const sorted = [...list].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
      return sendJson(res, 200, { success: true, projects: sorted });
    }

    if (route === '/api/projects/save' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const u = (body.username || '').trim().toLowerCase();
      const proj = body.project;
      if (!u || !proj || !proj.id) {
        return sendJson(res, 400, { success: false, message: 'Datos de proyecto incompletos.' });
      }
      if (!db.userProjects) db.userProjects = {};
      if (!Array.isArray(db.userProjects[u])) db.userProjects[u] = [];
      const record = {
        id: String(proj.id),
        name: String(proj.name || 'Proyecto de Red').slice(0, 120),
        storage: 'cloud',
        updatedAt: proj.updatedAt || new Date().toISOString(),
        nodesCount: Number(proj.nodesCount) || 0,
        linksCount: Number(proj.linksCount) || 0,
        data: proj.data || ''
      };
      const idx = db.userProjects[u].findIndex(p => p.id === record.id);
      if (idx >= 0) db.userProjects[u][idx] = record;
      else db.userProjects[u].unshift(record);
      db.userProjects[u].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
      if (db.userProjects[u].length > 40) db.userProjects[u].length = 40;
      saveDb(true);
      return sendJson(res, 200, { success: true, project: record });
    }

    if (route === '/api/projects/delete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const u = (body.username || '').trim().toLowerCase();
      const projectId = String(body.projectId || '');
      if (u && projectId && db.userProjects && Array.isArray(db.userProjects[u])) {
        db.userProjects[u] = db.userProjects[u].filter(p => p.id !== projectId);
        saveDb(true);
      }
      return sendJson(res, 200, { success: true });
    }

    // 3. ONLINE FRIENDS & COLLABORATIVE ROOMS (Strictly real registered accounts)
    if (route === '/api/collab/overview' && req.method === 'GET') {
      const username = (parsedUrl.searchParams.get('username') || '').trim().toLowerCase();
      const onlineSet = getOnlineUsernamesSet();
      const friendIds = db.friends[username] || [];
      const friendsList = friendIds
        .map(fid => db.users[fid])
        .filter(Boolean)
        .map(u => ({
          username: u.username,
          fullName: u.fullName,
          role: u.role,
          avatar: u.avatar,
          online: onlineSet.has(u.username.toLowerCase())
        }));

      const myRooms = Object.values(db.collabRooms)
        .filter(r => r.owner === username || (r.members || []).includes(username))
        .map(r => ({
          id: r.id,
          name: r.name,
          owner: r.owner,
          members: r.members || [],
          permissions: r.permissions,
          nodesCount: r.topology ? ((typeof r.topology === 'string' ? JSON.parse(r.topology) : r.topology).nodes || []).length : 0,
          updatedAt: r.updatedAt
        }));

      return sendJson(res, 200, { success: true, friends: friendsList, rooms: myRooms });
    }

    if (route === '/api/friends/add' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const me = (body.username || '').trim().toLowerCase();
      let target = (body.friendUsername || '').trim().toLowerCase().replace(/^@/, '');
      if (!me || !target) return sendJson(res, 400, { success: false, message: 'Ingresa un @username válido.' });
      if (me === target) return sendJson(res, 400, { success: false, message: 'No puedes agregarte a ti mismo.' });

      const found = await findUserAccountAsync(target);
      if (!found || !found.account) {
        return sendJson(res, 404, {
          success: false,
          message: `No existe ninguna cuenta real registrada con el usuario @${target}.`
        });
      }
      target = found.key;
      const targetAccount = found.account;

      if (!db.friends[me]) db.friends[me] = [];
      if (!db.friends[target]) db.friends[target] = [];
      if (!db.friends[me].includes(target)) db.friends[me].push(target);
      if (!db.friends[target].includes(me)) db.friends[target].push(me);
      saveDb(true);

      wsBroadcast({
        type: 'FRIEND_ADDED',
        fromUser: me,
        fromName: db.users[me]?.fullName || me
      }, (s) => s.meta && s.meta.username && s.meta.username.toLowerCase() === target);

      return sendJson(res, 200, {
        success: true,
        friend: {
          username: targetAccount.username,
          fullName: targetAccount.fullName,
          role: targetAccount.role,
          online: getOnlineUsernamesSet().has(target)
        }
      });
    }

    if (route === '/api/friends/remove' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const me = (body.username || '').trim().toLowerCase();
      const target = (body.friendUsername || '').trim().toLowerCase().replace(/^@/, '');
      if (db.friends[me]) db.friends[me] = db.friends[me].filter(u => u !== target);
      if (db.friends[target]) db.friends[target] = db.friends[target].filter(u => u !== me);
      saveDb(true);
      return sendJson(res, 200, { success: true });
    }

    if (route === '/api/collab/invite' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const me = (body.username || '').trim().toLowerCase();
      let target = (body.targetUsername || '').trim().toLowerCase().replace(/^@/, '');
      const roomId = (body.roomId || '').trim().toUpperCase();
      const roomName = (body.roomName || `Proyecto de @${me}`).trim();

      const found = await findUserAccountAsync(target);
      if (!found || !found.account) {
        return sendJson(res, 404, { success: false, message: `El usuario @${target} no existe.` });
      }
      target = found.key;

      if (!db.collabRooms[roomId]) {
        db.collabRooms[roomId] = {
          id: roomId,
          name: roomName,
          owner: me,
          members: [me],
          permissions: body.permissions || { canMoveNodes: true, canAddNodes: true, canConnectCables: true },
          topology: body.topology || null,
          updatedAt: new Date().toISOString()
        };
      }
      if (!db.collabRooms[roomId].members.includes(target)) {
        db.collabRooms[roomId].members.push(target);
      }
      // Also ensure mutual friendship so project stays visible in Contacts & Shared Projects
      if (!db.friends[me]) db.friends[me] = [];
      if (!db.friends[target]) db.friends[target] = [];
      if (!db.friends[me].includes(target)) db.friends[me].push(target);
      if (!db.friends[target].includes(me)) db.friends[target].push(me);
      saveDb(true);

      wsBroadcast({
        type: 'COLLAB_INVITE_RECEIVED',
        roomId,
        roomName: db.collabRooms[roomId].name,
        fromUser: me,
        fromName: db.users[me]?.fullName || me
      }, (s) => s.meta && s.meta.username && s.meta.username.toLowerCase() === target);

      return sendJson(res, 200, { success: true, room: db.collabRooms[roomId] });
    }

    if (route === '/api/health/storage' && req.method === 'GET') {
      let supabaseLiveOk = false;
      if (isSupabaseEnabled()) {
        try {
          const pingResp = await fetch(`${SUPABASE_URL}/rest/v1/jaspe_cloud_state?key=eq.main_db&select=key`, {
            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
          });
          supabaseLiveOk = pingResp.ok;
          if (!pingResp.ok) {
            lastSupabaseError = `HTTP ${pingResp.status}`;
          }
        } catch (e) {
          lastSupabaseError = e.message;
        }
      }
      return sendJson(res, 200, {
        success: true,
        storageMode: isSupabaseEnabled() ? 'supabase-cloud' : 'local-json',
        supabaseConfigured: isSupabaseEnabled(),
        supabaseLiveOk,
        usersCount: Object.keys(db.users || {}).length,
        projectsCount: (db.projects || []).length,
        lastSupabaseSyncAt,
        lastSupabaseError
      });
    }

    if (route === '/api/history' && req.method === 'GET') {
      const scope = (parsedUrl.searchParams.get('scope') || '').trim();
      const id = (parsedUrl.searchParams.get('id') || '').trim();
      let entries = [];
      if (scope === 'room' && db.collabRooms[id.toUpperCase()]) {
        entries = db.collabRooms[id.toUpperCase()].history || [];
      } else if (scope === 'group') {
        const lg = db.lanGroups.find(g => g.id === id);
        if (lg) entries = lg.history || [];
      } else if (scope === 'student') {
        entries = liveStationHistory.get(id) || liveStationHistory.get(id.toLowerCase()) || [];
      }
      return sendJson(res, 200, { success: true, entries });
    }

    if (route === '/api/collab/member-permissions' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const roomId = (body.roomId || '').trim().toUpperCase();
      const owner = (body.ownerUsername || '').trim().toLowerCase();
      const target = (body.targetUsername || '').trim().toLowerCase();
      const perms = body.permissions || {};
      const room = db.collabRooms[roomId];
      if (!room) return sendJson(res, 404, { success: false, message: 'Proyecto en la nube no encontrado.' });
      if ((room.owner || '').toLowerCase() !== owner) {
        return sendJson(res, 403, { success: false, message: 'Solo el dueño del proyecto puede modificar permisos.' });
      }
      if (!room.memberPermissions) room.memberPermissions = {};
      room.memberPermissions[target] = {
        preset: perms.preset || 'custom',
        canMoveNodes: perms.canMoveNodes !== false,
        canAddNodes: perms.canAddNodes !== false,
        canDeleteNodes: perms.canDeleteNodes !== false,
        canConnectCables: perms.canConnectCables !== false,
        canConfigCli: perms.canConfigCli !== false,
        canEditNotes: perms.canEditNotes !== false,
        canInvite: Boolean(perms.canInvite)
      };
      room.updatedAt = new Date().toISOString();
      saveDb(true);
      wsBroadcast({
        type: 'ROOM_PERMISSIONS_CHANGED',
        roomId,
        targetUsername: target,
        permissions: room.memberPermissions[target],
        memberPermissions: room.memberPermissions
      }, (s) => s.meta && s.meta.activeCollabRoom === roomId);
      return sendJson(res, 200, { success: true, room });
    }

    if (route === '/api/collab/delete-room' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const me = (body.username || '').trim().toLowerCase();
      const roomId = (body.roomId || '').trim().toUpperCase();
      const room = db.collabRooms[roomId];
      if (room) {
        if (room.owner === me) {
          delete db.collabRooms[roomId];
        } else {
          room.members = (room.members || []).filter(u => u !== me);
        }
        saveDb(true);
      }
      return sendJson(res, 200, { success: true });
    }

    // 4. CLASSROOMS, LAN WORK GROUPS (2..N STATIONS), & GRADING
    if (route === '/api/classrooms' && req.method === 'GET') {
      const username = (parsedUrl.searchParams.get('username') || '').trim().toLowerCase();
      const role = parsedUrl.searchParams.get('role') || '';
      const isLan = parsedUrl.searchParams.get('isLan') === 'true';
      const onlineSet = getOnlineUsernamesSet();

      if (isLan) {
        return sendJson(res, 200, {
          success: true,
          isLan: true,
          lanStations: getLiveLanStations(),
          lanGroups: db.lanGroups,
          lanGrades: db.lanGrades,
          lanMaster: db.lanMaster
        });
      }

      let list = db.classrooms;
      if (role === 'docente' && username) {
        list = db.classrooms.filter(c => c.teacher === username);
      } else if (username) {
        list = db.classrooms.filter(c => (c.students || []).some(s => s.username === username));
      }

      const enriched = list.map(c => ({
        ...c,
        teacherOnline: onlineSet.has((c.teacher || '').toLowerCase()),
        teacherBroadcasting: Boolean(classBroadcastStates.get(c.id)?.active),
        students: (c.students || []).map(s => {
          const topoStr = liveStationTopologies.get(s.username);
          let nodesCount = 0;
          if (topoStr) {
            try { nodesCount = (JSON.parse(topoStr).nodes || []).length; } catch (e) { }
          }
          return {
            ...s,
            status: onlineSet.has(s.username.toLowerCase()) ? 'online' : 'offline',
            nodesCount
          };
        })
      }));

      return sendJson(res, 200, { success: true, classrooms: enriched });
    }

    if (route === '/api/classrooms/create' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = (body.name || '').trim();
      const teacher = (body.teacher || '').trim().toLowerCase();
      if (!name || !teacher) return sendJson(res, 400, { success: false, message: 'Nombre de aula requerido.' });

      let code;
      do {
        code = 'AULA-' + Math.floor(1000 + Math.random() * 9000);
      } while (db.classrooms.some(c => c.code === code));

      const cls = {
        id: 'cls-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        code,
        name,
        teacher,
        teacherName: body.teacherName || teacher,
        description: body.description || '',
        students: [],
        groups: [],
        createdAt: new Date().toISOString()
      };
      db.classrooms.push(cls);
      saveDb(true);
      return sendJson(res, 200, { success: true, classroom: cls });
    }

    if (route === '/api/classrooms/rename' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cls = db.classrooms.find(c => c.id === body.classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      cls.name = (body.name || cls.name).trim();
      saveDb(true);
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id });
      return sendJson(res, 200, { success: true, classroom: cls });
    }

    if (route === '/api/classrooms/delete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const idx = db.classrooms.findIndex(c => c.id === body.classId);
      if (idx === -1) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      const removed = db.classrooms.splice(idx, 1)[0];
      classBroadcastStates.delete(removed.id);
      saveDb(true);
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', deletedClassId: removed.id });
      return sendJson(res, 200, { success: true });
    }

    if (route === '/api/classrooms/join' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const code = (body.code || '').trim().toUpperCase();
      const username = (body.username || '').trim().toLowerCase();
      const fullName = (body.fullName || username).trim();
      if (!code || !username) return sendJson(res, 400, { success: false, message: 'Código de aula requerido.' });

      const cls = db.classrooms.find(c => c.code.toUpperCase() === code);
      if (!cls) {
        return sendJson(res, 404, { success: false, message: `No existe ningún aula con el código «${code}». Verifica con tu docente.` });
      }
      if (!cls.students.some(s => s.username === username)) {
        cls.students.push({
          username,
          name: fullName,
          joinedAt: new Date().toISOString(),
          grade: null,
          feedback: null,
          groupId: null
        });
        saveDb(true);
      }
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id });
      return sendJson(res, 200, { success: true, classroom: cls });
    }

    if (route === '/api/classrooms/add-student' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const classId = (body.classId || '').trim();
      const username = (body.username || '').trim().replace(/^@+/, '').toLowerCase();
      if (!classId || !username) {
        return sendJson(res, 400, { success: false, message: 'Ingresa el @usuario del estudiante.' });
      }
      const cls = db.classrooms.find(c => c.id === classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });

      const userAcc = (db.users && db.users[username]) || Object.values(db.users || {}).find(u => (u.username || '').toLowerCase() === username);
      if (!userAcc) {
        return sendJson(res, 404, { success: false, message: `No existe ninguna cuenta registrada con @${username}.` });
      }
      if (cls.students.some(s => s.username === username)) {
        return sendJson(res, 400, { success: false, message: `@${username} ya está matriculado en esta aula.` });
      }
      cls.students.push({
        username: userAcc.username,
        name: userAcc.fullName || userAcc.username,
        joinedAt: new Date().toISOString(),
        grade: null,
        feedback: null,
        groupId: null
      });
      saveDb(true);
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id, addedStudent: userAcc.username });
      return sendJson(res, 200, { success: true, classroom: cls });
    }

    if (route === '/api/classrooms/tasks/create' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const classId = (body.classId || '').trim();
      const title = (body.title || '').trim();
      const instructions = (body.instructions || '').trim();
      if (!classId || !title) {
        return sendJson(res, 400, { success: false, message: 'Título de la tarea requerido.' });
      }
      const cls = db.classrooms.find(c => c.id === classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      if (!Array.isArray(cls.tasks)) cls.tasks = [];
      const task = {
        id: 'task_' + Date.now(),
        title,
        instructions: instructions || 'Construye y verifica la topología solicitada en el lienzo.',
        createdAt: new Date().toISOString()
      };
      cls.tasks.unshift(task);
      saveDb(true);
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id });
      return sendJson(res, 200, { success: true, task, classroom: cls });
    }

    if (route === '/api/classrooms/remove-student' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const studentUser = (body.studentUsername || '').trim();
      if (body.isLan) {
        delete db.lanGrades[studentUser];
        db.lanGroups.forEach(g => {
          g.members = g.members.filter(m => m !== studentUser);
        });
        db.lanGroups = db.lanGroups.filter(g => g.members.length >= 2);
        saveDb(true);
        // Disconnect/notify expelled LAN station if online
        wsBroadcast({ type: 'STUDENT_REMOVED_FROM_CLASS', studentUsername: studentUser }, s => s.meta && (s.meta.username === studentUser || s.meta.stationId === studentUser));
        broadcastLanStationsUpdate();
        return sendJson(res, 200, { success: true });
      }

      const cls = db.classrooms.find(c => c.id === body.classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      cls.students = (cls.students || []).filter(s => s.username !== studentUser);
      (cls.groups || []).forEach(g => {
        g.members = g.members.filter(m => m !== studentUser);
      });
      cls.groups = (cls.groups || []).filter(g => g.members.length >= 2);
      saveDb(true);
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id, removedStudent: studentUser });
      return sendJson(res, 200, { success: true });
    }

    if (route === '/api/classrooms/grade' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const studentUser = (body.studentUsername || '').trim();
      const resetGrade = Boolean(body.reset);

      if (body.isLan) {
        if (resetGrade) {
          delete db.lanGrades[studentUser];
        } else {
          db.lanGrades[studentUser] = {
            username: studentUser,
            name: body.studentName || studentUser,
            grade: Number(body.grade),
            feedback: body.feedback || '',
            updatedAt: new Date().toISOString()
          };
        }
        saveDb(true);
        broadcastLanStationsUpdate();
        wsBroadcast({
          type: 'GRADE_UPDATED',
          studentUsername: studentUser,
          grade: resetGrade ? null : Number(body.grade),
          feedback: resetGrade ? null : (body.feedback || '')
        }, s => s.meta && (s.meta.username === studentUser || s.meta.stationId === studentUser));
        return sendJson(res, 200, { success: true });
      }

      const cls = db.classrooms.find(c => c.id === body.classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      const st = (cls.students || []).find(s => s.username === studentUser);
      if (!st) return sendJson(res, 404, { success: false, message: 'Estudiante no matriculado.' });

      st.grade = resetGrade ? null : Number(body.grade);
      st.feedback = resetGrade ? null : (body.feedback || '');
      saveDb(true);

      wsBroadcast({
        type: 'GRADE_UPDATED',
        classId: cls.id,
        className: cls.name,
        studentUsername: studentUser,
        grade: st.grade,
        feedback: st.feedback
      }, s => s.meta && s.meta.username === studentUser);

      return sendJson(res, 200, { success: true, student: st });
    }

    // Create/Assign Work Group of 2..N students/stations (both LAN and Online!)
    if (route === '/api/classrooms/groups/create' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const members = Array.from(new Set((body.members || []).map(x => String(x).trim()).filter(Boolean)));
      if (members.length < 2) {
        return sendJson(res, 400, { success: false, message: 'Selecciona al menos 2 integrantes o estaciones para conformar un grupo de trabajo.' });
      }
      const groupName = (body.name || `Equipo ${Math.floor(100 + Math.random() * 900)}`).trim();
      // Pick the member topology with the most devices so existing student progress is preserved when forming a group
      let seedTopo = null;
      let maxNodes = -1;
      for (const memKey of members) {
        const cand = liveStationTopologies.get(memKey);
        if (cand) {
          try {
            const parsed = typeof cand === 'string' ? JSON.parse(cand) : cand;
            const cnt = Array.isArray(parsed.nodes) ? parsed.nodes.length : 0;
            if (cnt > maxNodes) {
              maxNodes = cnt;
              seedTopo = cand;
            }
          } catch (e) { }
        }
      }
      const newGroup = {
        id: 'grp-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        name: groupName,
        members,
        topology: seedTopo,
        createdAt: new Date().toISOString()
      };

      if (body.isLan) {
        // Remove selected members from any previous LAN group first
        db.lanGroups.forEach(g => {
          g.members = g.members.filter(m => !members.includes(m));
        });
        db.lanGroups = db.lanGroups.filter(g => g.members.length >= 2);
        db.lanGroups.push(newGroup);
        saveDb(true);
        broadcastLanStationsUpdate();
        wsBroadcast({
          type: 'WORK_GROUP_ASSIGNED',
          isLan: true,
          group: newGroup
        }, s => s.meta && s.meta.isLanMode && (members.includes(s.meta.stationId) || members.includes(s.meta.username)));
        return sendJson(res, 200, { success: true, group: newGroup });
      }

      const cls = db.classrooms.find(c => c.id === body.classId);
      if (!cls) return sendJson(res, 404, { success: false, message: 'Aula no encontrada.' });
      if (!cls.groups) cls.groups = [];
      cls.groups.forEach(g => {
        g.members = g.members.filter(m => !members.includes(m));
      });
      cls.groups = cls.groups.filter(g => g.members.length >= 2);
      cls.groups.push(newGroup);
      cls.students.forEach(st => {
        if (members.includes(st.username)) st.groupId = newGroup.id;
        else if (!cls.groups.some(g => g.id === st.groupId)) st.groupId = null;
      });
      saveDb(true);

      wsBroadcast({
        type: 'WORK_GROUP_ASSIGNED',
        isLan: false,
        classId: cls.id,
        className: cls.name,
        group: newGroup
      }, s => s.meta && members.includes(s.meta.username));
      wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id });

      return sendJson(res, 200, { success: true, group: newGroup });
    }

    if (route === '/api/classrooms/groups/delete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const groupId = body.groupId;
      if (body.isLan) {
        db.lanGroups = db.lanGroups.filter(g => g.id !== groupId);
        saveDb(true);
        broadcastLanStationsUpdate();
        wsBroadcast({ type: 'WORK_GROUP_DISSOLVED', groupId }, s => s.meta && s.meta.isLanMode);
        return sendJson(res, 200, { success: true });
      }
      const cls = db.classrooms.find(c => c.id === body.classId);
      if (cls && cls.groups) {
        cls.groups = cls.groups.filter(g => g.id !== groupId);
        cls.students.forEach(st => { if (st.groupId === groupId) st.groupId = null; });
        saveDb(true);
        wsBroadcast({ type: 'WORK_GROUP_DISSOLVED', groupId, classId: cls.id });
        wsBroadcast({ type: 'CLASSROOMS_UPDATED', classId: cls.id });
      }
      return sendJson(res, 200, { success: true });
    }

    return sendJson(res, 404, { success: false, message: 'Endpoint API no encontrado.' });
  } catch (err) {
    console.error('[Server API Error]', err);
    return sendJson(res, 500, { success: false, message: err.message });
  }
}

// ============================================================================
// HTTP SERVER & OAUTH2 POPUP CALLBACK
// ============================================================================
const server = http.createServer((req, res) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  let pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname.startsWith('/api/')) {
    return handleApiRequest(req, res, parsedUrl);
  }

  // Real Google OAuth 2.0 Implicit/Token Redirect Callback Receiver
  if (pathname === '/oauth2callback') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Autenticando con Google...</title></head>
<body style="background:#141414;color:#f5f5f5;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
<div id="msg">Verificando credenciales oficiales de Google...</div>
<script>
(async function() {
  const hash = new URLSearchParams(window.location.hash.substring(1));
  const accessToken = hash.get('access_token');
  const state = hash.get('state') || '';
  if (!accessToken) {
    document.getElementById('msg').innerText = 'Autenticación cancelada o sin token de Google.';
    setTimeout(() => window.close(), 1500);
    return;
  }
  try {
    const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: 'Bearer ' + accessToken }
    });
    const profile = await r.json();
    if (profile && profile.email) {
      const userObj = {
        fullName: profile.name || profile.given_name || profile.email.split('@')[0],
        email: profile.email,
        avatar: profile.picture || 'avatar-1'
      };
      if (state) {
        await fetch('/api/auth/oauth-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, user: userObj })
        });
      }
      if (window.opener) {
        window.opener.postMessage({
          type: 'JASPE_GOOGLE_AUTH_SUCCESS',
          user: userObj
        }, window.location.origin);
      }
      document.getElementById('msg').innerText = '¡Sesión verificada con Google! Ya puedes volver a Jaspe Network Suite.';
      setTimeout(() => { try { window.close(); } catch(e) {} }, 600);
    }
  } catch (err) {
    document.getElementById('msg').innerText = 'Error al verificar perfil con Google: ' + err.message;
  }
})();
</script></body></html>`);
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }
  if (pathname === '/favicon.ico') {
    const svgFav = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0f172a"/><circle cx="16" cy="16" r="10" fill="none" stroke="#ea7600" stroke-width="3"/><circle cx="16" cy="16" r="4" fill="#ea7600"/></svg>';
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' });
    return res.end(svgFav);
  }

  const normalizedRel = pathname.replace(/^\/+/, '');
  const allowedPublicData = normalizedRel === 'data/market_prices.json';
  const forbiddenPrefixes = ['data/', 'node_modules/', 'server.js', 'main.js', 'package.json', 'package-lock.json', '.'];
  if (!allowedPublicData && forbiddenPrefixes.some(p => normalizedRel === p || normalizedRel.startsWith(p))) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden');
  }

  const safePath = path.resolve(ROOT_DIR, normalizedRel);
  if (!safePath.startsWith(ROOT_DIR + path.sep) && safePath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden');
  }

  fs.stat(safePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(`404 Not Found: ${pathname}`);
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });

    const stream = fs.createReadStream(safePath);
    stream.on('error', () => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
    stream.pipe(res);
  });
});

// ============================================================================
// RFC 6455 WEBSOCKET UPGRADE HANDLER
// ============================================================================
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', 'binary')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${acceptKey}\r\n\r\n`
  );

  socket.setNoDelay(true);
  socket.meta = {
    ip: getClientIp(req),
    socketId: 'ws-' + crypto.randomUUID().slice(0, 10),
    connectedAt: Date.now(),
    stationId: null,
    username: null,
    fullName: null,
    role: null,
    isLanMode: false,
    isMasterStation: false,
    activeCollabRoom: null,
    activeGroupId: null,
    supervisingTarget: null
  };

  wsClients.add(socket);

  let rxBuffer = Buffer.alloc(0);
  let fragments = [];

  socket.on('data', (chunk) => {
    rxBuffer = Buffer.concat([rxBuffer, chunk]);

    while (rxBuffer.length >= 2) {
      const firstByte = rxBuffer[0];
      const secondByte = rxBuffer[1];
      const fin = (firstByte & 0x80) !== 0;
      const opcode = firstByte & 0x0f;
      const isMasked = (secondByte & 0x80) !== 0;
      let payloadLen = secondByte & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (rxBuffer.length < 4) return;
        payloadLen = rxBuffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (rxBuffer.length < 10) return;
        payloadLen = Number(rxBuffer.readBigUInt64BE(2));
        offset = 10;
      }

      const MAX_WS_PAYLOAD = 4 * 1024 * 1024;
      if (payloadLen > MAX_WS_PAYLOAD || !Number.isFinite(payloadLen)) {
        socket.destroy();
        return;
      }

      const maskLen = isMasked ? 4 : 0;
      const totalFrameLen = offset + maskLen + payloadLen;
      if (rxBuffer.length < totalFrameLen) return;

      let payload = Buffer.from(rxBuffer.subarray(offset + maskLen, totalFrameLen));
      if (isMasked) {
        const mask = rxBuffer.subarray(offset, offset + 4);
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= mask[i & 3];
        }
      }

      rxBuffer = rxBuffer.subarray(totalFrameLen);

      if (opcode === 0x08) {
        // Close frame
        wsClients.delete(socket);
        try { socket.end(encodeWsFrame(Buffer.alloc(0), 0x08)); } catch (e) { }
        if (socket.meta.isLanMode) broadcastLanStationsUpdate();
        broadcastPresenceUpdate();
        return;
      } else if (opcode === 0x09) {
        // Ping -> Pong
        try { socket.write(encodeWsFrame(payload, 0x0a)); } catch (e) { }
      } else if (opcode === 0x01 || opcode === 0x00) {
        fragments.push(payload);
        if (fin) {
          const fullBuf = Buffer.concat(fragments);
          fragments = [];
          try {
            const parsed = JSON.parse(fullBuf.toString('utf8'));
            handleWsMessage(socket, parsed);
          } catch (e) { }
        }
      }
    }
  });

  const cleanup = () => {
    if (wsClients.has(socket)) {
      const wasLan = socket.meta && socket.meta.isLanMode;
      const prevRoom = socket.meta && socket.meta.activeCollabRoom;
      const discUser = socket.meta && socket.meta.username;
      const discIsTeacher = socket.meta && (socket.meta.role === 'docente' || socket.meta.isMasterStation);
      wsClients.delete(socket);
      if (discIsTeacher) {
        setTimeout(() => {
          const stillConnected = Array.from(wsClients).some(s => s.meta && (
            (wasLan && s.meta.isLanMode && s.meta.isMasterStation) ||
            (!wasLan && discUser && s.meta.username === discUser)
          ));
          if (!stillConnected) {
            if (wasLan && lanBroadcastState.active) {
              lanBroadcastState = { active: false, teacherUser: null, teacherName: null, topology: null, timestamp: Date.now() };
              wsBroadcast({ type: 'TEACHER_BROADCAST_STOPPED' }, (s) => s.meta && s.meta.isLanMode && !s.meta.isMasterStation);
            } else if (!wasLan && discUser) {
              const targetClasses = db.classrooms.filter(c => c.teacher === discUser);
              const allowedStudents = new Set();
              let hadAny = false;
              targetClasses.forEach(c => {
                if (classBroadcastStates.get(c.id)?.active) hadAny = true;
                classBroadcastStates.delete(c.id);
                (c.students || []).forEach(st => allowedStudents.add(st.username));
              });
              if (hadAny) {
                wsBroadcast({ type: 'TEACHER_BROADCAST_STOPPED' }, (s) => s.meta && !s.meta.isLanMode && allowedStudents.has(s.meta.username));
              }
            }
          }
        }, 4000);
      }
      if (wasLan) broadcastLanStationsUpdate();
      if (prevRoom && db.collabRooms[prevRoom]) {
        const peers = [];
        for (const s of wsClients) {
          if (s.meta && s.meta.activeCollabRoom === prevRoom) {
            peers.push({ username: s.meta.username, fullName: s.meta.fullName });
          }
        }
        wsBroadcast({
          type: 'COLLAB_ROOM_PEERS_UPDATED',
          roomId: prevRoom,
          room: db.collabRooms[prevRoom],
          peers
        }, (s) => s.meta && s.meta.activeCollabRoom === prevRoom);
      }
      broadcastPresenceUpdate();
    }
  };

  socket.on('close', cleanup);
  socket.on('end', cleanup);
  socket.on('error', cleanup);
});

// ============================================================================
// UDP SUBNET AUTO-DISCOVERY RESPONDER (For Physical LAN Lab Workstations)
// ============================================================================
try {
  const udpServer = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  udpServer.on('message', (msg, rinfo) => {
    const str = msg.toString('utf8').trim();
    if (str === 'JASPE_LAN_DISCOVER') {
      const reply = JSON.stringify({
        service: 'JASPE_NETWORK_SUITE_LAN',
        ip: getLocalLanIp(),
        port: PORT,
        masterClaimed: db.lanMaster.claimed
      });
      udpServer.send(Buffer.from(reply), rinfo.port, rinfo.address);
    }
  });
  udpServer.on('error', () => { });
  udpServer.bind(UDP_DISCOVERY_PORT);
} catch (e) { }

// Keep-alive WebSocket heartbeat every 25s
setInterval(() => {
  const pingFrame = encodeWsFrame('ping', 0x09);
  for (const sock of wsClients) {
    if (!sock || sock.destroyed) {
      wsClients.delete(sock);
      continue;
    }
    try { sock.write(pingFrame); } catch (e) { }
  }
}, 25000);

let serverStarted = false;
function startJaspeServer() {
  if (serverStarted || server.listening) {
    return Promise.resolve({ port: PORT, lanIp: getLocalLanIp() });
  }
  serverStarted = true;
  return new Promise((resolve) => {
    server.listen(PORT, () => {
      const lanIp = getLocalLanIp();
      console.log(`\n==================================================`);
      console.log(`🌐 Jaspe Network Suite — Servidor Real-Time Activo:`);
      console.log(`👉 Local:   http://localhost:${PORT}`);
      console.log(`👉 Red LAN: http://${lanIp}:${PORT}`);
      console.log(`👉 WS Sync: ws://${lanIp}:${PORT}/ws`);
      console.log(`==================================================\n`);
      resolve({ port: PORT, lanIp });
    });
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const fallbackPort = Number(PORT) + 1;
    console.warn(`Puerto ${PORT} en uso, intentando puerto ${fallbackPort}...`);
    server.listen(fallbackPort);
  } else {
    console.error('Error del servidor:', err);
  }
});

if (require.main === module) {
  startJaspeServer();
}

module.exports = { startJaspeServer, server, getLocalLanIp };
