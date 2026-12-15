/* =====================================================================
 * inti.js — SI-RENLAKU Kaimana · mesin frontend
 * API (POST text/plain, tanpa preflight) · Data SWR + batch + prefetch ·
 * Router instan · Sesi (login 1 panggilan, F5 tanpa menunggu) · Shell ·
 * Modal/Toast · Grafik SVG buatan sendiri · Kompres foto + GPS ·
 * Kotak keluar offline (F-34) · Ekspor Excel/PDF.
 * ===================================================================== */
(function () {
  'use strict';
  var CFG = window.CONFIG || {}, R = window.R = {};
  var MODE = R.MODE = CFG.GAS_API_URL ? 'server' : 'demo';

  /* ---------------------------------------------------------------- util */
  var $ = R.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = R.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = R.esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  R.debounce = debounce;
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  var F = R.F = {
    num: num,
    BULAN: ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
    BLN: ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], ROMAWI: ['', 'I', 'II', 'III', 'IV'],
    ribuan: function (n) { n = Math.round(num(n)); return (n < 0 ? '-' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    rp: function (n) { return 'Rp ' + F.ribuan(n); },
    rpR: function (n) { n = num(n); var a = Math.abs(n); if (a >= 1e12) return 'Rp ' + F.des(n / 1e12, 2) + ' T'; if (a >= 1e9) return 'Rp ' + F.des(n / 1e9, 2) + ' M'; if (a >= 1e6) return 'Rp ' + F.des(n / 1e6, 0) + ' Jt'; return F.rp(n); },
    des: function (n, d) { var p = Math.pow(10, d === undefined ? 1 : d); return String(Math.round(num(n) * p) / p).replace('.', ','); },
    pct: function (n, d) { return n === null || n === undefined || n === '' ? '–' : F.des(n, d === undefined ? 1 : d) + '%'; },
    tgl: function (s) { if (!s) return '–'; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:\s(\d{2}:\d{2}))?/); return m ? (+m[3]) + ' ' + F.BLN[+m[2]] + ' ' + m[1] + (m[4] ? ', ' + m[4] : '') : s; },
    inisial: function (n) { return String(n || '?').replace(/^(Drs?|Ir|Hj?|Dr)\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  };
  R.statusChip = function (s) {
    var k = { 'Draf': 'draf', 'Diajukan': 'diajukan', 'Menunggu Verifikasi': 'menunggu', 'Terverifikasi': 'ok', 'Terkunci': 'kunci', 'Dikembalikan': 'kembali' }[s] || 'draf';
    return '<span class="chip ' + k + '">' + (s === 'Terkunci' ? ikon('gembok', 'kcl') : '') + esc(s || 'Belum diisi') + '</span>';
  };

  /* --------------------------------------------------------- progres & toast */
  var Muat = { n: 0, el: null,
    mulai: function () { this.el = this.el || $('#progres'); if (this.n++ === 0) { this.el.className = 'progres-atas'; void this.el.offsetWidth; this.el.className = 'progres-atas jalan'; } },
    selesai: function () { if (--this.n <= 0) { this.n = 0; this.el.className = 'progres-atas selesai'; } } };
  R.toast = function (pesan, jenis, ms) {
    var w = $('#toast'), t = document.createElement('div');
    t.className = 'toast ' + (jenis || ''); t.innerHTML = ikon(jenis === 'galat' ? 'peringatan' : jenis === 'ok' ? 'cek' : 'info') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t); setTimeout(function () { t.remove(); }, ms || (jenis === 'galat' ? 6000 : 3200));
  };

  /* ---------------------------------------------------------------- API */
  var BACA = {};
  ['auth.boot', 'dash.data', 'plan.pohon', 'renja.list', 'renja.detail', 'real.list', 'spm.list', 'verif.antrean', 'lap.data', 'lap.ringkas', 'lap.tabel', 'kal.list', 'kamus.list', 'set.data', 'audit.list', 'notif.data', 'notif.uji', 'bukti.list', 'bukti.ambil', 'notif.kuras']
    .forEach(function (a) { BACA[a] = 1; });
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  R.ApiError = ApiError;
  var API = R.API = {
    token: '', lastMs: 0, versi: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms; if (res.v) self.versi = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && action !== 'auth.login') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
      if (MODE === 'demo') return jeda(70 + Math.random() * 70).then(function () { return window.DemoServer.doPost(JSON.parse(JSON.stringify(req))); });
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          Jaringan.set(true);
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          Jaringan.set(false);
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (l) { if (MODE !== 'server') return; try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
  };
  var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

  /* ----------------------------------------------- lapisan data (SWR + batch) */
  var Data = R.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, segarServer) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pk = segarServer ? Object.assign({ _fresh: true }, p) : p;
      var pr = this._antre(a, pk, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      this.simpanSesi();
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid()); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('bukti.ambil') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  var Q = R.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  var T = R.T = function (a, p, o) { return API.panggil(a, p, o); };

  /* ---------------------------------------------------------- jaringan/offline */
  var Jaringan = R.Jaringan = { online: true,
    set: function (v) { if (this.online === v) return; this.online = v; Outbox.pita(); if (v) Outbox.kirim(); } };
  window.addEventListener('online', function () { Jaringan.set(true); });
  window.addEventListener('offline', function () { Jaringan.set(false); });

  /* Kotak keluar: draf realisasi yang gagal terkirim karena jaringan (F-34) */
  var Outbox = R.Outbox = {
    k: function () { return 'renlaku_outbox_' + Sesi.uid(); },
    semua: function () { try { return JSON.parse(localStorage.getItem(this.k()) || '[]'); } catch (e) { return []; } },
    simpan: function (arr) { try { localStorage.setItem(this.k(), JSON.stringify(arr)); } catch (e) { } this.pita(); },
    tambah: function (aksi, payload, label) {
      var arr = this.semua().filter(function (x) { return !(x.aksi === aksi && x.kunci === (payload.idSub || payload.idIndikator || payload.id) + '|' + payload.bulan); });
      arr.push({ aksi: aksi, payload: payload, label: label, kunci: (payload.idSub || payload.idIndikator || payload.id) + '|' + payload.bulan, waktu: Date.now() });
      this.simpan(arr);
    },
    pita: function () {
      var el = $('#pitaOffline'); if (!el || !Sesi.me) return;
      var n = this.semua().length;
      if (!Jaringan.online || n) {
        el.hidden = false;
        el.innerHTML = ikon(Jaringan.online ? 'jam' : 'offline') + '<span>' + (Jaringan.online ? '' : 'Koneksi terputus. ') + (n ? n + ' draf tersimpan di perangkat ini dan akan dikirim otomatis saat koneksi pulih.' : 'Data tersimpan sebelumnya tetap dapat dilihat.') + '</span>' + (n && Jaringan.online ? '<button class="btn kcl" id="tblKirimOutbox">Kirim sekarang</button>' : '');
        var b = $('#tblKirimOutbox'); if (b) b.onclick = function () { Outbox.kirim(true); };
      } else el.hidden = true;
    },
    sedang: false,
    kirim: function (tampil) {
      var self = this, arr = this.semua(); if (!arr.length || this.sedang) return;
      this.sedang = true; var sisa = [], ok = 0;
      arr.reduce(function (p, x) {
        return p.then(function () { return T(x.aksi, x.payload, { diam: true }).then(function () { ok++; }, function (er) { if (er.code === 'JARINGAN') sisa.push(x); else R.toast('Draf "' + x.label + '" ditolak server: ' + er.message, 'galat', 9000); }); });
      }, Promise.resolve()).then(function () {
        self.sedang = false; self.simpan(sisa);
        if (ok) { R.toast(ok + ' draf offline berhasil dikirim.', 'ok'); Router.muatUlang(); }
        else if (tampil && sisa.length) R.toast('Masih belum terhubung ke server.', 'galat');
      });
    }
  };

  /* ---------------------------------------------------------------- sesi */
  var Sesi = R.Sesi = {
    me: null, boot: null,
    uid: function () { return Sesi.me ? Sesi.me.email : 'anon'; },
    simpanToken: function (t) { try { localStorage.setItem('renlaku_token', t); } catch (e) { } },
    simpan: function (token, me) { API.token = token; this.me = me; try { localStorage.setItem('renlaku_token', token); localStorage.setItem('renlaku_me', JSON.stringify(me)); } catch (e) { } },
    pulihkan: function () { try { var t = localStorage.getItem('renlaku_token'), m = JSON.parse(localStorage.getItem('renlaku_me') || 'null'); if (t && m) { API.token = t; this.me = m; return true; } } catch (e) { } return false; },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid()) || 'null'); } catch (e) { return null; } },
    terapkanBoot: function (b) { this.boot = b; this.me = b.me; R.boot = b; try { sessionStorage.setItem('boot_' + this.uid(), JSON.stringify(b)); localStorage.setItem('renlaku_me', JSON.stringify(b.me)); } catch (e) { } },
    hapus: function () {
      Data.hapusSemua();
      try { sessionStorage.removeItem('boot_' + this.uid()); localStorage.removeItem('renlaku_token'); localStorage.removeItem('renlaku_me'); } catch (e) { }
      API.token = ''; this.me = null; this.boot = null; R.HST = {};
    },
    berakhir: function (pesan) { if (!this.me) return; this.hapus(); Shell.keLogin(); R.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'galat'); },
    masuk: function (email, pin) {
      Data.hapusSemua();
      var tujuan = 'dashboard', h = Router.halaman[tujuan];
      var muat = h && h.muat ? h.muat({}) : [];
      return T('auth.login', { email: email, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        (res.sesudah || []).forEach(function (r, i) { var q = [['auth.boot', {}]].concat(muat)[i]; if (r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
        var boot = res.sesudah && res.sesudah[0];
        if (!boot || !boot.ok) return T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
        Sesi.terapkanBoot(boot.data); return boot.data;
      });
    },
    keluar: function () { this.hapus(); Shell.keLogin(); }
  };
  R.HST = {};
  R.segarkanBoot = function () { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Shell.gambarNotif(); }).catch(function () { }); };

  /* ---------------------------------------------------------------- router */
  var Router = R.Router = {
    halaman: {}, seq: 0, aktif: null, tSkel: null,
    daftar: function (id, def) { this.halaman[id] = def; },
    parse: function () {
      var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), q = {};
      (bag[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      return { id: bag[0] || 'dashboard', q: q };
    },
    ke: function (id, q) { var s = Object.keys(q || {}).filter(function (k) { return q[k] !== '' && q[k] !== undefined && q[k] !== null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&'); var h = '#/' + id + (s ? '?' + s : ''); if (location.hash === h) this.tampilkan(); else location.hash = h; },
    bolehBuka: function (id) { return !!(Sesi.boot && Sesi.boot.menu.some(function (m) { return m.id === id; })); },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      if (!Sesi.me || !Sesi.boot) return;
      var r = this.parse(), def = this.halaman[r.id];
      if (!def || !this.bolehBuka(r.id)) { if (r.id !== 'dashboard') { R.toast('Menu tidak tersedia untuk peran Anda.', 'galat'); location.hash = '#/dashboard'; } return; }
      var seq = ++this.seq, self = this, wadah = $('#isi'), lama = wadah.firstElementChild;
      this.aktif = r.id; Shell.tandaiMenu(r.id); Shell.tutupLaci();
      document.title = def.judul + ' · SI-RENLAKU Kaimana';
      var el = document.createElement('div'); el.className = 'isi-hal';
      var nanti = [], lepas = [];
      var ctx = { el: el, q: r.q, id: r.id, seq: seq, diam: !!opsi.diam,
        basi: function () { return seq !== self.seq; },
        nanti: function (fn) { nanti.push(fn); },
        on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
        lepas: function (fn) { lepas.push(fn); } };
      clearTimeout(this.tSkel);
      if (!opsi.diam && !opsi.redup) this.tSkel = setTimeout(function () { if (seq === self.seq) wadah.innerHTML = '<div class="isi-hal"><div class="skeleton" style="height:42px;width:40%;margin-bottom:16px"></div><div class="grid g4 mb"><div class="skeleton" style="height:96px"></div><div class="skeleton" style="height:96px"></div><div class="skeleton" style="height:96px"></div><div class="skeleton" style="height:96px"></div></div><div class="skeleton" style="height:320px"></div></div>'; }, 90);
      if (opsi.redup && lama) lama.classList.add('redup');
      var gulir = opsi.diam || opsi.redup ? window.scrollY : 0;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        if (ctx.basi()) return;
        clearTimeout(self.tSkel);
        if (self._lepas) self._lepas.forEach(function (f) { try { f(); } catch (e) { } });
        self._lepas = lepas;
        wadah.innerHTML = ''; wadah.appendChild(el);
        if (opsi.diam || opsi.redup) el.style.animation = 'none';
        window.scrollTo(0, gulir);
        nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      }).catch(function (er) {
        if (ctx.basi()) return; clearTimeout(self.tSkel);
        wadah.innerHTML = '<div class="isi-hal"><div class="kartu kosong">' + ikon('peringatan') + '<b>Gagal memuat halaman</b><p>' + esc(er.message || er) + '</p><button class="btn utama" onclick="R.Router.muatUlang(true)">' + ikon('segar') + ' Coba lagi</button></div></div>';
        if (er.code !== 'AUTH_REQUIRED') console.error(er);
      });
    },
    segarkanDiam: debounce(function () { Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function (paksa) { if (paksa) Object.keys(Data.c).forEach(function (k) { Data.c[k].tulis = true; }); this.tampilkan({ redup: true }); }
  };
  window.addEventListener('hashchange', function () { Router.tampilkan(); });

  /* ---------------------------------------------------------------- modal */
  R.modal = function (o) {
    var lat = document.createElement('div'); lat.className = 'modal-latar';
    lat.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true"><header><h3></h3><button class="ikon-btn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></header><div class="badan"></div>' + (o.kaki === false ? '' : '<footer></footer>') + '</div>';
    $('h3', lat).textContent = o.judul || '';
    var badan = $('.badan', lat); if (typeof o.isi === 'string') badan.innerHTML = o.isi; else if (o.isi) badan.appendChild(o.isi);
    var kaki = $('footer', lat);
    (o.tombol || [{ teks: 'Tutup', tutup: true }]).forEach(function (b) {
      var t = document.createElement('button'); t.type = 'button'; t.className = 'btn ' + (b.kelas || ''); t.innerHTML = (b.ikon ? ikon(b.ikon) : '') + esc(b.teks);
      t.onclick = function () { if (b.tutup) return tutup(); if (b.klik) { var r = b.klik(t, m); if (r && r.then) { t.classList.add('sibuk'); r.then(function (x) { t.classList.remove('sibuk'); if (x !== false) tutup(); }, function (er) { t.classList.remove('sibuk'); if (er) R.tampilGalat(er, lat); }); } else if (r !== false) tutup(); } };
      kaki.appendChild(t);
    });
    var tutup = function () { lat.remove(); document.removeEventListener('keydown', escKey); if (o.saatTutup) o.saatTutup(); };
    var escKey = function (e) { if (e.key === 'Escape') tutup(); };
    lat.addEventListener('click', function (e) { if (e.target === lat || e.target.closest('[data-tutup]')) tutup(); });
    document.addEventListener('keydown', escKey);
    document.body.appendChild(lat);
    var f = $('input:not([type=hidden]):not([readonly]),select,textarea', badan); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 30);
    var m = { el: lat, badan: badan, tutup: tutup }; return m;
  };
  R.konfirmasi = function (judul, pesan, teksYa, bahaya) {
    return new Promise(function (ok) {
      R.modal({ judul: judul, isi: '<p style="margin:0">' + esc(pesan) + '</p>', tanpaFokus: true, saatTutup: function () { ok(false); },
        tombol: [{ teks: 'Batal', tutup: true }, { teks: teksYa || 'Ya', kelas: bahaya ? 'bahaya isi' : 'utama', klik: function () { ok(true); } }] });
    });
  };
  /* tampilkan galat validasi per kolom (fields) + toast */
  R.tampilGalat = function (er, wadah) {
    if (wadah) { $$('.field.salah', wadah).forEach(function (f) { f.classList.remove('salah'); var g = $('.galat', f); if (g) g.remove(); }); }
    if (er && er.fields && wadah) Object.keys(er.fields).forEach(function (k) {
      var inp = $('[name="' + k + '"]', wadah); if (!inp) return; var f = inp.closest('.field'); if (!f) return;
      f.classList.add('salah'); var g = document.createElement('span'); g.className = 'galat'; g.textContent = er.fields[k]; f.appendChild(g);
    });
    R.toast((er && er.message) || String(er), 'galat');
  };
  R.formData = function (el) { var o = {}; $$('[name]', el).forEach(function (i) { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value; }); return o; };
  R.opsi = function (daftar, pilih, kosong) {
    return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + daftar.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(pilih) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');
  };
  R.pilSelect = function (nama, daftar, pilih, utama, label) { return '<label class="pil-select ' + (utama ? 'utama' : '') + '"><span class="sr">' + esc(label || nama) + '</span><select data-f="' + nama + '">' + R.opsi(daftar, pilih) + '</select>' + ikon('bawah') + '</label>'; };

  /* ---------------------------------------------------------------- grafik SVG */
  var G = R.grafik = {};
  var tip = null;
  function tampilTip(e, html) { if (!tip) { tip = document.createElement('div'); tip.className = 'tip-grafik'; document.body.appendChild(tip); } tip.innerHTML = html; tip.hidden = false; var x = e.clientX + 12, y = e.clientY - 34; if (x + tip.offsetWidth > innerWidth - 8) x = e.clientX - tip.offsetWidth - 12; tip.style.left = x + 'px'; tip.style.top = Math.max(8, y) + 'px'; }
  function sembunyiTip() { if (tip) tip.hidden = true; }
  document.addEventListener('pointermove', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) tampilTip(e, t.getAttribute('data-tip')); else sembunyiTip(); }, { passive: true });
  /* donat/pie dua+ irisan dengan label persen di dalam irisan */
  G.pie = function (data, o) {
    o = o || {}; var r = o.r || 64, ir = o.donat ? r * .58 : 0, tot = data.reduce(function (a, d) { return a + Math.max(0, d.v); }, 0) || 1, a0 = -Math.PI / 2, s = '';
    var sz = r * 2 + 8, c = sz / 2;
    data.forEach(function (d) {
      var f = Math.max(0, d.v) / tot, a1 = a0 + f * Math.PI * 2, besar = f > .5 ? 1 : 0;
      if (f >= .9999) s += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="' + d.w + '" data-tip="' + esc(d.l + ': ' + F.ribuan(d.v)) + '"/>';
      else if (f > 0) {
        var x0 = c + r * Math.cos(a0), y0 = c + r * Math.sin(a0), x1 = c + r * Math.cos(a1), y1 = c + r * Math.sin(a1);
        s += '<path d="M' + c + ' ' + c + 'L' + x0 + ' ' + y0 + 'A' + r + ' ' + r + ' 0 ' + besar + ' 1 ' + x1 + ' ' + y1 + 'Z" fill="' + d.w + '" stroke="var(--card)" stroke-width="2" data-tip="' + esc(d.l + ': ' + F.ribuan(d.v) + ' (' + F.pct(f * 100) + ')') + '"/>';
      }
      if (f > .06 && !ir) { var am = (a0 + a1) / 2; s += '<text x="' + (c + r * .6 * Math.cos(am)) + '" y="' + (c + r * .6 * Math.sin(am) + 4) + '" text-anchor="middle" style="fill:' + (d.teks || '#fff') + ';font-weight:600;font-size:12px">' + Math.round(f * 100) + '%</text>'; }
      a0 = a1;
    });
    if (ir) s += '<circle cx="' + c + '" cy="' + c + '" r="' + ir + '" fill="var(--card)"/><text x="' + c + '" y="' + (c + 5) + '" text-anchor="middle" style="fill:var(--text);font-weight:600;font-size:14px">' + esc(o.tengah || '') + '</text>';
    var leg = '<div class="legenda">' + data.map(function (d) { return '<span><i style="background:' + d.w + '"></i>' + esc(d.lg || d.l) + '</span>'; }).join('') + '</div>';
    return '<div class="pie-wrap"><svg class="grafik" width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" style="width:' + sz + 'px" role="img" aria-label="' + esc(o.label || 'Grafik pie') + '">' + s + '</svg>' + leg + '</div>';
  };
  G.cincin = function (persen, o) {
    o = o || {}; var sz = o.sz || 46, w = o.w || 5, r = (sz - w) / 2, kel = 2 * Math.PI * r, p = Math.max(0, Math.min(100, num(persen)));
    var warna = o.warna || (p >= 80 ? 'var(--sidebar)' : p >= 50 ? 'var(--primary)' : 'var(--text-muted)');
    return '<span class="cincin" style="width:' + sz + 'px;height:' + sz + 'px"><svg width="' + sz + '" height="' + sz + '"><circle cx="' + sz / 2 + '" cy="' + sz / 2 + '" r="' + r + '" fill="none" stroke="var(--primary-soft)" stroke-opacity=".5" stroke-width="' + w + '"/><circle cx="' + sz / 2 + '" cy="' + sz / 2 + '" r="' + r + '" fill="none" stroke="' + warna + '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="' + (kel * p / 100) + ' ' + kel + '" transform="rotate(-90 ' + sz / 2 + ' ' + sz / 2 + ')"/></svg><b style="font-size:' + (o.fs || Math.round(sz / 4.2)) + 'px">' + Math.round(p) + '%</b></span>';
  };
  /* daftar bar horizontal (label kiri, nilai di ujung) */
  G.hbar = function (rows, o) {
    o = o || {}; var maks = o.maks || Math.max.apply(null, rows.map(function (r) { return num(r.v); }).concat([1]));
    if (!rows.length) return '<p class="kosong">Belum ada data.</p>';
    return '<div class="hbar">' + rows.map(function (r) {
      var w = Math.max(2, num(r.v) / maks * 100);
      return (r.id && o.klik ? '<button class="nm" data-hbar="' + esc(r.id) + '" title="' + esc(r.l) + '">' : '<span class="nm" title="' + esc(r.l) + '">') + esc(r.l) + (r.id && o.klik ? '</button>' : '</span>') +
        '<div class="bar ' + (r.kelas || o.kelas || '') + '" data-tip="' + esc(r.l + ': ' + (r.t || r.v)) + '"><i style="width:' + Math.min(100, w) + '%' + (r.warna ? ';background:' + r.warna : '') + '"></i></div><span class="v">' + esc(r.t || r.v) + '</span>';
    }).join('') + '</div>';
  };
  /* grafik area/garis multi-seri dengan penanda tertinggi/terendah */
  G.area = function (seri, label, o) {
    o = o || {}; var W = o.w || 640, H = o.h || 240, pl = 38, pr = 14, pt = 30, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
    var maks = o.maks || Math.max(100, Math.max.apply(null, [].concat.apply([], seri.map(function (s) { return s.data.filter(function (v) { return v !== null; }); })).concat([1])));
    var n = label.length, x = function (i) { return pl + (n === 1 ? iw / 2 : i * iw / (n - 1)); }, y = function (v) { return pt + ih - (num(v) / maks) * ih; };
    var s = '';
    for (var g = 0; g <= 4; g++) { var gy = pt + ih * g / 4; s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--border)" stroke-dasharray="4 4"/><text x="' + (pl - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + Math.round(maks * (4 - g) / 4) + (o.satuan || '%') + '</text>'; }
    label.forEach(function (l, i) { if (n > 8 && i % 2 && W < 500) return; s += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    var halus = function (pts) { if (pts.length < 2) return pts.length ? 'M' + pts[0][0] + ' ' + pts[0][1] : ''; var d = 'M' + pts[0][0] + ' ' + pts[0][1]; for (var i = 1; i < pts.length; i++) { var p0 = pts[i - 1], p1 = pts[i], cx = (p0[0] + p1[0]) / 2; d += ' C' + cx + ' ' + p0[1] + ' ' + cx + ' ' + p1[1] + ' ' + p1[0] + ' ' + p1[1]; } return d; };
    var id = 'g' + Math.random().toString(36).slice(2, 7);
    seri.forEach(function (sr, k) {
      var pts = []; sr.data.forEach(function (v, i) { if (v !== null && v !== undefined) pts.push([x(i), y(v), v, i]); });
      if (!pts.length) return;
      var d = halus(pts);
      if (o.area !== false) s += '<defs><linearGradient id="' + id + k + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + sr.w + '" stop-opacity=".28"/><stop offset="1" stop-color="' + sr.w + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + ' L' + pts[pts.length - 1][0] + ' ' + (pt + ih) + ' L' + pts[0][0] + ' ' + (pt + ih) + 'Z" fill="url(#' + id + k + ')"/>';
      s += '<path d="' + d + '" fill="none" stroke="' + sr.w + '" stroke-width="2.5" stroke-linecap="round"/>';
      pts.forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (o.titik ? 4 : 9) + '" fill="' + (o.titik ? 'var(--card)' : 'transparent') + '" stroke="' + (o.titik ? sr.w : 'none') + '" stroke-width="2" data-tip="' + esc(sr.l + ' · ' + label[p[3]] + ': ' + F.des(p[2]) + (o.satuan || '%')) + '"/>'; });
      if (sr.tandai) {
        var hi = pts.reduce(function (a, b) { return b[2] > a[2] ? b : a; }), lo = pts.reduce(function (a, b) { return b[2] < a[2] ? b : a; });
        [[hi, sr.tandai[0], sr.tandaiW || sr.w, k > 0]].concat(sr.tandai[1] && lo !== hi ? [[lo, sr.tandai[1], 'var(--text-muted)', false]] : []).forEach(function (m) {
          var tw = m[1].length * 6.4 + 14, tx = Math.min(Math.max(m[0][0] - tw / 2, pl), W - pr - tw), ty = m[3] ? Math.min(pt + ih - 20, m[0][1] + 9) : Math.max(2, m[0][1] - 26);
          s += '<circle cx="' + m[0][0] + '" cy="' + m[0][1] + '" r="4.5" fill="var(--card)" stroke="' + m[2] + '" stroke-width="2.5"/><rect x="' + tx + '" y="' + ty + '" width="' + tw + '" height="18" rx="4" fill="' + m[2] + '"/><text x="' + (tx + tw / 2) + '" y="' + (ty + 12.5) + '" text-anchor="middle" style="fill:#fff;font-size:10.5px;font-weight:600">' + esc(m[1]) + '</text>';
        });
      }
    });
    return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="height:' + H + 'px" role="img" aria-label="' + esc(o.label || 'Grafik') + '">' + s + '</svg>';
  };

  /* ---------------------------------------------------------- foto & lokasi */
  R.foto = {
    kompres: function (file) {
      return new Promise(function (ok, gagal) {
        if (!/^image\/(jpeg|png|webp|heic|heif)/.test(file.type)) {
          var fr = new FileReader(); fr.onload = function () { ok({ base64: String(fr.result).split(',')[1], mime: file.type || 'application/octet-stream', nama: file.name, dataUrl: '', ukuran: file.size }); }; fr.onerror = gagal; fr.readAsDataURL(file); return;
        }
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var maks = 1600, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, maks / Math.max(w, h));
          var cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
          var du = cv.toDataURL('image/jpeg', .7);
          ok({ base64: du.split(',')[1], mime: 'image/jpeg', nama: file.name.replace(/\.\w+$/, '') + '.jpg', dataUrl: du, ukuran: Math.round(du.length * .75) });
        };
        img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak dapat dibaca.')); };
        img.src = url;
      });
    },
    lokasi: function () {
      return new Promise(function (ok) {
        if (!navigator.geolocation) return ok(null);
        var selesai = false, t = setTimeout(function () { if (!selesai) { selesai = true; ok(null); } }, 7000);
        navigator.geolocation.getCurrentPosition(function (p) { if (selesai) return; selesai = true; clearTimeout(t); ok({ lat: Math.round(p.coords.latitude * 1e6) / 1e6, lng: Math.round(p.coords.longitude * 1e6) / 1e6 }); },
          function () { if (selesai) return; selesai = true; clearTimeout(t); ok(null); }, { enableHighAccuracy: true, timeout: 6500, maximumAge: 60000 });
      });
    }
  };

  /* ---------------------------------------------------------- ekspor */
  R.ekspor = {
    excel: function (nama, judul, kolom, baris) {
      var h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Data</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body>' +
        '<table border="1"><tr><th colspan="' + kolom.length + '" style="font-size:14px;text-align:left">' + esc(judul) + '</th></tr><tr>' + kolom.map(function (k) { return '<th style="background:#3E6E7E;color:#fff">' + esc(k) + '</th>'; }).join('') + '</tr>' +
        baris.map(function (b) { return '<tr>' + b.map(function (v) { return typeof v === 'number' ? '<td style="mso-number-format:\'#,##0.##\'">' + v + '</td>' : '<td style="mso-number-format:\'@\'">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
      R.ekspor.unduh(nama + '.xls', new Blob(['﻿' + h], { type: 'application/vnd.ms-excel' }));
    },
    unduh: function (nama, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
    /* PDF: dokumen bersih di jendela cetak (pengguna memilih "Simpan sebagai PDF") */
    pdf: function (judul, htmlIsi, lanskap) {
      var b = R.boot && R.boot.set ? R.boot.set : {};
      var doc = '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>@page{size:A4 ' + (lanskap ? 'landscape' : 'portrait') + ';margin:14mm}body{font-family:Arial,sans-serif;color:#1F3D48;font-size:11px}.kop{text-align:center;border-bottom:3px double #2D5E6E;padding-bottom:6px;margin-bottom:10px}.kop b{display:block;font-size:13px}.kop .d{font-size:15px;color:#2D5E6E}h1{font-size:14px;text-align:center;color:#2D5E6E;margin:6px 0}h3{font-size:12px;color:#2D5E6E;margin:14px 0 4px}table{width:100%;border-collapse:collapse;margin:4px 0 10px}th{background:#3E6E7E;color:#fff;padding:4px 5px;text-align:left;font-size:10px}td{border:1px solid #B9D0DA;padding:3px 5px;font-size:10px}td.n{text-align:right}p{text-align:justify;line-height:1.5}.ttd{margin-top:28px;margin-left:58%;line-height:1.5}</style></head><body>' +
        '<div class="kop"><b>' + esc(String(b.NAMA_PEMDA || 'Pemerintah Kabupaten Kaimana').toUpperCase()) + '</b><b class="d">' + esc(String(b.NAMA_DINAS || '').toUpperCase()) + '</b><span>' + esc(b.ALAMAT_DINAS || '') + '</span></div>' + htmlIsi +
        '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>';
      var w = window.open('', '_blank');
      if (!w) { R.toast('Izinkan pop-up untuk mengunduh PDF.', 'galat'); return; }
      w.document.open(); w.document.write(doc); w.document.close();
    },
    tabelHtml: function (kolom, baris) { return '<table><thead><tr>' + kolom.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (b) { return '<tr>' + b.map(function (v) { return '<td' + (typeof v === 'number' ? ' class="n"' : '') + '>' + esc(typeof v === 'number' ? (Math.abs(v) >= 1000 || v === Math.round(v) ? F.ribuan(v) : F.des(v, 2)) : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
  };

  /* ---------------------------------------------------------------- shell */
  var Shell = R.Shell = {
    gambar: function () {
      var b = Sesi.boot, me = b.me;
      $('#sbAvatar').textContent = F.inisial(me.nama); $('#sbNama').textContent = me.nama; $('#sbEmail').textContent = me.nip ? 'NIP. ' + me.nip : me.email; $('#sbPeran').textContent = b.peranLabel;
      $('#sbVersi').textContent = 'SI-RENLAKU v' + b.versi + (MODE === 'demo' ? ' · demo' : '');
      this.gambarMenu(); this.gambarNotif();
      var jam = new Date().getHours(), salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 19 ? 'Selamat sore' : 'Selamat malam';
      $('#tbJudul').textContent = 'Selamat Datang, ' + String(me.nama).split(/[\s,]+/).filter(function (w) { return !/^(Drs?|Ir|Hj?|Dr)\.?$/i.test(w); })[0] + '!';
      $('#tbSub').textContent = 'SI-RENLAKU Kaimana · ' + (b.set.SINGKATAN_DINAS || 'DPPKP Kabupaten Kaimana') + ' · Tahun Anggaran ' + b.tahun + ' · ' + salam;
      var pd = $('#pitaDemo');
      if (MODE === 'demo') { pd.hidden = false; pd.innerHTML = ikon('info') + '<span><b>Mode demo</b> — data contoh tersimpan di browser ini saja. Isi <code>js/config.js</code> dengan URL /exec untuk memakai server.</span><button class="btn kcl" id="tblResetDemo">Atur ulang data demo</button>'; $('#tblResetDemo').onclick = function () { R.konfirmasi('Atur ulang data demo?', 'Semua perubahan di mode demo akan dihapus dan diganti data contoh awal.', 'Atur ulang', true).then(function (y) { if (y) { window.DemoServer.reset(); Sesi.keluar(); } }); }; }
      $('#layarLogin').hidden = true; $('#layarApp').hidden = false;
      Outbox.pita();
    },
    gambarMenu: function () {
      var b = Sesi.boot;
      $('#nav').innerHTML = b.menu.map(function (m) { var n = b.badge[m.id]; return '<a href="#/' + m.id + '" data-menu="' + m.id + '" title="' + esc(m.label) + '">' + ikon(m.ikon) + '<span class="lbl-menu">' + esc(m.label) + '</span>' + (n ? '<span class="lencana">' + n + '</span>' : '') + '</a>'; }).join('');
      if (Router.aktif) this.tandaiMenu(Router.aktif);
    },
    tandaiMenu: function (id) { $$('#nav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === id); if (a.getAttribute('data-menu') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); },
    gambarNotif: function () {
      var n = (Sesi.boot.notif || []).length, el = $('#notifJml'); el.hidden = !n; el.textContent = n > 9 ? '9+' : n;
    },
    bukaNotif: function () {
      var p = $('#panelNotif'); if (!p.hidden) { p.hidden = true; return; }
      var list = Sesi.boot.notif || [];
      p.innerHTML = '<h3>Notifikasi</h3>' + (list.length ? list.map(function (x, i) { return '<button data-i="' + i + '" class="' + (x.tingkat || '') + '">' + ikon(x.ikon === 'kembali' ? 'kembali' : x.ikon === 'kalender' ? 'kalender' : x.ikon === 'catatan' ? 'catatan' : 'verif') + '<span>' + esc(x.teks) + '</span></button>'; }).join('') : '<p class="kosong kecil">Tidak ada notifikasi baru.</p>');
      p.hidden = false;
      $$('button[data-i]', p).forEach(function (b) { b.onclick = function () { p.hidden = true; Router.ke(list[+b.getAttribute('data-i')].ke); }; });
    },
    keLogin: function () { $('#layarApp').hidden = true; $('#layarLogin').hidden = false; $('#boot').hidden = true; $('#isi').innerHTML = ''; Login.siapkan(); },
    tutupLaci: function () { $('#sidebar').classList.remove('buka'); $('#lapis').hidden = true; },
    pasang: function () {
      $('#tblMenu').onclick = function () { $('#sidebar').classList.add('buka'); $('#lapis').hidden = false; };
      $('#lapis').onclick = Shell.tutupLaci;
      $('#tblKeluar').onclick = function () { R.konfirmasi('Keluar dari aplikasi?', 'Draf offline yang belum terkirim tetap tersimpan di perangkat ini.', 'Keluar').then(function (y) { if (y) Sesi.keluar(); }); };
      $('#tblTema').onclick = function () { var g = document.documentElement.getAttribute('data-tema') === 'gelap'; if (g) document.documentElement.removeAttribute('data-tema'); else document.documentElement.setAttribute('data-tema', 'gelap'); try { localStorage.setItem('renlaku_tema', g ? 'terang' : 'gelap'); } catch (e) { } };
      $('#tblNotif').onclick = function (e) { e.stopPropagation(); Shell.bukaNotif(); };
      document.addEventListener('click', function (e) { var p = $('#panelNotif'); if (!p.hidden && !p.contains(e.target)) p.hidden = true; var c = $('#cari'); if (!c.contains(e.target)) { $('#hasilCari').hidden = true; c.classList.remove('buka'); } });
      $('#tblProfil').onclick = Shell.akun;
      /* pencarian global atas pohon kinerja (dari paket boot, tanpa panggilan server) */
      var inp = $('#inCari'), hasil = $('#hasilCari');
      $('#tblCari').onclick = function () { $('#cari').classList.add('buka'); inp.focus(); };
      inp.addEventListener('input', debounce(function () {
        var q = inp.value.trim().toLowerCase(); if (q.length < 2) { hasil.hidden = true; return; }
        var r = (Sesi.boot.cari || []).filter(function (x) { return (x.k + ' ' + x.u).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
        hasil.innerHTML = r.length ? r.map(function (x) { return '<button data-id="' + esc(x.id) + '" data-l="' + esc(x.l) + '">' + esc(x.u) + '<small>' + esc(x.l + ' · ' + x.k) + '</small></button>'; }).join('') : '<p class="kosong kecil">Tidak ditemukan.</p>';
        hasil.hidden = false;
        $$('button', hasil).forEach(function (b) { b.onclick = function () { hasil.hidden = true; inp.value = ''; $('#cari').classList.remove('buka'); var id = b.getAttribute('data-id'); if (b.getAttribute('data-l') === 'Subkegiatan' && Router.bolehBuka('realisasi')) Router.ke('realisasi', { sub: id }); else Router.ke('perencanaan', { simpul: id }); }; });
      }, 120));
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = $('button', hasil); if (b) b.click(); } if (e.key === 'Escape') { hasil.hidden = true; inp.blur(); } });
      /* prefetch per niat: kursor/jari mendekati menu */
      var niat = {};
      ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
        document.addEventListener(ev, function (e) {
          var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
          var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Router.halaman[id];
          if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
          niat[id] = Date.now(); Data.prefetch(d.muat(R.HST[id] || {}), true);
        }, { passive: true });
      });
      /* polling adaptif: hanya saat tab terlihat */
      var aktif = Date.now(); ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { aktif = Date.now(); }, { passive: true }); });
      var cek = function () {
        if (document.visibilityState === 'visible' && Sesi.me && Jaringan.online) {
          Q('auth.boot', {}, { ttl: 50000 }).then(function (b) { if (b && hashData(b) !== hashData(Sesi.boot)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Shell.gambarNotif(); } }).catch(function () { });
        }
        setTimeout(cek, Date.now() - aktif > 120000 ? 180000 : 60000);
      };
      setTimeout(cek, 60000);
    },
    akun: function () {
      var me = Sesi.me;
      var m = R.modal({ judul: 'Akun Saya', isi: '<div class="baris"><span class="avatar" style="width:52px;height:52px;font-size:18px">' + esc(F.inisial(me.nama)) + '</span><div><b>' + esc(me.nama) + '</b><div class="kecil muted">' + esc(me.email) + (me.nip ? ' · NIP ' + esc(me.nip) : '') + '</div><div class="kecil">' + esc(Sesi.boot.peranLabel) + ' · ' + esc(me.jabatan || '') + '</div></div></div>' +
        '<form id="fPin" class="grid g3" autocomplete="off"><div class="field"><label>PIN lama</label><input name="pinLama" type="password" inputmode="numeric" maxlength="6"></div><div class="field"><label>PIN baru</label><input name="pinBaru" type="password" inputmode="numeric" maxlength="6"></div><div class="field"><label>Ulangi PIN baru</label><input name="pinUlang" type="password" inputmode="numeric" maxlength="6"></div></form>' +
        '<p class="kecil muted" style="margin:0">Login terakhir: ' + esc(F.tgl(me.login)) + ' · Versi server: ' + esc(API.versi || '-') + ' · Respons terakhir ' + API.lastMs + ' ms</p>',
        tombol: [{ teks: 'Keluar', kelas: 'bahaya', ikon: 'keluar', klik: function () { Sesi.keluar(); } }, { teks: 'Ganti PIN', kelas: 'utama', ikon: 'kunci', klik: function () {
          var d = R.formData($('#fPin', m.el));
          if (d.pinBaru !== d.pinUlang) return Promise.reject(new ApiError('VALIDATION', 'PIN baru tidak sama.', { pinUlang: 'Tidak sama' }));
          return T('auth.gantiPin', d).then(function (r) { R.toast(r.pesan, 'ok'); });
        } }] });
    }
  };

  /* ---------------------------------------------------------------- login */
  var Login = {
    siap: false,
    siapkan: function () {
      $('#lgTahun').textContent = new Date().getFullYear();
      var kotak = $('#lgPin'); if (!this.siap) {
        kotak.innerHTML = [0, 1, 2, 3, 4, 5].map(function (i) { return '<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="' + (i ? 'off' : 'current-password') + '">'; }).join('');
        var ins = $$('input', kotak);
        ins.forEach(function (inp, i) {
          inp.addEventListener('input', function () { var v = inp.value.replace(/\D/g, ''); if (v.length > 1) { Login.isiPin(v); return; } inp.value = v; if (v && i < 5) ins[i + 1].focus(); if (Login.pin().length === 6) $('#formLogin').requestSubmit(); });
          inp.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].focus(); ins[i - 1].value = ''; } });
          inp.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, ''); if (t) { e.preventDefault(); Login.isiPin(t); } });
        });
        $('#lgLihat').onclick = function () { var t = ins[0].type === 'password' ? 'text' : 'password'; ins.forEach(function (x) { x.type = t; }); this.innerHTML = ikon('mata') + (t === 'text' ? ' Sembunyikan' : ' Tampilkan'); };
        $('#formLogin').addEventListener('submit', function (e) {
          e.preventDefault(); var email = $('#lgEmail').value.trim(), pin = Login.pin(), g = $('#lgGalat');
          if (!email || pin.length !== 6) { g.textContent = 'Isi email kedinasan dan PIN 6 digit.'; return; }
          var b = $('#lgMasuk'); b.classList.add('sibuk'); g.textContent = '';
          Sesi.masuk(email, pin).then(function () { b.classList.remove('sibuk'); ins.forEach(function (x) { x.value = ''; }); Mulai.app(); }, function (er) { b.classList.remove('sibuk'); g.textContent = er.message; ins.forEach(function (x) { x.value = ''; }); ins[0].focus(); });
        });
        if (MODE === 'demo' && window.DemoServer) {
          var d = $('#lgDemo'); d.hidden = false;
          d.innerHTML = '<b>Mode demo</b> — semua akun memakai PIN <b>' + window.DemoServer.PIN + '</b>. Pilih peran:<div class="daftar">' + window.DemoServer.akun().map(function (a) { return '<button type="button" class="btn kcl pil" data-e="' + esc(a.email) + '" title="' + esc(a.nama) + '">' + esc(a.peran) + '</button>'; }).join('') + '</div>';
          $$('button[data-e]', d).forEach(function (b) { b.onclick = function () { $('#lgEmail').value = b.getAttribute('data-e'); Login.isiPin(window.DemoServer.PIN); }; });
        }
        this.siap = true;
      }
      API.hangatkan('login');
      setTimeout(function () { ($('#lgEmail').value ? $('#lgPin input') : $('#lgEmail')).focus(); }, 50);
    },
    pin: function () { return $$('#lgPin input').map(function (x) { return x.value; }).join(''); },
    isiPin: function (v) { var ins = $$('#lgPin input'); v.slice(0, 6).split('').forEach(function (c, i) { ins[i].value = c; }); ins[Math.min(5, v.length)].focus(); if (v.length >= 6) $('#formLogin').requestSubmit(); }
  };

  /* ---------------------------------------------------------------- mulai */
  var Mulai = R.Mulai = {
    app: function () {
      Shell.gambar();
      if (!location.hash || location.hash === '#' || location.hash === '#/') location.hash = '#/dashboard'; else Router.tampilkan();
      $('#boot').hidden = true;
      /* prefetch per peran saat idle: 4 menu teratas */
      Data.prefetch(Sesi.boot.menu.slice(1, 5).reduce(function (a, m) { var d = Router.halaman[m.id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
      Outbox.kirim();
    },
    jalankan: function () {
      Shell.pasang();
      if (Sesi.pulihkan()) {
        var bootLama = Sesi.bootTersimpan();
        if (bootLama) {                                     /* F5: 0 menunggu */
          Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Mulai.app();
          API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Shell.gambarNotif(); } }).catch(function () { });
        } else {
          API.hangatkan('boot');
          T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); Mulai.app(); }, function (er) { if (er.code !== 'AUTH_REQUIRED') { R.toast(er.message, 'galat'); } Sesi.hapus(); Shell.keLogin(); });
        }
      } else Shell.keLogin();
    }
  };

  function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
  document.addEventListener('DOMContentLoaded', function () {
    if (MODE === 'demo') {
      muatSkrip('js/logika.js?v=1.2.0').then(function () { return muatSkrip('js/seed.js?v=1.2.0'); }).then(function () { return muatSkrip('js/demo.js?v=1.2.0'); })
        .then(Mulai.jalankan, function (er) { $('#boot').innerHTML = '<p style="padding:20px">' + esc(er.message) + '</p>'; });
    } else Mulai.jalankan();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
  });
})();
