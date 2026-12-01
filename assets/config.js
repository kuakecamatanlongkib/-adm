/*
 * Identitas kantor — dipakai di KOP dan blok tanda tangan SEMUA surat.
 * Ubah di sini sekali, berlaku untuk semua template.
 *
 * Mengikuti PMA Nomor 12 Tahun 2026 tentang Tata Naskah Dinas pada Kementerian Agama.
 */
window.KUA_CONFIG = {
  appName: 'Surat KUA Longkib',

  // KOP surat (Kop Naskah Dinas KUA): baris 1 Arial 14 tebal, baris 2 Arial 12 tebal,
  // baris 3 Arial 11 tebal, alamat/telepon Arial 9 huruf awal kapital — ukuran diatur surat.css.
  kop: {
    logo: 'logo-kemenag.png',          // taruh file gambar logo di folder ini
    kota: 'Longkib',                   // dipakai pada baris "Longkib, <tanggal>"
    baris: [
      { teks: 'KEMENTERIAN AGAMA REPUBLIK INDONESIA', ukuran: 'h1' },
      { teks: 'KANTOR KEMENTERIAN AGAMA KOTA SUBULUSSALAM', ukuran: 'h2' },
      { teks: 'KANTOR URUSAN AGAMA KECAMATAN LONGKIB', ukuran: 'h3' }
    ],
    alamat: [
      'Jalan H. Rasyid Jabat Kode Pos 24782',
      'Telepon 085834700151 Email: kuakecamatanlongkib@gmail.com'
    ]
  },

  // Daftar penanda tangan. Entri PERTAMA dipakai sebagai default di form.
  // Saat Kepala KUA cuti/dinas luar, staf memilih "Plh." pada dropdown
  // "Ditandatangani oleh" — pilihan ini berlaku untuk semua jenis surat.
  // Nama & NIP Plh diketik di form (entri 'plh' bertanda manual: true).
  //
  // Aturan PMA 12/2026:
  //  - nama ditulis huruf awal kapital TANPA gelar;
  //  - nip ditulis angka saja (label "NIP" ditambahkan otomatis);
  //  - Blok tanda tangan TIDAK memuat NIP, baik Kepala maupun Plh (keputusan pemilik,
  //    16-11-2026). Bila suatu saat perlu, tambahkan `nipDiTtd: true` pada entri itu
  //    -> "NIP: ..." tampil di bawah nama. Formulir N7 tetap memuat NIP (bentuk formulirnya).
  //  - nip tetap diisi: dipakai baris "NIP" di badan surat keterangan/rekomendasi.
  //  - namaGelar: nama DENGAN gelar, hanya untuk Formulir Cuti (bukan naskah dinas PMA; mengikuti
  //    contoh formulir kantor, keputusan pemilik 1-12-2026).
  penandatangan: [
    {
      id: 'kepala',
      label: 'Kepala KUA',
      jabatan: ['Kepala Kantor Urusan Agama', 'Kecamatan Longkib'],
      nama: 'Apri Yudiansyah Siregar',
      namaGelar: 'Apri Yudiansyah Siregar, S.H.',
      nip: '199606192022031003'
    },
    {
      // Plh bisa berganti orang: nama & NIP diketik staf di form setiap kali (kolom muncul saat
      // pilihan ini dipilih, di semua surat; keputusan pemilik 1-12-2026). Lihat KUAUtil.ttdAktif.
      id: 'plh',
      label: 'Plh. Kepala KUA (diisi di bawah)',
      jabatan: ['Plh. Kepala Kantor Urusan Agama', 'Kecamatan Longkib'],
      manual: true
    }
  ],

  // Formulir Cuti, bagian VIII "Keputusan Pejabat yang Berwenang Memberikan Cuti".
  // Entri PERTAMA = bawaan di form. Bila Kepala Kantor Kementerian Agama Kota berganti, ubah nama &
  // NIP entri 'kepala'. Nama Plh tidak disimpan di sini: Plh bisa berganti orang, jadi bila "Plh."
  // dipilih, staf mengetik nama & NIP Plh di form (kolom muncul otomatis).
  pejabatCuti: [
    {
      id: 'kepala',
      label: 'Kepala Kantor Kementerian Agama Kota',
      jabatan: ['Kepala Kantor Kementerian Agama', 'Kota Subulussalam'],
      nama: 'Munawar, S.E., M.Si.',
      nip: '197709212001121002'
    },
    {
      id: 'plh',
      label: 'Plh. Kepala Kantor (nama & NIP diisi di bawah)',
      jabatan: ['Plh. Kepala Kantor Kementerian Agama', 'Kota Subulussalam']
    }
  ],

  // Formulir Cuti: sisa cuti otomatis dari web app Google Apps Script (apps-script/rekap-cuti.gs, akun
  // kuakecamatanlongkib@gmail.com) yang menjawab satu NIP sekali tanya, tanpa nama. Alamat sheet rekap
  // SENGAJA tidak ditulis di repo (publik; sheet berisi nama & NIP pegawai, keputusan pemilik 1-12-2026):
  // tersimpan di skrip. Kosongkan untuk mematikan (sisa cuti selalu diisi manual).
  rekapCutiUrl: 'https://script.google.com/macros/s/AKfycbwt4QmjvpgNu2vS7hoklPUIhhldIhqbpce2TjlOoPOGn8mz41nvRjklWikzlNQSyZs9wg/exec'
};
