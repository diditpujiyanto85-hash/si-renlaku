/* =====================================================================
 * halaman.js — SI-RENLAKU Kaimana · semua halaman (menu)
 * Setiap halaman: muat(q) mendeklarasikan data (kunci sama dengan render)
 * → prefetch & batch otomatis; render(ctx) hanya memakai Q()/T().
 * ===================================================================== */
(function () {
  'use strict';
  var R = window.R, $ = R.$, $$ = R.$$, esc = R.esc, F = R.F, Q = R.Q, T = R.T, G = R.grafik, Router = R.Router;
  /* state per halaman (filter/tab) — nilai bawaan diisi untuk kunci yang belum ada */
  var DEF = {
    dashboard: { tahun: '', tw: '', bidang: '', distrik: '' }, dashboard_ui: { pie: 'status', top: 'sub', rentang: 12 },
    perencanaan: { tutup: {}, cari: '', bidang: '', level: '', pilih: '' }, renaksi: { bidang: '', sd: '', status: '', cari: '' },
    realisasi: { bulan: '', tab: 'sub', bidang: '', sd: '', cari: '', pilih: '' }, spm: { distrik: '' },
    verifikasi: { kat: '', bidang: '', riwayat: false, pilih: '', cek: {} }, laporan: { tahun: '', tw: '', bidang: '', distrik: '', status: '', cari: '', hal: 1 },
    kamus: { tab: 'ind', cari: '', jenis: '', kat: '' }, audit: { email: '', tabel: '', aksi: '', dari: '', sampai: '', q: '' }, pengaturan: { tab: 'pengguna' }
  };
  var HST = function (id, def) {
    var s = R.HST[id] = R.HST[id] || {}, d = def || DEF[id] || {};
    Object.keys(d).forEach(function (k) { if (s[k] === undefined) s[k] = typeof d[k] === 'object' && d[k] !== null ? JSON.parse(JSON.stringify(d[k])) : d[k]; });
    return s;
  };
  var B = function () { return R.Sesi.boot; };
  var peran = function () { return B().me.peran; };
  var bisa = function () { return Array.prototype.slice.call(arguments).indexOf(peran()) > -1; };
  var namaBidang = function (k) { var b = (B().bidang || []).filter(function (x) { return x.kode === k; })[0]; return b ? b.nama : (k === 'SEMUA' || !k ? 'Semua Bidang' : k); };
  var distrikList = function () { return (B().wilayah || []).filter(function (w) { return !w.kampung; }); };
  var kampungList = function (d) { return (B().wilayah || []).filter(function (w) { return w.kampung && w.kode.split('.')[0] === d; }); };
  var namaWil = function (kode) { var w = (B().wilayah || []).filter(function (x) { return x.kode === kode; })[0]; if (!w) return kode || '–'; return w.kampung ? 'Kp. ' + w.kampung + ', ' + w.distrik : 'Distrik ' + w.distrik; };
  var tahunOps = function () { var t = (B().tahunTersedia || []).slice(); if (t.indexOf(B().tahun) < 0) t.push(B().tahun); return [{ v: '', l: 'Tahun Anggaran: ' + B().tahun }].concat(t.filter(function (x) { return x !== B().tahun; }).map(function (x) { return { v: x, l: 'Tahun ' + x }; })); };
  var twOps = [{ v: '', l: 'Semua Triwulan' }, { v: '1', l: 'Triwulan I' }, { v: '2', l: 'Triwulan II' }, { v: '3', l: 'Triwulan III' }, { v: '4', l: 'Triwulan IV' }];
  var bidOps = function (label) { return [{ v: '', l: label || 'Semua Bidang' }].concat((B().bidang || []).map(function (b) { return { v: b.kode, l: b.nama }; })); };
  var disOps = function () { return [{ v: '', l: 'Semua Distrik' }].concat(distrikList().map(function (d) { return { v: d.kode, l: 'Distrik ' + d.distrik }; })); };
  var kosong = function (teks, ik) { return '<div class="kosong">' + ikon(ik || 'info') + esc(teks) + '</div>'; };
  var semuaQ = function (daftar) { return Promise.all(daftar.map(function (x) { return Q(x[0], x[1]); })); };
  var kepala = function (judul, sub, aksi) { return '<div class="kepala-hal"><div><h2>' + esc(judul) + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi-kepala">' + aksi + '</div>' : '') + '</div>'; };
  var tbl = function (kolom, baris, kelas) {
    return '<div class="tbl-wrap"><table class="tbl ' + (kelas || 'tbl-kartu') + '"><thead><tr>' + kolom.map(function (k) { return '<th' + (k.n ? ' class="n"' : '') + '>' + (k.h ? k.h : esc(k.l !== undefined ? k.l : k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (baris.length ? baris.join('') : '<tr><td colspan="' + kolom.length + '">' + kosong('Belum ada data.') + '</td></tr>') + '</tbody></table></div>';
  };
  var td = function (l, isi, n) { return '<td data-l="' + esc(l) + '"' + (n ? ' class="n"' : '') + '>' + isi + '</td>'; };
  /* filter pil yang langsung menyimpan state & menavigasi ulang */
  var pasangFilter = function (ctx, st, saatUbah) {
    ctx.on('change', 'select[data-f]', function (e, s) { st[s.getAttribute('data-f')] = s.value; if (saatUbah) saatUbah(); else Router.tampilkan({ redup: true }); });
  };
  var galatAksi = function (er) { R.tampilGalat(er); };

  /* ===================================================================
   * DASHBOARD EKSEKUTIF
   * ================================================================= */
  var filtDash = function () { var s = HST('dashboard', { tahun: '', tw: '', bidang: '', distrik: '' }); return { tahun: s.tahun, tw: s.tw, bidang: s.bidang, distrik: s.distrik }; };
  Router.daftar('dashboard', {
    judul: 'Dashboard',
    muat: function () { return [['dash.data', filtDash()]]; },
    render: function (ctx) {
      var st = HST('dashboard'), ui = HST('dashboard_ui', { pie: 'status', top: 'sub', rentang: 12 });
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], k = d.kartu;
        var bidKunci = d.terkunciBidang;
        var html = '<div class="filter-pil">' + R.pilSelect('tahun', tahunOps(), st.tahun, true, 'Tahun') + R.pilSelect('tw', twOps, st.tw, false, 'Triwulan') +
          (bidKunci ? '<span class="chip garis" style="padding:8px 14px">' + ikon('gedung') + esc(namaBidang(d.bidang)) + '</span>' : R.pilSelect('bidang', bidOps(), st.bidang, false, 'Bidang')) + R.pilSelect('distrik', disOps(), st.distrik, false, 'Distrik') + '</div>';
        html += '<div class="ringkasan mb"><h3>Ringkasan' + (d.twDipilih ? ' · Triwulan ' + F.ROMAWI[d.tw] : ' · s.d. ' + F.BULAN[Math.min(12, d.sampai)]) + '</h3><div class="grid g4">' +
          '<div class="kpi">' + '<span class="ikon-kpi">' + ikon('target') + '</span><div><div class="nilai">' + (k.iku === null ? '–' : F.pct(k.iku)) + '</div><div class="label">Rata-rata Capaian IKU' + (k.nIku ? ' (' + k.nIku + ' indikator)' : '') + '</div></div></div>' +
          '<div class="kpi">' + '<span class="ikon-kpi">' + ikon('dompet') + '</span><div><div class="nilai">' + F.rpR(k.keu) + '</div><div class="label">Serapan Anggaran ' + F.pct(k.serapan) + ' dari ' + F.rpR(k.pagu) + '</div></div></div>' +
          '<div class="kpi">' + '<span class="ikon-kpi">' + ikon('tren') + '</span><div><div class="nilai">' + F.pct(k.fisik) + '</div><div class="label">Rata-rata Progres Fisik</div></div></div>' +
          '<div class="kpi peringatan klik" data-ke="ews" tabindex="0">' + '<span class="ikon-kpi">' + ikon('peringatan') + '</span><div><div class="nilai">' + k.peringatan + '</div><div class="label">Peringatan Aktif' + (k.kritis ? ' · ' + k.kritis + ' kritis' : '') + '</div></div>' + ikon('info', 'sudut') + '</div>' +
          '</div></div>';
        /* baris grafik persis referensi: [kartu kecil | pie] + [area] di kiri, [top 10] tinggi di kanan */
        var pieData = ui.pie === 'spm' ? [{ v: d.pieSpm.terlayani, w: 'var(--chart-1)', l: 'Terlayani' }, { v: d.pieSpm.belum, w: '#B9D0DA', l: 'Belum Terlayani', teks: '#1F3D48' }]
          : [{ v: d.pie.verif, w: 'var(--chart-1)', l: 'Terverifikasi' }, { v: d.pie.belum, w: '#B9D0DA', l: 'Belum', teks: '#1F3D48' }];
        var totPie = pieData[0].v + pieData[1].v; pieData.forEach(function (p) { p.lg = (totPie ? Math.round(p.v / totPie * 100) : 0) + '% ' + p.l; });
        var topRows = (ui.top === 'distrik' ? d.topDistrik : d.top).map(function (r) { return { id: ui.top === 'distrik' ? '' : r.id, l: r.label, v: r.nilai, t: F.rpR(r.nilai).replace('Rp ', 'Rp ') }; });
        var n = ui.rentang === 6 ? 6 : 12, seri = d.seri.slice(n === 6 ? Math.max(0, Math.min(6, d.sampai - 6)) : 0).slice(0, n);
        var awalAda = seri.filter(function (s) { return s.ada; });
        html += '<div class="dash-atas mb"><div class="dash-kiri">' +
          '<div class="kartu"><div class="judul-kartu"><h3>Menunggu Verifikasi</h3>' + (Router.bolehBuka('verifikasi') ? '<a class="ikon-btn" href="#/verifikasi" title="Buka antrean verifikasi" aria-label="Buka antrean verifikasi">' + ikon('titik3') + '</a>' : '') + '</div>' +
          '<div class="besar-tengah"><span class="kotak-ikon">' + ikon('verif') + '</span><span class="angka">' + d.menunggu.jumlah + '</span><span class="muted kecil">data dari ' + d.menunggu.bidang + ' bidang</span></div></div>' +
          '<div class="kartu"><div class="judul-kartu"><h3>' + (ui.pie === 'spm' ? 'Capaian SPM Perumahan' : 'Status Data') + '</h3><div class="chip-grup"><button data-pie="status" class="' + (ui.pie !== 'spm' ? 'aktif' : '') + '">Status</button><button data-pie="spm" class="' + (ui.pie === 'spm' ? 'aktif' : '') + '">SPM</button></div></div>' +
          (totPie ? G.pie(pieData, { r: 62, label: 'Komposisi status data' }) : kosong('Belum ada data pada periode ini.')) + '</div>' +
          '<div class="kartu lebar"><div class="judul-kartu"><div class="baris"><h3>Keuangan vs Fisik</h3><div class="legenda"><span><i class="bulat" style="background:var(--chart-fisik)"></i>Progres Fisik</span><span><i class="bulat" style="background:var(--chart-keu)"></i>Realisasi Keuangan</span></div></div>' +
          '<label class="pil-select"><select data-rentang>' + R.opsi([{ v: 12, l: '12 bulan' }, { v: 6, l: '6 bulan' }], n) + '</select>' + ikon('bawah') + '</label></div>' +
          (awalAda.length ? '<div id="areaKF"></div>' : kosong('Belum ada realisasi.')) + '</div>' +
          '</div>' +
          '<div class="kartu"><div class="judul-kartu" style="flex-wrap:wrap"><h3>Top 10 ' + (ui.top === 'distrik' ? 'Distrik' : 'Subkegiatan') + '</h3><div class="chip-grup"><button data-top="sub" class="' + (ui.top !== 'distrik' ? 'aktif' : '') + '">Subkeg</button><button data-top="distrik" class="' + (ui.top === 'distrik' ? 'aktif' : '') + '">Distrik</button></div></div>' +
          G.hbar(topRows, { klik: true }) + '</div></div>';
        /* peringatan dini */
        html += '<div class="kartu mb" id="ews"><div class="judul-kartu"><div><h3>Peringatan Dini (Early Warning)</h3><p>Ambang serapan TW ' + F.ROMAWI[d.tw] + ': ' + esc(B().set['EWS_TW' + d.tw]) + '% · deviasi fisik–keuangan &gt; ' + esc(B().set.EWS_DEVIASI) + ' poin</p></div>' + (d.ews.length ? '<span class="chip kembali">Perlu Tindakan</span>' : '<span class="chip ok">Aman</span>') + '</div>' +
          (d.ews.length ? '<div class="grid" style="gap:8px">' + d.ews.slice(0, ui.ewsSemua ? 99 : 5).map(function (e) {
            return '<div class="ews-item ' + (e.tingkat === 'kritis' ? 'kritis' : '') + '" data-sub="' + esc(e.id) + '" tabindex="0" role="button"><div class="teks"><b>' + esc(e.jenis) + ' — ' + esc(e.uraian) + '</b><small>' + esc(e.bidang) + ' · ' + esc(e.kode) + ' · ' + esc(e.pesan) + '</small></div>' +
              (bisa('pimpinan') ? '<button class="btn kcl" data-arahan="' + esc(e.id) + '" data-nama="' + esc(e.uraian) + '">' + ikon('catatan') + 'Arahan</button>' : '<span class="jenis">' + (e.tingkat === 'kritis' ? 'Kritis' : 'Perhatian') + '</span>') + '</div>';
          }).join('') + (d.ews.length > 5 ? '<button class="btn hantu" data-ews-semua>' + (ui.ewsSemua ? 'Tampilkan ringkas' : 'Lihat semua ' + d.ews.length + ' peringatan') + '</button>' : '') + '</div>' : kosong('Tidak ada subkegiatan di bawah ambang. 👍', 'cek')) + '</div>';
        if (d.catatan.length || bisa('pimpinan')) html += '<div class="kartu mb"><div class="judul-kartu"><h3>Catatan Arahan Pimpinan</h3>' + (bisa('pimpinan') ? '<button class="btn kcl utama" data-arahan="">' + ikon('tambah') + 'Catatan baru</button>' : '') + '</div>' +
          (d.catatan.length ? '<div class="grid" style="gap:8px">' + d.catatan.map(function (c) { return '<div class="catatan-pim"><div class="baris antara"><b>' + esc(c.dari) + '</b><span class="kecil muted">' + esc(F.tgl(c.waktu)) + (c.rujukan ? ' · ' + esc(c.rujukan) : '') + '</span></div><div>' + esc(c.isi) + '</div>' + (bisa('superadmin', 'kabid', 'pimpinan') ? '<button class="btn kcl hantu" data-tindak="' + esc(c.id) + '">' + ikon('cek') + 'Tandai ditindaklanjuti</button>' : '') + '</div>'; }).join('') + '</div>' : kosong('Belum ada catatan arahan.')) + '</div>';
        /* sumber dana & bidang (dari desain Stitch) */
        if (d.sumberDana.length) html += '<div class="kartu mb"><div class="judul-kartu"><div><h3>Capaian Realisasi Anggaran per Sumber Dana</h3><p>Pagu setelah perubahan, realisasi, dan persentase serapan</p></div><span class="chip ok">' + F.rpR(k.keu) + ' / ' + F.rpR(k.pagu) + '</span></div><div class="grid g5">' +
          d.sumberDana.filter(function (s) { return s.pagu > 0; }).map(function (s) { return '<div class="sd-kartu"><div class="baris antara mb" style="margin-bottom:8px"><b>' + esc(s.nama) + '</b><span class="chip ok">' + F.pct(s.persen) + '</span></div><div class="baris antara"><span class="muted">Pagu</span><span class="n">' + F.rpR(s.pagu) + '</span></div><div class="baris antara" style="margin-bottom:8px"><span class="muted">Realisasi</span><span class="n">' + F.rpR(s.keu) + '</span></div><div class="bar"><i style="width:' + Math.min(100, s.persen) + '%"></i></div></div>'; }).join('') + '</div></div>';
        if (d.perBidang.length > 1) html += '<div class="kartu"><div class="judul-kartu"><div><h3>Ringkasan Capaian per Bidang</h3><p>Pagu, realisasi, progres fisik, dan jumlah subkegiatan</p></div></div><div class="grid g4">' +
          d.perBidang.map(function (s) { return '<div class="sd-kartu"><div class="baris antara" style="margin-bottom:8px"><b>' + esc(s.nama) + '</b><span class="chip ok">' + F.pct(s.persen) + '</span></div><div class="baris antara"><span class="muted">Pagu</span><span class="n">' + F.rpR(s.pagu) + '</span></div><div class="baris antara"><span class="muted">Realisasi</span><span class="n">' + F.rpR(s.keu) + '</span></div><div class="baris antara"><span class="muted">Progres Fisik</span><span class="n" style="color:var(--mint-line)">' + F.pct(s.fisik, 0) + '</span></div><div class="baris antara" style="margin-bottom:8px"><span class="muted">Subkegiatan</span><span>' + s.n + '</span></div><div class="bar"><i style="width:' + Math.min(100, s.persen) + '%"></i></div></div>'; }).join('') + '</div></div>';
        ctx.el.innerHTML = html;
        ctx.nanti(function () {
          var el = $('#areaKF', ctx.el); if (!el) return;
          var lebar = Math.max(320, el.clientWidth);
          el.innerHTML = G.area([
            { l: 'Progres Fisik', w: 'var(--chart-fisik)', data: seri.map(function (s) { return s.ada ? s.fisik : null; }), tandai: ['Puncak Fisik'], tandaiW: '#2E6E58' },
            { l: 'Realisasi Keuangan', w: 'var(--chart-keu)', data: seri.map(function (s) { return s.ada ? s.keu : null; }), tandai: ['Tertinggi', 'Terendah'], tandaiW: '#C0504D' }
          ], seri.map(function (s) { return s.label; }), { w: lebar, h: 250, label: 'Realisasi keuangan vs progres fisik kumulatif per bulan' });
        });
        pasangFilter(ctx, st);
        ctx.on('change', 'select[data-rentang]', function (e, s) { ui.rentang = +s.value; Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-pie]', function (e, b) { ui.pie = b.getAttribute('data-pie'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-top]', function (e, b) { ui.top = b.getAttribute('data-top'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-hbar]', function (e, b) { bukaSub(b.getAttribute('data-hbar')); });
        ctx.on('click', '[data-ews-semua]', function () { ui.ewsSemua = !ui.ewsSemua; Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-ke="ews"]', function () { $('#ews', ctx.el).scrollIntoView({ behavior: 'smooth' }); });
        ctx.on('click', '.ews-item', function (e, it) { if (e.target.closest('[data-arahan]')) return; bukaSub(it.getAttribute('data-sub')); });
        ctx.on('keydown', '.ews-item', function (e, it) { if (e.key === 'Enter') bukaSub(it.getAttribute('data-sub')); });
        ctx.on('click', '[data-arahan]', function (e, b) { e.stopPropagation(); formArahan(b.getAttribute('data-arahan'), b.getAttribute('data-nama')); });
        ctx.on('click', '[data-tindak]', function (e, b) { T('catatan.tindak', { id: b.getAttribute('data-tindak') }).then(function () { R.toast('Catatan ditandai sudah ditindaklanjuti.', 'ok'); Router.muatUlang(); }, galatAksi); });
      });
    }
  });
  function bukaSub(id) { if (!id) return; if (Router.bolehBuka('realisasi')) Router.ke('realisasi', { sub: id }); else Router.ke('perencanaan', { simpul: id }); }
  function formArahan(rujukan, nama) {
    var m = R.modal({ judul: 'Catatan Arahan Pimpinan', isi: (nama ? '<p class="muted" style="margin:0">Untuk: <b>' + esc(nama) + '</b></p>' : '') + '<div class="field"><label>Isi arahan</label><textarea name="isi" rows="4" placeholder="Contoh: Percepat penyelesaian dan laporkan kendala di rapat evaluasi berikutnya."></textarea></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Kirim Arahan', kelas: 'utama', ikon: 'kirim', klik: function () { return T('catatan.simpan', { rujukan: rujukan || '', isi: $('[name=isi]', m.el).value }).then(function () { R.toast('Arahan tersimpan.', 'ok'); Router.muatUlang(); }); } }] });
  }

  /* ===================================================================
   * PERENCANAAN (POHON KINERJA / CASCADING)
   * ================================================================= */
  Router.daftar('perencanaan', {
    judul: 'Perencanaan',
    muat: function () { return [['plan.pohon', { tahun: '' }]]; },
    render: function (ctx) {
      var st = HST('perencanaan', { tutup: {}, cari: '', bidang: '', level: '', pilih: '' });
      if (ctx.q.simpul) { st.pilih = ctx.q.simpul; st.bukaKe = ctx.q.simpul; }
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], map = {}; d.nodes.forEach(function (n) { map[n.id] = n; });
        if (st.bukaKe && map[st.bukaKe]) { var x = map[st.bukaKe]; while (x && x.induk) { delete st.tutup[x.induk]; x = map[x.induk]; } st.bukaKe = ''; }
        var admin = bisa('superadmin');
        var cocok = function (n) { var q = st.cari.toLowerCase(); return (!q || (n.kode + ' ' + n.uraian + ' ' + n.namaBidang).toLowerCase().indexOf(q) > -1) && (!st.bidang || n.bidang === st.bidang) && (!st.level || n.level === st.level); };
        var adaCocok = {};
        var tandai = function (id) { var n = map[id], hasil = cocok(n); n.anak.forEach(function (c) { if (tandai(c)) hasil = true; }); adaCocok[id] = hasil; return hasil; };
        d.akar.forEach(tandai);
        var filterAktif = st.cari || st.bidang || st.level;
        var baris = function (id, dalam) {
          var n = map[id]; if (!adaCocok[id]) return '';
          var tutup = st.tutup[id] && !filterAktif, anak = n.anak.length;
          var s = '<div class="simpul ' + (dalam ? '' : 'akar ') + (tutup ? 'tutup ' : '') + (st.pilih === id ? 'terpilih ' : '') + (n.masalah.length ? 'bermasalah' : '') + '" style="--d:' + dalam + '">' +
            '<div class="kepala" data-pilih="' + esc(id) + '">' + (anak ? '<button class="tgl" data-tgl="' + esc(id) + '" aria-label="Buka/tutup">' + ikon('bawah') + '</button>' : '<span style="width:26px;flex:none">' + (n.masalah.length ? ikon('peringatan', 'merah') : '') + '</span>') +
            '<span class="chip lvl-' + n.level + '">' + n.level + '</span><span class="kd">' + esc(n.kode) + '</span><span class="ur" title="' + esc(n.uraian) + '">' + esc(n.uraian) + '</span>' +
            '<span class="chip garis" style="font-size:11px">' + ikon('tabel', 'kcl') + n.indikator.length + ' indikator</span>' + (n.pagu ? '<span class="kecil muted n" style="flex:none">' + F.rpR(n.pagu) + '</span>' : '') + '</div></div>';
          if (!tutup) n.anak.forEach(function (c) { s += baris(c, dalam + 1); });
          return s;
        };
        var yatim = d.nodes.filter(function (n) { return n.level !== 'Tujuan' && (!n.induk || !map[n.induk]); });
        var html = kepala('Perencanaan (Cascading Pohon Kinerja)', 'Pemetaan keselarasan Tujuan, Sasaran, Program, Kegiatan, dan Subkegiatan Renstra ' + esc(d.renstra) + '. ' + d.ringkas.subkegiatan + ' subkegiatan · ' + d.ringkas.terhubung + '% terhubung ke sasaran.',
          admin ? '<button class="btn" data-impor>' + ikon('unggah') + 'Impor Excel/CSV</button><button class="btn utama" data-tambah="">' + ikon('tambah') + 'Tambah Simpul</button>' : '');
        if (d.peringatan.length) html += '<div class="peringatan-k mb">' + ikon('peringatan') + '<div><b>' + d.peringatan.length + ' subkegiatan perlu dibenahi</b> (F-24): ' + d.peringatan.slice(0, 4).map(function (p) { return '<a href="#/perencanaan?simpul=' + esc(p.id) + '">' + esc(p.kode) + '</a> — ' + esc(p.masalah.join(', ')); }).join('; ') + (d.peringatan.length > 4 ? '; …' : '') + '</div></div>';
        html += '<div class="plan"><div class="kartu"><div class="baris mb"><label class="cari" style="flex:1 1 100%;width:auto"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari kode, uraian simpul, atau bidang…" style="padding-left:16px"></label>' +
          R.pilSelect('bidang', bidOps('Bidang: Semua'), st.bidang) + R.pilSelect('level', [{ v: '', l: 'Level: Semua' }].concat(['Tujuan', 'Sasaran', 'Program', 'Kegiatan', 'Subkegiatan'].map(function (l) { return { v: l, l: l }; })), st.level) +
          '<button class="btn kcl hantu" data-semua="buka">Buka semua</button><button class="btn kcl hantu" data-semua="tutup">Tutup semua</button></div>' +
          '<div class="pohon">' + (d.akar.length ? d.akar.map(function (id) { return map[id].level === 'Tujuan' ? baris(id, 0) : ''; }).join('') : kosong('Pohon kinerja masih kosong. Tambah simpul Tujuan atau impor dari templat.', 'pohon')) +
          yatim.filter(function (n) { return adaCocok[n.id]; }).map(function (n) { return baris(n.id, 0); }).join('') + '</div></div>' +
          '<div class="detail-panel" id="detailSimpul"></div></div>';
        ctx.el.innerHTML = html;
        var gambarDetail = function () {
          var n = map[st.pilih], el = $('#detailSimpul', ctx.el);
          if (!n) { el.innerHTML = '<div class="kartu">' + kosong('Pilih simpul untuk melihat indikator, target, pagu, dan bidang penanggung jawab.', 'pohon') + '</div>'; return; }
          var tahunKe = Math.max(1, Math.min(5, +B().tahun - +B().set.RENSTRA_AWAL + 1));
          el.innerHTML = '<div class="kartu" style="padding:0"><div style="padding:16px 18px;border-bottom:1px solid var(--border)" class="judul-kartu"><div><span class="chip lvl-' + n.level + '">' + n.level + '</span> <span class="kd" style="color:var(--primary)">' + esc(n.kode) + '</span><h3 style="font-size:16px;margin-top:6px">' + esc(n.uraian) + '</h3></div><button class="ikon-btn" data-tutup-detail aria-label="Tutup">' + ikon('x') + '</button></div>' +
            '<div style="padding:16px 18px" class="grid">' + (n.masalah.length ? '<div class="peringatan-k">' + ikon('peringatan') + esc(n.masalah.join(' · ')) + '</div>' : '') +
            '<div class="grid g2"><div class="kotak"><small>Bidang Penanggung Jawab</small><b>' + esc(n.namaBidang || '–') + '</b></div><div class="kotak"><small>Total Pagu ' + esc(B().tahun) + '</small><b class="n" style="color:var(--primary)">' + F.rp(n.pagu) + '</b></div></div>' +
            '<div class="judul-kartu" style="margin:6px 0 0"><h3>Daftar Indikator Kinerja</h3><span class="chip menunggu">' + n.indikator.length + ' indikator</span></div>' +
            (n.indikator.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Indikator &amp; Satuan</th>' + [1, 2, 3, 4, 5].map(function (i) { return '<th class="n">T' + i + '</th>'; }).join('') + '<th>Pol</th>' + (admin ? '<th></th>' : '') + '</tr></thead><tbody>' +
              n.indikator.map(function (i) { return '<tr><td><b style="font-weight:500">' + esc(i.nama) + '</b><div class="kecil muted">' + esc(i.jenis) + ' · Satuan: ' + esc(i.satuan) + '</div></td>' + i.t.map(function (v, k) { return '<td class="n" style="' + (k + 1 === tahunKe ? 'font-weight:700;color:var(--primary)' : '') + '">' + esc(v) + '</td>'; }).join('') +
                '<td>' + (i.polaritas === 'Turun' ? ikon('turun', 'merah') : ikon('tren')) + '</td>' + (admin ? '<td style="white-space:nowrap"><button class="ikon-btn" data-edit-ind="' + esc(i.id) + '" aria-label="Ubah">' + ikon('edit') + '</button><button class="ikon-btn" data-hapus-ind="' + esc(i.id) + '" aria-label="Hapus">' + ikon('hapus') + '</button></td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada indikator.')) +
            (admin ? '<button class="btn" style="border-style:dashed" data-tambah-ind>' + ikon('tambah') + 'Tambah Indikator Kinerja</button><div class="baris"><button class="btn kcl" data-edit-simpul>' + ikon('edit') + 'Ubah simpul</button>' + (n.level !== 'Subkegiatan' ? '<button class="btn kcl" data-tambah="' + esc(n.id) + '">' + ikon('tambah') + 'Tambah anak</button>' : '<button class="btn kcl" data-renja>' + ikon('dompet') + 'Pagu & target ' + esc(B().tahun) + '</button><button class="btn kcl" data-detail-sub>' + ikon('mata') + 'Detail & rincian belanja</button>') + '<button class="btn kcl bahaya" data-hapus-simpul>' + ikon('hapus') + 'Hapus</button></div>' : '') +
            (n.level === 'Subkegiatan' && Router.bolehBuka('realisasi') ? '<a class="btn utama" href="#/realisasi?sub=' + esc(n.id) + '">' + ikon('realisasi') + 'Input / lihat realisasi</a>' : '') + '</div></div>';
        };
        gambarDetail();
        ctx.on('click', '[data-tgl]', function (e, b) { e.stopPropagation(); var id = b.getAttribute('data-tgl'); st.tutup[id] = !st.tutup[id]; Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-pilih]', function (e, b) { st.pilih = b.getAttribute('data-pilih'); $$('.simpul.terpilih', ctx.el).forEach(function (x) { x.classList.remove('terpilih'); }); b.parentNode.classList.add('terpilih'); gambarDetail(); if (innerWidth < 1100) $('#detailSimpul', ctx.el).scrollIntoView({ behavior: 'smooth' }); });
        ctx.on('click', '[data-tutup-detail]', function () { st.pilih = ''; gambarDetail(); });
        ctx.on('input', '[data-cari]', R.debounce(function (e) { st.cari = e.target.value; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 20); }, 250));
        ctx.on('click', '[data-semua]', function (e, b) { var buka = b.getAttribute('data-semua') === 'buka'; st.tutup = {}; if (!buka) d.nodes.forEach(function (n) { if (n.anak.length && n.level !== 'Tujuan') st.tutup[n.id] = true; }); Router.tampilkan({ diam: true }); });
        pasangFilter(ctx, st, function () { Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-tambah]', function (e, b) { formSimpul(null, map, b.getAttribute('data-tambah')); });
        ctx.on('click', '[data-edit-simpul]', function () { formSimpul(map[st.pilih], map); });
        ctx.on('click', '[data-hapus-simpul]', function () { var n = map[st.pilih]; R.konfirmasi('Hapus simpul?', n.kode + ' ' + n.uraian + (n.level === 'Subkegiatan' ? ' — bila sudah memiliki realisasi, simpul hanya dinonaktifkan.' : ''), 'Hapus', true).then(function (y) { if (y) T('plan.hapusSimpul', { id: n.id }).then(function (r) { R.toast(r.nonaktif ? 'Simpul dinonaktifkan (sudah memiliki realisasi).' : 'Simpul dihapus.', 'ok'); st.pilih = ''; Router.muatUlang(); }, galatAksi); }); });
        ctx.on('click', '[data-tambah-ind]', function () { formIndikator(null, map[st.pilih]); });
        ctx.on('click', '[data-edit-ind]', function (e, b) { var n = map[st.pilih]; formIndikator(n.indikator.filter(function (i) { return i.id === b.getAttribute('data-edit-ind'); })[0], n); });
        ctx.on('click', '[data-hapus-ind]', function (e, b) { R.konfirmasi('Hapus indikator?', 'Indikator dan targetnya akan dihapus dari kamus.', 'Hapus', true).then(function (y) { if (y) T('plan.hapusIndikator', { id: b.getAttribute('data-hapus-ind') }).then(function () { R.toast('Indikator dihapus.', 'ok'); Router.muatUlang(); }, galatAksi); }); });
        ctx.on('click', '[data-renja]', function () { formRenja(st.pilih); });
        ctx.on('click', '[data-detail-sub]', function () { detailSub(st.pilih); });
        ctx.on('click', '[data-impor]', formImpor);
      });
    }
  });
  function formSimpul(n, map, indukBaru) {
    var LV = ['Tujuan', 'Sasaran', 'Program', 'Kegiatan', 'Subkegiatan'], induk = indukBaru ? map[indukBaru] : null;
    var level = n ? n.level : (induk ? LV[LV.indexOf(induk.level) + 1] : 'Tujuan');
    var calon = function (lv) { var i = LV.indexOf(lv); return i <= 0 ? [] : Object.keys(map).map(function (k) { return map[k]; }).filter(function (x) { return x.level === LV[i - 1]; }); };
    var m = R.modal({ judul: n ? 'Ubah Simpul' : 'Tambah Simpul', isi: '<form class="grid g2"><div class="field"><label>Level</label><select name="level">' + R.opsi(LV, level) + '</select></div><div class="field"><label>Kode rekening / kode</label><input name="kode" value="' + esc(n ? n.kode : '') + '" placeholder="mis. 1.04.02.2.01.0001"></div>' +
      '<div class="field" style="grid-column:1/-1"><label>Uraian</label><textarea name="uraian" rows="2">' + esc(n ? n.uraian : '') + '</textarea></div><div class="field" style="grid-column:1/-1"><label>Induk</label><select name="induk"></select><span class="bantu">Subkegiatan wajib memiliki induk Kegiatan (F-22).</span></div>' +
      '<div class="field"><label>Bidang penanggung jawab</label><select name="bidang">' + R.opsi(bidOps('(ikut induk)'), n ? n.bidangSendiri : (induk ? '' : '')) + '</select></div><div class="field"><label>Periode Renstra</label><input name="periode" value="' + esc(n ? n.periode : B().set.RENSTRA_AWAL + '-' + B().set.RENSTRA_AKHIR) + '"></div></form>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.id = n ? n.id : ''; return T('plan.simpanSimpul', d).then(function (r) { R.toast('Simpul tersimpan.', 'ok'); HST('perencanaan').pilih = r.id; HST('perencanaan').bukaKe = r.id; Router.muatUlang(); }); } }] });
    var isiInduk = function () { var lv = $('[name=level]', m.el).value, c = calon(lv); $('[name=induk]', m.el).innerHTML = R.opsi(c.map(function (x) { return { v: x.id, l: x.kode + ' — ' + x.uraian }; }), n ? n.induk : indukBaru, lv === 'Tujuan' ? '(tanpa induk)' : '— pilih induk —'); };
    isiInduk(); $('[name=level]', m.el).onchange = isiInduk;
  }
  function formIndikator(i, n) {
    i = i || { t: ['', '', '', '', ''], jenis: n.level === 'Subkegiatan' || n.level === 'Kegiatan' ? 'Output' : 'IKU', polaritas: 'Naik' };
    var aw = +B().set.RENSTRA_AWAL;
    var m = R.modal({ judul: (i.id ? 'Ubah' : 'Tambah') + ' Indikator · ' + n.kode, lebar: true, isi: '<form class="grid g3"><div class="field" style="grid-column:1/-1"><label>Nama indikator</label><input name="nama" value="' + esc(i.nama || '') + '"></div>' +
      '<div class="field"><label>Jenis</label><select name="jenis">' + R.opsi(['IKU', 'IKD', 'Output', 'SPM'], i.jenis) + '</select></div><div class="field"><label>Satuan</label><input name="satuan" value="' + esc(i.satuan || '') + '" placeholder="%, Unit, KK, Meter"></div><div class="field"><label>Polaritas</label><select name="polaritas">' + R.opsi([{ v: 'Naik', l: 'Naik (makin tinggi makin baik)' }, { v: 'Turun', l: 'Turun (makin rendah makin baik)' }], i.polaritas) + '</select></div>' +
      '<div class="field" style="grid-column:1/-1"><label>Rumus</label><input name="rumus" value="' + esc(i.rumus || '') + '"></div><div class="field" style="grid-column:1/-1"><label>Definisi operasional</label><textarea name="definisi" rows="2">' + esc(i.definisi || '') + '</textarea></div><div class="field" style="grid-column:1/-1"><label>Sumber data</label><input name="sumber" value="' + esc(i.sumber || '') + '"></div>' +
      '<div style="grid-column:1/-1" class="grid g5">' + [0, 1, 2, 3, 4].map(function (k) { return '<div class="field"><label>Target T' + (k + 1) + ' (' + (aw + k) + ')</label><input name="t' + k + '" inputmode="decimal" value="' + esc(i.t[k]) + '"></div>'; }).join('') + '</div></form>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.t = [d.t0, d.t1, d.t2, d.t3, d.t4]; d.id = i.id || ''; d.idPohon = n.id; return T('plan.simpanIndikator', d).then(function () { R.toast('Indikator tersimpan.', 'ok'); Router.muatUlang(); }); } }] });
  }
  function formRenja(idSub, data, selesai) {
    var muat = data ? Promise.resolve(data) : Q('renja.list', { tahun: '', bidang: '' }).then(function (r) { return r.rows.filter(function (x) { return x.id === idSub; })[0] || { id: idSub }; });
    muat.then(function (r) {
      var dis = (r.wilayah || '').split('.')[0];
      var m = R.modal({ judul: 'Pagu & Target ' + B().tahun + ' · ' + (r.kode || ''), lebar: true, isi: '<p class="muted" style="margin:0">' + esc(r.uraian || '') + '</p><form class="grid g3">' +
        '<div class="field"><label>Pagu sebelum perubahan (Rp)</label><input name="pagu" inputmode="numeric" value="' + esc(r.paguAwal || '') + '"></div><div class="field"><label>Pagu setelah perubahan (Rp)</label><input name="paguPerubahan" inputmode="numeric" value="' + esc(r.pagu !== r.paguAwal ? r.pagu : '') + '" placeholder="kosong = tidak berubah"></div><div class="field"><label>Sumber dana</label><select name="sumberDana">' + R.opsi(B().konstanta.sumberDana, (r.sumberDana || [])[0] || '') + '</select></div>' +
        '<div class="field"><label>Target awal</label><input name="targetAwal" inputmode="decimal" value="' + esc(r.targetAwal || '') + '"></div><div class="field"><label>Target setelah perubahan</label><input name="targetPerubahan" inputmode="decimal" value="' + esc(r.target !== r.targetAwal ? r.target : '') + '"></div><div class="field"><label>Satuan</label><input name="satuan" value="' + esc(r.satuan || '') + '"></div>' +
        '<div class="field"><label>Distrik</label><select name="distrik">' + R.opsi(distrikList().map(function (d) { return { v: d.kode, l: d.distrik }; }), dis, '— pilih —') + '</select></div><div class="field"><label>Kampung</label><select name="wilayah"></select></div><div class="field"><label>PPTK</label><input name="pptk" value="' + esc(r.pptk || '') + '"></div></form>',
        tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.idSub = r.id || idSub; d.wilayah = d.wilayah || d.distrik; d.pagu = String(d.pagu).replace(/\D/g, ''); d.paguPerubahan = String(d.paguPerubahan).replace(/\D/g, ''); d.status = d.paguPerubahan ? 'Perubahan' : 'Murni'; return T('renja.simpan', d).then(function () { R.toast('Pagu & target tersimpan.', 'ok'); Router.muatUlang(); if (selesai) selesai(); }); } }] });
      var isiKp = function () { var dd = $('[name=distrik]', m.el).value; $('[name=wilayah]', m.el).innerHTML = R.opsi(kampungList(dd).map(function (k) { return { v: k.kode, l: k.kampung }; }), r.wilayah, '(seluruh distrik)'); };
      isiKp(); $('[name=distrik]', m.el).onchange = isiKp;
    }, galatAksi);
  }
  /* ===================================================================
   * DETAIL SUBKEGIATAN: identitas, indikator, rencana vs realisasi bulanan, rincian belanja
   * ================================================================= */
  var angkaId = function (v) { v = String(v === undefined || v === null ? '' : v).trim(); if (!v) return ''; v = v.replace(/[Rp%\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); var n = Number(v); return isFinite(n) ? n : ''; };
  var angRinci = function (x) { return x.jumlahPerubahan === null || x.jumlahPerubahan === undefined ? x.jumlah : x.jumlahPerubahan; };
  var nilaiAtau = function (v, f) { return v === null || v === undefined || v === '' ? '–' : (f ? f(v) : esc(v)); };
  function detailSub(idSub, tabAwal) {
    var tab = tabAwal || 'ringkas', d = null;
    var m = R.modal({ judul: 'Detail Subkegiatan', lebar: true, tanpaFokus: true, isi: '<div class="kosong">' + ikon('segar') + 'Memuat…</div>',
      tombol: [{ teks: 'Unduh Excel', ikon: 'tabel', klik: function () { if (d) eksporDetail(d, 'xls'); return false; } }, { teks: 'Unduh PDF', ikon: 'pdf', klik: function () { if (d) eksporDetail(d, 'pdf'); return false; } }, { teks: 'Tutup', tutup: true }] });
    $('.modal', m.el).style.width = 'min(1180px, 100%)';
    var muat = function (paksa) {
      return Q('renja.detail', { idSub: idSub, tahun: '' }, paksa ? { paksa: true } : undefined).then(function (x) { d = x; gambar(); }, function (er) { m.badan.innerHTML = kosong(er.message || 'Gagal memuat.', 'peringatan'); });
    };
    var segar = function () { return muat(true); };
    var gambar = function () {
      $('h3', m.el).textContent = d.kode + ' · ' + d.uraian;
      var admin = bisa('superadmin'), bolehRinci = bisa('superadmin', 'keuangan'), rj = d.renja, rl = d.realisasi, bb = (new Date().getFullYear() > +d.tahun) ? 12 : (new Date().getFullYear() < +d.tahun ? 0 : new Date().getMonth() + 1);
      d._bb = bb;
      var bolehReal = Router.bolehBuka('realisasi'), bolehRealRinci = bisa('superadmin', 'keuangan') && d.rincian.rows.length > 0, blnInput = bb || 1;
      var rfNow = bb ? (d.bulan[bb - 1] || {}).rencanaFisik : null;
      var h = '<div class="tab-pil" style="margin-bottom:0">' + [['ringkas', 'Ringkasan & Indikator'], ['bulan', 'Rencana vs Realisasi Bulanan'], ['rinci', 'Rincian Belanja (' + d.rincian.rows.length + ')']].map(function (t) { return '<button data-dt="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
      if (tab === 'ringkas') {
        var baris = function (l, v) { return '<tr><th style="width:170px;text-align:left;font-weight:500" class="muted">' + l + '</th><td>' + v + '</td></tr>'; };
        var tInd = function (judul, arr) { return '<tr><td colspan="2" style="padding-top:10px"><b>' + judul + '</b>' + (arr.length ? '<ul style="margin:4px 0 0;padding-left:18px">' + arr.map(function (i) { return '<li>' + esc(i.nama) + ' — <b>' + esc(i.target === '' || i.target === undefined ? '–' : i.target) + ' ' + esc(i.satuan || '') + '</b> <span class="chip garis">' + esc(i.jenis) + '</span></li>'; }).join('') + '</ul>' : '<div class="kecil muted">Belum ada indikator.</div>') + '</td></tr>'; };
        h += '<div class="grid g4">' +
          '<div class="kpi"><div><div class="label">Pagu sebelum perubahan</div><div class="nilai">' + F.rpR(rj.paguAwal) + '</div></div></div>' +
          '<div class="kpi"><div><div class="label">Pagu setelah perubahan</div><div class="nilai">' + F.rpR(rj.pagu) + '</div></div></div>' +
          '<div class="kpi"><div><div class="label">Realisasi keuangan</div><div class="nilai">' + F.rpR(rl.keu) + ' <small>· ' + F.pct(rl.serapan) + '</small></div></div></div>' +
          '<div class="kpi"><div><div class="label">Fisik' + (rfNow !== null && rfNow !== undefined ? ' / rencana ' + F.BLN[bb] : '') + '</div><div class="nilai">' + F.pct(rl.fisik) + (rfNow !== null && rfNow !== undefined ? ' <small>/ ' + F.pct(rfNow) + '</small>' : '') + '</div></div></div></div>';
        h += '<div class="grid g2"><div class="kartu"><table class="tbl" style="width:100%"><tbody>' +
          baris('Program', '<span class="kode">' + esc(d.program.kode) + '</span> ' + esc(d.program.uraian)) + baris('Kegiatan', '<span class="kode">' + esc(d.kegiatan.kode) + '</span> ' + esc(d.kegiatan.uraian)) +
          baris('Subkegiatan', '<span class="kode">' + esc(d.kode) + '</span> ' + esc(d.uraian)) + baris('Bidang', esc(d.namaBidang)) + baris('Lokasi', esc(rj.namaWilayah || '–')) + baris('PPTK', esc(rj.pptk || '–')) +
          baris('Sumber dana', esc((rj.sumberDana || []).join(', ') || '–')) + baris('Status anggaran', esc(rj.status || (rj.ada ? 'Murni' : 'Belum diisi'))) +
          baris('Target output', esc(rj.targetAwal + ' → ' + rj.target + ' ' + (rj.satuan || '')) + ' · realisasi <b>' + esc(rl.output) + '</b>' + (rl.capaianOutput !== null ? ' (' + F.pct(rl.capaianOutput) + ')' : '')) +
          '</tbody></table>' + (admin ? '<div class="baris mt"><button class="btn kcl" data-ubah-renja>' + ikon('dompet') + 'Ubah pagu & target</button></div>' : '') + '</div>' +
          '<div class="kartu"><table class="tbl" style="width:100%"><tbody>' + tInd('Indikator Program (Outcome)', d.program.indikator) + tInd('Indikator Kegiatan', d.kegiatan.indikator) + tInd('Indikator Subkegiatan (Output)', d.indikator) + '</tbody></table>' +
          '<p class="kecil muted" style="margin:8px 0 0">Target indikator tahun ' + esc(d.tahun) + ' diambil dari pohon kinerja (menu Perencanaan).</p></div></div>';
      } else if (tab === 'bulan') {
        var pagu = rj.pagu || 0;
        if (bolehReal) h += '<div class="baris antara kartu" style="padding:10px 14px"><span class="kecil">Realisasi subkegiatan ini bisa diisi langsung dari sini: pilih <b>Isi</b> atau <b>Ubah</b> pada baris bulan di tabel bawah.</span><button class="btn utama kcl" data-isi-real="' + blnInput + '">' + ikon('realisasi') + 'Input realisasi ' + F.BULAN[blnInput] + '</button></div>';
        h += '<div class="kartu"><div class="baris antara kecil"><b>Kurva S: rencana vs realisasi (kumulatif %)</b>' + (admin ? '<button class="btn kcl" data-ubah-rencana>' + ikon('edit') + (d.rencanaAda ? 'Ubah rencana bulanan' : 'Isi rencana bulanan') + '</button>' : '') + '</div><div id="grDetail" style="min-height:220px"></div><div class="baris kecil muted" style="gap:14px">' + [['var(--text-muted)', 'Rencana fisik'], ['var(--chart-fisik)', 'Realisasi fisik'], ['#C9A227', 'Rencana keuangan'], ['var(--chart-keu)', 'Realisasi keuangan']].map(function (l) { return '<span><i style="display:inline-block;width:12px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px;background:' + l[0] + '"></i>' + l[1] + '</span>'; }).join('') + '</div>' +
          (d.rencanaAda ? '' : '<p class="kecil muted" style="margin:6px 0 0">Rencana bulanan belum diisi, jadi deviasi belum bisa dihitung.</p>') + '</div>';
        var rows = d.bulan.map(function (b) {
          var rk = b.rencanaKeu, dvF = b.fisik !== null && b.rencanaFisik !== null ? b.fisik - b.rencanaFisik : null, dvK = b.keuKum !== null && rk !== null ? b.keuKum - rk : null;
          var warna = function (v) { return v === null ? '' : ' style="color:' + (v < 0 ? 'var(--danger)' : 'var(--mint-line)') + '"'; };
          return '<tr>' + td('Bulan', F.BULAN[b.bulan]) + td('Rencana fisik', F.pct(b.rencanaFisik), 1) + td('Realisasi fisik', F.pct(b.fisik), 1) + '<td data-l="Deviasi fisik" class="n"' + warna(dvF) + '>' + (dvF === null ? '–' : (dvF > 0 ? '+' : '') + F.des(dvF, 1) + '%') + '</td>' +
            td('Rencana keu. kumulatif', nilaiAtau(rk, F.rp), 1) + td('Realisasi bulan ini', nilaiAtau(b.keu, F.rp) + (b.keuRinci ? '<div class="kecil muted" title="Dihitung dari realisasi per kode rekening">per rekening</div>' : ''), 1) + td('Realisasi kumulatif', nilaiAtau(b.keuKum, F.rp), 1) + '<td data-l="Deviasi keu." class="n"' + warna(dvK) + '>' + (dvK === null ? '–' : F.rp(dvK)) + '</td>' +
            td('Output', nilaiAtau(b.output), 1) + td('Status', b.status ? R.statusChip(b.status) : '<span class="muted kecil">belum diisi</span>') +
            (bolehReal ? td('', '<button class="btn kcl" data-isi-real="' + b.bulan + '"' + (d.terkunci && d.terkunci[b.bulan - 1] && !admin ? ' disabled title="Periode dikunci"' : '') + '>' + ikon(b.status ? 'edit' : 'tambah') + (b.status ? 'Ubah' : 'Isi') + '</button>') : '') + '</tr>';
        });
        h += tbl([{ l: 'Bulan' }, { l: 'Rencana Fisik', n: 1 }, { l: 'Realisasi Fisik', n: 1 }, { l: 'Deviasi', n: 1 }, { l: 'Rencana Keu. Kum.', n: 1 }, { l: 'Realisasi Bulan', n: 1 }, { l: 'Realisasi Kum.', n: 1 }, { l: 'Deviasi Keu.', n: 1 }, { l: 'Output', n: 1 }, { l: 'Status' }].concat(bolehReal ? [{ l: 'Realisasi' }] : []), rows);
        h += '<p class="kecil muted" style="margin:0">Pagu acuan: ' + F.rp(pagu) + '. Realisasi sama dengan menu Input Realisasi (semua status); isian dari sini dan dari menu itu saling memperbarui.</p>';
      } else {
        var r = d.rincian, sel = r.selisih, totRealR = 0; r.rows.forEach(function (x) { totRealR += x.realKum || 0; }); (r.yatim || []).forEach(function (x) { totRealR += x.realKum || 0; });
        h += '<div class="baris antara"><div class="baris" style="gap:8px">' +
          '<span class="chip garis">Total rincian ' + F.rp(r.totalPerubahan) + '</span><span class="chip garis">Pagu ' + F.rp(rj.pagu) + '</span><span class="chip garis">Realisasi per rekening ' + F.rp(totRealR) + '</span>' +
          (sel === null ? '' : sel === 0 ? '<span class="chip ok">' + ikon('cek', 'kcl') + 'Sesuai pagu</span>' : '<span class="chip kembali">' + ikon('peringatan', 'kcl') + 'Selisih ' + F.rp(sel) + '</span>') + '</div>' +
          '<div class="baris" style="gap:8px">' + (bolehRealRinci ? '<button class="btn utama kcl" data-real-rinci>' + ikon('realisasi') + 'Input realisasi per rekening</button>' : '') +
          (bolehRinci ? '<button class="btn kcl' + (bolehRealRinci ? '' : ' utama') + '" data-ubah-rinci>' + ikon('edit') + (r.rows.length ? 'Ubah rincian' : 'Isi rincian belanja') + '</button>' : '') + '</div></div>';
        var grup = {}, urut = [];
        r.rows.forEach(function (x) { var k = String(x.kode || '').split('.').slice(0, 4).join('.') || '(tanpa kode)'; if (!grup[k]) { grup[k] = { n: 0, j: 0 }; urut.push(k); } grup[k].n++; grup[k].j += x.jumlahPerubahan === null ? x.jumlah : x.jumlahPerubahan; });
        var bar = r.rows.map(function (x) {
          return '<tr>' + td('Kode Rekening', '<span class="kode">' + esc(x.kode || '–') + '</span>') + td('Uraian', esc(x.uraian) + (x.ket ? '<div class="kecil muted">' + esc(x.ket) + '</div>' : '')) + td('Koefisien', esc(x.koefisien || '–')) +
            td('Volume', nilaiAtau(x.volume, F.ribuan) + ' ' + esc(x.satuan || ''), 1) + td('Harga Satuan', nilaiAtau(x.harga, F.rp), 1) + td('Jumlah', F.rp(x.jumlah), 1) +
            td('Jumlah Perubahan', x.jumlahPerubahan === null ? '<span class="muted">tetap</span>' : F.rp(x.jumlahPerubahan), 1) + td('Sumber Dana', esc(x.sumberDana || '–')) +
            td('Realisasi (kumulatif)', x.realKum ? F.rp(x.realKum) + '<div class="kecil muted">' + F.pct(angRinci(x) ? x.realKum / angRinci(x) * 100 : 0) + '</div>' : '<span class="muted">–</span>', 1) + td('Sisa Anggaran', F.rp(angRinci(x) - (x.realKum || 0)), 1) + '</tr>';
        });
        h += tbl([{ l: 'Kode Rekening' }, { l: 'Uraian' }, { l: 'Koefisien' }, { l: 'Volume', n: 1 }, { l: 'Harga Satuan', n: 1 }, { l: 'Jumlah', n: 1 }, { l: 'Jml. Perubahan', n: 1 }, { l: 'Sumber Dana' }, { l: 'Realisasi', n: 1 }, { l: 'Sisa', n: 1 }], bar);
        if ((r.yatim || []).length) h += '<p class="kecil muted" style="margin:0">' + ikon('peringatan', 'kcl') + ' Ada realisasi ' + F.rp(r.yatim.reduce(function (t, y) { return t + y.realKum; }, 0)) + ' pada kode rekening yang sudah dihapus dari rincian (' + r.yatim.map(function (y) { return esc(y.kode || '–'); }).join(', ') + '). Nilainya tetap dihitung dalam realisasi bulanan.</p>';
        if (urut.length > 1) h += '<div class="kartu"><b class="kecil">Rekap per jenis belanja</b>' + tbl([{ l: 'Rekening' }, { l: 'Baris', n: 1 }, { l: 'Jumlah', n: 1 }], urut.map(function (k) { return '<tr>' + td('Rekening', '<span class="kode">' + esc(k) + '</span>') + td('Baris', grup[k].n, 1) + td('Jumlah', F.rp(grup[k].j), 1) + '</tr>'; })) + '</div>';
        if (!r.rows.length) h += '<p class="kecil muted" style="margin:0">Rincian bisa diisi lewat tombol di atas, atau sekaligus untuk banyak subkegiatan dari menu Renaksi → Impor Renja/RKA.</p>';
      }
      m.badan.innerHTML = h;
      if (tab === 'bulan') {
        var el = $('#grDetail', m.el), pg = rj.pagu || 0;
        if (el) el.innerHTML = G.area([
          { l: 'Rencana fisik', w: 'var(--text-muted)', data: d.bulan.map(function (b) { return b.rencanaFisik; }) },
          { l: 'Realisasi fisik', w: 'var(--chart-fisik)', data: d.bulan.map(function (b) { return b.fisik; }) },
          { l: 'Rencana keuangan', w: '#C9A227', data: d.bulan.map(function (b) { return b.rencanaKeu === null || !pg ? null : b.rencanaKeu / pg * 100; }) },
          { l: 'Realisasi keuangan', w: 'var(--chart-keu)', data: d.bulan.map(function (b) { return b.keuKum === null || !pg ? null : b.keuKum / pg * 100; }) }
        ], F.BLN.slice(1), { w: Math.max(320, el.clientWidth || 700), h: 230, maks: 100, label: 'Rencana vs realisasi kumulatif (%)' });
      }
    };
    m.badan.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !d) return;
      if (b.hasAttribute('data-dt')) { tab = b.getAttribute('data-dt'); gambar(); }
      else if (b.hasAttribute('data-ubah-renja')) formRenja(d.id, null, segar);
      else if (b.hasAttribute('data-ubah-rencana')) formRencana(d, segar);
      else if (b.hasAttribute('data-ubah-rinci')) editorRincian(d, segar);
      else if (b.hasAttribute('data-isi-real')) bukaRealisasiSub(d.id, +b.getAttribute('data-isi-real'), segar);
      else if (b.hasAttribute('data-real-rinci')) editorRealRinci(d, d._bb || 1, segar);
    });
    muat();
  }
  /* Form Input Realisasi (sama dengan menu Realisasi) di jendela terpisah, dibuka dari Detail Subkegiatan */
  function bukaRealisasiSub(idSub, bulan, selesai) {
    var m = R.modal({ judul: 'Input Realisasi', lebar: true, tanpaFokus: true, kaki: false, tombol: [], isi: '<div class="kosong">' + ikon('segar') + 'Memuat…</div>' });
    $('.modal', m.el).style.width = 'min(900px, 100%)';
    var muat = function (bln, paksa) {
      var kunci = ['real.list', { tahun: '', bulan: String(bln) }];
      $('h3', m.el).textContent = 'Input Realisasi · ' + F.BULAN[bln];
      return Q(kunci[0], kunci[1], paksa ? { paksa: true } : undefined).then(function (d) {
        if (!m.el.isConnected) return;
        formRealisasiSub(m.badan, d, idSub, { kunciList: kunci,
          gantiBulan: function (b2) { m.badan.innerHTML = '<div class="kosong">' + ikon('segar') + 'Memuat…</div>'; muat(b2); },
          selesai: function (aksi) { if (selesai) selesai(); Router.segarkanDiam(); if (aksi === 'ajukan') m.tutup(); else muat(bln); } });
      }, function (er) { m.badan.innerHTML = kosong(er.message || 'Gagal memuat.', 'peringatan'); });
    };
    muat(bulan);
  }
  /* Realisasi keuangan per kode rekening untuk satu bulan; totalnya menjadi realisasi keuangan subkegiatan bulan itu */
  function editorRealRinci(d, bulan, selesai) {
    var rows = d.rincian.rows, bln = bulan;
    var m = R.modal({ judul: 'Realisasi per Kode Rekening · ' + d.kode, lebar: true, tanpaFokus: true, isi: '<div data-isi></div>',
      tombol: [{ teks: 'Tutup', tutup: true }, { teks: 'Simpan Realisasi', kelas: 'utama', ikon: 'simpan', klik: function () {
        var kirim = $$('[data-rr]', m.el).map(function (i) { return { idRincian: i.getAttribute('data-rr'), rp: String(i.value || '').replace(/\D/g, '') }; });
        return T('real.simpanRinci', { tahun: '', bulan: bln, idSub: d.id, rows: kirim }).then(function (h) {
          R.toast('Realisasi ' + F.BULAN[bln] + ' tersimpan: ' + F.rp(h.total) + ' (status ' + h.status + ').', 'ok');
          Router.segarkanDiam(); if (selesai) selesai();
        });
      } }] });
    $('.modal', m.el).style.width = 'min(1100px, 100%)';
    var sebelum = function (x) { var t = 0; for (var i = 0; i < bln - 1; i++) t += x.real[i] || 0; return t; };
    var gambar = function () {
      var kunci = d.terkunci && d.terkunci[bln - 1] && !bisa('superadmin');
      var h = '<p class="muted" style="margin:0">Isi <b>realisasi keuangan (SP2D) bulan ' + F.BULAN[bln] + '</b> untuk setiap kode rekening. Jumlah semua baris otomatis menjadi realisasi keuangan subkegiatan bulan itu, dan kolom keuangan di menu Input Realisasi terkunci mengikuti isian ini.</p>' +
        '<div class="bulan-pil" style="margin-top:4px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (b) { var isi = d.rincian.realBulan && d.rincian.realBulan[b - 1] !== null; return '<button type="button" data-rr-bulan="' + b + '" class="' + (isi ? 'isi ' : '') + (b === bln ? 'aktif' : '') + '">' + F.BLN[b] + '</button>'; }).join('') + '</div>' +
        (kunci ? '<div class="peringatan-k">' + ikon('gembok') + '<span>Periode ' + F.BULAN[bln] + ' sudah dikunci.</span></div>' : '') +
        '<div class="tbl-wrap"><table class="tbl" style="min-width:1000px"><thead><tr><th>Kode Rekening</th><th>Uraian</th><th class="n">Anggaran</th><th class="n">Realisasi s.d. ' + (bln > 1 ? F.BLN[bln - 1] : '–') + '</th><th class="n">Realisasi ' + F.BULAN[bln] + ' (Rp)</th><th class="n">Kumulatif</th><th class="n">Sisa</th></tr></thead><tbody>' +
        rows.map(function (x) {
          var v = x.real[bln - 1];
          return '<tr data-baris="' + esc(x.id) + '"><td><span class="kode">' + esc(x.kode || '–') + '</span></td><td style="min-width:240px">' + esc(x.uraian) + '</td><td class="n">' + F.rp(angRinci(x)) + '</td><td class="n">' + F.rp(sebelum(x)) + '</td>' +
            '<td class="n"><div class="field" style="margin:0"><input name="r_' + esc(x.id) + '" data-rr="' + esc(x.id) + '" inputmode="numeric" value="' + (v ? F.ribuan(v) : '') + '" placeholder="0" style="width:140px;text-align:right"' + (kunci ? ' readonly' : '') + '></div></td>' +
            '<td class="n" data-kum></td><td class="n" data-sisa></td></tr>';
        }).join('') + '</tbody><tfoot><tr><th colspan="2">Total</th><th class="n">' + F.rp(d.rincian.totalPerubahan) + '</th><th class="n" data-t-seb></th><th class="n" data-t-bln></th><th class="n" data-t-kum></th><th class="n" data-t-sisa></th></tr></tfoot></table></div>' +
        '<p class="kecil muted" style="margin:0" data-ket-pagu></p>';
      $('[data-isi]', m.el).innerHTML = h;
      hitung();
    };
    var hitung = function () {
      var tSeb = 0, tBln = 0;
      rows.forEach(function (x) {
        var tr = $('[data-baris="' + x.id + '"]', m.el); if (!tr) return;
        var inp = $('[data-rr]', tr), v = +String(inp.value || '').replace(/\D/g, '') || 0, seb = sebelum(x), kum = seb, ang = angRinci(x);
        for (var i = 0; i < 12; i++) if (i !== bln - 1) kum += i > bln - 1 ? (x.real[i] || 0) : 0;
        kum += v; tSeb += seb; tBln += v;
        $('[data-kum]', tr).textContent = F.rp(kum);
        var sisa = ang - kum; $('[data-sisa]', tr).innerHTML = '<span style="color:' + (sisa < 0 ? 'var(--danger)' : 'inherit') + '">' + F.rp(sisa) + '</span>';
      });
      var tKum = 0; rows.forEach(function (x) { var tr = $('[data-baris="' + x.id + '"]', m.el); var v = tr ? +String($('[data-rr]', tr).value || '').replace(/\D/g, '') || 0 : 0; tKum += v; x.real.forEach(function (r, i) { if (i !== bln - 1) tKum += r || 0; }); });
      $('[data-t-seb]', m.el).textContent = F.rp(tSeb); $('[data-t-bln]', m.el).textContent = F.rp(tBln); $('[data-t-kum]', m.el).textContent = F.rp(tKum); $('[data-t-sisa]', m.el).textContent = F.rp(d.rincian.totalPerubahan - tKum);
      $('[data-ket-pagu]', m.el).innerHTML = 'Realisasi ' + F.BULAN[bln] + ' untuk subkegiatan ini akan menjadi <b>' + F.rp(tBln) + '</b>. Kumulatif tahun ini ' + F.rp(tKum) + ' dari pagu ' + F.rp(d.renja.pagu || 0) + '.';
    };
    m.el.addEventListener('input', function (e) {
      var i = e.target.closest('[data-rr]'); if (!i) return;
      var v = i.value.replace(/\D/g, ''); i.value = v ? F.ribuan(v) : ''; hitung();
    });
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-rr-bulan]'); if (b) { bln = +b.getAttribute('data-rr-bulan'); gambar(); } });
    gambar();
  }
  function eksporDetail(d, jenis) {
    var kolB = ['Bulan', 'Rencana Fisik %', 'Realisasi Fisik %', 'Rencana Keu. Kumulatif', 'Realisasi Bulan', 'Realisasi Kumulatif', 'Output', 'Status'];
    var datB = d.bulan.map(function (b) { return [F.BULAN[b.bulan], b.rencanaFisik === null ? '' : b.rencanaFisik, b.fisik === null ? '' : b.fisik, b.rencanaKeu === null ? '' : b.rencanaKeu, b.keu === null ? '' : b.keu, b.keuKum === null ? '' : b.keuKum, b.output === null ? '' : b.output, b.status || '']; });
    var kolR = ['Kode Rekening', 'Uraian', 'Koefisien', 'Volume', 'Satuan', 'Harga Satuan', 'Jumlah', 'Jumlah Perubahan', 'Sumber Dana', 'Keterangan', 'Realisasi Kumulatif', 'Sisa Anggaran'];
    var tRealR = 0;
    var datR = d.rincian.rows.map(function (x) { tRealR += x.realKum || 0; return [x.kode, x.uraian, x.koefisien || '', x.volume === '' ? '' : x.volume, x.satuan || '', x.harga === '' ? '' : x.harga, x.jumlah, x.jumlahPerubahan === null ? '' : x.jumlahPerubahan, x.sumberDana || '', x.ket || '', x.realKum || 0, angRinci(x) - (x.realKum || 0)]; });
    datR.push(['', 'TOTAL', '', '', '', '', d.rincian.total, d.rincian.totalPerubahan, '', '', tRealR, d.rincian.totalPerubahan - tRealR]);
    var rj = d.renja, idn = [['Program', d.program.kode + ' ' + d.program.uraian], ['Kegiatan', d.kegiatan.kode + ' ' + d.kegiatan.uraian], ['Subkegiatan', d.kode + ' ' + d.uraian], ['Bidang', d.namaBidang], ['Lokasi', rj.namaWilayah || ''], ['PPTK', rj.pptk || ''], ['Sumber dana', (rj.sumberDana || []).join(', ')],
      ['Pagu sebelum perubahan', F.rp(rj.paguAwal)], ['Pagu setelah perubahan', F.rp(rj.pagu)], ['Target output', rj.targetAwal + ' → ' + rj.target + ' ' + (rj.satuan || '')], ['Realisasi keuangan', F.rp(d.realisasi.keu) + ' (' + F.pct(d.realisasi.serapan) + ')'], ['Progres fisik', F.pct(d.realisasi.fisik)]];
    var indTxt = [['Indikator program', d.program.indikator], ['Indikator kegiatan', d.kegiatan.indikator], ['Indikator subkegiatan', d.indikator]].map(function (p) { return [p[0], p[1].map(function (i) { return i.nama + ': ' + (i.target || '–') + ' ' + (i.satuan || ''); }).join('; ') || '–']; });
    var nama = 'rincian-' + d.kode;
    if (jenis === 'xls') {
      var h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">' +
        '<tr><th colspan="12" style="font-size:14px;text-align:left">DETAIL SUBKEGIATAN TAHUN ' + esc(d.tahun) + '</th></tr>' +
        idn.concat(indTxt).map(function (r) { return '<tr><td style="font-weight:bold">' + esc(r[0]) + '</td><td colspan="9" style="mso-number-format:\'@\'">' + esc(r[1]) + '</td></tr>'; }).join('') +
        '<tr><td colspan="10"></td></tr><tr><th colspan="10" style="text-align:left">RINCIAN BELANJA</th></tr><tr>' + kolR.map(function (k) { return '<th style="background:#3E6E7E;color:#fff">' + esc(k) + '</th>'; }).join('') + '</tr>' +
        datR.map(function (b) { return '<tr>' + b.map(function (v) { return typeof v === 'number' ? '<td style="mso-number-format:\'#,##0.##\'">' + v + '</td>' : '<td style="mso-number-format:\'@\'">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '<tr><td colspan="10"></td></tr><tr><th colspan="10" style="text-align:left">RENCANA vs REALISASI BULANAN</th></tr><tr>' + kolB.map(function (k) { return '<th style="background:#3E6E7E;color:#fff">' + esc(k) + '</th>'; }).join('') + '</tr>' +
        datB.map(function (b) { return '<tr>' + b.map(function (v) { return typeof v === 'number' ? '<td style="mso-number-format:\'#,##0.##\'">' + v + '</td>' : '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
      R.ekspor.unduh(nama + '.xls', new Blob(['﻿' + h], { type: 'application/vnd.ms-excel' }));
    } else {
      R.ekspor.pdf('Detail ' + d.kode, '<h1>DETAIL SUBKEGIATAN TAHUN ' + esc(d.tahun) + '</h1>' + R.ekspor.tabelHtml(['Uraian', 'Keterangan'], idn.concat(indTxt)) +
        '<h2>Rincian Belanja</h2>' + R.ekspor.tabelHtml(kolR, datR) + '<h2>Rencana vs Realisasi Bulanan</h2>' + R.ekspor.tabelHtml(kolB, datB), true);
    }
  }
  function formRencana(d, selesai) {
    var pagu = d.renja.pagu || 0;
    var baris = d.bulan.map(function (b) {
      return '<tr><td>' + F.BULAN[b.bulan] + '</td><td><input data-rf="' + (b.bulan - 1) + '" inputmode="decimal" value="' + (b.rencanaFisik === null ? '' : b.rencanaFisik) + '" style="width:100%"></td><td><input data-rk="' + (b.bulan - 1) + '" inputmode="numeric" value="' + (b.rencanaKeu === null ? '' : F.ribuan(b.rencanaKeu)) + '" style="width:100%"></td></tr>';
    }).join('');
    var m = R.modal({ judul: 'Rencana Bulanan (kumulatif) · ' + d.kode, lebar: true,
      isi: '<p class="muted" style="margin:0">Isi angka <b>kumulatif</b> sampai akhir setiap bulan. Contoh fisik: Jan 5, Feb 15, …, Des 100. Pagu acuan ' + F.rp(pagu) + '.</p>' +
        '<div class="baris"><button class="btn kcl" type="button" data-rata>' + ikon('tren') + 'Isi merata Jan–Des</button><button class="btn kcl" type="button" data-tw>' + ikon('kalender') + 'Isi dari target triwulan</button><button class="btn kcl" type="button" data-kosong>' + ikon('hapus') + 'Kosongkan</button></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th>Rencana fisik kumulatif (%)</th><th>Rencana keuangan kumulatif (Rp)</th></tr></thead><tbody>' + baris + '</tbody></table></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () {
        var f = $$('[data-rf]', m.el).map(function (i) { return angkaId(i.value); }), k = $$('[data-rk]', m.el).map(function (i) { return angkaId(i.value); });
        return T('renja.simpanRencana', { idSub: d.id, fisik: f.join(';'), keuangan: k.join(';') }).then(function () { R.toast('Rencana bulanan tersimpan.', 'ok'); Router.muatUlang(); if (selesai) selesai(); });
      } }] });
    var isi = function (f, k) { $$('[data-rf]', m.el).forEach(function (i, n) { i.value = f[n] === '' ? '' : f[n]; }); $$('[data-rk]', m.el).forEach(function (i, n) { i.value = k[n] === '' ? '' : F.ribuan(k[n]); }); };
    $('[data-rata]', m.el).onclick = function () { var f = [], k = []; for (var i = 1; i <= 12; i++) { f.push(Math.round(i / 12 * 1000) / 10); k.push(Math.round(pagu * i / 12)); } isi(f, k); };
    $('[data-kosong]', m.el).onclick = function () { var z = []; for (var i = 0; i < 12; i++) z.push(''); isi(z, z); };
    $('[data-tw]', m.el).onclick = function () {
      var t = window.prompt('Rencana fisik kumulatif TW I, II, III, IV (%), pisahkan dengan koma. Keuangan mengikuti persentase yang sama dari pagu.', '20, 50, 80, 100'); if (!t) return;
      var tw = [0].concat(t.split(/[,;\s]+/).filter(Boolean).slice(0, 4).map(Number)); while (tw.length < 5) tw.push(tw[tw.length - 1]);
      var f = [], k = []; for (var b = 1; b <= 12; b++) { var q = Math.ceil(b / 3), p = b - (q - 1) * 3, v = tw[q - 1] + (tw[q] - tw[q - 1]) * p / 3; f.push(Math.round(v * 100) / 100); k.push(Math.round(pagu * v / 100)); } isi(f, k);
    };
  }
  function editorRincian(d, selesai) {
    var sdOps = function (v) { return R.opsi([{ v: '', l: '—' }].concat(B().konstanta.sumberDana.map(function (s) { return { v: s, l: s }; })), v || ''); };
    var barisHtml = function (x) {
      x = x || {};
      return '<tr data-id="' + esc(x.id || '') + '"><td><input data-k="kode" value="' + esc(x.kode || '') + '" placeholder="5.1.02.01.01.0024" style="width:150px"></td><td><input data-k="uraian" value="' + esc(x.uraian || '') + '" style="width:100%;min-width:200px"></td>' +
        '<td><input data-k="koefisien" value="' + esc(x.koefisien || '') + '" placeholder="10 Org x 2 Kl" style="width:110px"></td><td><input data-k="volume" inputmode="decimal" value="' + esc(x.volume === undefined ? '' : x.volume) + '" style="width:70px"></td><td><input data-k="satuan" value="' + esc(x.satuan || '') + '" style="width:80px"></td>' +
        '<td><input data-k="harga" inputmode="numeric" value="' + (x.harga === '' || x.harga === undefined ? '' : F.ribuan(x.harga)) + '" style="width:110px"></td><td><input data-k="jumlah" inputmode="numeric" value="' + (x.jumlah === undefined || x.jumlah === '' ? '' : F.ribuan(x.jumlah)) + '" placeholder="otomatis" style="width:120px"></td>' +
        '<td><input data-k="jumlahPerubahan" inputmode="numeric" value="' + (x.jumlahPerubahan === null || x.jumlahPerubahan === undefined ? '' : F.ribuan(x.jumlahPerubahan)) + '" placeholder="tetap" style="width:120px"></td><td><select data-k="sumberDana">' + sdOps(x.sumberDana) + '</select></td>' +
        '<td><input data-k="ket" value="' + esc(x.ket || '') + '" style="width:120px"></td><td><button type="button" class="ikon-btn" data-hapus-baris aria-label="Hapus baris">' + ikon('hapus') + '</button></td></tr>';
    };
    var m = R.modal({ judul: 'Rincian Belanja · ' + d.kode + ' · ' + d.uraian, lebar: true, tanpaFokus: true,
      isi: '<p class="muted" style="margin:0">Satu baris = satu item belanja dari RKA/DPA. Kolom <b>Jumlah</b> boleh dikosongkan: sistem menghitung Volume × Harga. <b>Jumlah Perubahan</b> diisi hanya bila item berubah di APBD-P.</p>' +
        '<div class="baris antara"><div class="baris"><button type="button" class="btn kcl" data-tambah-baris>' + ikon('tambah') + 'Tambah baris</button><button type="button" class="btn kcl" data-tempel>' + ikon('tabel') + 'Tempel dari Excel</button></div><div class="baris" style="gap:8px"><span class="chip garis" data-total></span><span class="chip garis">Pagu ' + F.rp(d.renja.pagu) + '</span></div></div>' +
        '<div class="tbl-wrap"><table class="tbl" style="min-width:1250px"><thead><tr><th>Kode Rekening</th><th>Uraian</th><th>Koefisien</th><th>Volume</th><th>Satuan</th><th>Harga Satuan</th><th>Jumlah</th><th>Jml. Perubahan</th><th>Sumber Dana</th><th>Ket.</th><th></th></tr></thead><tbody data-badan>' +
        (d.rincian.rows.length ? d.rincian.rows.map(barisHtml).join('') : barisHtml()) + '</tbody></table></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan Rincian', kelas: 'utama', ikon: 'simpan', klik: function () {
        var rows = $$('[data-badan] tr', m.el).map(function (tr) { var o = { id: tr.getAttribute('data-id') }; $$('[data-k]', tr).forEach(function (i) { o[i.getAttribute('data-k')] = i.value; }); ['volume', 'harga', 'jumlah', 'jumlahPerubahan'].forEach(function (k) { o[k] = angkaId(o[k]); }); return o; })
          .filter(function (o) { return String(o.kode).trim() || String(o.uraian).trim(); });
        return T('renja.simpanRincian', { idSub: d.id, rows: rows }).then(function (h) { R.toast('Rincian tersimpan: ' + rows.length + ' baris, total ' + F.rp(h.total) + '.', 'ok'); Router.muatUlang(); if (selesai) selesai(); });
      } }] });
    $('.modal', m.el).style.width = 'min(1280px, 100%)';
    var badan = $('[data-badan]', m.el);
    var hitung = function () {
      var tot = 0;
      $$('tr', badan).forEach(function (tr) {
        var g = function (k) { return angkaId($('[data-k=' + k + ']', tr).value); }, j = g('jumlah'), jp = g('jumlahPerubahan');
        var auto = g('volume') !== '' && g('harga') !== '' ? g('volume') * g('harga') : '';
        $('[data-k=jumlah]', tr).placeholder = auto === '' ? 'otomatis' : F.ribuan(auto);
        tot += jp !== '' ? jp : (j !== '' ? j : (auto || 0));
      });
      var sel = tot - (d.renja.pagu || 0);
      $('[data-total]', m.el).innerHTML = 'Total ' + F.rp(tot) + (d.renja.pagu ? (sel === 0 ? ' · sesuai pagu' : ' · selisih ' + F.rp(sel)) : '');
    };
    m.el.addEventListener('input', R.debounce(hitung, 150));
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-tambah-baris')) { badan.insertAdjacentHTML('beforeend', barisHtml()); $('tr:last-child input', badan).focus(); hitung(); }
      else if (b.hasAttribute('data-hapus-baris')) { b.closest('tr').remove(); if (!$('tr', badan)) badan.insertAdjacentHTML('beforeend', barisHtml()); hitung(); }
      else if (b.hasAttribute('data-tempel')) {
        var t = R.modal({ judul: 'Tempel dari Excel', isi: '<p class="muted" style="margin:0">Salin sel dari Excel dengan urutan kolom: <code>Kode Rekening, Uraian, Koefisien, Volume, Satuan, Harga Satuan, Jumlah</code> (kolom di kanan boleh tidak ada), lalu tempel di sini.</p><textarea rows="10" data-tsv style="width:100%;font-family:var(--mono, monospace)"></textarea>',
          tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Tambahkan', kelas: 'utama', klik: function () {
            var baris = $('[data-tsv]', t.el).value.split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { return l.split('\t'); });
            if (!baris.length) return false;
            $$('tr', badan).forEach(function (tr) { if (!$$('[data-k]', tr).some(function (i) { return i.value && i.tagName === 'INPUT'; })) tr.remove(); });
            baris.forEach(function (c) { if (/^kode/i.test(c[0] || '')) return; badan.insertAdjacentHTML('beforeend', barisHtml({ kode: c[0], uraian: c[1], koefisien: c[2], volume: angkaId(c[3]), satuan: c[4], harga: angkaId(c[5]), jumlah: angkaId(c[6]) })); });
            hitung(); R.toast(baris.length + ' baris ditambahkan. Periksa lalu klik Simpan Rincian.', 'ok');
          } }] });
      }
    });
    hitung();
  }
  /* Impor massal Renja (pagu/target/rencana TW) atau Rincian Belanja dari CSV */
  function formImporRenja() {
    var JENIS = {
      renja: { judul: 'Renja / pagu & target per subkegiatan', kol: ['Kode_Subkegiatan', 'Pagu', 'Pagu_Perubahan', 'Sumber_Dana', 'Target_Awal', 'Target_Perubahan', 'Satuan', 'PPTK', 'Kode_Wilayah', 'Rencana_Fisik_TW1', 'Rencana_Fisik_TW2', 'Rencana_Fisik_TW3', 'Rencana_Fisik_TW4', 'Rencana_Keu_TW1', 'Rencana_Keu_TW2', 'Rencana_Keu_TW3', 'Rencana_Keu_TW4'],
        contoh: '1.04.02.2.02.0001;250000000;;DAU;2;;Unit;Nama PPTK;;10;40;75;100;25000000;100000000;187500000;250000000' },
      rincian: { judul: 'Rincian belanja (banyak baris per subkegiatan)', kol: ['Kode_Subkegiatan', 'Kode_Rekening', 'Uraian', 'Koefisien', 'Volume', 'Satuan', 'Harga_Satuan', 'Jumlah', 'Jumlah_Perubahan', 'Sumber_Dana', 'Keterangan'],
        contoh: '1.04.02.2.02.0001;5.1.02.01.01.0024;Belanja Alat Tulis Kantor;10 Rim;10;Rim;65000;;;DAU;\n1.04.02.2.02.0001;5.1.02.01.01.0052;Belanja Makanan dan Minuman Rapat;40 Org x 1 Kl;40;Kotak;35000;;;DAU;' }
    };
    var jenis = 'renja', rows = [];
    var m = R.modal({ judul: 'Impor Renja / RKA ' + B().tahun, lebar: true, tanpaFokus: true,
      isi: '<div class="tab-pil" style="margin-bottom:0"><button data-j="renja" class="aktif">Renja (pagu & target)</button><button data-j="rincian">Rincian Belanja</button></div><p class="muted" style="margin:0" data-ket></p>' +
        '<div class="baris"><button class="btn" type="button" data-templat>' + ikon('unduh') + 'Unduh templat CSV</button><label class="btn">' + ikon('unggah') + 'Pilih berkas CSV<input type="file" accept=".csv,.txt,.tsv" hidden data-berkas></label></div>' +
        '<div class="field"><label>…atau tempel sel dari Excel (baris pertama = judul kolom)</label><textarea rows="5" data-tempel></textarea></div><div data-pratinjau class="kecil muted"></div><div data-hasil class="kecil"></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Uji coba', ikon: 'cari', klik: function () { return kirim(true); } }, { teks: 'Impor', kelas: 'utama', ikon: 'unggah', klik: function () { return kirim(false); } }] });
    var ket = function () {
      $('[data-ket]', m.el).innerHTML = JENIS[jenis].judul + '. Kolom: <code>' + JENIS[jenis].kol.join(', ') + '</code>. Subkegiatan dicocokkan lewat <b>Kode_Subkegiatan</b> (harus sudah ada di pohon kinerja). Kolom kosong = tidak diubah.' +
        (jenis === 'rincian' ? ' <b>Rincian lama subkegiatan yang ada di berkas akan diganti</b> dengan isi berkas; subkegiatan yang belum punya Renja otomatis memakai total rincian sebagai pagu.' : ' Rencana TW diisi kumulatif; sistem membaginya menjadi 12 bulan.');
      $$('[data-j]', m.el).forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-j') === jenis); });
    };
    var tampil = function () { $('[data-pratinjau]', m.el).innerHTML = rows.length ? rows.length + ' baris terbaca. Kolom: ' + esc(Object.keys(rows[0]).join(', ')) : ''; $('[data-hasil]', m.el).innerHTML = ''; };
    var kirim = function (uji) {
      if (!rows.length) return Promise.reject(new R.ApiError('VALIDATION', 'Belum ada baris yang terbaca.'));
      return T('renja.impor', { jenis: jenis, rows: rows, ujiCoba: uji }).then(function (r) {
        $('[data-hasil]', m.el).innerHTML = (uji ? '<b>Hasil uji coba</b> (belum ditulis): ' : '<b>Impor selesai</b>: ') + r.sub + ' subkegiatan, ' + r.tambah + ' baris baru, ' + r.ubah + ' diperbarui' + (r.hapus ? ', ' + r.hapus + ' baris lama dihapus' : '') + ', ' + r.lewati + ' dilewati. Total ' + F.rp(r.total) + '.' +
          (r.galat.length ? '<br><span style="color:var(--danger)">' + r.galat.slice(0, 10).map(esc).join('<br>') + (r.galat.length > 10 ? '<br>… ' + (r.galat.length - 10) + ' lainnya' : '') + '</span>' : '');
        if (!uji) { R.toast('Impor selesai.', 'ok'); Router.muatUlang(); }
        return false;
      });
    };
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-j]'); if (b) { jenis = b.getAttribute('data-j'); rows = []; ket(); tampil(); } });
    $('[data-templat]', m.el).onclick = function () { R.ekspor.unduh('templat-' + jenis + '-' + B().tahun + '.csv', new Blob(['﻿' + JENIS[jenis].kol.join(';') + '\n' + JENIS[jenis].contoh + '\n'], { type: 'text/csv' })); };
    $('[data-berkas]', m.el).onchange = function (e) { var f = e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { rows = parseCsv(String(fr.result)); tampil(); }; fr.readAsText(f); };
    $('[data-tempel]', m.el).oninput = function (e) { rows = parseCsv(e.target.value); tampil(); };
    ket();
  }
  function parseCsv(teks) {
    var pemisah = teks.indexOf('\t') > -1 ? '\t' : (teks.split('\n')[0].split(';').length > teks.split('\n')[0].split(',').length ? ';' : ','), rows = [], cur = [], f = '', q = false;
    for (var i = 0; i < teks.length; i++) { var c = teks[i]; if (q) { if (c === '"' && teks[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === pemisah) { cur.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; cur.push(f); rows.push(cur); cur = []; f = ''; } else f += c; }
    if (f || cur.length) { cur.push(f); rows.push(cur); }
    rows = rows.filter(function (r) { return r.join('').trim(); }); if (!rows.length) return [];
    var h = rows[0].map(function (x) { return x.trim(); });
    return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, j) { o[k] = (r[j] || '').trim(); }); return o; });
  }
  function formImpor() {
    var KOL = ['Level', 'Kode_Rekening', 'Uraian', 'Kode_Induk', 'Bidang', 'Indikator', 'Jenis', 'Satuan', 'Polaritas', 'T1', 'T2', 'T3', 'T4', 'T5'], rows = [];
    var m = R.modal({ judul: 'Impor Massal Pohon Kinerja (F-23)', lebar: true, isi: '<p style="margin:0">Unggah berkas <b>CSV</b> (Excel → Simpan Sebagai → CSV) atau <b>tempel</b> sel dari Excel. Kolom: <code>' + KOL.join(', ') + '</code>. Bidang memakai kode (' + (B().bidang || []).map(function (b) { return b.kode; }).join(', ') + ').</p>' +
      '<div class="baris"><button class="btn" type="button" data-templat>' + ikon('unduh') + 'Unduh templat CSV</button><label class="btn">' + ikon('unggah') + 'Pilih berkas CSV<input type="file" accept=".csv,.txt,.tsv" hidden data-berkas></label></div>' +
      '<div class="field"><label>atau tempel dari Excel (termasuk baris judul)</label><textarea rows="5" data-tempel placeholder="Level&#9;Kode_Rekening&#9;Uraian&#9;Kode_Induk…"></textarea></div><div data-hasil class="kecil"></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Uji coba', ikon: 'cari', klik: function () { return kirim(true); } }, { teks: 'Impor', kelas: 'utama', ikon: 'unggah', klik: function () { return kirim(false); } }] });
    var tampil = function () { $('[data-hasil]', m.el).innerHTML = rows.length ? '<b>' + rows.length + ' baris</b> terbaca. Contoh: ' + esc(rows[0].Level + ' ' + rows[0].Kode_Rekening + ' ' + rows[0].Uraian) : ''; };
    var kirim = function (uji) { if (!rows.length) return Promise.reject(new R.ApiError('VALIDATION', 'Belum ada baris yang terbaca.')); return T('plan.impor', { rows: rows, ujiCoba: uji }).then(function (r) { $('[data-hasil]', m.el).innerHTML = (uji ? '<b>Hasil uji coba</b> (belum ditulis): ' : '<b>Impor selesai</b>: ') + r.tambah + ' simpul baru, ' + r.ubah + ' diperbarui, ' + r.indikator + ' indikator, ' + r.lewati + ' dilewati.' + (r.galat.length ? '<br><span style="color:var(--danger)">' + r.galat.slice(0, 8).map(esc).join('<br>') + '</span>' : ''); if (!uji) { R.toast('Impor selesai.', 'ok'); Router.muatUlang(); } return false; }); };
    $('[data-templat]', m.el).onclick = function () { R.ekspor.unduh('templat-pohon-kinerja.csv', new Blob(['﻿' + KOL.join(',') + '\nTujuan,T.1,Meningkatnya kualitas hunian,,SEK,Persentase hunian layak,IKU,%,Naik,62,65,68,71,75\nSasaran,S.1.1,Meningkatnya akses rumah layak huni,T.1,PRM,,,,,,,,,\nProgram,1.04.02,Program Pengembangan Perumahan,S.1.1,PRM,,,,,,,,,\nKegiatan,1.04.02.2.01,Pembangunan Rumah Layak Huni,1.04.02,PRM,,,,,,,,,\nSubkegiatan,1.04.02.2.01.0001,Pembangunan RLH MBR,1.04.02.2.01,PRM,Jumlah unit RLH dibangun,Output,Unit,Naik,40,45,50,55,60\n'], { type: 'text/csv' })); };
    $('[data-berkas]', m.el).onchange = function (e) { var f = e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { rows = parseCsv(String(fr.result)); tampil(); }; fr.readAsText(f); };
    $('[data-tempel]', m.el).oninput = function (e) { rows = parseCsv(e.target.value); tampil(); };
  }

  /* ===================================================================
   * RENAKSI & MONITORING (pagu sebelum/sesudah perubahan)
   * ================================================================= */
  Router.daftar('renaksi', {
    judul: 'Renaksi & Monitoring',
    muat: function () { var s = HST('renaksi', { bidang: '', sd: '', status: '', cari: '' }); return [['renja.list', { tahun: '', bidang: s.bidang }]]; },
    render: function (ctx) {
      var st = HST('renaksi');
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], q = st.cari.toLowerCase();
        var rows = d.rows.filter(function (r) { return (!st.sd || r.sumberDana.indexOf(st.sd) > -1) && (!st.status || (st.status === 'Perubahan' ? r.pagu !== r.paguAwal : r.pagu === r.paguAwal)) && (!q || (r.kode + ' ' + r.uraian).toLowerCase().indexOf(q) > -1); });
        var t = d.total, selisih = t.pagu - t.paguAwal;
        var html = kepala('Renaksi & Monitoring Kinerja', 'Pemantauan rencana aksi, capaian fisik, dan realisasi anggaran sebelum &amp; setelah perubahan · Tahun ' + esc(d.tahun), (bisa('superadmin') ? '<button class="btn" data-impor-renja>' + ikon('unggah') + 'Impor Renja/RKA</button>' : '') + '<button class="btn" data-xls>' + ikon('tabel') + 'Unduh Excel</button><button class="btn" data-pdf>' + ikon('pdf') + 'Unduh PDF</button>');
        html += '<div class="ringkasan mb"><div class="grid g3 mb">' +
          '<div class="kpi"><span class="ikon-kpi" style="background:#C6E9F8;color:var(--sidebar)">' + ikon('dompet') + '</span><div><div class="label">Total Pagu Sebelum Perubahan</div><div class="nilai">' + F.rpR(t.paguAwal) + '</div></div></div>' +
          '<div class="kpi"><span class="ikon-kpi">' + ikon('segar') + '</span><div><div class="label">Total Pagu Setelah Perubahan / Revisi</div><div class="nilai">' + F.rpR(t.pagu) + ' ' + (selisih ? '<span class="chip ok">' + (selisih > 0 ? '+' : '') + F.rpR(selisih) + '</span>' : '') + '</div></div></div>' +
          '<div class="kpi"><span class="ikon-kpi" style="background:#C6E9F8;color:var(--sidebar)">' + ikon('monitor') + '</span><div><div class="label">Total Realisasi Anggaran</div><div class="nilai">' + F.rpR(t.keu) + ' <small>· ' + F.pct(t.serapan) + '</small></div></div></div></div>' +
          '<div class="kartu"><div class="baris antara kecil" style="margin-bottom:8px"><b>Serapan Anggaran Terhadap Pagu Setelah Perubahan</b><span class="n" style="color:var(--primary)">' + F.pct(t.serapan) + ' (' + F.rpR(t.keu) + ' dari ' + F.rpR(t.pagu) + ')</span></div><div class="bar tebal"><i style="width:' + Math.min(100, t.serapan) + '%"></i></div></div></div>';
        html += '<div class="filter-pil">' + (R.Sesi.boot.me.bidang && R.Sesi.boot.me.bidang !== 'SEMUA' && bisa('kabid', 'operator') ? '' : R.pilSelect('bidang', bidOps('Bidang: Semua Bidang'), st.bidang)) +
          R.pilSelect('sd', [{ v: '', l: 'Sumber Dana: Semua' }].concat(B().konstanta.sumberDana.map(function (s) { return { v: s, l: s }; })), st.sd) + R.pilSelect('status', [{ v: '', l: 'Status: Semua' }, { v: 'Perubahan', l: 'Berubah (revisi)' }, { v: 'Tetap', l: 'Tetap' }], st.status) +
          '<label class="cari" style="width:min(320px,100%)"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari subkegiatan atau kode…">' + ikon('cari') + '</label></div>';
        var baris = rows.map(function (r) {
          var dp = r.pagu - r.paguAwal, dt = r.target - r.targetAwal;
          return '<tr>' + td('Subkegiatan', '<div class="baris" style="gap:6px;margin-bottom:4px"><span class="kode chip garis">' + esc(r.kode) + '</span><span class="chip diajukan">' + esc(r.namaBidang) + '</span></div><a href="javascript:void 0" data-detail="' + esc(r.id) + '" style="font-weight:500;color:inherit">' + esc(r.uraian) + '</a><div class="kecil muted">' + esc(r.namaWilayah) + (r.pptk ? ' · PPTK ' + esc(r.pptk) : '') + ' · <a href="javascript:void 0" data-detail="' + esc(r.id) + '" data-ke="rinci">' + (r.nRinci ? r.nRinci + ' rincian belanja' : 'rincian belum diisi') + '</a></div>') +
            td('Sumber Dana', r.sumberDana.map(function (s) { return '<span class="chip ' + (/Otsus/.test(s) ? 'ok' : 'menunggu') + '">' + esc(s) + '</span>'; }).join(' ') || '–') +
            td('Pagu Sebelum', F.rp(r.paguAwal), 1) + td('Pagu Setelah', F.rp(r.pagu) + '<div class="kecil" style="color:' + (dp ? 'var(--mint-line)' : 'var(--text-muted)') + '">' + (dp ? (dp > 0 ? '↑ +' : '↓ ') + F.rpR(dp) : 'Tetap') + '</div>', 1) +
            td('Target Sebelum', esc(r.targetAwal + ' ' + r.satuan), 1) + td('Target Setelah', esc(r.target + ' ' + r.satuan) + (dt ? '<div class="kecil" style="color:var(--mint-line)">' + (dt > 0 ? '↑ +' : '↓ ') + dt + '</div>' : ''), 1) +
            td('Realisasi', F.rp(r.keu) + '<div class="bar" style="margin-top:4px"><i style="width:' + Math.min(100, r.serapan) + '%"></i></div><div class="kecil muted">' + F.pct(r.serapan) + '</div>', 1) + td('Fisik', F.pct(r.fisik) + (r.rencanaFisik !== null && r.rencanaFisik !== undefined ? '<div class="kecil" style="color:' + (r.fisik < r.rencanaFisik ? 'var(--danger)' : 'var(--text-muted)') + '">rencana ' + F.pct(r.rencanaFisik) + '</div>' : ''), 1) +
            td('', '<span style="white-space:nowrap"><button class="ikon-btn" data-detail="' + esc(r.id) + '" aria-label="Detail & rincian">' + ikon('mata') + '</button>' + (bisa('superadmin') ? '<button class="ikon-btn" data-edit="' + esc(r.id) + '" aria-label="Ubah pagu & target">' + ikon('edit') + '</button>' : '') + '</span>') + '</tr>';
        });
        html += tbl([{ l: 'Kode & Nama Subkegiatan' }, { l: 'Sumber Dana' }, { l: 'Pagu Sebelum', n: 1 }, { l: 'Pagu Setelah', n: 1 }, { l: 'Target Sebelum', n: 1 }, { l: 'Target Setelah', n: 1 }, { l: 'Realisasi', n: 1 }, { l: 'Fisik', n: 1 }, { l: '' }], baris);
        ctx.el.innerHTML = html;
        pasangFilter(ctx, st, function () { Router.tampilkan({ diam: true }); });
        ctx.on('input', '[data-cari]', R.debounce(function (e) { st.cari = e.target.value; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 20); }, 250));
        ctx.on('click', '[data-edit]', function (e, b) { formRenja(b.getAttribute('data-edit'), d.rows.filter(function (r) { return r.id === b.getAttribute('data-edit'); })[0]); });
        ctx.on('click', '[data-detail]', function (e, b) { e.preventDefault(); detailSub(b.getAttribute('data-detail'), b.getAttribute('data-ke') || ''); });
        ctx.on('click', '[data-impor-renja]', formImporRenja);
        var kol = ['Kode', 'Subkegiatan', 'Kegiatan', 'Program', 'Bidang', 'Sumber Dana', 'Lokasi', 'PPTK', 'Pagu Sebelum', 'Pagu Setelah', 'Total Rincian', 'Target Sebelum', 'Target Setelah', 'Satuan', 'Realisasi', 'Serapan %', 'Rencana Fisik %', 'Fisik %'];
        var data = function () { return rows.map(function (r) { return [r.kode, r.uraian, r.kegiatan, r.program, r.namaBidang, r.sumberDana.join(', '), r.namaWilayah, r.pptk, r.paguAwal, r.pagu, r.totalRinci, r.targetAwal, r.target, r.satuan, r.keu, Math.round(r.serapan * 10) / 10, r.rencanaFisik === null || r.rencanaFisik === undefined ? '' : r.rencanaFisik, Math.round(r.fisik * 10) / 10]; }); };
        ctx.on('click', '[data-xls]', function () { R.ekspor.excel('renaksi-' + d.tahun, 'Renaksi & Monitoring Kinerja Tahun ' + d.tahun, kol, data()); });
        ctx.on('click', '[data-pdf]', function () { R.ekspor.pdf('Renaksi ' + d.tahun, '<h1>RENAKSI &amp; MONITORING KINERJA TAHUN ' + esc(d.tahun) + '</h1>' + R.ekspor.tabelHtml(kol, data()), true); });
      });
    }
  });

  /* ===================================================================
   * INPUT REALISASI (fisik, output, keuangan, bukti) + capaian IKU
   * ================================================================= */
  var filtReal = function () { var s = HST('realisasi', { bulan: '', tab: 'sub', bidang: '', sd: '', cari: '', pilih: '' }); return { tahun: '', bulan: s.bulan }; };
  Router.daftar('realisasi', {
    judul: 'Input Realisasi',
    muat: function () { return [['real.list', filtReal()]]; },
    render: function (ctx) {
      var st = HST('realisasi');
      if (ctx.q.sub) { st.pilih = ctx.q.sub; st.tab = 'sub'; st.bidang = ''; st.sd = ''; st.cari = ''; }
      if (ctx.q.bulan) st.bulan = ctx.q.bulan;
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], rg = d.ringkas, q = st.cari.toLowerCase();
        if (!st.bulan) st.bulan = String(d.bulan);
        var subs = d.subs.filter(function (s) { return (!st.bidang || s.bidang === st.bidang) && (!st.sd || s.sumberDana.indexOf(st.sd) > -1) && (!q || (s.kode + ' ' + s.uraian).toLowerCase().indexOf(q) > -1); });
        if (!st.pilih || !d.subs.some(function (s) { return s.id === st.pilih; })) st.pilih = subs[0] ? subs[0].id : '';
        var bisaIku = d.iku.length > 0;
        var html = kepala('Input Realisasi Kinerja & Keuangan', 'Tahun Anggaran ' + esc(d.tahun) + ' · ' + esc(B().set.NAMA_DINAS) + (bisa('keuangan') ? ' · Anda menginput <b>realisasi keuangan (SP2D)</b>' : ''),
          '<label class="pil-select">' + '<select data-bulan aria-label="Periode">' + R.opsi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (b) { return { v: b, l: 'Periode: ' + F.BULAN[b] + ' ' + d.tahun }; }), d.bulan) + '</select>' + ikon('kalender') + '</label>');
        if (d.terkunci) html += '<div class="peringatan-k mb">' + ikon('gembok') + '<span>Periode ' + F.BULAN[d.bulan] + ' ' + esc(d.tahun) + ' sudah <b>dikunci</b>. Data hanya dapat diubah Superadmin.</span></div>';
        html += '<div class="kartu mb"><div class="grid g4" style="align-items:center">' +
          '<div class="kotak-banding"><small class="muted kecil">Total Pagu Sebelum Perubahan</small><div class="tebal n" style="font-size:16px">' + F.rp(rg.paguAwal) + '</div></div>' +
          '<div class="kotak-banding"><div class="baris antara"><small class="muted kecil">Total Pagu Setelah Perubahan</small>' + (rg.pagu !== rg.paguAwal ? '<span class="chip ok">' + (rg.pagu > rg.paguAwal ? '+' : '') + F.rpR(rg.pagu - rg.paguAwal) + '</span>' : '') + '</div><div class="tebal n" style="font-size:16px;color:var(--primary)">' + F.rp(rg.pagu) + '</div></div>' +
          '<div class="kotak-banding"><div class="baris antara"><small class="muted kecil">Total Realisasi Anggaran</small><b class="kecil" style="color:var(--primary)">' + F.pct(rg.serapan, 2) + '</b></div><div class="tebal n" style="font-size:16px">' + F.rp(rg.keu) + '</div></div>' +
          '<div><div class="baris antara kecil"><span>Serapan Anggaran</span><b style="color:var(--primary)">' + F.pct(rg.serapan, 2) + '</b></div><div class="bar tebal" style="margin:6px 0"><i style="width:' + Math.min(100, rg.serapan) + '%"></i></div><small class="muted">Target serapan Triwulan ' + F.ROMAWI[Math.ceil(d.bulan / 3)] + ': ' + rg.targetTw + '%</small></div></div></div>';
        if (bisaIku) html += '<div class="tab-pil"><button data-tab="sub" class="' + (st.tab !== 'iku' ? 'aktif' : '') + '">Subkegiatan</button><button data-tab="iku" class="' + (st.tab === 'iku' ? 'aktif' : '') + '">Capaian IKU / IKD</button></div>';
        if (st.tab === 'iku' && bisaIku) html += gambarIku(d);
        else {
          html += '<div class="real"><div><div class="baris antara" style="margin-bottom:8px"><h3 style="font-size:15px">Daftar Sub-Kegiatan</h3><span class="kecil muted">' + subs.length + ' Sub-Kegiatan</span></div>' +
            '<label class="cari mb" style="width:100%;display:block"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari subkegiatan…">' + ikon('cari') + '</label>' +
            (B().me.bidang === 'SEMUA' || !bisa('kabid', 'operator') ? '<div class="chip-grup mb" style="margin-bottom:8px"><button data-bid="" class="' + (!st.bidang ? 'aktif' : '') + '">Semua Bidang</button>' + (B().bidang || []).map(function (b) { return '<button data-bid="' + b.kode + '" class="' + (st.bidang === b.kode ? 'aktif' : '') + '">' + esc(b.nama) + '</button>'; }).join('') + '</div>' : '') +
            '<div class="chip-grup mb"><button data-sd="" class="' + (!st.sd ? 'aktif' : '') + '">Semua Sumber Dana</button>' + B().konstanta.sumberDana.slice(0, 5).map(function (s) { return '<button data-sd="' + esc(s) + '" class="' + (st.sd === s ? 'aktif' : '') + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
            '<div class="daftar-sub">' + (subs.length ? subs.map(function (s) {
              var b = s.baris;
              return '<button class="item-sub ' + (s.id === st.pilih ? 'aktif' : '') + '" data-sub="' + esc(s.id) + '"><div class="t"><div class="baris" style="gap:6px;margin-bottom:3px"><span class="kode">' + esc(s.kode) + '</span>' + R.statusChip(b ? b.status : '') + (s.sumberDana[0] ? '<span class="chip garis">' + esc(s.sumberDana[0]) + '</span>' : '') + '</div><b>' + esc(s.uraian) + '</b><small>Target: ' + esc(s.target + ' ' + s.satuan) + ' · ' + esc(s.namaWilayah) + '</small></div>' + G.cincin(s.fisikKum, { sz: 50 }) + '</button>';
            }).join('') : kosong('Tidak ada subkegiatan untuk filter ini.')) + '</div></div><div id="formReal"></div></div>';
        }
        ctx.el.innerHTML = html;
        ctx.on('change', '[data-bulan]', function (e, s) { st.bulan = s.value; Router.tampilkan({ redup: true }); });
        ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-bid]', function (e, b) { st.bidang = b.getAttribute('data-bid'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-sd]', function (e, b) { st.sd = b.getAttribute('data-sd'); Router.tampilkan({ diam: true }); });
        ctx.on('input', '[data-cari]', R.debounce(function (e) { st.cari = e.target.value; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 20); }, 250));
        ctx.on('click', '[data-sub]', function (e, b) { st.pilih = b.getAttribute('data-sub'); $$('.item-sub', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarForm(ctx, d, st); if (innerWidth < 1100) $('#formReal', ctx.el).scrollIntoView({ behavior: 'smooth' }); });
        if (st.tab !== 'iku' || !bisaIku) gambarForm(ctx, d, st); else pasangIku(ctx, d);
      });
    }
  });
  function gambarForm(ctx, d, st) {
    var el = $('#formReal', ctx.el); if (!el) return;
    formRealisasiSub(el, d, st.pilih, { kunciList: ['real.list', filtReal()], detail: true,
      gantiBulan: function (m) { st.bulan = String(m); Router.tampilkan({ redup: true }); },
      selesai: function () { Router.tampilkan({ diam: true }); } });
  }
  /* Form realisasi satu subkegiatan untuk satu bulan. Dipakai di menu Input Realisasi dan di jendela Detail Subkegiatan.
   * o: { kunciList: [aksi, payload] real.list yang dipakai, gantiBulan(m), selesai(), detail: tampilkan tombol Detail } */
  function formRealisasiSub(el, d, idSub, o) {
    var s = d.subs.filter(function (x) { return x.id === idSub; })[0];
    if (!s) { el.innerHTML = '<div class="kartu">' + kosong(idSub ? 'Subkegiatan ini tidak ada di daftar realisasi Anda.' : 'Pilih subkegiatan di sebelah kiri.', 'realisasi') + '</div>'; return; }
    var b = s.baris || {}, p = peran(), status = b.status || '';
    var kunciStatus = ['Menunggu Verifikasi', 'Terverifikasi', 'Terkunci', 'Diajukan'].indexOf(status) > -1;
    var bolehUbah = !d.terkunci && (p === 'superadmin' || !kunciStatus || (p === 'kabid' && status === 'Diajukan') || (p === 'keuangan' && ['Diajukan', 'Menunggu Verifikasi'].indexOf(status) > -1)) || p === 'superadmin';
    var fisikRO = p === 'keuangan' || !bolehUbah, keuRO = ['keuangan', 'superadmin'].indexOf(p) < 0 || !bolehUbah || !!s.keuRinci;
    var wil = b.wilayah || s.wilayah || '', dis = wil.split('.')[0];
    var bulanIsi = {}; s.bulanIsi.forEach(function (x) { bulanIsi[x.b] = x.st; });
    var fisik = b.fisik !== undefined && b.fisik !== '' ? b.fisik : s.sebelum.fisik;
    var label = p === 'operator' ? 'Ajukan ke Kabid' : p === 'kabid' ? 'Ajukan ke Kasubag' : p === 'superadmin' ? 'Simpan & Verifikasi' : 'Ajukan';
    var html = '<div class="kartu" style="padding:0"><div style="padding:16px 20px;border-bottom:1px solid var(--border);background:var(--surface);border-radius:12px 12px 0 0"><div class="baris antara"><span class="kode tebal" style="color:var(--primary)">' + esc(s.kode) + '</span>' + (s.sumberDana[0] ? '<span class="chip garis">' + ikon('dompet', 'kcl') + 'Sumber Dana: ' + esc(s.sumberDana.join(', ')) + '</span>' : '') + R.statusChip(status) + '</div><h3 style="font-size:17px;margin-top:6px">' + esc(s.uraian) + '</h3><div class="baris antara" style="gap:8px"><div class="kecil muted">' + esc(s.namaBidang) + (s.indikator ? ' · Indikator: ' + esc(s.indikator.nama) : '') + '</div>' + (o.detail ? '<button type="button" class="btn kcl" data-ke-detail>' + ikon('mata') + 'Detail & rincian belanja</button>' : '') + '</div></div>' +
      '<form style="padding:18px 20px" class="grid" id="fReal" novalidate>' +
      (status === 'Dikembalikan' && b.catatanVer ? '<div class="peringatan-k">' + ikon('kembali') + '<div><b>Dikembalikan verifikator:</b> ' + esc(b.catatanVer) + '</div></div>' : '') +
      s.arahan.map(function (a) { return '<div class="arahan">' + ikon('catatan') + '<div><b>Arahan ' + esc(a.dari) + ':</b> ' + esc(a.isi) + '</div></div>'; }).join('') +
      '<div><span class="lbl">Pilih Bulan Pelaporan</span><div class="bulan-pil" style="margin-top:6px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return '<button type="button" data-ganti-bulan="' + m + '" class="' + (bulanIsi[m] ? 'isi ' : '') + (bulanIsi[m] === 'Dikembalikan' ? 'kembali ' : '') + (m === d.bulan ? 'aktif' : '') + '" title="' + esc(bulanIsi[m] || 'Belum diisi') + '">' + F.BLN[m] + '</button>'; }).join('') + '</div></div>' +
      '<div class="kotak-banding"><div class="baris antara" style="margin-bottom:8px"><b class="kecil">Perbandingan Target & Pagu Anggaran</b>' + (s.pagu !== s.paguAwal || s.target !== s.targetAwal ? '<span class="chip menunggu">Revisi Anggaran Aktif</span>' : '') + '</div><div class="grid g3" style="gap:8px">' +
      '<div class="sel"><small>Target Sebelum Perubahan</small><b>' + esc(s.targetAwal + ' ' + s.satuan) + '</b></div><div class="sel"><small>Target Setelah Perubahan</small><b style="color:var(--primary)">' + esc(s.target + ' ' + s.satuan) + '</b></div><div class="sel"><small>Selisih Target</small><b>' + (s.target - s.targetAwal ? (s.target > s.targetAwal ? '+' : '') + (s.target - s.targetAwal) + ' ' + esc(s.satuan) : '–') + '</b></div>' +
      '<div class="sel"><small>Pagu Sebelum Perubahan</small><b>' + F.rp(s.paguAwal) + '</b></div><div class="sel"><small>Pagu Setelah Perubahan</small><b style="color:var(--primary)">' + F.rp(s.pagu) + '</b></div><div class="sel"><small>Kumulatif Realisasi / Serapan</small><b>' + F.rpR(s.keuKum) + ' · ' + F.pct(s.serapan) + '</b></div></div></div>' +
      '<div class="grid g2"><div class="field"><label>Realisasi Output (kumulatif)</label><div class="ikut-satuan"><input name="output" inputmode="decimal" value="' + esc(b.output !== undefined ? b.output : '') + '" placeholder="' + esc(s.sebelum.output) + '"' + (fisikRO ? ' readonly' : '') + '><span>' + esc(s.satuan || '-') + '</span></div><span class="bantu">Bulan lalu: ' + esc(s.sebelum.output) + ' ' + esc(s.satuan) + '</span></div>' +
      '<div class="field"><label>Realisasi Keuangan bulan ini (SP2D)</label><div class="ikut-satuan"><input name="keu" inputmode="numeric" value="' + esc(b.keu ? F.ribuan(b.keu) : '') + '" placeholder="0"' + (keuRO ? ' readonly' : '') + '><span>' + (keuRO ? ikon('gembok', 'kcl') : 'Rp') + '</span></div><span class="bantu">' + (s.keuRinci ? 'Jumlah dari realisasi per kode rekening (Detail → Rincian Belanja)' : keuRO ? 'Diisi Operator Keuangan/PPK' : 'Sisa pagu: ' + F.rp(s.pagu - s.keuKum + (+b.keu || 0))) + '</span></div></div>' +
      '<div class="field"><div class="baris antara"><label>Progres Fisik kumulatif (%)</label><span class="baris" style="gap:4px"><input name="fisik" type="number" min="0" max="100" step="0.1" value="' + esc(fisik) + '" style="width:90px;text-align:center"' + (fisikRO ? ' readonly' : '') + '>%</span></div><input type="range" min="0" max="100" step="0.5" value="' + esc(fisik || 0) + '" data-geser' + (fisikRO ? ' disabled' : '') + '><span class="bantu">Bulan lalu: ' + esc(s.sebelum.fisik) + '% · nilai tidak boleh turun tanpa catatan kendala</span></div>' +
      '<div class="grid g2"><div class="field"><label>Distrik</label><select name="distrik"' + (fisikRO ? ' disabled' : '') + '>' + R.opsi(distrikList().map(function (x) { return { v: x.kode, l: 'Distrik ' + x.distrik }; }), dis, '— pilih —') + '</select></div><div class="field"><label>Kampung / Kelurahan</label><select name="wilayah"' + (fisikRO ? ' disabled' : '') + '></select></div></div>' +
      '<div class="field"><label>Catatan Kendala & Tindak Lanjut</label><textarea name="kendala" rows="3"' + (fisikRO ? ' readonly' : '') + ' placeholder="Contoh: material tertunda karena cuaca; sudah tiba di lokasi.">' + esc(b.kendala || '') + '</textarea></div>' +
      '<div class="field"><label>Bukti Dokumentasi Lapangan (Geotagging)</label><span class="bantu">Foto dikompres otomatis (maks. 1600 px) dan dilengkapi koordinat GPS perangkat. Minimal 1 bukti sebelum diajukan.</span>' +
      (bolehUbah && p !== 'keuangan' ? '<div class="baris" style="gap:8px;margin-top:6px"><select name="jenisBukti" style="width:auto">' + R.opsi(B().konstanta.jenisBukti, 'Foto') + '</select><label class="unggah-zona flex1" style="padding:14px">' + ikon('kamera') + ' <b>Ambil Foto / Pilih Berkas</b><br><small class="muted">JPG, PNG, atau PDF · bisa beberapa sekaligus</small><input type="file" accept="image/*,application/pdf" capture="environment" multiple hidden data-unggah></label></div>' : '') +
      '<div class="galeri" id="galeri" style="margin-top:8px"></div></div>' +
      (bolehUbah ? '<div class="kaki-form">' + (p !== 'keuangan' && status !== 'Dikembalikan' ? '' : '') + '<button type="button" class="btn" data-simpan="draf">' + ikon('simpan') + (p === 'keuangan' ? 'Simpan Realisasi Keuangan' : 'Simpan Draf') + '</button>' + (p !== 'keuangan' || status === 'Draf' || !status ? '<button type="button" class="btn utama" data-simpan="ajukan">' + ikon('kirim') + label + '</button>' : '') + '</div>' : '<p class="kecil muted">' + ikon('gembok', 'kcl') + ' Data berstatus ' + esc(status) + ' — tidak dapat diubah.</p>') +
      (b.oleh ? '<p class="kecil muted" style="margin:0">Terakhir diubah ' + esc(F.tgl(b.waktu)) + ' oleh ' + esc(b.oleh) + '</p>' : '') + '</form></div>';
    el.innerHTML = html;
    var f = $('#fReal', el);
    var isiKp = function () { $('[name=wilayah]', f).innerHTML = R.opsi(kampungList($('[name=distrik]', f).value).map(function (k) { return { v: k.kode, l: k.kampung }; }), wil, '(seluruh distrik)'); };
    isiKp(); $('[name=distrik]', f).onchange = isiKp;
    var rng = $('[data-geser]', f), nf = $('[name=fisik]', f);
    rng.oninput = function () { nf.value = rng.value; }; nf.oninput = function () { rng.value = nf.value; };
    var inKeu = $('[name=keu]', f); inKeu.oninput = function () { var v = inKeu.value.replace(/\D/g, ''); inKeu.value = v ? F.ribuan(v) : ''; };
    $$('[data-ganti-bulan]', f).forEach(function (x) { x.onclick = function () { o.gantiBulan(+x.getAttribute('data-ganti-bulan')); }; });
    var keDetail = $('[data-ke-detail]', el); if (keDetail) keDetail.onclick = function () { detailSub(s.id, 'bulan'); };
    var muatGaleri = function (idR) {
      var g = $('#galeri', f); if (!idR) { g.innerHTML = '<span class="kecil muted">Belum ada bukti.</span>'; return; }
      Q('bukti.list', { tahun: '', idRujukan: idR }).then(function (list) { if (!g.isConnected) return; galeri(g, list, bolehUbah && p !== 'keuangan'); }, function () { });
    };
    muatGaleri(b.id);
    var payload = function (aksi) {
      var dd = R.formData(f);
      return { tahun: '', bulan: d.bulan, idSub: s.id, idIndikator: s.indikator ? s.indikator.id : '', output: fisikRO ? undefined : dd.output, fisik: fisikRO ? undefined : dd.fisik, keu: keuRO ? undefined : String(dd.keu || '').replace(/\D/g, ''),
        wilayah: fisikRO ? undefined : (dd.wilayah || dd.distrik), kendala: fisikRO ? undefined : dd.kendala, aksi: aksi };
    };
    var simpan = function (aksi, tombol, tanpaRender) {
      var pl = payload(aksi);
      if (tombol) tombol.classList.add('sibuk');
      return T('real.simpan', pl, { sesudah: [o.kunciList].concat(b.id ? [['bukti.list', { tahun: '', idRujukan: b.id }]] : []) }).then(function (r) {
        if (tombol) tombol.classList.remove('sibuk');
        if (!tanpaRender) { R.toast(aksi === 'ajukan' ? 'Data diajukan (' + r.status + ').' : 'Draf tersimpan.', 'ok'); o.selesai(aksi, r); }
        return r;
      }, function (er) {
        if (tombol) tombol.classList.remove('sibuk');
        if (er.code === 'JARINGAN' && aksi === 'draf') { R.Outbox.tambah('real.simpan', pl, s.kode + ' ' + F.BULAN[d.bulan]); R.toast('Tidak terhubung. Draf disimpan di perangkat ini dan dikirim otomatis saat koneksi pulih.', 'galat', 7000); return null; }
        R.tampilGalat(er, f); throw er;
      });
    };
    $$('[data-simpan]', f).forEach(function (t) { t.onclick = function () { simpan(t.getAttribute('data-simpan'), t).catch(function () { }); }; });
    var inUp = $('[data-unggah]', f);
    if (inUp) inUp.onchange = function () {
      var berkas = Array.prototype.slice.call(inUp.files); inUp.value = ''; if (!berkas.length) return;
      var jenis = $('[name=jenisBukti]', f).value, g = $('#galeri', f);
      var pastikanBaris = b.id ? Promise.resolve(b.id) : simpan('draf', null, true).then(function (r) { if (!r) throw new Error('offline'); b.id = r.id; return r.id; });
      var lok = R.foto.lokasi();
      pastikanBaris.then(function (idR) {
        return berkas.reduce(function (pr, file) {
          return pr.then(function () {
            var ph = document.createElement('div'); ph.className = 'foto'; ph.innerHTML = '<span class="jalan">Mengunggah…</span>'; g.appendChild(ph);
            return Promise.all([R.foto.kompres(file), lok]).then(function (h) {
              var k = h[0], pos = h[1];
              return T('bukti.unggah', { tahun: '', tabel: 'Realisasi', idRujukan: idR, jenis: jenis, base64: k.base64, mime: k.mime, nama: k.nama, lat: pos ? pos.lat : '', lng: pos ? pos.lng : '', tanggalAmbil: new Date(file.lastModified || Date.now()).toISOString().slice(0, 10) }, { batasMs: 120000 });
            }).then(function () { ph.remove(); }, function (er) { ph.remove(); R.tampilGalat(er); });
          });
        }, Promise.resolve()).then(function () { R.toast(berkas.length + ' bukti diunggah.', 'ok'); o.selesai('bukti'); });
      }).catch(function () { });
    };
  }
  /* galeri bukti: gambar diambil sebagai data URL (berkas Drive tidak publik) */
  function galeri(g, list, bolehHapus) {
    if (!list.length) { g.innerHTML = '<span class="kecil muted">Belum ada bukti.</span>'; return; }
    g.innerHTML = list.map(function (x) { return '<button type="button" class="foto" data-bukti="' + esc(x.id) + '" title="' + esc(x.jenis + ' · ' + x.nama) + '"><span class="jalan">' + ikon(/\.pdf$/i.test(x.nama) ? 'pdf' : 'kamera') + '</span>' + (x.lat ? '<span class="gps">' + ikon('pin') + '</span>' : '') + '<span class="tg">' + esc(F.tgl(x.tanggal)) + '</span></button>'; }).join('');
    $$('[data-bukti]', g).forEach(function (el, i) {
      var x = list[i];
      if (!/\.pdf$/i.test(x.nama)) Q('bukti.ambil', { tahun: '', id: x.id, kecil: true }, { ttl: 6e5 }).then(function (r) { if (r && r.dataUrl) { var sp = $('.jalan', el); if (sp) sp.remove(); var im = document.createElement('img'); im.alt = x.jenis; im.src = r.dataUrl; el.insertBefore(im, el.firstChild); } }, function () { });
      el.onclick = function () { lihatBukti(x, bolehHapus); };
    });
  }
  function lihatBukti(x, bolehHapus) {
    var m = R.modal({ judul: x.jenis + ' · ' + x.nama, lebar: true, isi: '<div data-isi class="kosong">Memuat…</div><div class="baris kecil muted">' + ikon('pin') + (x.lat ? '<a href="https://www.google.com/maps?q=' + x.lat + ',' + x.lng + '" target="_blank" rel="noopener">' + x.lat + ', ' + x.lng + '</a>' : 'Tanpa koordinat') + ' · Diambil ' + esc(F.tgl(x.tanggal)) + ' · Diunggah ' + esc(x.oleh) + '</div>',
      tombol: (bolehHapus ? [{ teks: 'Hapus', kelas: 'bahaya', ikon: 'hapus', klik: function () { return T('bukti.hapus', { tahun: '', id: x.id }).then(function () { R.toast('Bukti dihapus.', 'ok'); Router.tampilkan({ diam: true }); }); } }] : []).concat([{ teks: 'Tutup', tutup: true }]) });
    Q('bukti.ambil', { tahun: '', id: x.id }, { ttl: 6e5 }).then(function (r) {
      var el = $('[data-isi]', m.el); if (!el) return;
      if (!r.dataUrl) { el.innerHTML = r.url ? '<a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener">Buka di Google Drive</a>' : 'Berkas tidak tersedia.'; return; }
      el.className = ''; el.innerHTML = /pdf/.test(r.mime) ? '<iframe src="' + r.dataUrl + '" style="width:100%;height:65vh;border:0" title="Pratinjau PDF"></iframe>' : '<img src="' + r.dataUrl + '" alt="' + esc(x.jenis) + '" style="max-width:100%;max-height:65vh;display:block;margin:auto;border-radius:10px">';
    }, function (er) { var el = $('[data-isi]', m.el); if (el) el.textContent = er.message; });
  }
  function gambarIku(d) {
    var tw = Math.ceil(d.bulan / 3);
    return '<div class="kartu"><div class="judul-kartu"><div><h3>Capaian Indikator Kinerja (IKU/IKD) · ' + F.BULAN[d.bulan] + ' ' + esc(d.tahun) + '</h3><p>Isi realisasi indikator pada bulan akhir triwulan (Mar, Jun, Sep, Des). Capaian dihitung otomatis sesuai polaritas.</p></div></div>' +
      (d.bulan % 3 ? '<div class="arahan mb">' + ikon('info') + 'Bulan ini bukan akhir triwulan. Pilih ' + F.BULAN[tw * 3] + ' untuk pelaporan Triwulan ' + F.ROMAWI[tw] + '.</div>' : '') +
      tbl(['Indikator', 'Jenis', 'Target', 'Realisasi', 'Status', ''], d.iku.map(function (i) {
        var b = i.baris || {}, ro = ['Menunggu Verifikasi', 'Terverifikasi', 'Terkunci'].indexOf(b.status) > -1 && peran() !== 'superadmin';
        return '<tr data-iku="' + esc(i.id) + '">' + td('Indikator', '<b style="font-weight:500">' + esc(i.nama) + '</b><div class="kecil muted">' + esc(namaBidang(i.bidang)) + ' · Polaritas ' + esc(i.polaritas) + (b.catatanVer && b.status === 'Dikembalikan' ? '<br><span style="color:var(--danger)">Dikembalikan: ' + esc(b.catatanVer) + '</span>' : '') + '</div>') +
          td('Jenis', '<span class="chip menunggu">' + esc(i.jenis) + '</span>') + td('Target', esc(i.target + ' ' + i.satuan), 1) +
          td('Realisasi', '<input name="v" inputmode="decimal" value="' + esc(b.output !== undefined ? b.output : '') + '" style="width:110px;text-align:right"' + (ro ? ' readonly' : '') + '>', 1) + td('Status', R.statusChip(b.status)) +
          td('', ro ? '' : '<div class="baris" style="gap:4px;justify-content:flex-end"><button class="btn kcl" data-iku-simpan="draf">Simpan</button><button class="btn kcl utama" data-iku-simpan="ajukan">Ajukan</button></div>') + '</tr>';
      })) + '</div>';
  }
  function pasangIku(ctx, d) {
    ctx.on('click', '[data-iku-simpan]', function (e, b) {
      var tr = b.closest('tr'), id = tr.getAttribute('data-iku'), v = $('[name=v]', tr).value;
      b.classList.add('sibuk');
      T('real.simpan', { tahun: '', bulan: d.bulan, idIndikator: id, output: v, aksi: b.getAttribute('data-iku-simpan') }, { sesudah: [['real.list', filtReal()]] })
        .then(function (r) { R.toast('Capaian tersimpan (' + r.status + ').', 'ok'); Router.tampilkan({ diam: true }); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); });
    });
  }

  /* ===================================================================
   * SPM URUSAN PERUMAHAN RAKYAT
   * ================================================================= */
  Router.daftar('spm', {
    judul: 'SPM Perumahan',
    muat: function () { var s = HST('spm', { distrik: '' }); return [['spm.list', { tahun: '', distrik: s.distrik }]]; },
    render: function (ctx) {
      var st = HST('spm');
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], ubah = bisa('superadmin', 'kabid', 'operator');
        var html = kepala('SPM Urusan Perumahan Rakyat', 'Pemantauan capaian Standar Pelayanan Minimal bidang perumahan rakyat Kabupaten Kaimana · Tahun ' + esc(d.tahun),
          (Router.bolehBuka('laporan') ? '<a class="btn" href="#/laporan">' + ikon('laporan') + 'Laporan SPM</a>' : '') + '<button class="btn" data-xls>' + ikon('tabel') + 'Unduh Excel</button>' + (ubah ? '<button class="btn utama" data-tambah>' + ikon('tambah') + 'Tambah Data SPM</button>' : ''));
        html += '<div class="grid g2 mb">' + d.perJenis.map(function (j, i) {
          return '<div class="kartu"><div class="baris" style="align-items:center;gap:16px"><div class="flex1"><div class="baris" style="gap:10px;margin-bottom:10px"><span class="ikon-kpi" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center;background:' + (i ? '#C6E9F8' : 'var(--mint)') + ';color:var(--sidebar)">' + ikon(i ? 'gedung' : 'rumah') + '</span><span class="kecil">Jenis Layanan ' + esc(j.kode) + '</span></div><h3 style="font-size:16px">' + esc(j.jenis.replace(/^./, function (c) { return c.toUpperCase(); })) + '</h3>' +
            '<div style="margin-top:10px"><b style="font-size:26px;color:var(--primary)" class="n">' + j.terlayani + ' dari ' + j.sasaran + ' ' + esc(j.satuan) + '</b> <span class="muted kecil">terlayani</span></div></div>' + G.cincin(j.persen, { sz: 108, w: 11, fs: 20 }) + '</div></div>';
        }).join('') + '</div>';
        html += '<div class="kartu biru mb"><div class="judul-kartu"><div><h3>Data Capaian SPM per Distrik & Kampung</h3><p>Rekapitulasi layanan rumah layak huni berdasarkan verifikasi lapangan</p></div>' + R.pilSelect('distrik', [{ v: '', l: 'Filter Distrik: Semua' }].concat(distrikList().map(function (x) { return { v: x.kode, l: x.distrik }; })), st.distrik) + '</div>' +
          tbl(['Distrik', 'Kampung', 'Jenis Layanan', { l: 'Sasaran', n: 1 }, { l: 'Terlayani', n: 1 }, '% Capaian', 'Bukti', 'Status', ''], d.rows.map(function (r) {
            return '<tr>' + td('Distrik', '<b style="font-weight:500">' + esc(r.distrik) + '</b>') + td('Kampung', esc(r.kampung || '–')) + td('Jenis Layanan', esc(r.jenis)) + td('Sasaran', r.sasaran + ' ' + esc(r.satuan), 1) + td('Terlayani', r.terlayani + ' ' + esc(r.satuan), 1) +
              td('% Capaian', '<div class="baris" style="gap:8px;flex-wrap:nowrap"><div class="bar" style="width:90px"><i style="width:' + Math.min(100, r.persen) + '%"></i></div><span class="n">' + F.pct(r.persen, 0) + '</span></div>') + td('Bukti', '📎 ' + r.bukti) + td('Status', R.statusChip(r.status)) +
              td('', ubah ? '<button class="ikon-btn" data-edit="' + esc(r.id) + '" aria-label="Buka">' + ikon('edit') + '</button>' : '<button class="ikon-btn" data-edit="' + esc(r.id) + '" aria-label="Lihat">' + ikon('mata') + '</button>') + '</tr>';
          })) + '</div>';
        html += '<div class="kartu"><div class="judul-kartu"><div><h3>Capaian SPM per Distrik</h3><p>Persentase realisasi layanan perumahan rakyat di ' + d.perDistrik.length + ' distrik Kabupaten Kaimana</p></div><span class="chip menunggu">Tahun Anggaran ' + esc(d.tahun) + '</span></div>' +
          G.hbar(d.perDistrik.map(function (x) { return { l: 'Distrik ' + x.nama, v: x.persen, t: x.sasaran ? F.pct(x.persen, 0) : '–' }; }), { maks: 100 }) + '</div>';
        ctx.el.innerHTML = html;
        pasangFilter(ctx, st);
        ctx.on('click', '[data-tambah]', function () { formSpm(null, ubah); });
        ctx.on('click', '[data-edit]', function (e, b) { formSpm(d.rows.filter(function (r) { return r.id === b.getAttribute('data-edit'); })[0], ubah); });
        ctx.on('click', '[data-xls]', function () { R.ekspor.excel('spm-perumahan-' + d.tahun, 'Capaian SPM Perumahan Rakyat Tahun ' + d.tahun, ['Distrik', 'Kampung', 'Jenis Layanan', 'Sasaran', 'Terlayani', 'Satuan', '% Capaian', 'Status'], d.rows.map(function (r) { return [r.distrik, r.kampung, r.jenis, r.sasaran, r.terlayani, r.satuan, r.persen, r.status]; })); });
      });
    }
  });
  function formSpm(r, ubah) {
    r = r || {}; var dis = (r.wilayah || '').split('.')[0], kunci = ['Menunggu Verifikasi', 'Terverifikasi', 'Terkunci'].indexOf(r.status) > -1 && peran() !== 'superadmin', ro = !ubah || kunci || (r.status === 'Diajukan' && peran() === 'operator');
    var label = peran() === 'operator' ? 'Ajukan ke Kabid' : peran() === 'kabid' ? 'Ajukan ke Kasubag' : 'Simpan & Verifikasi';
    var m = R.modal({ judul: r.id ? 'Data SPM · ' + r.jenis : 'Tambah Data SPM', lebar: true, isi: (r.status === 'Dikembalikan' && r.catatanVer ? '<div class="peringatan-k">' + ikon('kembali') + '<span><b>Dikembalikan:</b> ' + esc(r.catatanVer) + '</span></div>' : '') +
      '<form class="grid g2" novalidate><div class="field" style="grid-column:1/-1"><label>Jenis layanan SPM</label><select name="jenis"' + (ro || r.id ? ' disabled' : '') + '>' + R.opsi(B().konstanta.jenisSpm, r.jenis) + '</select></div>' +
      '<div class="field"><label>Distrik</label><select name="distrik"' + (ro || r.id ? ' disabled' : '') + '>' + R.opsi(distrikList().map(function (x) { return { v: x.kode, l: x.distrik }; }), dis, '— pilih —') + '</select></div><div class="field"><label>Kampung</label><select name="wilayah"' + (ro || r.id ? ' disabled' : '') + '></select></div>' +
      '<div class="field"><label>Jumlah sasaran (KK/Unit)</label><input name="sasaran" inputmode="numeric" value="' + esc(r.sasaran || '') + '"' + (ro ? ' readonly' : '') + '></div><div class="field"><label>Terlayani</label><input name="terlayani" inputmode="numeric" value="' + esc(r.terlayani !== undefined ? r.terlayani : '') + '"' + (ro ? ' readonly' : '') + '></div>' +
      '<div class="field" style="grid-column:1/-1"><label>Daftar penerima / bukti (wajib sebelum diajukan, F-42)</label>' + (r.id && !ro ? '<div class="baris" style="gap:8px"><select name="jenisBukti" style="width:auto">' + R.opsi(['Daftar Penerima', 'Foto', 'Berita Acara', 'Dokumen Legal'], 'Daftar Penerima') + '</select><label class="btn">' + ikon('unggah') + 'Unggah berkas<input type="file" accept="image/*,application/pdf" multiple hidden data-unggah></label></div>' : (!r.id ? '<span class="bantu">Simpan draf dulu, lalu unggah daftar penerima.</span>' : '')) + '<div class="galeri" data-galeri style="margin-top:8px"></div></div></form>',
      tombol: ro ? [{ teks: 'Tutup', tutup: true }] : [{ teks: 'Batal', tutup: true }, { teks: 'Simpan Draf', ikon: 'simpan', klik: function () { return kirim('draf'); } }].concat(r.id ? [{ teks: label, kelas: 'utama', ikon: 'kirim', klik: function () { return kirim('ajukan'); } }] : []) });
    var f = $('form', m.el);
    var isiKp = function () { $('[name=wilayah]', f).innerHTML = R.opsi(kampungList($('[name=distrik]', f).value).map(function (k) { return { v: k.kode, l: k.kampung }; }), r.wilayah, '(tingkat distrik)'); };
    isiKp(); $('[name=distrik]', f).onchange = isiKp;
    var g = $('[data-galeri]', f), muatG = function () { if (r.id) Q('bukti.list', { tahun: '', idRujukan: r.id }).then(function (l) { galeri(g, l, !ro); }); };
    muatG();
    var kirim = function (aksi) { var d = R.formData(f); return T('spm.simpan', { tahun: '', id: r.id || '', jenis: r.jenis || d.jenis, wilayah: r.wilayah || d.wilayah || d.distrik, sasaran: d.sasaran, terlayani: d.terlayani, aksi: aksi }).then(function (x) { R.toast(aksi === 'ajukan' ? 'Data SPM diajukan (' + x.status + ').' : 'Draf SPM tersimpan. Unggah daftar penerima lalu ajukan.', 'ok'); Router.muatUlang(); if (!r.id) { r.id = x.id; } }); };
    var up = $('[data-unggah]', f);
    if (up) up.onchange = function () {
      var files = Array.prototype.slice.call(up.files); up.value = ''; var jenis = $('[name=jenisBukti]', f).value;
      files.reduce(function (p, file) { return p.then(function () { return Promise.all([R.foto.kompres(file), R.foto.lokasi()]).then(function (h) { return T('bukti.unggah', { tahun: '', tabel: 'SPM_Perumahan', idRujukan: r.id, jenis: jenis, base64: h[0].base64, mime: h[0].mime, nama: h[0].nama, lat: h[1] ? h[1].lat : '', lng: h[1] ? h[1].lng : '' }, { batasMs: 120000 }); }); }); }, Promise.resolve())
        .then(function () { R.toast('Bukti diunggah.', 'ok'); muatG(); }, galatAksi);
    };
  }

  /* ===================================================================
   * VERIFIKASI (Kasubag) / PEMERIKSAAN (Kabid)
   * ================================================================= */
  Router.daftar('verifikasi', {
    judul: 'Verifikasi',
    muat: function () { var s = HST('verifikasi', { kat: '', bidang: '', riwayat: false, pilih: '', cek: {} }); return [['verif.antrean', { tahun: '', semua: s.riwayat }]]; },
    render: function (ctx) {
      var st = HST('verifikasi');
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], kabid = d.mode === 'kabid';
        var kats = ['Realisasi', 'Keuangan', 'IKU', 'SPM'], hitung = {}; d.item.forEach(function (i) { hitung[i.kategori] = (hitung[i.kategori] || 0) + 1; });
        var item = d.item.filter(function (i) { return (!st.kat || i.kategori === st.kat) && (!st.bidang || i.bidang === st.bidang); });
        var tunggu = kabid ? 'Diajukan' : 'Menunggu Verifikasi';
        if (!item.some(function (i) { return i.id === st.pilih; })) st.pilih = item[0] ? item[0].id : '';
        Object.keys(st.cek).forEach(function (k) { if (!item.some(function (i) { return i.id === k && i.status === tunggu; })) delete st.cek[k]; });
        var html = kepala(kabid ? 'Pemeriksaan Kabid' : 'Verifikasi Data Kinerja & Keuangan', kabid ? 'Periksa data yang diajukan operator bidang Anda, lalu ajukan ke Kasubag Perencanaan atau kembalikan dengan catatan.' : 'Tinjau, bandingkan, dan setujui usulan realisasi fisik, keuangan, capaian IKU, serta SPM Perumahan.',
          '<label class="cek btn">' + '<input type="checkbox" data-riwayat' + (st.riwayat ? ' checked' : '') + '> Tampilkan riwayat</label>' + (bisa('superadmin') ? R.pilSelect('bidang', bidOps('Semua bidang'), st.bidang) : '') + '<button class="btn" data-rekap>' + ikon('unduh') + 'Unduh Rekap</button>');
        html += '<div class="chip-grup mb"><button data-kat="" class="' + (!st.kat ? 'aktif' : '') + '">Semua (' + d.item.length + ')</button>' + kats.map(function (k) { return hitung[k] ? '<button data-kat="' + k + '" class="' + (st.kat === k ? 'aktif' : '') + '">' + k + ' (' + hitung[k] + ')</button>' : ''; }).join('') + '</div>';
        html += '<div class="verif"><div>' + tbl([{ h: '<input type="checkbox" data-semua aria-label="Pilih semua">' }, 'Kegiatan / Sub-kegiatan', 'Kategori', 'Unit Kerja', 'Nilai / Capaian', 'Status'], item.map(function (i) {
          var nilai = i.kategori === 'SPM' ? F.pct(i.nilai.persen) + ' Terlayani' : i.kategori === 'Keuangan' ? F.rp(i.nilai.keu) : i.kategori === 'IKU' ? esc(i.nilai.output + ' ' + i.nilai.satuan) : F.pct(i.nilai.fisik) + ' Fisik' + (i.nilai.keu ? '<div class="kecil muted">' + F.rpR(i.nilai.keu) + '</div>' : '');
          return '<tr class="' + (i.id === st.pilih ? 'pilih' : '') + '" data-pilih="' + esc(i.id) + '" style="cursor:pointer">' + td('', i.status === tunggu ? '<input type="checkbox" data-cek="' + esc(i.id) + '"' + (st.cek[i.id] ? ' checked' : '') + ' aria-label="Pilih">' : '') +
            td('Kegiatan', '<b style="font-weight:500">' + esc(i.judul) + '</b><div class="kecil muted">' + esc(i.wilayah) + ' · ' + esc(i.periode) + ' · ' + esc(F.tgl(i.waktu)) + '</div>') + td('Kategori', esc(i.kategori)) + td('Unit Kerja', esc(i.namaBidang)) + td('Nilai', nilai) + td('Status', R.statusChip(i.status)) + '</tr>';
        }), 'tbl-kartu') + '</div><div class="detail-panel" id="detailVerif"></div></div>';
        var nCek = Object.keys(st.cek).length;
        if (nCek) html += '<div class="bilah-massal">' + ikon('cek') + '<span>' + nCek + ' data terpilih</span><button class="btn utama" data-massal>' + (kabid ? 'Ajukan ' + nCek + ' ke Kasubag' : 'Setujui ' + nCek + ' data terpilih') + '</button></div>';
        ctx.el.innerHTML = html;
        var gambarDetail = function () {
          var i = item.filter(function (x) { return x.id === st.pilih; })[0], el = $('#detailVerif', ctx.el);
          if (!i) { el.innerHTML = '<div class="kartu">' + kosong(kabid ? 'Tidak ada data yang menunggu pemeriksaan Anda.' : 'Antrean verifikasi kosong. 🎉', 'verif') + '</div>'; return; }
          var sebelum = i.sebelum, nil = i.nilai, banding = '';
          if (i.kategori === 'SPM') banding = '<div class="grid g2" style="gap:8px"><div class="kotak-banding"><small class="muted kecil">Sasaran</small><div class="tebal" style="font-size:20px">' + nil.sasaran + ' ' + esc(nil.satuan) + '</div></div><div class="kotak-banding" style="background:var(--info-bg)"><small class="muted kecil">Terlayani</small><div class="tebal" style="font-size:20px;color:var(--primary)">' + nil.terlayani + ' ' + esc(nil.satuan) + '</div><small>' + F.pct(nil.persen) + '</small></div></div>';
          else if (i.kategori === 'IKU') banding = '<div class="grid g2" style="gap:8px"><div class="kotak-banding"><small class="muted kecil">Target</small><div class="tebal" style="font-size:20px">' + esc(nil.target) + '</div></div><div class="kotak-banding" style="background:var(--info-bg)"><small class="muted kecil">Realisasi</small><div class="tebal" style="font-size:20px;color:var(--primary)">' + esc(nil.output + ' ' + nil.satuan) + '</div></div></div>';
          else banding = '<div class="grid g2" style="gap:8px"><div class="kotak-banding"><small class="muted kecil">Sebelum' + (sebelum ? ' (' + F.BLN[sebelum.bulan] + ')' : '') + '</small><div class="tebal" style="font-size:20px">' + (sebelum ? F.pct(sebelum.fisik) : '–') + '</div><small class="muted">' + (sebelum ? esc(sebelum.output) + ' dari ' + esc(nil.target) + ' ' + esc(nil.satuan) : 'Belum ada') + '</small></div>' +
            '<div class="kotak-banding" style="background:var(--info-bg)"><small class="muted kecil">Sesudah (' + F.BLN[i.bulan] + ')</small><div class="tebal" style="font-size:20px;color:var(--primary)">' + F.pct(nil.fisik) + '</div><small style="color:var(--mint-line)">' + (sebelum ? (nil.fisik - sebelum.fisik >= 0 ? '+' : '') + F.des(nil.fisik - sebelum.fisik) + '% · ' : '') + esc(nil.output) + ' ' + esc(nil.satuan) + '</small></div></div>' + (nil.keu ? '<div class="kotak-banding"><small class="muted kecil">Realisasi keuangan bulan ini</small><div class="tebal">' + F.rp(nil.keu) + '</div></div>' : '');
          el.innerHTML = '<div class="kartu" style="padding:0"><div style="padding:16px 18px;border-bottom:1px solid var(--border);background:var(--surface);border-radius:12px 12px 0 0">' + R.statusChip(i.status) + '<h3 style="font-size:16px;margin-top:6px">' + esc(i.judul) + '</h3></div><div style="padding:16px 18px" class="grid">' +
            '<div class="kotak-banding grid g2" style="gap:8px"><div><small class="muted kecil">UNIT KERJA</small><div>' + esc(i.namaBidang) + '</div></div><div><small class="muted kecil">PERIODE</small><div>' + esc(i.periode) + ' · TW ' + F.ROMAWI[i.tw] + '</div></div><div><small class="muted kecil">PENGUSUL</small><div style="overflow-wrap:anywhere">' + esc(i.oleh) + '</div></div><div><small class="muted kecil">TANGGAL AJUAN</small><div>' + esc(F.tgl(i.waktu)) + '</div></div></div>' +
            '<div><b class="kecil">Perbandingan Sebelum &amp; Sesudah</b><div style="margin-top:6px">' + banding + '</div></div>' + (i.kendala ? '<div class="arahan">' + ikon('catatan') + '<span><b>Kendala:</b> ' + esc(i.kendala) + '</span></div>' : '') + (i.catatanVer ? '<div class="peringatan-k">' + ikon('kembali') + '<span>' + esc(i.catatanVer) + '</span></div>' : '') +
            '<div><div class="baris antara"><b class="kecil">Bukti Foto &amp; Dokumen (' + i.bukti + ')</b><span class="kecil muted">' + ikon('pin', 'kcl') + esc(i.wilayah) + '</span></div><div class="galeri" data-galeri style="margin-top:6px"></div></div>' +
            (i.status === tunggu || (!kabid && ['Diajukan', 'Terverifikasi'].indexOf(i.status) > -1) ? '<div class="kaki-form"><button class="btn bahaya" data-putus="kembalikan">' + ikon('kembali') + 'Kembalikan</button><button class="btn utama" data-putus="setujui">' + ikon('cek') + (kabid ? 'Ajukan ke Kasubag' : 'Setujui') + '</button></div>' : '') + '</div></div>';
          Q('bukti.list', { tahun: '', idRujukan: i.id }).then(function (l) { var g = $('[data-galeri]', el); if (g) galeri(g, l, false); }, function () { });
        };
        gambarDetail();
        var putuskan = function (kep, daftar, catatan) { return T('verif.putuskan', { tahun: '', keputusan: kep, catatan: catatan || '', item: daftar.map(function (x) { return { tabel: x.tabel, id: x.id }; }) }, { sesudah: [['verif.antrean', { tahun: '', semua: st.riwayat }]] }).then(function (r) { R.toast(r.jumlah + ' data ' + (kep === 'kembalikan' ? 'dikembalikan' : kabid ? 'diajukan ke Kasubag' : 'disetujui') + '.', 'ok'); st.cek = {}; Router.tampilkan({ diam: true }); }); };
        var mintaCatatan = function (daftar) {
          var m = R.modal({ judul: 'Kembalikan ' + daftar.length + ' data', isi: '<div class="field"><label>Catatan untuk penginput (wajib)</label><textarea name="catatan" rows="4" placeholder="Contoh: Foto progres buram dan belum bergeotag. Mohon unggah ulang."></textarea></div><p class="kecil muted" style="margin:0">Penginput menerima notifikasi email/WA berisi catatan ini.</p>',
            tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Kembalikan', kelas: 'bahaya isi', ikon: 'kembali', klik: function () { return putuskan('kembalikan', daftar, $('[name=catatan]', m.el).value); } }] });
        };
        ctx.on('click', 'tr[data-pilih]', function (e, tr) { if (e.target.closest('input')) return; st.pilih = tr.getAttribute('data-pilih'); $$('tr.pilih', ctx.el).forEach(function (x) { x.classList.remove('pilih'); }); tr.classList.add('pilih'); gambarDetail(); if (innerWidth < 1100) $('#detailVerif', ctx.el).scrollIntoView({ behavior: 'smooth' }); });
        ctx.on('change', '[data-cek]', function (e, c) { if (c.checked) st.cek[c.getAttribute('data-cek')] = 1; else delete st.cek[c.getAttribute('data-cek')]; Router.tampilkan({ diam: true }); });
        ctx.on('change', '[data-semua]', function (e, c) { item.forEach(function (i) { if (i.status === tunggu) { if (c.checked) st.cek[i.id] = 1; else delete st.cek[i.id]; } }); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-kat]', function (e, b) { st.kat = b.getAttribute('data-kat'); Router.tampilkan({ diam: true }); });
        ctx.on('change', '[data-riwayat]', function (e, c) { st.riwayat = c.checked; Router.tampilkan({ redup: true }); });
        pasangFilter(ctx, st, function () { Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-putus]', function (e, b) { var i = item.filter(function (x) { return x.id === st.pilih; })[0]; if (b.getAttribute('data-putus') === 'kembalikan') mintaCatatan([i]); else { b.classList.add('sibuk'); putuskan('setujui', [i]).catch(function (er) { b.classList.remove('sibuk'); galatAksi(er); }); } });
        ctx.on('click', '[data-massal]', function (e, b) { var daftar = item.filter(function (i) { return st.cek[i.id]; }); b.classList.add('sibuk'); putuskan('setujui', daftar).catch(function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
        ctx.on('click', '[data-rekap]', function () { R.ekspor.excel('rekap-verifikasi-' + d.tahun, 'Rekap Verifikasi ' + d.tahun, ['Kegiatan', 'Kategori', 'Bidang', 'Periode', 'Fisik %', 'Keuangan', 'Output', 'Status', 'Pengusul', 'Waktu'], item.map(function (i) { return [i.judul, i.kategori, i.namaBidang, i.periode, i.nilai.fisik !== undefined ? +i.nilai.fisik || 0 : '', +i.nilai.keu || 0, i.nilai.output !== undefined ? String(i.nilai.output) : String(i.nilai.terlayani || ''), i.status, i.oleh, i.waktu]; })); });
      });
    }
  });

  /* ===================================================================
   * GENERATOR & PUSAT LAPORAN
   * ================================================================= */
  var filtLapTabel = function () { var s = HST('laporan', { tahun: '', tw: '', bidang: '', distrik: '', status: '', cari: '', hal: 1 }); return { tahun: s.tahun, tw: s.tw, bidang: s.bidang, distrik: s.distrik, status: s.status }; };
  Router.daftar('laporan', {
    judul: 'Laporan',
    muat: function () { var s = HST('laporan', { tahun: '', tw: '', bidang: '', distrik: '', status: '', cari: '', hal: 1 }); return [['lap.ringkas', { tahun: s.tahun }], ['lap.tabel', filtLapTabel()]]; },
    render: function (ctx) {
      var st = HST('laporan');
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var r = h[0], t = h[1], admin = bisa('superadmin');
        var jam = new Date(); var sinkron = String(jam.getHours()).padStart(2, '0') + ':' + String(jam.getMinutes()).padStart(2, '0');
        var html = kepala('Generator & Pusat Laporan Kinerja', 'Susun draf laporan resmi secara otomatis, pantau tren serapan, dan unduh arsip kinerja ' + esc(B().set.SINGKATAN_DINAS) + '. Hanya data <b>Terverifikasi</b> yang masuk laporan resmi.');
        html += '<div class="baris mb"><span class="chip garis" style="padding:8px 14px;background:var(--card)">' + ikon('cek') + 'Sinkronisasi Data: <b>Hari ini, ' + sinkron + '</b></span></div>';
        html += '<div class="kartu mb"><div class="judul-kartu"><h3>' + ikon('alir') + ' Alur Sumber Data Terpadu (Single Source of Truth)</h3><span class="chip ok">Satu Data Induk → 5 Laporan Resmi</span></div><div class="grid g3">' +
          ['Data Induk (Renstra/Renja & DPA)|Program, Kegiatan, Subkegiatan, Indikator, Target, Pagu & Penanggung Jawab.', 'Input Berkala|Realisasi Fisik & Keuangan (Bulan/Triwulan) + Bukti Dukung (Foto, Dokumen).', 'Output Laporan Resmi|Ditarik otomatis dari satu sumber data (SPM, LKIP, LPPD, LRA, Kartu Kendali).'].map(function (x, i) { var p = x.split('|'); return '<div class="kotak-banding" style="' + (i === 2 ? 'background:var(--mint);border-color:#A7D7C5' : '') + '"><div class="baris" style="gap:8px;margin-bottom:6px"><span class="avatar kecil" style="width:26px;height:26px;font-size:12px;box-shadow:none;background:var(--sidebar)">' + (i + 1) + '</span><b>' + esc(p[0]) + '</b></div><small class="muted">' + esc(p[1]) + '</small></div>'; }).join('') + '</div></div>';
        html += '<div class="filter-pil">' + R.pilSelect('tahun', tahunOps(), st.tahun, true) + R.pilSelect('tw', twOps.map(function (o) { return o.v ? o : { v: '', l: 'Tahunan (TW IV)' }; }), st.tw) + (bisa('kabid') ? '' : R.pilSelect('bidang', bidOps('Seluruh Bidang'), st.bidang)) + '</div>';
        var ikonLap = { SPM: 'rumah', LKIP: 'laporan', LPPD: 'dokumen', LRA: 'dompet', KARTU: 'tabel' }, perLap = { SPM: 'Tahunan', LKIP: 'Tahunan', LPPD: 'Tahunan', LRA: 'Bulanan / Triwulan', KARTU: 'Rapat Evaluasi' };
        var desk = { SPM: 'Capaian layanan dasar perumahan rakyat (rumah layak huni bagi korban bencana & warga terdampak relokasi).', LKIP: 'Capaian IKU dibandingkan target, serapan anggaran per program, dan narasi otomatis.', LPPD: 'Indikator kinerja urusan perumahan & kawasan permukiman serta pertanahan.', LRA: 'Anggaran dibandingkan realisasi per program, kegiatan, dan subkegiatan.', KARTU: 'Kartu kendali bulanan per subkegiatan untuk rapat evaluasi pimpinan (F-63).' };
        html += '<div class="grid g5 mb">' + r.jenis.map(function (j) { return '<div class="kartu" style="display:flex;flex-direction:column;gap:8px"><div class="baris antara"><span class="ikon-kpi" style="width:40px;height:40px;border-radius:9px;display:grid;place-items:center;background:var(--mint);color:var(--mint-line)">' + ikon(ikonLap[j.kode]) + '</span><span class="chip menunggu">' + perLap[j.kode] + '</span></div><h3>' + esc(j.singkat) + '</h3><p class="kecil muted" style="margin:0;flex:1">' + esc(desk[j.kode]) + '</p><div class="baris" style="border-top:1px solid var(--border);padding-top:10px;gap:6px">' + (admin ? '<button class="btn utama kcl" data-buat="' + j.kode + '">Buat Draf</button>' : '') + '<button class="btn kcl" data-pratinjau="' + j.kode + '">' + ikon('mata') + 'Pratinjau</button><button class="btn kcl hantu" data-xls-lap="' + j.kode + '" title="Unduh Excel">' + ikon('tabel') + '</button></div></div>'; }).join('') + '</div>';
        html += '<div class="grid g2 mb"><div class="kartu"><div class="judul-kartu"><div><h3>Tren Serapan vs Fisik per Triwulan</h3><p>Perbandingan persentase realisasi anggaran dan progres fisik ' + esc(r.tahun) + '</p></div></div><div class="legenda mb"><span><i class="bulat" style="background:var(--chart-1)"></i>Serapan (%)</span><span><i class="bulat" style="background:var(--chart-fisik)"></i>Fisik (%)</span></div><div id="grTren"></div></div>' +
          '<div class="kartu"><div class="judul-kartu"><div><h3>Capaian IKU per Bidang</h3><p>Rata-rata capaian indikator kinerja ' + esc(r.tahun) + '</p></div>' + (r.ikuBidang.length ? '<span class="chip ok">Rata-rata: ' + F.pct(r.ikuBidang.reduce(function (a, x) { return a + x.nilai; }, 0) / r.ikuBidang.length) + '</span>' : '') + '</div>' +
          G.hbar(r.ikuBidang.map(function (x, i) { return { l: x.nama, v: Math.min(100, x.nilai), t: F.pct(x.nilai), warna: ['#2D5E6E', '#3E7A64', '#3E6E7E', '#1F5A48'][i % 4] }; }), { maks: 100 }) + '</div></div>';
        /* tabel data dengan filter + unduh (F-65) */
        var q = st.cari.toLowerCase(), rows = t.rows.filter(function (x) { return !q || (x.kode + ' ' + x.uraian + ' ' + x.distrik).toLowerCase().indexOf(q) > -1; });
        var per = 15, halMaks = Math.max(1, Math.ceil(rows.length / per)); st.hal = Math.min(st.hal, halMaks);
        html += '<div class="kartu biru mb"><div class="filter-pil" style="margin-bottom:10px">' + R.pilSelect('distrik', disOps(), st.distrik) + R.pilSelect('status', [{ v: '', l: 'Semua Status' }, 'Draf', 'Diajukan', 'Menunggu Verifikasi', 'Terverifikasi', 'Terkunci', 'Dikembalikan'].map(function (x) { return typeof x === 'string' ? { v: x, l: x } : x; }), st.status) +
          '<label class="cari" style="width:min(280px,100%)"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari data…">' + ikon('cari') + '</label><button class="btn" data-xls>' + ikon('tabel') + 'Unduh Excel</button><button class="btn" data-pdf>' + ikon('pdf') + 'Unduh PDF</button></div>' +
          tbl(['Kode & Subkegiatan', 'Bidang', 'Distrik', 'Bulan', { l: 'Output', n: 1 }, { l: 'Fisik', n: 1 }, { l: 'Keuangan', n: 1 }, 'Status'], rows.slice((st.hal - 1) * per, st.hal * per).map(function (x) { return '<tr>' + td('Subkegiatan', '<span class="kode">' + esc(x.kode) + '</span><div>' + esc(x.uraian) + '</div>') + td('Bidang', esc(x.bidang)) + td('Distrik', esc(x.distrik)) + td('Bulan', esc(x.bulan)) + td('Output', esc(x.output + ' ' + x.satuan), 1) + td('Fisik', F.pct(x.fisik), 1) + td('Keuangan', F.rp(x.keu), 1) + td('Status', R.statusChip(x.status)) + '</tr>'; })) +
          '<div class="halaman-tbl"><span>Menampilkan ' + (rows.length ? (st.hal - 1) * per + 1 : 0) + '–' + Math.min(rows.length, st.hal * per) + ' dari ' + rows.length + ' baris</span><div class="baris" style="gap:6px"><button class="btn kcl pil" data-hal="' + (st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + '>Sebelumnya</button><span class="chip level">' + st.hal + ' / ' + halMaks + '</span><button class="btn kcl pil" data-hal="' + (st.hal + 1) + '"' + (st.hal >= halMaks ? ' disabled' : '') + '>Berikutnya</button></div></div></div>';
        html += '<div class="kartu"><div class="judul-kartu"><div><h3>Riwayat Laporan Terbit</h3><p>Tersimpan di Google Drive folder ' + esc(r.tahun) + '/Laporan_Terbit (F-67)</p></div></div>' + tbl(['Kode & Nama Laporan', 'Bidang', 'Periode', 'Tanggal', 'Status', 'Unduh'], r.arsip.map(function (a) {
          return '<tr>' + td('Laporan', '<b style="font-weight:500">' + esc(a.id) + '</b><div class="kecil muted">' + esc(a.judul) + '</div>') + td('Bidang', esc(a.bidang)) + td('Periode', esc(a.periode)) + td('Tanggal', esc(F.tgl(a.waktu))) + td('Status', '<span class="chip ' + (a.status === 'Terbit' ? 'ok' : 'warn') + '">' + esc(a.status) + '</span>' + (admin ? ' <button class="btn kcl hantu" data-terbit="' + esc(a.id) + '" data-st="' + (a.status === 'Terbit' ? 'Draf' : 'Terbit') + '">' + (a.status === 'Terbit' ? 'Jadikan draf' : 'Tandai terbit') + '</button>' : '')) +
            td('Unduh', (a.pdf ? '<a class="btn kcl" href="' + esc(a.pdf) + '" target="_blank" rel="noopener">PDF</a> ' : '') + (a.docx ? '<a class="btn kcl" href="' + esc(a.docx) + '" target="_blank" rel="noopener">DOCX</a>' : '') + (!a.pdf && !a.docx ? '<span class="kecil muted">(demo)</span>' : '')) + '</tr>';
        })) + '</div>';
        ctx.el.innerHTML = html;
        ctx.nanti(function () { var el = $('#grTren', ctx.el); if (!el) return; el.innerHTML = G.area([{ l: 'Serapan', w: 'var(--chart-1)', data: r.tren.map(function (x) { return x.ada ? x.keu : null; }) }, { l: 'Fisik', w: 'var(--chart-fisik)', data: r.tren.map(function (x) { return x.ada ? x.fisik : null; }) }], r.tren.map(function (x) { return 'Triwulan ' + x.label.slice(3); }), { w: Math.max(300, el.clientWidth), h: 230, area: false, titik: true, label: 'Tren serapan vs fisik per triwulan' }); });
        pasangFilter(ctx, st, function () { st.hal = 1; Router.tampilkan({ redup: true }); });
        ctx.on('input', '[data-cari]', R.debounce(function (e) { st.cari = e.target.value; st.hal = 1; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 20); }, 250));
        ctx.on('click', '[data-hal]', function (e, b) { st.hal = +b.getAttribute('data-hal'); Router.tampilkan({ diam: true }); });
        var kol = ['Kode', 'Subkegiatan', 'Bidang', 'Distrik', 'Bulan', 'Output', 'Satuan', 'Fisik %', 'Keuangan (Rp)', 'Status'];
        var data = function () { return rows.map(function (x) { return [x.kode, x.uraian, x.bidang, x.distrik, x.bulan, +x.output || 0, x.satuan, +x.fisik || 0, x.keu, x.status]; }); };
        ctx.on('click', '[data-xls]', function () { R.ekspor.excel('data-realisasi-' + t.tahun, 'Data Realisasi ' + t.tahun, kol, data()); });
        ctx.on('click', '[data-pdf]', function () { R.ekspor.pdf('Data Realisasi ' + t.tahun, '<h1>DATA REALISASI KINERJA TAHUN ' + esc(t.tahun) + '</h1>' + R.ekspor.tabelHtml(kol, data()), true); });
        var parLap = function (j) { return { jenis: j, tahun: st.tahun, tw: st.tw || 4, bidang: st.bidang }; };
        ctx.on('click', '[data-pratinjau]', function (e, b) { pratinjauLaporan(parLap(b.getAttribute('data-pratinjau'))); });
        ctx.on('click', '[data-xls-lap]', function (e, b) { Q('lap.data', parLap(b.getAttribute('data-xls-lap'))).then(function (dl) { R.ekspor.excel(dl.jenis + '-' + dl.tahun, dl.judul + ' — ' + dl.periode, dl.tabel[0] ? dl.tabel[0].kolom : ['-'], [].concat.apply([], dl.tabel.map(function (tb) { return [[tb.judul]].concat(tb.baris); }))); }, galatAksi); });
        ctx.on('click', '[data-buat]', function (e, b) {
          var p = parLap(b.getAttribute('data-buat')); b.classList.add('sibuk');
          T('lap.buat', p, { batasMs: 300000 }).then(function (x) {
            b.classList.remove('sibuk');
            if (x.html) { pratinjauLaporan(p); R.toast('Mode demo: draf ditampilkan sebagai pratinjau (Google Docs/PDF/DOCX dibuat bila memakai server).', 'ok', 6000); Router.muatUlang(); return; }
            R.modal({ judul: 'Draf ' + p.jenis + ' berhasil dibuat', isi: '<p style="margin:0">Dokumen tersimpan di Google Drive (folder Laporan_Terbit).</p><div class="baris">' + (x.doc ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(x.doc) + '">' + ikon('edit') + 'Edit di Google Docs</a>' : '') + (x.pdf ? '<a class="btn utama" target="_blank" rel="noopener" href="' + esc(x.pdf) + '">' + ikon('pdf') + 'PDF</a>' : '') + (x.docx ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(x.docx) + '">' + ikon('dokumen') + 'DOCX</a>' : '') + '</div>' });
            Router.muatUlang();
          }, function (er) { b.classList.remove('sibuk'); galatAksi(er); });
        });
        ctx.on('click', '[data-terbit]', function (e, b) { T('lap.status', { tahun: st.tahun, id: b.getAttribute('data-terbit'), status: b.getAttribute('data-st') }).then(function () { Router.muatUlang(); }, galatAksi); });
      });
    }
  });
  function htmlLaporan(dl) {
    return '<p style="text-align:center;margin:0 0 4px"><b>' + esc(dl.judul.toUpperCase()) + '</b></p><p style="text-align:center;margin:0 0 12px;color:#6B8794">' + esc(dl.periode) + ' · ' + esc(dl.bidang) + '</p>' +
      (dl.narasi.length ? '<h3>Ringkasan</h3>' + dl.narasi.map(function (n) { return '<p>' + esc(n) + '</p>'; }).join('') : '') +
      dl.tabel.map(function (tb) { return '<h3>' + esc(tb.judul) + '</h3>' + R.ekspor.tabelHtml(tb.kolom, tb.baris.map(function (b) { return b.map(function (v) { return v === null ? '' : v; }); })); }).join('') +
      '<div class="ttd">Kaimana, ' + esc(F.tgl(dl.tanggal)) + '<br>Kepala ' + esc(dl.dinas) + '<br><br><br><br><b>' + esc(dl.kepala || '(nama Kepala Dinas)') + '</b><br>NIP. ' + esc(dl.nipKepala || '-') + '</div>';
  }
  function pratinjauLaporan(p) {
    var m = R.modal({ judul: 'Pratinjau ' + p.jenis, lebar: true, isi: '<div class="pratinjau-lap" data-isi><div class="skeleton" style="height:240px"></div></div>', tombol: [{ teks: 'Tutup', tutup: true }, { teks: 'Unduh PDF', kelas: 'utama', ikon: 'pdf', klik: function () { if (m.dl) R.ekspor.pdf(m.dl.jenis + ' ' + m.dl.periode, htmlLaporan(m.dl), m.dl.jenis === 'LRA' || m.dl.jenis === 'KARTU'); return false; } }] });
    Q('lap.data', p).then(function (dl) { m.dl = dl; var el = $('[data-isi]', m.el); if (el) el.innerHTML = '<div class="kop"><b>' + esc(dl.pemda.toUpperCase()) + '</b><br><b style="color:#2D5E6E;font-size:15px">' + esc(dl.dinas.toUpperCase()) + '</b><br><small>' + esc(dl.alamat) + '</small></div>' + htmlLaporan(dl); }, function (er) { var el = $('[data-isi]', m.el); if (el) el.textContent = er.message; });
  }

  /* ===================================================================
   * KALENDER KINERJA
   * ================================================================= */
  Router.daftar('kalender', {
    judul: 'Kalender',
    muat: function () { return [['kal.list', { tahun: '' }]]; },
    render: function (ctx) {
      var now = new Date(), st = HST('kalender', { y: now.getFullYear(), m: now.getMonth() });
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], admin = bisa('superadmin');
        var awal = new Date(st.y, st.m, 1), mulai = (awal.getDay() + 6) % 7, jml = new Date(st.y, st.m + 1, 0).getDate(), sel = [];
        var perTgl = {}; d.item.forEach(function (k) { (perTgl[k.tenggat] = perTgl[k.tenggat] || []).push(k); });
        var pad = function (n) { return String(n).padStart(2, '0'); }, hariIni = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
        for (var i = 0; i < 42; i++) { var dt = new Date(st.y, st.m, 1 - mulai + i), key = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); sel.push({ dt: dt, key: key, luar: dt.getMonth() !== st.m }); if (i >= 34 && dt.getMonth() !== st.m && sel.length % 7 === 0) break; }
        var html = kepala('Kalender Kinerja & Tenggat Pelaporan', 'Pantau jadwal pelaporan, evaluasi triwulanan, dan tenggat input lintas bidang. Pengingat otomatis H-7 dan H-3 dikirim ke bidang yang belum lengkap.', admin ? '<button class="btn utama" data-tambah>' + ikon('tambah') + 'Tambah Agenda</button>' : '');
        html += '<div class="kal"><div class="kartu biru"><div class="baris antara mb"><div class="baris"><h3 style="font-size:18px;min-width:150px">' + F.BULAN[st.m + 1] + ' ' + st.y + '</h3><button class="btn kcl" data-geser="-1" aria-label="Bulan sebelumnya">' + ikon('kiri') + '</button><button class="btn kcl" data-geser="1" aria-label="Bulan berikutnya">' + ikon('kanan') + '</button><button class="btn kcl hantu" data-geser="0">Hari ini</button></div>' +
          '<div class="legenda"><span class="chip ok">● Lengkap</span><span class="chip diajukan">● Sebagian</span><span class="chip kembali">● Terlambat / Mendekati</span></div></div>' +
          '<div class="kal-grid">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="hr">' + x + '</div>'; }).join('') +
          sel.map(function (c) { return '<div class="hari ' + (c.luar ? 'luar ' : '') + (c.key === hariIni ? 'ini' : '') + '"><span class="tg">' + c.dt.getDate() + '</span>' + (perTgl[c.key] || []).map(function (k) { return '<button class="ev ' + k.status + '" data-ev="' + esc(k.id) + '" title="' + esc(k.agenda) + '">' + esc(k.agenda) + '</button>'; }).join('') + '</div>'; }).join('') + '</div></div>';
        var dekat = d.item.filter(function (k) { return k.sisa !== null && k.sisa >= 0; }).slice(0, 4);
        html += '<div class="kartu biru"><div class="judul-kartu"><h3 style="font-size:18px">Tenggat Terdekat</h3><span class="chip kembali">' + dekat.length + ' Agenda Aktif</span></div><div class="grid" style="gap:10px">' +
          (dekat.length ? dekat.map(function (k) { return '<button class="tenggat-item" style="text-align:left;cursor:pointer" data-ev="' + esc(k.id) + '"><span class="chip ' + (k.sisa <= 3 ? 'kembali' : 'diajukan') + '">' + esc(F.tgl(k.tenggat)) + ' · ' + (k.sisa === 0 ? 'Hari Ini' : k.sisa + ' Hari Lagi') + '</span><div class="tebal" style="margin-top:6px">' + esc(k.agenda) + '</div><small class="muted">' + esc(k.jenis) + (k.bidang ? ' · ' + esc(namaBidang(k.bidang)) : '') + (k.persen !== null ? ' · kelengkapan ' + F.pct(k.persen, 0) : '') + '</small></button>'; }).join('') : kosong('Tidak ada tenggat mendatang.')) + '</div>';
        if (d.kelengkapan) html += '<div style="border-top:1px solid var(--border);margin-top:16px;padding-top:14px"><h3 style="font-size:15px;margin-bottom:4px">Kelengkapan Pelaporan per Bidang</h3><p class="kecil muted" style="margin:0 0 10px">' + esc(d.kelengkapan.agenda) + '</p>' +
          Object.keys(d.kelengkapan.perBidang).map(function (k) { var x = d.kelengkapan.perBidang[k]; return '<div style="margin-bottom:10px"><div class="baris antara kecil"><span>' + esc(x.nama) + '</span><b style="color:' + (x.persen < 70 ? 'var(--danger)' : 'var(--mint-line)') + '">' + x.persen + '%</b></div><div class="bar ' + (x.persen < 70 ? 'merah' : 'hijau') + '" style="margin-top:4px"><i style="width:' + x.persen + '%"></i></div></div>'; }).join('') + '</div>';
        if (admin) html += '<button class="btn" style="width:100%;margin-top:12px" data-ingatkan>' + ikon('lonceng') + 'Kirim Pengingat</button>';
        html += '</div></div>';
        ctx.el.innerHTML = html;
        ctx.on('click', '[data-geser]', function (e, b) { var g = +b.getAttribute('data-geser'); if (!g) { st.y = now.getFullYear(); st.m = now.getMonth(); } else { var x = new Date(st.y, st.m + g, 1); st.y = x.getFullYear(); st.m = x.getMonth(); } Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-ev]', function (e, b) { var k = d.item.filter(function (x) { return x.id === b.getAttribute('data-ev'); })[0]; detailAgenda(k, admin); });
        ctx.on('click', '[data-tambah]', function () { formAgenda(null); });
        ctx.on('click', '[data-ingatkan]', function (e, b) { b.classList.add('sibuk'); T('kal.ingatkan', {}).then(function (r) { b.classList.remove('sibuk'); R.toast(r.antre ? r.antre + ' pengingat masuk antrean pengiriman.' : 'Tidak ada pengingat yang perlu dikirim (semua lengkap atau notifikasi nonaktif).', 'ok'); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
      });
    }
  });
  function detailAgenda(k, admin) {
    var pb = k.perBidang ? Object.keys(k.perBidang).map(function (x) { var y = k.perBidang[x]; return '<div class="baris antara kecil"><span>' + esc(y.nama) + '</span><span>' + y.isi + '/' + y.total + ' · <b>' + y.persen + '%</b></span></div>'; }).join('') : '';
    R.modal({ judul: k.agenda, isi: '<div class="baris"><span class="chip ' + (k.status === 'Lengkap' ? 'ok' : /Terlambat|Mendekati/.test(k.status) ? 'kembali' : 'diajukan') + '">' + esc(k.status) + '</span><span class="chip garis">' + esc(k.jenis) + '</span></div><p style="margin:0">Tenggat: <b>' + esc(F.tgl(k.tenggat)) + '</b>' + (k.sisa !== null ? ' (' + (k.sisa < 0 ? Math.abs(k.sisa) + ' hari lalu' : k.sisa + ' hari lagi') + ')' : '') + '<br>Bidang: ' + esc(k.bidang ? namaBidang(k.bidang) : 'Semua bidang') + (k.keterangan ? '<br>' + esc(k.keterangan) : '') + '</p>' + (pb ? '<div class="kotak-banding grid" style="gap:6px">' + pb + '</div>' : ''),
      tombol: admin ? [{ teks: 'Hapus', kelas: 'bahaya', ikon: 'hapus', klik: function () { return T('kal.hapus', { id: k.id }).then(function () { R.toast('Agenda dihapus.', 'ok'); Router.muatUlang(); }); } }, { teks: 'Kirim pengingat', ikon: 'lonceng', klik: function () { return T('kal.ingatkan', { id: k.id }).then(function (r) { R.toast(r.antre + ' pengingat masuk antrean.', 'ok'); }); } }, { teks: 'Ubah', kelas: 'utama', ikon: 'edit', klik: function () { formAgenda(k); } }] : [{ teks: 'Tutup', tutup: true }] });
  }
  function formAgenda(k) {
    k = k || {};
    var m = R.modal({ judul: k.id ? 'Ubah Agenda' : 'Tambah Agenda', isi: '<form class="grid g2"><div class="field" style="grid-column:1/-1"><label>Agenda</label><input name="agenda" value="' + esc(k.agenda || '') + '"></div><div class="field"><label>Jenis laporan</label><select name="jenis">' + R.opsi(B().konstanta.jenisKal, k.jenis) + '</select></div><div class="field"><label>Tenggat</label><input type="date" name="tenggat" value="' + esc(k.tenggat || '') + '"></div><div class="field"><label>Bidang</label><select name="bidang">' + R.opsi(bidOps('Semua bidang'), k.bidang) + '</select></div><div class="field"><label>% kelengkapan manual (opsional)</label><input name="persen" inputmode="numeric" value="' + esc(k.perBidang ? '' : (k.persen === null || k.persen === undefined ? '' : k.persen)) + '" placeholder="otomatis untuk realisasi"></div><div class="field" style="grid-column:1/-1"><label>Keterangan</label><textarea name="keterangan" rows="2">' + esc(k.keterangan || '') + '</textarea></div></form>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.id = k.id || ''; return T('kal.simpan', d).then(function () { R.toast('Agenda tersimpan.', 'ok'); Router.muatUlang(); }); } }] });
  }

  /* ===================================================================
   * KAMUS INDIKATOR & REGULASI
   * ================================================================= */
  Router.daftar('kamus', {
    judul: 'Kamus & Regulasi',
    muat: function () { return [['kamus.list', { tahun: '' }]]; },
    render: function (ctx) {
      var st = HST('kamus', { tab: 'ind', cari: '', jenis: '', kat: '' });
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0], q = st.cari.toLowerCase(), admin = bisa('superadmin');
        var html = kepala('Kamus Indikator & Repositori Regulasi', 'Standar definisi operasional, formula perhitungan, dan dasar hukum kinerja · Renstra ' + esc(d.renstra), '<button class="btn utama" data-panduan>' + ikon('unduh') + 'Unduh Panduan PDF</button>');
        html += '<div class="tab-pil"><button data-tab="ind" class="' + (st.tab === 'ind' ? 'aktif' : '') + '">Kamus Indikator</button><button data-tab="reg" class="' + (st.tab === 'reg' ? 'aktif' : '') + '">Regulasi &amp; Dasar Hukum</button></div>';
        if (st.tab === 'ind') {
          var ind = d.indikator.filter(function (i) { return (!st.jenis || i.jenis === st.jenis) && (!q || (i.nama + ' ' + i.rumus + ' ' + i.definisi).toLowerCase().indexOf(q) > -1); });
          html += '<div class="kartu biru mb baris antara"><label class="cari flex1" style="max-width:520px"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari nama indikator, rumus, atau definisi…">' + ikon('cari') + '</label><div class="baris"><span class="kecil">Jenis:</span><div class="chip-grup">' + ['', 'IKU', 'IKD', 'Output', 'SPM'].map(function (j) { return '<button data-jenis="' + j + '" class="' + (st.jenis === j ? 'aktif' : '') + '">' + (j || 'Semua') + '</button>'; }).join('') + '</div></div></div>';
          html += ind.length ? '<div class="kamus-grid">' + ind.map(function (i) {
            var warna = { IKU: 'menunggu', IKD: 'diajukan', Output: 'ok', SPM: 'kembali' }[i.jenis] || 'draf';
            return '<div class="kartu" style="display:flex;flex-direction:column;gap:12px"><div class="baris antara" style="align-items:flex-start;flex-wrap:nowrap"><h3 style="font-size:15.5px">' + esc(i.nama) + '</h3><span class="chip ' + warna + '">' + esc(i.jenis) + '</span></div>' + (i.rumus ? '<div class="rumus">' + esc(i.rumus) + '</div>' : '') + '<p class="kecil" style="margin:0;flex:1">' + esc(i.definisi || '–') + '</p><div class="kecil muted">' + esc(i.simpul) + ' · ' + esc(i.bidang) + '</div>' +
              '<div class="baris antara" style="border-top:1px solid var(--border);padding-top:10px"><span class="kecil">Satuan: <span class="chip menunggu">' + esc(i.satuan) + '</span> · Target ' + esc(B().tahun) + ': <b>' + esc(i.targetTahun || '–') + '</b></span><span class="kecil" style="color:' + (i.polaritas === 'Turun' ? 'var(--danger)' : 'var(--mint-line)') + '">' + ikon(i.polaritas === 'Turun' ? 'turun' : 'tren', 'kcl') + ' Polaritas: ' + esc(i.polaritas) + '</span></div></div>';
          }).join('') + '</div>' : '<div class="kartu">' + kosong('Tidak ada indikator yang cocok.') + '</div>';
        } else {
          var kats = ['Permendagri', 'PP', 'Permen PUPR', 'Perda', 'Perbup', 'Lainnya'], reg = d.regulasi.filter(function (r) { return (!st.kat || r.kategori === st.kat) && (!q || (r.judul + ' ' + r.nomor + ' ' + r.tahun).toLowerCase().indexOf(q) > -1); });
          html += '<div class="kartu biru mb baris antara"><label class="cari flex1" style="max-width:520px"><input data-cari value="' + esc(st.cari) + '" placeholder="Cari judul, nomor, atau tahun regulasi…">' + ikon('cari') + '</label><div class="chip-grup"><button data-kat="" class="' + (!st.kat ? 'aktif' : '') + '">Semua</button>' + kats.map(function (k) { return '<button data-kat="' + k + '" class="' + (st.kat === k ? 'aktif' : '') + '">' + k + '</button>'; }).join('') + '</div>' + (admin ? '<button class="btn utama" data-reg="">' + ikon('tambah') + 'Tambah Regulasi</button>' : '') + '</div>';
          html += tbl(['Judul', 'Nomor', 'Tahun', 'Kategori', 'Berkas'].concat(admin ? [''] : []), reg.map(function (r) { return '<tr>' + td('Judul', '<b style="font-weight:500">' + esc(r.judul) + '</b>') + td('Nomor', esc(r.nomor)) + td('Tahun', esc(r.tahun)) + td('Kategori', '<span class="chip menunggu">' + esc(r.kategori) + '</span>') + td('Berkas', r.url ? '<a class="btn kcl" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + ikon('dokumen') + 'Buka</a>' : '<span class="kecil muted">–</span>') + (admin ? td('', '<button class="ikon-btn" data-reg="' + esc(r.id) + '" aria-label="Ubah">' + ikon('edit') + '</button>') : '') + '</tr>'; }));
        }
        ctx.el.innerHTML = html;
        ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); st.cari = ''; Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-jenis]', function (e, b) { st.jenis = b.getAttribute('data-jenis'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-kat]', function (e, b) { st.kat = b.getAttribute('data-kat'); Router.tampilkan({ diam: true }); });
        ctx.on('input', '[data-cari]', R.debounce(function (e) { st.cari = e.target.value; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 20); }, 250));
        ctx.on('click', '[data-reg]', function (e, b) { formRegulasi(d.regulasi.filter(function (r) { return r.id === b.getAttribute('data-reg'); })[0]); });
        ctx.on('click', '[data-panduan]', function () {
          R.ekspor.pdf('Kamus Indikator Kinerja', '<h1>KAMUS INDIKATOR KINERJA · RENSTRA ' + esc(d.renstra) + '</h1>' + R.ekspor.tabelHtml(['Indikator', 'Jenis', 'Satuan', 'Rumus', 'Definisi Operasional', 'Polaritas', 'T1', 'T2', 'T3', 'T4', 'T5'], d.indikator.map(function (i) { return [i.nama, i.jenis, i.satuan, i.rumus, i.definisi, i.polaritas].concat(i.t.map(String)); })) +
            '<h3>Regulasi & Dasar Hukum</h3>' + R.ekspor.tabelHtml(['Judul', 'Nomor', 'Tahun', 'Kategori'], d.regulasi.map(function (r) { return [r.judul, r.nomor, String(r.tahun), r.kategori]; })), true);
        });
      });
    }
  });
  function formRegulasi(r) {
    r = r || {};
    var m = R.modal({ judul: r.id ? 'Ubah Regulasi' : 'Tambah Regulasi', isi: '<form class="grid g2"><div class="field" style="grid-column:1/-1"><label>Judul</label><input name="judul" value="' + esc(r.judul || '') + '"></div><div class="field"><label>Nomor</label><input name="nomor" value="' + esc(r.nomor || '') + '"></div><div class="field"><label>Tahun</label><input name="tahun" inputmode="numeric" value="' + esc(r.tahun || '') + '"></div><div class="field"><label>Kategori</label><select name="kategori">' + R.opsi(['Permendagri', 'PP', 'Permen PUPR', 'Perda', 'Perbup', 'Lainnya'], r.kategori || 'Lainnya') + '</select></div><div class="field"><label>Tautan berkas (Google Drive)</label><input name="url" value="' + esc(r.url || '') + '" placeholder="https://drive.google.com/…"></div><div class="field" style="grid-column:1/-1"><label class="btn" style="width:fit-content">' + ikon('unggah') + 'atau unggah PDF ke folder 01_Regulasi<input type="file" accept="application/pdf" hidden data-up></label></div></form>',
      tombol: (r.id ? [{ teks: 'Hapus', kelas: 'bahaya', ikon: 'hapus', klik: function () { return T('kamus.hapusReg', { id: r.id }).then(function () { R.toast('Regulasi dihapus.', 'ok'); Router.muatUlang(); }); } }] : []).concat([{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.id = r.id || ''; return T('kamus.simpanReg', d).then(function () { R.toast('Regulasi tersimpan.', 'ok'); Router.muatUlang(); }); } }]) });
    $('[data-up]', m.el).onchange = function (e) { var f = e.target.files[0]; if (!f) return; R.foto.kompres(f).then(function (k) { return T('kamus.unggahReg', { base64: k.base64, mime: k.mime, nama: f.name }, { batasMs: 120000 }); }).then(function (x) { $('[name=url]', m.el).value = x.url || '(tersimpan di Drive — mode demo tanpa tautan)'; R.toast('Berkas diunggah.', 'ok'); }, galatAksi); };
  }

  /* ===================================================================
   * AUDIT TRAIL (pimpinan: menu; superadmin: tab pengaturan)
   * ================================================================= */
  function renderAudit(ctx, wadahSaja) {
    var st = HST('audit', { email: '', tabel: '', aksi: '', dari: '', sampai: '', q: '' });
    var p = { tahun: '', email: st.email, tabel: st.tabel, aksi: st.aksi, dari: st.dari, sampai: st.sampai, q: st.q };
    return Q('audit.list', p).then(function (d) {
      if (ctx.basi()) return '';
      var html = '<div class="kartu biru mb"><div class="grid g5" style="align-items:end"><div class="field"><label>Pengguna (email)</label><input data-a="email" value="' + esc(st.email) + '"></div><div class="field"><label>Tabel</label><select data-a="tabel">' + R.opsi([{ v: '', l: 'Semua' }].concat(d.tabel.map(function (t) { return { v: t, l: t }; })), st.tabel) + '</select></div><div class="field"><label>Aksi</label><select data-a="aksi">' + R.opsi([{ v: '', l: 'Semua' }].concat(['Tambah', 'Ubah', 'Hapus', 'Verifikasi', 'Kembalikan', 'Kunci', 'Login'].map(function (x) { return { v: x, l: x }; })), st.aksi) + '</select></div><div class="field"><label>Dari</label><input type="date" data-a="dari" value="' + esc(st.dari) + '"></div><div class="field"><label>Sampai</label><input type="date" data-a="sampai" value="' + esc(st.sampai) + '"></div></div></div>';
      html += '<p class="kecil muted">' + d.total + ' catatan cocok · menampilkan ' + d.rows.length + ' terbaru</p>' + tbl(['Waktu', 'Pengguna', 'Aksi', 'Tabel / ID', 'Sebelum → Sesudah'], d.rows.map(function (r) {
        var lama = r.lama ? JSON.parse(r.lama || '{}') : {}, baru = r.baru ? JSON.parse(r.baru || '{}') : {}, kunci = Object.keys(baru).length ? Object.keys(baru) : Object.keys(lama);
        var diff = kunci.filter(function (k) { return String(lama[k] === undefined ? '' : lama[k]) !== String(baru[k] === undefined ? '' : baru[k]); }).slice(0, 8).map(function (k) { return '<div class="kecil"><b>' + esc(k) + '</b>: <span style="color:var(--danger);text-decoration:line-through">' + esc(lama[k] === undefined ? '' : String(lama[k]).slice(0, 60)) + '</span> → <span style="color:var(--mint-line)">' + esc(baru[k] === undefined ? '' : String(baru[k]).slice(0, 60)) + '</span></div>'; }).join('');
        return '<tr>' + td('Waktu', esc(F.tgl(r.waktu))) + td('Pengguna', esc(r.email) + '<div class="kecil muted">' + esc(r.peran) + '</div>') + td('Aksi', '<span class="chip ' + ({ Hapus: 'kembali', Kembalikan: 'kembali', Verifikasi: 'ok', Kunci: 'kunci', Login: 'draf' }[r.aksi] || 'menunggu') + '">' + esc(r.aksi) + '</span>') + td('Tabel', esc(r.tabel) + '<div class="kode">' + esc(r.id) + '</div>') + td('Perubahan', diff || '<span class="kecil muted">–</span>') + '</tr>';
      }));
      return html;
    });
  }
  function pasangAudit(ctx) { var st = HST('audit'); ctx.on('change', '[data-a]', function (e, i) { st[i.getAttribute('data-a')] = i.value; Router.tampilkan({ diam: true }); }); }
  Router.daftar('audit', {
    judul: 'Audit Trail',
    muat: function () { return []; },
    render: function (ctx) { return renderAudit(ctx).then(function (h) { if (ctx.basi()) return; ctx.el.innerHTML = kepala('Audit Trail', 'Jejak setiap perubahan data: siapa, kapan, dan nilai sebelum–sesudah (F-94).') + h; pasangAudit(ctx); }); }
  });

  /* ===================================================================
   * PENGATURAN SISTEM & HAK AKSES
   * ================================================================= */
  Router.daftar('pengaturan', {
    judul: 'Pengaturan',
    muat: function () { return [['set.data', {}]]; },
    render: function (ctx) {
      var st = HST('pengaturan', { tab: 'pengguna' });
      var TAB = [['pengguna', 'Pengguna'], ['wilayah', 'Wilayah & Bidang'], ['kunci', 'Kunci Periode'], ['ambang', 'Ambang & Umum'], ['notif', 'Notifikasi WA/Email'], ['audit', 'Audit Trail'], ['setup', 'Setup Awal']];
      return semuaQ(this.muat()).then(function (h) {
        if (ctx.basi()) return; var d = h[0];
        var kepalaHtml = kepala('Pengaturan Sistem & Hak Akses', 'Kelola akun pegawai, peran akses, wilayah kerja, dan parameter pengendalian kinerja.') + '<div class="tab-pil">' + TAB.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
        var lanjut = st.tab === 'audit' ? renderAudit(ctx) : st.tab === 'notif' ? Q('notif.data', {}).then(function (n) { return tabNotif(d, n); }) : Promise.resolve(({ pengguna: tabPengguna, wilayah: tabWilayah, kunci: tabKunci, ambang: tabAmbang, setup: tabSetup }[st.tab] || tabPengguna)(d));
        return lanjut.then(function (isi) {
          if (ctx.basi()) return; ctx.el.innerHTML = kepalaHtml + isi;
          ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan({ diam: true }); });
          if (st.tab === 'audit') pasangAudit(ctx);
          pasangPengaturan(ctx, d);
        });
      });
    }
  });
  var labelPeran = function (p) { return (B().konstanta.peran || {})[p] || p; };
  function tabPengguna(d) {
    return '<div class="kartu" style="padding:0"><div class="judul-kartu" style="padding:18px 20px;margin:0;border-bottom:1px solid var(--border)"><div><h3 style="font-size:17px">Kelola Pengguna & Peran</h3><p>Daftar pegawai terdaftar beserta hak akses modul SI-RENLAKU. PIN awal hanya ditampilkan sekali.</p></div><button class="btn utama" data-user="">' + ikon('tambah') + 'Tambah Pengguna</button></div>' +
      '<div style="padding:12px">' + tbl(['Nama Pegawai + NIP', 'Bidang', 'Peran', 'WhatsApp', 'Status Aktif', 'Aksi'], d.pengguna.map(function (u) {
        var warna = { superadmin: 'kunci', pimpinan: 'level', kabid: 'menunggu', operator: 'ok', keuangan: 'diajukan', evaluator: 'draf' }[u.peran];
        return '<tr>' + td('Pegawai', '<div class="baris" style="flex-wrap:nowrap"><span class="avatar kecil">' + esc(F.inisial(u.nama)) + '</span><div><b style="font-weight:500">' + esc(u.nama) + '</b><div class="kecil muted">' + (u.nip ? 'NIP. ' + esc(u.nip) + ' · ' : '') + esc(u.email) + '</div></div></div>') + td('Bidang', esc(namaBidang(u.bidang))) + td('Peran', '<span class="chip ' + warna + '">' + esc(labelPeran(u.peran)) + '</span>') +
          td('WhatsApp', u.wa ? esc(u.wa) + (u.statusWA ? '<div class="kecil" style="color:' + (u.statusWA === 'Terdaftar' ? 'var(--mint-line)' : 'var(--danger)') + '">' + esc(u.statusWA) + '</div>' : '') + (u.optOut ? '<div class="kecil muted">opt-out siaran</div>' : '') : '<span class="muted">–</span>') +
          td('Aktif', '<label class="sakelar"><input type="checkbox" data-aktif="' + esc(u.email) + '"' + (u.aktif ? ' checked' : '') + '><span></span></label>') +
          td('Aksi', '<div class="baris" style="gap:4px;flex-wrap:nowrap"><button class="btn kcl hantu" data-reset="' + esc(u.email) + '">' + ikon('segar') + 'Reset PIN</button><button class="ikon-btn" data-user="' + esc(u.email) + '" aria-label="Ubah">' + ikon('edit') + '</button></div>') + '</tr>';
      })) + '</div></div>';
  }
  function tabWilayah(d) {
    return '<div class="grid g2"><div class="kartu"><div class="judul-kartu"><div><h3>Master Wilayah (Distrik & Kampung)</h3><p>Kode distrik D01, kampung D01.01 (F-91)</p></div><button class="btn utama kcl" data-wil="">' + ikon('tambah') + 'Tambah</button></div>' +
      tbl(['Kode', 'Distrik', 'Kampung', ''], d.wilayah.slice().sort(function (a, b) { return a.kode.localeCompare(b.kode); }).map(function (w) { return '<tr>' + td('Kode', '<span class="kode">' + esc(w.kode) + '</span>') + td('Distrik', w.kampung ? esc(w.distrik) : '<b>' + esc(w.distrik) + '</b>') + td('Kampung', esc(w.kampung || '—')) + td('', '<button class="ikon-btn" data-wil="' + esc(w.kode) + '" aria-label="Ubah">' + ikon('edit') + '</button>') + '</tr>'; })) + '</div>' +
      '<div class="kartu"><div class="judul-kartu"><div><h3>Bidang / Unit Kerja</h3><p>Dipakai untuk penyaringan data per bidang</p></div><button class="btn utama kcl" data-bid="">' + ikon('tambah') + 'Tambah</button></div>' +
      tbl(['Kode', 'Nama', 'Singkat', ''], d.bidang.map(function (b) { return '<tr>' + td('Kode', '<span class="kode">' + esc(b.kode) + '</span>') + td('Nama', esc(b.nama)) + td('Singkat', esc(b.singkat)) + td('', '<button class="ikon-btn" data-bid="' + esc(b.kode) + '" aria-label="Ubah">' + ikon('edit') + '</button>') + '</tr>'; })) + '</div></div>';
  }
  function tabKunci(d) {
    var th = d.pengaturan.TAHUN_AKTIF, k = d.kunci, sel = function (per, label) { var on = k.indexOf(per) > -1; return '<button class="kotak-banding" style="cursor:pointer;text-align:left;' + (on ? 'background:var(--sidebar);color:#fff;border-color:var(--sidebar)' : '') + '" data-kunci="' + per + '" data-on="' + (on ? 1 : 0) + '">' + ikon(on ? 'gembok' : 'kunci') + ' <b>' + label + '</b><div class="kecil" style="opacity:.8">' + (on ? 'Terkunci' : 'Terbuka') + '</div></button>'; };
    return '<div class="kartu"><div class="judul-kartu"><div><h3>Kunci / Buka Periode Tahun ' + esc(th) + '</h3><p>Mengunci periode mengubah data Terverifikasi menjadi <b>Terkunci</b> — hanya Superadmin yang dapat mengubahnya, dan setiap perubahan tercatat di Audit Trail (F-92).</p></div></div>' +
      '<h4 class="kecil muted" style="margin:6px 0">Per bulan</h4><div class="grid g4 mb">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (b) { return sel(th + '-' + String(b).padStart(2, '0'), F.BULAN[b]); }).join('') + '</div>' +
      '<h4 class="kecil muted" style="margin:6px 0">Per triwulan & tahun</h4><div class="grid g5">' + [1, 2, 3, 4].map(function (t) { return sel(th + '-TW' + t, 'Triwulan ' + F.ROMAWI[t]); }).join('') + sel(th + '-TAHUN', 'Tahun ' + th + ' (termasuk SPM)') + '</div></div>';
  }
  function tabAmbang(d) {
    var p = d.pengaturan, f = function (k, l, bantu, tipe) { return '<div class="field"><label>' + l + '</label><input name="' + k + '" value="' + esc(p[k]) + '"' + (tipe ? ' inputmode="' + tipe + '"' : '') + '>' + (bantu ? '<span class="bantu">' + bantu + '</span>' : '') + '</div>'; };
    return '<form id="fAmbang"><div class="kartu mb"><div class="judul-kartu"><div><h3>Ambang Early Warning (F-93)</h3><p>Subkegiatan dengan serapan di bawah ambang triwulan atau deviasi fisik–keuangan di atas batas akan masuk Peringatan Dini dan email mingguan (Senin 07.00 WIT).</p></div></div><div class="grid g5">' +
      f('EWS_TW1', 'Serapan minimum TW I (%)', '', 'decimal') + f('EWS_TW2', 'Serapan minimum TW II (%)', '', 'decimal') + f('EWS_TW3', 'Serapan minimum TW III (%)', '', 'decimal') + f('EWS_TW4', 'Serapan minimum TW IV (%)', '', 'decimal') + f('EWS_DEVIASI', 'Deviasi fisik–keuangan (poin)', '', 'decimal') + '</div>' +
      '<div class="grid g3 mt">' + f('BATAS_INPUT_HARI', 'Batas tanggal input bulanan', 'Lewat tanggal ini realisasi bulan lalu dianggap terlambat', 'numeric') + f('TAHUN_AKTIF', 'Tahun anggaran aktif', 'Pastikan database tahun tersebut sudah disiapkan (tab Setup Awal)', 'numeric') + '<div class="grid g2">' + f('RENSTRA_AWAL', 'Renstra awal', '', 'numeric') + f('RENSTRA_AKHIR', 'Renstra akhir', '', 'numeric') + '</div></div></div>' +
      '<div class="kartu mb"><div class="judul-kartu"><h3>Identitas Dinas & Laporan</h3></div><div class="grid g2">' + f('NAMA_PEMDA', 'Nama pemerintah daerah') + f('NAMA_DINAS', 'Nama dinas') + f('SINGKATAN_DINAS', 'Singkatan') + f('ALAMAT_DINAS', 'Alamat (kop surat)') + f('KEPALA_DINAS', 'Nama Kepala Dinas') + f('NIP_KEPALA', 'NIP Kepala Dinas') + f('APP_URL', 'Alamat aplikasi (untuk tautan di notifikasi)', 'mis. https://dppkp-kaimana.github.io/si-renlaku/') + f('LOGO_FILE_ID', 'ID berkas logo Pemkab di Drive', 'Unggah logo ke folder 00_Templat, salin ID dari tautannya') + '</div>' +
      '<h4 class="kecil muted" style="margin:14px 0 6px">ID templat Google Docs (opsional, placeholder {{JUDUL}}, {{PERIODE}}, {{NARASI}}, {{TABEL}}, {{KEPALA}}…)</h4><div class="grid g5">' + ['LKIP', 'LPPD', 'SPM', 'KARTU', 'LRA'].map(function (j) { return f('TEMPLAT_' + j, j); }).join('') + '</div></div>' +
      '<div class="kaki-form"><button type="button" class="btn utama" data-simpan-ambang>' + ikon('simpan') + 'Simpan Pengaturan</button></div></form>';
  }
  function tabNotif(d, n) {
    var p = d.pengaturan, rh = d.rahasia.FONNTE_TOKEN || {};
    return '<div class="grid g2 mb"><div class="kartu"><div class="judul-kartu"><div><h3>Saklar Kanal & Token</h3><p>Pengiriman berjalan di latar (antrean) sehingga simpan data tetap instan.</p></div></div>' +
      '<div class="grid"><label class="baris antara"><span>' + ikon('email') + ' Email (MailApp, ±100 penerima/hari)</span><span class="sakelar"><input type="checkbox" data-kanal="email"' + (p.NOTIF_EMAIL_AKTIF === 'on' ? ' checked' : '') + '><span></span></span></label>' +
      '<label class="baris antara"><span>' + ikon('wa') + ' WhatsApp (Fonnte)</span><span class="sakelar"><input type="checkbox" data-kanal="wa"' + (p.NOTIF_WA_AKTIF === 'on' ? ' checked' : '') + '><span></span></span></label>' +
      '<div class="field"><label>Token Fonnte</label><div class="baris" style="flex-wrap:nowrap"><input type="password" data-token placeholder="' + (rh.ada ? 'Tersimpan: ' + esc(rh.samaran) + ' — isi untuk mengganti' : 'Tempel token dari fonnte.com → Device') + '" autocomplete="off"><button class="btn" data-simpan-token>Simpan</button>' + (rh.ada ? '<button class="btn bahaya" data-hapus-token title="Hapus token">' + ikon('hapus') + '</button>' : '') + '</div><span class="bantu">Disimpan di Script Properties (server), tidak di Sheets/browser. Tampil tersamar.</span></div>' +
      '<div class="grid g2"><div class="field"><label>Jeda antar pesan WA (detik)</label><input name="WA_JEDA_DETIK" value="' + esc(p.WA_JEDA_DETIK) + '" inputmode="numeric"></div><div class="field"><label>Ukuran batch WA</label><select name="WA_UKURAN_BATCH">' + R.opsi(['10', '20', '50'], p.WA_UKURAN_BATCH) + '</select></div></div>' +
      '<div class="baris"><input data-uji-tujuan placeholder="Email atau 08xx untuk uji" style="flex:1"><button class="btn" data-uji="EMAIL">' + ikon('email') + 'Uji Email</button><button class="btn" data-uji="WA">' + ikon('wa') + 'Uji WA</button></div>' +
      '<button class="btn" data-cek-wa>' + ikon('cek') + 'Cek nomor WA pegawai terdaftar</button></div></div>' +
      '<div class="kartu"><div class="judul-kartu"><div><h3>Matriks Kejadian</h3><p>Pilih kanal per kejadian (lapis kedua setelah saklar utama).</p></div></div>' +
      tbl(['Kejadian', 'WA', 'Email'], d.notifEvents.map(function (e) { return '<tr data-ev="' + e.kode + '">' + td('Kejadian', esc(e.label)) + td('WA', '<input type="checkbox" data-mx="wa"' + (e.wa ? ' checked' : '') + ' aria-label="WA">') + td('Email', e.kode === 'BLAST' ? '–' : '<input type="checkbox" data-mx="email"' + (e.email ? ' checked' : '') + ' aria-label="Email">') + '</tr>'; }), 'tbl') +
      '<div class="kaki-form"><button class="btn utama" data-simpan-mx>' + ikon('simpan') + 'Simpan Matriks</button></div></div></div>' +
      '<div class="grid g2"><div class="kartu"><div class="judul-kartu"><div><h3>Siaran (Blast) WhatsApp ke Pegawai</h3><p>Dikirim bertahap per batch dengan jeda acak (anti-blokir). Pegawai opt-out & nomor tidak terdaftar dilewati.</p></div></div>' +
      '<form id="fBlast" class="grid"><div class="field"><label>Sasaran</label><select name="sasaran">' + R.opsi([{ v: 'semua', l: 'Semua pegawai aktif' }].concat(Object.keys(B().konstanta.peran).map(function (k) { return { v: k, l: 'Peran: ' + B().konstanta.peran[k] }; })).concat((B().bidang || []).map(function (b) { return { v: b.kode, l: 'Bidang: ' + b.nama }; })), 'semua') + '</select></div><div class="field"><label>Judul</label><input name="judul" placeholder="Pengumuman"></div><div class="field"><label>Pesan</label><textarea name="pesan" rows="4" placeholder="Yth. Bapak/Ibu, batas input realisasi bulan ini tanggal 10…"></textarea></div><button type="button" class="btn utama" data-blast>' + ikon('kirim') + 'Kirim Siaran</button></form>' +
      (n.blast.length ? '<h4 class="kecil muted" style="margin:14px 0 6px">Riwayat siaran</h4>' + n.blast.map(function (b) { return '<div class="baris antara kecil" style="border-bottom:1px solid var(--border);padding:6px 0"><span>' + esc(b.judul) + ' · ' + esc(F.tgl(b.tanggal)) + '</span><span>' + b.terkirim + '/' + b.total + ' · <span class="chip ' + (b.status === 'Selesai' ? 'ok' : 'menunggu') + '">' + esc(b.status) + '</span></span></div>'; }).join('') : '') + '</div>' +
      '<div class="kartu"><div class="judul-kartu"><div><h3>Antrean Notifikasi</h3><p>Antri ' + (n.ringkas.Antri || 0) + ' · Terkirim ' + (n.ringkas.Terkirim || 0) + ' · Gagal ' + (n.ringkas.Gagal || 0) + '</p></div><button class="btn kcl" data-kuras>' + ikon('kirim') + 'Proses sekarang</button></div>' +
      (n.terakhir.length ? '<div style="max-height:420px;overflow:auto">' + n.terakhir.map(function (r) { return '<div class="baris antara kecil" style="border-bottom:1px solid var(--border);padding:7px 0;flex-wrap:nowrap"><span class="flex1">' + ikon(r.kanal === 'WA' ? 'wa' : 'email', 'kcl') + ' <b>' + esc(r.nama || r.tujuan) + '</b> · ' + esc(r.event) + '<br><span class="muted">' + esc(F.tgl(r.dibuat)) + ' · ' + esc(r.tujuan) + (r.respon ? ' · ' + esc(r.respon) : '') + '</span></span><span class="chip ' + (r.status === 'Terkirim' ? 'ok' : r.status === 'Gagal' ? 'kembali' : 'menunggu') + '">' + esc(r.status) + '</span></div>'; }).join('') + '</div>' : kosong('Belum ada notifikasi.')) + '</div></div>';
  }
  function tabSetup(d) {
    var s = d.sistem, th = d.pengaturan.TAHUN_AKTIF;
    return '<div class="grid g2"><div class="kartu"><div class="judul-kartu"><div><h3>Status Sistem</h3><p>' + esc(s.mode) + (s.versi ? ' · v' + esc(s.versi) : '') + '</p></div><span class="chip ok">' + ikon('cek', 'kcl') + 'Aktif</span></div><div class="grid" style="gap:8px">' +
      '<div class="kotak-banding baris antara"><span>Spreadsheet MASTER</span>' + (s.spreadsheetMaster !== '-' ? '<a class="btn kcl" target="_blank" rel="noopener" href="' + esc(s.spreadsheetMaster) + '">Buka</a>' : '<span class="muted">–</span>') + '</div>' +
      (Array.isArray(s.spreadsheetTahun) ? s.spreadsheetTahun.map(function (t) { return '<div class="kotak-banding baris antara"><span>Spreadsheet ' + esc(t.tahun) + '</span><a class="btn kcl" target="_blank" rel="noopener" href="' + esc(t.url) + '">Buka</a></div>'; }).join('') : '') +
      '<div class="kotak-banding baris antara"><span>Folder Drive</span>' + (s.folder !== '-' ? '<a class="btn kcl" target="_blank" rel="noopener" href="' + esc(s.folder) + '">Buka</a>' : '<span class="muted">–</span>') + '</div>' +
      '<div class="kotak-banding baris antara"><span>Pemicu waktu</span><span class="kecil">' + esc((s.pemicu || []).join(', ') || '—') + '</span></div>' +
      (s.kuotaEmail !== undefined ? '<div class="kotak-banding baris antara"><span>Sisa kuota email hari ini</span><b>' + s.kuotaEmail + '</b></div>' : '') +
      '<div class="kotak-banding baris antara"><span>Antrean notifikasi</span><b>' + s.antrean + '</b></div>' +
      '<div class="kotak-banding baris antara"><span>Rahasia sesi (SESSION_SECRET)</span><span class="chip ' + (d.rahasia.SESSION_SECRET.ada ? 'ok' : 'kembali') + '">' + (d.rahasia.SESSION_SECRET.ada ? 'Tersimpan di Script Properties' : 'Belum') + '</span></div></div></div>' +
      '<div class="kartu"><div class="judul-kartu"><div><h3>Setup Awal & Tahun Anggaran (F-95)</h3><p>Pemasangan pertama dilakukan sekali dari editor Apps Script: jalankan <code>setupAppEnvironment</code>. Langkah di bawah aman diulang.</p></div></div>' +
      '<div class="field"><label>Siapkan database tahun anggaran</label><div class="baris"><input data-tahun-baru inputmode="numeric" value="' + (+th + 1) + '" style="width:120px"><button class="btn utama" data-tahun>' + ikon('tambah') + 'Siapkan Tahun</button></div><span class="bantu">Membuat spreadsheet DB_SI-RENLAKU_&lt;tahun&gt; + folder Drive. Lalu ubah Tahun Aktif di tab Ambang & Umum.</span></div>' +
      '<div class="arahan mt">' + ikon('info') + '<div><b>Fungsi editor (Apps Script)</b><br><code>isiDataContoh</code> — data uji UAT · <code>resetPinSuperadmin</code> — PIN darurat · <code>bersihkanCache</code> — setelah edit langsung di Sheets · <code>pindaiMigrasi</code>/<code>jalankanMigrasi</code> — impor dari spreadsheet lama · <code>cadangkanMingguan</code> — salinan ke folder Arsip.</div></div></div></div>';
  }
  function pasangPengaturan(ctx, d) {
    ctx.on('click', '[data-user]', function (e, b) { formPengguna(d.pengguna.filter(function (u) { return u.email === b.getAttribute('data-user'); })[0]); });
    ctx.on('change', '[data-aktif]', function (e, c) { var u = d.pengguna.filter(function (x) { return x.email === c.getAttribute('data-aktif'); })[0]; T('set.simpanUser', { email: u.email, nama: u.nama, nip: u.nip, jabatan: u.jabatan, bidang: u.bidang, peran: u.peran, wa: u.wa, optOut: u.optOut, aktif: c.checked }).then(function () { R.toast('Status ' + u.nama + ': ' + (c.checked ? 'aktif' : 'nonaktif'), 'ok'); Router.tampilkan({ diam: true }); }, function (er) { c.checked = !c.checked; galatAksi(er); }); });
    ctx.on('click', '[data-reset]', function (e, b) { var em = b.getAttribute('data-reset'); R.konfirmasi('Reset PIN?', 'PIN baru dibuat untuk ' + em + ' dan semua sesinya berakhir.', 'Reset PIN', true).then(function (y) { if (y) T('set.resetPin', { email: em }).then(function (r) { tampilPin(em, r.pin); }, galatAksi); }); });
    ctx.on('click', '[data-wil]', function (e, b) { formWilayah(d.wilayah.filter(function (w) { return w.kode === b.getAttribute('data-wil'); })[0]); });
    ctx.on('click', '[data-bid]', function (e, b) { var x = d.bidang.filter(function (w) { return w.kode === b.getAttribute('data-bid'); })[0] || {}; var m = R.modal({ judul: x.kode ? 'Ubah Bidang' : 'Tambah Bidang', isi: '<form class="grid g3"><div class="field"><label>Kode</label><input name="kode" value="' + esc(x.kode || '') + '"' + (x.kode ? ' readonly' : '') + ' placeholder="PRM"></div><div class="field"><label>Nama</label><input name="nama" value="' + esc(x.nama || '') + '"></div><div class="field"><label>Singkat</label><input name="singkat" value="' + esc(x.singkat || '') + '"></div></form>', tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', klik: function () { return T('set.simpanBidang', R.formData(m.el)).then(function () { R.toast('Bidang tersimpan.', 'ok'); R.segarkanBoot(); Router.muatUlang(); }); } }] }); });
    ctx.on('click', '[data-kunci]', function (e, b) { var per = b.getAttribute('data-kunci'), on = b.getAttribute('data-on') === '1'; R.konfirmasi((on ? 'Buka' : 'Kunci') + ' periode ' + per + '?', on ? 'Data Terkunci pada periode ini kembali menjadi Terverifikasi dan dapat diubah Superadmin.' : 'Data Terverifikasi pada periode ini menjadi Terkunci. Penginput tidak dapat mengubah data periode ini.', on ? 'Buka kunci' : 'Kunci', !on).then(function (y) { if (y) T('set.kunciPeriode', { periode: per, kunci: !on }).then(function (r) { R.toast('Periode ' + per + (on ? ' dibuka' : ' dikunci') + ' · ' + r.baris + ' baris diperbarui.', 'ok'); Router.muatUlang(); }, galatAksi); }); });
    ctx.on('click', '[data-simpan-ambang]', function (e, b) { var f = $('#fAmbang', ctx.el); b.classList.add('sibuk'); T('set.simpanPengaturan', { data: R.formData(f) }).then(function (r) { b.classList.remove('sibuk'); R.toast(r.diubah.length ? r.diubah.length + ' pengaturan disimpan.' : 'Tidak ada perubahan.', 'ok'); if (r.diubah.length) { R.segarkanBoot(); Router.muatUlang(); } }, function (er) { b.classList.remove('sibuk'); R.tampilGalat(er, f); }); });
    ctx.on('click', '[data-simpan-token]', function () { var v = $('[data-token]', ctx.el).value.trim(); if (!v) return R.toast('Isi token terlebih dahulu.', 'galat'); T('set.simpanRahasia', { data: { FONNTE_TOKEN: v } }).then(function () { R.toast('Token Fonnte tersimpan di Script Properties.', 'ok'); Router.muatUlang(); }, galatAksi); });
    ctx.on('click', '[data-hapus-token]', function () { R.konfirmasi('Hapus token Fonnte?', 'Notifikasi WhatsApp akan berhenti.', 'Hapus', true).then(function (y) { if (y) T('set.simpanRahasia', { data: { FONNTE_TOKEN: '__HAPUS__' } }).then(function () { R.toast('Token dihapus.', 'ok'); Router.muatUlang(); }, galatAksi); }); });
    ctx.on('click', '[data-simpan-mx]', function () { var mx = {}; $$('tr[data-ev]', ctx.el).forEach(function (tr) { var w = $('[data-mx=wa]', tr), em = $('[data-mx=email]', tr); mx[tr.getAttribute('data-ev')] = { wa: w ? w.checked : false, email: em ? em.checked : false }; });
      var wa = $('[data-kanal=wa]', ctx.el).checked, em = $('[data-kanal=email]', ctx.el).checked;
      T('notif.simpanMatriks', { matriks: mx, waAktif: wa, emailAktif: em }).then(function () { return T('set.simpanPengaturan', { data: { WA_JEDA_DETIK: $('[name=WA_JEDA_DETIK]', ctx.el).value, WA_UKURAN_BATCH: $('[name=WA_UKURAN_BATCH]', ctx.el).value } }); }).then(function () { R.toast('Pengaturan notifikasi tersimpan.', 'ok'); Router.muatUlang(); }, galatAksi); });
    ctx.on('change', '[data-kanal]', function () { var wa = $('[data-kanal=wa]', ctx.el).checked, em = $('[data-kanal=email]', ctx.el).checked; T('notif.simpanMatriks', { matriks: (function () { var mx = {}; d.notifEvents.forEach(function (e) { mx[e.kode] = { wa: e.wa, email: e.email }; }); return mx; })(), waAktif: wa, emailAktif: em }).then(function () { R.toast('Saklar kanal tersimpan.', 'ok'); }, galatAksi); });
    ctx.on('click', '[data-uji]', function (e, b) { var tj = $('[data-uji-tujuan]', ctx.el).value.trim(); b.classList.add('sibuk'); T('notif.uji', { kanal: b.getAttribute('data-uji'), tujuan: tj }).then(function (r) { b.classList.remove('sibuk'); R.toast(r.pesan, r.ok ? 'ok' : 'galat', 7000); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
    ctx.on('click', '[data-cek-wa]', function (e, b) { b.classList.add('sibuk'); T('notif.cekWA', {}).then(function (r) { b.classList.remove('sibuk'); R.toast(r.dicek + ' nomor diperiksa.', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
    ctx.on('click', '[data-blast]', function (e, b) { var f = $('#fBlast', ctx.el), dd = R.formData(f); R.konfirmasi('Kirim siaran WhatsApp?', 'Pesan dikirim bertahap ke sasaran "' + f.sasaran.options[f.sasaran.selectedIndex].text + '".', 'Kirim').then(function (y) { if (!y) return; b.classList.add('sibuk'); T('notif.blast', dd).then(function (r) { b.classList.remove('sibuk'); R.toast(r.total + ' pesan masuk antrean siaran.', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); R.tampilGalat(er, f); }); }); });
    ctx.on('click', '[data-kuras]', function (e, b) { b.classList.add('sibuk'); T('notif.kuras', {}).then(function (r) { b.classList.remove('sibuk'); R.toast((r.diproses || 0) + ' notifikasi diproses.', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
    ctx.on('click', '[data-tahun]', function (e, b) { var t = $('[data-tahun-baru]', ctx.el).value; b.classList.add('sibuk'); T('set.tahunBaru', { tahun: t }, { batasMs: 120000 }).then(function (r) { b.classList.remove('sibuk'); R.toast('Database tahun ' + r.tahun + ' siap.', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); galatAksi(er); }); });
  }
  function tampilPin(email, pin) {
    R.modal({ judul: 'PIN untuk ' + email, isi: '<p style="margin:0">Sampaikan PIN ini kepada pegawai secara langsung. <b>PIN hanya ditampilkan sekali.</b> Minta pegawai menggantinya setelah masuk (klik foto profil → Ganti PIN).</p><div class="pin-tampil">' + esc(pin) + '</div>',
      tombol: [{ teks: 'Salin PIN', ikon: 'dokumen', klik: function () { try { navigator.clipboard.writeText(pin); R.toast('PIN disalin.', 'ok'); } catch (e) { } return false; } }, { teks: 'Selesai', kelas: 'utama', tutup: true }] });
  }
  function formPengguna(u) {
    var baru = !u; u = u || { peran: 'operator', bidang: '', aktif: true };
    var m = R.modal({ judul: baru ? 'Tambah Pengguna' : 'Ubah Pengguna', lebar: true, isi: '<form class="grid g3" novalidate><div class="field"><label>Email kedinasan</label><input name="email" type="email" value="' + esc(u.email || '') + '"' + (baru ? '' : ' readonly') + '></div><div class="field"><label>Nama lengkap & gelar</label><input name="nama" value="' + esc(u.nama || '') + '"></div><div class="field"><label>NIP</label><input name="nip" inputmode="numeric" value="' + esc(u.nip || '') + '"></div>' +
      '<div class="field"><label>Jabatan</label><input name="jabatan" value="' + esc(u.jabatan || '') + '"></div><div class="field"><label>Peran</label><select name="peran">' + R.opsi(Object.keys(B().konstanta.peran).map(function (k) { return { v: k, l: B().konstanta.peran[k] }; }), u.peran) + '</select></div><div class="field"><label>Bidang</label><select name="bidang">' + R.opsi([{ v: 'SEMUA', l: 'Semua bidang' }].concat((B().bidang || []).map(function (b) { return { v: b.kode, l: b.nama }; })), u.bidang || 'SEMUA') + '</select><span class="bantu">Kabid & Operator hanya melihat data bidangnya (disaring di server).</span></div>' +
      '<div class="field"><label>No. WhatsApp</label><input name="wa" inputmode="tel" value="' + esc(u.wa || '') + '" placeholder="0812xxxxxxx"></div><label class="cek" style="align-self:center"><input type="checkbox" name="optOut"' + (u.optOut ? ' checked' : '') + '> Tidak menerima siaran WA</label><label class="cek" style="align-self:center"><input type="checkbox" name="aktif"' + (u.aktif !== false ? ' checked' : '') + '> Akun aktif</label></form>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Peran</th><th>Hak akses ringkas</th></tr></thead><tbody><tr><td>Superadmin</td><td>Semua menu, verifikasi, kunci periode, pengguna, laporan</td></tr><tr><td>Pimpinan</td><td>Lihat dashboard, laporan, audit; beri catatan arahan</td></tr><tr><td>Kabid</td><td>Periksa & ajukan data bidang ke Kasubag</td></tr><tr><td>Operator Bidang</td><td>Input realisasi, SPM, bukti bidangnya</td></tr><tr><td>Operator Keuangan</td><td>Input realisasi keuangan (SP2D) semua subkegiatan</td></tr><tr><td>Evaluator</td><td>Lihat dashboard & unduh laporan</td></tr></tbody></table></div>',
      tombol: [{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { var d = R.formData(m.el); d.baru = baru; return T('set.simpanUser', d).then(function (r) { R.toast('Pengguna tersimpan.', 'ok'); Router.muatUlang(); if (r.pin) tampilPin(r.email, r.pin); }); } }] });
  }
  function formWilayah(w) {
    w = w || {};
    var m = R.modal({ judul: w.kode ? 'Ubah Wilayah' : 'Tambah Wilayah', isi: '<form class="grid g3"><div class="field"><label>Kode</label><input name="kode" value="' + esc(w.kode || '') + '"' + (w.kode ? ' readonly' : '') + ' placeholder="D01 atau D01.05"></div><div class="field"><label>Distrik</label><input name="distrik" value="' + esc(w.distrik || '') + '"></div><div class="field"><label>Kampung (kosong untuk distrik)</label><input name="kampung" value="' + esc(w.kampung || '') + '"></div></form>',
      tombol: (w.kode ? [{ teks: 'Hapus', kelas: 'bahaya', ikon: 'hapus', klik: function () { return T('set.hapusWilayah', { kode: w.kode }).then(function () { R.toast('Wilayah dihapus.', 'ok'); R.segarkanBoot(); Router.muatUlang(); }); } }] : []).concat([{ teks: 'Batal', tutup: true }, { teks: 'Simpan', kelas: 'utama', ikon: 'simpan', klik: function () { return T('set.simpanWilayah', R.formData(m.el)).then(function () { R.toast('Wilayah tersimpan.', 'ok'); R.segarkanBoot(); Router.muatUlang(); }); } }]) });
  }
})();
