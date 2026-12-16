/* Übernommen aus der Visitenkarte von TheCraftedTech (assets/business-card/qr.js),
   Aufbau nach der QR-Code-Referenz von Project Nayuki (MIT). Siehe docs/LICENCES.md. */
/* QR-Code-Erzeugung (ISO/IEC 18004, Byte-Modus, Versionen 1–40) – läuft komplett im Browser,
   ohne externen Dienst. Aufbau angelehnt an die Referenz von Project Nayuki (MIT).

   TCTQR.matrix('Text', 'M')  ->  Array aus Zeilen mit true (dunkel) / false (hell)
   TCTQR.path(matrix, rand)   ->  { d: SVG-Pfad, size: Kantenlänge inkl. Rand }
*/
(function (root) {
  'use strict';

  var LEVELS = { L: 0, M: 1, Q: 2, H: 3 };
  var FORMAT_BITS = [1, 0, 3, 2];
  // Fehlerkorrektur-Bytes je Block, Index = Version
  var ECC_PER_BLOCK = [
    [0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    [0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
    [0,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    [0,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]
  ];
  // Anzahl der Blöcke, Index = Version
  var BLOCKS = [
    [0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
    [0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
    [0,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
    [0,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]
  ];

  function rawModules(ver) {
    var n = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var a = Math.floor(ver / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (ver >= 7) n -= 36;
    }
    return n;
  }
  function dataCodewords(ver, lvl) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[lvl][ver] * BLOCKS[lvl][ver]; }

  /* ----- Reed-Solomon über GF(256) ----- */
  function mul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z & 0xff;
  }
  function divisor(degree) {
    var res = [], i, j, rootValue = 1;
    for (i = 0; i < degree - 1; i++) res.push(0);
    res.push(1);
    for (i = 0; i < degree; i++) {
      for (j = 0; j < res.length; j++) {
        res[j] = mul(res[j], rootValue);
        if (j + 1 < res.length) res[j] ^= res[j + 1];
      }
      rootValue = mul(rootValue, 2);
    }
    return res;
  }
  function remainder(data, div) {
    var res = div.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ res.shift();
      res.push(0);
      div.forEach(function (c, i) { res[i] ^= mul(c, factor); });
    });
    return res;
  }

  function utf8(text) {
    var bytes = [], enc = encodeURIComponent(text);
    for (var i = 0; i < enc.length; i++) {
      if (enc[i] === '%') { bytes.push(parseInt(enc.substr(i + 1, 2), 16)); i += 2; }
      else bytes.push(enc.charCodeAt(i));
    }
    return bytes;
  }

  function encodeData(text, level) {
    var bytes = utf8(text), lvl = LEVELS[level], ver, countBits, capacity;
    for (ver = 1; ver <= 40; ver++) {
      countBits = ver < 10 ? 8 : 16;
      capacity = dataCodewords(ver, lvl) * 8;
      if (4 + countBits + bytes.length * 8 <= capacity) break;
    }
    if (ver > 40) throw new Error('Text ist zu lang für einen QR-Code');

    var bits = [];
    function push(value, len) { for (var i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); }
    push(4, 4);
    push(bytes.length, countBits);
    bytes.forEach(function (b) { push(b, 8); });
    push(0, Math.min(4, capacity - bits.length));
    push(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);

    var data = [];
    for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    return { version: ver, level: lvl, data: data };
  }

  function interleave(enc) {
    var count = BLOCKS[enc.level][enc.version], eccLen = ECC_PER_BLOCK[enc.level][enc.version];
    var total = Math.floor(rawModules(enc.version) / 8);
    var shortCount = count - total % count, shortLen = Math.floor(total / count);
    var div = divisor(eccLen), blocks = [], k = 0, i, j;
    for (i = 0; i < count; i++) {
      var part = enc.data.slice(k, k + shortLen - eccLen + (i < shortCount ? 0 : 1));
      k += part.length;
      var ecc = remainder(part, div);
      if (i < shortCount) part.push(0);
      blocks.push(part.concat(ecc));
    }
    var out = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (j = 0; j < blocks.length; j++) {
        if (i !== shortLen - eccLen || j >= shortCount) out.push(blocks[j][i]);
      }
    }
    return out;
  }

  var MASKS = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function (x, y) { return x * y % 2 + x * y % 3 === 0; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
    function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
  ];

  function penalty(m) {
    var size = m.length, score = 0, dark = 0, x, y;
    var finderA = '10111010000', finderB = '00001011101';
    for (var pass = 0; pass < 2; pass++) {
      for (y = 0; y < size; y++) {
        var line = '';
        for (x = 0; x < size; x++) line += (pass ? m[x][y] : m[y][x]) ? '1' : '0';
        (line.match(/0{5,}|1{5,}/g) || []).forEach(function (run) { score += run.length - 2; });
        for (var i = 0; i + 11 <= size; i++) {
          var s = line.substr(i, 11);
          if (s === finderA || s === finderB) score += 40;
        }
      }
    }
    for (y = 0; y < size; y++) {
      for (x = 0; x < size; x++) {
        if (m[y][x]) dark++;
        if (x < size - 1 && y < size - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
      }
    }
    return score + (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
  }

  function matrix(text, level, forcedMask) {
    var enc = encodeData(String(text), LEVELS[level] === undefined ? 'M' : level);
    var ver = enc.version, size = ver * 4 + 17, words = interleave(enc);
    var m = [], fn = [], x, y, i;
    for (y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(px, py, dark) { m[py][px] = !!dark; fn[py][px] = true; }

    // Taktlinien, Suchmuster, Ausrichtungsmuster
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), px = c[0] + dx, py = c[1] + dy;
        if (px >= 0 && px < size && py >= 0 && py < size) set(px, py, d !== 2 && d !== 4);
      }
    });
    var pos = [];
    if (ver > 1) {
      var num = Math.floor(ver / 7) + 2;
      var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (num * 2 - 2)) * 2;
      pos = [6];
      for (var p = size - 7; pos.length < num; p -= step) pos.splice(1, 0, p);
    }
    pos.forEach(function (ax, a) {
      pos.forEach(function (ay, b) {
        var last = pos.length - 1;
        if ((a === 0 && b === 0) || (a === 0 && b === last) || (a === last && b === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });

    function drawFormat(mask) {
      var d = FORMAT_BITS[enc.level] << 3 | mask, rem = d, k;
      for (k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bits = (d << 10 | rem) ^ 0x5412;
      var bit = function (n) { return (bits >>> n) & 1; };
      for (k = 0; k <= 5; k++) set(8, k, bit(k));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) set(size - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k++) set(8, size - 15 + k, bit(k));
      set(8, size - 8, true);
    }
    drawFormat(0);
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vbits = ver << 12 | rem;
      for (i = 0; i < 18; i++) {
        var a = size - 11 + i % 3, b = Math.floor(i / 3), v = (vbits >>> i) & 1;
        set(a, b, v); set(b, a, v);
      }
    }

    // Daten im Zickzack einsetzen
    i = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          x = right - j;
          y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!fn[y][x] && i < words.length * 8) { m[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
        }
      }
    }

    function applyMask(n) {
      for (var py = 0; py < size; py++) for (var px = 0; px < size; px++) if (!fn[py][px] && MASKS[n](px, py)) m[py][px] = !m[py][px];
    }
    var best = forcedMask;
    if (best === undefined) {
      var bestScore = Infinity;
      for (var n = 0; n < 8; n++) {
        applyMask(n); drawFormat(n);
        var s = penalty(m);
        if (s < bestScore) { bestScore = s; best = n; }
        applyMask(n);
      }
    }
    applyMask(best);
    drawFormat(best);
    m.version = ver;
    return m;
  }

  // Zusammenhängende dunkle Module je Zeile als ein Rechteck – ergibt einen kompakten Pfad.
  function path(m, quiet) {
    var q = quiet === undefined ? 4 : quiet, d = '';
    m.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        var w = 1;
        while (row[x + w]) w++;
        d += 'M' + (x + q) + ' ' + (y + q) + 'h' + w + 'v1h-' + w + 'z';
        x += w;
      }
    });
    return { d: d, size: m.length + q * 2 };
  }

  var api = { matrix: matrix, path: path, capacity: dataCodewords };
  root.TCTQR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
