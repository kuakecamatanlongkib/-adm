# Surat KUA Longkib

Aplikasi web sederhana untuk membuat surat pengantar KUA Kecamatan Longkib.
Isi form sambil melihat **pratinjau langsung** surat → cetak / **Save as PDF**.

Berjalan **sepenuhnya di browser** (tanpa server). Bisa dipakai dari komputer maupun HP.

## Cara pakai

1. Buka `index.html` di browser (dobel-klik), atau buka URL-nya bila sudah di-hosting.
2. Pilih **Jenis Surat**, lalu isi data.
3. **Di komputer/laptop:** surat di sebelah kanan ikut berubah setiap kali mengetik.
   Klik **Cetak Surat** (atau tekan **Ctrl+P**). Untuk menyimpan PDF, pilih **Save as PDF**
   pada dialog cetak.
4. **Di HP:** klik **Pratinjau Surat** → surat terbuka di tab baru (cubit layar untuk
   memperbesar). Periksa, lalu tekan **Cetak Surat**, atau **Kembali** untuk mengubah data.

> **Format Srikandi:** setelah memilih jenis surat, centang **Format Srikandi** (di bawah pilihan jenis surat) bila surat akan
> ditandatangani elektronik lewat Srikandi. Nomor, tanggal, tanda tangan, dan nama pejabat
> diganti kode `${nomor_naskah}`, `${tanggal_naskah}`, `${ttd_pengirim}`, `${nama_pengirim}`.
> Tombol utama berubah menjadi **Unduh PDF**: file PDF langsung terunduh (tanpa dialog cetak),
> lalu unggah file itu ke Srikandi. Catatan tanda tangan elektronik (BSrE) ditambahkan Srikandi sendiri.
> **Formulir Cuti** tidak memakai Format Srikandi (ditandatangani basah oleh pegawai, atasan, dan
> Kepala Kantor), jadi pilihannya tidak muncul untuk formulir itu.

> **Formulir Cuti:** masa kerja dihitung otomatis sampai tanggal surat. PNS dari NIP (digit 9 sampai 14 =
> tahun dan bulan pengangkatan); PPPK dari kolom **TMT PPPK** yang muncul saat Jenis ASN = PPPK
> (nomor PPPK tidak memuat bulan pengangkatan). **Lamanya cuti** juga otomatis dari tanggal mulai dan
> selesai: hari kerja Senin sampai Jumat, tanpa tanggal merah dan cuti bersama. **Sisa cuti** diambil
> otomatis dari rekap cuti Kankemenag (tab KUA) lewat Google Apps Script yang menjawab per NIP
> (`apps-script/`, dipasang di akun KUA). Alamat sheet rekap tidak disimpan di aplikasi. Bila tahun atau
> NIP belum ada di rekap, sisa cuti diisi manual. **Jenis ASN** dicocokkan dengan kolom Pangkat / Golongan
> di rekap ("III/a" = PNS, angka Romawi = PPPK): bila berbeda, kolom NIP merah dan surat tidak bisa dicetak.
> Bila NIP tidak ada di rekap atau rekap tidak terbaca, Jenis ASN dicocokkan dari NIP (digit 13-14: bulan
> 01 sampai 12 = PNS, "21" = PPPK).
> Nama & NIP Kepala Kantor Kemenag Kota ada di `config.js` (`pejabatCuti`).

> **Plh. Kepala KUA:** di semua surat, nama Plh (dan NIP, bila suratnya mencantumkan NIP) diketik di form
> setiap kali "Plh." dipilih.

> **Tanggal merah & cuti bersama** ada di `assets/libur.js` (saat ini 2026 dan 2027). Setiap Senin
> September sampai Desember, GitHub Actions membaca SKB 3 Menteri tahun berikutnya di Setneg dan membuka
> Pull Request untuk diperiksa lalu digabung. Sebelum datanya ada, Formulir Cuti untuk tanggal di tahun
> itu ditolak dengan pesan.

> **Kertas F4:** surat dicetak di kertas A4. Khusus **Surat Ikrar Taukil Wali**,
> **Rekomendasi Nikah (Model N10)**, **Permohonan Dispensasi Nikah**, **Surat Tugas Penyuluh**, dan
> **Formulir Cuti**, bila isinya terlalu panjang untuk 1 halaman A4, kertas
> otomatis diganti ke **F4 / Folio (215 × 330 mm)**. Ukuran huruf tidak diubah. Aplikasi akan
> memberi tahu (tanda biru "Kertas F4") dan mengingatkan sebelum mencetak. Siapkan kertas F4 di printer.

> Taruh file logo bernama `logo-kemenag.png` di folder ini agar muncul di kop surat.
> Tanpa file itu, surat tetap tampil (logo kosong).

## Struktur file

```
kua-longkib/
├─ index.html          # halaman form
├─ surat.html          # halaman surat (untuk dicetak)
├─ logo-kemenag.png    # logo kop (sediakan sendiri)
└─ assets/
   ├─ styles.css       # gaya halaman form
   ├─ surat.css        # gaya halaman surat (A4 + aturan cetak)
   ├─ util.js          # helper bersama (format tanggal, dll.)
   ├─ config.js        # identitas kantor: KOP + tanda tangan
   ├─ libur.js         # tanggal merah & cuti bersama per tahun (tambah setiap tahun)
   ├─ rekap-cuti.js    # sisa cuti per NIP dari web app Apps Script
   ├─ templates.js     # KATALOG SURAT  ← edit di sini untuk menambah surat
   ├─ datepicker.js    # komponen kalender custom (tampil dd/mm/yyyy, nilai ISO)
   ├─ app.js           # logika form
   ├─ surat.js         # logika render surat
   ├─ pdf.js           # Unduh PDF (Format Srikandi): PDF berisi teks, langsung dari surat
   └─ logo-pdf.js      # salinan logo untuk PDF
```

## Menambah template surat baru

Cukup edit **`assets/templates.js`**:

1. Jika butuh field baru, tambahkan di `KUA_FIELDS`.
2. Tambahkan satu objek baru ke array `KUA_TEMPLATES` (ada contoh pola di file).

Form dan halaman cetak akan menyesuaikan otomatis, tanpa perlu mengubah HTML.

## Mengubah identitas kantor / penanda tangan

Edit **`assets/config.js`** (KOP, alamat, nama & NIP penanda tangan). Berlaku
untuk semua surat sekaligus.

## Cara meng-online-kan (gratis)

Karena aplikasi murni statis, bisa di-hosting gratis agar diakses dari HP/laptop:

- **GitHub Pages**, **Netlify**, atau **Cloudflare Pages**: unggah folder ini, lalu
  dapatkan URL yang bisa dibuka siapa saja.
