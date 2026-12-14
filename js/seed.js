/* =====================================================================
 * Seed.gs — data dasar & data contoh SI-RENLAKU Kaimana
 * Dipakai oleh setupAppEnvironment() (data dasar), isiDataContoh()
 * (data uji UAT) dan mode demo peramban (salinan: frontend/js/seed.js).
 * Nama kampung & angka adalah CONTOH — ubah lewat menu Pengaturan.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

CC.dataDasar = function () {
  return {
    Bidang: [
      { Kode: 'SEK', Nama: 'Sekretariat', Singkat: 'Sekretariat' },
      { Kode: 'TNH', Nama: 'Bidang Pertanahan', Singkat: 'Pertanahan' },
      { Kode: 'PRM', Nama: 'Bidang Perumahan', Singkat: 'Perumahan' },
      { Kode: 'KWS', Nama: 'Bidang Kawasan Permukiman', Singkat: 'Kawasan Permukiman' }
    ],
    Master_Wilayah: [
      { Kode: 'D01', Distrik: 'Kaimana', Kampung: '' }, { Kode: 'D01.01', Distrik: 'Kaimana', Kampung: 'Coa' }, { Kode: 'D01.02', Distrik: 'Kaimana', Kampung: 'Krooy' }, { Kode: 'D01.03', Distrik: 'Kaimana', Kampung: 'Bantemi' }, { Kode: 'D01.04', Distrik: 'Kaimana', Kampung: 'Siawatan' },
      { Kode: 'D02', Distrik: 'Buruway', Kampung: '' }, { Kode: 'D02.01', Distrik: 'Buruway', Kampung: 'Adi Jaya' }, { Kode: 'D02.02', Distrik: 'Buruway', Kampung: 'Gaka' },
      { Kode: 'D03', Distrik: 'Teluk Arguni Atas', Kampung: '' }, { Kode: 'D03.01', Distrik: 'Teluk Arguni Atas', Kampung: 'Bofuwer' },
      { Kode: 'D04', Distrik: 'Teluk Arguni Bawah', Kampung: '' }, { Kode: 'D04.01', Distrik: 'Teluk Arguni Bawah', Kampung: 'Arguni' },
      { Kode: 'D05', Distrik: 'Kambraw', Kampung: '' }, { Kode: 'D05.01', Distrik: 'Kambraw', Kampung: 'Rauna' },
      { Kode: 'D06', Distrik: 'Teluk Etna', Kampung: '' }, { Kode: 'D06.01', Distrik: 'Teluk Etna', Kampung: 'Lobo' },
      { Kode: 'D07', Distrik: 'Yamor', Kampung: '' }, { Kode: 'D07.01', Distrik: 'Yamor', Kampung: 'Lumira' }
    ],
    Regulasi: [
      { ID: 'REG-001', Judul: 'Pedoman Penyusunan Rencana Pembangunan Daerah (RPJPD, RPJMD, RKPD, Renstra, Renja)', Nomor: 'Permendagri 86', Tahun: '2017', Kategori: 'Permendagri', URL_Drive: '' },
      { ID: 'REG-002', Judul: 'Klasifikasi, Kodefikasi, dan Nomenklatur Perencanaan Pembangunan dan Keuangan Daerah', Nomor: 'Kepmendagri 900.1.15.5-1317', Tahun: '2023', Kategori: 'Permendagri', URL_Drive: '' },
      { ID: 'REG-003', Judul: 'Standar Pelayanan Minimal', Nomor: 'PP 2', Tahun: '2018', Kategori: 'PP', URL_Drive: '' },
      { ID: 'REG-004', Judul: 'Standar Teknis Pelayanan Dasar SPM Pekerjaan Umum dan Perumahan Rakyat', Nomor: 'Permen PUPR 29/PRT/M', Tahun: '2018', Kategori: 'Permen PUPR', URL_Drive: '' },
      { ID: 'REG-005', Judul: 'Penerapan Standar Pelayanan Minimal', Nomor: 'Permendagri 59', Tahun: '2021', Kategori: 'Permendagri', URL_Drive: '' },
      { ID: 'REG-006', Judul: 'Laporan dan Evaluasi Penyelenggaraan Pemerintahan Daerah', Nomor: 'PP 13', Tahun: '2019', Kategori: 'PP', URL_Drive: '' },
      { ID: 'REG-007', Judul: 'Petunjuk Teknis Perjanjian Kinerja, Pelaporan Kinerja dan Tata Cara Reviu LKIP', Nomor: 'PermenPAN-RB 53', Tahun: '2014', Kategori: 'Lainnya', URL_Drive: '' }
    ]
  };
};

CC.dataContoh = function (tahun, opsi) {
  opsi = opsi || {}; tahun = String(tahun);
  var awal = String(CC.num(tahun) - 1), akhir = String(CC.num(tahun) + 3), per = awal + '-' + akhir;
  var n = function (id, lv, kode, ur, induk, bid) { return { ID: id, Level: lv, Kode_Rekening: kode, Uraian: ur, ID_Induk: induk, Bidang: bid || '', Periode_Renstra: per, Aktif: 'Ya' }; };
  var pohon = [
    n('PK-0001', 'Tujuan', 'T.1', 'Meningkatnya kualitas hunian dan kawasan permukiman yang layak, aman, dan terjangkau', '', 'SEK'),
    n('PK-0002', 'Sasaran', 'S.1.1', 'Meningkatnya akses masyarakat terhadap rumah layak huni', 'PK-0001', 'PRM'),
    n('PK-0003', 'Sasaran', 'S.1.2', 'Menurunnya luasan kawasan permukiman kumuh', 'PK-0001', 'KWS'),
    n('PK-0004', 'Sasaran', 'S.1.3', 'Meningkatnya kepastian hukum hak atas tanah pemerintah daerah', 'PK-0001', 'TNH'),
    n('PK-0005', 'Sasaran', 'S.1.4', 'Meningkatnya akuntabilitas kinerja perangkat daerah', 'PK-0001', 'SEK'),
    n('PK-0010', 'Program', '1.04.02', 'Program Pengembangan Perumahan', 'PK-0002', 'PRM'),
    n('PK-0011', 'Kegiatan', '1.04.02.2.01', 'Pendataan Penyediaan dan Rehabilitasi Rumah Korban Bencana atau Relokasi Program Kabupaten/Kota', 'PK-0010', 'PRM'),
    n('PK-0012', 'Subkegiatan', '1.04.02.2.01.0001', 'Pendataan Rumah Korban Bencana Kabupaten/Kota', 'PK-0011', 'PRM'),
    n('PK-0013', 'Subkegiatan', '1.04.02.2.01.0003', 'Rehabilitasi Rumah bagi Korban Bencana', 'PK-0011', 'PRM'),
    n('PK-0014', 'Kegiatan', '1.04.02.2.02', 'Pembangunan dan Rehabilitasi Rumah Layak Huni bagi Masyarakat Berpenghasilan Rendah', 'PK-0010', 'PRM'),
    n('PK-0015', 'Subkegiatan', '1.04.02.2.02.0001', 'Pembangunan Rumah Layak Huni Masyarakat Berpenghasilan Rendah (MBR)', 'PK-0014', 'PRM'),
    n('PK-0016', 'Subkegiatan', '1.04.02.2.02.0002', 'Fasilitasi Penyediaan Rumah bagi Warga Terdampak Relokasi', 'PK-0014', 'PRM'),
    n('PK-0020', 'Program', '1.04.03', 'Program Kawasan Permukiman', 'PK-0003', 'KWS'),
    n('PK-0021', 'Kegiatan', '1.04.03.2.01', 'Penataan dan Peningkatan Kualitas Kawasan Permukiman Kumuh', 'PK-0020', 'KWS'),
    n('PK-0022', 'Subkegiatan', '1.04.03.2.01.0004', 'Peningkatan Kualitas Jalan Lingkungan Kawasan Permukiman Kumuh', 'PK-0021', 'KWS'),
    n('PK-0023', 'Subkegiatan', '1.04.03.2.01.0005', 'Penataan Kawasan Kumuh Pesisir Teluk Arguni', 'PK-0021', 'KWS'),
    n('PK-0024', 'Program', '1.04.05', 'Program Peningkatan Prasarana, Sarana, dan Utilitas Umum (PSU)', 'PK-0003', 'KWS'),
    n('PK-0025', 'Kegiatan', '1.04.05.2.01', 'Urusan Penyelenggaraan PSU Perumahan', 'PK-0024', 'KWS'),
    n('PK-0026', 'Subkegiatan', '1.04.05.2.01.0001', 'Pembangunan Prasarana, Sarana, dan Utilitas Umum (PSU) Perumahan', 'PK-0025', 'KWS'),
    n('PK-0027', 'Subkegiatan', '1.04.05.2.01.0002', 'Pembangunan Drainase Lingkungan Permukiman', 'PK-0025', 'KWS'),
    n('PK-0030', 'Program', '2.10.02', 'Program Pengadaan Tanah untuk Kepentingan Umum', 'PK-0004', 'TNH'),
    n('PK-0031', 'Kegiatan', '2.10.02.2.01', 'Pengadaan Tanah untuk Kepentingan Umum', 'PK-0030', 'TNH'),
    n('PK-0032', 'Subkegiatan', '2.10.02.2.01.0001', 'Inventarisasi dan Pengadaan Tanah untuk Kepentingan Umum', 'PK-0031', 'TNH'),
    n('PK-0033', 'Subkegiatan', '2.10.02.2.01.0002', 'Pendataan dan Verifikasi Lahan Permukiman Masyarakat Adat', 'PK-0031', 'TNH'),
    n('PK-0034', 'Program', '2.10.05', 'Program Penyelesaian Sengketa Tanah Garapan', 'PK-0004', 'TNH'),
    n('PK-0035', 'Kegiatan', '2.10.05.2.01', 'Penyelesaian Sengketa Tanah Garapan', 'PK-0034', 'TNH'),
    n('PK-0036', 'Subkegiatan', '2.10.05.2.01.0001', 'Fasilitasi Penyelesaian Sengketa Tanah dan Sertifikasi Aset Pemda', 'PK-0035', 'TNH'),
    n('PK-0040', 'Program', '1.04.01', 'Program Penunjang Urusan Pemerintahan Daerah Kabupaten/Kota', 'PK-0005', 'SEK'),
    n('PK-0041', 'Kegiatan', '1.04.01.2.01', 'Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah', 'PK-0040', 'SEK'),
    n('PK-0042', 'Subkegiatan', '1.04.01.2.01.0001', 'Penyusunan Dokumen Perencanaan dan Laporan Kinerja Perangkat Daerah', 'PK-0041', 'SEK'),
    n('PK-0043', 'Kegiatan', '1.04.01.2.02', 'Administrasi Umum Perangkat Daerah', 'PK-0040', 'SEK'),
    n('PK-0044', 'Subkegiatan', '1.04.01.2.02.0001', 'Penyediaan Administrasi Umum dan Pemeliharaan Barang Milik Daerah', 'PK-0043', 'SEK'),
    n('PK-0045', 'Subkegiatan', '1.04.01.2.02.0005', 'Penyusunan Rencana Pembangunan dan Pengembangan Perumahan (RP3KP)', 'PK-0041', 'SEK'),
    /* contoh simpul yang belum terhubung (untuk uji peringatan F-24) */
    n('PK-0050', 'Subkegiatan', '1.04.02.2.03.0001', 'Sosialisasi dan Persiapan Penyediaan Rumah Swadaya', '', 'PRM')
  ];
  var i = function (id, pohon, nama, jenis, sat, rumus, def, pol, t) { return { ID: id, ID_Pohon: pohon, Nama_Indikator: nama, Jenis: jenis, Satuan: sat, Rumus: rumus, Definisi_Operasional: def, Polaritas: pol, Sumber_Data: 'Bidang terkait / SI-RENLAKU', Target_T1: t[0], Target_T2: t[1], Target_T3: t[2], Target_T4: t[3], Target_T5: t[4] }; };
  var ind = [
    i('IND-0001', 'PK-0001', 'Persentase rumah tangga yang menempati hunian layak dan terjangkau', 'IKU', '%', '(Rumah tangga menempati hunian layak / Total rumah tangga) × 100%', 'Proporsi rumah tangga dengan ketahanan bangunan, luas lantai cukup, serta akses air minum & sanitasi layak.', 'Naik', [62, 65, 68, 71, 75]),
    i('IND-0002', 'PK-0002', 'Persentase Rumah Tidak Layak Huni (RTLH) yang tertangani', 'IKU', '%', '(RTLH direhabilitasi pada tahun t / Total backlog RTLH terdata) × 100%', 'Proporsi RTLH milik MBR yang ditingkatkan kualitasnya melalui bantuan stimulan.', 'Naik', [12, 16, 20, 24, 28]),
    i('IND-0003', 'PK-0002', 'Rasio backlog kepemilikan rumah', 'IKD', '%', '(Rumah tangga belum memiliki rumah / Total rumah tangga) × 100%', 'Kekurangan rumah dibanding kebutuhan.', 'Turun', [14, 12, 10, 8, 6]),
    i('IND-0004', 'PK-0003', 'Persentase luasan kawasan permukiman kumuh', 'IKU', '%', '(Luas kawasan kumuh tersisa (Ha) / Total luas kawasan permukiman (Ha)) × 100%', 'Memantau penurunan luasan kumuh di wilayah perkotaan dan pesisir Kaimana.', 'Turun', [9, 8, 6.5, 5, 4]),
    i('IND-0005', 'PK-0004', 'Persentase bidang tanah aset pemda yang bersertifikat', 'IKU', '%', '(Bidang tanah pemda bersertifikat / Total bidang tanah pemda) × 100%', 'Kepastian hukum aset tanah pemerintah daerah.', 'Naik', [40, 48, 56, 64, 72]),
    i('IND-0006', 'PK-0005', 'Nilai SAKIP perangkat daerah', 'IKU', 'Nilai', 'Nilai hasil evaluasi AKIP oleh Inspektorat', 'Nilai evaluasi akuntabilitas kinerja instansi pemerintah DPPKP.', 'Naik', [62, 65, 68, 70, 72]),
    i('IND-0010', 'PK-0012', 'Jumlah dokumen pendataan rumah korban bencana', 'Output', 'Dokumen', 'Σ dokumen pendataan tersusun', 'Dokumen hasil pendataan rumah terdampak bencana.', 'Naik', [1, 1, 1, 1, 1]),
    i('IND-0011', 'PK-0013', 'Jumlah rumah korban bencana yang direhabilitasi', 'SPM', 'Unit', 'Σ unit rumah korban bencana selesai direhabilitasi', 'Capaian SPM jenis layanan 1.', 'Naik', [20, 25, 30, 35, 40]),
    i('IND-0012', 'PK-0015', 'Jumlah unit rumah layak huni MBR yang dibangun', 'Output', 'Unit', 'Σ unit rumah MBR selesai konstruksi & BAST', 'Keluaran fisik berupa unit rumah MBR yang selesai dibangun.', 'Naik', [40, 45, 50, 55, 60]),
    i('IND-0013', 'PK-0016', 'Jumlah KK terdampak relokasi yang difasilitasi rumah', 'SPM', 'KK', 'Σ KK terdampak relokasi yang menempati rumah layak', 'Capaian SPM jenis layanan 2.', 'Naik', [30, 40, 50, 55, 60]),
    i('IND-0014', 'PK-0022', 'Panjang jalan lingkungan kawasan kumuh yang ditingkatkan', 'Output', 'Meter', 'Σ panjang jalan lingkungan selesai dibangun', 'Jalan lingkungan di kawasan kumuh yang ditingkatkan kualitasnya.', 'Naik', [1000, 1200, 1500, 1500, 1500]),
    i('IND-0015', 'PK-0023', 'Luas kawasan kumuh pesisir yang ditata', 'Output', 'Ha', 'Σ luas kawasan kumuh yang ditangani', 'Penataan kawasan kumuh pesisir Teluk Arguni.', 'Naik', [3, 4, 5, 5, 5]),
    i('IND-0016', 'PK-0026', 'Jumlah paket PSU perumahan yang terbangun', 'Output', 'Paket', 'Σ paket PSU (jalan, drainase, air bersih) terbangun', 'Infrastruktur dasar perumahan.', 'Naik', [6, 8, 8, 9, 10]),
    i('IND-0017', 'PK-0027', 'Panjang drainase lingkungan yang terbangun', 'Output', 'Meter', 'Σ panjang drainase terbangun', 'Drainase lingkungan permukiman.', 'Naik', [600, 800, 900, 1000, 1000]),
    i('IND-0018', 'PK-0032', 'Jumlah bidang tanah yang diinventarisasi/diadakan', 'Output', 'Bidang', 'Σ bidang tanah teradministrasi', 'Inventarisasi & pengadaan tanah untuk kepentingan umum.', 'Naik', [10, 12, 12, 14, 15]),
    i('IND-0019', 'PK-0033', 'Jumlah kampung yang lahan permukimannya terverifikasi', 'Output', 'Kampung', 'Σ kampung terverifikasi', 'Pendataan lahan permukiman masyarakat adat.', 'Naik', [8, 12, 12, 14, 16]),
    i('IND-0020', 'PK-0036', 'Jumlah sertifikat aset tanah pemda yang difasilitasi', 'Output', 'Sertifikat', 'Σ sertifikat terbit', 'Sertifikasi aset tanah pemda.', 'Naik', [15, 20, 25, 25, 30]),
    i('IND-0021', 'PK-0042', 'Jumlah dokumen perencanaan dan laporan kinerja', 'Output', 'Dokumen', 'Σ dokumen (Renja, RKA, LKIP, LPPD)', 'Dokumen perencanaan & pelaporan tersusun tepat waktu.', 'Naik', [6, 6, 6, 6, 6]),
    i('IND-0022', 'PK-0044', 'Jumlah bulan layanan administrasi perkantoran', 'Output', 'Bulan', 'Σ bulan layanan terpenuhi', 'Penyediaan administrasi umum & pemeliharaan BMD.', 'Naik', [12, 12, 12, 12, 12]),
    i('IND-0023', 'PK-0045', 'Dokumen RP3KP tersusun', 'Output', 'Dokumen', 'Σ dokumen', 'Rencana Pembangunan dan Pengembangan Perumahan dan Kawasan Permukiman.', 'Naik', [1, 1, 1, 1, 1])
  ];
  /* Renja/RKA: [ID sub, pagu awal, pagu perubahan, sumber, wilayah, target awal, target perubahan, satuan, PPTK, profil] */
  var R = [
    ['PK-0012', 350e6, 350e6, 'DAU', 'D01', 1, 1, 'Dokumen', 'Yosias Kambuaya, S.T.', 0.95],
    ['PK-0013', 2500e6, 2800e6, 'DAK Fisik', 'D01.01', 25, 28, 'Unit', 'Siti Rahmawati, S.T., M.T.', 0.85],
    ['PK-0015', 5500e6, 6100e6, 'DAK Fisik', 'D01.01', 45, 50, 'Unit', 'Siti Rahmawati, S.T., M.T.', 0.9],
    ['PK-0016', 1800e6, 1950e6, 'Otsus 1%', 'D02.01', 40, 45, 'KK', 'Frans Werfete, S.T.', 0.55],
    ['PK-0022', 4200e6, 4850e6, 'DAK Fisik', 'D02', 1200, 1450, 'Meter', 'Markus Werfete, S.Ars', 0.8],
    ['PK-0023', 2400e6, 2400e6, 'Otsus 1%', 'D04.01', 4, 4, 'Ha', 'Markus Werfete, S.Ars', 0.35],
    ['PK-0026', 2900e6, 3100e6, 'DBH', 'D03.01', 8, 9, 'Paket', 'Markus Werfete, S.Ars', 0.75],
    ['PK-0027', 1200e6, 1200e6, 'DAU', 'D01.02', 800, 800, 'Meter', 'Markus Werfete, S.Ars', 0.65],
    ['PK-0032', 2800e6, 2800e6, 'APBD Kab', 'D01', 12, 12, 'Bidang', 'Agus Ombaier, S.H.', 0.6],
    ['PK-0033', 950e6, 950e6, 'Otsus 1%', 'D05.01', 12, 12, 'Kampung', 'Agus Ombaier, S.H.', 0.9],
    ['PK-0036', 650e6, 700e6, 'APBD Kab', 'D01', 20, 22, 'Sertifikat', 'Agus Ombaier, S.H.', 0.7],
    ['PK-0042', 450e6, 450e6, 'DAU', 'D01', 6, 6, 'Dokumen', 'Hendra Wijaya, S.Kom', 0.85],
    ['PK-0044', 1700e6, 1700e6, 'APBD Kab', 'D01', 12, 12, 'Bulan', 'Maria Magdalena, S.E.', 0.92],
    ['PK-0045', 1400e6, 1650e6, 'DAU', 'D01', 1, 1, 'Dokumen', 'Hendra Wijaya, S.Kom', 0.6]
  ];
  var indSub = {}; ind.forEach(function (x) { if (x.Jenis === 'Output' || x.Jenis === 'SPM') indSub[x.ID_Pohon] = x.ID; });
  var renja = R.map(function (r, k) { return { ID: 'RJ-' + tahun + '-' + CC.pad(k + 1, 4), Tahun: tahun, ID_Subkegiatan: r[0], Pagu: r[1], Pagu_Perubahan: r[2] !== r[1] ? r[2] : '', Sumber_Dana: r[3], Kode_Wilayah: r[4], PPTK: r[8], Target_Awal: r[5], Target_Perubahan: r[6] !== r[5] ? r[6] : '', Satuan: r[7], Status: r[2] !== r[1] ? 'Perubahan' : 'Murni' }; });
  /* realisasi bulanan: kurva-S sederhana */
  var real = [], seq = 1, sampai = opsi.sampaiBulan || 11, users = { PRM: 'operator.perumahan@kaimanakab.go.id', KWS: 'operator.kawasan@kaimanakab.go.id', TNH: 'operator.pertanahan@kaimanakab.go.id', SEK: 'kasubag.perencanaan@kaimanakab.go.id' };
  var bidOf = {}; pohon.forEach(function (x) { bidOf[x.ID] = x.Bidang; });
  R.forEach(function (r, k) {
    var pagu = r[2], target = r[6], prof = r[9], kumKeu = 0;
    for (var b = 1; b <= sampai; b++) {
      var t = b / 12, s = 1 / (1 + Math.exp(-9 * (t - 0.55))), s0 = 1 / (1 + Math.exp(-9 * (0 - 0.55))), s1 = 1 / (1 + Math.exp(-9 * (1 - 0.55)));
      var kurva = (s - s0) / (s1 - s0), fis = Math.min(100, Math.round(kurva * 100 * (prof + 0.08) * 10) / 10);
      var keuKum = Math.round(pagu * kurva * prof / 1e6) * 1e6; var keu = Math.max(0, keuKum - kumKeu); kumKeu += keu;
      var out = Math.round(target * fis / 100 * 10) / 10; if (target <= 12) out = Math.floor(target * fis / 100);
      var st = b <= sampai - 3 ? 'Terverifikasi' : b === sampai - 2 ? (k % 3 === 0 ? 'Menunggu Verifikasi' : 'Terverifikasi') : b === sampai - 1 ? (k % 2 ? 'Menunggu Verifikasi' : 'Diajukan') : (k % 4 === 0 ? 'Dikembalikan' : 'Draf');
      if (r[0] === 'PK-0023' && b > sampai - 2) continue;  /* contoh: belum input (memicu EWS) */
      real.push({ ID: 'RL-' + tahun + '-' + CC.pad(seq++, 5), Tahun: tahun, Bulan: b, Triwulan: CC.tw(b), ID_Indikator: indSub[r[0]] || '', ID_Subkegiatan: r[0], Target: target,
        Realisasi_Output: out, Progres_Fisik_Persen: fis, Realisasi_Keuangan_Rp: keu, Kode_Wilayah: r[4], Catatan_Kendala: b === sampai && r[0] === 'PK-0015' ? 'Pengiriman material atap tertunda 3 hari akibat gelombang tinggi di perairan Kaimana; material sudah tiba di lokasi.' : '',
        Status_Validasi: st, Catatan_Verifikator: st === 'Dikembalikan' ? 'Foto progres buram dan belum bergeotag. Mohon unggah ulang.' : '', Diinput_Oleh: users[bidOf[r[0]]] || users.SEK, Waktu_Input: tahun + '-' + CC.pad(Math.min(12, b + 1), 2) + '-0' + (3 + (k % 6)) + ' 10:1' + (k % 10),
        Diverifikasi_Oleh: st === 'Terverifikasi' ? 'kasubag.perencanaan@kaimanakab.go.id' : '', Waktu_Verifikasi: st === 'Terverifikasi' ? tahun + '-' + CC.pad(Math.min(12, b + 1), 2) + '-12 09:00' : '' });
    }
  });
  /* capaian IKU per triwulan */
  var ikuReal = { 'IND-0001': [66.1, 66.9, 67.6], 'IND-0002': [8.5, 13.2, 17.8], 'IND-0003': [11.6, 11.1, 10.6], 'IND-0004': [7.9, 7.4, 7.1], 'IND-0005': [44, 49, 53], 'IND-0006': [null, 66.5, null] };
  Object.keys(ikuReal).forEach(function (id) {
    ikuReal[id].forEach(function (v, q) {
      if (v === null) return; var b = (q + 1) * 3; if (b > sampai) return; var it = ind.filter(function (x) { return x.ID === id; })[0];
      real.push({ ID: 'RL-' + tahun + '-' + CC.pad(seq++, 5), Tahun: tahun, Bulan: b, Triwulan: q + 1, ID_Indikator: id, ID_Subkegiatan: '', Target: it['Target_T' + (CC.num(tahun) - CC.num(awal) + 1)], Realisasi_Output: v, Progres_Fisik_Persen: '', Realisasi_Keuangan_Rp: '', Kode_Wilayah: '', Catatan_Kendala: '',
        Status_Validasi: q < 2 ? 'Terverifikasi' : 'Menunggu Verifikasi', Catatan_Verifikator: '', Diinput_Oleh: 'kasubag.perencanaan@kaimanakab.go.id', Waktu_Input: tahun + '-' + CC.pad(b + 1, 2) + '-05 08:30', Diverifikasi_Oleh: q < 2 ? 'kasubag.perencanaan@kaimanakab.go.id' : '', Waktu_Verifikasi: q < 2 ? tahun + '-' + CC.pad(b + 1, 2) + '-10 09:00' : '' });
    });
  });
  var spm = [
    ['Rehabilitasi rumah korban bencana', 'D01.01', 15, 14, 'Terverifikasi'], ['Fasilitasi rumah warga terdampak relokasi', 'D03.01', 12, 10, 'Terverifikasi'],
    ['Rehabilitasi rumah korban bencana', 'D02.01', 10, 7, 'Menunggu Verifikasi'], ['Fasilitasi rumah warga terdampak relokasi', 'D05.01', 14, 8, 'Draf'],
    ['Rehabilitasi rumah korban bencana', 'D07.01', 11, 7, 'Terverifikasi'], ['Fasilitasi rumah warga terdampak relokasi', 'D06.01', 13, 10, 'Diajukan'],
    ['Rehabilitasi rumah korban bencana', 'D04.01', 14, 13, 'Terverifikasi']
  ].map(function (s, k) { return { ID: 'SPM-' + tahun + '-' + CC.pad(k + 1, 4), Tahun: tahun, Jenis_Layanan: s[0], Kode_Wilayah: s[1], Jumlah_Sasaran: s[2], Satuan: k % 2 ? 'Unit' : 'KK', Terlayani: s[3], Persen_Capaian: CC.bulat(s[3] / s[2] * 100, 2), Bidang: 'PRM', Status_Validasi: s[4], Catatan_Verifikator: '', Diinput_Oleh: users.PRM, Waktu: tahun + '-10-0' + (k + 1) + ' 09:00' }; });
  /* bukti dukung contoh (gambar placeholder di demo) */
  var dd = [], dseq = 1;
  real.forEach(function (r) {
    if (!r.ID_Subkegiatan || r.Status_Validasi === 'Draf' || r.Status_Validasi === 'Dikembalikan') return;
    if (CC.num(r.Bulan) % 2 && r.Status_Validasi === 'Terverifikasi') return;
    var j = dseq % 3 === 0 ? 'Berita Acara' : 'Foto';
    dd.push({ ID: 'DD-' + tahun + '-' + CC.pad(dseq++, 5), Tabel_Rujukan: 'Realisasi', ID_Rujukan: r.ID, Jenis_Bukti: j, Nama_Berkas: (j === 'Foto' ? 'progres-' : 'ba-') + r.Bulan + '.jpg', URL_Drive: '', File_ID: 'demo-' + dseq,
      Latitude: -3.66 + (dseq % 7) * 0.01, Longitude: 133.75 + (dseq % 5) * 0.01, Tanggal_Ambil: tahun + '-' + CC.pad(r.Bulan, 2) + '-2' + (dseq % 8), Pengunggah: r.Diinput_Oleh, Waktu_Unggah: r.Waktu_Input });
  });
  spm.forEach(function (s, k) { if (s.Status_Validasi !== 'Draf') for (var x = 0; x <= k % 3; x++) dd.push({ ID: 'DD-' + tahun + '-' + CC.pad(dseq++, 5), Tabel_Rujukan: 'SPM_Perumahan', ID_Rujukan: s.ID, Jenis_Bukti: x ? 'Foto' : 'Daftar Penerima', Nama_Berkas: x ? 'foto-rumah-' + x + '.jpg' : 'daftar-penerima.jpg', URL_Drive: '', File_ID: 'demo-' + dseq, Latitude: -3.65, Longitude: 133.76, Tanggal_Ambil: tahun + '-09-1' + x, Pengunggah: users.PRM, Waktu_Unggah: s.Waktu }); });
  var kal = [
    ['Batas input realisasi bulanan ' + CC.BULAN[Math.min(12, sampai)], 'Realisasi Bulanan', tahun + '-' + CC.pad(Math.min(12, sampai + 1), 2) + '-10', ''],
    ['Batas input realisasi Triwulan III', 'Realisasi Triwulan', tahun + '-10-10', ''],
    ['Rekonsiliasi Renja Perubahan', 'Renja', tahun + '-' + CC.pad(Math.min(12, sampai + 1), 2) + '-17', ''],
    ['Batas input capaian SPM Perumahan', 'SPM', tahun + '-' + CC.pad(Math.min(12, sampai + 1), 2) + '-14', 'PRM'],
    ['Penyusunan RKA ' + (CC.num(tahun) + 1), 'RKA', tahun + '-' + CC.pad(Math.min(12, sampai + 1), 2) + '-20', ''],
    ['Penyampaian LKIP ' + tahun, 'LKIP', (CC.num(tahun) + 1) + '-02-28', ''],
    ['Bahan LPPD ' + tahun, 'LPPD', (CC.num(tahun) + 1) + '-03-15', ''],
    ['Batas input realisasi Triwulan II', 'Realisasi Triwulan', tahun + '-07-10', '']
  ].map(function (k, x) { return { ID: 'KAL-' + tahun + '-' + CC.pad(x + 1, 3), Agenda: k[0], Jenis_Laporan: k[1], Tenggat: k[2], Bidang: k[3], Keterangan: '', Status_Kelengkapan: '', Persen_Kelengkapan: '' }; });
  var catatan = [{ ID: 'CP-' + tahun + '-0001', Rujukan: 'PK-0023', Isi_Catatan: 'Percepat penataan kawasan kumuh pesisir Teluk Arguni. Koordinasikan jadwal kapal material dengan distrik.', Dari: 'Drs. Yohanis Rumbewas, M.Si', Waktu: tahun + '-11-18 08:15', Ditindaklanjuti: 'Belum' }];
  /* rencana bulanan (kurva S) + rincian belanja contoh: komposisi honor 8%, bahan 22%, jasa 10%, modal 60% dari pagu */
  var kurva = [2, 5, 10, 18, 27, 37, 48, 60, 72, 84, 94, 100], rinci = [], nr = 1;
  renja.forEach(function (r) {
    var pg = CC.num(r.Pagu_Perubahan !== '' ? r.Pagu_Perubahan : r.Pagu);
    r.Rencana_Fisik = kurva.join(';'); r.Rencana_Keuangan = kurva.map(function (p) { return Math.round(pg * p / 100); }).join(';');
    var porsi = [['5.1.02.02.01.0003', 'Honorarium Tim Pelaksana Kegiatan', 'Orang/Bulan', 1500000, .08], ['5.1.02.01.01.0024', 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor', 'Paket', 2500000, .07],
      ['5.1.02.01.01.0004', 'Belanja Bahan-Bahan Bangunan dan Konstruksi', 'Paket', 25000000, .15], ['5.1.02.02.01.0026', 'Belanja Jasa Tenaga Administrasi', 'Orang/Bulan', 3000000, .10], ['5.1.02.04.01.0001', 'Belanja Perjalanan Dinas Biasa', 'Orang/Kali', 4500000, .10], ['5.2.03.01.01.0001', 'Belanja Modal Bangunan Gedung Tempat Tinggal', 'Paket', 100000000, .50]];
    var sisa = pg;
    porsi.forEach(function (p, i) {
      var j = i === porsi.length - 1 ? sisa : Math.round(pg * p[4] / 1000) * 1000; sisa -= j;
      var vol = Math.max(1, Math.round(j / p[3]));
      rinci.push({ ID: 'RB-' + tahun + '-' + CC.pad(nr++, 5), Tahun: tahun, ID_Subkegiatan: r.ID_Subkegiatan, Kode_Rekening: p[0], Uraian: p[1], Koefisien: vol + ' ' + p[2], Volume: vol, Satuan: p[2], Harga_Satuan: Math.round(j / vol), Jumlah: j, Jumlah_Perubahan: '', Sumber_Dana: r.Sumber_Dana, Keterangan: '' });
    });
  });
  var out = { Pohon_Kinerja: pohon, Kamus_Indikator: ind, Renja_RKA: renja, Rincian_Belanja: rinci, Realisasi: real, SPM_Perumahan: spm, Data_Dukung: dd, Kalender_Kinerja: kal, Catatan_Pimpinan: catatan };
  if (opsi.pengguna) {
    out.Pengguna = [
      ['kasubag.perencanaan@kaimanakab.go.id', 'Hendra Wijaya, S.Kom', '198504122010011001', 'Kasubag Perencanaan dan Pelaporan', 'SEMUA', 'superadmin', '081344001001'],
      ['kadis@kaimanakab.go.id', 'Drs. Yohanis Rumbewas, M.Si', '197208171998031004', 'Kepala Dinas', 'SEMUA', 'pimpinan', '081344001002'],
      ['sekretaris@kaimanakab.go.id', 'Ir. Paulus Furima', '197505122003121003', 'Sekretaris', 'SEMUA', 'pimpinan', ''],
      ['kabid.perumahan@kaimanakab.go.id', 'Siti Rahmawati, S.T., M.T.', '198111032006042012', 'Kepala Bidang Perumahan', 'PRM', 'kabid', '081344001003'],
      ['kabid.kawasan@kaimanakab.go.id', 'Yakob Sirami, S.T.', '197909102005011006', 'Kepala Bidang Kawasan Permukiman', 'KWS', 'kabid', ''],
      ['kabid.pertanahan@kaimanakab.go.id', 'Agus Ombaier, S.H.', '198006142006041009', 'Kepala Bidang Pertanahan', 'TNH', 'kabid', ''],
      ['operator.perumahan@kaimanakab.go.id', 'Frans Werfete, S.T.', '199205212019031008', 'Penata Kelola Perumahan', 'PRM', 'operator', '081344001004'],
      ['operator.kawasan@kaimanakab.go.id', 'Markus Werfete, S.Ars', '199305112019031002', 'Penata Kawasan Permukiman', 'KWS', 'operator', ''],
      ['operator.pertanahan@kaimanakab.go.id', 'Ruth Fenetiruma, S.H.', '199407022020122004', 'Analis Pertanahan', 'TNH', 'operator', ''],
      ['keuangan@kaimanakab.go.id', 'Maria Magdalena, S.E.', '199002142015042003', 'PPK / Operator Keuangan', 'SEMUA', 'keuangan', ''],
      ['evaluator@kaimanakab.go.id', 'Tim Evaluasi Inspektorat', '', 'Evaluator', 'SEMUA', 'evaluator', '']
    ].map(function (u) { return { Email: u[0], Nama: u[1], NIP: u[2], Jabatan: u[3], Bidang: u[4], Peran: u[5], Hash_PIN: '', Salt: '', Aktif: 'Ya', Login_Terakhir: '', No_WA: u[6], Gagal_Login: 0, Kunci_Sampai: '', Opt_Out_WA: '', Status_WA: '' }; });
  }
  return out;
};
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
