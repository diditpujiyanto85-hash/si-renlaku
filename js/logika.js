/* =====================================================================
 * Logika.gs — SI-RENLAKU Kaimana
 * Logika bisnis MURNI: aturan, RBAC, alur status, perhitungan capaian,
 * Early Warning, dan data laporan. Hanya memakai CC.env (adaptor), jadi
 * berkas yang sama dipakai di server (Apps Script) dan di mode demo
 * peramban (frontend/js/logika.js adalah salinan persis berkas ini).
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.VERSI = '1.2.0';
CC.A = {};

/* ---------------------------------------------------------------------
 * 1. SKEMA DATA (nama header = kontrak; baca/tulis selalu lewat nama)
 * ------------------------------------------------------------------- */
CC.SKEMA = {
  master: {
    Pohon_Kinerja: ['ID', 'Level', 'Kode_Rekening', 'Uraian', 'ID_Induk', 'Bidang', 'Periode_Renstra', 'Aktif'],
    Kamus_Indikator: ['ID', 'ID_Pohon', 'Nama_Indikator', 'Jenis', 'Satuan', 'Rumus', 'Definisi_Operasional', 'Polaritas', 'Sumber_Data', 'Target_T1', 'Target_T2', 'Target_T3', 'Target_T4', 'Target_T5'],
    Master_Wilayah: ['Kode', 'Distrik', 'Kampung'],
    Bidang: ['Kode', 'Nama', 'Singkat'],
    Pengguna: ['Email', 'Nama', 'NIP', 'Jabatan', 'Bidang', 'Peran', 'Hash_PIN', 'Salt', 'Aktif', 'Login_Terakhir', 'No_WA', 'Gagal_Login', 'Kunci_Sampai', 'Opt_Out_WA', 'Status_WA'],
    Regulasi: ['ID', 'Judul', 'Nomor', 'Tahun', 'Kategori', 'URL_Drive'],
    Pengaturan: ['Kunci', 'Nilai'],
    AntrianNotif: ['ID', 'Kanal', 'Tujuan', 'Nama_Penerima', 'Subjek', 'Pesan', 'Event', 'Ref_ID', 'Blast_ID', 'Status', 'Percobaan', 'Respon', 'Dibuat', 'Dikirim'],
    BlastWA: ['ID', 'Judul', 'Pesan', 'Sasaran', 'Total', 'Terkirim', 'Gagal', 'Ukuran_Batch', 'Jeda_Detik', 'Status', 'Dibuat_Oleh', 'Tanggal', 'Selesai']
  },
  tahun: {
    Renja_RKA: ['ID', 'Tahun', 'ID_Subkegiatan', 'Pagu', 'Pagu_Perubahan', 'Sumber_Dana', 'Kode_Wilayah', 'PPTK', 'Target_Awal', 'Target_Perubahan', 'Satuan', 'Status', 'Rencana_Fisik', 'Rencana_Keuangan'],
    Rincian_Belanja: ['ID', 'Tahun', 'ID_Subkegiatan', 'Kode_Rekening', 'Uraian', 'Koefisien', 'Volume', 'Satuan', 'Harga_Satuan', 'Jumlah', 'Jumlah_Perubahan', 'Sumber_Dana', 'Keterangan'],
    Realisasi: ['ID', 'Tahun', 'Bulan', 'Triwulan', 'ID_Indikator', 'ID_Subkegiatan', 'Target', 'Realisasi_Output', 'Progres_Fisik_Persen', 'Realisasi_Keuangan_Rp', 'Kode_Wilayah', 'Catatan_Kendala', 'Status_Validasi', 'Catatan_Verifikator', 'Diinput_Oleh', 'Waktu_Input', 'Diverifikasi_Oleh', 'Waktu_Verifikasi'],
    Realisasi_Rincian: ['ID', 'Tahun', 'Bulan', 'ID_Subkegiatan', 'ID_Rincian', 'Kode_Rekening', 'Uraian', 'Realisasi_Rp', 'Diinput_Oleh', 'Waktu_Input'],
    SPM_Perumahan: ['ID', 'Tahun', 'Jenis_Layanan', 'Kode_Wilayah', 'Jumlah_Sasaran', 'Satuan', 'Terlayani', 'Persen_Capaian', 'Bidang', 'Status_Validasi', 'Catatan_Verifikator', 'Diinput_Oleh', 'Waktu'],
    Data_Dukung: ['ID', 'Tabel_Rujukan', 'ID_Rujukan', 'Jenis_Bukti', 'Nama_Berkas', 'URL_Drive', 'File_ID', 'Latitude', 'Longitude', 'Tanggal_Ambil', 'Pengunggah', 'Waktu_Unggah'],
    Kalender_Kinerja: ['ID', 'Agenda', 'Jenis_Laporan', 'Tenggat', 'Bidang', 'Keterangan', 'Status_Kelengkapan', 'Persen_Kelengkapan'],
    Catatan_Pimpinan: ['ID', 'Rujukan', 'Isi_Catatan', 'Dari', 'Waktu', 'Ditindaklanjuti'],
    Laporan_Terbit: ['ID', 'Jenis', 'Judul', 'Tahun', 'Periode', 'Bidang', 'URL_PDF', 'URL_DOCX', 'ID_Doc', 'Status', 'Dibuat_Oleh', 'Waktu'],
    Audit_Log: ['Waktu', 'Email', 'Peran', 'Aksi', 'Tabel', 'ID_Data', 'Nilai_Lama', 'Nilai_Baru'],
    Notifikasi_Log: ['Waktu', 'Jenis', 'Penerima', 'Status', 'Pesan']
  }
};
/* kolom kunci per tabel (null = tabel log tanpa kunci) */
CC.KUNCI_TABEL = { Pengguna: 'Email', Pengaturan: 'Kunci', Master_Wilayah: 'Kode', Bidang: 'Kode', Audit_Log: null, Notifikasi_Log: null };
/* kolom yang wajib berformat teks (@) agar nol di depan tidak hilang */
CC.KOLOM_TEKS = ['NIP', 'No_WA', 'Kode_Rekening', 'Kode', 'Kode_Wilayah', 'Tujuan', 'Nomor', 'Hash_PIN', 'Salt'];

CC.PERAN = {
  superadmin: 'Superadmin', pimpinan: 'Pimpinan', kabid: 'Kabid',
  operator: 'Operator Bidang', keuangan: 'Operator Keuangan', evaluator: 'Evaluator'
};
CC.SEMUA_PERAN = ['superadmin', 'pimpinan', 'kabid', 'operator', 'keuangan', 'evaluator'];
CC.MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard', peran: CC.SEMUA_PERAN },
  { id: 'perencanaan', label: 'Perencanaan', ikon: 'pohon', peran: CC.SEMUA_PERAN },
  { id: 'renaksi', label: 'Renaksi & Monitoring', ikon: 'monitor', peran: ['superadmin', 'pimpinan', 'kabid', 'operator', 'keuangan'] },
  { id: 'realisasi', label: 'Realisasi', ikon: 'realisasi', peran: ['superadmin', 'kabid', 'operator', 'keuangan'] },
  { id: 'spm', label: 'SPM Perumahan', ikon: 'rumah', peran: ['superadmin', 'kabid', 'operator', 'pimpinan'] },
  { id: 'verifikasi', label: 'Verifikasi', ikon: 'verif', peran: ['superadmin', 'kabid'] },
  { id: 'laporan', label: 'Laporan', ikon: 'laporan', peran: ['superadmin', 'pimpinan', 'kabid', 'evaluator'] },
  { id: 'kalender', label: 'Kalender', ikon: 'kalender', peran: CC.SEMUA_PERAN },
  { id: 'kamus', label: 'Kamus & Regulasi', ikon: 'kamus', peran: CC.SEMUA_PERAN },
  { id: 'audit', label: 'Audit Trail', ikon: 'audit', peran: ['pimpinan'] },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan', peran: ['superadmin'] }
];
CC.STATUS = { DRAF: 'Draf', DIAJUKAN: 'Diajukan', MENUNGGU: 'Menunggu Verifikasi', KEMBALI: 'Dikembalikan', OK: 'Terverifikasi', KUNCI: 'Terkunci' };
CC.JENIS_SPM = ['Rehabilitasi rumah korban bencana', 'Fasilitasi rumah warga terdampak relokasi'];
CC.SUMBER_DANA = ['DAU', 'DBH SDA Pertambangan Minyak Bumi-Papua-Infrastruktur', 'Dana Otonomi Khusus 1%-Papua-Sosial', 'Dana Otonomi Khusus 1%-Papua-Administrasi Pemerintahan', 'Sisa DBH SDA Pertambangan Gas Alam-Papua-Infrastruktur', 'DAK Fisik', 'Otsus 1%', 'DBH', 'APBD Kab', 'Lainnya'];
CC.JENIS_BUKTI = ['Foto', 'Berita Acara', 'Daftar Penerima', 'Dokumen Legal', 'Data Spasial'];
CC.JENIS_LAPORAN_KAL = ['Renja', 'RKA', 'Realisasi Bulanan', 'Realisasi Triwulan', 'LKIP', 'LPPD', 'SPM', 'Lainnya'];
CC.PENGATURAN_BAWAAN = {
  NAMA_PEMDA: 'Pemerintah Kabupaten Kaimana',
  NAMA_DINAS: 'Dinas Pertanahan, Perumahan, dan Kawasan Permukiman',
  SINGKATAN_DINAS: 'DPPKP Kabupaten Kaimana',
  ALAMAT_DINAS: 'Jl. Utarom, Kaimana, Papua Barat',
  KEPALA_DINAS: '', NIP_KEPALA: '',
  TAHUN_AKTIF: '', RENSTRA_AWAL: '2025', RENSTRA_AKHIR: '2029',
  EWS_TW1: '20', EWS_TW2: '45', EWS_TW3: '70', EWS_TW4: '90', EWS_DEVIASI: '15',
  BATAS_INPUT_HARI: '10',
  KUNCI_PERIODE: '[]',
  NOTIF_EMAIL_AKTIF: 'on', NOTIF_WA_AKTIF: 'off', NOTIF_MATRIKS: '{}',
  WA_JEDA_DETIK: '5', WA_UKURAN_BATCH: '20',
  APP_URL: '', LOGO_FILE_ID: '',
  TEMPLAT_LKIP: '', TEMPLAT_LPPD: '', TEMPLAT_SPM: '', TEMPLAT_KARTU: '', TEMPLAT_LRA: ''
};
/* pengaturan yang boleh dibaca semua pengguna (allowlist) */
CC.SETTING_PUBLIK = ['NAMA_PEMDA', 'NAMA_DINAS', 'SINGKATAN_DINAS', 'ALAMAT_DINAS', 'KEPALA_DINAS', 'NIP_KEPALA', 'TAHUN_AKTIF', 'RENSTRA_AWAL', 'RENSTRA_AKHIR', 'EWS_TW1', 'EWS_TW2', 'EWS_TW3', 'EWS_TW4', 'EWS_DEVIASI', 'BATAS_INPUT_HARI', 'KUNCI_PERIODE'];

/* Kejadian notifikasi (matriks per kejadian bisa diubah di Pengaturan) */
CC.NOTIF_EVENTS = {
  DATA_DIKEMBALIKAN: { label: 'Data dikembalikan verifikator', wa: true, email: true, subjek: 'Data dikembalikan: {judul}',
    pesan: 'Yth. {nama},\nData *{judul}* periode {periode} DIKEMBALIKAN oleh verifikator.\nCatatan: {catatan}\nSilakan perbaiki di SI-RENLAKU: {link}\n— {dinas}' },
  DATA_DIAJUKAN: { label: 'Data diajukan ke Kasubag (menunggu verifikasi)', wa: false, email: true, subjek: 'Menunggu verifikasi: {jumlah} data',
    pesan: 'Yth. {nama},\n{jumlah} data dari {bidang} diajukan dan menunggu verifikasi.\nBuka: {link}\n— {dinas}' },
  DATA_DIAJUKAN_KABID: { label: 'Operator mengajukan data ke Kabid', wa: false, email: true, subjek: 'Pemeriksaan Kabid: {jumlah} data',
    pesan: 'Yth. {nama},\n{jumlah} data dari operator {bidang} diajukan untuk Anda periksa.\nBuka: {link}\n— {dinas}' },
  DATA_TERVERIFIKASI: { label: 'Data terverifikasi', wa: false, email: false, subjek: 'Data terverifikasi: {judul}',
    pesan: 'Data *{judul}* periode {periode} telah TERVERIFIKASI.\n— {dinas}' },
  EWS_MINGGUAN: { label: 'Early Warning mingguan (ringkasan)', wa: true, email: true, subjek: 'Peringatan Dini Kinerja — {jumlah} subkegiatan',
    pesan: 'Yth. {nama},\nPeringatan Dini SI-RENLAKU ({tanggal}):\n{daftar}\nDetail: {link}\n— {dinas}' },
  PENGINGAT_TENGGAT: { label: 'Pengingat tenggat (H-7 & H-3)', wa: true, email: true, subjek: 'Pengingat: {agenda} ({sisa} hari lagi)',
    pesan: 'Yth. {nama},\nTenggat *{agenda}* jatuh pada {tenggat} ({sisa} hari lagi). Kelengkapan {bidang}: {persen}%.\nMohon segera dilengkapi: {link}\n— {dinas}' },
  BLAST: { label: 'Pesan siaran (blast) admin', wa: true, email: false, subjek: '{judul}', pesan: '{pesan}' }
};

/* ---------------------------------------------------------------------
 * 2. UTILITAS
 * ------------------------------------------------------------------- */
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; };
CC.num = function (v) { if (v === '' || v === null || v === undefined) return 0; if (typeof v === 'number') return isFinite(v) ? v : 0; var n = Number(String(v).replace(/\s/g, '').replace(/,/g, '.')); return isFinite(n) ? n : 0; };
CC.adaNilai = function (v) { return !(v === '' || v === null || v === undefined); };
CC.bulat = function (n, d) { var p = Math.pow(10, d === undefined ? 1 : d); return Math.round(n * p) / p; };
CC.tw = function (bulan) { return Math.ceil(CC.num(bulan) / 3); };
CC.pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
CC.iso = function (d) { d = d || CC.env.now(); return d.getFullYear() + '-' + CC.pad(d.getMonth() + 1, 2) + '-' + CC.pad(d.getDate(), 2) + ' ' + CC.pad(d.getHours(), 2) + ':' + CC.pad(d.getMinutes(), 2); };
CC.tgl = function (d) { d = d || CC.env.now(); return d.getFullYear() + '-' + CC.pad(d.getMonth() + 1, 2) + '-' + CC.pad(d.getDate(), 2); };
CC.keTanggal = function (s) { if (!s) return null; if (s instanceof Date) return s; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
CC.BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.BLN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
CC.ROMAWI = ['', 'I', 'II', 'III', 'IV'];
CC.rp = function (n) { n = Math.round(CC.num(n)); var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-Rp ' : 'Rp ') + s; };
CC.rpRingkas = function (n) { n = CC.num(n); var a = Math.abs(n); if (a >= 1e12) return 'Rp ' + CC.bulat(n / 1e12, 2).toString().replace('.', ',') + ' T'; if (a >= 1e9) return 'Rp ' + CC.bulat(n / 1e9, 2).toString().replace('.', ',') + ' M'; if (a >= 1e6) return 'Rp ' + CC.bulat(n / 1e6, 0) + ' Jt'; return CC.rp(n); };
CC.persen = function (n, d) { return String(CC.bulat(n, d === undefined ? 1 : d)).replace('.', ',') + '%'; };
CC.emailOk = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim()); };
CC.hp08 = function (v) { var s = String(v || '').replace(/[^\d+]/g, ''); if (!s) return ''; if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.charAt(0) === '8') s = '0' + s; return s; };
CC.hp62 = function (v) { var s = CC.hp08(v); return s ? '62' + s.slice(1) : ''; };
CC.hpOk = function (v) { return /^08\d{7,12}$/.test(CC.hp08(v)); };
CC.isiTemplate = function (t, v) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : ''; }); };
CC.json = function (s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } };
CC.bersih = function (s, maks) { s = String(s === undefined || s === null ? '' : s).trim(); return maks ? s.slice(0, maks) : s; };
CC.salin = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (k.charAt(0) !== '_') r[k] = o[k]; }); return r; };

/* ---------------------------------------------------------------------
 * 3. AKSES DATA (lewat adaptor CC.env.db)
 * ------------------------------------------------------------------- */
CC.tahunAktif = function () { return String(CC.set('TAHUN_AKTIF', CC.env.now().getFullYear())); };
CC.T = function (nama, tahun) { return CC.SKEMA.tahun[nama] ? nama + '@' + String(tahun || CC.tahunAktif()) : nama; };
CC.semua = function (nama, tahun) { return CC.env.db.all(CC.T(nama, tahun)); };
CC.ambil = function (nama, id, tahun) { return CC.env.db.get(CC.T(nama, tahun), id); };
CC.tambah = function (nama, rows, tahun) { CC.env.db.insert(CC.T(nama, tahun), rows); };
CC.ubah = function (nama, id, patch, tahun) { CC.env.db.update(CC.T(nama, tahun), id, patch); };
CC.hapusBaris = function (nama, id, tahun) {
  var t = CC.T(nama, tahun), cols = CC.SKEMA.master[nama] || CC.SKEMA.tahun[nama], kosong = {};
  cols.forEach(function (c) { kosong[c] = ''; }); CC.env.db.update(t, id, kosong);
};
CC.idBaru = function (nama, prefix, lebar, tahun) {
  var rows = CC.semua(nama, tahun), kol = CC.KUNCI_TABEL[nama] || 'ID', maks = 0;
  rows.forEach(function (r) { var s = String(r[kol] || ''); if (s.indexOf(prefix) === 0) { var n = parseInt(s.slice(prefix.length), 10); if (n > maks) maks = n; } });
  return prefix + CC.pad(maks + 1, lebar || 4);
};
CC._SET = null;
CC.set = function (k, def) {
  if (!CC._SET) { CC._SET = {}; CC.env.db.all('Pengaturan').forEach(function (r) { CC._SET[r.Kunci] = r.Nilai; }); }
  var v = CC._SET[k];
  if (v === undefined || v === '') v = CC.PENGATURAN_BAWAAN[k];
  return v === undefined || v === '' ? (def === undefined ? '' : def) : v;
};
CC.setSimpan = function (k, v) {
  v = String(v === undefined || v === null ? '' : v);
  if (CC.env.db.get('Pengaturan', k)) CC.env.db.update('Pengaturan', k, { Nilai: v });
  else CC.env.db.insert('Pengaturan', [{ Kunci: k, Nilai: v }]);
  if (CC._SET) CC._SET[k] = v;
};
CC.mapBidang = function () { var m = {}; CC.semua('Bidang').forEach(function (b) { m[b.Kode] = b; }); return m; };
CC.namaBidang = function (kode, mb) { mb = mb || CC.mapBidang(); return mb[kode] ? mb[kode].Nama : (kode || '—'); };
CC.mapWilayah = function () { var m = {}; CC.semua('Master_Wilayah').forEach(function (w) { m[w.Kode] = w; }); return m; };
CC.distrikDari = function (kode) { return String(kode || '').split('.')[0]; };
CC.namaWilayah = function (kode, mw) {
  if (!kode) return '—'; mw = mw || CC.mapWilayah(); var w = mw[kode];
  if (!w) { var d = mw[CC.distrikDari(kode)]; return d ? 'Distrik ' + d.Distrik : kode; }
  return w.Kampung ? 'Kp. ' + w.Kampung + ', ' + w.Distrik : 'Distrik ' + w.Distrik;
};

/* ---------------------------------------------------------------------
 * 4. AUDIT & SESI
 * ------------------------------------------------------------------- */
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin)/i;
CC.redaksi = function (o) {
  if (!o || typeof o !== 'object') return o; var r = {};
  Object.keys(o).forEach(function (k) { r[k] = CC.POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : o[k]; }); return r;
};
CC.audit = function (ctx, aksi, tabel, id, lama, baru, tahun) {
  CC.tambah('Audit_Log', [{
    Waktu: CC.iso(), Email: ctx && ctx.u ? ctx.u.Email : '-', Peran: ctx && ctx.u ? ctx.u.Peran : '-',
    Aksi: aksi, Tabel: tabel, ID_Data: id || '',
    Nilai_Lama: lama ? JSON.stringify(CC.redaksi(CC.salin(lama))).slice(0, 4000) : '',
    Nilai_Baru: baru ? JSON.stringify(CC.redaksi(CC.salin(baru))).slice(0, 4000) : ''
  }], tahun);
};
CC.SESI_JAM = 8;
CC.b64u = function (s) { return CC.env.b64enc(s).replace(/=+$/, ''); };
CC.buatToken = function (u) {
  var now = CC.env.now().getTime();
  var body = CC.b64u(JSON.stringify({ e: u.Email, r: u.Peran, i: now, x: now + CC.SESI_JAM * 3600e3 }));
  return body + '.' + CC.env.hmac(body);
};
CC.samaAman = function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
CC.verifikasiToken = function (t, sesi) {
  try {
    var p = String(t || '').split('.'); if (p.length !== 2 || !CC.samaAman(CC.env.hmac(p[0]), p[1])) return null;
    var d = JSON.parse(CC.env.b64dec(p[0])), now = CC.env.now().getTime();
    if (!d.x || d.x < now) return null;
    var rev = CC.num(CC.env.prop('REV_' + d.e, '0')); if (d.i < rev) return null;
    var u = CC.ambil('Pengguna', d.e); if (!u || String(u.Aktif) !== 'Ya') return null;
    if (sesi && now - d.i > CC.SESI_JAM * 1800e3) sesi.tokenBaru = CC.buatToken(u);    /* sesi bergeser */
    return u;
  } catch (e) { return null; }
};
CC.hashPin = function (pin, salt) { var h = String(pin); for (var i = 0; i < 50; i++) h = CC.env.sha256(salt + ':' + h); return h; };
CC.pinBaru = function () { var s = ''; while (s.length < 6) s += String(CC.env.acakAngka()); return s.slice(0, 6); };
CC.publikUser = function (u) {
  return { email: u.Email, nama: u.Nama, nip: u.NIP, jabatan: u.Jabatan, bidang: u.Bidang, peran: u.Peran, aktif: u.Aktif === 'Ya', login: u.Login_Terakhir, wa: u.No_WA, optOut: u.Opt_Out_WA === 'YA', statusWA: u.Status_WA };
};
/* null = boleh melihat semua bidang */
CC.bidangSaya = function (ctx) {
  var u = ctx.u, b = String(u.Bidang || '');
  if (['superadmin', 'pimpinan', 'evaluator'].indexOf(u.Peran) > -1 || !b || b === 'SEMUA') return null;
  return b;
};
CC.wajibPeran = function (ctx, daftar) { if (daftar.indexOf(ctx.u.Peran) < 0) throw CC.galat('FORBIDDEN', 'Peran Anda tidak berwenang untuk aksi ini.'); };

/* ---------------------------------------------------------------------
 * 5. DISPATCHER
 * ------------------------------------------------------------------- */
CC.handle = function (req) {
  CC._SET = null;
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi "' + req.action + '" tidak dikenal.' } };
  try {
    var ctx = { req: req, sesi: {} };
    if (!a.publik) {
      var u = CC.verifikasiToken(req.token, ctx.sesi);
      if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };
      ctx.u = u;
      if (a.roles && a.roles.indexOf(u.Peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Menu/aksi ini di luar wewenang peran Anda.' } };
    }
    var p = req.payload || {};
    var data = a.tulis ? CC.env.kunci(function () { CC._SET = null; return a.fn(ctx, p); }) : a.fn(ctx, p);
    var res = { ok: true, data: data === undefined ? null : data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + e.message, fields: e.fields || null } };
  }
};
CC.aksi = function (nama, def) { CC.A[nama] = def; };

/* ---------------------------------------------------------------------
 * 6. MODEL KINERJA (dipakai dashboard, EWS, realisasi, laporan)
 * ------------------------------------------------------------------- */
CC.pohon = function () {
  var nodes = CC.semua('Pohon_Kinerja').filter(function (n) { return String(n.Aktif) !== 'Tidak'; });
  var map = {}, anak = {};
  nodes.forEach(function (n) { map[n.ID] = n; anak[n.ID] = []; });
  nodes.forEach(function (n) { if (n.ID_Induk && anak[n.ID_Induk]) anak[n.ID_Induk].push(n.ID); });
  Object.keys(anak).forEach(function (k) { anak[k].sort(function (a, b) { return String(map[a].Kode_Rekening).localeCompare(String(map[b].Kode_Rekening), 'id', { numeric: true }); }); });
  var bidangOf = function (id) { var n = map[id], g = 0; while (n && !n.Bidang && n.ID_Induk && g++ < 8) n = map[n.ID_Induk]; return n ? n.Bidang : ''; };
  return { nodes: nodes, map: map, anak: anak, bidangOf: bidangOf };
};
CC.indeksRenstra = function (tahun) { var k = CC.num(tahun) - CC.num(CC.set('RENSTRA_AWAL', 2025)) + 1; return Math.max(1, Math.min(5, k)); };
CC.capaian = function (real, target, polaritas) {
  real = CC.num(real); target = CC.num(target);
  if (!target) return null;
  var r = real / target;
  return String(polaritas || 'Naik') === 'Turun' ? (2 - r) * 100 : r * 100;
};
/* Bangun model satu tahun: subkegiatan + pagu + realisasi per bulan. opsi: {tahun, sampai (bulan), bidang, distrik, hanyaVerif} */
CC.model = function (opsi) {
  var tahun = String(opsi.tahun || CC.tahunAktif()), P = CC.pohon(), mb = CC.mapBidang();
  var ind = CC.semua('Kamus_Indikator'), indByPohon = {};
  ind.forEach(function (i) { (indByPohon[i.ID_Pohon] = indByPohon[i.ID_Pohon] || []).push(i); });
  var renja = CC.semua('Renja_RKA', tahun), renjaBy = {};
  renja.forEach(function (r) { (renjaBy[r.ID_Subkegiatan] = renjaBy[r.ID_Subkegiatan] || []).push(r); });
  var real = CC.semua('Realisasi', tahun);
  var verif = function (r) { return r.Status_Validasi === CC.STATUS.OK || r.Status_Validasi === CC.STATUS.KUNCI; };
  if (opsi.hanyaVerif) real = real.filter(verif);
  var M = opsi.sampai || 12, subs = [], subMap = {};
  P.nodes.filter(function (n) { return n.Level === 'Subkegiatan'; }).forEach(function (n) {
    var bid = P.bidangOf(n.ID), rj = renjaBy[n.ID] || [];
    var wil = rj.length ? rj[0].Kode_Wilayah : '';
    if (opsi.bidang && bid !== opsi.bidang) return;
    if (opsi.distrik && CC.distrikDari(wil) !== opsi.distrik) return;
    var pagu0 = 0, pagu1 = 0, sd = {};
    rj.forEach(function (r) { pagu0 += CC.num(r.Pagu); pagu1 += CC.num(CC.adaNilai(r.Pagu_Perubahan) ? r.Pagu_Perubahan : r.Pagu); if (r.Sumber_Dana) String(r.Sumber_Dana).split(/\s*[+;]\s*/).forEach(function (x) { if (x) sd[x] = 1; }); });
    var indOut = (indByPohon[n.ID] || []).filter(function (i) { return i.Jenis === 'Output'; })[0] || (indByPohon[n.ID] || [])[0] || null;
    var r0 = rj[0] || {};
    var s = {
      id: n.ID, kode: n.Kode_Rekening, uraian: n.Uraian, bidang: bid, namaBidang: CC.namaBidang(bid, mb), induk: n.ID_Induk,
      renjaId: r0.ID || '', pagu: pagu1, paguAwal: pagu0, sumberDana: Object.keys(sd), wilayah: wil, pptk: r0.PPTK || '',
      target: CC.num(CC.adaNilai(r0.Target_Perubahan) ? r0.Target_Perubahan : r0.Target_Awal), targetAwal: CC.num(r0.Target_Awal),
      satuan: r0.Satuan || (indOut ? indOut.Satuan : ''), indikator: indOut, statusRenja: r0.Status || '',
      bulan: {}, keuKum: 0, fisik: 0, output: 0, adaData: false
    };
    subs.push(s); subMap[n.ID] = s;
  });
  real.forEach(function (r) {
    var s = subMap[r.ID_Subkegiatan]; if (!s) return;
    var b = CC.num(r.Bulan); s.bulan[b] = r;
  });
  subs.forEach(function (s) {
    var kum = 0, fis = 0, out = 0, ada = false;
    for (var b = 1; b <= M; b++) {
      var r = s.bulan[b]; if (!r) continue; ada = true;
      kum += CC.num(r.Realisasi_Keuangan_Rp);
      if (CC.adaNilai(r.Progres_Fisik_Persen)) fis = CC.num(r.Progres_Fisik_Persen);
      if (CC.adaNilai(r.Realisasi_Output)) out = CC.num(r.Realisasi_Output);
    }
    s.keuKum = kum; s.fisik = fis; s.output = out; s.adaData = ada;
    s.serapan = s.pagu ? kum / s.pagu * 100 : 0;
    s.capaianOutput = s.target ? s.output / s.target * 100 : null;
  });
  /* IKU / IKD: realisasi baris dengan ID_Indikator dan tanpa subkegiatan */
  var k = CC.indeksRenstra(tahun), realInd = {};
  real.forEach(function (r) { if (r.ID_Indikator && !r.ID_Subkegiatan && CC.num(r.Bulan) <= M) { var o = realInd[r.ID_Indikator]; if (!o || CC.num(r.Bulan) >= CC.num(o.Bulan)) realInd[r.ID_Indikator] = r; } });
  var iku = ind.filter(function (i) { return i.Jenis === 'IKU' || i.Jenis === 'IKD'; }).map(function (i) {
    var bid = P.bidangOf(i.ID_Pohon), r = realInd[i.ID], tgt = CC.num(i['Target_T' + k]);
    return { id: i.ID, nama: i.Nama_Indikator, jenis: i.Jenis, satuan: i.Satuan, polaritas: i.Polaritas, idPohon: i.ID_Pohon, bidang: bid,
      target: tgt, realisasi: r ? CC.num(r.Realisasi_Output) : null, bulan: r ? CC.num(r.Bulan) : null, status: r ? r.Status_Validasi : '',
      capaian: r ? CC.capaian(r.Realisasi_Output, tgt, i.Polaritas) : null };
  }).filter(function (i) { return !opsi.bidang || i.bidang === opsi.bidang || !i.bidang; });
  return { tahun: tahun, sampai: M, subs: subs, subMap: subMap, iku: iku, pohon: P, real: real, renja: renja, mb: mb };
};
CC.bulanBerjalan = function (tahun) {
  var now = CC.env.now(); tahun = CC.num(tahun);
  if (tahun < now.getFullYear()) return 12; if (tahun > now.getFullYear()) return 0; return now.getMonth() + 1;
};
/* Early Warning: daftar subkegiatan di bawah ambang pada triwulan q */
CC.ews = function (model, q) {
  var amb = CC.num(CC.set('EWS_TW' + q, [0, 20, 45, 70, 90][q])), dev = CC.num(CC.set('EWS_DEVIASI', 15)), out = [];
  var mb = CC.bulanBerjalan(model.tahun), batasHari = CC.num(CC.set('BATAS_INPUT_HARI', 10)), now = CC.env.now();
  model.subs.forEach(function (s) {
    if (!s.pagu) return;
    if (s.serapan < amb) out.push({ id: s.id, kode: s.kode, uraian: s.uraian, bidang: s.namaBidang, jenis: 'Serapan rendah', tingkat: s.serapan < amb / 2 ? 'kritis' : 'perhatian',
      pesan: 'Serapan ' + CC.persen(s.serapan) + ' < ambang TW ' + CC.ROMAWI[q] + ' (' + amb + '%)' });
    var d = Math.abs(s.fisik - s.serapan);
    if (s.adaData && d > dev) out.push({ id: s.id, kode: s.kode, uraian: s.uraian, bidang: s.namaBidang, jenis: 'Deviasi fisik–keuangan', tingkat: d > dev * 2 ? 'kritis' : 'perhatian',
      pesan: 'Fisik ' + CC.persen(s.fisik) + ' vs keuangan ' + CC.persen(s.serapan) + ' (selisih ' + CC.bulat(d) + ' poin)' });
    var bLalu = mb - 1;
    if (bLalu >= 1 && now.getDate() > batasHari && !s.bulan[bLalu] && String(now.getFullYear()) === String(model.tahun))
      out.push({ id: s.id, kode: s.kode, uraian: s.uraian, bidang: s.namaBidang, jenis: 'Belum input', tingkat: 'perhatian', pesan: 'Realisasi ' + CC.BULAN[bLalu] + ' belum diinput (batas tgl ' + batasHari + ')' });
  });
  return out;
};

/* ---------------------------------------------------------------------
 * 7. AKSI: AUTENTIKASI & BOOT
 * ------------------------------------------------------------------- */
CC.aksi('auth.login', { publik: true, tulis: true, fn: function (ctx, p) {
  var email = CC.bersih(p.email).toLowerCase(), pin = CC.bersih(p.pin);
  if (!CC.emailOk(email) || !/^\d{6}$/.test(pin)) throw CC.galat('VALIDATION', 'Isi email kedinasan dan PIN 6 digit.');
  var u = CC.ambil('Pengguna', email), now = CC.env.now().getTime();
  if (!u || String(u.Aktif) !== 'Ya') throw CC.galat('AUTH_FAILED', 'Email atau PIN salah.');
  if (CC.num(u.Kunci_Sampai) > now) {
    var men = Math.ceil((CC.num(u.Kunci_Sampai) - now) / 60000);
    throw CC.galat('LOCKED', 'Akun terkunci sementara karena 5 kali salah PIN. Coba lagi dalam ' + men + ' menit.');
  }
  if (!CC.samaAman(CC.hashPin(pin, u.Salt), u.Hash_PIN)) {
    var g = CC.num(u.Gagal_Login) + 1, patch = { Gagal_Login: g };
    if (g >= 5) { patch.Kunci_Sampai = now + 15 * 60000; patch.Gagal_Login = 0; }
    CC.ubah('Pengguna', email, patch);
    CC.audit({ u: u }, 'Login', 'Pengguna', email, null, { hasil: 'gagal', ke: g });
    throw CC.galat(g >= 5 ? 'LOCKED' : 'AUTH_FAILED', g >= 5 ? 'Akun terkunci 15 menit karena 5 kali salah PIN.' : 'Email atau PIN salah. Sisa percobaan: ' + (5 - g) + '.');
  }
  CC.ubah('Pengguna', email, { Gagal_Login: 0, Kunci_Sampai: '', Login_Terakhir: CC.iso() });
  CC.audit({ u: u }, 'Login', 'Pengguna', email, null, { hasil: 'berhasil' });
  return { token: CC.buatToken(u), me: CC.publikUser(u) };
} });

CC.aksi('auth.boot', { fn: function (ctx) {
  var u = ctx.u, tahun = CC.tahunAktif(), mb = CC.mapBidang();
  var menu = CC.MENU.filter(function (m) { return m.peran.indexOf(u.Peran) > -1; }).map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon }; });
  var setPublik = {}; CC.SETTING_PUBLIK.forEach(function (k) { setPublik[k] = CC.set(k); });
  var P = CC.pohon(), bid = CC.bidangSaya(ctx);
  var cari = P.nodes.map(function (n) { return { id: n.ID, k: n.Kode_Rekening, u: n.Uraian, l: n.Level, b: P.bidangOf(n.ID) }; });
  /* lencana & lonceng */
  var real = CC.semua('Realisasi', tahun), spm = CC.semua('SPM_Perumahan', tahun), notif = [];
  var semuaData = real.concat(spm);
  var menunggu = semuaData.filter(function (r) { return r.Status_Validasi === CC.STATUS.MENUNGGU; }).length;
  var diajukan = semuaData.filter(function (r) { return r.Status_Validasi === CC.STATUS.DIAJUKAN && (!bid || CC.bidangData(r, P) === bid); }).length;
  var kembali = semuaData.filter(function (r) { return r.Status_Validasi === CC.STATUS.KEMBALI && r.Diinput_Oleh === u.Email; });
  if (u.Peran === 'superadmin' && menunggu) notif.push({ ikon: 'verif', teks: menunggu + ' data menunggu verifikasi', ke: 'verifikasi' });
  if (u.Peran === 'kabid' && diajukan) notif.push({ ikon: 'verif', teks: diajukan + ' data diajukan operator untuk Anda periksa', ke: 'verifikasi' });
  kembali.forEach(function (r) { notif.push({ ikon: 'kembali', teks: 'Dikembalikan: ' + (r.Catatan_Verifikator || 'lihat catatan'), ke: r.Jenis_Layanan ? 'spm' : 'realisasi', tingkat: 'bahaya' }); });
  var now = CC.env.now();
  CC.semua('Kalender_Kinerja', tahun).forEach(function (k) {
    var t = CC.keTanggal(k.Tenggat); if (!t) return; var sisa = Math.ceil((t - now) / 864e5);
    if (sisa >= 0 && sisa <= 7 && (!bid || !k.Bidang || k.Bidang === bid)) notif.push({ ikon: 'kalender', teks: k.Agenda + ' — ' + (sisa === 0 ? 'hari ini' : sisa + ' hari lagi'), ke: 'kalender', tingkat: sisa <= 3 ? 'perhatian' : '' });
  });
  var catatan = CC.semua('Catatan_Pimpinan', tahun).filter(function (c) { return String(c.Ditindaklanjuti) !== 'Ya'; });
  if (u.Peran !== 'pimpinan' && catatan.length && ['superadmin', 'kabid'].indexOf(u.Peran) > -1) notif.push({ ikon: 'catatan', teks: catatan.length + ' catatan arahan pimpinan belum ditindaklanjuti', ke: 'dashboard' });
  return {
    me: CC.publikUser(u), peranLabel: CC.PERAN[u.Peran], menu: menu, versi: CC.VERSI,
    set: setPublik, tahun: tahun, tahunTersedia: CC.env.daftarTahun(),
    bidang: CC.semua('Bidang').map(function (b) { return { kode: b.Kode, nama: b.Nama, singkat: b.Singkat }; }),
    wilayah: CC.semua('Master_Wilayah').map(function (w) { return { kode: w.Kode, distrik: w.Distrik, kampung: w.Kampung }; }),
    cari: cari, badge: { verifikasi: u.Peran === 'superadmin' ? menunggu : u.Peran === 'kabid' ? diajukan : 0 }, notif: notif,
    konstanta: { jenisSpm: CC.JENIS_SPM, sumberDana: CC.SUMBER_DANA, jenisBukti: CC.JENIS_BUKTI, jenisKal: CC.JENIS_LAPORAN_KAL, peran: CC.PERAN }
  };
} });
CC.bidangData = function (r, P) {
  if (r.Bidang) return r.Bidang;
  if (r.ID_Subkegiatan) return P.bidangOf(r.ID_Subkegiatan);
  if (r.ID_Indikator) { var i = CC.ambil('Kamus_Indikator', r.ID_Indikator); return i ? P.bidangOf(i.ID_Pohon) : ''; }
  return '';
};

CC.aksi('auth.gantiPin', { tulis: true, fn: function (ctx, p) {
  var u = ctx.u, lama = CC.bersih(p.pinLama), baru = CC.bersih(p.pinBaru);
  if (!CC.samaAman(CC.hashPin(lama, u.Salt), u.Hash_PIN)) throw CC.galat('VALIDATION', 'PIN lama salah.', { pinLama: 'PIN lama salah' });
  if (!/^\d{6}$/.test(baru)) throw CC.galat('VALIDATION', 'PIN baru harus 6 digit angka.', { pinBaru: 'Harus 6 digit' });
  if (/^(\d)\1{5}$/.test(baru) || baru === '123456' || baru === '654321') throw CC.galat('VALIDATION', 'PIN terlalu mudah ditebak.', { pinBaru: 'Terlalu mudah ditebak' });
  var salt = CC.env.uuid();
  CC.ubah('Pengguna', u.Email, { Salt: salt, Hash_PIN: CC.hashPin(baru, salt) });
  CC.audit(ctx, 'Ubah', 'Pengguna', u.Email, null, { aksi: 'ganti PIN' });
  return { pesan: 'PIN berhasil diganti.' };
} });

/* ---------------------------------------------------------------------
 * 8. AKSI: DASHBOARD
 * ------------------------------------------------------------------- */
CC.aksi('dash.data', { fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), bidSaya = CC.bidangSaya(ctx);
  var bidang = bidSaya || p.bidang || '', twSel = CC.num(p.tw);
  var bb = CC.bulanBerjalan(tahun), twNow = Math.max(1, CC.tw(Math.max(1, bb)));
  var q = twSel || twNow, sampai = twSel ? twSel * 3 : Math.max(1, bb || 12);
  var m = CC.model({ tahun: tahun, sampai: sampai, bidang: bidang, distrik: p.distrik || '' });
  var tPagu = 0, tKeu = 0, tFis = 0, nFis = 0;
  m.subs.forEach(function (s) { tPagu += s.pagu; tKeu += s.keuKum; if (s.pagu || s.adaData) { tFis += s.fisik; nFis++; } });
  var ikuC = m.iku.filter(function (i) { return i.capaian !== null; });
  var rataIku = ikuC.length ? ikuC.reduce(function (a, i) { return a + Math.min(i.capaian, 150); }, 0) / ikuC.length : null;
  var ews = CC.ews(m, q);
  /* status data (pie) */
  var rowsRange = m.real.filter(function (r) { return CC.num(r.Bulan) <= sampai && m.subMap[r.ID_Subkegiatan]; });
  var nVer = rowsRange.filter(function (r) { return r.Status_Validasi === CC.STATUS.OK || r.Status_Validasi === CC.STATUS.KUNCI; }).length;
  var spm = CC.semua('SPM_Perumahan', tahun).filter(function (r) { return !p.distrik || CC.distrikDari(r.Kode_Wilayah) === p.distrik; });
  var spmSas = 0, spmTer = 0; spm.forEach(function (r) { spmSas += CC.num(r.Jumlah_Sasaran); spmTer += CC.num(r.Terlayani); });
  /* menunggu verifikasi */
  var semuaReal = CC.semua('Realisasi', tahun).concat(CC.semua('SPM_Perumahan', tahun));
  var tunggu = semuaReal.filter(function (r) { return r.Status_Validasi === CC.STATUS.MENUNGGU; });
  var bidTunggu = {}; tunggu.forEach(function (r) { bidTunggu[CC.bidangData(r, m.pohon)] = 1; });
  /* top 10 */
  var top = m.subs.filter(function (s) { return s.keuKum > 0; }).sort(function (a, b) { return b.keuKum - a.keuKum; }).slice(0, 10)
    .map(function (s) { return { id: s.id, label: s.uraian, nilai: s.keuKum, persen: s.serapan }; });
  var mw = CC.mapWilayah(), perDistrik = {};
  m.subs.forEach(function (s) { var d = CC.distrikDari(s.wilayah) || '-'; var o = perDistrik[d] = perDistrik[d] || { pagu: 0, keu: 0 }; o.pagu += s.pagu; o.keu += s.keuKum; });
  var topDistrik = Object.keys(perDistrik).map(function (d) { var o = perDistrik[d]; return { id: d, label: mw[d] ? mw[d].Distrik : 'Tanpa lokasi', nilai: o.keu, persen: o.pagu ? o.keu / o.pagu * 100 : 0 }; })
    .sort(function (a, b) { return b.nilai - a.nilai; }).slice(0, 10);
  /* seri bulanan (kumulatif %) */
  var seri = [];
  for (var b = 1; b <= 12; b++) {
    var keu = 0, fis = 0, n = 0;
    m.subs.forEach(function (s) {
      for (var j = 1; j <= b; j++) { var r = s.bulan[j]; if (r) keu += CC.num(r.Realisasi_Keuangan_Rp); }
      var f = null; for (var k2 = b; k2 >= 1; k2--) { if (s.bulan[k2] && CC.adaNilai(s.bulan[k2].Progres_Fisik_Persen)) { f = CC.num(s.bulan[k2].Progres_Fisik_Persen); break; } }
      if (s.pagu || s.adaData) { fis += f || 0; n++; }
    });
    seri.push({ bulan: b, label: CC.BLN[b], keu: tPagu ? CC.bulat(keu / tPagu * 100) : 0, fisik: n ? CC.bulat(fis / n) : 0, ada: b <= (bb || 12) });
  }
  /* per sumber dana & per bidang */
  var perSd = {}; m.subs.forEach(function (s) {
    var sd = s.sumberDana.length ? s.sumberDana : ['Lainnya'], bagi = sd.length;
    sd.forEach(function (k) { var o = perSd[k] = perSd[k] || { pagu: 0, keu: 0 }; o.pagu += s.pagu / bagi; o.keu += s.keuKum / bagi; });
  });
  var perBid = {}; m.subs.forEach(function (s) {
    var o = perBid[s.bidang] = perBid[s.bidang] || { kode: s.bidang, nama: s.namaBidang, pagu: 0, keu: 0, fis: 0, n: 0 };
    o.pagu += s.pagu; o.keu += s.keuKum; o.fis += s.fisik; o.n++;
  });
  var catatan = CC.semua('Catatan_Pimpinan', tahun).filter(function (c) { return String(c.Ditindaklanjuti) !== 'Ya'; }).slice(-8).reverse();
  return {
    tahun: tahun, tw: q, twDipilih: twSel, sampai: sampai, bidang: bidang, terkunciBidang: !!bidSaya,
    kartu: { iku: rataIku, nIku: ikuC.length, pagu: tPagu, keu: tKeu, serapan: tPagu ? tKeu / tPagu * 100 : 0, fisik: nFis ? tFis / nFis : 0, peringatan: ews.length, kritis: ews.filter(function (e) { return e.tingkat === 'kritis'; }).length },
    menunggu: { jumlah: tunggu.length, bidang: Object.keys(bidTunggu).length },
    pie: { verif: nVer, belum: rowsRange.length - nVer },
    pieSpm: { terlayani: spmTer, belum: Math.max(0, spmSas - spmTer) },
    top: top, topDistrik: topDistrik, seri: seri,
    sumberDana: Object.keys(perSd).map(function (k) { var o = perSd[k]; return { nama: k, pagu: o.pagu, keu: o.keu, persen: o.pagu ? o.keu / o.pagu * 100 : 0 }; }).sort(function (a, b) { return b.pagu - a.pagu; }),
    perBidang: Object.keys(perBid).map(function (k) { var o = perBid[k]; return { kode: o.kode, nama: o.nama, pagu: o.pagu, keu: o.keu, persen: o.pagu ? o.keu / o.pagu * 100 : 0, fisik: o.n ? o.fis / o.n : 0, n: o.n }; }),
    ews: ews.slice(0, 40),
    catatan: catatan.map(function (c) { return { id: c.ID, rujukan: c.Rujukan, isi: c.Isi_Catatan, dari: c.Dari, waktu: c.Waktu }; })
  };
} });

/* ---------------------------------------------------------------------
 * 9. AKSI: PERENCANAAN (POHON KINERJA)
 * ------------------------------------------------------------------- */
CC.LEVEL = ['Tujuan', 'Sasaran', 'Program', 'Kegiatan', 'Subkegiatan'];
CC.aksi('plan.pohon', { fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), P = CC.pohon(), mb = CC.mapBidang();
  var ind = CC.semua('Kamus_Indikator'), byP = {}; ind.forEach(function (i) { (byP[i.ID_Pohon] = byP[i.ID_Pohon] || []).push(i); });
  var renja = CC.semua('Renja_RKA', tahun), paguSub = {};
  renja.forEach(function (r) { paguSub[r.ID_Subkegiatan] = (paguSub[r.ID_Subkegiatan] || 0) + CC.num(CC.adaNilai(r.Pagu_Perubahan) ? r.Pagu_Perubahan : r.Pagu); });
  var pagu = {};
  var hitung = function (id) { var n = P.map[id]; if (n.Level === 'Subkegiatan') return (pagu[id] = paguSub[id] || 0); var t = 0; P.anak[id].forEach(function (c) { t += hitung(c); }); return (pagu[id] = t); };
  var akar = P.nodes.filter(function (n) { return !n.ID_Induk || !P.map[n.ID_Induk]; });
  akar.forEach(function (n) { hitung(n.ID); });
  var k = CC.indeksRenstra(tahun), peringatan = [];
  var nodes = P.nodes.map(function (n) {
    var li = (byP[n.ID] || []).map(function (i) { return { id: i.ID, nama: i.Nama_Indikator, jenis: i.Jenis, satuan: i.Satuan, polaritas: i.Polaritas, rumus: i.Rumus, definisi: i.Definisi_Operasional, sumber: i.Sumber_Data, t: [i.Target_T1, i.Target_T2, i.Target_T3, i.Target_T4, i.Target_T5], targetTahun: i['Target_T' + k] }; });
    var masalah = [];
    if (n.Level === 'Subkegiatan') {
      var naik = n.ID_Induk ? P.map[n.ID_Induk] : null, g = 0, keSasaran = false;
      while (naik && g++ < 6) { if (naik.Level === 'Sasaran') { keSasaran = true; break; } naik = naik.ID_Induk ? P.map[naik.ID_Induk] : null; }
      if (!n.ID_Induk || !P.map[n.ID_Induk]) masalah.push('Tidak memiliki induk');
      else if (!keSasaran) masalah.push('Tidak terhubung ke sasaran Renstra');
      if (!li.length) masalah.push('Belum memiliki indikator');
      if (masalah.length) peringatan.push({ id: n.ID, kode: n.Kode_Rekening, uraian: n.Uraian, masalah: masalah });
    }
    return { id: n.ID, level: n.Level, kode: n.Kode_Rekening, uraian: n.Uraian, induk: n.ID_Induk || '', bidang: P.bidangOf(n.ID), bidangSendiri: n.Bidang, namaBidang: CC.namaBidang(P.bidangOf(n.ID), mb), periode: n.Periode_Renstra, pagu: pagu[n.ID] || 0, indikator: li, masalah: masalah, anak: P.anak[n.ID] };
  });
  var nSub = nodes.filter(function (n) { return n.level === 'Subkegiatan'; }).length;
  return { tahun: tahun, nodes: nodes, akar: akar.map(function (n) { return n.ID; }), peringatan: peringatan, ringkas: { simpul: nodes.length, subkegiatan: nSub, terhubung: nSub ? CC.bulat((nSub - peringatan.length) / nSub * 100) : 100 }, renstra: CC.set('RENSTRA_AWAL') + '–' + CC.set('RENSTRA_AKHIR') };
} });
CC.validasiSimpul = function (d, P, idSendiri) {
  var f = {};
  if (CC.LEVEL.indexOf(d.Level) < 0) f.Level = 'Pilih level';
  if (!d.Uraian) f.Uraian = 'Wajib diisi';
  if (!d.Kode_Rekening) f.Kode_Rekening = 'Wajib diisi';
  var li = CC.LEVEL.indexOf(d.Level);
  if (li > 0) {
    var ind = d.ID_Induk ? P.map[d.ID_Induk] : null;
    if (!ind) f.ID_Induk = 'Simpul ' + d.Level + ' wajib memiliki induk';
    else if (CC.LEVEL.indexOf(ind.Level) !== li - 1) f.ID_Induk = 'Induk harus berlevel ' + CC.LEVEL[li - 1];
    else if (idSendiri && ind.ID === idSendiri) f.ID_Induk = 'Tidak boleh menjadi induk dirinya sendiri';
  }
  return f;
};
CC.aksi('plan.simpanSimpul', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var P = CC.pohon(), d = {
    Level: CC.bersih(p.level), Kode_Rekening: CC.bersih(p.kode, 60), Uraian: CC.bersih(p.uraian, 400), ID_Induk: CC.bersih(p.induk),
    Bidang: CC.bersih(p.bidang), Periode_Renstra: CC.bersih(p.periode) || (CC.set('RENSTRA_AWAL') + '-' + CC.set('RENSTRA_AKHIR')), Aktif: 'Ya'
  };
  if (d.Level === 'Tujuan') d.ID_Induk = '';
  var f = CC.validasiSimpul(d, P, p.id);
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian simpul.', f);
  var dup = P.nodes.filter(function (n) { return n.Kode_Rekening === d.Kode_Rekening && n.ID !== p.id; })[0];
  if (dup) throw CC.galat('VALIDATION', 'Kode rekening sudah dipakai: ' + dup.Uraian, { Kode_Rekening: 'Sudah dipakai' });
  if (p.id) {
    var lama = CC.ambil('Pohon_Kinerja', p.id); if (!lama) throw CC.galat('NOT_FOUND', 'Simpul tidak ditemukan.');
    var lamaSalin = CC.salin(lama); CC.ubah('Pohon_Kinerja', p.id, d); CC.audit(ctx, 'Ubah', 'Pohon_Kinerja', p.id, lamaSalin, d);
    return { id: p.id };
  }
  d.ID = CC.idBaru('Pohon_Kinerja', 'PK-', 4);
  CC.tambah('Pohon_Kinerja', [d]); CC.audit(ctx, 'Tambah', 'Pohon_Kinerja', d.ID, null, d);
  return { id: d.ID };
} });
CC.aksi('plan.hapusSimpul', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var P = CC.pohon(), n = P.map[p.id]; if (!n) throw CC.galat('NOT_FOUND', 'Simpul tidak ditemukan.');
  if ((P.anak[p.id] || []).length) throw CC.galat('VALIDATION', 'Simpul masih memiliki ' + P.anak[p.id].length + ' anak. Hapus/pindahkan anaknya dulu.');
  var dipakai = CC.semua('Realisasi').some(function (r) { return r.ID_Subkegiatan === p.id; });
  var lama = CC.salin(n);
  if (dipakai) { CC.ubah('Pohon_Kinerja', p.id, { Aktif: 'Tidak' }); CC.audit(ctx, 'Hapus', 'Pohon_Kinerja', p.id, lama, { Aktif: 'Tidak' }); return { nonaktif: true }; }
  CC.hapusBaris('Pohon_Kinerja', p.id); CC.audit(ctx, 'Hapus', 'Pohon_Kinerja', p.id, lama, null);
  return { dihapus: true };
} });
CC.aksi('plan.simpanIndikator', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var f = {};
  if (!CC.bersih(p.nama)) f.nama = 'Wajib diisi';
  if (['IKU', 'IKD', 'Output', 'SPM'].indexOf(p.jenis) < 0) f.jenis = 'Pilih jenis';
  if (!CC.ambil('Pohon_Kinerja', p.idPohon)) f.idPohon = 'Simpul tidak ditemukan';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian indikator.', f);
  var t = p.t || [];
  var d = { ID_Pohon: p.idPohon, Nama_Indikator: CC.bersih(p.nama, 300), Jenis: p.jenis, Satuan: CC.bersih(p.satuan, 30), Rumus: CC.bersih(p.rumus, 500),
    Definisi_Operasional: CC.bersih(p.definisi, 1000), Polaritas: p.polaritas === 'Turun' ? 'Turun' : 'Naik', Sumber_Data: CC.bersih(p.sumber, 200),
    Target_T1: CC.bersih(t[0]), Target_T2: CC.bersih(t[1]), Target_T3: CC.bersih(t[2]), Target_T4: CC.bersih(t[3]), Target_T5: CC.bersih(t[4]) };
  if (p.id) { var lama = CC.salin(CC.ambil('Kamus_Indikator', p.id) || {}); CC.ubah('Kamus_Indikator', p.id, d); CC.audit(ctx, 'Ubah', 'Kamus_Indikator', p.id, lama, d); return { id: p.id }; }
  d.ID = CC.idBaru('Kamus_Indikator', 'IND-', 4); CC.tambah('Kamus_Indikator', [d]); CC.audit(ctx, 'Tambah', 'Kamus_Indikator', d.ID, null, d);
  return { id: d.ID };
} });
CC.aksi('plan.hapusIndikator', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var i = CC.ambil('Kamus_Indikator', p.id); if (!i) throw CC.galat('NOT_FOUND', 'Indikator tidak ditemukan.');
  var lama = CC.salin(i); CC.hapusBaris('Kamus_Indikator', p.id); CC.audit(ctx, 'Hapus', 'Kamus_Indikator', p.id, lama, null); return { dihapus: true };
} });
/* Impor massal: baris {Level, Kode_Rekening, Uraian, Kode_Induk, Bidang, Indikator, Satuan, Jenis, Polaritas, T1..T5, Pagu, Sumber_Dana} */
CC.aksi('plan.impor', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var rows = p.rows || [], uji = !!p.ujiCoba, P = CC.pohon(), byKode = {}, hasil = { tambah: 0, ubah: 0, indikator: 0, lewati: 0, galat: [] };
  P.nodes.forEach(function (n) { byKode[n.Kode_Rekening] = n; });
  var simpulBaru = [], indBaru = [], seq = CC.num(CC.idBaru('Pohon_Kinerja', 'PK-', 4).slice(3)), seqI = CC.num(CC.idBaru('Kamus_Indikator', 'IND-', 4).slice(4));
  var urut = rows.slice().sort(function (a, b) { return CC.LEVEL.indexOf(a.Level) - CC.LEVEL.indexOf(b.Level); });
  urut.forEach(function (r, i) {
    var lv = CC.bersih(r.Level), kode = CC.bersih(r.Kode_Rekening), ur = CC.bersih(r.Uraian);
    if (CC.LEVEL.indexOf(lv) < 0 || !kode || !ur) { hasil.galat.push('Baris ' + (i + 2) + ': Level/Kode/Uraian tidak valid'); hasil.lewati++; return; }
    var induk = r.Kode_Induk ? byKode[CC.bersih(r.Kode_Induk)] : null;
    if (lv !== 'Tujuan' && !induk) { hasil.galat.push('Baris ' + (i + 2) + ' (' + kode + '): induk ' + (r.Kode_Induk || '(kosong)') + ' tidak ditemukan'); hasil.lewati++; return; }
    var ada = byKode[kode];
    if (ada) { if (simpulBaru.indexOf(ada) < 0) { if (!uji) CC.ubah('Pohon_Kinerja', ada.ID, { Uraian: ur, Bidang: CC.bersih(r.Bidang) || ada.Bidang }); hasil.ubah++; } }
    else {
      ada = { ID: 'PK-' + CC.pad(seq++, 4), Level: lv, Kode_Rekening: kode, Uraian: ur, ID_Induk: induk ? induk.ID : '', Bidang: CC.bersih(r.Bidang), Periode_Renstra: CC.set('RENSTRA_AWAL') + '-' + CC.set('RENSTRA_AKHIR'), Aktif: 'Ya' };
      byKode[kode] = ada; simpulBaru.push(ada); hasil.tambah++;
    }
    if (CC.bersih(r.Indikator)) {
      indBaru.push({ ID: 'IND-' + CC.pad(seqI++, 4), ID_Pohon: ada.ID, Nama_Indikator: CC.bersih(r.Indikator), Jenis: CC.bersih(r.Jenis) || (lv === 'Subkegiatan' || lv === 'Kegiatan' ? 'Output' : 'IKU'),
        Satuan: CC.bersih(r.Satuan), Rumus: CC.bersih(r.Rumus), Definisi_Operasional: CC.bersih(r.Definisi), Polaritas: r.Polaritas === 'Turun' ? 'Turun' : 'Naik', Sumber_Data: '',
        Target_T1: CC.bersih(r.T1), Target_T2: CC.bersih(r.T2), Target_T3: CC.bersih(r.T3), Target_T4: CC.bersih(r.T4), Target_T5: CC.bersih(r.T5) });
      hasil.indikator++;
    }
  });
  if (!uji) {
    if (simpulBaru.length) CC.tambah('Pohon_Kinerja', simpulBaru);
    if (indBaru.length) CC.tambah('Kamus_Indikator', indBaru);
    CC.audit(ctx, 'Tambah', 'Pohon_Kinerja', 'IMPOR', null, { tambah: hasil.tambah, ubah: hasil.ubah, indikator: hasil.indikator });
  }
  hasil.ujiCoba = uji; return hasil;
} });

/* ---------------------------------------------------------------------
 * 10. AKSI: RENJA/RKA & RENAKSI (pagu sebelum/sesudah perubahan)
 * ------------------------------------------------------------------- */
CC.aksi('renja.list', { roles: ['superadmin', 'pimpinan', 'kabid', 'operator', 'keuangan'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), bid = CC.bidangSaya(ctx) || p.bidang || '';
  var m = CC.model({ tahun: tahun, bidang: bid, sampai: 12 }), mw = CC.mapWilayah(), P = m.pohon;
  var bb = CC.bulanBerjalan(tahun), rjBy = {}, nRinci = {}, totRinci = {};
  m.renja.forEach(function (r) { rjBy[r.ID_Subkegiatan] = r; });
  CC.semua('Rincian_Belanja', tahun).forEach(function (r) { nRinci[r.ID_Subkegiatan] = (nRinci[r.ID_Subkegiatan] || 0) + 1; totRinci[r.ID_Subkegiatan] = (totRinci[r.ID_Subkegiatan] || 0) + CC.num(CC.adaNilai(r.Jumlah_Perubahan) && r.Jumlah_Perubahan !== '' ? r.Jumlah_Perubahan : CC.jumlahRinci(r)); });
  var rows = m.subs.map(function (s) {
    var rf = CC.rencanaArr((rjBy[s.id] || {}).Rencana_Fisik), rfNow = rf && bb ? rf[bb - 1] : null;
    var keg = P.map[s.induk], prog = keg ? P.map[keg.ID_Induk] : null;
    return { id: s.id, renjaId: s.renjaId, kode: s.kode, uraian: s.uraian, kegiatan: keg ? keg.Uraian : '', program: prog ? prog.Uraian : '', bidang: s.bidang, namaBidang: s.namaBidang,
      sumberDana: s.sumberDana, paguAwal: s.paguAwal, pagu: s.pagu, targetAwal: s.targetAwal, target: s.target, satuan: s.satuan, wilayah: s.wilayah, namaWilayah: CC.namaWilayah(s.wilayah, mw),
      pptk: s.pptk, keu: s.keuKum, serapan: s.serapan, fisik: s.fisik, output: s.output, status: s.statusRenja,
      rencanaFisik: rfNow, nRinci: nRinci[s.id] || 0, totalRinci: totRinci[s.id] || 0 };
  });
  var t0 = 0, t1 = 0, tk = 0; rows.forEach(function (r) { t0 += r.paguAwal; t1 += r.pagu; tk += r.keu; });
  return { tahun: tahun, rows: rows, total: { paguAwal: t0, pagu: t1, keu: tk, serapan: t1 ? tk / t1 * 100 : 0 } };
} });
CC.aksi('renja.simpan', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), sub = CC.ambil('Pohon_Kinerja', p.idSub);
  if (!sub || sub.Level !== 'Subkegiatan') throw CC.galat('VALIDATION', 'Pilih subkegiatan yang valid.');
  var f = {};
  if (CC.num(p.pagu) < 0) f.pagu = 'Tidak boleh negatif';
  if (CC.adaNilai(p.paguPerubahan) && CC.num(p.paguPerubahan) < 0) f.paguPerubahan = 'Tidak boleh negatif';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian Renja.', f);
  var d = { Tahun: tahun, ID_Subkegiatan: p.idSub, Pagu: CC.num(p.pagu), Pagu_Perubahan: CC.adaNilai(p.paguPerubahan) && p.paguPerubahan !== '' ? CC.num(p.paguPerubahan) : '',
    Sumber_Dana: CC.bersih(p.sumberDana), Kode_Wilayah: CC.bersih(p.wilayah), PPTK: CC.bersih(p.pptk, 120),
    Target_Awal: CC.bersih(p.targetAwal), Target_Perubahan: CC.bersih(p.targetPerubahan), Satuan: CC.bersih(p.satuan, 30), Status: p.status || 'Murni' };
  var ada = CC.semua('Renja_RKA', tahun).filter(function (r) { return r.ID_Subkegiatan === p.idSub; })[0];
  if (ada) { var lama = CC.salin(ada); CC.ubah('Renja_RKA', ada.ID, d, tahun); CC.audit(ctx, 'Ubah', 'Renja_RKA', ada.ID, lama, d, tahun); return { id: ada.ID }; }
  d.ID = CC.idBaru('Renja_RKA', 'RJ-' + tahun + '-', 4, tahun);
  CC.tambah('Renja_RKA', [d], tahun); CC.audit(ctx, 'Tambah', 'Renja_RKA', d.ID, null, d, tahun);
  return { id: d.ID };
} });

/* ---------------------------------------------------------------------
 * 10b. AKSI: DETAIL SUBKEGIATAN, RENCANA BULANAN, RINCIAN BELANJA, IMPOR RENJA/RKA
 * ------------------------------------------------------------------- */
/* Rencana bulanan disimpan sebagai 12 angka KUMULATIF dipisah ';' (Jan..Des). */
CC.rencanaArr = function (s) {
  if (Object.prototype.toString.call(s) === '[object Array]') s = s.join(';');
  s = String(s || '').trim(); if (!s) return null;
  var a = s.split(';').map(function (x) { return CC.bersih(x) === '' ? null : CC.num(x); });
  while (a.length < 12) a.push(null);
  return a.slice(0, 12);
};
CC.rencanaStr = function (a) { a = CC.rencanaArr(a); return a && a.some(function (x) { return x !== null; }) ? a.map(function (x) { return x === null ? '' : x; }).join(';') : ''; };
/* Rencana triwulan (kumulatif TW1..TW4) → 12 bulan, diinterpolasi lurus dari 0 */
CC.rencanaDariTw = function (tw) {
  var t = [0].concat(tw.map(function (x) { return CC.num(x); })), out = [];
  for (var b = 1; b <= 12; b++) { var q = Math.ceil(b / 3), pos = b - (q - 1) * 3; out.push(CC.bulat(t[q - 1] + (t[q] - t[q - 1]) * pos / 3, 2)); }
  return out;
};
CC.angkaRp = function (v) { v = CC.bersih(v); return v === '' ? '' : CC.num(v.replace(/[Rp%\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '')); };
CC.rincianSub = function (idSub, tahun) {
  return CC.semua('Rincian_Belanja', tahun).filter(function (r) { return r.ID_Subkegiatan === idSub; })
    .sort(function (a, b) { return String(a.Kode_Rekening).localeCompare(String(b.Kode_Rekening)) || String(a.ID).localeCompare(String(b.ID)); });
};
CC.jumlahRinci = function (r) { return CC.adaNilai(r.Jumlah) && r.Jumlah !== '' ? CC.num(r.Jumlah) : CC.num(r.Volume) * CC.num(r.Harga_Satuan); };
/* anggaran efektif satu baris rincian: Jumlah_Perubahan bila diisi, selain itu Jumlah */
CC.anggaranRinci = function (r) { return CC.adaNilai(r.Jumlah_Perubahan) && r.Jumlah_Perubahan !== '' ? CC.num(r.Jumlah_Perubahan) : CC.jumlahRinci(r); };
/* realisasi keuangan per kode rekening (tabel Realisasi_Rincian) milik satu subkegiatan */
CC.realRinciSub = function (idSub, tahun) { return CC.semua('Realisasi_Rincian', tahun).filter(function (r) { return r.ID_Subkegiatan === idSub; }); };
/* bulan-bulan yang realisasi keuangannya dihitung dari rincian: { idSub: { bulan: true } } */
CC.bulanDariRinci = function (tahun) {
  var o = {};
  CC.semua('Realisasi_Rincian', tahun).forEach(function (r) { if (!CC.num(r.Realisasi_Rp)) return; (o[r.ID_Subkegiatan] = o[r.ID_Subkegiatan] || {})[CC.num(r.Bulan)] = true; });
  return o;
};
CC.cekAksesSub = function (ctx, idSub) {
  var P = CC.pohon(), n = P.map[idSub];
  if (!n || n.Level !== 'Subkegiatan') throw CC.galat('NOT_FOUND', 'Subkegiatan tidak ditemukan.');
  var bid = CC.bidangSaya(ctx); if (bid && P.bidangOf(idSub) !== bid) throw CC.galat('FORBIDDEN', 'Subkegiatan ini bukan milik bidang Anda.');
  return n;
};

CC.aksi('renja.detail', { roles: ['superadmin', 'pimpinan', 'kabid', 'operator', 'keuangan', 'evaluator'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), n = CC.cekAksesSub(ctx, p.idSub), P = CC.pohon(), mw = CC.mapWilayah();
  var m = CC.model({ tahun: tahun, sampai: 12 }), s = m.subMap[n.ID], keg = P.map[n.ID_Induk] || {}, prog = P.map[keg.ID_Induk] || {};
  var r0 = CC.semua('Renja_RKA', tahun).filter(function (r) { return r.ID_Subkegiatan === n.ID; })[0] || {};
  var k = CC.indeksRenstra(tahun);
  var indikator = function (id) { return CC.semua('Kamus_Indikator').filter(function (i) { return i.ID_Pohon === id; }).map(function (i) { return { nama: i.Nama_Indikator, jenis: i.Jenis, satuan: i.Satuan, target: i['Target_T' + k] }; }); };
  var rf = CC.rencanaArr(r0.Rencana_Fisik), rk = CC.rencanaArr(r0.Rencana_Keuangan);
  var bulan = [], kum = 0;
  for (var b = 1; b <= 12; b++) {
    var r = s.bulan[b];
    if (r) kum += CC.num(r.Realisasi_Keuangan_Rp);
    bulan.push({ bulan: b, rencanaFisik: rf ? rf[b - 1] : null, rencanaKeu: rk ? rk[b - 1] : null,
      keu: r ? CC.num(r.Realisasi_Keuangan_Rp) : null, keuKum: r ? kum : null, fisik: r && CC.adaNilai(r.Progres_Fisik_Persen) && r.Progres_Fisik_Persen !== '' ? CC.num(r.Progres_Fisik_Persen) : null,
      output: r && r.Realisasi_Output !== '' ? CC.num(r.Realisasi_Output) : null, status: r ? r.Status_Validasi : '', kendala: r ? r.Catatan_Kendala : '' });
  }
  /* realisasi per kode rekening: real[idRincian] = 12 angka (null = belum diisi) */
  var rr = CC.realRinciSub(n.ID, tahun), realBy = {}, yatim = {}, realBulan = [null, null, null, null, null, null, null, null, null, null, null, null];
  var kosong12 = function () { return [null, null, null, null, null, null, null, null, null, null, null, null]; };
  var rows = CC.rincianSub(n.ID, tahun).map(function (r) {
    var j = CC.jumlahRinci(r);
    realBy[r.ID] = kosong12();
    return { id: r.ID, kode: r.Kode_Rekening, uraian: r.Uraian, koefisien: r.Koefisien, volume: r.Volume === '' ? '' : CC.num(r.Volume), satuan: r.Satuan,
      harga: r.Harga_Satuan === '' ? '' : CC.num(r.Harga_Satuan), jumlah: j, jumlahPerubahan: CC.adaNilai(r.Jumlah_Perubahan) && r.Jumlah_Perubahan !== '' ? CC.num(r.Jumlah_Perubahan) : null,
      sumberDana: r.Sumber_Dana, ket: r.Keterangan };
  });
  rr.forEach(function (x) {
    var b = CC.num(x.Bulan), v = CC.num(x.Realisasi_Rp); if (b < 1 || b > 12 || !v) return;
    var a = realBy[x.ID_Rincian];
    if (!a) { var ky = x.ID_Rincian || x.Kode_Rekening; if (!yatim[ky]) yatim[ky] = { id: x.ID_Rincian, kode: x.Kode_Rekening, uraian: x.Uraian, real: kosong12() }; a = yatim[ky].real; }
    a[b - 1] = (a[b - 1] || 0) + v; realBulan[b - 1] = (realBulan[b - 1] || 0) + v;
  });
  rows.forEach(function (r) { r.real = realBy[r.id]; r.realKum = r.real.reduce(function (s, v) { return s + (v || 0); }, 0); });
  bulan.forEach(function (b) { b.keuRinci = realBulan[b.bulan - 1] !== null; });
  var tot0 = 0, tot1 = 0; rows.forEach(function (r) { tot0 += r.jumlah; tot1 += r.jumlahPerubahan === null ? r.jumlah : r.jumlahPerubahan; });
  return {
    tahun: tahun, id: n.ID, kode: n.Kode_Rekening, uraian: n.Uraian, bidang: s.bidang, namaBidang: s.namaBidang,
    program: { kode: prog.Kode_Rekening || '', uraian: prog.Uraian || '', indikator: prog.ID ? indikator(prog.ID) : [] },
    kegiatan: { kode: keg.Kode_Rekening || '', uraian: keg.Uraian || '', indikator: keg.ID ? indikator(keg.ID) : [] },
    indikator: indikator(n.ID),
    renja: { ada: !!r0.ID, paguAwal: s.paguAwal, pagu: s.pagu, sumberDana: s.sumberDana, wilayah: s.wilayah, namaWilayah: CC.namaWilayah(s.wilayah, mw), pptk: s.pptk,
      targetAwal: s.targetAwal, target: s.target, satuan: s.satuan, status: s.statusRenja },
    realisasi: { keu: s.keuKum, serapan: s.serapan, fisik: s.fisik, output: s.output, capaianOutput: s.capaianOutput },
    bulan: bulan, rencanaAda: !!(rf || rk),
    rincian: { rows: rows, total: tot0, totalPerubahan: tot1, selisih: rows.length ? tot1 - s.pagu : null, realBulan: realBulan,
      yatim: Object.keys(yatim).map(function (k) { var y = yatim[k]; y.realKum = y.real.reduce(function (s, v) { return s + (v || 0); }, 0); return y; }) },
    terkunci: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (b) { return CC.periodeTerkunci(tahun, b); })
  };
} });

CC.aksi('renja.simpanRencana', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), n = CC.cekAksesSub(ctx, p.idSub);
  var f = CC.rencanaArr(p.fisik), k = CC.rencanaArr(p.keuangan), gal = {};
  if (f) for (var i = 0; i < 12; i++) { if (f[i] !== null && (f[i] < 0 || f[i] > 100)) gal.fisik = 'Rencana fisik 0–100%'; if (i && f[i] !== null && f[i - 1] !== null && f[i] < f[i - 1]) gal.fisik = 'Rencana fisik kumulatif tidak boleh turun (bulan ' + (i + 1) + ')'; }
  if (k) for (var j = 1; j < 12; j++) if (k[j] !== null && k[j - 1] !== null && k[j] < k[j - 1]) gal.keuangan = 'Rencana keuangan kumulatif tidak boleh turun (bulan ' + (j + 1) + ')';
  if (Object.keys(gal).length) throw CC.galat('VALIDATION', 'Periksa rencana bulanan.', gal);
  var ada = CC.semua('Renja_RKA', tahun).filter(function (r) { return r.ID_Subkegiatan === n.ID; })[0];
  var d = { Rencana_Fisik: CC.rencanaStr(f), Rencana_Keuangan: CC.rencanaStr(k) };
  if (ada) { CC.ubah('Renja_RKA', ada.ID, d, tahun); CC.audit(ctx, 'Ubah', 'Renja_RKA', ada.ID, { Rencana_Fisik: ada.Rencana_Fisik, Rencana_Keuangan: ada.Rencana_Keuangan }, d, tahun); return { id: ada.ID }; }
  d.ID = CC.idBaru('Renja_RKA', 'RJ-' + tahun + '-', 4, tahun); d.Tahun = tahun; d.ID_Subkegiatan = n.ID; d.Status = 'Murni';
  CC.tambah('Renja_RKA', [d], tahun); CC.audit(ctx, 'Tambah', 'Renja_RKA', d.ID, null, d, tahun);
  return { id: d.ID };
} });

/* Tulis ulang seluruh rincian belanja satu subkegiatan (baris lama yang tidak dikirim dihapus). */
CC.tulisRincian = function (ctx, idSub, tahun, rows, uji) {
  var lama = CC.rincianSub(idSub, tahun), byId = {}, pakai = {}, hasil = { tambah: 0, ubah: 0, hapus: 0, total: 0 };
  lama.forEach(function (r) { byId[r.ID] = r; });
  var baru = [], seq = CC.num(CC.idBaru('Rincian_Belanja', 'RB-' + tahun + '-', 5, tahun).split('-').pop());
  rows.forEach(function (x) {
    var vol = CC.angkaRp(x.volume), hrg = CC.angkaRp(x.harga), jml = CC.angkaRp(x.jumlah), jmlP = CC.angkaRp(x.jumlahPerubahan);
    var d = { Kode_Rekening: CC.bersih(x.kode, 40), Uraian: CC.bersih(x.uraian, 300), Koefisien: CC.bersih(x.koefisien, 120), Volume: vol, Satuan: CC.bersih(x.satuan, 40),
      Harga_Satuan: hrg, Jumlah: jml !== '' ? jml : (vol !== '' && hrg !== '' ? vol * hrg : ''),
      Jumlah_Perubahan: jmlP, Sumber_Dana: CC.bersih(x.sumberDana, 120), Keterangan: CC.bersih(x.ket, 300) };
    if (!d.Uraian && !d.Kode_Rekening) return;
    hasil.total += CC.num(d.Jumlah_Perubahan !== '' ? d.Jumlah_Perubahan : d.Jumlah);
    var r = x.id && byId[x.id] && !pakai[x.id] ? byId[x.id] : null;
    if (!r) r = lama.filter(function (o) { return !pakai[o.ID] && String(o.Kode_Rekening) === d.Kode_Rekening && String(o.Uraian) === d.Uraian; })[0] || null;   /* impor ulang: pakai baris yang sama */
    if (r) { pakai[r.ID] = 1; if (!uji) CC.ubah('Rincian_Belanja', r.ID, d, tahun); hasil.ubah++; }
    else { d.ID = 'RB-' + tahun + '-' + CC.pad(seq++, 5); d.Tahun = tahun; d.ID_Subkegiatan = idSub; baru.push(d); hasil.tambah++; }
  });
  lama.forEach(function (r) { if (!pakai[r.ID]) { if (!uji) CC.hapusBaris('Rincian_Belanja', r.ID, tahun); hasil.hapus++; } });
  if (!uji && baru.length) CC.tambah('Rincian_Belanja', baru, tahun);
  return hasil;
};
CC.aksi('renja.simpanRincian', { roles: ['superadmin', 'keuangan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), n = CC.cekAksesSub(ctx, p.idSub), rows = p.rows || [];
  if (rows.length > 500) throw CC.galat('VALIDATION', 'Maksimal 500 baris rincian per subkegiatan.');
  var h = CC.tulisRincian(ctx, n.ID, tahun, rows, false);
  CC.audit(ctx, 'Ubah', 'Rincian_Belanja', n.ID, null, { baris: rows.length, total: h.total }, tahun);
  return h;
} });

/* Impor massal dari CSV. jenis 'renja': satu baris per subkegiatan. jenis 'rincian': banyak baris per subkegiatan (rincian lama subkegiatan itu diganti). */
CC.aksi('renja.impor', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), uji = !!p.ujiCoba, rows = p.rows || [], jenis = p.jenis === 'rincian' ? 'rincian' : 'renja';
  var P = CC.pohon(), byKode = {}, hasil = { jenis: jenis, tambah: 0, ubah: 0, lewati: 0, sub: 0, total: 0, galat: [], ujiCoba: uji };
  P.nodes.forEach(function (n) { if (n.Level === 'Subkegiatan') byKode[String(n.Kode_Rekening).trim()] = n; });
  var renja = CC.semua('Renja_RKA', tahun), renjaBy = {}; renja.forEach(function (r) { renjaBy[r.ID_Subkegiatan] = r; });
  var seqR = CC.num(CC.idBaru('Renja_RKA', 'RJ-' + tahun + '-', 4, tahun).split('-').pop()), renjaBaru = [];
  var kodeSub = function (r) { return CC.bersih(r.Kode_Subkegiatan || r.Kode_Sub || r.Kode_Rekening_Sub || r.Subkegiatan); };
  var angka = CC.angkaRp;
  if (jenis === 'renja') {
    rows.forEach(function (r, i) {
      var n = byKode[kodeSub(r)];
      if (!n) { hasil.galat.push('Baris ' + (i + 2) + ': subkegiatan ' + (kodeSub(r) || '(kosong)') + ' tidak ada di pohon kinerja'); hasil.lewati++; return; }
      var d = {};
      if (CC.bersih(r.Pagu) !== '') d.Pagu = angka(r.Pagu);
      if (CC.bersih(r.Pagu_Perubahan) !== '') d.Pagu_Perubahan = angka(r.Pagu_Perubahan);
      ['Sumber_Dana', 'PPTK', 'Satuan', 'Kode_Wilayah'].forEach(function (k) { if (CC.bersih(r[k]) !== '') d[k] = CC.bersih(r[k], 120); });
      if (CC.bersih(r.Target_Awal || r.Target) !== '') d.Target_Awal = CC.bersih(r.Target_Awal || r.Target);
      if (CC.bersih(r.Target_Perubahan) !== '') d.Target_Perubahan = CC.bersih(r.Target_Perubahan);
      var tf = [1, 2, 3, 4].map(function (q) { return CC.bersih(r['Rencana_Fisik_TW' + q]); }), tk = [1, 2, 3, 4].map(function (q) { return CC.bersih(r['Rencana_Keu_TW' + q]); });
      tf = tf.map(angka); for (var q = 0; q < 4; q++) if (tf[q] === '') tf[q] = q ? tf[q - 1] : 0;
      if ([1, 2, 3, 4].some(function (q) { return CC.bersih(r['Rencana_Fisik_TW' + q]) !== ''; })) d.Rencana_Fisik = CC.rencanaStr(CC.rencanaDariTw(tf));
      if (tk.join('') !== '') d.Rencana_Keuangan = CC.rencanaStr(CC.rencanaDariTw(tk.map(function (x) { return angka(x) || 0; })));
      if (d.Pagu_Perubahan !== undefined) d.Status = 'Perubahan';
      hasil.total += CC.num(d.Pagu_Perubahan !== undefined ? d.Pagu_Perubahan : d.Pagu);
      var ada = renjaBy[n.ID];
      if (ada) { if (!uji) CC.ubah('Renja_RKA', ada.ID, d, tahun); hasil.ubah++; }
      else { d.ID = 'RJ-' + tahun + '-' + CC.pad(seqR++, 4); d.Tahun = tahun; d.ID_Subkegiatan = n.ID; d.Status = d.Status || 'Murni'; renjaBaru.push(d); renjaBy[n.ID] = d; hasil.tambah++; }
      hasil.sub++;
    });
  } else {
    var grup = {}, urut = [];
    rows.forEach(function (r, i) {
      var n = byKode[kodeSub(r)];
      if (!n) { hasil.galat.push('Baris ' + (i + 2) + ': subkegiatan ' + (kodeSub(r) || '(kosong)') + ' tidak ada di pohon kinerja'); hasil.lewati++; return; }
      if (!grup[n.ID]) { grup[n.ID] = []; urut.push(n.ID); }
      grup[n.ID].push({ kode: r.Kode_Rekening, uraian: r.Uraian, koefisien: r.Koefisien, volume: angka(r.Volume), satuan: r.Satuan, harga: angka(r.Harga_Satuan), jumlah: angka(r.Jumlah),
        jumlahPerubahan: angka(r.Jumlah_Perubahan), sumberDana: r.Sumber_Dana, ket: r.Keterangan });
    });
    urut.forEach(function (id) {
      var h = CC.tulisRincian(ctx, id, tahun, grup[id], uji);
      hasil.tambah += h.tambah; hasil.ubah += h.ubah; hasil.hapus = (hasil.hapus || 0) + h.hapus; hasil.total += h.total; hasil.sub++;
      if (!renjaBy[id] && h.total) {                 /* belum ada Renja: pagu diambil dari total rincian */
        var d = { ID: 'RJ-' + tahun + '-' + CC.pad(seqR++, 4), Tahun: tahun, ID_Subkegiatan: id, Pagu: h.total, Status: 'Murni' };
        renjaBaru.push(d); renjaBy[id] = d;
      }
    });
  }
  if (!uji) {
    if (renjaBaru.length) CC.tambah('Renja_RKA', renjaBaru, tahun);
    CC.audit(ctx, 'Tambah', jenis === 'renja' ? 'Renja_RKA' : 'Rincian_Belanja', 'IMPOR', null, { sub: hasil.sub, tambah: hasil.tambah, ubah: hasil.ubah, total: hasil.total }, tahun);
  }
  return hasil;
} });

/* ---------------------------------------------------------------------
 * 11. AKSI: REALISASI (input bulanan) + alur status
 * ------------------------------------------------------------------- */
CC.periodeTerkunci = function (tahun, bulan) {
  var k = CC.json(CC.set('KUNCI_PERIODE', '[]'), []);
  return k.indexOf(tahun + '-' + CC.pad(bulan, 2)) > -1 || k.indexOf(tahun + '-TW' + CC.tw(bulan)) > -1 || k.indexOf(tahun + '-TAHUN') > -1;
};
CC.bolehUbahStatus = function (status, peran) {
  if (peran === 'superadmin') return true;
  if (peran === 'keuangan' && [CC.STATUS.DIAJUKAN, CC.STATUS.MENUNGGU].indexOf(status) > -1) return true;   /* SP2D boleh menyusul sebelum diverifikasi */
  return [CC.STATUS.DRAF, CC.STATUS.KEMBALI, '', undefined].indexOf(status) > -1 || (peran === 'kabid' && status === CC.STATUS.DIAJUKAN);
};
CC.aksi('real.list', { roles: ['superadmin', 'kabid', 'operator', 'keuangan'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), bulan = CC.num(p.bulan) || Math.max(1, CC.bulanBerjalan(tahun) - (CC.bulanBerjalan(tahun) === 12 && CC.num(tahun) < CC.env.now().getFullYear() ? 0 : 1)), bid = CC.bidangSaya(ctx);   /* bawaan: bulan lalu (periode pelaporan) */
  if (ctx.u.Peran === 'keuangan') bid = null;
  var m = CC.model({ tahun: tahun, sampai: 12, bidang: bid || p.bidang || '' }), mw = CC.mapWilayah();
  var catatan = CC.semua('Catatan_Pimpinan', tahun);
  var bukti = CC.semua('Data_Dukung', tahun), nBukti = {}, dariRinci = CC.bulanDariRinci(tahun);
  bukti.forEach(function (b) { nBukti[b.ID_Rujukan] = (nBukti[b.ID_Rujukan] || 0) + 1; });
  var subs = m.subs.map(function (s) {
    var r = s.bulan[bulan] || null, sebelum = { fisik: 0, output: 0, keu: 0 };
    for (var b = 1; b < bulan; b++) { var x = s.bulan[b]; if (!x) continue; sebelum.keu += CC.num(x.Realisasi_Keuangan_Rp); if (CC.adaNilai(x.Progres_Fisik_Persen)) sebelum.fisik = CC.num(x.Progres_Fisik_Persen); if (CC.adaNilai(x.Realisasi_Output)) sebelum.output = CC.num(x.Realisasi_Output); }
    var bulanIsi = Object.keys(s.bulan).map(Number).map(function (b) { return { b: b, st: s.bulan[b].Status_Validasi }; });
    return { id: s.id, kode: s.kode, uraian: s.uraian, bidang: s.bidang, namaBidang: s.namaBidang, pagu: s.pagu, paguAwal: s.paguAwal, target: s.target, targetAwal: s.targetAwal, satuan: s.satuan,
      sumberDana: s.sumberDana, wilayah: s.wilayah, namaWilayah: CC.namaWilayah(s.wilayah, mw), indikator: s.indikator ? { id: s.indikator.ID, nama: s.indikator.Nama_Indikator, satuan: s.indikator.Satuan } : null,
      fisikKum: s.fisik, keuKum: s.keuKum, serapan: s.serapan, sebelum: sebelum, bulanIsi: bulanIsi,
      baris: r ? { id: r.ID, output: r.Realisasi_Output, fisik: r.Progres_Fisik_Persen, keu: r.Realisasi_Keuangan_Rp, wilayah: r.Kode_Wilayah, kendala: r.Catatan_Kendala, status: r.Status_Validasi, catatanVer: r.Catatan_Verifikator, oleh: r.Diinput_Oleh, waktu: r.Waktu_Input, bukti: nBukti[r.ID] || 0 } : null,
      keuRinci: !!(dariRinci[s.id] && dariRinci[s.id][bulan]),
      arahan: catatan.filter(function (c) { return c.Rujukan === s.id && String(c.Ditindaklanjuti) !== 'Ya'; }).map(function (c) { return { id: c.ID, isi: c.Isi_Catatan, dari: c.Dari, waktu: c.Waktu }; }) };
  });
  var iku = [];
  if (['superadmin', 'kabid', 'operator'].indexOf(ctx.u.Peran) > -1) {
    var semuaReal = CC.semua('Realisasi', tahun);
    iku = m.iku.map(function (i) {
      var r = semuaReal.filter(function (x) { return x.ID_Indikator === i.id && !x.ID_Subkegiatan && CC.num(x.Bulan) === bulan; })[0];
      return { id: i.id, nama: i.nama, jenis: i.jenis, satuan: i.satuan, polaritas: i.polaritas, target: i.target, bidang: i.bidang,
        baris: r ? { id: r.ID, output: r.Realisasi_Output, status: r.Status_Validasi, catatanVer: r.Catatan_Verifikator, kendala: r.Catatan_Kendala } : null, terakhir: i.realisasi };
    });
  }
  var tPagu = 0, tPagu0 = 0, tKeu = 0; m.subs.forEach(function (s) { tPagu += s.pagu; tPagu0 += s.paguAwal; tKeu += s.keuKum; });
  return { tahun: tahun, bulan: bulan, terkunci: CC.periodeTerkunci(tahun, bulan), subs: subs, iku: iku,
    ringkas: { paguAwal: tPagu0, pagu: tPagu, keu: tKeu, serapan: tPagu ? tKeu / tPagu * 100 : 0, targetTw: CC.num(CC.set('EWS_TW' + CC.tw(bulan))) } };
} });
CC.aksi('real.simpan', { roles: ['superadmin', 'kabid', 'operator', 'keuangan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), bulan = CC.num(p.bulan), peran = ctx.u.Peran, P = CC.pohon();
  if (bulan < 1 || bulan > 12) throw CC.galat('VALIDATION', 'Bulan tidak valid.');
  if (CC.periodeTerkunci(tahun, bulan) && peran !== 'superadmin') throw CC.galat('LOCKED', 'Periode ' + CC.BULAN[bulan] + ' ' + tahun + ' sudah dikunci.');
  var adalahIku = !!p.idIndikator && !p.idSub, bid = CC.bidangSaya(ctx), f = {};
  var sub = null, ind = null, renja = [];
  if (adalahIku) {
    ind = CC.ambil('Kamus_Indikator', p.idIndikator); if (!ind) throw CC.galat('NOT_FOUND', 'Indikator tidak ditemukan.');
    if (peran === 'keuangan') throw CC.galat('FORBIDDEN', 'Operator keuangan tidak menginput capaian IKU.');
    if (bid && P.bidangOf(ind.ID_Pohon) && P.bidangOf(ind.ID_Pohon) !== bid) throw CC.galat('FORBIDDEN', 'Indikator ini milik bidang lain.');
  } else {
    sub = CC.ambil('Pohon_Kinerja', p.idSub); if (!sub || sub.Level !== 'Subkegiatan') throw CC.galat('NOT_FOUND', 'Subkegiatan tidak ditemukan.');
    if (bid && peran !== 'keuangan' && P.bidangOf(sub.ID) !== bid) throw CC.galat('FORBIDDEN', 'Subkegiatan ini milik bidang lain.');
    renja = CC.semua('Renja_RKA', tahun).filter(function (r) { return r.ID_Subkegiatan === sub.ID; });
  }
  var semua = CC.semua('Realisasi', tahun);
  var ada = semua.filter(function (r) { return CC.num(r.Bulan) === bulan && (adalahIku ? (r.ID_Indikator === ind.ID && !r.ID_Subkegiatan) : r.ID_Subkegiatan === sub.ID); })[0];
  if (ada && !CC.bolehUbahStatus(ada.Status_Validasi, peran)) throw CC.galat('LOCKED', 'Data berstatus "' + ada.Status_Validasi + '" tidak dapat diubah. Hubungi Kasubag Perencanaan.');
  var d = {};
  var bolehFisik = peran !== 'keuangan', bolehKeu = peran === 'keuangan' || peran === 'superadmin';
  if (bolehFisik) {
    if (CC.adaNilai(p.output) && p.output !== '') { if (CC.num(p.output) < 0) f.output = 'Tidak boleh negatif'; d.Realisasi_Output = CC.num(p.output); }
    if (!adalahIku && CC.adaNilai(p.fisik) && p.fisik !== '') { var fi = CC.num(p.fisik); if (fi < 0 || fi > 100) f.fisik = 'Progres fisik harus 0–100%'; d.Progres_Fisik_Persen = fi; }
    if (!adalahIku && p.wilayah !== undefined) d.Kode_Wilayah = CC.bersih(p.wilayah);
    if (p.kendala !== undefined) d.Catatan_Kendala = CC.bersih(p.kendala, 1500);
  }
  /* bulan yang keuangannya sudah diisi per kode rekening: nilai keu hanya berasal dari real.simpanRinci */
  if (!adalahIku && bolehKeu && !ctx._dariRinci && CC.realRinciSub(sub.ID, tahun).some(function (x) { return CC.num(x.Bulan) === bulan && CC.num(x.Realisasi_Rp); })) bolehKeu = false;
  if (!adalahIku && bolehKeu && CC.adaNilai(p.keu) && p.keu !== '') {
    var k = CC.num(p.keu); if (k < 0) f.keu = 'Tidak boleh negatif';
    var pagu = 0; renja.forEach(function (r) { pagu += CC.num(CC.adaNilai(r.Pagu_Perubahan) && r.Pagu_Perubahan !== '' ? r.Pagu_Perubahan : r.Pagu); });
    var lain = 0; semua.forEach(function (r) { if (r.ID_Subkegiatan === sub.ID && CC.num(r.Bulan) !== bulan) lain += CC.num(r.Realisasi_Keuangan_Rp); });
    if (pagu && lain + k > pagu) f.keu = 'Kumulatif ' + CC.rp(lain + k) + ' melebihi pagu ' + CC.rp(pagu);
    d.Realisasi_Keuangan_Rp = k;
  }
  /* kumulatif tidak boleh turun tanpa catatan */
  if (!adalahIku) {
    var prev = semua.filter(function (r) { return r.ID_Subkegiatan === sub.ID && CC.num(r.Bulan) < bulan; }).sort(function (a, b) { return CC.num(b.Bulan) - CC.num(a.Bulan); });
    var pf = null, po = null; prev.forEach(function (r) { if (pf === null && CC.adaNilai(r.Progres_Fisik_Persen) && r.Progres_Fisik_Persen !== '') pf = CC.num(r.Progres_Fisik_Persen); if (po === null && CC.adaNilai(r.Realisasi_Output) && r.Realisasi_Output !== '') po = CC.num(r.Realisasi_Output); });
    var catatan = CC.bersih(d.Catatan_Kendala !== undefined ? d.Catatan_Kendala : (ada ? ada.Catatan_Kendala : ''));
    if (pf !== null && d.Progres_Fisik_Persen !== undefined && d.Progres_Fisik_Persen < pf && !catatan) f.fisik = 'Turun dari ' + pf + '% bulan sebelumnya — isi catatan kendala untuk menjelaskan';
    if (po !== null && d.Realisasi_Output !== undefined && d.Realisasi_Output < po && !catatan) f.output = 'Turun dari ' + po + ' — isi catatan kendala';
  }
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian realisasi.', f);
  var aksiStatus = p.aksi || 'draf', st;
  if (aksiStatus === 'ajukan') st = (peran === 'operator') ? CC.STATUS.DIAJUKAN : (peran === 'superadmin' ? CC.STATUS.OK : CC.STATUS.MENUNGGU);
  else st = ada && [CC.STATUS.DIAJUKAN, CC.STATUS.MENUNGGU, CC.STATUS.OK, CC.STATUS.KUNCI].indexOf(ada.Status_Validasi) > -1 && peran === 'superadmin' ? ada.Status_Validasi : CC.STATUS.DRAF;
  if (peran === 'keuangan' && ada && aksiStatus !== 'ajukan') st = ada.Status_Validasi === CC.STATUS.KEMBALI ? CC.STATUS.DRAF : (ada.Status_Validasi || CC.STATUS.DRAF);
  if (aksiStatus === 'ajukan' && !adalahIku && peran !== 'keuangan') {
    var nb = ada ? CC.semua('Data_Dukung', tahun).filter(function (b) { return b.ID_Rujukan === ada.ID; }).length : 0;
    if (!nb && CC.num(d.Progres_Fisik_Persen !== undefined ? d.Progres_Fisik_Persen : (ada ? ada.Progres_Fisik_Persen : 0)) > 0 && !p.tanpaBukti)
      throw CC.galat('BUKTI_WAJIB', 'Lampirkan minimal 1 bukti dukung (foto/BA) sebelum mengajukan.', { bukti: 'Belum ada bukti' });
  }
  d.Status_Validasi = st;
  if (st === CC.STATUS.OK) { d.Diverifikasi_Oleh = ctx.u.Email; d.Waktu_Verifikasi = CC.iso(); }
  if (ada) {
    var lama = CC.salin(ada); d.Waktu_Input = CC.iso(); if (peran !== 'keuangan') d.Diinput_Oleh = ctx.u.Email;
    if (st !== CC.STATUS.KEMBALI) d.Catatan_Verifikator = ada.Status_Validasi === CC.STATUS.KEMBALI ? '' : ada.Catatan_Verifikator;
    CC.ubah('Realisasi', ada.ID, d, tahun); CC.audit(ctx, 'Ubah', 'Realisasi', ada.ID, lama, d, tahun);
    var hasil = CC.salin(ada); Object.keys(d).forEach(function (kk) { hasil[kk] = d[kk]; });
    if (aksiStatus === 'ajukan') CC.notifPengajuan(ctx, [hasil], st, tahun);
    return { id: ada.ID, status: st };
  }
  var r0 = renja[0] || {};
  var baru = { ID: CC.idBaru('Realisasi', 'RL-' + tahun + '-', 5, tahun), Tahun: tahun, Bulan: bulan, Triwulan: CC.tw(bulan),
    ID_Indikator: adalahIku ? ind.ID : (p.idIndikator || ''), ID_Subkegiatan: adalahIku ? '' : sub.ID,
    Target: adalahIku ? CC.num(ind['Target_T' + CC.indeksRenstra(tahun)]) : CC.num(CC.adaNilai(r0.Target_Perubahan) && r0.Target_Perubahan !== '' ? r0.Target_Perubahan : r0.Target_Awal),
    Realisasi_Output: '', Progres_Fisik_Persen: '', Realisasi_Keuangan_Rp: '', Kode_Wilayah: adalahIku ? '' : (r0.Kode_Wilayah || ''), Catatan_Kendala: '',
    Catatan_Verifikator: '', Diinput_Oleh: ctx.u.Email, Waktu_Input: CC.iso(), Diverifikasi_Oleh: '', Waktu_Verifikasi: '' };
  Object.keys(d).forEach(function (kk) { baru[kk] = d[kk]; });
  CC.tambah('Realisasi', [baru], tahun); CC.audit(ctx, 'Tambah', 'Realisasi', baru.ID, null, baru, tahun);
  if (aksiStatus === 'ajukan') CC.notifPengajuan(ctx, [baru], st, tahun);
  return { id: baru.ID, status: st };
} });
/* Realisasi keuangan per kode rekening (rincian belanja) untuk satu subkegiatan & satu bulan.
 * Total bulan itu otomatis ditulis ke Realisasi.Realisasi_Keuangan_Rp lewat real.simpan (validasi pagu, status & kunci periode ikut berlaku). */
CC.aksi('real.simpanRinci', { roles: ['superadmin', 'keuangan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), bulan = CC.num(p.bulan), P = CC.pohon(), peran = ctx.u.Peran;
  if (bulan < 1 || bulan > 12) throw CC.galat('VALIDATION', 'Bulan tidak valid.');
  var sub = P.map[p.idSub]; if (!sub || sub.Level !== 'Subkegiatan') throw CC.galat('NOT_FOUND', 'Subkegiatan tidak ditemukan.');
  var bid = CC.bidangSaya(ctx); if (bid && peran !== 'keuangan' && P.bidangOf(sub.ID) !== bid) throw CC.galat('FORBIDDEN', 'Subkegiatan ini milik bidang lain.');
  if (CC.periodeTerkunci(tahun, bulan) && peran !== 'superadmin') throw CC.galat('LOCKED', 'Periode ' + CC.BULAN[bulan] + ' ' + tahun + ' sudah dikunci.');
  var rinci = CC.rincianSub(sub.ID, tahun), byId = {}; rinci.forEach(function (r) { byId[r.ID] = r; });
  if (!rinci.length) throw CC.galat('VALIDATION', 'Rincian belanja subkegiatan ini belum diisi.');
  var lama = CC.realRinciSub(sub.ID, tahun), f = {}, kirim = {};
  (p.rows || []).forEach(function (x) {
    var id = String(x.idRincian || ''); if (!byId[id]) return;
    var v = CC.angkaRp(x.rp); v = v === '' ? 0 : v;
    if (v < 0) f['r_' + id] = 'Tidak boleh negatif';
    kirim[id] = v;
  });
  if (!Object.keys(kirim).length) throw CC.galat('VALIDATION', 'Tidak ada baris rincian yang dikirim.');
  /* kumulatif per kode rekening tidak boleh melebihi anggarannya */
  Object.keys(kirim).forEach(function (id) {
    var lain = 0; lama.forEach(function (x) { if (x.ID_Rincian === id && CC.num(x.Bulan) !== bulan) lain += CC.num(x.Realisasi_Rp); });
    var ang = CC.anggaranRinci(byId[id]);
    if (ang && lain + kirim[id] > ang + 0.5) f['r_' + id] = 'Kumulatif ' + CC.rp(lain + kirim[id]) + ' melebihi anggaran ' + CC.rp(ang);
  });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali realisasi per kode rekening.', f);
  /* total bulan ini = baris yang dikirim + baris lama yang tidak dikirim */
  var total = 0;
  lama.forEach(function (x) { if (CC.num(x.Bulan) === bulan && !kirim.hasOwnProperty(x.ID_Rincian)) total += CC.num(x.Realisasi_Rp); });
  Object.keys(kirim).forEach(function (id) { total += kirim[id]; });
  var hasil;
  ctx._dariRinci = true;
  try { hasil = CC.A['real.simpan'].fn(ctx, { tahun: tahun, bulan: bulan, idSub: sub.ID, keu: String(total), aksi: 'draf' }); }
  finally { ctx._dariRinci = false; }
  var baru = [], seq = null, waktu = CC.iso();
  Object.keys(kirim).forEach(function (id) {
    var v = kirim[id], r = byId[id];
    var ada = lama.filter(function (x) { return x.ID_Rincian === id && CC.num(x.Bulan) === bulan; });
    if (ada.length) {
      ada.forEach(function (x, i) {
        if (i === 0 && v) { if (CC.num(x.Realisasi_Rp) !== v) CC.ubah('Realisasi_Rincian', x.ID, { Realisasi_Rp: v, Kode_Rekening: r.Kode_Rekening, Uraian: r.Uraian, Diinput_Oleh: ctx.u.Email, Waktu_Input: waktu }, tahun); }
        else CC.hapusBaris('Realisasi_Rincian', x.ID, tahun);
      });
    } else if (v) {
      if (seq === null) seq = CC.num(CC.idBaru('Realisasi_Rincian', 'RR-' + tahun + '-', 6, tahun).split('-').pop());
      baru.push({ ID: 'RR-' + tahun + '-' + CC.pad(seq++, 6), Tahun: tahun, Bulan: bulan, ID_Subkegiatan: sub.ID, ID_Rincian: id, Kode_Rekening: r.Kode_Rekening, Uraian: r.Uraian, Realisasi_Rp: v, Diinput_Oleh: ctx.u.Email, Waktu_Input: waktu });
    }
  });
  if (baru.length) CC.tambah('Realisasi_Rincian', baru, tahun);
  CC.audit(ctx, 'Ubah', 'Realisasi_Rincian', sub.ID + '#' + bulan, null, { bulan: bulan, baris: Object.keys(kirim).length, total: total }, tahun);
  return { id: hasil.id, status: hasil.status, total: total };
} });
CC.aksi('status.ajukan', { roles: ['kabid', 'operator', 'superadmin'], tulis: true, fn: function (ctx, p) {
  /* Ajukan beberapa baris sekaligus: operator → Kabid, kabid → Kasubag */
  var tahun = String(p.tahun || CC.tahunAktif()), P = CC.pohon(), bid = CC.bidangSaya(ctx), n = 0, peran = ctx.u.Peran, ubah = [];
  (p.item || []).forEach(function (it) {
    var tbl = it.tabel === 'SPM_Perumahan' ? 'SPM_Perumahan' : 'Realisasi', r = CC.ambil(tbl, it.id, tahun); if (!r) return;
    if (bid && CC.bidangData(r, P) !== bid) return;
    if (CC.periodeTerkunci(tahun, r.Bulan || 12) && peran !== 'superadmin') return;
    var dari = r.Status_Validasi, ke;
    if (peran === 'operator' && [CC.STATUS.DRAF, CC.STATUS.KEMBALI].indexOf(dari) > -1) ke = CC.STATUS.DIAJUKAN;
    else if (peran === 'kabid' && [CC.STATUS.DRAF, CC.STATUS.KEMBALI, CC.STATUS.DIAJUKAN].indexOf(dari) > -1) ke = CC.STATUS.MENUNGGU;
    else if (peran === 'superadmin' && dari !== CC.STATUS.KUNCI) ke = CC.STATUS.MENUNGGU;
    if (!ke) return;
    if (tbl === 'SPM_Perumahan' && !CC.semua('Data_Dukung', tahun).some(function (b) { return b.ID_Rujukan === r.ID; })) return;
    var lama = CC.salin(r); CC.ubah(tbl, r.ID, { Status_Validasi: ke }, tahun); CC.audit(ctx, 'Ubah', tbl, r.ID, { Status_Validasi: lama.Status_Validasi }, { Status_Validasi: ke }, tahun);
    lama.Status_Validasi = ke; ubah.push(lama); n++;
  });
  if (ubah.length) CC.notifPengajuan(ctx, ubah, peran === 'operator' ? CC.STATUS.DIAJUKAN : CC.STATUS.MENUNGGU, tahun);
  return { jumlah: n };
} });
CC.notifPengajuan = function (ctx, rows, status, tahun) {
  var P = CC.pohon(), mb = CC.mapBidang(), bid = CC.bidangData(rows[0], P), pengguna = CC.semua('Pengguna').filter(function (u) { return u.Aktif === 'Ya'; });
  var tujuan = status === CC.STATUS.DIAJUKAN ? pengguna.filter(function (u) { return u.Peran === 'kabid' && u.Bidang === bid; })
    : status === CC.STATUS.MENUNGGU ? pengguna.filter(function (u) { return u.Peran === 'superadmin'; }) : [];
  if (!tujuan.length) return;
  CC.antreNotif(status === CC.STATUS.DIAJUKAN ? 'DATA_DIAJUKAN_KABID' : 'DATA_DIAJUKAN', tujuan.map(function (u) { return { nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }; }),
    { jumlah: rows.length, bidang: CC.namaBidang(bid, mb) }, rows[0].ID, tahun);
};

/* ---------------------------------------------------------------------
 * 12. AKSI: BUKTI DUKUNG (Drive lewat adaptor)
 * ------------------------------------------------------------------- */
CC.aksi('bukti.unggah', { roles: ['superadmin', 'kabid', 'operator', 'keuangan'], mandiri: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), tbl = p.tabel === 'SPM_Perumahan' ? 'SPM_Perumahan' : 'Realisasi', P = CC.pohon();
  var cek = function () {
    var r = CC.ambil(tbl, p.idRujukan, tahun); if (!r) throw CC.galat('NOT_FOUND', 'Simpan data terlebih dahulu sebelum mengunggah bukti.');
    var bid = CC.bidangSaya(ctx); if (bid && ctx.u.Peran !== 'keuangan' && CC.bidangData(r, P) !== bid) throw CC.galat('FORBIDDEN', 'Data milik bidang lain.');
    if (!CC.bolehUbahStatus(r.Status_Validasi, ctx.u.Peran)) throw CC.galat('LOCKED', 'Data sudah diajukan/terverifikasi; bukti tidak dapat ditambah.');
    return r;
  };
  var r = cek();
  if (!p.base64 || String(p.base64).length > 14e6) throw CC.galat('VALIDATION', 'Berkas kosong atau terlalu besar (maks ±10 MB).');
  if (CC.JENIS_BUKTI.indexOf(p.jenis) < 0) throw CC.galat('VALIDATION', 'Pilih jenis bukti.');
  var bidKode = CC.bidangData(r, P), mb = CC.mapBidang(), kode = r.ID_Subkegiatan ? (CC.ambil('Pohon_Kinerja', r.ID_Subkegiatan) || {}).Kode_Rekening : 'SPM';
  var nama = CC.bersih(p.nama, 120) || ('bukti-' + CC.env.now().getTime() + '.jpg');
  /* unggah ke Drive DI LUAR kunci */
  var simpan = CC.env.simpanBerkas({ folder: [tahun, CC.namaBidang(bidKode, mb), kode || r.ID], nama: r.ID + '_' + nama, mime: p.mime || 'image/jpeg', base64: p.base64 });
  return CC.env.kunci(function () {
    cek();
    var d = { ID: CC.idBaru('Data_Dukung', 'DD-' + tahun + '-', 5, tahun), Tabel_Rujukan: tbl, ID_Rujukan: r.ID, Jenis_Bukti: p.jenis, Nama_Berkas: nama, URL_Drive: simpan.url, File_ID: simpan.fileId,
      Latitude: CC.adaNilai(p.lat) ? p.lat : '', Longitude: CC.adaNilai(p.lng) ? p.lng : '', Tanggal_Ambil: CC.bersih(p.tanggalAmbil) || CC.tgl(), Pengunggah: ctx.u.Email, Waktu_Unggah: CC.iso() };
    CC.tambah('Data_Dukung', [d], tahun); CC.audit(ctx, 'Tambah', 'Data_Dukung', d.ID, null, d, tahun);
    return { id: d.ID, fileId: d.File_ID, nama: nama };
  });
} });
CC.aksi('bukti.list', { fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif());
  return CC.semua('Data_Dukung', tahun).filter(function (b) { return b.ID_Rujukan === p.idRujukan; }).map(function (b) {
    return { id: b.ID, jenis: b.Jenis_Bukti, nama: b.Nama_Berkas, fileId: b.File_ID, lat: b.Latitude, lng: b.Longitude, tanggal: b.Tanggal_Ambil, oleh: b.Pengunggah, waktu: b.Waktu_Unggah };
  });
} });
CC.aksi('bukti.ambil', { fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), b = CC.ambil('Data_Dukung', p.id, tahun); if (!b) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
  return CC.env.ambilBerkas(b.File_ID, !!p.kecil);
} });
CC.aksi('bukti.hapus', { roles: ['superadmin', 'kabid', 'operator', 'keuangan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), b = CC.ambil('Data_Dukung', p.id, tahun); if (!b) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
  var r = CC.ambil(b.Tabel_Rujukan, b.ID_Rujukan, tahun);
  if (r && !CC.bolehUbahStatus(r.Status_Validasi, ctx.u.Peran)) throw CC.galat('LOCKED', 'Data sudah diajukan/terverifikasi.');
  if (ctx.u.Peran !== 'superadmin' && b.Pengunggah !== ctx.u.Email) throw CC.galat('FORBIDDEN', 'Hanya pengunggah atau Superadmin yang dapat menghapus.');
  var lama = CC.salin(b); CC.hapusBaris('Data_Dukung', p.id, tahun); CC.env.buangBerkas(b.File_ID); CC.audit(ctx, 'Hapus', 'Data_Dukung', p.id, lama, null, tahun);
  return { dihapus: true };
} });

/* ---------------------------------------------------------------------
 * 13. AKSI: SPM PERUMAHAN
 * ------------------------------------------------------------------- */
CC.aksi('spm.list', { roles: ['superadmin', 'kabid', 'operator', 'pimpinan'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), mw = CC.mapWilayah(), bukti = CC.semua('Data_Dukung', tahun), nB = {};
  bukti.forEach(function (b) { nB[b.ID_Rujukan] = (nB[b.ID_Rujukan] || 0) + 1; });
  var rows = CC.semua('SPM_Perumahan', tahun).filter(function (r) { return !p.distrik || CC.distrikDari(r.Kode_Wilayah) === p.distrik; }).map(function (r) {
    var w = mw[r.Kode_Wilayah] || mw[CC.distrikDari(r.Kode_Wilayah)] || {};
    return { id: r.ID, jenis: r.Jenis_Layanan, wilayah: r.Kode_Wilayah, distrik: w.Distrik || '', kampung: w.Kampung || '', sasaran: CC.num(r.Jumlah_Sasaran), satuan: r.Satuan, terlayani: CC.num(r.Terlayani),
      persen: CC.num(r.Persen_Capaian), status: r.Status_Validasi, catatanVer: r.Catatan_Verifikator, bukti: nB[r.ID] || 0, oleh: r.Diinput_Oleh, waktu: r.Waktu };
  });
  var perJenis = CC.JENIS_SPM.map(function (j, i) { var s = 0, t = 0, sat = i === 0 ? 'KK' : 'Unit'; rows.forEach(function (r) { if (r.jenis === j) { s += r.sasaran; t += r.terlayani; sat = r.satuan || sat; } }); return { jenis: j, kode: 'SPM 0' + (i + 1), sasaran: s, terlayani: t, satuan: sat, persen: s ? t / s * 100 : 0 }; });
  var perD = {}; rows.forEach(function (r) { var d = CC.distrikDari(r.wilayah); var o = perD[d] = perD[d] || { s: 0, t: 0 }; o.s += r.sasaran; o.t += r.terlayani; });
  var distrik = CC.semua('Master_Wilayah').filter(function (w) { return !w.Kampung; }).map(function (w) { var o = perD[w.Kode] || { s: 0, t: 0 }; return { kode: w.Kode, nama: w.Distrik, sasaran: o.s, terlayani: o.t, persen: o.s ? o.t / o.s * 100 : 0 }; });
  return { tahun: tahun, rows: rows, perJenis: perJenis, perDistrik: distrik };
} });
CC.aksi('spm.simpan', { roles: ['superadmin', 'kabid', 'operator'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), f = {}, peran = ctx.u.Peran;
  if (CC.JENIS_SPM.indexOf(p.jenis) < 0) f.jenis = 'Pilih jenis layanan';
  if (!p.wilayah || !CC.ambil('Master_Wilayah', p.wilayah)) f.wilayah = 'Pilih distrik/kampung';
  var s = CC.num(p.sasaran), t = CC.num(p.terlayani);
  if (s <= 0) f.sasaran = 'Jumlah sasaran harus > 0';
  if (t < 0) f.terlayani = 'Tidak boleh negatif'; else if (t > s) f.terlayani = 'Terlayani tidak boleh melebihi sasaran';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian SPM.', f);
  var bidang = ctx.u.Bidang && ctx.u.Bidang !== 'SEMUA' ? ctx.u.Bidang : (p.bidang || 'PRM');
  var d = { Tahun: tahun, Jenis_Layanan: p.jenis, Kode_Wilayah: p.wilayah, Jumlah_Sasaran: s, Satuan: p.jenis === CC.JENIS_SPM[0] ? 'KK' : 'Unit', Terlayani: t, Persen_Capaian: CC.bulat(t / s * 100, 2),
    Bidang: bidang, Diinput_Oleh: ctx.u.Email, Waktu: CC.iso() };
  var ada = p.id ? CC.ambil('SPM_Perumahan', p.id, tahun) : CC.semua('SPM_Perumahan', tahun).filter(function (r) { return r.Jenis_Layanan === p.jenis && r.Kode_Wilayah === p.wilayah; })[0];
  var ajukan = p.aksi === 'ajukan', st = ajukan ? (peran === 'operator' ? CC.STATUS.DIAJUKAN : peran === 'superadmin' ? CC.STATUS.OK : CC.STATUS.MENUNGGU) : CC.STATUS.DRAF;
  if (ada) {
    if (!CC.bolehUbahStatus(ada.Status_Validasi, peran)) throw CC.galat('LOCKED', 'Data berstatus "' + ada.Status_Validasi + '" tidak dapat diubah.');
    if (ajukan && !CC.semua('Data_Dukung', tahun).some(function (b) { return b.ID_Rujukan === ada.ID; })) throw CC.galat('BUKTI_WAJIB', 'Lampirkan daftar penerima/bukti sebelum mengajukan (F-42).', { bukti: 'Wajib' });
    d.Status_Validasi = st; if (st !== CC.STATUS.KEMBALI) d.Catatan_Verifikator = '';
    var lama = CC.salin(ada); CC.ubah('SPM_Perumahan', ada.ID, d, tahun); CC.audit(ctx, 'Ubah', 'SPM_Perumahan', ada.ID, lama, d, tahun);
    if (ajukan) { var h = CC.salin(ada); Object.keys(d).forEach(function (k) { h[k] = d[k]; }); CC.notifPengajuan(ctx, [h], st, tahun); }
    return { id: ada.ID, status: st };
  }
  if (ajukan) throw CC.galat('BUKTI_WAJIB', 'Simpan sebagai draf dulu, unggah daftar penerima/bukti, lalu ajukan.', { bukti: 'Wajib' });
  d.ID = CC.idBaru('SPM_Perumahan', 'SPM-' + tahun + '-', 4, tahun); d.Status_Validasi = CC.STATUS.DRAF; d.Catatan_Verifikator = '';
  CC.tambah('SPM_Perumahan', [d], tahun); CC.audit(ctx, 'Tambah', 'SPM_Perumahan', d.ID, null, d, tahun);
  return { id: d.ID, status: d.Status_Validasi };
} });

/* ---------------------------------------------------------------------
 * 14. AKSI: VERIFIKASI
 * ------------------------------------------------------------------- */
CC.aksi('verif.antrean', { roles: ['superadmin', 'kabid'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), P = CC.pohon(), mb = CC.mapBidang(), mw = CC.mapWilayah(), kabid = ctx.u.Peran === 'kabid', bid = CC.bidangSaya(ctx);
  var targetSt = kabid ? [CC.STATUS.DIAJUKAN] : [CC.STATUS.MENUNGGU];
  var semuaSt = p.semua ? [CC.STATUS.DIAJUKAN, CC.STATUS.MENUNGGU, CC.STATUS.OK, CC.STATUS.KEMBALI, CC.STATUS.KUNCI] : targetSt;
  var bukti = CC.semua('Data_Dukung', tahun), nB = {}; bukti.forEach(function (b) { nB[b.ID_Rujukan] = (nB[b.ID_Rujukan] || 0) + 1; });
  var ind = {}; CC.semua('Kamus_Indikator').forEach(function (i) { ind[i.ID] = i; });
  var real = CC.semua('Realisasi', tahun), item = [];
  real.forEach(function (r) {
    if (semuaSt.indexOf(r.Status_Validasi) < 0) return;
    var b = CC.bidangData(r, P); if (bid && b !== bid) return;
    var sub = r.ID_Subkegiatan ? P.map[r.ID_Subkegiatan] : null, i = ind[r.ID_Indikator];
    var prev = real.filter(function (x) { return x.ID_Subkegiatan === r.ID_Subkegiatan && x.ID_Indikator === r.ID_Indikator && CC.num(x.Bulan) < CC.num(r.Bulan); }).sort(function (a, c) { return CC.num(c.Bulan) - CC.num(a.Bulan); })[0];
    var kategori = sub ? (CC.adaNilai(r.Progres_Fisik_Persen) && r.Progres_Fisik_Persen !== '' ? 'Realisasi' : 'Keuangan') : 'IKU';
    item.push({ tabel: 'Realisasi', id: r.ID, kategori: kategori, judul: sub ? sub.Uraian : (i ? i.Nama_Indikator : r.ID_Indikator), kode: sub ? sub.Kode_Rekening : (i ? i.Jenis : ''),
      bidang: b, namaBidang: CC.namaBidang(b, mb), periode: CC.BULAN[CC.num(r.Bulan)] + ' ' + tahun, bulan: CC.num(r.Bulan), tw: CC.num(r.Triwulan), status: r.Status_Validasi,
      nilai: { output: r.Realisasi_Output, satuan: i ? i.Satuan : '', fisik: r.Progres_Fisik_Persen, keu: r.Realisasi_Keuangan_Rp, target: r.Target },
      sebelum: prev ? { output: prev.Realisasi_Output, fisik: prev.Progres_Fisik_Persen, bulan: CC.num(prev.Bulan) } : null,
      wilayah: CC.namaWilayah(r.Kode_Wilayah, mw), kendala: r.Catatan_Kendala, catatanVer: r.Catatan_Verifikator, oleh: r.Diinput_Oleh, waktu: r.Waktu_Input, bukti: nB[r.ID] || 0 });
  });
  CC.semua('SPM_Perumahan', tahun).forEach(function (r) {
    if (semuaSt.indexOf(r.Status_Validasi) < 0) return; if (bid && r.Bidang !== bid) return;
    item.push({ tabel: 'SPM_Perumahan', id: r.ID, kategori: 'SPM', judul: r.Jenis_Layanan, kode: 'SPM', bidang: r.Bidang, namaBidang: CC.namaBidang(r.Bidang, mb), periode: 'Tahun ' + tahun, bulan: 12, tw: 4,
      status: r.Status_Validasi, nilai: { sasaran: r.Jumlah_Sasaran, terlayani: r.Terlayani, satuan: r.Satuan, persen: r.Persen_Capaian }, sebelum: null,
      wilayah: CC.namaWilayah(r.Kode_Wilayah, mw), kendala: '', catatanVer: r.Catatan_Verifikator, oleh: r.Diinput_Oleh, waktu: r.Waktu, bukti: nB[r.ID] || 0 });
  });
  item.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
  return { tahun: tahun, item: item, mode: kabid ? 'kabid' : 'kasubag' };
} });
CC.aksi('verif.putuskan', { roles: ['superadmin', 'kabid'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), kep = p.keputusan, catatan = CC.bersih(p.catatan, 1000), kabid = ctx.u.Peran === 'kabid', P = CC.pohon(), bid = CC.bidangSaya(ctx);
  if (['setujui', 'kembalikan'].indexOf(kep) < 0) throw CC.galat('VALIDATION', 'Keputusan tidak valid.');
  if (kep === 'kembalikan' && !catatan) throw CC.galat('VALIDATION', 'Catatan wajib diisi saat mengembalikan data.', { catatan: 'Wajib diisi' });
  var n = 0, kembali = [], ok = [];
  (p.item || []).forEach(function (it) {
    var tbl = it.tabel === 'SPM_Perumahan' ? 'SPM_Perumahan' : 'Realisasi', r = CC.ambil(tbl, it.id, tahun); if (!r) return;
    if (bid && CC.bidangData(r, P) !== bid) return;
    var bolehDari = kabid ? [CC.STATUS.DIAJUKAN] : [CC.STATUS.MENUNGGU, CC.STATUS.DIAJUKAN, CC.STATUS.OK];
    if (bolehDari.indexOf(r.Status_Validasi) < 0) return;
    var patch;
    if (kep === 'kembalikan') patch = { Status_Validasi: CC.STATUS.KEMBALI, Catatan_Verifikator: catatan };
    else if (kabid) patch = { Status_Validasi: CC.STATUS.MENUNGGU };
    else { patch = { Status_Validasi: CC.STATUS.OK, Catatan_Verifikator: catatan }; if (tbl === 'Realisasi') { patch.Diverifikasi_Oleh = ctx.u.Email; patch.Waktu_Verifikasi = CC.iso(); } }
    var lama = CC.salin(r); CC.ubah(tbl, r.ID, patch, tahun);
    CC.audit(ctx, kep === 'kembalikan' ? 'Kembalikan' : 'Verifikasi', tbl, r.ID, { Status_Validasi: lama.Status_Validasi }, patch, tahun);
    lama.Status_Validasi = patch.Status_Validasi; (kep === 'kembalikan' ? kembali : ok).push(lama); n++;
  });
  /* notifikasi lewat antrean (tidak di jalur respons) */
  var mapU = {}; CC.semua('Pengguna').forEach(function (u) { mapU[u.Email] = u; });
  var judulDari = function (r) { if (r.Jenis_Layanan) return 'SPM ' + r.Jenis_Layanan; var s = P.map[r.ID_Subkegiatan]; if (s) return s.Uraian; var i = CC.ambil('Kamus_Indikator', r.ID_Indikator); return i ? i.Nama_Indikator : r.ID; };
  kembali.forEach(function (r) {
    var u = mapU[r.Diinput_Oleh]; if (!u) return;
    CC.antreNotif('DATA_DIKEMBALIKAN', [{ nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }], { judul: judulDari(r), periode: r.Bulan ? CC.BULAN[CC.num(r.Bulan)] + ' ' + tahun : tahun, catatan: catatan }, r.ID, tahun);
  });
  ok.forEach(function (r) {
    var u = mapU[r.Diinput_Oleh]; if (!u) return;
    if (kabid) return;
    CC.antreNotif('DATA_TERVERIFIKASI', [{ nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }], { judul: judulDari(r), periode: r.Bulan ? CC.BULAN[CC.num(r.Bulan)] + ' ' + tahun : tahun }, r.ID, tahun);
  });
  if (kabid && ok.length) CC.notifPengajuan(ctx, ok, CC.STATUS.MENUNGGU, tahun);
  return { jumlah: n };
} });

/* ---------------------------------------------------------------------
 * 15. AKSI: CATATAN ARAHAN PIMPINAN
 * ------------------------------------------------------------------- */
CC.aksi('catatan.simpan', { roles: ['pimpinan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), isi = CC.bersih(p.isi, 1500);
  if (!isi) throw CC.galat('VALIDATION', 'Isi catatan arahan.', { isi: 'Wajib diisi' });
  var d = { ID: CC.idBaru('Catatan_Pimpinan', 'CP-' + tahun + '-', 4, tahun), Rujukan: CC.bersih(p.rujukan, 60), Isi_Catatan: isi, Dari: ctx.u.Nama, Waktu: CC.iso(), Ditindaklanjuti: 'Belum' };
  CC.tambah('Catatan_Pimpinan', [d], tahun); CC.audit(ctx, 'Tambah', 'Catatan_Pimpinan', d.ID, null, d, tahun);
  return { id: d.ID };
} });
CC.aksi('catatan.tindak', { roles: ['superadmin', 'kabid', 'pimpinan'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), c = CC.ambil('Catatan_Pimpinan', p.id, tahun); if (!c) throw CC.galat('NOT_FOUND', 'Catatan tidak ditemukan.');
  CC.ubah('Catatan_Pimpinan', p.id, { Ditindaklanjuti: 'Ya' }, tahun); CC.audit(ctx, 'Ubah', 'Catatan_Pimpinan', p.id, { Ditindaklanjuti: c.Ditindaklanjuti }, { Ditindaklanjuti: 'Ya' }, tahun);
  return { ok: true };
} });

/* ---------------------------------------------------------------------
 * 16. LAPORAN (data murni; adaptor membuat Docs/PDF/DOCX)
 * ------------------------------------------------------------------- */
CC.JENIS_LAP = {
  LKIP: { nama: 'Laporan Kinerja Instansi Pemerintah (LKIP)', singkat: 'LKIP' },
  LPPD: { nama: 'Bahan Laporan Penyelenggaraan Pemerintahan Daerah (LPPD)', singkat: 'LPPD' },
  SPM: { nama: 'Laporan Penerapan SPM Urusan Perumahan Rakyat', singkat: 'SPM' },
  KARTU: { nama: 'Kartu Kendali Subkegiatan', singkat: 'Kartu Kendali' },
  LRA: { nama: 'Laporan Realisasi Anggaran per Program/Kegiatan/Subkegiatan', singkat: 'LRA' }
};
CC.dataLaporan = function (jenis, tahun, tw, bidang) {
  tahun = String(tahun || CC.tahunAktif()); tw = CC.num(tw) || 4;
  var sampai = tw * 3, m = CC.model({ tahun: tahun, sampai: sampai, bidang: bidang || '', hanyaVerif: true }), mw = CC.mapWilayah();
  var periode = tw === 4 ? 'Tahun ' + tahun : 'Triwulan ' + CC.ROMAWI[tw] + ' ' + tahun;
  var J = CC.JENIS_LAP[jenis]; if (!J) throw CC.galat('VALIDATION', 'Jenis laporan tidak dikenal.');
  var out = { jenis: jenis, judul: J.nama, periode: periode, tahun: tahun, tw: tw, bidang: bidang ? CC.namaBidang(bidang, m.mb) : 'Seluruh Bidang',
    dinas: CC.set('NAMA_DINAS'), pemda: CC.set('NAMA_PEMDA'), alamat: CC.set('ALAMAT_DINAS'), kepala: CC.set('KEPALA_DINAS'), nipKepala: CC.set('NIP_KEPALA'),
    tanggal: CC.tgl(), narasi: [], tabel: [] };
  var tPagu = 0, tKeu = 0, tFis = 0, n = 0; m.subs.forEach(function (s) { tPagu += s.pagu; tKeu += s.keuKum; if (s.pagu) { tFis += s.fisik; n++; } });
  var serapan = tPagu ? tKeu / tPagu * 100 : 0, fisik = n ? tFis / n : 0;
  var ikuRows = m.iku.filter(function (i) { return jenis === 'LKIP' ? i.jenis === 'IKU' : true; });
  if (jenis === 'LKIP' || jenis === 'LPPD') {
    var tercapai = ikuRows.filter(function (i) { return i.capaian !== null && i.capaian >= 100; }).length, terukur = ikuRows.filter(function (i) { return i.capaian !== null; }).length;
    var rata = terukur ? ikuRows.reduce(function (a, i) { return a + (i.capaian || 0); }, 0) / terukur : 0;
    out.narasi.push('Pada ' + periode + ', ' + out.dinas + ' mengukur ' + ikuRows.length + ' indikator ' + (jenis === 'LKIP' ? 'kinerja utama (IKU)' : 'kinerja urusan (IKU/IKD)') + '. Sebanyak ' + terukur + ' indikator telah memiliki data realisasi terverifikasi dengan rata-rata capaian ' + CC.persen(rata) + ', dan ' + tercapai + ' indikator mencapai atau melampaui target.');
    out.narasi.push('Realisasi anggaran mencapai ' + CC.rp(tKeu) + ' dari pagu ' + CC.rp(tPagu) + ' (' + CC.persen(serapan) + '), dengan rata-rata progres fisik subkegiatan ' + CC.persen(fisik) + '.' + (Math.abs(fisik - serapan) > CC.num(CC.set('EWS_DEVIASI', 15)) ? ' Terdapat deviasi fisik–keuangan yang perlu ditindaklanjuti.' : ''));
    var rendah = ikuRows.filter(function (i) { return i.capaian !== null && i.capaian < 75; });
    if (rendah.length) out.narasi.push('Indikator dengan capaian di bawah 75%: ' + rendah.map(function (i) { return i.nama + ' (' + CC.persen(i.capaian) + ')'; }).join('; ') + '. Perlu dirumuskan langkah perbaikan pada periode berikutnya.');
    out.tabel.push({ judul: 'Perbandingan Target dan Realisasi Indikator', kolom: ['No', 'Indikator', 'Jenis', 'Satuan', 'Target', 'Realisasi', 'Capaian'],
      baris: ikuRows.map(function (i, k) { return [k + 1, i.nama, i.jenis, i.satuan, i.target, i.realisasi === null ? '-' : i.realisasi, i.capaian === null ? '-' : CC.persen(i.capaian)]; }) });
  }
  if (jenis === 'LKIP' || jenis === 'LRA') {
    var P = m.pohon, prog = {};
    m.subs.forEach(function (s) {
      var keg = P.map[s.induk], pr = keg ? P.map[keg.ID_Induk] : null, k = pr ? pr.ID : '-';
      var o = prog[k] = prog[k] || { kode: pr ? pr.Kode_Rekening : '-', nama: pr ? pr.Uraian : 'Tanpa program', pagu: 0, keu: 0, kegiatan: {} };
      o.pagu += s.pagu; o.keu += s.keuKum;
      var kk = keg ? keg.ID : '-', ko = o.kegiatan[kk] = o.kegiatan[kk] || { kode: keg ? keg.Kode_Rekening : '-', nama: keg ? keg.Uraian : '-', pagu: 0, keu: 0, subs: [] };
      ko.pagu += s.pagu; ko.keu += s.keuKum; ko.subs.push(s);
    });
    var baris = [];
    Object.keys(prog).forEach(function (k) {
      var o = prog[k]; if (k === '-' && !o.pagu && !o.keu) return; baris.push([o.kode, 'PROGRAM: ' + o.nama, CC.rp(o.pagu), CC.rp(o.keu), CC.persen(o.pagu ? o.keu / o.pagu * 100 : 0), '']);
      if (jenis === 'LRA') Object.keys(o.kegiatan).forEach(function (kk) {
        var g = o.kegiatan[kk]; baris.push([g.kode, '  Kegiatan: ' + g.nama, CC.rp(g.pagu), CC.rp(g.keu), CC.persen(g.pagu ? g.keu / g.pagu * 100 : 0), '']);
        g.subs.forEach(function (s) { baris.push([s.kode, '    ' + s.uraian, CC.rp(s.pagu), CC.rp(s.keuKum), CC.persen(s.serapan), CC.persen(s.fisik)]); });
      });
    });
    baris.push(['', 'JUMLAH', CC.rp(tPagu), CC.rp(tKeu), CC.persen(serapan), CC.persen(fisik)]);
    out.tabel.push({ judul: jenis === 'LRA' ? 'Realisasi Anggaran' : 'Realisasi Anggaran per Program', kolom: ['Kode', 'Uraian', 'Pagu', 'Realisasi', 'Serapan', 'Fisik'], baris: baris });
    if (jenis === 'LRA') out.narasi.push('Total pagu setelah perubahan ' + CC.rp(tPagu) + ', realisasi ' + CC.rp(tKeu) + ' (' + CC.persen(serapan) + '). Data yang ditampilkan hanya realisasi berstatus Terverifikasi.');
  }
  if (jenis === 'SPM') {
    var spm = CC.semua('SPM_Perumahan', tahun).filter(function (r) { return r.Status_Validasi === CC.STATUS.OK || r.Status_Validasi === CC.STATUS.KUNCI; });
    CC.JENIS_SPM.forEach(function (j, idx) {
      var rows = spm.filter(function (r) { return r.Jenis_Layanan === j; }), s = 0, t = 0;
      rows.forEach(function (r) { s += CC.num(r.Jumlah_Sasaran); t += CC.num(r.Terlayani); });
      out.narasi.push('Layanan ' + (idx + 1) + ' — ' + j + ': ' + t + ' dari ' + s + ' ' + (idx === 0 ? 'KK' : 'unit') + ' terlayani (' + CC.persen(s ? t / s * 100 : 0) + ').');
      out.tabel.push({ judul: 'Jenis Layanan ' + (idx + 1) + ': ' + j, kolom: ['No', 'Distrik', 'Kampung', 'Sasaran', 'Terlayani', 'Capaian'],
        baris: rows.map(function (r, k) { var w = mw[r.Kode_Wilayah] || mw[CC.distrikDari(r.Kode_Wilayah)] || {}; return [k + 1, w.Distrik || '-', w.Kampung || '-', r.Jumlah_Sasaran + ' ' + r.Satuan, r.Terlayani + ' ' + r.Satuan, CC.persen(r.Persen_Capaian)]; })
          .concat([['', 'JUMLAH', '', s, t, CC.persen(s ? t / s * 100 : 0)]]) });
    });
  }
  if (jenis === 'KARTU') {
    m.subs.forEach(function (s) {
      var baris = []; for (var b = 1; b <= sampai; b++) { var r = s.bulan[b]; baris.push([CC.BULAN[b], r ? CC.rp(r.Realisasi_Keuangan_Rp) : '-', r && CC.adaNilai(r.Progres_Fisik_Persen) && r.Progres_Fisik_Persen !== '' ? r.Progres_Fisik_Persen + '%' : '-', r ? (r.Realisasi_Output || '-') : '-', r ? (r.Catatan_Kendala || '') : '']); }
      out.tabel.push({ judul: s.kode + ' — ' + s.uraian + ' | Pagu ' + CC.rp(s.pagu) + ' | Serapan ' + CC.persen(s.serapan) + ' | Fisik ' + CC.persen(s.fisik) + ' | Target ' + s.target + ' ' + s.satuan,
        kolom: ['Bulan', 'Realisasi Keuangan', 'Fisik (kum.)', 'Output (kum.)', 'Kendala'], baris: baris });
    });
    out.narasi.push('Kartu kendali memuat ' + m.subs.length + ' subkegiatan untuk bahan rapat evaluasi pimpinan ' + periode + '.');
  }
  return out;
};
CC.aksi('lap.data', { roles: ['superadmin', 'pimpinan', 'kabid', 'evaluator'], fn: function (ctx, p) {
  var bid = CC.bidangSaya(ctx) || p.bidang || ''; return CC.dataLaporan(p.jenis, p.tahun, p.tw, bid);
} });
CC.aksi('lap.ringkas', { roles: ['superadmin', 'pimpinan', 'kabid', 'evaluator'], fn: function (ctx, p) {
  /* grafik pusat laporan: tren serapan vs fisik per triwulan + capaian IKU per bidang + capaian SPM per distrik */
  var tahun = String(p.tahun || CC.tahunAktif()), tren = [], bid = CC.bidangSaya(ctx) || p.bidang || '';
  for (var q = 1; q <= 4; q++) {
    var m = CC.model({ tahun: tahun, sampai: q * 3, bidang: bid }), tp = 0, tk = 0, tf = 0, n = 0;
    m.subs.forEach(function (s) { tp += s.pagu; tk += s.keuKum; if (s.pagu) { tf += s.fisik; n++; } });
    tren.push({ label: 'TW ' + CC.ROMAWI[q], keu: tp ? CC.bulat(tk / tp * 100) : 0, fisik: n ? CC.bulat(tf / n) : 0, ada: q * 3 <= Math.max(3, CC.bulanBerjalan(tahun) + 2) });
  }
  var m4 = CC.model({ tahun: tahun, sampai: 12, bidang: bid }), perB = {};
  m4.iku.forEach(function (i) { if (i.capaian === null) return; var o = perB[i.bidang || '-'] = perB[i.bidang || '-'] || { s: 0, n: 0 }; o.s += Math.min(150, i.capaian); o.n++; });
  var ikuBid = Object.keys(perB).map(function (k) { return { nama: CC.namaBidang(k, m4.mb), nilai: perB[k].s / perB[k].n }; });
  var arsip = CC.semua('Laporan_Terbit', tahun).filter(function (l) { return !bid || !l.Bidang || l.Bidang === bid; }).map(function (l) {
    return { id: l.ID, jenis: l.Jenis, judul: l.Judul, periode: l.Periode, bidang: l.Bidang ? CC.namaBidang(l.Bidang, m4.mb) : 'Semua', pdf: l.URL_PDF, docx: l.URL_DOCX, status: l.Status, oleh: l.Dibuat_Oleh, waktu: l.Waktu };
  }).reverse();
  return { tahun: tahun, tren: tren, ikuBidang: ikuBid, arsip: arsip, jenis: Object.keys(CC.JENIS_LAP).map(function (k) { return { kode: k, nama: CC.JENIS_LAP[k].nama, singkat: CC.JENIS_LAP[k].singkat }; }) };
} });
CC.aksi('lap.tabel', { roles: ['superadmin', 'pimpinan', 'kabid', 'evaluator'], fn: function (ctx, p) {
  /* tabel data dengan filter untuk Unduh Excel/PDF (F-65) */
  var tahun = String(p.tahun || CC.tahunAktif()), bid = CC.bidangSaya(ctx) || p.bidang || '', tw = CC.num(p.tw);
  var m = CC.model({ tahun: tahun, sampai: tw ? tw * 3 : 12, bidang: bid, distrik: p.distrik || '' }), mw = CC.mapWilayah(), rows = [];
  m.subs.forEach(function (s) {
    Object.keys(s.bulan).forEach(function (b) {
      var r = s.bulan[b]; b = CC.num(b); if (tw && CC.tw(b) !== tw) return; if (p.status && r.Status_Validasi !== p.status) return;
      rows.push({ id: r.ID, kode: s.kode, uraian: s.uraian, bidang: s.namaBidang, distrik: CC.namaWilayah(r.Kode_Wilayah || s.wilayah, mw), bulan: CC.BULAN[b], b: b, tw: CC.tw(b),
        output: r.Realisasi_Output, satuan: s.satuan, fisik: r.Progres_Fisik_Persen, keu: CC.num(r.Realisasi_Keuangan_Rp), pagu: s.pagu, status: r.Status_Validasi });
    });
  });
  rows.sort(function (a, b) { return String(a.kode).localeCompare(String(b.kode), 'id', { numeric: true }) || a.b - b.b; });
  return { tahun: tahun, rows: rows };
} });
CC.aksi('lap.buat', { roles: ['superadmin'], mandiri: true, fn: function (ctx, p) {
  /* mandiri: dokumen dibuat DI LUAR kunci (lambat), baru dicatat di dalam kunci pendek */
  var tahun = String(p.tahun || CC.tahunAktif()), data = CC.dataLaporan(p.jenis, tahun, p.tw, p.bidang || '');
  var hasil = CC.env.buatLaporan(data, { templat: CC.set('TEMPLAT_' + p.jenis), logo: CC.set('LOGO_FILE_ID'), format: p.format || 'keduanya' });
  return CC.env.kunci(function () {
    var d = { ID: CC.idBaru('Laporan_Terbit', 'LAP-' + p.jenis + '-' + tahun + '-', 3, tahun), Jenis: p.jenis, Judul: data.judul, Tahun: tahun, Periode: data.periode, Bidang: p.bidang || '',
      URL_PDF: hasil.urlPdf || '', URL_DOCX: hasil.urlDocx || '', ID_Doc: hasil.idDoc || '', Status: 'Draf', Dibuat_Oleh: ctx.u.Nama, Waktu: CC.iso() };
    CC.tambah('Laporan_Terbit', [d], tahun); CC.audit(ctx, 'Tambah', 'Laporan_Terbit', d.ID, null, d, tahun);
    return { id: d.ID, pdf: d.URL_PDF, docx: d.URL_DOCX, doc: hasil.urlDoc || '', html: !!hasil.html };
  });
} });
CC.aksi('lap.status', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), l = CC.ambil('Laporan_Terbit', p.id, tahun); if (!l) throw CC.galat('NOT_FOUND', 'Laporan tidak ditemukan.');
  var st = p.status === 'Terbit' ? 'Terbit' : 'Draf'; CC.ubah('Laporan_Terbit', p.id, { Status: st }, tahun); CC.audit(ctx, 'Ubah', 'Laporan_Terbit', p.id, { Status: l.Status }, { Status: st }, tahun);
  return { status: st };
} });

/* ---------------------------------------------------------------------
 * 17. KALENDER KINERJA
 * ------------------------------------------------------------------- */
CC.kelengkapan = function (agenda, tahun, P, bidList) {
  /* % kelengkapan per bidang untuk tenggat realisasi: subkegiatan bidang yang sudah input bulan terkait */
  var t = CC.keTanggal(agenda.Tenggat), real = CC.semua('Realisasi', tahun), out = {};
  var bulan = t ? (t.getMonth() === 0 ? 12 : t.getMonth()) : 0; /* tenggat bulan berikutnya → data bulan sebelumnya */
  if (/Triwulan/.test(agenda.Jenis_Laporan)) bulan = Math.max(3, CC.tw(bulan || 3) * 3);
  var subs = P.nodes.filter(function (n) { return n.Level === 'Subkegiatan'; });
  bidList.forEach(function (b) {
    if (agenda.Bidang && agenda.Bidang !== b.Kode) return;
    var milik = subs.filter(function (s) { return P.bidangOf(s.ID) === b.Kode; }); if (!milik.length) return;
    var isi = milik.filter(function (s) { return real.some(function (r) { return r.ID_Subkegiatan === s.ID && CC.num(r.Bulan) === bulan && r.Status_Validasi !== CC.STATUS.DRAF; }); }).length;
    out[b.Kode] = { nama: b.Nama, persen: CC.bulat(isi / milik.length * 100, 0), isi: isi, total: milik.length };
  });
  return out;
};
CC.aksi('kal.list', { fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), P = CC.pohon(), bl = CC.semua('Bidang'), now = CC.env.now(), bid = CC.bidangSaya(ctx);
  var item = CC.semua('Kalender_Kinerja', tahun).map(function (k) {
    var t = CC.keTanggal(k.Tenggat), sisa = t ? Math.ceil((t - now) / 864e5) : null;
    var kel = /Realisasi/.test(k.Jenis_Laporan) ? CC.kelengkapan(k, tahun, P, bl) : null, rata = null;
    if (kel) { var ks = Object.keys(kel); rata = ks.length ? ks.reduce(function (a, x) { return a + kel[x].persen; }, 0) / ks.length : null; }
    else if (CC.adaNilai(k.Persen_Kelengkapan) && k.Persen_Kelengkapan !== '') rata = CC.num(k.Persen_Kelengkapan);
    var st = rata !== null && rata >= 100 ? 'Lengkap' : (sisa !== null && sisa < 0 ? 'Terlambat' : (sisa !== null && sisa <= 3 ? 'Mendekati' : (rata ? 'Sebagian' : 'Belum')));
    return { id: k.ID, agenda: k.Agenda, jenis: k.Jenis_Laporan, tenggat: CC.tgl(t || now), bidang: k.Bidang, keterangan: k.Keterangan, sisa: sisa, persen: rata, status: st, perBidang: kel };
  }).filter(function (k) { return !bid || !k.bidang || k.bidang === bid; }).sort(function (a, b) { return a.tenggat.localeCompare(b.tenggat); });
  /* kelengkapan per bidang untuk tenggat realisasi terdekat */
  var dekat = item.filter(function (k) { return k.perBidang && k.sisa !== null && k.sisa >= -7; })[0];
  return { tahun: tahun, item: item, kelengkapan: dekat ? { agenda: dekat.agenda, perBidang: dekat.perBidang } : null };
} });
CC.aksi('kal.simpan', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), f = {};
  if (!CC.bersih(p.agenda)) f.agenda = 'Wajib diisi'; if (!CC.keTanggal(p.tenggat)) f.tenggat = 'Tanggal tidak valid';
  if (CC.JENIS_LAPORAN_KAL.indexOf(p.jenis) < 0) f.jenis = 'Pilih jenis';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian agenda.', f);
  var d = { Agenda: CC.bersih(p.agenda, 200), Jenis_Laporan: p.jenis, Tenggat: CC.tgl(CC.keTanggal(p.tenggat)), Bidang: CC.bersih(p.bidang), Keterangan: CC.bersih(p.keterangan, 500),
    Status_Kelengkapan: CC.bersih(p.status) || 'Belum', Persen_Kelengkapan: CC.adaNilai(p.persen) ? p.persen : '' };
  if (p.id) { var lama = CC.salin(CC.ambil('Kalender_Kinerja', p.id, tahun) || {}); CC.ubah('Kalender_Kinerja', p.id, d, tahun); CC.audit(ctx, 'Ubah', 'Kalender_Kinerja', p.id, lama, d, tahun); return { id: p.id }; }
  d.ID = CC.idBaru('Kalender_Kinerja', 'KAL-' + tahun + '-', 3, tahun); CC.tambah('Kalender_Kinerja', [d], tahun); CC.audit(ctx, 'Tambah', 'Kalender_Kinerja', d.ID, null, d, tahun);
  return { id: d.ID };
} });
CC.aksi('kal.hapus', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), k = CC.ambil('Kalender_Kinerja', p.id, tahun); if (!k) throw CC.galat('NOT_FOUND', 'Agenda tidak ditemukan.');
  var lama = CC.salin(k); CC.hapusBaris('Kalender_Kinerja', p.id, tahun); CC.audit(ctx, 'Hapus', 'Kalender_Kinerja', p.id, lama, null, tahun); return { dihapus: true };
} });
/* Pengingat tenggat: dipakai pemicu harian (H-7, H-3) dan tombol "Kirim Pengingat" */
CC.kirimPengingat = function (tahun, paksaId) {
  var P = CC.pohon(), bl = CC.semua('Bidang'), now = CC.env.now(), pengguna = CC.semua('Pengguna').filter(function (u) { return u.Aktif === 'Ya'; }), n = 0;
  CC.semua('Kalender_Kinerja', tahun).forEach(function (k) {
    var t = CC.keTanggal(k.Tenggat); if (!t) return; var sisa = Math.ceil((t - now) / 864e5);
    if (paksaId ? k.ID !== paksaId : [7, 3].indexOf(sisa) < 0) return;
    var kel = CC.kelengkapan(k, tahun, P, bl);
    Object.keys(kel).forEach(function (b) {
      if (kel[b].persen >= 100) return;
      var tuj = pengguna.filter(function (u) { return u.Bidang === b && (u.Peran === 'kabid' || u.Peran === 'operator'); });
      if (!tuj.length) return;
      n += CC.antreNotif('PENGINGAT_TENGGAT', tuj.map(function (u) { return { nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }; }),
        { agenda: k.Agenda, tenggat: k.Tenggat, sisa: Math.max(0, sisa), bidang: kel[b].nama, persen: kel[b].persen }, k.ID, tahun);
    });
  });
  return n;
};
CC.aksi('kal.ingatkan', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), n = CC.kirimPengingat(tahun, p.id || null);
  CC.audit(ctx, 'Tambah', 'AntrianNotif', p.id || 'PENGINGAT', null, { pesan: n });
  return { antre: n };
} });

/* ---------------------------------------------------------------------
 * 18. KAMUS INDIKATOR & REGULASI
 * ------------------------------------------------------------------- */
CC.aksi('kamus.list', { fn: function (ctx, p) {
  var P = CC.pohon(), mb = CC.mapBidang(), k = CC.indeksRenstra(p.tahun || CC.tahunAktif());
  return {
    indikator: CC.semua('Kamus_Indikator').map(function (i) { var n = P.map[i.ID_Pohon]; return { id: i.ID, nama: i.Nama_Indikator, jenis: i.Jenis, satuan: i.Satuan, rumus: i.Rumus, definisi: i.Definisi_Operasional, polaritas: i.Polaritas, sumber: i.Sumber_Data, t: [i.Target_T1, i.Target_T2, i.Target_T3, i.Target_T4, i.Target_T5], targetTahun: i['Target_T' + k], simpul: n ? n.Kode_Rekening + ' ' + n.Uraian : '-', level: n ? n.Level : '', bidang: n ? CC.namaBidang(P.bidangOf(n.ID), mb) : '' }; }),
    regulasi: CC.semua('Regulasi').map(function (r) { return { id: r.ID, judul: r.Judul, nomor: r.Nomor, tahun: r.Tahun, kategori: r.Kategori, url: r.URL_Drive }; }).sort(function (a, b) { return CC.num(b.tahun) - CC.num(a.tahun); }),
    renstra: CC.set('RENSTRA_AWAL') + '–' + CC.set('RENSTRA_AKHIR')
  };
} });
CC.aksi('kamus.simpanReg', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var f = {}; if (!CC.bersih(p.judul)) f.judul = 'Wajib diisi';
  var url = CC.bersih(p.url, 500); if (url && !/^https:\/\//.test(url)) f.url = 'Harus diawali https://';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian regulasi.', f);
  var d = { Judul: CC.bersih(p.judul, 300), Nomor: CC.bersih(p.nomor, 80), Tahun: CC.bersih(p.tahun, 4), Kategori: CC.bersih(p.kategori) || 'Lainnya', URL_Drive: url };
  if (p.id) { var lama = CC.salin(CC.ambil('Regulasi', p.id) || {}); CC.ubah('Regulasi', p.id, d); CC.audit(ctx, 'Ubah', 'Regulasi', p.id, lama, d); return { id: p.id }; }
  d.ID = CC.idBaru('Regulasi', 'REG-', 3); CC.tambah('Regulasi', [d]); CC.audit(ctx, 'Tambah', 'Regulasi', d.ID, null, d); return { id: d.ID };
} });
CC.aksi('kamus.hapusReg', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var r = CC.ambil('Regulasi', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Regulasi tidak ditemukan.');
  var lama = CC.salin(r); CC.hapusBaris('Regulasi', p.id); CC.audit(ctx, 'Hapus', 'Regulasi', p.id, lama, null); return { dihapus: true };
} });
CC.aksi('kamus.unggahReg', { roles: ['superadmin'], mandiri: true, fn: function (ctx, p) {
  if (!p.base64) throw CC.galat('VALIDATION', 'Pilih berkas.');
  var s = CC.env.simpanBerkas({ folder: ['__REGULASI__'], nama: CC.bersih(p.nama, 120) || 'regulasi.pdf', mime: p.mime || 'application/pdf', base64: p.base64 });
  return { url: s.url, fileId: s.fileId };
} });

/* ---------------------------------------------------------------------
 * 19. PENGATURAN, PENGGUNA, WILAYAH, KUNCI PERIODE, AMBANG, AUDIT
 * ------------------------------------------------------------------- */
CC.aksi('set.data', { roles: ['superadmin'], fn: function () {
  var semua = {}; Object.keys(CC.PENGATURAN_BAWAAN).forEach(function (k) { semua[k] = CC.set(k); });
  return {
    pengguna: CC.semua('Pengguna').map(CC.publikUser),
    wilayah: CC.semua('Master_Wilayah').map(function (w) { return { kode: w.Kode, distrik: w.Distrik, kampung: w.Kampung }; }),
    bidang: CC.semua('Bidang').map(function (b) { return { kode: b.Kode, nama: b.Nama, singkat: b.Singkat }; }),
    pengaturan: semua, kunci: CC.json(CC.set('KUNCI_PERIODE', '[]'), []),
    rahasia: CC.env.statusRahasia(), sistem: CC.env.statusSistem(),
    notifEvents: Object.keys(CC.NOTIF_EVENTS).map(function (k) { var e = CC.NOTIF_EVENTS[k], mx = CC.json(CC.set('NOTIF_MATRIKS', '{}'), {})[k] || {}; return { kode: k, label: e.label, wa: mx.wa !== undefined ? mx.wa : e.wa, email: mx.email !== undefined ? mx.email : e.email }; })
  };
} });
CC.aksi('set.simpanUser', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var email = CC.bersih(p.email).toLowerCase(), f = {};
  if (!CC.emailOk(email)) f.email = 'Email tidak valid';
  if (!CC.bersih(p.nama)) f.nama = 'Wajib diisi';
  if (!CC.PERAN[p.peran]) f.peran = 'Pilih peran';
  if (['kabid', 'operator'].indexOf(p.peran) > -1 && !p.bidang) f.bidang = 'Kabid/Operator wajib memiliki bidang';
  if (p.wa && !CC.hpOk(p.wa)) f.wa = 'Nomor WA tidak valid (contoh 0812xxxx)';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian pengguna.', f);
  var ada = CC.ambil('Pengguna', email);
  var d = { Nama: CC.bersih(p.nama, 120), NIP: CC.bersih(p.nip, 30), Jabatan: CC.bersih(p.jabatan, 120), Bidang: CC.bersih(p.bidang) || 'SEMUA', Peran: p.peran, Aktif: p.aktif === false ? 'Tidak' : 'Ya', No_WA: CC.hp08(p.wa), Opt_Out_WA: p.optOut ? 'YA' : '' };
  if (ada && p.baru) throw CC.galat('VALIDATION', 'Email sudah terdaftar.', { email: 'Sudah terdaftar' });
  if (ada) {
    if (email === ctx.u.Email && (d.Peran !== 'superadmin' || d.Aktif !== 'Ya')) throw CC.galat('VALIDATION', 'Anda tidak dapat menurunkan peran/menonaktifkan akun sendiri.');
    var lama = CC.salin(ada); CC.ubah('Pengguna', email, d); CC.audit(ctx, 'Ubah', 'Pengguna', email, lama, d);
    if (lama.Peran !== d.Peran || d.Aktif !== 'Ya' || lama.Bidang !== d.Bidang) CC.env.cabutSesi(email);
    return { email: email };
  }
  var pin = CC.pinBaru(), salt = CC.env.uuid();
  d.Email = email; d.Salt = salt; d.Hash_PIN = CC.hashPin(pin, salt); d.Login_Terakhir = ''; d.Gagal_Login = 0; d.Kunci_Sampai = ''; d.Status_WA = '';
  CC.tambah('Pengguna', [d]); CC.audit(ctx, 'Tambah', 'Pengguna', email, null, d);
  return { email: email, pin: pin };
} });
CC.aksi('set.resetPin', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var u = CC.ambil('Pengguna', p.email); if (!u) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
  var pin = CC.pinBaru(), salt = CC.env.uuid();
  CC.ubah('Pengguna', p.email, { Salt: salt, Hash_PIN: CC.hashPin(pin, salt), Gagal_Login: 0, Kunci_Sampai: '' });
  CC.env.cabutSesi(p.email); CC.audit(ctx, 'Ubah', 'Pengguna', p.email, null, { aksi: 'reset PIN' });
  return { pin: pin };
} });
CC.aksi('set.simpanWilayah', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var kode = CC.bersih(p.kode).toUpperCase(), f = {};
  if (!/^D\d{2}(\.\d{2,3})?$/.test(kode)) f.kode = 'Format: D01 (distrik) atau D01.01 (kampung)';
  if (!CC.bersih(p.distrik)) f.distrik = 'Wajib diisi';
  if (kode.indexOf('.') > 0 && !CC.bersih(p.kampung)) f.kampung = 'Isi nama kampung';
  if (kode.indexOf('.') > 0 && !CC.ambil('Master_Wilayah', CC.distrikDari(kode))) f.kode = 'Distrik ' + CC.distrikDari(kode) + ' belum ada';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian wilayah.', f);
  var d = { Distrik: CC.bersih(p.distrik, 80), Kampung: kode.indexOf('.') > 0 ? CC.bersih(p.kampung, 80) : '' };
  var ada = CC.ambil('Master_Wilayah', kode);
  if (ada) { var lama = CC.salin(ada); CC.ubah('Master_Wilayah', kode, d); CC.audit(ctx, 'Ubah', 'Master_Wilayah', kode, lama, d); }
  else { d.Kode = kode; CC.tambah('Master_Wilayah', [d]); CC.audit(ctx, 'Tambah', 'Master_Wilayah', kode, null, d); }
  return { kode: kode };
} });
CC.aksi('set.hapusWilayah', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var w = CC.ambil('Master_Wilayah', p.kode); if (!w) throw CC.galat('NOT_FOUND', 'Wilayah tidak ditemukan.');
  if (!w.Kampung && CC.semua('Master_Wilayah').some(function (x) { return x.Kampung && CC.distrikDari(x.Kode) === p.kode; })) throw CC.galat('VALIDATION', 'Distrik masih memiliki kampung.');
  var lama = CC.salin(w); CC.hapusBaris('Master_Wilayah', p.kode); CC.audit(ctx, 'Hapus', 'Master_Wilayah', p.kode, lama, null); return { dihapus: true };
} });
CC.aksi('set.simpanBidang', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var kode = CC.bersih(p.kode).toUpperCase(); if (!/^[A-Z]{2,6}$/.test(kode) || !CC.bersih(p.nama)) throw CC.galat('VALIDATION', 'Kode 2–6 huruf dan nama wajib diisi.', { kode: 'Contoh: PRM' });
  var d = { Nama: CC.bersih(p.nama, 120), Singkat: CC.bersih(p.singkat, 40) || CC.bersih(p.nama, 40) }, ada = CC.ambil('Bidang', kode);
  if (ada) { CC.ubah('Bidang', kode, d); CC.audit(ctx, 'Ubah', 'Bidang', kode, CC.salin(ada), d); } else { d.Kode = kode; CC.tambah('Bidang', [d]); CC.audit(ctx, 'Tambah', 'Bidang', kode, null, d); }
  return { kode: kode };
} });
CC.aksi('set.kunciPeriode', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  /* periode: '2027-03' (bulan) | '2027-TW1' | '2027-TAHUN'; kunci true/false */
  var per = CC.bersih(p.periode); if (!/^\d{4}-(\d{2}|TW[1-4]|TAHUN)$/.test(per)) throw CC.galat('VALIDATION', 'Periode tidak valid.');
  var tahun = per.slice(0, 4), daftar = CC.json(CC.set('KUNCI_PERIODE', '[]'), []), idx = daftar.indexOf(per), n = 0;
  if (p.kunci && idx < 0) daftar.push(per); if (!p.kunci && idx > -1) daftar.splice(idx, 1);
  CC.setSimpan('KUNCI_PERIODE', JSON.stringify(daftar.sort()));
  var cocok = function (b) { b = CC.num(b); return per.indexOf('TAHUN') > 0 || (per.indexOf('TW') > 0 ? CC.tw(b) === CC.num(per.slice(-1)) : b === CC.num(per.slice(5))); };
  CC.semua('Realisasi', tahun).forEach(function (r) {
    if (!cocok(r.Bulan)) return;
    if (p.kunci && r.Status_Validasi === CC.STATUS.OK) { CC.ubah('Realisasi', r.ID, { Status_Validasi: CC.STATUS.KUNCI }, tahun); n++; }
    if (!p.kunci && r.Status_Validasi === CC.STATUS.KUNCI) { CC.ubah('Realisasi', r.ID, { Status_Validasi: CC.STATUS.OK }, tahun); n++; }
  });
  if (per.indexOf('TAHUN') > 0) CC.semua('SPM_Perumahan', tahun).forEach(function (r) {
    if (p.kunci && r.Status_Validasi === CC.STATUS.OK) { CC.ubah('SPM_Perumahan', r.ID, { Status_Validasi: CC.STATUS.KUNCI }, tahun); n++; }
    if (!p.kunci && r.Status_Validasi === CC.STATUS.KUNCI) { CC.ubah('SPM_Perumahan', r.ID, { Status_Validasi: CC.STATUS.OK }, tahun); n++; }
  });
  CC.audit(ctx, 'Kunci', 'Pengaturan', per, null, { kunci: !!p.kunci, baris: n }, tahun);
  return { daftar: daftar, baris: n };
} });
CC.KUNCI_PENGATURAN_BOLEH = Object.keys(CC.PENGATURAN_BAWAAN).filter(function (k) { return k !== 'KUNCI_PERIODE'; });
CC.aksi('set.simpanPengaturan', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var data = p.data || {}, ubah = {};
  Object.keys(data).forEach(function (k) {
    if (CC.KUNCI_PENGATURAN_BOLEH.indexOf(k) < 0) return;
    var v = String(data[k] === undefined || data[k] === null ? '' : data[k]).slice(0, 4000);
    if (/^EWS_/.test(k) && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > 100)) throw CC.galat('VALIDATION', 'Ambang ' + k + ' harus 0–100.', (function () { var o = {}; o[k] = '0–100'; return o; })());
    if (k === 'TAHUN_AKTIF' && !/^\d{4}$/.test(v)) throw CC.galat('VALIDATION', 'Tahun aktif tidak valid.', { TAHUN_AKTIF: 'Format 4 digit' });
    if (String(CC.set(k)) !== v) { ubah[k] = v; CC.setSimpan(k, v); }
  });
  if (Object.keys(ubah).length) CC.audit(ctx, 'Ubah', 'Pengaturan', Object.keys(ubah).join(','), null, ubah);
  return { diubah: Object.keys(ubah) };
} });
CC.aksi('set.simpanRahasia', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var hasil = CC.env.simpanRahasia(p.data || {});
  CC.audit(ctx, 'Ubah', 'ScriptProperties', Object.keys(p.data || {}).join(','), null, { kunci: hasil });
  return { diubah: hasil, rahasia: CC.env.statusRahasia() };
} });
CC.aksi('set.tahunBaru', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var t = CC.bersih(p.tahun); if (!/^\d{4}$/.test(t)) throw CC.galat('VALIDATION', 'Tahun tidak valid.');
  var r = CC.env.siapkanTahun(t); CC.audit(ctx, 'Tambah', 'Sistem', 'DB_' + t, null, r); return r;
} });
CC.aksi('audit.list', { roles: ['superadmin', 'pimpinan'], fn: function (ctx, p) {
  var tahun = String(p.tahun || CC.tahunAktif()), dari = CC.bersih(p.dari), sampai = CC.bersih(p.sampai), q = CC.bersih(p.q).toLowerCase();
  var rows = CC.semua('Audit_Log', tahun).filter(function (r) {
    if (p.email && r.Email !== p.email) return false; if (p.tabel && r.Tabel !== p.tabel) return false; if (p.aksi && r.Aksi !== p.aksi) return false;
    var w = String(r.Waktu).slice(0, 10); if (dari && w < dari) return false; if (sampai && w > sampai) return false;
    if (q && (r.ID_Data + ' ' + r.Nilai_Baru + ' ' + r.Nilai_Lama).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  var total = rows.length;
  rows = rows.slice(-Math.min(500, CC.num(p.batas) || 300)).reverse();
  var tabel = {}; CC.semua('Audit_Log', tahun).forEach(function (r) { tabel[r.Tabel] = 1; });
  return { total: total, rows: rows.map(function (r) { return { waktu: r.Waktu, email: r.Email, peran: r.Peran, aksi: r.Aksi, tabel: r.Tabel, id: r.ID_Data, lama: r.Nilai_Lama, baru: r.Nilai_Baru }; }), tabel: Object.keys(tabel).sort() };
} });

/* ---------------------------------------------------------------------
 * 20. NOTIFIKASI (antrean) — pengiriman dilakukan adaptor/pemicu
 * ------------------------------------------------------------------- */
CC.matriksNotif = function () {
  var mx = CC.json(CC.set('NOTIF_MATRIKS', '{}'), {}), out = {};
  Object.keys(CC.NOTIF_EVENTS).forEach(function (k) { var e = CC.NOTIF_EVENTS[k], o = mx[k] || {}; out[k] = { wa: o.wa !== undefined ? !!o.wa : e.wa, email: o.email !== undefined ? !!o.email : e.email, subjek: e.subjek, pesan: e.pesan }; });
  return out;
};
CC.antreNotif = function (event, penerima, vars, refId, tahun) {
  var waOn = CC.set('NOTIF_WA_AKTIF') === 'on' && CC.env.adaRahasia('FONNTE_TOKEN'), emOn = CC.set('NOTIF_EMAIL_AKTIF') === 'on';
  var m = CC.matriksNotif()[event]; if (!m || (!waOn && !emOn)) return 0;
  var dasar = { dinas: CC.set('SINGKATAN_DINAS'), link: CC.set('APP_URL') || '(alamat aplikasi)', tanggal: CC.tgl() }, rows = [], now = CC.iso();
  (penerima || []).forEach(function (pn, i) {
    var v = {}; Object.keys(dasar).forEach(function (k) { v[k] = dasar[k]; }); v.nama = pn.nama || 'Bapak/Ibu'; Object.keys(vars || {}).forEach(function (k) { v[k] = vars[k]; });
    if (waOn && m.wa && CC.hpOk(pn.hp) && (event !== 'BLAST' || String(pn.optOut) !== 'YA'))
      rows.push({ Kanal: 'WA', Tujuan: CC.hp62(pn.hp), Nama_Penerima: pn.nama || '', Subjek: '', Pesan: CC.isiTemplate(m.pesan, v), Event: event, Ref_ID: refId || '', Blast_ID: (vars && vars.blastId) || '', Status: 'Antri', Percobaan: 0, Respon: '', Dibuat: now, Dikirim: '' });
    if (emOn && m.email && CC.emailOk(pn.email))
      rows.push({ Kanal: 'EMAIL', Tujuan: String(pn.email).trim(), Nama_Penerima: pn.nama || '', Subjek: CC.isiTemplate(m.subjek, v), Pesan: CC.isiTemplate(m.pesan, v), Event: event, Ref_ID: refId || '', Blast_ID: '', Status: 'Antri', Percobaan: 0, Respon: '', Dibuat: now, Dikirim: '' });
  });
  if (!rows.length) return 0;
  var awal = CC.num(CC.idBaru('AntrianNotif', 'ANT-', 6).slice(4));
  rows.forEach(function (r, i) { r.ID = 'ANT-' + CC.pad(awal + i, 6); });
  CC.tambah('AntrianNotif', rows); CC.env.antreanBaru(rows.length);
  return rows.length;
};
CC.aksi('notif.data', { roles: ['superadmin'], fn: function () {
  var rows = CC.semua('AntrianNotif'), ring = { Antri: 0, Terkirim: 0, Gagal: 0, Batal: 0 };
  rows.forEach(function (r) { ring[r.Status] = (ring[r.Status] || 0) + 1; });
  return { ringkas: ring, terakhir: rows.slice(-60).reverse().map(function (r) { return { id: r.ID, kanal: r.Kanal, tujuan: r.Kanal === 'WA' ? String(r.Tujuan).slice(0, 5) + '•••' + String(r.Tujuan).slice(-3) : r.Tujuan, nama: r.Nama_Penerima, event: r.Event, status: r.Status, respon: String(r.Respon || '').slice(0, 140), dibuat: r.Dibuat, dikirim: r.Dikirim }; }),
    blast: CC.semua('BlastWA').slice(-20).reverse().map(function (b) { return { id: b.ID, judul: b.Judul, total: b.Total, terkirim: b.Terkirim, gagal: b.Gagal, status: b.Status, tanggal: b.Tanggal }; }) };
} });
CC.aksi('notif.simpanMatriks', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var mx = {}; Object.keys(CC.NOTIF_EVENTS).forEach(function (k) { var o = (p.matriks || {})[k]; if (o) mx[k] = { wa: !!o.wa, email: !!o.email }; });
  CC.setSimpan('NOTIF_MATRIKS', JSON.stringify(mx));
  if (p.waAktif !== undefined) CC.setSimpan('NOTIF_WA_AKTIF', p.waAktif ? 'on' : 'off');
  if (p.emailAktif !== undefined) CC.setSimpan('NOTIF_EMAIL_AKTIF', p.emailAktif ? 'on' : 'off');
  CC.audit(ctx, 'Ubah', 'Pengaturan', 'NOTIF', null, { matriks: mx, wa: p.waAktif, email: p.emailAktif });
  return { ok: true };
} });
CC.aksi('notif.blast', { roles: ['superadmin'], tulis: true, fn: function (ctx, p) {
  var pesan = CC.bersih(p.pesan, 2000), judul = CC.bersih(p.judul, 120) || 'Pengumuman';
  if (!pesan) throw CC.galat('VALIDATION', 'Isi pesan.', { pesan: 'Wajib diisi' });
  if (CC.set('NOTIF_WA_AKTIF') !== 'on' || !CC.env.adaRahasia('FONNTE_TOKEN')) throw CC.galat('VALIDATION', 'WhatsApp belum aktif. Isi token Fonnte dan aktifkan saklar WA.');
  var sasaran = p.sasaran || 'semua', pengguna = CC.semua('Pengguna').filter(function (u) { return u.Aktif === 'Ya' && CC.hpOk(u.No_WA) && u.Opt_Out_WA !== 'YA' && u.Status_WA !== 'Tidak Terdaftar'; });
  if (sasaran !== 'semua') pengguna = pengguna.filter(function (u) { return u.Peran === sasaran || u.Bidang === sasaran; });
  if (!pengguna.length) throw CC.galat('VALIDATION', 'Tidak ada penerima dengan nomor WA valid pada sasaran ini.');
  var id = CC.idBaru('BlastWA', 'BLW-', 4);
  var n = CC.antreNotif('BLAST', pengguna.map(function (u) { return { nama: u.Nama, hp: u.No_WA, optOut: u.Opt_Out_WA }; }), { judul: judul, pesan: pesan, blastId: id }, id);
  CC.tambah('BlastWA', [{ ID: id, Judul: judul, Pesan: pesan, Sasaran: sasaran, Total: n, Terkirim: 0, Gagal: 0, Ukuran_Batch: CC.set('WA_UKURAN_BATCH'), Jeda_Detik: CC.set('WA_JEDA_DETIK'), Status: 'Berjalan', Dibuat_Oleh: ctx.u.Email, Tanggal: CC.iso(), Selesai: '' }]);
  CC.audit(ctx, 'Tambah', 'BlastWA', id, null, { judul: judul, total: n });
  return { id: id, total: n };
} });
CC.aksi('notif.kuras', { fn: function () { return CC.env.prosesAntrean(false); } });
CC.aksi('notif.uji', { roles: ['superadmin'], fn: function (ctx, p) { return CC.env.ujiKirim(p.kanal, p.tujuan || ctx.u.Email); } });
CC.aksi('notif.cekWA', { roles: ['superadmin'], mandiri: true, fn: function (ctx) {
  var u = CC.semua('Pengguna').filter(function (x) { return CC.hpOk(x.No_WA); }).slice(0, 50);
  if (!u.length) return { dicek: 0 };
  var hasil = CC.env.validasiWA(u.map(function (x) { return CC.hp62(x.No_WA); }));   /* panggilan Fonnte di luar kunci */
  return CC.env.kunci(function () {
    u.forEach(function (x) { var h = hasil[CC.hp62(x.No_WA)]; if (h) CC.ubah('Pengguna', x.Email, { Status_WA: h }); });
    return { dicek: u.length, hasil: hasil };
  });
} });

/* ---------------------------------------------------------------------
 * 21. EWS MINGGUAN (dipanggil pemicu; satu email ringkasan per penerima)
 * ------------------------------------------------------------------- */
CC.ewsMingguan = function () {
  var tahun = CC.tahunAktif(), bb = Math.max(1, CC.bulanBerjalan(tahun)), q = CC.tw(bb), pengguna = CC.semua('Pengguna').filter(function (u) { return u.Aktif === 'Ya'; });
  var semua = CC.ews(CC.model({ tahun: tahun, sampai: bb }), q); if (!semua.length) return 0;
  var n = 0, ringkas = function (list) { return list.slice(0, 12).map(function (e, i) { return (i + 1) + '. ' + e.uraian + ' — ' + e.pesan; }).join('\n') + (list.length > 12 ? '\n…dan ' + (list.length - 12) + ' lainnya' : ''); };
  pengguna.filter(function (u) { return u.Peran === 'pimpinan' || u.Peran === 'superadmin'; }).forEach(function (u) {
    n += CC.antreNotif('EWS_MINGGUAN', [{ nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }], { jumlah: semua.length, daftar: ringkas(semua) }, 'EWS-' + CC.tgl(), tahun);
  });
  var mb = CC.mapBidang();
  pengguna.filter(function (u) { return u.Peran === 'kabid'; }).forEach(function (u) {
    var nb = mb[u.Bidang] ? mb[u.Bidang].Nama : '', milik = semua.filter(function (e) { return e.bidang === nb; }); if (!milik.length) return;
    n += CC.antreNotif('EWS_MINGGUAN', [{ nama: u.Nama, email: u.Email, hp: u.No_WA, optOut: u.Opt_Out_WA }], { jumlah: milik.length, daftar: ringkas(milik) }, 'EWS-' + CC.tgl(), tahun);
  });
  CC.tambah('Notifikasi_Log', [{ Waktu: CC.iso(), Jenis: 'EWS', Penerima: 'pimpinan, superadmin, kabid', Status: 'Antri ' + n, Pesan: semua.length + ' subkegiatan di bawah ambang' }], tahun);
  return n;
};

/* ---------------------------------------------------------------------
 * 22. EKSPOR NODE (untuk uji) — diabaikan di Apps Script
 * ------------------------------------------------------------------- */
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
