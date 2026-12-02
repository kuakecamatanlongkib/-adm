/*
 * ============================================================================
 *  KATALOG SURAT  —  ini satu-satunya file yang perlu diedit untuk MENAMBAH
 *  template surat baru. Form & halaman cetak akan menyesuaikan otomatis.
 * ============================================================================
 *
 *  Bentuk surat mengikuti PMA Nomor 12 Tahun 2026 tentang Tata Naskah Dinas pada
 *  Kementerian Agama (lihat CATATAN-PROYEK.md). Ada tiga bentuk:
 *
 *  A. SURAT DINAS (bawaan) — surat yang ditujukan ke pejabat/instansi:
 *  {
 *    id, nama, kategori, deskripsi,
 *    hal:       'Permohonan ...',            // baris "Hal" (Sifat=Biasa, Lampiran=- bila tak diisi)
 *    yth:       ['Camat Longkib', 'di Tempat'],
 *    pembuka:   'Dengan hormat, ...',        // alinea pembuka diawali "Dengan hormat,"
 *    letterRows:[ {label, value(d)} ],       // tabel data di badan surat
 *    isi:       '...' | function(d) | [...], // boleh banyak paragraf
 *    penutup:   'Demikian, ...'
 *  }
 *
 *  B. NASKAH BERJUDUL — surat keterangan, rekomendasi, ikrar:
 *  {
 *    jenisNaskah: 'Surat Keterangan',        // baris tebal di tengah
 *    judulSurat:  'Memeluk Agama Islam',     // baris judul di bawahnya (boleh fungsi)
 *    tanggalDiTtd: true,                     // tempat-tanggal di atas jabatan penanda tangan
 *    konsiderans: [{label:'Dasar', items(d)}, {label:'Menimbang', gaya:'huruf', items(d)}],
 *    ...pembuka, letterRows, isi, penutup seperti di atas
 *  }
 *  Surat tugas memakai `konsiderans` yang sama untuk seluruh batang tubuhnya:
 *    {tengah:'Memberi Tugas'}            -> baris di tengah
 *    {label:'Kepada', baris(d)}          -> tabel [label, nilai] di kanan label
 *    {label:'Untuk', items(d), selaluTampil:true} -> tetap tampil walau daftar kosong
 *
 *  C. FORMULIR (formLayout: true) — mis. Model N7, mengikuti bentuk formulirnya.
 *
 *  D. SUSUNAN KHUSUS (susun: function(d, h)) — seluruh isi lembar disusun template sendiri,
 *     mis. Formulir Cuti (bentuk formulir BKN bertabel, tanpa kop).
 *
 *  KOP & tanda tangan diambil dari config.js.
 */

/* ---------------------------------------------------------------------------
 *  PUSTAKA FIELD  —  definisi input yang bisa dipakai ulang antar-template.
 *  type: 'text' | 'date' | 'textarea' | 'select' | 'list'
 *  half: true  -> ditata berdampingan 2 kolom dengan field 'half' berikutnya
 *  default: 'today' -> otomatis terisi tanggal hari ini
 *  validate(v) -> kembalikan pesan error (string) bila tidak valid, atau null
 * ------------------------------------------------------------------------- */
function cekNIK(v) { return /^\d{16}$/.test(v) ? null : 'NIK harus 16 digit angka.'; }

window.KUA_FIELDS = {
  nomor: {
    label: 'Nomor Surat', type: 'text', required: true, half: true,
    placeholder: 'contoh: B/123/KUA.01.23.05/PW.01/11/2026'
  },
  tanggal: {
    label: 'Tanggal Surat', type: 'date', required: true, half: true, default: 'today'
  },
  nama: {
    label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap',
    transform: 'titlecase',   // awal tiap kata otomatis huruf besar
    // Formulir Cuti: nama & NIP harus milik orang yang sama menurut rekap cuti (permintaan pemilik).
    // Jawaban rekap datang belakangan -> periksaUlang (app.js) memeriksa lagi saat jawaban tiba.
    periksaLangsung: ['nipPegawai'], periksaUlang: true,
    validate: function (v, d) {
      if (!d || d.__t !== 'formulir-cuti') return null;
      var r = rekapSisaCuti(d);
      return r && r.status === 'namaBeda' ? 'Nama tidak cocok dengan NIP di rekap cuti.' : null;
    },
    // Peringatan kuning (tidak memblokir cetak): ejaan sedikit berbeda dengan rekap. Rekap sendiri bisa salah
    // ketik, jadi nama di formulir tetap mengikuti ketikan staf.
    petunjuk: function (d) {
      if (!d || d.__t !== 'formulir-cuti') return '';
      var r = rekapSisaCuti(d);
      return r && r.mirip ? 'Ejaan nama sedikit berbeda dengan rekap cuti. Periksa kembali.' : '';
    }
  },
  nik: {
    label: 'NIK', type: 'text', required: true, inputmode: 'numeric', maxlength: 16,
    placeholder: '16 digit NIK', validate: cekNIK
  },
  tempatLahir: {
    label: 'Tempat Lahir', type: 'text', required: true, half: true,
    placeholder: 'contoh: Subulussalam', transform: 'titlecase'
  },
  tanggalLahir: {
    label: 'Tanggal Lahir', type: 'date', required: true, half: true, maks: 'today'
  },
  pekerjaan: {
    label: 'Pekerjaan', type: 'select', required: true,
    options: [
      'Belum / Tidak Bekerja',
      'Pelajar / Mahasiswa',
      'Mengurus Rumah Tangga',
      'Petani / Pekebun',
      'ASN',
      'TNI',
      'POLRI',
      'Karyawan Swasta',
      'Karyawan BUMN',
      'Karyawan BUMD',
      'Pekerjaan Lainnya'
    ],
    // Bila opsi ini dipilih, muncul kolom teks untuk mengetik pekerjaan sendiri
    otherValue: 'Pekerjaan Lainnya',
    otherPlaceholder: 'Tuliskan pekerjaan',
    transform: 'titlecase'   // hanya diterapkan pada kolom "lainnya"
  },
  alamat: {
    label: 'Alamat', type: 'textarea', required: true, placeholder: 'Alamat lengkap',
    transform: 'titlecaseall'   // setiap kata kapital (termasuk setelah koma)
  },

  // --- Field untuk surat dispensasi nikah (sepasang calon: suami & istri) ---
  namaSuami: { label: 'Nama', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama lengkap' },
  nikSuami: {
    label: 'NIK', type: 'text', required: true, inputmode: 'numeric', maxlength: 16, placeholder: '16 digit NIK',
    validate: cekNIK
  },
  tlSuami: { label: 'Tempat Lahir', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'contoh: Subulussalam' },
  tglSuami: { label: 'Tanggal Lahir', type: 'date', required: true, half: true, maks: 'today' },
  alamatSuami: { label: 'Alamat', type: 'textarea', required: true, transform: 'titlecaseall', placeholder: 'Alamat lengkap' },

  namaIstri: { label: 'Nama', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama lengkap' },
  nikIstri: {
    label: 'NIK', type: 'text', required: true, inputmode: 'numeric', maxlength: 16, placeholder: '16 digit NIK',
    validate: cekNIK
  },
  tlIstri: { label: 'Tempat Lahir', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'contoh: Subulussalam' },
  tglIstri: { label: 'Tanggal Lahir', type: 'date', required: true, half: true, maks: 'today' },
  alamatIstri: { label: 'Alamat', type: 'textarea', required: true, transform: 'titlecaseall', placeholder: 'Alamat lengkap' },

  rencanaAkad: { label: 'Rencana Akad Nikah', type: 'date', required: true },

  // --- Field untuk Formulir N7 (penolakan/pemberitahuan kehendak nikah/rujuk) ---
  jenis: { label: 'Jenis Kehendak', type: 'select', required: true, options: ['Nikah', 'Rujuk'] },
  calonPengantinWali: {
    label: 'Calon Pengantin / Wali (yang dituju)', type: 'text', required: true, transform: 'titlecase',
    placeholder: 'contoh: Sintia Sari Binti Tulia Situmorang'
  },
  calonSuami: { label: 'Nama Calon Suami', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'contoh: Lamyadi' },
  calonIstri: { label: 'Nama Calon Istri', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'contoh: Sintia Sari' },

  // type 'list' -> bisa tambah/hapus baris (jumlah dinamis). Disimpan sebagai
  // beberapa nilai dipisah baris-baru; baris kosong diabaikan saat surat dibuat.
  syaratDapat: {
    label: 'Syarat yang harus dilengkapi', type: 'list', addLabel: '+ Tambah syarat',
    placeholder: 'Tulis satu syarat, lalu “Tambah syarat” untuk baris berikutnya'
  },
  syaratTolak: {
    label: 'Alasan penolakan', type: 'list', addLabel: '+ Tambah alasan',
    placeholder: 'contoh: Umur calon pengantin Perempuan kurang dari 19 tahun'
  },

  // --- Field untuk Surat Keterangan Bimbingan Perkawinan (BIMWIN) ---
  pihak: {
    label: 'Keterangan untuk', type: 'select', required: true,
    options: ['Calon Suami', 'Calon Istri'], default: 'Calon Suami'
  },
  agama: { label: 'Agama', type: 'text', required: true, default: 'Islam', transform: 'titlecase' },
  tanggalBimwin: { label: 'Tanggal Mengikuti Bimbingan', type: 'date', required: true },

  // --- Field untuk Surat Keterangan Memeluk Agama Islam ---
  jenisKelamin: {
    label: 'Jenis Kelamin', type: 'select', required: true, options: ['Laki-laki', 'Perempuan']
  },
  agamaSebelumnya: {
    label: 'Agama Sebelumnya', type: 'select', required: true,
    options: ['Kristen', 'Katolik', 'Hindu', 'Buddha', 'Khonghucu', 'Lainnya'],
    otherValue: 'Lainnya', otherPlaceholder: 'Tuliskan agama / kepercayaan sebelumnya',
    transform: 'titlecase'
  },
  tanggalSyahadat: { label: 'Tanggal Mengucapkan Syahadat', type: 'date', required: true },
  tempatSyahadat: {
    label: 'Tempat', type: 'text', required: true,
    placeholder: 'contoh: Masjid Baitussalam, Desa Harapan Baru'
  },
  pembimbingSyahadat: {
    label: 'Dibimbing oleh', type: 'text', required: true, transform: 'titlecase',
    placeholder: 'Nama yang menuntun pengucapan syahadat'
  },
  saksiSyahadat: {
    label: 'Saksi-saksi', type: 'list', required: true, addLabel: '+ Tambah saksi',
    placeholder: 'Nama saksi, lalu “Tambah saksi” untuk saksi berikutnya'
  },

  // --- Field untuk Surat Ikrar Taukil Wali ---
  namaWali: { label: 'Nama Lengkap', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama lengkap wali' },
  binWali: { label: 'Bin', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama ayah wali' },
  nikWali: {
    label: 'NIK', type: 'text', required: true, inputmode: 'numeric', maxlength: 16, placeholder: '16 digit NIK',
    validate: cekNIK
  },
  tlWali: { label: 'Tempat Lahir', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'contoh: Subulussalam' },
  tglWali: { label: 'Tanggal Lahir', type: 'date', required: true, half: true, maks: 'today' },
  kwnWali: { label: 'Kewarganegaraan', type: 'text', required: true, default: 'Indonesia', transform: 'titlecase' },
  alamatWali: { label: 'Alamat', type: 'textarea', required: true, transform: 'titlecaseall', placeholder: 'Alamat lengkap' },
  hubunganWali: {
    label: 'Hubungan wali dengan calon pengantin perempuan', type: 'select', required: true, default: 'ayah',
    options: [
      { value: 'ayah', text: 'Ayah kandung' },
      { value: 'kakek', text: 'Kakek (ayah dari ayah)' },
      { value: 'saudara-kandung', text: 'Saudara laki-laki kandung' },
      { value: 'saudara-seayah', text: 'Saudara laki-laki seayah' },
      { value: 'keponakan', text: 'Anak laki-laki dari saudara laki-laki' },
      { value: 'paman', text: 'Paman (saudara laki-laki ayah)' },
      { value: 'sepupu', text: 'Anak laki-laki dari paman (sepupu)' }
    ]
  },
  bintiIstri: { label: 'Binti', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama ayah calon pengantin perempuan' },
  kwnIstri: { label: 'Kewarganegaraan', type: 'text', required: true, default: 'Indonesia', transform: 'titlecase' },
  binSuami: { label: 'Bin', type: 'text', required: true, half: true, transform: 'titlecase', placeholder: 'Nama ayah calon suami' },
  kuaAkad: {
    label: 'KUA Kecamatan tempat akad', type: 'text', required: true, transform: 'titlecase',
    placeholder: 'contoh: Marpoyan Damai, Kota Pekanbaru'
  },
  mahar: {
    label: 'Mahar', type: 'text', required: true,
    placeholder: 'contoh: uang sebesar Rp1.111.000,- (satu juta seratus sebelas ribu rupiah)'
  },
  pembayaranMahar: {
    label: 'Pembayaran Mahar', type: 'select', required: true,
    options: ['Dibayar Tunai', 'Terutang'], default: 'Dibayar Tunai'
  },
  saksi1Nama: { label: 'Nama', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama lengkap saksi' },
  saksi1Nik: {
    label: 'NIK', type: 'text', required: true, half: true, inputmode: 'numeric', maxlength: 16,
    placeholder: '16 digit NIK', validate: cekNIK
  },
  saksi1Umur: { label: 'Umur (tahun)', type: 'text', required: true, half: true, inputmode: 'numeric', maxlength: 3, placeholder: 'contoh: 45' },
  saksi1Alamat: { label: 'Alamat', type: 'text', required: true, transform: 'titlecaseall', placeholder: 'contoh: Desa Sikerabang' },
  saksi2Nama: { label: 'Nama', type: 'text', required: true, transform: 'titlecase', placeholder: 'Nama lengkap saksi' },
  saksi2Nik: {
    label: 'NIK', type: 'text', required: true, half: true, inputmode: 'numeric', maxlength: 16,
    placeholder: '16 digit NIK', validate: cekNIK
  },
  saksi2Umur: { label: 'Umur (tahun)', type: 'text', required: true, half: true, inputmode: 'numeric', maxlength: 3, placeholder: 'contoh: 45' },
  saksi2Alamat: { label: 'Alamat', type: 'text', required: true, transform: 'titlecaseall', placeholder: 'contoh: Desa Sikerabang' },

  // --- Field untuk Rekomendasi Bantuan Masjid (SIMAS) ---
  namaMasjid: { label: 'Nama Masjid', type: 'text', required: true, transform: 'titlecase', placeholder: 'contoh: Baitussalam' },
  idMasjid: { label: 'Nomor ID Masjid (SIMAS)', type: 'text', required: true, placeholder: 'contoh: ID.01.4.01.23.05.000011' },
  tipologi: {
    label: 'Tipologi', type: 'select', required: true,
    options: ['Masjid Besar', 'Masjid Jami\'', 'Masjid Bersejarah', 'Masjid di Tempat Publik', 'Lainnya'],
    otherValue: 'Lainnya', otherPlaceholder: 'Tuliskan tipologi sesuai SIMAS'
  },
  alamatMasjid: { label: 'Alamat Masjid', type: 'textarea', required: true, transform: 'titlecaseall', placeholder: 'Alamat lengkap masjid' },
  jenisBantuan: {
    label: 'Jenis Bantuan', type: 'select', required: true,
    options: ['Rehabilitasi', 'Pembangunan'], default: 'Rehabilitasi'
  },
  dasarRekomendasi: {
    label: 'Dasar',   // tidak wajib -> form menambahkan "(opsional)" otomatis type: 'list', addLabel: '+ Tambah dasar',
    placeholder: 'contoh: Keputusan Direktur Jenderal Bimbingan Masyarakat Islam Nomor ... Tahun 2026 tentang ...'
  },

  // --- Field untuk Rekomendasi Nikah (Model N10) ---
  // Tidak wajib (permintaan pemilik): bila kosong, barisnya tetap tampil dengan isian kosong.
  nomorPendaftaran: { label: 'Nomor Pendaftaran', type: 'text', placeholder: 'contoh: ND01121271121112026' },
  asalCatin: {
    label: 'Calon pengantin yang datang ke KUA Longkib', type: 'select', required: true, default: 'suami',
    options: [
      { value: 'suami', text: 'Calon Suami (menikah di wilayah calon istri)' },
      { value: 'istri', text: 'Calon Istri (menikah di wilayah calon suami)' }
    ]
  },
  wnSuami: { label: 'Warga Negara', type: 'select', required: true, half: true, options: ['WNI', 'WNA'], default: 'WNI' },
  statusSuami: {
    label: 'Status Perkawinan', type: 'select', required: true, half: true, default: 'Belum Kawin',
    options: ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati']
  },
  wnIstri: { label: 'Warga Negara', type: 'select', required: true, half: true, options: ['WNI', 'WNA'], default: 'WNI' },
  statusIstri: {
    label: 'Status Perkawinan', type: 'select', required: true, half: true, default: 'Belum Kawin',
    options: ['Belum Kawin', 'Cerai Hidup', 'Cerai Mati']
  },

  // --- Field untuk Surat Tugas Penyuluh Agama Islam ---
  // NIP PNS dan NI PPPK sama-sama 18 digit; di surat keduanya berlabel "NIP" (seperti contoh dari KUA).
  // validate(v, d): d = seluruh isian form. Formulir cuti (ada jenisAsn): bila Jenis ASN = PNS,
  // digit tahun & bulan pengangkatan diperiksa (masa kerja dihitung dari situ), sehingga NI PPPK
  // yang terpilih sebagai PNS tertolak. Arah sebaliknya (PPPK + NIP PNS) dijaga lewat rekap cuti,
  // dengan cadangan dari kode NIP (cekJenisAsn). `periksaLangsung`: diperiksa begitu 18 digit selesai
  // diketik, setiap Jenis ASN atau Nama diganti, dan (`periksaUlang`) saat jawaban rekap tiba, tanpa
  // menunggu tombol Cetak (app.js).
  nipPegawai: {
    label: 'NIP', type: 'text', required: true, half: true, inputmode: 'numeric', maxlength: 18,
    placeholder: '18 digit (PNS maupun PPPK)',
    periksaLangsung: ['jenisAsn', 'nama'], periksaUlang: true,
    // Formulir cuti: terkunci sampai Jenis ASN dipilih (permintaan pemilik). Surat tanpa kolom
    // jenisAsn (Surat Tugas) tidak terpengaruh.
    aktifBila: { kolom: 'jenisAsn', placeholder: 'Pilih Jenis ASN dulu' },
    validate: function (v, d) {
      if (!/^\d{18}$/.test(v)) return 'NIP harus 18 digit angka.';
      if (d && polos(d.jenisAsn) === 'PNS') { var m = cekNipPns(v); if (m) return m; }
      return cekJenisAsn(d, v);
    }
  },
  // Satu daftar berkelompok: PNS (pangkat + golongan ruang) dan PPPK (golongan saja, tanpa pangkat).
  // Nilai PPPK berawalan "pppk:" -> surat menulis baris "Golongan" (lihat barisPangkat()).
  pangkatGolongan: {
    label: 'Pangkat/Golongan', type: 'select', required: true, half: true,
    options: [
      ['Juru Muda', 'I/a'], ['Juru Muda Tingkat I', 'I/b'], ['Juru', 'I/c'], ['Juru Tingkat I', 'I/d'],
      ['Pengatur Muda', 'II/a'], ['Pengatur Muda Tingkat I', 'II/b'], ['Pengatur', 'II/c'], ['Pengatur Tingkat I', 'II/d'],
      ['Penata Muda', 'III/a'], ['Penata Muda Tingkat I', 'III/b'], ['Penata', 'III/c'], ['Penata Tingkat I', 'III/d'],
      ['Pembina', 'IV/a'], ['Pembina Tingkat I', 'IV/b'], ['Pembina Utama Muda', 'IV/c'],
      ['Pembina Utama Madya', 'IV/d'], ['Pembina Utama', 'IV/e']
    ].map(function (p) {
      var teks = p[0] + ' (' + p[1] + ')';
      return { value: teks, text: teks, group: 'PNS' };
    }).concat(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII']
      .map(function (g) { return { value: 'pppk:' + g, text: 'Golongan ' + g, group: 'PPPK' }; }))
  },
  jabatanPegawai: {
    label: 'Jabatan', type: 'text', required: true, default: 'Penyuluh Agama Islam',
    placeholder: 'contoh: Penyuluh Agama Islam Ahli Pertama'
  },
  tugas: {
    label: 'Tugas', type: 'list', required: true, addLabel: '+ Tambah tugas',
    placeholder: 'contoh: Memberikan bimbingan dan penyuluhan agama Islam kepada masyarakat'
  },

  // --- Field untuk Formulir Permintaan dan Pemberian Cuti ---
  // Tanpa nilai bawaan (permintaan pemilik): staf wajib memilih sendiri, agar tidak keliru PNS.
  jenisAsn: { label: 'Jenis ASN', type: 'select', required: true, half: true, options: ['PNS', 'PPPK'] },
  // NI PPPK tidak memuat bulan pengangkatan (digit 13-14 = frekuensi pengangkatan), jadi masa kerja
  // PPPK dihitung dari TMT. `tampilBila`: kolom hanya tampil (dan hanya wajib) bila Jenis ASN = PPPK.
  // TMT PPPK diketik staf (pemilik: data TMT per angkatan tidak tersedia; kolom ketik sudah cukup).
  // maks: 'today' -> kalender tidak menawarkan tanggal sesudah hari ini (TMT di masa depan tidak masuk akal).
  tmtPppk: {
    label: 'TMT PPPK (tanggal mulai kerja)', type: 'date', required: true, maks: 'today',
    validate: function (v, d) { return d && d.tanggal && v > d.tanggal ? 'TMT harus sebelum tanggal surat.' : null; },
    tampilBila: { kolom: 'jenisAsn', nilai: 'PPPK' }
  },
  jabatanCuti: {
    label: 'Jabatan', type: 'select', required: true,
    options: [].concat(
      ['Penghulu', 'Penyuluh Agama Islam'].reduce(function (semua, jf) {
        return semua.concat(['Ahli Pertama', 'Ahli Muda', 'Ahli Madya', 'Ahli Utama'].map(function (j) {
          return { value: jf + ' - ' + j, text: jf + ' - ' + j, group: jf };
        }));
      }, []),
      [{ value: 'Penata Layanan Operasional', text: 'Penata Layanan Operasional', group: 'Pelaksana' }]
    )
  },
  jenisCuti: {
    label: 'Jenis Cuti', type: 'select', required: true, default: 'Cuti Tahunan',
    options: ['Cuti Tahunan', 'Cuti Besar', 'Cuti Sakit', 'Cuti Melahirkan', 'Cuti Karena Alasan Penting',
      'Cuti di Luar Tanggungan Negara']
  },
  alasanCuti: { label: 'Alasan Cuti', type: 'textarea', required: true, placeholder: 'contoh: Acara keluarga' },
  tglMulaiCuti: { label: 'Mulai Tanggal', type: 'date', required: true, half: true },
  // Lamanya cuti tidak diketik (permintaan pemilik): dihitung dari kedua tanggal, hari kerja
  // Senin-Jumat dikurangi tanggal merah & cuti bersama (assets/libur.js, KUAUtil.hariKerja).
  tglSelesaiCuti: {
    label: 'Sampai Tanggal', type: 'date', required: true, half: true,
    periksaLangsung: ['tglMulaiCuti'],
    validate: function (v, d) {
      if (d && d.tglMulaiCuti && v < d.tglMulaiCuti) return 'Harus sesudah tanggal mulai.';
      var h = KUAUtil.hariKerja(d && d.tglMulaiCuti, v);
      if (h && h.tanpaData.length) return 'Data libur ' + h.tanpaData.join(' dan ') + ' belum ada. Hubungi pengelola aplikasi.';
      if (h && !h.hari) return 'Tidak ada hari kerja di rentang ini.';
      return null;
    }
  },
  // type 'info': bukan isian, hanya keterangan yang dihitung ulang setiap form berubah (app.js).
  lamaCutiInfo: { label: 'Lamanya Cuti', type: 'info', isi: function (d) { return infoLamaCuti(d); } },
  // Catatan cuti tahunan: sisa cuti 2 tahun lalu, 1 tahun lalu, tahun berjalan (third -> 3 kolom sebaris).
  // `otomatis(d)`: bila pegawai & tahun cutinya ada di rekap (Google Sheet, assets/rekap-cuti.js), nilai
  // diisi dan dikunci; bila tidak, kolom dibuka untuk diisi manual (permintaan pemilik).
  sisaCutiN2: {
    label: 'Sisa N-2', type: 'text', third: true, inputmode: 'numeric', maxlength: 2, placeholder: 'hari',
    otomatis: function (d) { var r = rekapSisaCuti(d); return r && r.status === 'ada' ? { nilai: r.n2 } : null; }
  },
  sisaCutiN1: {
    label: 'Sisa N-1', type: 'text', third: true, inputmode: 'numeric', maxlength: 2, placeholder: 'hari',
    otomatis: function (d) { var r = rekapSisaCuti(d); return r && r.status === 'ada' ? { nilai: r.n1 } : null; }
  },
  sisaCutiN: {
    label: 'Sisa N', type: 'text', third: true, inputmode: 'numeric', maxlength: 2, placeholder: 'hari',
    otomatis: function (d) { var r = rekapSisaCuti(d); return r && r.status === 'ada' ? { nilai: r.n } : null; }
  },
  sisaCutiInfo: { label: '', type: 'info', isi: function (d) { return infoSisaCuti(d); } },
  alamatCuti: {
    label: 'Alamat Selama Menjalankan Cuti', type: 'textarea', required: true, transform: 'titlecaseall',
    placeholder: 'Alamat lengkap'
  },
  telpCuti: {
    label: 'Nomor Telepon/HP', type: 'text', required: true, inputmode: 'numeric', maxlength: 14,
    placeholder: 'contoh: 081234567890'
  },
  // Plh. Kepala KUA: nama & NIP diketik staf di SEMUA surat (permintaan pemilik 1-12-2026). Kolom muncul
  // saat "Plh." dipilih pada "Ditandatangani oleh"; KUAUtil.ttdAktif memakai isian ini.
  // Naskah dinas PMA: nama tanpa gelar; Formulir Cuti mengganti contoh isiannya (dengan gelar).
  namaPlhKua: {
    label: 'Nama Plh. Kepala KUA', type: 'text', required: true, transform: 'titlecase',
    placeholder: 'Nama lengkap tanpa gelar', tampilBila: { kolom: 'penandatangan', nilai: 'plh' }
  },
  nipPlhKua: {
    label: 'NIP Plh. Kepala KUA', type: 'text', required: true, inputmode: 'numeric', maxlength: 18,
    placeholder: '18 digit', tampilBila: { kolom: 'penandatangan', nilai: 'plh' }, periksaLangsung: [],
    validate: function (v) { return /^\d{18}$/.test(v) ? null : 'NIP harus 18 digit angka.'; }
  },
  // Bagian VIII: Kepala Kantor Kemenag Kota (config.js) atau Plh-nya (nama & NIP diketik staf).
  pejabatCuti: {
    label: 'Ditandatangani oleh', type: 'select', required: true,
    options: (window.KUA_CONFIG.pejabatCuti || []).map(function (p) { return { value: p.id, text: p.label }; }),
    default: ((window.KUA_CONFIG.pejabatCuti || [])[0] || {}).id
  },
  namaPlhKankemenag: {
    label: 'Nama Plh. Kepala Kantor', type: 'text', required: true, transform: 'titlecase',
    placeholder: 'Nama lengkap dengan gelar', tampilBila: { kolom: 'pejabatCuti', nilai: 'plh' }
  },
  nipPlhKankemenag: {
    label: 'NIP Plh. Kepala Kantor', type: 'text', required: true, inputmode: 'numeric', maxlength: 18,
    placeholder: '18 digit', tampilBila: { kolom: 'pejabatCuti', nilai: 'plh' }, periksaLangsung: [],
    validate: function (v) { return /^\d{18}$/.test(v) ? null : 'NIP harus 18 digit angka.'; }
  },

  // --- Penanda tangan (dipakai semua surat, lihat config.js) ---
  penandatangan: {
    label: 'Ditandatangani oleh', type: 'select', required: true,
    options: (window.KUA_CONFIG.penandatangan || []).map(function (p) {
      return { value: p.id, text: p.label };
    }),
    default: (window.KUA_CONFIG.penandatangan[0] || {}).id
  }
};

// Pekerjaan wali & calon istri (taukil wali) memakai daftar yang sama dengan `pekerjaan`.
window.KUA_FIELDS.pekerjaanWali = Object.assign({}, window.KUA_FIELDS.pekerjaan);
window.KUA_FIELDS.pekerjaanIstri = Object.assign({}, window.KUA_FIELDS.pekerjaan);
window.KUA_FIELDS.pekerjaanSuami = Object.assign({}, window.KUA_FIELDS.pekerjaan);   // Rekomendasi Nikah

/* ---------------------------------------------------------------------------
 *  Helper bersama antar-template
 * ------------------------------------------------------------------------- */
// Baris data identitas yang dipakai bersama oleh surat pengantar Puskesmas.
var BARIS_IDENTITAS = [
  { label: 'Nama', value: function (d) { return d.nama; } },
  { label: 'NIK', value: function (d) { return d.nik; } },
  { label: 'Tempat dan Tanggal Lahir', value: function (d) { return KUAUtil.tempatTanggalLahir(d); } },
  { label: 'Pekerjaan', value: function (d) { return d.pekerjaan; } },
  { label: 'Alamat', value: function (d) { return d.alamat; } }
];

// Nilai kosong -> spasi tak terputus sepanjang `n` (teks, bukan HTML), agar sorotan pratinjau jatuh di
// tempat isian itu (mis. nama Plh yang belum diketik). Penanda pratinjau tetap mengapit spasinya.
function isianTeks(v, n) {
  var s = String(v == null ? '' : v);
  if (s.replace(/[\u2063\u2064]/g, '')) return s;
  var i = s.indexOf('\u2064'), ruang = new Array(n + 1).join('\u00a0');
  return i === -1 ? ruang : s.slice(0, i) + ruang + s.slice(i);
}

// Identitas penanda tangan di badan surat (ikut pilihan Kepala/Plh di form). Template yang memakainya
// diberi `nipPenandaTangan: true` agar kolom NIP Plh diminta.
var BARIS_PENANDA_TANGAN = [
  { label: 'Nama', value: function (d) { return isianTeks(KUAUtil.ttdAktif(d).nama, 24); } },
  { label: 'NIP', value: function (d) { return isianTeks(KUAUtil.nipSaja(KUAUtil.ttdAktif(d).nip), 18); } },
  { label: 'Jabatan', value: function (d) { return (KUAUtil.ttdAktif(d).jabatan || []).join(' '); } }
];

// Gabungkan "Tempat, Tanggal Lahir" dari pasangan field bebas.
function ttl2(tempat, iso) {
  var tg = KUAUtil.tglIndo(iso || '');
  return (tempat || '') + (tempat && tg ? ', ' : '') + tg;
}

// 'Calon Suami' -> 'calon suami' (untuk disisipkan di tengah kalimat).
function pihakKecil(d) { return String(d.pihak || '').toLowerCase(); }

// Isi field 'list' (dipisah baris-baru) -> array tanpa baris kosong.
function daftar(s) { return String(s || '').split('\n').filter(function (x) { return x.trim(); }); }

// Hubungan wali nasab: `teks` untuk "adalah wali nasab (...)", `sebutan` untuk isi ikrar.
var HUBUNGAN_WALI = {
  'ayah':            { teks: 'ayah kandung',                          sebutan: 'anak perempuan saya' },
  'kakek':           { teks: 'kakek',                                 sebutan: 'cucu perempuan saya' },
  'saudara-kandung': { teks: 'saudara laki-laki kandung',             sebutan: 'saudara perempuan saya' },
  'saudara-seayah':  { teks: 'saudara laki-laki seayah',              sebutan: 'saudara perempuan saya' },
  'keponakan':       { teks: 'anak laki-laki dari saudara laki-laki', sebutan: 'bibi saya' },
  'paman':           { teks: 'paman',                                 sebutan: 'keponakan saya' },
  'sepupu':          { teks: 'saudara sepupu',                        sebutan: 'saudara sepupu saya' }
};
function hubunganWali(d) { return HUBUNGAN_WALI[d.hubunganWali] || HUBUNGAN_WALI.ayah; }

// "Kecamatan Marpoyan Damai" / "KUA Marpoyan Damai" -> "Marpoyan Damai" (kata "KUA Kecamatan" sudah ada di kalimat).
function kuaAkadBersih(d) { return String(d.kuaAkad || '').replace(/^\s*(KUA\s+)?(Kecamatan\s+)?/i, ''); }

// Rekomendasi Nikah (N10): satu blok data calon pengantin, urutan baris mengikuti contoh SIMKAH.
function barisCatinN10(d, pihak) {
  var s = pihak === 'suami';
  return [
    { label: 'NIK', value: s ? d.nikSuami : d.nikIstri },
    { label: 'Nama', value: s ? d.namaSuami : d.namaIstri },
    { label: 'Bin - Binti', value: s ? d.binSuami : d.bintiIstri },
    { label: 'Tempat / Tanggal Lahir', value: s ? ttl2(d.tlSuami, d.tglSuami) : ttl2(d.tlIstri, d.tglIstri) },
    { label: 'Jenis Kelamin', value: s ? 'Laki-laki' : 'Perempuan' },
    { label: 'Warga Negara', value: s ? d.wnSuami : d.wnIstri },
    { label: 'Agama', value: 'Islam' },
    { label: 'Pekerjaan', value: s ? d.pekerjaanSuami : d.pekerjaanIstri },
    { label: 'Tempat Tinggal', value: s ? d.alamatSuami : d.alamatIstri },
    { label: 'Status Perkawinan', value: s ? d.statusSuami : d.statusIstri }
  ];
}

// Surat Tugas: PNS -> "Pangkat/Golongan : Penata Muda (III/a)"; PPPK -> "Golongan : IX" (PPPK tidak berpangkat).
// Dicari dengan indexOf, bukan /^pppk:/: sorotan pratinjau membangun surat dengan penanda tak
// terlihat di awal nilai (surat.js rentangKolom), dan label baris harus tetap sama.
function barisPangkat(d) {
  var v = String(d.pangkatGolongan || '');
  return v.indexOf('pppk:') !== -1 ? ['Golongan', v.replace('pppk:', '')] : ['Pangkat/Golongan', v];
}

// Nilai tanpa penanda tak terlihat pratinjau (U+2063/U+2064, lihat surat.js rentangKolom),
// untuk nilai pilihan yang dibandingkan, bukan ditampilkan apa adanya.
function polos(v) { return String(v == null ? '' : v).replace(/[\u2063\u2064]/g, ''); }

// NIP PNS (18 digit): digit 9-12 = tahun, 13-14 = bulan pengangkatan (TMT CPNS).
// Mengembalikan pesan bila digit itu tidak mungkin milik NIP PNS, atau null bila wajar.
// NI PPPK tertolak di sini: digit 13-14-nya bukan bulan (mis. "21" = frekuensi pengangkatan).
function cekNipPns(nip) {
  var s = String(nip || '').replace(/\D/g, '');
  var th = s.substr(8, 4), bl = s.substr(12, 2);
  if (+bl < 1 || +bl > 12) {
    return 'Bukan NIP PNS. Pilih Jenis ASN PPPK.';   // pesan ringkas (permintaan pemilik)
  }
  if (+th < 1960 || +th > new Date().getFullYear() + 1) {
    return 'Tahun pengangkatan di NIP tidak sah. Periksa NIP.';
  }
  return null;
}
// TMT dari NIP PNS -> {th, bl, tg} atau null bila bukan NIP PNS yang wajar.
function tmtDariNip(nip) {
  var s = String(nip || '').replace(/\D/g, '');
  if (s.length !== 18 || cekNipPns(s)) return null;
  return { th: +s.substr(8, 4), bl: +s.substr(12, 2), tg: 1 };
}

// Formulir cuti: masa kerja sampai tanggal surat, "04 Tahun 05 Bulan" (dua angka seperti contoh).
// PNS dihitung dari NIP, PPPK dari kolom TMT. Kosong bila belum bisa dihitung, termasuk bila Jenis ASN
// belum dipilih.
function masaKerja(d) {
  var awal = null, jenis = polos(d.jenisAsn);
  if (jenis === 'PPPK') {
    var t = String(d.tmtPppk || '').split('-');
    if (t.length === 3) awal = { th: +t[0], bl: +t[1], tg: +t[2] };
  } else if (jenis === 'PNS') {
    awal = tmtDariNip(d.nipPegawai);
  }
  var a = String(d.tanggal || KUAUtil.todayISO()).split('-');
  if (!awal || a.length !== 3) return '';
  var bulan = (+a[0] * 12 + +a[1]) - (awal.th * 12 + awal.bl) - (+a[2] < awal.tg ? 1 : 0);
  if (isNaN(bulan) || bulan < 0) return '';
  function dua(n) { return (n < 10 ? '0' : '') + n; }
  return dua(Math.floor(bulan / 12)) + ' Tahun ' + dua(bulan % 12) + ' Bulan';
}

// Formulir cuti: sisa cuti dari rekap (hanya di halaman form; surat.html tidak memuat rekap-cuti.js).
// Tahun rekap dicocokkan dengan tahun tanggal mulai cuti (atau tanggal surat bila belum diisi).
function rekapSisaCuti(d) {
  if (!window.KUARekapCuti) return null;
  // Skrip hanya memberi data bila nama & NIP cocok, jadi tanya setelah keduanya diisi.
  if (!/^\d{18}$/.test(String(d.nipPegawai || '')) || !String(d.nama || '').trim()) return { status: 'nip' };
  return KUARekapCuti.cari(d.nipPegawai, d.tglMulaiCuti || d.tanggal || KUAUtil.todayISO(), d.nama);
}
// Formulir cuti: Jenis ASN harus sesuai pegawainya.
// 1. Rekap cuti (didahulukan): kolom "Pangkat / Golongan", "III/a" = PNS, "IX" = PPPK; hanya bila nama & NIP
//    cocok dengan rekap.
// 2. Cadangan dari NIP (bila rekap tidak memberi jenis: NIP tidak ada di rekap, rekap tak terbaca / masih
//    dimuat, nama tidak cocok): PPPK dengan digit 13-14 = bulan (01-12) ditolak, karena itu bentuk NIP PNS.
//    NI PPPK berkode "21" di digit itu (rekap 2-12-2026: 40 dari 40). Arah PNS + NI PPPK: cekNipPns.
function cekJenisAsn(d, nip) {
  var jenis = d ? polos(d.jenisAsn) : '';
  if (!jenis) return null;
  var r = d.__t === 'formulir-cuti' ? rekapSisaCuti(d) : null;
  if (r && r.jenis) return r.jenis === jenis ? null : 'Di rekap cuti pegawai ini ' + r.jenis + '. Pilih Jenis ASN ' + r.jenis + '.';
  var bl = +String(nip || '').substr(12, 2);
  if (jenis === 'PPPK' && bl >= 1 && bl <= 12) return 'Ini NIP PNS. Pilih Jenis ASN PNS.';
  return null;
}

// Keterangan ringkas di atas kolom sisa cuti.
function infoSisaCuti(d) {
  var r = rekapSisaCuti(d) || { status: 'mati' };
  switch (r.status) {
    case 'ada': return { teks: 'Otomatis dari rekap cuti ' + r.tahun + '.', rincian: r.ditambah.length ? 'Sisa N dihitung sebelum cuti ini.' : '' };
    case 'nip': return { teks: 'Otomatis dari rekap cuti setelah Nama dan NIP diisi.', redup: true };
    case 'memuat': return { teks: 'Membaca rekap cuti...', redup: true };
    case 'tahunBeda': return { teks: 'Rekap cuti ' + r.tahun + ' belum ada. Isi manual.' };
    case 'tidakAda': return { teks: 'NIP tidak ada di rekap cuti. Isi manual.' };
    case 'namaBeda': return { teks: 'Nama dan NIP tidak cocok dengan rekap cuti.', peringatan: true };
    case 'gagal': return { teks: 'Rekap cuti tidak terbaca. Isi manual.' };
    default: return { teks: 'Isi manual.', redup: true };
  }
}

// Formulir cuti: lamanya cuti (hari kerja) dari kedua tanggal; 0 bila belum bisa dihitung.
function lamaCuti(d) {
  var h = KUAUtil.hariKerja(d.tglMulaiCuti, d.tglSelesaiCuti);
  return h && !h.tanpaData.length ? h.hari : 0;
}
// Keterangan di form (kolom info "Lamanya Cuti"): {teks, rincian, peringatan}.
// Ringkas (permintaan pemilik): "3 hari kerja" + "Tidak dihitung: Sabtu/Minggu, 14 Mei (libur), 15 Mei (cuti bersama)".
function infoLamaCuti(d) {
  var h = KUAUtil.hariKerja(d.tglMulaiCuti, d.tglSelesaiCuti);
  if (!h) return { teks: 'Otomatis dari tanggal cuti.', redup: true };
  if (h.tanpaData.length) return { peringatan: true, teks: 'Data libur ' + h.tanpaData.join(' dan ') + ' belum ada.' };
  var lewat = h.akhirPekan ? ['Sabtu/Minggu'] : [];
  h.dilewati.forEach(function (x) {
    var p = x.iso.split('-');
    lewat.push((+p[2]) + ' ' + KUAUtil.BULAN[+p[1] - 1] + ' (' + x.jenis + ')');
  });
  return {
    teks: h.hari + ' hari kerja',
    peringatan: !h.hari,
    rincian: lewat.length ? 'Tidak dihitung: ' + lewat.join(', ') + '.' : ''
  };
}

/* ---------------------------------------------------------------------------
 *  DAFTAR TEMPLATE
 * ------------------------------------------------------------------------- */
window.KUA_TEMPLATES = [
  {
    id: 'puskesmas-laki',
    nama: 'Pengantar Puskesmas Calon Pengantin Laki-laki',
    kategori: 'Pengantar Puskesmas',
    deskripsi: 'Permohonan pemeriksaan kesehatan & Surat Keterangan Sehat.',
    hal: 'Permohonan Pemeriksaan Kesehatan Calon Pengantin',
    formFields: ['nomor', 'tanggal', 'nama', 'nik', 'tempatLahir', 'tanggalLahir', 'pekerjaan', 'alamat'],
    yth: ['Kepala Puskesmas Kecamatan Longkib', 'di Tempat'],
    pembuka: 'Dengan hormat, bersama ini kami mohon agar yang membawa surat ini:',
    letterRows: BARIS_IDENTITAS,
    // Lanjutan kalimat pembuka setelah tabel data -> tidak menjorok.
    isi: { cls: 'tanpa-indent', text: 'dapat dilakukan pemeriksaan kesehatan dan diberikan Surat Keterangan Sehat sebagai salah satu syarat kelengkapan administrasi pernikahan.' },
    penutup: 'Demikian, atas kerja sama yang baik kami ucapkan terima kasih.'
  },
  {
    id: 'puskesmas-perempuan',
    nama: 'Pengantar Puskesmas Calon Pengantin Perempuan',
    kategori: 'Pengantar Puskesmas',
    deskripsi: 'Permohonan imunisasi TT & pemeriksaan kehamilan.',
    hal: 'Permohonan Imunisasi TT dan Pemeriksaan Kehamilan Calon Pengantin',
    formFields: ['nomor', 'tanggal', 'nama', 'nik', 'tempatLahir', 'tanggalLahir', 'pekerjaan', 'alamat'],
    yth: ['Kepala Puskesmas Kecamatan Longkib', 'di Tempat'],
    pembuka: 'Dengan hormat, bersama ini kami mohon agar yang membawa surat ini:',
    letterRows: BARIS_IDENTITAS,
    isi: { cls: 'tanpa-indent', text: 'dapat diberikan imunisasi TT dan diperiksa kehamilannya dengan hasil Negatif/Positif.' },
    penutup: 'Demikian, atas kerja sama yang baik kami ucapkan terima kasih.'
  },

  {
    id: 'dispensasi-nikah',
    nama: 'Permohonan Dispensasi Nikah (ke Camat)',
    kategori: 'Dispensasi',
    deskripsi: 'Permohonan dispensasi waktu pendaftaran nikah kepada Camat.',
    hal: 'Permohonan Dispensasi Nikah',
    // Alamat panjang + Format Srikandi (ruang tanda tangan 7 baris) tidak muat A4 -> kertas F4
    // otomatis, huruf tetap 12 pt (keputusan pemilik 26-11-2026).
    kertasF4BilaTumpah: true,
    formFields: [
      'nomor', 'tanggal',
      '#Calon Suami', 'namaSuami', 'nikSuami', 'tlSuami', 'tglSuami', 'alamatSuami',
      '#Calon Istri', 'namaIstri', 'nikIstri', 'tlIstri', 'tglIstri', 'alamatIstri',
      '#Jadwal', 'rencanaAkad'
    ],
    yth: ['Camat Longkib', 'di Tempat'],
    pembuka: 'Dengan hormat, sehubungan dengan adanya permohonan pendaftaran nikah dari warga atas nama:',
    letterRows: [
      { heading: 'Calon Suami' },
      { label: 'Nama', value: function (d) { return d.namaSuami; } },
      { label: 'NIK', value: function (d) { return d.nikSuami; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return ttl2(d.tlSuami, d.tglSuami); } },
      { label: 'Alamat', value: function (d) { return d.alamatSuami; } },
      { heading: 'Calon Istri' },
      { label: 'Nama', value: function (d) { return d.namaIstri; } },
      { label: 'NIK', value: function (d) { return d.nikIstri; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return ttl2(d.tlIstri, d.tglIstri); } },
      { label: 'Alamat', value: function (d) { return d.alamatIstri; } },
      { gap: true },
      { label: 'Rencana Akad Nikah', value: function (d) { return KUAUtil.tglIndo(d.rencanaAkad); } }
    ],
    isi: [
      'Bersama ini kami sampaikan bahwa pendaftaran nikah yang diajukan oleh pasangan tersebut belum memenuhi ketentuan minimal waktu pendaftaran, yaitu 10 hari kerja sebelum pelaksanaan akad nikah, sebagaimana diatur dalam ketentuan administrasi pernikahan di Kantor Urusan Agama.',
      'Namun, mengingat adanya alasan yang bersifat mendesak, kami mohon kepada Bapak Camat untuk dapat kiranya memberikan persetujuan dispensasi agar proses pencatatan pernikahan dapat dilanjutkan.'
    ],
    penutup: 'Demikian, atas perhatian dan kerja sama yang baik kami ucapkan terima kasih.'
  },

  {
    id: 'n7-penolakan-kehendak',
    nama: 'Formulir Penolakan Kehendak Nikah Rujuk (Model N7)',
    kategori: 'Lampiran Kep. Dirjen Bimas Islam',
    deskripsi: 'Pemberitahuan kekurangan syarat atau penolakan kehendak nikah/rujuk.',

    // --- Tata letak formulir (Kepdirjen Bimas Islam 473/2020), bukan bentuk surat PMA ---
    formLayout: true,                                   // kop tengah tanpa logo & tanpa garis
    nipPenandaTangan: true,                             // NIP di bawah nama penanda tangan
    lampiranRef: ['Lampiran XI', 'Keputusan Dirjen Bimas Islam No. 473 Tahun 2020'],
    judulFormulir: 'Formulir Penolakan Kehendak Nikah Rujuk',
    modelKode: 'Model N 7',
    kopBaris: ['KANTOR URUSAN AGAMA', 'KECAMATAN LONGKIB', 'KOTA SUBULUSSALAM'],
    tanggalTanpaKota: true,                             // tanggal saja, tanpa "Longkib,"

    formFields: [
      'nomor', 'tanggal', 'jenis', 'calonPengantinWali',
      'calonSuami', 'calonIstri',
      '#Syarat bila DAPAT dilaksanakan', 'syaratDapat',
      '#Alasan bila DITOLAK', 'syaratTolak'
    ],

    // Baris tambahan di blok nomor (selain "Nomor")
    metaRows: [
      { label: 'Lampiran', value: '1 (Satu) Berkas' },
      { label: 'Perihal', value: function (d) { return 'Pemberitahuan kekurangan syarat penolakan kehendak ' + (d.jenis || ''); } }
    ],

    tujuan: [
      'Kepada Yth,',
      'Calon Pengantin / Wali',
      function (d) { return d.calonPengantinWali; },
      'Di',
      'Tempat'
    ],
    salam: false,
    pembuka: function (d) {
      return 'Dengan hormat, setelah dilakukan pemeriksaan terhadap persyaratan pendaftaran pernikahan ' +
        'yang diatur dalam perundang-undangan bahwa permohonan pendaftaran ' + (d.jenis || '') +
        ' Saudara ' + (d.calonSuami || '') + ' dengan Saudari ' + (d.calonIstri || '') +
        ' diberitahukan sebagai berikut:';
    },

    // Dua blok pilihan. Daftar diambil dari field tipe 'list'; hanya baris yang diisi yang
    // ditampilkan, blok tanpa isi disembunyikan, dan blok yang tampil otomatis bertanda ☑.
    checklist: [
      { heading: 'Pernikahan dapat dilaksanakan dengan melengkapi persyaratan :', listKey: 'syaratDapat' },
      { heading: 'Tidak dapat dilaksanakan (ditolak) karena tidak melengkapi persyaratan berupa :', listKey: 'syaratTolak' }
    ],

    penutup: 'Demikian agar menjadi maklum.',
    wassalam: true                                      // tampilkan "Wassalam," di atas blok tanda tangan
  },

  {
    id: 'rekomendasi-nikah',
    nama: 'Rekomendasi Nikah (Model N10)',
    kategori: 'Lampiran Kep. Dirjen Bimas Islam',   // sekelompok dengan N7, tepat di bawahnya
    deskripsi: 'Rekomendasi bagi calon pengantin dari Longkib yang akan menikah di wilayah KUA lain.',
    placeholder: { nomor: 'contoh: B-1172/KUA.01.23.05/PW.00/11/2026', kuaAkad: 'contoh: Medan Marelan, Kota Medan' },

    // Bentuk mengikuti contoh Model N10 dari SIMKAH (keputusan pemilik 26-11-2026), bukan tata
    // letak surat dinas PMA: "Model N10" kanan atas, tanggal tanpa kota sebaris Nomor,
    // Nomor Pendaftaran, "Yth." sebaris sendiri, kalimat pengantar tebal.
    kelas: 'n10',
    modelKode: 'Model N10',
    tanggalTanpaKota: true,
    hurufKecil: true,           // 11 pt seperti Ikrar (keputusan pemilik 26-11-2026): 12 pt selalu F4
    kertasF4BilaTumpah: true,   // data sangat panjang: kertas F4 bila tidak muat A4 (huruf tetap 11 pt)
    metaRows: [
      { label: 'Nomor Pendaftaran', value: function (d) { return d.nomorPendaftaran; } },
      { label: 'Lampiran', value: '1 Berkas' },
      { label: 'Perihal', value: 'Rekomendasi', tebal: true }
    ],
    tujuan: [
      'Yth.',
      'Kepala KUA Kecamatan/PPN Perwakilan RI',
      function (d) { return 'KUA ' + kuaAkadBersih(d); }
    ],

    formFields: [
      'nomor', 'tanggal', 'nomorPendaftaran', 'kuaAkad', 'asalCatin',
      '#Calon Suami', 'nikSuami', 'namaSuami', 'tlSuami', 'tglSuami', 'binSuami', 'pekerjaanSuami',
      'wnSuami', 'statusSuami', 'alamatSuami',
      '#Calon Istri', 'nikIstri', 'namaIstri', 'tlIstri', 'tglIstri', 'bintiIstri', 'pekerjaanIstri',
      'wnIstri', 'statusIstri', 'alamatIstri'
    ],

    // Blok pertama = calon pengantin yang datang ke KUA Longkib (suami atau istri),
    // blok kedua = pasangannya yang tinggal di wilayah KUA tujuan.
    letterRows: function (d) {
      var pertama = d.asalCatin === 'istri' ? 'istri' : 'suami';
      var kedua = pertama === 'suami' ? 'istri' : 'suami';
      function jk(p) { return p === 'suami' ? 'Laki-laki' : 'Perempuan'; }
      return [{
        heading: 'Berdasarkan Peraturan Menteri Agama Nomor 30 Tahun 2024 tentang Pencatatan Pernikahan, ' +
          'telah datang ke kantor kami seorang ' + jk(pertama)
      }].concat(barisCatinN10(d, pertama),
        [{ heading: 'Akan melaksanakan pernikahan di wilayah Saudara dengan seorang ' + jk(kedua) }],
        barisCatinN10(d, kedua));
    },

    isi: {
      cls: 'tanpa-indent tebal',
      text: 'Berdasarkan persyaratan yang telah ditentukan dalam PMA Nomor 30 Tahun 2024, kami lampirkan ' +
        'persyaratan permohonan pendaftaran kehendak pernikahan.'
    }
  },

  {
    id: 'keterangan-bimwin',
    nama: 'Surat Keterangan Sudah Mengikuti Bimbingan Catin',
    kategori: 'Surat Keterangan',
    deskripsi: 'Keterangan telah mengikuti Bimbingan Perkawinan (BIMWIN) bagi calon pengantin.',
    placeholder: { nomor: 'contoh: 12/KUA.01.23.05/PW.01/SKet/11/2026' },

    jenisNaskah: 'Surat Keterangan',
    judulSurat: 'Sudah Mengikuti Bimbingan Perkawinan',
    tanggalDiTtd: true,
    nipPenandaTangan: true,   // baris NIP penanda tangan di badan surat

    formFields: [
      'nomor', 'tanggal', 'pihak',
      '#Data Calon Pengantin', 'nama', 'nik', 'tempatLahir', 'tanggalLahir',
      'agama', 'pekerjaan', 'alamat',
      '#Pelaksanaan Bimbingan', 'tanggalBimwin'
    ],

    pembuka: 'Yang bertanda tangan di bawah ini,',

    // Blok pertama = identitas penanda tangan (ikut pilihan Kepala/Plh di form),
    // blok kedua = identitas calon pengantin.
    letterRows: BARIS_PENANDA_TANGAN.concat([
      { text: function (d) { return 'dengan ini menerangkan bahwa ' + pihakKecil(d) + ':'; } },
      { label: 'Nama', value: function (d) { return d.nama; } },
      { label: 'NIK', value: function (d) { return d.nik; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return KUAUtil.tempatTanggalLahir(d); } },
      { label: 'Agama', value: function (d) { return d.agama; } },
      { label: 'Pekerjaan', value: function (d) { return d.pekerjaan; } },
      { label: 'Alamat', value: function (d) { return d.alamat; } }
    ]),

    isi: function (d) {
      return 'Benar bahwa ' + pihakKecil(d) + ' tersebut di atas telah mengikuti ' +
        'BIMBINGAN PERKAWINAN (BIMWIN) bagi calon pengantin yang diselenggarakan oleh ' +
        'Kantor Urusan Agama Kecamatan Longkib, Kota Subulussalam, pada hari ' +
        KUAUtil.hariIndo(d.tanggalBimwin) + ' tanggal ' + KUAUtil.tglIndo(d.tanggalBimwin) + '.';
    },
    penutup: 'Demikian surat keterangan ini dibuat untuk digunakan sebagai persyaratan ' +
      'kelengkapan administrasi pernikahan.'
  },

  {
    id: 'keterangan-memeluk-islam',
    nama: 'Surat Keterangan Memeluk Agama Islam',
    kategori: 'Surat Keterangan',
    deskripsi: 'Keterangan bahwa seseorang telah memeluk agama Islam dengan mengucapkan dua kalimat syahadat.',
    placeholder: { nomor: 'contoh: 13/KUA.01.23.05/BA.01/SKet/11/2026' },

    jenisNaskah: 'Surat Keterangan',
    judulSurat: 'Memeluk Agama Islam',
    tanggalDiTtd: true,
    nipPenandaTangan: true,   // baris NIP penanda tangan di badan surat

    formFields: [
      'nomor', 'tanggal',
      '#Data yang Bersangkutan', 'nama', 'nik', 'tempatLahir', 'tanggalLahir',
      'jenisKelamin', 'agamaSebelumnya', 'pekerjaan', 'alamat',
      '#Pengucapan Dua Kalimat Syahadat', 'tanggalSyahadat', 'tempatSyahadat',
      'pembimbingSyahadat', 'saksiSyahadat'
    ],

    pembuka: 'Yang bertanda tangan di bawah ini,',
    letterRows: BARIS_PENANDA_TANGAN.concat([
      { text: 'dengan ini menerangkan bahwa:' },
      { label: 'Nama', value: function (d) { return d.nama; } },
      { label: 'NIK', value: function (d) { return d.nik; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return KUAUtil.tempatTanggalLahir(d); } },
      { label: 'Jenis Kelamin', value: function (d) { return d.jenisKelamin; } },
      { label: 'Agama Sebelumnya', value: function (d) { return d.agamaSebelumnya; } },
      { label: 'Pekerjaan', value: function (d) { return d.pekerjaan; } },
      { label: 'Alamat', value: function (d) { return d.alamat; } },
      {
        text: 'Berdasarkan data yang diterima Kantor Urusan Agama Kecamatan Longkib, yang bersangkutan ' +
          'telah memeluk agama Islam dengan mengucapkan dua kalimat syahadat pada:',
        indent: true
      },
      // Nama hari dihitung otomatis dari tanggal, jadi tidak bisa salah hari.
      { label: 'Hari/Tanggal', value: function (d) { return KUAUtil.hariIndo(d.tanggalSyahadat) + ', ' + KUAUtil.tglIndo(d.tanggalSyahadat); } },
      { label: 'Tempat', value: function (d) { return d.tempatSyahadat; } },
      { label: 'Dibimbing oleh', value: function (d) { return d.pembimbingSyahadat; } },
      {
        label: 'Saksi-saksi', value: function (d) {
          return daftar(d.saksiSyahadat).map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n');
        }
      }
    ]),

    isi: 'Dengan demikian, terhitung sejak tanggal tersebut yang bersangkutan dinyatakan telah BERAGAMA ISLAM.',
    penutup: 'Demikian surat keterangan ini dibuat untuk digunakan sebagaimana mestinya.'
  },

  {
    id: 'ikrar-taukil-wali',
    nama: 'Surat Ikrar Taukil Wali',
    kategori: 'Pernikahan',
    deskripsi: 'Ikrar wali nasab yang berhalangan hadir, mewakilkan akad nikah kepada KUA tempat akad.',
    placeholder: { nomor: 'contoh: B/160/KUA.01.23.05/PW.01/11/2026' },
    compact: true,
    hurufKecil: true,   // bukan naskah dinas KUA (yang berikrar adalah wali); 11 pt agar muat 1 halaman
    kertasF4BilaTumpah: true, // isi tidak muat 1 halaman A4 -> kertas F4/Folio (huruf tidak dikecilkan)

    jenisNaskah: 'Surat Ikrar Taukil Wali',

    formFields: [
      'nomor', 'tanggal',
      '#Wali Nasab (yang berikrar)', 'namaWali', 'binWali', 'nikWali', 'tlWali', 'tglWali',
      'kwnWali', 'pekerjaanWali', 'alamatWali', 'hubunganWali',
      '#Calon Pengantin Perempuan', 'namaIstri', 'bintiIstri', 'nikIstri', 'tlIstri', 'tglIstri',
      'kwnIstri', 'pekerjaanIstri', 'alamatIstri',
      '#Calon Suami & Akad', 'calonSuami', 'binSuami', 'kuaAkad', 'mahar', 'pembayaranMahar',
      '#Saksi I', 'saksi1Nama', 'saksi1Nik', 'saksi1Umur', 'saksi1Alamat',
      '#Saksi II', 'saksi2Nama', 'saksi2Nik', 'saksi2Umur', 'saksi2Alamat'
    ],

    pembuka: 'Yang bertanda tangan di bawah ini:',
    letterRows: [
      { label: 'Nama Lengkap', value: function (d) { return d.namaWali; } },
      { label: 'Bin', value: function (d) { return d.binWali; } },
      { label: 'NIK', value: function (d) { return d.nikWali; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return ttl2(d.tlWali, d.tglWali); } },
      { label: 'Kewarganegaraan', value: function (d) { return d.kwnWali; } },
      { label: 'Agama', value: 'Islam' },
      { label: 'Pekerjaan', value: function (d) { return d.pekerjaanWali; } },
      { label: 'Alamat', value: function (d) { return d.alamatWali; } },
      { text: function (d) { return 'adalah wali nasab (' + hubunganWali(d).teks + ') dari seorang perempuan:'; } },
      { label: 'Nama Lengkap', value: function (d) { return d.namaIstri; } },
      { label: 'Binti', value: function (d) { return d.bintiIstri; } },
      { label: 'NIK', value: function (d) { return d.nikIstri; } },
      { label: 'Tempat, Tanggal Lahir', value: function (d) { return ttl2(d.tlIstri, d.tglIstri); } },
      { label: 'Kewarganegaraan', value: function (d) { return d.kwnIstri; } },
      { label: 'Agama', value: 'Islam' },
      { label: 'Pekerjaan', value: function (d) { return d.pekerjaanIstri; } },
      { label: 'Alamat', value: function (d) { return d.alamatIstri; } }
    ],

    isi: [
      { cls: 'tanpa-indent', text: 'Oleh karena saya berhalangan hadir pada pelaksanaan akad nikah, dengan ini saya berikrar di hadapan saksi-saksi bahwa:' },
      {
        cls: 'ikrar', text: function (d) {
          return '“Saya mewakilkan kepada Kepala atau Penghulu Kantor Urusan Agama Kecamatan ' + kuaAkadBersih(d) +
            ', atau orang yang ditunjuk oleh Kepala Kantor Urusan Agama tersebut, untuk menikahkan ' +
            hubunganWali(d).sebutan + ' yang namanya tersebut di atas dengan seorang laki-laki bernama ' +
            d.calonSuami + ' bin ' + d.binSuami + ' dengan mahar ' + String(d.mahar || '').replace(/[.,;\s]+$/, '') +
            ' ' + String(d.pembayaranMahar || '').toLowerCase() + '.”';
        }
      }
    ],
    penutup: 'Demikian ikrar taukil wali ini saya buat dengan sebenarnya, tanpa paksaan dari pihak mana pun, ' +
      'di hadapan 2 (dua) orang saksi yang namanya tersebut di bawah ini.',

    // Tanda tangan: [Mengetahui Kepala KUA | Wali + meterai], lalu [Saksi I | Saksi II].
    ttdHTML: function (d, h) {
      // Mengikuti SURAT WAKILAH.docx: judul "SAKSI-SAKSI IKRAR:", lalu per saksi data diri dan
      // label "Tanda Tangan Saksi I:" di atas ruang tanda tangan (tanpa label, nama di bawah
      // terlihat seperti tanpa keterangan).
      function saksi(no, nama, nik, umur, alamat) {
        return '<div class="ttd-cell">' +
          '<div class="saksi-judul">Saksi ' + no + '</div>' +
          h.tabel([['Nama', nama], ['NIK', nik], ['Umur', umur ? umur + ' Tahun' : ''], ['Alamat', alamat]], 'saksi-data') +
          '<div class="saksi-ttd">Tanda Tangan Saksi ' + no + ':</div>' +
          '<div class="space"></div>' +
          '<div class="nama">' + h.esc(nama) + '</div></div>';
      }
      return '<div class="ttd-grid">' +
          '<div class="ttd-cell"><div class="ttd-head">Mengetahui,<br />' + h.jabatanHTML(h.ttd) + '</div>' +
            h.ruangTtd() + '<div>' + h.namaHTML(h.ttd) + '</div></div>' +
          '<div class="ttd-cell"><div class="ttd-head">' + h.esc(h.tglTeks) + '<br />Yang Berikrar (Wali Nasab),</div>' +
            '<div class="space meterai-slot"><span class="meterai">Meterai<br />Rp10.000</span></div>' +
            '<div class="nama">' + h.esc(d.namaWali) + '</div></div>' +
        '</div>' +
        '<div class="saksi-blok">' +
          '<div class="saksi-ikrar-judul">SAKSI-SAKSI IKRAR:</div>' +
          '<div class="ttd-grid saksi">' +
            saksi('I', d.saksi1Nama, d.saksi1Nik, d.saksi1Umur, d.saksi1Alamat) +
            saksi('II', d.saksi2Nama, d.saksi2Nik, d.saksi2Umur, d.saksi2Alamat) +
          '</div>' +
        '</div>';
    }
  },

  {
    id: 'rekomendasi-simas',
    nama: 'Rekomendasi Bantuan Masjid (SIMAS)',
    kategori: 'Kemasjidan',
    deskripsi: 'Rekomendasi bagi masjid terdaftar di SIMAS untuk mengajukan bantuan pembangunan/rehabilitasi.',
    placeholder: { nomor: 'contoh: 154/KUA.01.23.05/BA.03.2/Rek/10/2026' },

    jenisNaskah: 'Rekomendasi',
    judulSurat: function (d) { return 'Pengajuan Bantuan ' + (d.jenisBantuan || '') + ' Masjid'; },
    tanggalDiTtd: true,
    nipPenandaTangan: true,   // baris NIP penanda tangan di badan surat

    formFields: [
      'nomor', 'tanggal',
      '#Data Masjid', 'namaMasjid', 'idMasjid', 'tipologi', 'alamatMasjid', 'jenisBantuan',
      '#Dasar Rekomendasi', 'dasarRekomendasi'
    ],

    // PMA 12/2026: batang tubuh rekomendasi memuat Dasar dan Menimbang.
    // Dasar diisi staf (opsional); Menimbang disusun otomatis dari data masjid.
    konsiderans: [
      { label: 'Dasar', items: function (d) { return daftar(d.dasarRekomendasi); } },
      {
        label: 'Menimbang', gaya: 'huruf', items: function (d) {
          return [
            'bahwa Masjid ' + d.namaMasjid + ' telah terdaftar pada Sistem Informasi Masjid (SIMAS) ' +
              'Kementerian Agama dengan Nomor ID ' + d.idMasjid,
            'bahwa masjid tersebut berada di wilayah kerja Kantor Urusan Agama Kecamatan Longkib, Kota Subulussalam'
          ];
        }
      }
    ],

    pembuka: 'Yang bertanda tangan di bawah ini:',
    letterRows: BARIS_PENANDA_TANGAN.concat([
      { text: 'Dengan ini memberikan rekomendasi kepada:' },
      { label: 'Nama Masjid', value: function (d) { return d.namaMasjid; } },
      { label: 'Nomor ID Masjid', value: function (d) { return d.idMasjid; } },
      { label: 'Tipologi', value: function (d) { return d.tipologi; } },
      { label: 'Alamat', value: function (d) { return d.alamatMasjid; } }
    ]),

    isi: {
      cls: 'tanpa-indent', text: function (d) {
        return 'Untuk mengajukan permohonan bantuan dana ' + String(d.jenisBantuan || '').toLowerCase() +
          ' masjid melalui Sistem Informasi Masjid (SIMAS) Kementerian Agama dalam rangka meningkatkan ' +
          'kualitas sarana dan prasarana rumah ibadah bagi masyarakat muslim di sekitarnya.';
      }
    },
    penutup: 'Demikian rekomendasi ini dibuat untuk dipergunakan seperlunya.'
  },

  {
    id: 'surat-tugas-penyuluh',
    nama: 'Surat Tugas Penyuluh Agama Islam',
    kategori: 'Kepegawaian',
    deskripsi: 'Penugasan seorang Penyuluh Agama Islam (PNS atau PPPK) oleh Kepala KUA.',
    placeholder: {
      nomor: 'contoh: B/123/KUA.01.23.05/[kode klasifikasi]/12/2026',
      nama: 'Nama lengkap, boleh dengan gelar'
    },

    // Dari contoh "surat Tugas Penyuluh.docx" (1-12-2026), disusun ulang dalam bentuk surat tugas:
    // Menimbang, Dasar, "Memberi Tugas", Kepada, Untuk. Menimbang & Dasar tetap (keputusan pemilik);
    // tugas diisi staf. Semua blok memakai `konsiderans` (label : isi), lihat surat.js.
    jenisNaskah: 'Surat Tugas',
    tanggalDiTtd: true,
    // Jumlah tugas bebas: bila daftar panjang tidak muat A4, kertas otomatis F4 (huruf tetap 12 pt).
    kertasF4BilaTumpah: true,

    formFields: [
      'nomor', 'tanggal',
      '#Penyuluh yang Ditugaskan', 'nama', 'nipPegawai', 'pangkatGolongan', 'jabatanPegawai',
      '#Penugasan', 'tugas'
    ],

    konsiderans: [
      {
        label: 'Menimbang', gaya: 'huruf', items: [
          'bahwa dalam rangka meningkatkan kualitas bimbingan dan penyuluhan agama Islam kepada masyarakat ' +
            'di wilayah Kecamatan Longkib, Kota Subulussalam, perlu menugaskan Penyuluh Agama Islam',
          'bahwa yang namanya tercantum dalam surat tugas ini dipandang cakap dan mampu untuk melaksanakan tugas tersebut'
        ]
      },
      {
        // Diperiksa 1-12-2026: PermenPANRB 9/2021 masih berlaku (dicabut sebagian oleh PermenPANRB
        // 1/2023); PMA 24/2024 menggantikan PMA 34/2016 jo. PMA 22/2021 tentang Ortaker KUA.
        label: 'Dasar', items: [
          'Peraturan Menteri Pendayagunaan Aparatur Negara dan Reformasi Birokrasi Nomor 9 Tahun 2021 ' +
            'tentang Jabatan Fungsional Penyuluh Agama',
          'Peraturan Menteri Agama Nomor 24 Tahun 2024 tentang Organisasi dan Tata Kerja Kantor Urusan Agama'
        ]
      },
      { tengah: 'Memberi Tugas' },
      {
        label: 'Kepada', baris: function (d) {
          return [['Nama', d.nama], ['NIP', d.nipPegawai], barisPangkat(d), ['Jabatan', d.jabatanPegawai]];
        }
      },
      // Tetap tampil walau belum diisi, agar staf melihat tempat daftar tugas di pratinjau.
      { label: 'Untuk', items: function (d) { return daftar(d.tugas); }, selaluTampil: true }
    ],

    penutup: 'Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab ' +
      'dan dipergunakan sebagaimana mestinya.'
  },

  {
    id: 'formulir-cuti',
    nama: 'Formulir Permintaan dan Pemberian Cuti',
    kategori: 'Kepegawaian',
    deskripsi: 'Formulir cuti pegawai KUA (PNS atau PPPK) kepada Kepala Kantor Kementerian Agama Kota Subulussalam.',
    placeholder: { nama: 'Nama lengkap, boleh dengan gelar', namaPlhKua: 'Nama lengkap dengan gelar' },

    // Bentuk formulir BKN mengikuti contoh "Formulir Cuti.docx" (1-12-2026): tanpa kop, delapan
    // bagian bertabel. Bukan naskah dinas PMA, jadi disusun sendiri lewat `susun` (lihat surat.js).
    // Keputusan pemilik: A4, Arial 10 pt (contoh F4 9 pt); F4 otomatis bila isi tidak muat.
    // Lamanya cuti = hari kerja dari kedua tanggal (tidak diketik), lihat lamaCuti().
    kelas: 'cuti',
    tepi: 'cuti',               // ruang tepi formulir cuti (@page cuti di surat.css)
    kertasF4BilaTumpah: true,
    // Tiga tanda tangan basah (pegawai, atasan, Kepala Kantor): kode TTE Srikandi tidak berlaku.
    tanpaSrikandi: true,
    // Saat formulir dipilih: jawaban rekap cuti (per NIP, web app Apps Script) mengisi ulang kolom otomatis.
    saatDipilih: function (segarkan) { if (window.KUARekapCuti) KUARekapCuti.pasang(segarkan); },

    formFields: [
      'tanggal',
      '#Data Pegawai', 'nama', 'jenisAsn', 'nipPegawai', 'tmtPppk', 'jabatanCuti',
      '#Cuti yang Diambil', 'jenisCuti', 'alasanCuti', 'tglMulaiCuti', 'tglSelesaiCuti', 'lamaCutiInfo',
      '#Catatan Cuti Tahunan (sisa hari)', 'sisaCutiInfo', 'sisaCutiN2', 'sisaCutiN1', 'sisaCutiN',
      '#Selama Menjalankan Cuti', 'alamatCuti', 'telpCuti',
      // Atasan langsung = Kepala KUA atau Plh (bagian VII).
      '#Pertimbangan Atasan Langsung', 'penandatangan', 'namaPlhKua', 'nipPlhKua',
      // Pejabat berwenang = Kepala Kantor Kemenag Kota atau Plh-nya (bagian VIII).
      '#Keputusan Pejabat yang Berwenang', 'pejabatCuti', 'namaPlhKankemenag', 'nipPlhKankemenag'
    ],

    susun: function (d, h) {
      var e = h.esc;
      var JENIS = window.KUA_FIELDS.jenisCuti.options;
      function tabel(lebar, isi) {
        return '<table class="cuti"><colgroup>' +
          lebar.map(function (w) { return '<col style="width:' + w + '%" />'; }).join('') +
          '</colgroup>' + isi + '</table>';
      }
      function bagian(teks, kolom) { return '<tr><td colspan="' + kolom + '">' + e(teks) + '</td></tr>'; }
      // √ menggantikan nilai pilihan di dalam penanda pratinjau, jadi sorotan kolom Jenis Cuti jatuh di centangnya.
      function centang(jenis) { return polos(d.jenisCuti) === jenis ? String(d.jenisCuti).replace(jenis, '√') : ''; }
      // Isian kosong diganti spasi tak terputus (tak tampak saat dicetak) sepanjang `n`, agar sorotan
      // pratinjau jatuh di tempat isian itu, bukan di kata sebelumnya. Penanda pratinjau (U+2063/U+2064)
      // tetap mengapit spasinya (lihat surat.js rangeDari).
      function isian(v, n, ubah) {
        if (polos(v)) return (ubah || e)(v);
        var s = String(v == null ? '' : v), i = s.indexOf('\u2064'), ruang = new Array(n + 1).join('\u00a0');
        return i === -1 ? ruang : s.slice(0, i) + ruang + s.slice(i);
      }
      // Sisa cuti: "6 Hari"; "-" (belum berhak, mis. PPPK baru di rekap) ditulis apa adanya.
      function sisa(v) { return polos(v) === '-' ? e(v) : polos(v) ? e(v) + ' Hari' : isian(v, 4); }
      function ttd(jabatan, nama, nip) {
        return '<div class="cuti-ttd">' + jabatan.map(e).join('<br />') + '<div class="space"></div>' +
          isian(nama, 24) + '<br />NIP. ' + isian(KUAUtil.nipSaja(nip), 18) + '</div>';
      }
      var n = lamaCuti(d);   // hari kerja dari kedua tanggal
      var lama = n > 0 ? n + ' (' + KUAUtil.terbilang(n) + ')' : '';
      // Nama pejabat DENGAN gelar & tempat "Subulussalam" mengikuti contoh (keputusan pemilik 1-12-2026).
      var atasan = h.ttd;
      var daftarPejabat = window.KUA_CONFIG.pejabatCuti || [];
      var pejabat = daftarPejabat.filter(function (p) { return p.id === polos(d.pejabatCuti); })[0] || daftarPejabat[0] || {};
      var plh = pejabat.id === 'plh';   // Plh. Kepala Kantor: nama & NIP diketik staf
      var jenisBaris = '';
      for (var i = 0; i < JENIS.length; i += 2) {
        jenisBaris += '<tr><td>' + (i + 1) + '. ' + e(JENIS[i]) + '</td><td class="tengah">' + centang(JENIS[i]) + '</td>' +
          '<td>' + (i + 2) + '. ' + e(JENIS[i + 1]) + '</td><td class="tengah">' + centang(JENIS[i + 1]) + '</td></tr>';
      }
      var PUTUSAN = '<tr><td>DISETUJUI</td><td>PERUBAHAN ****</td><td>DITANGGUHKAN ****</td><td>TDK DISETUJUI ****</td></tr>' +
        '<tr class="ruang-putusan"><td></td><td></td><td></td><td></td></tr>';

      return '<div class="cuti-tujuan">Subulussalam, ' + e(KUAUtil.tglIndo(d.tanggal)) + '<br />Kepada<br />' +
          'Yth. Kepala Kantor Kementerian Agama Kota Subulussalam<br />di<br />Subulussalam</div>' +
        '<div class="cuti-judul">FORMULIR PERMINTAAN DAN PEMBERIAN CUTI</div>' +
        tabel([13, 47, 14, 26], bagian('I. DATA PEGAWAI', 4) +
          '<tr><td>Nama</td><td>' + isian(d.nama, 24) + '</td><td>NIP</td><td>' + isian(d.nipPegawai, 18) + '</td></tr>' +
          '<tr><td>Jabatan</td><td>' + isian(d.jabatanCuti, 24) + '</td><td>Masa Kerja</td><td>' + e(masaKerja(d)) + '</td></tr>' +
          '<tr><td>Unit Kerja</td><td colspan="3">Kantor Urusan Agama Kecamatan Longkib</td></tr>') +
        tabel([36, 12, 40, 12], bagian('II. JENIS CUTI YANG DIAMBIL', 4) + jenisBaris) +
        tabel([100], bagian('III. ALASAN CUTI', 1) + '<tr><td>' + isian(d.alasanCuti, 24, h.nl2br) + '</td></tr>') +
        tabel([23, 15, 16, 20, 6, 20], bagian('IV. LAMANYA CUTI', 6) +
          '<tr><td>Selama ' + lama + '</td><td>Hari</td><td>Mulai tanggal</td>' +
          '<td>' + isian(KUAUtil.tglIndo(d.tglMulaiCuti), 10) + '</td><td class="tengah">s/d</td>' +
          '<td>' + isian(KUAUtil.tglIndo(d.tglSelesaiCuti), 10) + '</td></tr>') +
        tabel([9, 10, 17, 50, 14], bagian('V. CATATAN CUTI ***', 5) +
          '<tr><td colspan="3">1. CUTI TAHUNAN</td><td>2. CUTI BESAR</td><td></td></tr>' +
          '<tr><td>Tahun</td><td>Sisa</td><td>Keterangan</td><td>3. CUTI SAKIT</td><td></td></tr>' +
          '<tr><td>N-2</td><td>' + sisa(d.sisaCutiN2) + '</td><td></td><td>4. CUTI MELAHIRKAN</td><td></td></tr>' +
          '<tr><td>N-1</td><td>' + sisa(d.sisaCutiN1) + '</td><td></td><td>5. CUTI KARENA ALASAN PENTING</td><td></td></tr>' +
          '<tr><td>N</td><td>' + sisa(d.sisaCutiN) + '</td><td></td><td>6. CUTI DI LUAR TANGGUNGAN NEGARA</td><td></td></tr>') +
        tabel([30, 22, 48], bagian('VI. ALAMAT SELAMA MENJALANKAN CUTI', 3) +
          '<tr><td></td><td>Telp</td><td></td></tr>' +
          '<tr><td>' + isian(d.alamatCuti, 20, h.nl2br) + '</td><td>' + isian(d.telpCuti, 12) + '</td>' +
          '<td class="tengah">' + ttd(['Hormat saya,'], d.nama, d.nipPegawai) + '</td></tr>') +
        tabel([25, 25, 25, 25], bagian('VII. PERTIMBANGAN ATASAN LANGSUNG **', 4) + PUTUSAN +
          '<tr><td class="tanpa-garis" colspan="2"></td><td colspan="2" class="tengah">' +
            // Plh (manual): nama & NIP ketikan staf sudah diisikan KUAUtil.ttdAktif.
            ttd(atasan.jabatan || [], atasan.manual ? atasan.nama : (atasan.namaGelar || atasan.nama), atasan.nip) +
            '</td></tr>') +
        tabel([25, 25, 25, 25], bagian('VIII. KEPUTUSAN PEJABAT YANG BERWENANG MEMBERIKAN CUTI ***', 4) + PUTUSAN +
          '<tr><td class="tanpa-garis" colspan="2"></td><td colspan="2" class="tengah">' +
            ttd(pejabat.jabatan || [], plh ? d.namaPlhKankemenag : pejabat.nama,
              plh ? d.nipPlhKankemenag : pejabat.nip) + '</td></tr>');
    }
  }
];

/* ---------------------------------------------------------------------------
 *  Pilihan penanda tangan (Kepala / Plh) ditambahkan otomatis ke akhir form
 *  SETIAP surat, jadi template baru tidak perlu menyebutnya di formFields.
 *  Kecuali template yang memaksa penanda tangan sendiri lewat properti `ttd`.
 * ------------------------------------------------------------------------- */
window.KUA_TEMPLATES.forEach(function (t) {
  if (t.ttd) return;
  var ff = t.formFields || (t.formFields = []);
  // Nama Plh muncul hanya saat "Plh." dipilih (tampilBila). NIP Plh hanya diminta di surat yang mencetak
  // NIP penanda tangan (`nipPenandaTangan`); PMA: blok tanda tangan tanpa NIP (keputusan pemilik).
  if (ff.indexOf('penandatangan') === -1) {
    ff.push('#Penanda Tangan', 'penandatangan', 'namaPlhKua');
    if (t.nipPenandaTangan) ff.push('nipPlhKua');
  }
});
