/* ==========================================================================
   JASPE PT - CISCO PACKET TRACER (.PKT / .PKA) TWOFISH-EAX & QCOMPRESS CODEC
   Pure JavaScript (Zero dependencies, Browser + Tauri + Node.js compatible)
   ========================================================================== */
(function (global) {
  'use strict';

  // Standard Twofish MDS / RS / Q-tables
  const Q0 = [
    0xa9,0x67,0xb3,0xe8,0x04,0xfd,0xa3,0x76,0x9a,0x92,0x80,0x78,0xe4,0xdd,0xd1,0x38,
    0x0d,0xc6,0x35,0x98,0x18,0xf7,0xec,0x6c,0x43,0x75,0x37,0x26,0xfa,0x13,0x94,0x48,
    0xf2,0xd0,0x8b,0x30,0x84,0x54,0xdf,0x23,0x19,0x5b,0x3d,0x59,0xf3,0xae,0xa2,0x82,
    0x63,0x01,0x83,0x2e,0xd9,0x51,0x9b,0x7c,0xa6,0xeb,0xa5,0xbe,0x16,0x0c,0xe3,0x61,
    0xc0,0x8c,0x3a,0xf5,0x73,0x2c,0x25,0x0b,0xbb,0x4e,0x89,0x6b,0x53,0x6a,0xb4,0xf1,
    0xe1,0xe6,0xbd,0x45,0xe2,0xf4,0xb6,0x66,0xcc,0x95,0x03,0x56,0xd4,0x1c,0x1e,0xd7,
    0xfb,0xc3,0x8e,0xb5,0xe9,0xcf,0xbf,0xba,0xea,0x77,0x39,0xaf,0x33,0xc9,0x62,0x71,
    0x81,0x79,0x09,0xad,0x24,0xcd,0xf9,0xd8,0xe5,0xc5,0xb9,0x4d,0x44,0x08,0x86,0xe7,
    0xa1,0x1d,0xaa,0xed,0x06,0x70,0xb2,0xd2,0x41,0x7b,0xa0,0x11,0x31,0xc2,0x27,0x90,
    0x20,0xf6,0x60,0xff,0x96,0x5c,0xb1,0xab,0x9e,0x9c,0x52,0x1b,0x5f,0x93,0x0a,0xef,
    0x91,0x85,0x49,0xee,0x2d,0x4f,0x8f,0x3b,0x47,0x87,0x6d,0x46,0xd6,0x3e,0x69,0x64,
    0x2a,0xce,0xcb,0x2f,0xfc,0x97,0x05,0x7a,0xac,0x7f,0xd5,0x1a,0x4b,0x0e,0xa7,0x5a,
    0x28,0x14,0x3f,0x29,0x88,0x3c,0x4c,0x02,0xb8,0xda,0xb0,0x17,0x55,0x1f,0x8a,0x7d,
    0x57,0xc7,0x8d,0x74,0xb7,0xc4,0x9f,0x72,0x7e,0x15,0x22,0x12,0x58,0x07,0x99,0x34,
    0x6e,0x50,0xde,0x68,0x65,0xbc,0xdb,0xf8,0xc8,0xa8,0x2b,0x40,0xdc,0xfe,0x32,0xa4,
    0xca,0x10,0x21,0xf0,0xd3,0x5d,0x0f,0x00,0x6f,0x9d,0x36,0x42,0x4a,0x5e,0xc1,0xe0
  ];
  const Q1 = [
    0x75,0xf3,0xc6,0xf4,0xdb,0x7b,0xfb,0xc8,0x4a,0xd3,0xe6,0x6b,0x45,0x7d,0xe8,0x4b,
    0xd6,0x32,0xd8,0xfd,0x37,0x71,0xf1,0xe1,0x30,0x0f,0xf8,0x1b,0x87,0xfa,0x06,0x3f,
    0x5e,0xba,0xae,0x5b,0x8a,0x00,0xbc,0x9d,0x6d,0xc1,0xb1,0x0e,0x80,0x5d,0xd2,0xd5,
    0xa0,0x84,0x07,0x14,0xb5,0x90,0x2c,0xa3,0xb2,0x73,0x4c,0x54,0x92,0x74,0x36,0x51,
    0x38,0xb0,0xbd,0x5a,0xfc,0x60,0x62,0x96,0x6c,0x42,0xf7,0x10,0x7c,0x28,0x27,0x8c,
    0x13,0x95,0x9c,0xc7,0x24,0x46,0x3b,0x70,0xca,0xe3,0x85,0xcb,0x11,0xd0,0x93,0xb8,
    0xa6,0x83,0x20,0xff,0x9f,0x77,0xc3,0xcc,0x03,0x6f,0x08,0xbf,0x40,0xe7,0x2b,0xe2,
    0x79,0x0c,0xaa,0x82,0x41,0x3a,0xea,0xb9,0xe4,0x9a,0xa4,0x97,0x7e,0xda,0x7a,0x17,
    0x66,0x94,0xa1,0x1d,0x3d,0xf0,0xde,0xb3,0x0b,0x72,0xa7,0x1c,0xef,0xd1,0x53,0x3e,
    0x8f,0x33,0x26,0x5f,0xec,0x76,0x2a,0x49,0x81,0x88,0xee,0x21,0xc4,0x1a,0xeb,0xd9,
    0xc5,0x39,0x99,0xcd,0xad,0x31,0x8b,0x01,0x18,0x23,0xdd,0x1f,0x4e,0x2d,0xf9,0x48,
    0x4f,0xf2,0x65,0x8e,0x78,0x5c,0x58,0x19,0x8d,0xe5,0x98,0x57,0x67,0x7f,0x05,0x64,
    0xaf,0x63,0xb6,0xfe,0xf5,0xb7,0x3c,0xa5,0xce,0xe9,0x68,0x44,0xe0,0x4d,0x43,0x69,
    0x29,0x2e,0xac,0x15,0x59,0xa8,0x0a,0x9e,0x6e,0x47,0xdf,0x34,0x35,0x6a,0xcf,0xdc,
    0x22,0xc9,0xc0,0x9b,0x89,0xd4,0xed,0xab,0x12,0xa2,0x0d,0x52,0xbb,0x02,0x2f,0xa9,
    0xd7,0x61,0x1e,0xb4,0x50,0x04,0xf6,0xc2,0x16,0x25,0x86,0x56,0x55,0x09,0xbe,0x91
  ];

  const MDS = [[],[],[],[]];
  function gfMult(a, b, p) {
    let r = 0;
    for (let i = 0; i < 8; i++) {
      if (b & 1) r ^= a;
      const hi = a & 0x80;
      a = (a << 1) & 0xff;
      if (hi) a ^= (p & 0xff);
      b >>>= 1;
    }
    return r;
  }
  const mdsBase = [[0x01,0xef,0x5b,0x5b],[0x5b,0xef,0xef,0x01],[0xef,0x5b,0x01,0xef],[0xef,0x01,0xef,0x5b]];
  for (let x = 0; x < 256; x++) {
    MDS[0][x] = (gfMult(x, mdsBase[0][0], 0x169)) | (gfMult(x, mdsBase[1][0], 0x169) << 8) | (gfMult(x, mdsBase[2][0], 0x169) << 16) | (gfMult(x, mdsBase[3][0], 0x169) << 24);
    MDS[1][x] = (gfMult(x, mdsBase[0][1], 0x169)) | (gfMult(x, mdsBase[1][1], 0x169) << 8) | (gfMult(x, mdsBase[2][1], 0x169) << 16) | (gfMult(x, mdsBase[3][1], 0x169) << 24);
    MDS[2][x] = (gfMult(x, mdsBase[0][2], 0x169)) | (gfMult(x, mdsBase[1][2], 0x169) << 8) | (gfMult(x, mdsBase[2][2], 0x169) << 16) | (gfMult(x, mdsBase[3][2], 0x169) << 24);
    MDS[3][x] = (gfMult(x, mdsBase[0][3], 0x169)) | (gfMult(x, mdsBase[1][3], 0x169) << 8) | (gfMult(x, mdsBase[2][3], 0x169) << 16) | (gfMult(x, mdsBase[3][3], 0x169) << 24);
  }
  const RS = [
    [0x01,0xa4,0x55,0x87,0x5a,0x58,0xdb,0x9e],
    [0xa4,0x56,0x82,0xf3,0x1e,0xc6,0x68,0xe5],
    [0x02,0xa1,0xfc,0xc1,0x47,0xae,0x3d,0x19],
    [0xa4,0x55,0x87,0x5a,0x58,0xdb,0x9e,0x03]
  ];
  function rol32(v, n) { return ((v << n) | (v >>> (32 - n))) >>> 0; }
  function ror32(v, n) { return ((v >>> n) | (v << (32 - n))) >>> 0; }
  function hFun(x, L, k) {
    let b0 = x & 0xff, b1 = (x >>> 8) & 0xff, b2 = (x >>> 16) & 0xff, b3 = (x >>> 24) & 0xff;
    if (k === 4) {
      b0 = Q1[b0] ^ (L[3] & 0xff); b1 = Q0[b1] ^ ((L[3] >>> 8) & 0xff);
      b2 = Q0[b2] ^ ((L[3] >>> 16) & 0xff); b3 = Q1[b3] ^ ((L[3] >>> 24) & 0xff);
    }
    if (k >= 3) {
      b0 = Q1[b0] ^ (L[2] & 0xff); b1 = Q1[b1] ^ ((L[2] >>> 8) & 0xff);
      b2 = Q0[b2] ^ ((L[2] >>> 16) & 0xff); b3 = Q0[b3] ^ ((L[2] >>> 24) & 0xff);
    }
    b0 = Q1[Q0[Q0[b0] ^ (L[1] & 0xff)] ^ (L[0] & 0xff)];
    b1 = Q0[Q0[Q1[b1] ^ ((L[1] >>> 8) & 0xff)] ^ ((L[0] >>> 8) & 0xff)];
    b2 = Q1[Q1[Q0[b2] ^ ((L[1] >>> 16) & 0xff)] ^ ((L[0] >>> 16) & 0xff)];
    b3 = Q0[Q1[Q1[b3] ^ ((L[1] >>> 24) & 0xff)] ^ ((L[0] >>> 24) & 0xff)];
    return (MDS[0][b0] ^ MDS[1][b1] ^ MDS[2][b2] ^ MDS[3][b3]) >>> 0;
  }

  class Twofish128 {
    constructor(keyBytes) {
      const k = 2; // 128-bit
      const Me = new Uint32Array(k);
      const Mo = new Uint32Array(k);
      const S = new Uint32Array(k);
      const dv = new DataView(keyBytes.buffer, keyBytes.byteOffset, keyBytes.byteLength);
      for (let i = 0; i < k; i++) {
        Me[i] = dv.getUint32(8 * i, true);
        Mo[i] = dv.getUint32(8 * i + 4, true);
        let sWord = 0;
        for (let r = 0; r < 4; r++) {
          let acc = 0;
          for (let c = 0; c < 8; c++) acc ^= gfMult(keyBytes[8 * i + c], RS[r][c], 0x14d);
          sWord |= (acc << (8 * r));
        }
        S[k - 1 - i] = sWord >>> 0;
      }
      this.K = new Uint32Array(40);
      for (let i = 0; i < 20; i++) {
        const A = hFun(0x02020202 * i, Me, k);
        let B = hFun(0x02020202 * i + 0x01010101, Mo, k);
        B = rol32(B, 8);
        this.K[2 * i] = (A + B) >>> 0;
        this.K[2 * i + 1] = rol32((A + 2 * B) >>> 0, 9);
      }
      this.sBox = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
      for (let x = 0; x < 256; x++) {
        const b0 = Q1[Q0[Q0[x] ^ (S[1] & 0xff)] ^ (S[0] & 0xff)];
        const b1 = Q0[Q0[Q1[x] ^ ((S[1] >>> 8) & 0xff)] ^ ((S[0] >>> 8) & 0xff)];
        const b2 = Q1[Q1[Q0[x] ^ ((S[1] >>> 16) & 0xff)] ^ ((S[0] >>> 16) & 0xff)];
        const b3 = Q0[Q1[Q1[x] ^ ((S[1] >>> 24) & 0xff)] ^ ((S[0] >>> 24) & 0xff)];
        this.sBox[0][x] = MDS[0][b0];
        this.sBox[1][x] = MDS[1][b1];
        this.sBox[2][x] = MDS[2][b2];
        this.sBox[3][x] = MDS[3][b3];
      }
    }
    encryptBlock(src, srcOff, dst, dstOff) {
      const s = this.sBox, K = this.K;
      const dvIn = new DataView(src.buffer, src.byteOffset + srcOff, 16);
      let x0 = dvIn.getUint32(0, true) ^ K[0];
      let x1 = dvIn.getUint32(4, true) ^ K[1];
      let x2 = dvIn.getUint32(8, true) ^ K[2];
      let x3 = dvIn.getUint32(12, true) ^ K[3];
      for (let r = 0; r < 16; r += 2) {
        let t0 = s[0][x0 & 0xff] ^ s[1][(x0 >>> 8) & 0xff] ^ s[2][(x0 >>> 16) & 0xff] ^ s[3][(x0 >>> 24) & 0xff];
        let x1r = rol32(x1, 8);
        let t1 = s[0][x1r & 0xff] ^ s[1][(x1r >>> 8) & 0xff] ^ s[2][(x1r >>> 16) & 0xff] ^ s[3][(x1r >>> 24) & 0xff];
        x2 = ror32((x2 ^ ((t0 + t1 + K[2 * r + 8]) >>> 0)) >>> 0, 1);
        x3 = rol32(x3, 1) ^ ((t0 + 2 * t1 + K[2 * r + 9]) >>> 0);

        t0 = s[0][x2 & 0xff] ^ s[1][(x2 >>> 8) & 0xff] ^ s[2][(x2 >>> 16) & 0xff] ^ s[3][(x2 >>> 24) & 0xff];
        let x3r = rol32(x3, 8);
        t1 = s[0][x3r & 0xff] ^ s[1][(x3r >>> 8) & 0xff] ^ s[2][(x3r >>> 16) & 0xff] ^ s[3][(x3r >>> 24) & 0xff];
        x0 = ror32((x0 ^ ((t0 + t1 + K[2 * r + 10]) >>> 0)) >>> 0, 1);
        x1 = rol32(x1, 1) ^ ((t0 + 2 * t1 + K[2 * r + 11]) >>> 0);
      }
      const dvOut = new DataView(dst.buffer, dst.byteOffset + dstOff, 16);
      dvOut.setUint32(0, (x2 ^ K[4]) >>> 0, true);
      dvOut.setUint32(4, (x3 ^ K[5]) >>> 0, true);
      dvOut.setUint32(8, (x0 ^ K[6]) >>> 0, true);
      dvOut.setUint32(12, (x1 ^ K[7]) >>> 0, true);
    }
  }

  function dbl128(blk) {
    const out = new Uint8Array(16);
    let carry = 0;
    for (let i = 15; i >= 0; i--) {
      out[i] = ((blk[i] << 1) | carry) & 0xff;
      carry = (blk[i] & 0x80) ? 1 : 0;
    }
    if (carry) out[15] ^= 0x87;
    return out;
  }

  function omac(tf, tagIndex, data) {
    const L = new Uint8Array(16);
    tf.encryptBlock(new Uint8Array(16), 0, L, 0);
    const B = dbl128(L);
    const P = dbl128(B);
    const block = new Uint8Array(16);
    block[15] = tagIndex;
    const state = new Uint8Array(16);
    tf.encryptBlock(block, 0, state, 0);

    const len = data.length;
    if (len === 0) {
      for (let i = 0; i < 16; i++) state[i] ^= P[i];
      state[0] ^= 0x80;
      tf.encryptBlock(state, 0, state, 0);
      return state;
    }
    const fullBlocks = Math.floor((len - 1) / 16);
    for (let b = 0; b < fullBlocks; b++) {
      for (let i = 0; i < 16; i++) state[i] ^= data[b * 16 + i];
      tf.encryptBlock(state, 0, state, 0);
    }
    const rem = len - fullBlocks * 16;
    for (let i = 0; i < rem; i++) state[i] ^= data[fullBlocks * 16 + i];
    if (rem === 16) {
      for (let i = 0; i < 16; i++) state[i] ^= B[i];
    } else {
      state[rem] ^= 0x80;
      for (let i = 0; i < 16; i++) state[i] ^= P[i];
    }
    tf.encryptBlock(state, 0, state, 0);
    return state;
  }

  function ctrCrypt(tf, nonceMac, data) {
    const out = new Uint8Array(data.length);
    const ctr = new Uint8Array(nonceMac);
    const keystream = new Uint8Array(16);
    for (let off = 0; off < data.length; off += 16) {
      tf.encryptBlock(ctr, 0, keystream, 0);
      const n = Math.min(16, data.length - off);
      for (let i = 0; i < n; i++) out[off + i] = data[off + i] ^ keystream[i];
      for (let i = 15; i >= 0; i--) {
        ctr[i] = (ctr[i] + 1) & 0xff;
        if (ctr[i] !== 0) break;
      }
    }
    return out;
  }

  const PT_KEY = new Uint8Array(16).fill(137);
  const PT_IV = new Uint8Array(16).fill(16);

  function stage1Decrypt(bytes) {
    const out = new Uint8Array(bytes.length);
    const n = bytes.length;
    for (let i = 0; i < n; i++) {
      out[i] = bytes[n - 1 - i] ^ ((n - i * n) & 0xff);
    }
    return out;
  }

  function stage1Encrypt(bytes) {
    const out = new Uint8Array(bytes.length);
    const n = bytes.length;
    for (let i = 0; i < n; i++) {
      out[n - 1 - i] = bytes[i] ^ ((n - i * n) & 0xff);
    }
    return out;
  }

  function stage4Unwrap(bytes) {
    const out = new Uint8Array(bytes.length);
    const n = bytes.length;
    for (let i = 0; i < n; i++) {
      out[i] = bytes[i] ^ ((n - i) & 0xff);
    }
    return out;
  }

  async function decompressZlib(bytes) {
    if (typeof DecompressionStream === 'function') {
      const ds = new DecompressionStream('deflate');
      const w = ds.writable.getWriter();
      w.write(bytes);
      w.close();
      return new Uint8Array(await new Response(ds.readable).arrayBuffer());
    }
    if (typeof require === 'function') {
      return new Uint8Array(require('zlib').inflateSync(bytes));
    }
    throw new Error('No zlib DecompressionStream available');
  }

  async function compressZlib(bytes) {
    if (typeof CompressionStream === 'function') {
      const cs = new CompressionStream('deflate');
      const w = cs.writable.getWriter();
      w.write(bytes);
      w.close();
      return new Uint8Array(await new Response(cs.readable).arrayBuffer());
    }
    if (typeof require === 'function') {
      return new Uint8Array(require('zlib').deflateSync(bytes));
    }
    throw new Error('No zlib CompressionStream available');
  }

  async function decryptPktToXml(rawBytes) {
    const data = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
    // Check if plain XML already
    if (data[0] === 0x3c) return new TextDecoder().decode(data);

    const tf = new Twofish128(PT_KEY);
    // Try Modern PT 7.x/8.x/9.x Twofish-EAX (length = cipher + 16-byte tag)
    if (data.length > 20) {
      try {
        const s1 = stage1Decrypt(data);
        const cipher = s1.subarray(0, s1.length - 16);
        const nMac = omac(tf, 0, PT_IV);
        const dec = ctrCrypt(tf, nMac, cipher);
        const s4 = stage4Unwrap(dec);
        const zBytes = s4.subarray(4);
        const xmlBytes = await decompressZlib(zBytes);
        const xml = new TextDecoder().decode(xmlBytes);
        if (xml.includes('<PACKETTRACER')) return xml;
      } catch (_) {}
    }
    // Fallback: Classic PT5 obfuscated qCompress
    try {
      const s4 = stage4Unwrap(data);
      const xmlBytes = await decompressZlib(s4.subarray(4));
      const xml = new TextDecoder().decode(xmlBytes);
      if (xml.includes('<PACKETTRACER')) return xml;
    } catch (_) {}
    throw new Error('No se pudo descifrar el archivo .pkt');
  }

  async function encryptXmlToPkt(xmlString) {
    const xmlBytes = new TextEncoder().encode(xmlString);
    const zBytes = await compressZlib(xmlBytes);
    const qComp = new Uint8Array(4 + zBytes.length);
    new DataView(qComp.buffer).setUint32(0, xmlBytes.length, false);
    qComp.set(zBytes, 4);

    // Stage 4 wrap (XOR with n - i)
    const s4 = stage4Unwrap(qComp);
    // Twofish-EAX encrypt
    const tf = new Twofish128(PT_KEY);
    const nMac = omac(tf, 0, PT_IV);
    const hMac = omac(tf, 1, new Uint8Array(0));
    const cipher = ctrCrypt(tf, nMac, s4);
    const cMac = omac(tf, 2, cipher);
    const tag = new Uint8Array(16);
    for (let i = 0; i < 16; i++) tag[i] = nMac[i] ^ hMac[i] ^ cMac[i];

    const combined = new Uint8Array(cipher.length + 16);
    combined.set(cipher, 0);
    combined.set(tag, cipher.length);
    return stage1Encrypt(combined);
  }

  global.JaspePktCodec = { decryptPktToXml, encryptXmlToPkt };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.JaspePktCodec;
})(typeof window !== 'undefined' ? window : globalThis);
