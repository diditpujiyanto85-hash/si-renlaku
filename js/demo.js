/* =====================================================================
 * demo.js — adaptor MODE DEMO (tanpa server)
 * Menjalankan logika yang SAMA dengan server (logika.js = Logika.gs)
 * di atas database memori + localStorage. Dipakai bila GAS_API_URL
 * kosong, atau sebagai cadangan baca-saja bila server tak terjangkau.
 * Bukan untuk produksi: hash & tanda tangan di sini tidak aman.
 * ===================================================================== */
(function (root) {
  'use strict';
  var CC = root.CC;
  var KUNCI_SIMPAN = 'renlaku_demo_db_v1';
  var simpanDb = null, berkas = {}, props = {}, rahasia = {};

  function hashTeks(s) {                                   /* hash non-kriptografi (demo saja) */
    var h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((h2 >>> 0).toString(16) + (h1 >>> 0).toString(16)).padStart(16, '0');
  }
  var b64e = typeof btoa === 'function' ? function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_'); } : function (s) { return Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_'); };
  var b64d = typeof atob === 'function' ? function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); } : function (s) { return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); };

  /* ---------- database memori (antarmuka sama dengan DB server) */
  var TBL = {};
  function kolomKunci(nama) { var b = nama.split('@')[0]; return CC.KUNCI_TABEL.hasOwnProperty(b) ? CC.KUNCI_TABEL[b] : 'ID'; }
  function tabel(nama) {
    if (!TBL[nama]) { var b = nama.split('@')[0]; if (!CC.SKEMA.master[b] && !CC.SKEMA.tahun[b]) throw new Error('Tabel ' + b + ' tidak dikenal'); TBL[nama] = []; }
    return TBL[nama];
  }
  function kosong(r) { return Object.keys(r).every(function (k) { return r[k] === '' || r[k] === null || r[k] === undefined; }); }
  var db = {
    all: function (t) { return tabel(t).filter(function (r) { return !kosong(r); }); },
    get: function (t, id) { var k = kolomKunci(t); if (!k) return null; var rows = tabel(t); for (var i = 0; i < rows.length; i++) if (String(rows[i][k]) === String(id)) return rows[i]; return null; },
    insert: function (t, rows) { var arr = tabel(t); rows.forEach(function (r) { arr.push(JSON.parse(JSON.stringify(r))); }); tandai(); },
    update: function (t, id, patch) { var r = db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); tandai(); }
  };
  function tandai() {
    if (!root.localStorage) return;
    clearTimeout(simpanDb); simpanDb = setTimeout(function () { try { root.localStorage.setItem(KUNCI_SIMPAN, JSON.stringify({ t: TBL, p: props, r: rahasia, v: CC.VERSI })); } catch (e) { /* kuota penuh: abaikan */ } }, 400);
  }

  /* ---------- gambar contoh untuk bukti dukung demo */
  function gambarContoh(id) {
    var n = 0; for (var i = 0; i < id.length; i++) n += id.charCodeAt(i);
    var langit = ['#BFDCE8', '#CFE2EB', '#D9EAF0'][n % 3], atap = ['#C2704A', '#3E6E7E', '#5E9C86'][n % 3];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="' + langit + '"/><rect y="300" width="640" height="120" fill="#9CC5A8"/>' +
      '<rect x="' + (170 + n % 60) + '" y="190" width="260" height="140" fill="#F2F7FA" stroke="#2D5E6E" stroke-width="4"/><polygon points="' + (150 + n % 60) + ',195 ' + (300 + n % 60) + ',100 ' + (450 + n % 60) + ',195" fill="' + atap + '"/>' +
      '<rect x="' + (280 + n % 60) + '" y="250" width="44" height="80" fill="#2D5E6E"/><rect x="' + (200 + n % 60) + '" y="220" width="50" height="40" fill="#A9CAD8"/><rect x="' + (355 + n % 60) + '" y="220" width="50" height="40" fill="#A9CAD8"/>' +
      '<text x="20" y="400" font-family="sans-serif" font-size="18" fill="#1F3D48">Contoh bukti (mode demo) · ' + id + '</text></svg>';
    return 'data:image/svg+xml;base64,' + (typeof btoa === 'function' ? btoa(svg) : Buffer.from(svg).toString('base64'));
  }

  CC.env = {
    mode: 'demo', db: db,
    now: function () { return new Date(); },
    uuid: function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); },
    sha256: function (s) { return hashTeks(String(s)) + hashTeks('x' + s); },
    hmac: function (s) { return hashTeks('demo-rahasia:' + s); },
    b64enc: b64e, b64dec: b64d,
    acakAngka: function () { return Math.floor(Math.random() * 1e6); },
    prop: function (k, d) { return props[k] !== undefined ? props[k] : (d === undefined ? '' : d); },
    kunci: function (fn) { return fn(); },
    daftarTahun: function () { var t = {}; Object.keys(TBL).forEach(function (k) { if (k.indexOf('@') > 0) t[k.split('@')[1]] = 1; }); return Object.keys(t).sort(); },
    simpanBerkas: function (o) { var id = 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7); berkas[id] = 'data:' + o.mime + ';base64,' + o.base64; return { fileId: id, url: '' }; },
    ambilBerkas: function (id) { return { mime: berkas[id] ? berkas[id].split(';')[0].slice(5) : 'image/svg+xml', dataUrl: berkas[id] || gambarContoh(id) }; },
    buangBerkas: function (id) { delete berkas[id]; },
    buatLaporan: function () { return { html: true }; },
    statusRahasia: function () { return { FONNTE_TOKEN: { ada: !!rahasia.FONNTE_TOKEN, samaran: rahasia.FONNTE_TOKEN ? rahasia.FONNTE_TOKEN.slice(0, 4) + '••••••' + rahasia.FONNTE_TOKEN.slice(-3) : '' }, SESSION_SECRET: { ada: true, samaran: '(demo)' } }; },
    statusSistem: function () { return { mode: 'Demo (data hanya di browser ini)', spreadsheetMaster: '-', spreadsheetTahun: '-', folder: '-', pemicu: [], antrean: CC.semua('AntrianNotif').filter(function (r) { return r.Status === 'Antri'; }).length }; },
    simpanRahasia: function (d) { var ubah = []; Object.keys(d).forEach(function (k) { if (k !== 'FONNTE_TOKEN') return; var v = String(d[k] || ''); if (!v) return; if (v === '__HAPUS__') delete rahasia[k]; else rahasia[k] = v; ubah.push(k); }); tandai(); return ubah; },
    adaRahasia: function (k) { return !!rahasia[k]; },
    antreanBaru: function () { },
    prosesAntrean: function () { var n = 0; CC.semua('AntrianNotif').forEach(function (r) { if (r.Status === 'Antri') { db.update('AntrianNotif', r.ID, { Status: 'Terkirim', Respon: 'Simulasi demo (tidak benar-benar dikirim)', Dikirim: CC.iso() }); n++; } }); return { diproses: n }; },
    ujiKirim: function (kanal, tujuan) { return { ok: true, pesan: 'Mode demo: pesan uji ' + kanal + ' ke ' + tujuan + ' disimulasikan, tidak benar-benar dikirim.' }; },
    validasiWA: function (nomor) { var h = {}; nomor.forEach(function (n, i) { h[n] = i % 5 === 4 ? 'Tidak Terdaftar' : 'Terdaftar'; }); return h; },
    cabutSesi: function (email) { props['REV_' + email] = String(Date.now()); },
    siapkanTahun: function (t) { Object.keys(CC.SKEMA.tahun).forEach(function (n) { tabel(n + '@' + t); }); tandai(); return { tahun: t, dibuat: true }; }
  };

  /* ---------- isi awal */
  function isiAwal() {
    var tahun = String(new Date().getFullYear());
    var bulanIni = new Date().getMonth() + 1;
    TBL = {};
    var dasar = CC.dataDasar();
    Object.keys(dasar).forEach(function (t) { db.insert(t, dasar[t]); });
    var set = { TAHUN_AKTIF: tahun, RENSTRA_AWAL: String(+tahun - 1), RENSTRA_AKHIR: String(+tahun + 3), KEPALA_DINAS: 'Drs. Yohanis Rumbewas, M.Si', NIP_KEPALA: '19720817 199803 1 004', NOTIF_EMAIL_AKTIF: 'on', APP_URL: root.location ? root.location.origin + root.location.pathname : '' };
    db.insert('Pengaturan', Object.keys(set).map(function (k) { return { Kunci: k, Nilai: set[k] }; }));
    var c = CC.dataContoh(tahun, { pengguna: true, sampaiBulan: Math.max(2, bulanIni - 1) });
    c.Pengguna.forEach(function (u) { u.Salt = CC.env.uuid(); u.Hash_PIN = CC.hashPin('246810', u.Salt); });
    Object.keys(c).forEach(function (t) { db.insert(CC.T(t, tahun), c[t]); });
    Object.keys(CC.SKEMA.tahun).forEach(function (n) { tabel(n + '@' + tahun); });
  }
  function muat() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(KUNCI_SIMPAN);
      if (raw) { var o = JSON.parse(raw); if (o.v === CC.VERSI && o.t) { TBL = o.t; props = o.p || {}; rahasia = o.r || {}; return; } }
    } catch (e) { }
    isiAwal(); tandai();
  }
  muat();

  /* API demo: perilaku sama dengan doPost server (termasuk batch & _sesudah) */
  root.DemoServer = {
    PIN: '246810',
    akun: function () { return CC.semua('Pengguna').map(function (u) { return { email: u.Email, nama: u.Nama, peran: CC.PERAN[u.Peran] }; }); },
    reset: function () { try { root.localStorage.removeItem(KUNCI_SIMPAN); } catch (e) { } isiAwal(); tandai(); },
    doPost: function (req) {
      var t0 = Date.now(), res;
      if (req.action === 'batch') {
        res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) {
          var a = CC.A[c.action]; if (!a || a.tulis || a.mandiri) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } };
          return CC.handle({ action: c.action, token: req.token, payload: c.payload || {} });
        }) };
      } else {
        var p = req.payload || {}, sesudah = p._sesudah; delete p._sesudah;
        res = CC.handle(req);
        if (res.ok && sesudah) {
          var tok = res.tokenBaru || (res.data && res.data.token) || req.token;
          res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis || a.mandiri) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return CC.handle({ action: c[0], token: tok, payload: c[1] || {} }); });
        }
      }
      res.ms = Date.now() - t0; res.v = CC.VERSI + '-demo';
      return JSON.parse(JSON.stringify(res));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
