# Catatan Proyek — Surat KUA Longkib

Dokumen ini merangkum apa yang sudah dikerjakan agar mudah dilanjutkan suatu saat nanti.

## Apa ini
Aplikasi web statis untuk membuat **surat pengantar KUA Kecamatan Longkib**.
Berjalan **sepenuhnya di browser** (tanpa server), dipakai seimbang dari komputer dan HP.
- **Layar lebar (≥ 1024px):** form di kiri, **pratinjau langsung** surat A4 di kanan yang
  berubah setiap kali mengetik → tombol **Cetak Surat** (atau **Ctrl+P**) mencetak isi pratinjau.
- **HP / tablet layar sentuh:** form saja → tombol **Pratinjau Surat** membuka surat di tab
  baru (lembar A4 utuh, cubit untuk zoom) → staf memeriksa → **Cetak Surat**.

## Tautan penting
- **Situs live:** https://kuakecamatanlongkib.github.io/-adm/
- **Repo GitHub:** https://github.com/kuakecamatanlongkib/-adm (akun: `kuakecamatanlongkib`, Public)
- Hosting: **GitHub Pages**, deploy dari branch `main` folder `/ (root)`. Ada file
  `.nojekyll` agar folder `assets/` dilayani apa adanya.

> Catatan akun: GitHub CLI (`gh`) **tidak terpasang** di mesin ini. Push dilakukan
> via `git` biasa; login lewat Git Credential Manager (jendela browser).
> Commit dibuat **tanpa** baris co-author (sesuai permintaan pemilik).

## Cara menjalankan / mengembangkan
- Lokal: dobel-klik `index.html` di browser.
- Online: buka tautan situs live di atas (bisa dari HP maupun komputer).

## Struktur file
```
kua-longkib/
├─ index.html            # halaman form + panel pratinjau (struktur saja)
├─ surat.html            # halaman surat: mandiri (HP) atau tertanam di pratinjau (?embed=1)
├─ logo-kemenag.png      # logo kop
├─ contoh-surat/         # dokumen contoh/sumber surat (data orang sungguhan) -> di .gitignore, JANGAN di-commit
├─ .nojekyll             # penanda agar GitHub Pages tidak memproses Jekyll
├─ README.md             # ringkasan untuk pengguna
├─ CATATAN-PROYEK.md     # dokumen ini
└─ assets/
   ├─ styles.css         # gaya halaman form
   ├─ surat.css          # gaya halaman surat (A4 + aturan @media print + mode compact)
   ├─ util.js            # helper bersama (format tanggal, Title Case, escape)
   ├─ config.js          # identitas kantor: KOP + tanda tangan (dipakai semua surat)
   ├─ libur.js           # libur nasional & cuti bersama per tahun (SKB 3 Menteri) ← tambah tiap tahun
   ├─ rekap-cuti.js      # sisa cuti per NIP dari web app Apps Script (hanya index.html)
   (apps-script/         # kode web app rekap cuti per NIP; dipasang di akun KUA, lihat bagian Google Apps Script)
   (.github/             # PR otomatis tanggal merah tahunan: workflows/libur.yml + scripts/perbarui-libur.mjs)
   ├─ templates.js       # ★ KATALOG SURAT + pustaka field  ← edit di sini
   ├─ datepicker.js      # komponen kalender custom (tampil dd/mm/yyyy, simpan ISO)
   ├─ app.js             # logika form (pemilih kartu, field dinamis, validasi, transform,
   │                     #   pratinjau langsung, alur cetak per mode layar)
   ├─ surat.js           # build(data) -> HTML surat; skala A4, garis batas halaman, postMessage
   ├─ pdf.js             # Unduh PDF (Format Srikandi): tulis PDF berisi teks dari surat di layar
   └─ logo-pdf.js        # salinan JPEG logo untuk PDF (dipakai bila gambar tak bisa dibaca, file://)
```

## Arsitektur (data-driven)
Form dan surat **dibangun otomatis dari katalog** di `assets/templates.js`.
Menambah surat baru = menambah **satu objek** di `KUA_TEMPLATES` (tidak menyentuh HTML).

- **Pemilih surat (halaman form):** **dropdown** (tertutup secara default) berisi **daftar
  baris** per kategori (nama + deskripsi; baris aktif berlatar hijau muda + centang). Pemicu
  menampilkan surat terpilih; klik di luar menutup menu. Dibangun otomatis dari `KUA_TEMPLATES`
  di `app.js`. Font UI web = **Inter** (dimuat dari Google Fonts; offline jatuh ke font sistem).
  Font surat/PDF = **Arial** sesuai PMA 12/2026 (`surat.css`); formulir N7 tetap Times.
  Aturan tampilan form ada di bagian *Tampilan form (UI)*.
- `config.js` → `KUA_CONFIG`: KOP (logo, baris instansi, alamat, kota) & daftar penanda tangan.
  Ubah identitas kantor / penanda tangan cukup di sini, berlaku ke semua surat.
- `templates.js` →
  - `KUA_FIELDS`: pustaka definisi input yang dipakai ulang antar-template.
  - `KUA_TEMPLATES`: daftar surat.
- Data mengalir: form → `surat.js` merender. Layar lebar lewat **postMessage** ke iframe
  pratinjau; HP lewat **URL query** (`surat.html?...`). Lihat bagian *Pratinjau langsung*.
  **Nilai tanggal selalu disimpan ISO `yyyy-mm-dd`**; tampilan Indonesia (mis.
  "12 Juni 2026") dihasilkan `KUAUtil.tglIndo()`.

## Pratinjau langsung & alur cetak
- **Batas mode:** `min-width: 1024px` → dua kolom (CSS di `styles.css`, cek `mqLebar` di
  `app.js`). Di bawah itu panel pratinjau disembunyikan dan iframe tidak dibuat.
- **Iframe pratinjau** = `surat.html?embed=1` (dibuat `app.js` saat jenis surat pertama dipilih).
  CSS form dan CSS surat tetap terpisah, dan pratinjau memakai CSS yang sama dengan cetak.
- **Protokol postMessage** (dipakai agar tetap jalan dari `file://`). Perhatian: di `file://`
  Chrome/Edge memberi induk `location.origin === "file://"`, sedangkan iframe ber-origin anonim
  (`"null"`). Bila `targetOrigin` diisi `"file://"`, pesan **dibuang diam-diam** (pratinjau
  kosong). Karena itu `app.js` memakai `'*'` di `file://` dan origin sendiri di http(s).
  Uji pratinjau di **kedua** protokol.
  - induk → iframe: `{kua:'render', data, fokus}`, `{kua:'fokus', fokus}`,
    `{kua:'zoom', mode:'halaman'|'lebar'}`, `{kua:'print', data}` (gambar ulang tanpa fokus lalu
    `window.print()` di dalam iframe);
  - iframe → induk: `{kua:'ready'}`, `{kua:'info', title, lebih, kertas}`, `{kua:'afterprint'}`
    (`kertas` = `'A4'` | `'F4'`, lihat *Kertas otomatis F4*).
- **Setiap perubahan form** (`input`/`change` didelegasikan di `<form>`, plus hapus baris
  daftar dan bangun ulang form) → `schedulePreview()` → digabung per frame layar
  (`requestAnimationFrame`) → `collectData()` (tanpa validasi) → render. Kolom kosong tampil
  kosong, sama seperti hasil akhir. Mengetik di kolom yang bertanda error menghapus tandanya.
- **Skala:** lembar selalu ditata pada ukuran asli 210 mm lalu di-`transform: scale()`, jadi
  pemenggalan baris sama dengan hasil cetak. `.sheet` diberi ukuran setelah skala agar area
  gulir tepat. `@media print` membatalkan skala (`transform: none !important`).
  Pilihan ukuran di panel: **Pas lebar** (maks. 130%) / **Satu halaman** (seluruh lembar
  terlihat). **Bawaan selalu Pas lebar** (permintaan pemilik); pilihan tidak diingat, jadi
  setiap kali halaman dibuka kembali ke Pas lebar.
- **Garis batas halaman 1:** bila isi melewati tinggi area cetak halaman 1 (A4 260 mm; F4 293 mm;
  formulir 261 mm; formulir cuti 267 mm), muncul garis merah putus-putus + label, dan badge "Lebih dari 1 halaman" (panel
  pratinjau / toolbar mandiri). Sudah dicek cocok dengan pemenggalan PDF sungguhan (N7, 25 syarat).
  Karena itu ruang tepi layar `.page.formulir` disamakan dengan `@page formulir` (18 mm atas/bawah).
- **Cetak di layar lebar:** validasi → (bila kertas F4: dialog pengingat) → judul halaman induk
  diganti judul surat (nama file PDF) → `{kua:'print'}` → dikembalikan setelah `afterprint`.
- **Tombol "Cetak Surat"** (dulu "Cetak / Simpan PDF"; garis miring terkesan dua tombol): sedikit
  timbul + petunjuk `Ctrl P` (disembunyikan di layar sentuh). Simpan PDF dijelaskan di keterangan
  bawah form, karena browser tidak mengizinkan aplikasi memilih "Save as PDF" sendiri.
- **Ctrl+P / ⌘P** selalu mencetak SURAT lewat alur tombol (validasi, pengingat F4), bukan halaman
  aplikasi: di halaman form (`app.js`), saat kursor di panel pratinjau (iframe kirim
  `{kua:'pintasanCetak'}`), dan di tab surat HP (`cetakMandiri()`). Bila halaman form tetap dicetak
  lewat menu browser, yang tercetak hanya petunjuk (`@media print` di `styles.css`).

### Pratinjau mengikuti kolom yang sedang diisi
Saat staf masuk ke sebuah kolom (layar lebar), pratinjau **bergulir** ke bagian surat tempat
nilai kolom itu tampil dan **menyorotnya** kuning tipis (CSS Custom Highlight `kua-fokus`; tidak
ikut tercetak). Gulir hanya bila bagian itu belum terlihat (tepi 48 px), jadi tidak melompat saat
mengetik; halus, atau langsung bila "kurangi gerakan".
- `app.js`: `focusin` pada `.field` → `fokusKolom` → `{kua:'fokus'}`; setiap render ikut membawa
  `fokus`. Fokus ke tombol / pemilih surat menghapus sorotan; klik bagian yang tidak bisa difokus
  (mis. tanggal di kalender) tidak mengubahnya.
- `surat.js` (`rentangKolom` → `rangeDari` → `ikutiFokus`), **otomatis untuk semua template**:
  - kolom teks/daftar: `build()` sekali lagi (tidak ditampilkan) dengan penanda tak terlihat
    U+2063/U+2064 di awal & akhir nilai → posisi tepat, semua kemunculan;
  - tanggal & pilihan berkode (`hubunganWali`, `penandatangan`): `build()` dengan nilai pembanding
    → karakter pertama yang berbeda → disorot dari awal kata sampai akhir baris teksnya;
  - kolom kosong: sorot label baris tabelnya ("Tipologi") atau kata sebelum tempat nilainya di
    kalimat ("bernama", "mahar").
- **Ganti jenis surat / Kosongkan** → pratinjau langsung kembali ke paling atas (kop):
  `buildForm()` memasang `pratinjauKeAtas`, render berikutnya membawa `keAtas`.
- Gulir halus memakai animasi sendiri (`gulirKe()`, 280 ms ease-out), bukan
  `behavior:'smooth'` bawaan: gulir bawaan yang masih berjalan tidak selalu berhenti oleh
  perintah ke atas. Gulir otomatis juga berhenti bila pengguna memutar roda mouse / menyentuh layar.
- Diuji: 143 kolom di 8 surat (termasuk form Ikrar kosong) → semua tersorot & terlihat; sorotan
  hilang saat cetak; ganti surat (juga saat pratinjau masih bergulir) & Kosongkan → posisi 0;
  mengetik biasa tidak melompat. Template baru otomatis ikut, tanpa perlu menandai apa pun.

### Audit teks terhadap dokumen sumber (16-11-2026)
Semua dokumen sumber/contoh disimpan di folder `contoh-surat/` (sejak 26-11-2026; diabaikan Git
karena berisi nama, NIK, NIP sungguhan). Dibandingkan dengan `TT PUSKESMAS.docx`, `SURAT Pernyataan memeluk agama islam.docx`,
`SURAT WAKILAH.docx`, `Surat Rekomendasi SIMAS.pdf`. Yang hilang dan sudah dikembalikan: label saksi
Ikrar. Tiga perbedaan berikut **sengaja dibiarkan** (keputusan pemilik): Rekomendasi SIMAS tanpa
"serta menerima" bantuan; Ikrar memakai "Nama Lengkap" (bukan "Nama Lengkap / Alias"); Ikrar memakai
"Kepala atau Penghulu" (tanpa "PPN") dan jabatan Kepala KUA biasa di blok Mengetahui. Perbedaan lain
adalah penyesuaian PMA (salam → "Dengan hormat,", penutup baku, tanpa gelar, dst.). Puskesmas
laki-laki, Dispensasi, N7, dan BIMWIN belum punya dokumen sumber di repo.

### Kertas otomatis F4
Pemilik menetapkan: **huruf tidak boleh dikecilkan**. Surat yang isinya bisa sangat panjang
(lewat `kertasF4BilaTumpah: true`: Ikrar Taukil Wali, Rekomendasi Nikah N10, dan Dispensasi Nikah,
yang terakhir karena alamat panjang + Format Srikandi tumpah ke halaman 2) tetap A4, tetapi **bila isinya
tidak muat 1 halaman A4, kertas otomatis diganti ke F4 / Folio (215 × 330 mm)**. Bila data
dipendekkan lagi, kertas kembali ke A4.
- `surat.js` → `render()`: selalu dicoba A4 dulu → `lewatHal1()` → `pasangKertas('F4')`, yang
  memasang kelas `.page.f4` (lembar layar 215 × 330 mm) dan `<style>` tambahan berisi
  `@page { size: 215mm 330mm }` (ruang tepi tetap dari `@page` di `surat.css`). Ukuran kertas di
  konstanta `KERTAS`.
- **Pemberitahuan ke staf:** layar lebar → strip biru "Kertas F4 (Folio)" di bawah bilah pratinjau
  (`#previewKertas`); HP → badge + keterangan di toolbar (`html.kertas-f4`). Saat menekan **Cetak**
  dengan kertas F4 muncul dialog `KUAUtil.konfirmasiF4()` (Batal / Lanjut cetak): Simpan PDF sudah
  otomatis F4; ke printer, staf harus memasang kertas F4 dan memilih F4 / Folio bila ditanya.
- Diuji (PDF sungguhan): data normal & nama panjang → A4; alamat lengkap dusun/RT/RW di semua
  pihak → F4 dengan sisa ±10–15 mm, huruf tetap 11 pt, 1 halaman. Surat lain tetap A4.
- Sebelumnya sempat dibuat perapatan huruf otomatis (10,5/10 pt); **dibatalkan** atas permintaan
  pemilik dan diganti cara ini.
- **Cetak di HP / layar sentuh** (`pointer: coarse`, termasuk iPad mendatar): selalu lewat tab
  baru, karena `print()` dari iframe di browser HP tidak konsisten. Halaman mandiri **tidak lagi
  membuka dialog cetak otomatis**; ada tombol **← Kembali** (menutup tab → kembali ke form yang
  isiannya masih utuh) dan **Cetak Surat**, dalam satu baris (Kembali kiri, Cetak kanan); info
  "Lebih dari 1 halaman" dan "Kertas F4" tampil sebagai strip di bawahnya. Di layar sempit lembar A4 diperkecil utuh
  (bukan ditata ulang) + petunjuk "Cubit layar untuk memperbesar" pada layar sentuh.

## Tampilan form (UI)
Dirombak 16-11-2026 atas permintaan pemilik ("kurang sedap dipandang, seperti AI slop"). Acuannya
aturan dari [Impeccable](https://github.com/pbakaus/impeccable) (mode *Operate*: alat kerja harus
akrab dan tenang) dan [skill animasi Emil Kowalski](https://github.com/emilkowalski/skills).
Taste Skill tidak dipakai karena khusus landing page. **Hanya halaman form**: surat/PDF tetap
mengikuti PMA dan tidak boleh "dipercantik".
- **Token** di `:root` (`styles.css`): warna (hijau hanya untuk aksi utama, pilihan aktif, fokus),
  skala huruf tetap 12/13/14/15/17 px (`--fs-*`), radius, bayangan, `--ease-out`.
- **Dilarang:** emoji/Unicode sebagai ikon (pakai SVG garis, `currentColor`); **tanda pisah
  panjang (—)** di teks yang terlihat pengguna (pemilik menganggapnya ciri teks AI); label
  kapital kecil ala "eyebrow"; kartu di dalam kartu; `transition: all`.
- **Kontras** teks & placeholder >= 4,5:1 (`--muted` #5f6b77).
- **Kolom wajib tidak diberi bintang** (62 dari 65 kolom wajib). Kolom tidak wajib otomatis
  diberi "(opsional)" oleh `fieldHTML()` (dari `required` di `KUA_FIELDS`).
- **Layar sentuh:** isian 16px (iPhone tidak memperbesar layar saat kolom disentuh), tombol 44px.
  Efek hover hanya di `@media (hover: hover) and (pointer: fine)`.
- **Tombol aksi** menempel di bawah kartu di semua ukuran layar. **Bilah tombol (Kosongkan, Cetak)
  dan pilihan Format Srikandi disembunyikan sampai jenis surat dipilih** (`form.ada-surat`, 26-11-2026);
  Ctrl+P sebelum memilih tetap membuka menu jenis surat. "Kosongkan Form" meminta
  konfirmasi (tombol merah, fokus awal di Batal) **hanya bila** sudah ada isian.
- **Gerak** (hanya untuk perubahan keadaan): menu & kalender muncul 160 ms (`kua-pop`, skala
  0,97 dari arah pemicu), dialog 220 ms, isian baru saat ganti surat 200 ms, pemberitahuan
  memudar 200 ms, tekan tombol `scale(0.97)`. Kurva `cubic-bezier(0.23, 1, 0.32, 1)`. Saat
  "kurangi gerakan" aktif, semuanya hanya memudar. Pratinjau yang berubah setiap ketikan **tidak**
  dianimasikan.
- **Kalender** dibuka rata kanan bila kolom tanggal ada di sisi kanan (`place()` di
  `datepicker.js`), sehingga tidak memunculkan gulir horizontal. Di HP (<= 480 px) lebarnya
  mengikuti kolom tanggal; <= 340 px panah bulan disembunyikan (bulan dipilih dari dropdown).
- **Uji HP** (emulasi Chrome + sentuhan asli lewat `Input.dispatchTouchEvent`; `synthesizeTapGesture`
  tidak menghasilkan `click` di headless): 320/340/360/390/412 px tanpa gulir horizontal, isian 16 px,
  tombol 44 px, target sentuh kalender >= 36-40 px. Belum diuji di perangkat fisik / Safari asli.
- **Uji HP lewat Chrome DevTools MCP** (2-12-2026, situs live, emulasi layar sentuh + identitas browser HP,
  diketuk & diketik di Chrome yang ditonton pemilik): Android 360 x 800 → pilih Formulir Cuti, isi semua kolom
  dengan ketukan, kalender muat (hari 37 x 40 px), sisa cuti dari rekap 0/6/1, lamanya 5 hari kerja; PNS → PPPK
  → NIP merah (pesan satu baris) dan **Pratinjau Surat ditolak** (tab tidak terbuka); kembali PNS → tab surat
  terbuka: A4 utuh selebar layar, isi lengkap, bilah "Kembali" / "Cetak Surat" 44 px, petunjuk cubit; Cetak
  Surat memanggil dialog cetak 1x (tanpa pengingat F4); Kembali menutup tab, isian form utuh. 320 x 640: 11
  surat tanpa gulir horizontal, tidak ada kolom keluar tepi, menu jenis surat & 27 kalender muat, tombol utama
  148 x 44. iPhone 390 x 844 (identitas Safari iOS, mesin tetap Chrome): Format Srikandi → tab surat dengan
  "Unduh PDF" → PDF sah 1 halaman (113 KB, nama file benar, kode Srikandi ada; unduhan dicegat, tidak disimpan).
  Catatan uji: ketukan MCP pada kolom yang tertutup bilah tombol bawah mengenai bilah itu (staf sungguhan
  menggulir dulu). **Tetap belum diuji di HP fisik / Safari asli** (mesin WebKit, unduhan blob di iOS, keyboard
  layar menutupi kolom).

### Properti sebuah template
```
{
  id, nama, kategori, deskripsi,
  compact: true|false,        // true = spasi diringkas agar surat panjang muat 1 halaman
  formFields: [...],          // urutan field di form; "#Judul" = sub-judul seksi
  tujuan: [...baris...],
  salam: true|false,          // "Assalamu'alaikum Wr. Wb."
  pembuka: '...' | [...],     // boleh banyak paragraf
  letterRows: [ {label,value(d)} | {heading:'...'} | {gap:true} ],
  isi: '...' | function(d) | [ ...banyak paragraf... ],
  penutup: '...'
  // KOP & tanda tangan diambil dari config.js
}
```

### Fitur field (di `KUA_FIELDS`)
- `type`: `text` | `textarea` | `date` (pakai datepicker custom) | `select` | `list`
- `list` → daftar **dinamis**: tombol "+ Tambah" untuk menambah baris, tombol ✕ untuk
  hapus. Disimpan sebagai beberapa nilai dipisah baris-baru; baris kosong diabaikan.
  Opsi: `addLabel` (teks tombol tambah). Dipakai surat N7 (daftar syarat/alasan).
- `half: true` → ditata 2 kolom berdampingan dengan field `half` berikutnya
- `third: true` → tiga field `third` berurutan ditata 3 kolom sebaris (`.row-3`, tetap sebaris di HP;
  dipakai sisa cuti N-2 / N-1 / N)
- `tampilBila: { kolom, nilai }` → kolom hanya tampil bila kolom lain bernilai itu (TMT PPPK). Kolom
  tersembunyi dibaca kosong dan tidak divalidasi (`tersembunyi()` / `terapkanTampilBila()` di `app.js`,
  dijalankan setiap ada isian berubah).
- `default: 'today'` → tanggal otomatis hari ini
- `validate(v, d)` → kembalikan pesan error atau null (mis. NIK 16 digit); `d` = seluruh isian form,
  untuk aturan yang bergantung kolom lain (tanggal selesai cuti >= mulai, NIP PNS vs Jenis ASN)
- `periksaLangsung: ['kolomPemicu']` → `validate` dijalankan tanpa menunggu Cetak: saat isi lengkap
  (sepanjang `maxlength`), saat kursor meninggalkan kolom, dan saat kolom pemicu berubah (NIP ← Jenis ASN, Nama;
  Sampai Tanggal ← Mulai Tanggal). Kolom kosong tetap menunggu Cetak (`periksaLangsung()` di `app.js`).
- `periksaUlang: true` → kolom yang sudah terisi lengkap diperiksa lagi saat data luar tiba (jawaban rekap cuti:
  Nama vs NIP, Jenis ASN vs rekap).
- `type: 'info'` + `isi(d)` → bukan isian: kotak keterangan hasil hitungan `{teks, rincian, peringatan, redup}`,
  dihitung ulang setiap form berubah (`perbaruiInfo()`); nilainya tidak dikirim ke surat (Lamanya Cuti).
  `label: ''` → tanpa judul (keterangan sumber sisa cuti).
- `tampilBila` boleh **fungsi(d)** → true/false (TMT PPPK: hanya bila angkatan belum di `config.js`).
- `aktifBila: { kolom, placeholder }` → kolom terkunci (disabled, isi dikosongkan) sampai kolom lain diisi;
  hanya berlaku bila kolom sumber ada di surat itu (NIP menunggu Jenis ASN).
- `otomatis(d)` → `{nilai}` = kolom diisi & dikunci (readonly, latar abu-abu); `null` = dibuka untuk diisi
  manual (nilai otomatis sebelumnya dihapus). `terapkanOtomatis()` di app.js (sisa cuti dari rekap).
- `maks: 'today'` (kolom tanggal) → kalender tidak menawarkan tanggal/tahun sesudah hari ini (TMT, semua
  tanggal lahir). `KUADatePicker.create(wrap, { maks })`.
- Template `saatDipilih(segarkan)` → dipanggil saat surat dipilih/dikosongkan; `segarkan()` menghitung ulang
  kolom otomatis, keterangan, dan pratinjau (Formulir Cuti: `KUARekapCuti.pasang`, jawaban rekap per NIP).
- Template `nipPenandaTangan: true` → kolom NIP Plh diminta (surat yang mencetak NIP penanda tangan).
- `petunjuk: function(d)` → catatan kuning di bawah kolom (tidak memblokir cetak), diperbarui di `perbaruiInfo()`;
  disembunyikan saat kolom merah.
- `periksaUlang: true` → kolom yang sudah diisi diperiksa lagi (`validate`) saat data luar tiba lewat `segarkan()`
  (kolom Nama: cocok/tidak dengan NIP menurut rekap cuti).
- `transform`:
  - `titlecase` → awal tiap kata kapital; **bagian setelah koma dibiarkan** (untuk gelar,
    mis. `budi, S.H.` → `Budi, S.H.`). Dipakai: nama, tempat lahir.
  - `titlecaseall` → semua kata kapital termasuk setelah koma. Dipakai: **hanya kolom alamat**
    (`KUAUtil.titleCaseAll` = `titleCaseAlamat`). Singkatan **RT/RW** dan **angka Romawi**
    (Dusun II, Lorong IV) ditulis kapital semua: `dusun ii rt 002/rw 001` → `Dusun II RT 002/RW 001`.
    Singkatan lain bisa ditambah di `SINGKATAN_ALAMAT` (`util.js`). Nama orang (`titlecase`) tidak
    terpengaruh.
  - Transform berjalan **real-time saat mengetik** (kursor dijaga).
- `select` dengan `options:[...]`, opsional `otherValue` → memunculkan kolom teks "lainnya".
  Dipakai: pekerjaan. Isi `options` boleh string (`'ASN'`) atau objek
  (`{value:'plh', text:'Plh. Kepala KUA'}`) bila nilai tersimpan perlu beda dari teks tampilan.
  Objek boleh diberi `group: 'PNS'` → opsi berurutan dengan grup sama dibungkus `<optgroup>`
  (dipakai Pangkat/Golongan surat tugas). Catatan: fungsi template yang mengolah nilai pilihan
  (mis. `barisPangkat`) harus tetap jalan bila nilainya diapit penanda tak terlihat (U+2063/U+2064,
  lihat *Pratinjau mengikuti kolom*), jadi cari dengan `indexOf`, jangan `^...`.
- `default: '<nilai>'` → mengisi nilai awal field (mis. `penandatangan` → `'kepala'`).

## Aturan tata naskah dinas: PMA Nomor 12 Tahun 2026
Sejak November 2026 tampilan surat mengikuti **PMA Nomor 12 Tahun 2026 tentang Tata Naskah
Dinas pada Kementerian Agama** (berlaku 13 Juli 2026, menggantikan KMA 9/2016; masa
penyesuaian 2 tahun, Pasal 15). Ringkasan yang diterapkan:
- **Huruf Arial 12** (`surat.css`). Kop: Arial tebal 14 / 12 / 11, alamat-telepon Arial 9,
  logo di kiri, **satu garis** di bawah kop.
- **Ruang tepi:** kiri ≥ 3 cm, kanan ≥ 2 cm, bawah ≥ 2,5 cm; halaman ke-2 dst. atas ≥ 2 cm
  dan bernomor "- 2 -" di tengah atas (lewat `@page`).
- **Tanda tangan:** nama jabatan diakhiri koma; nama lengkap huruf awal kapital **tanpa gelar**,
  tidak tebal/bergaris bawah; ruang tanda tangan ≥ 4 spasi; blok di kanan, tepi kanannya ±3 cm
  dari tepi kertas.
- **Nama pejabat selalu satu baris:** `namaHTML()` memberi kelas `.nama-pejabat` (`nowrap`), jadi
  blok tanda tangan melebar mengikuti nama Plh yang panjang, bukan nama yang terlipat (dicek di
  ke-8 surat). Nama wali/saksi di Ikrar **sengaja tidak** diberi `nowrap`: nama ketikan staf bisa
  sangat panjang dan bisa keluar dari kertas, jadi nama itu boleh terlipat di kolomnya.
- **Tanpa NIP di blok tanda tangan**, baik Kepala maupun Plh (keputusan pemilik 16-11-2026, demi
  keseragaman). Sebelumnya Plh memakai "NIP: ..." mengikuti contoh tanda tangan Plh di PMA.
  Pilihan `nipDiTtd: true` per entri di `config.js` masih tersedia bila nanti diperlukan.
  Formulir N7 tetap memuat NIP (bentuk formulir Kepdirjen).
- **Surat dinas** (Puskesmas, Dispensasi): Nomor/Sifat/Lampiran/Hal di kiri, tempat-tanggal di
  kanan sebaris Nomor, "Yth." + "di Tempat", alinea pembuka diawali "Dengan hormat,", alinea
  menjorok 1,27 cm.
- **Surat keterangan / rekomendasi:** "SURAT KETERANGAN" / "REKOMENDASI" tebal, judul kapital di
  bawahnya, lalu "NOMOR: ..."; tempat-tanggal di atas jabatan penanda tangan.
  Penutup baku: "Demikian surat keterangan ini dibuat untuk digunakan sebagaimana mestinya." /
  "Demikian rekomendasi ini dibuat untuk dipergunakan seperlunya."
- **Format nomor** (diketik manual oleh staf; contoh di form sudah format baru):
  surat dinas `B/123/[kode jabatan]/[klasifikasi]/11/2026`, surat keterangan
  `12/[kode jabatan]/[klasifikasi]/SKet/11/2026`, rekomendasi `.../Rek/...`.
  > Kode jabatan KUA ditetapkan Kepala Kankemenag Kota, dan menurut PMA kode wilayahnya mengacu
  > ke kode wilayah administrasi pemerintahan (Longkib = 11.75.05). Kode `KUA.01.23.05` yang
  > dipakai sekarang mungkin berubah — konfirmasi ke TU Kankemenag, lalu perbarui `placeholder`.
- **Formulir N7** tidak mengikuti tata letak PMA (bentuknya dari Kepdirjen Bimas Islam 473/2020):
  tetap Times, kop polos, nama tebal bergaris bawah + NIP (`.page.formulir`).

## Penanda tangan (Kepala / Plh)
Bila Kepala KUA cuti atau dinas luar, surat ditandatangani **Plh.**
- Daftar penanda tangan ada di `config.js` → `KUA_CONFIG.penandatangan` (array).
  Entri **pertama** (`kepala`) jadi default. Entri `plh` memakai jabatan
  "Plh. Kepala Kantor Urusan Agama / Kecamatan Longkib".
- `nama` ditulis **tanpa gelar**; `nip` berisi angka saja (label "NIP" ditambahkan otomatis).
  `namaGelar` (nama bergelar) hanya dipakai Formulir Cuti.
- **Plh diketik di form** (keputusan pemilik 1-12-2026, semua surat): entri `plh` bertanda `manual: true`,
  tanpa nama/NIP. Saat "Plh." dipilih, muncul kolom **Nama Plh. Kepala KUA** (`namaPlhKua`) dan, hanya di
  surat yang mencetak NIP penanda tangan (`nipPenandaTangan: true`: BIMWIN, Memeluk Islam, SIMAS, N7;
  Formulir Cuti memasangnya sendiri), **NIP Plh** (`nipPlhKua`). Blok tanda tangan PMA tetap tanpa NIP.
  `KUAUtil.ttdAktif(d)` mengisikan nama/NIP ketikan ini. Contoh isian: "tanpa gelar" (PMA); Formulir
  Cuti: "dengan gelar". Nama kosong → spasi tak terputus (`isianKosong` di surat.js, `isianTeks` di
  templates.js) agar sorotan pratinjau jatuh di tempat nama.
- Di form, seksi **"Penanda Tangan"** dengan dropdown *Ditandatangani oleh* **ditambahkan
  otomatis** ke akhir setiap surat (lihat bagian bawah `templates.js`) — template baru
  tidak perlu menyebutnya di `formFields`. Nilai terpilih (id, mis. `plh`) dikirim lewat
  URL, lalu `surat.js` merender blok tanda tangan yang sesuai.
- Sebuah template masih bisa **memaksa** penanda tangan sendiri lewat properti `ttd`;
  bila diisi, dropdown tidak ditambahkan ke form surat itu.
- **Kepala Kantor Kemenag Kota** (pejabat berwenang memberikan cuti, Formulir Cuti bagian VIII):
  `KUA_CONFIG.pejabatCuti` (`jabatan`, `nama` tanpa gelar, `nip`). Bila berganti orang, ubah di sini.

## Format Srikandi (kode TTE)
Kotak centang **"Format Srikandi"** tepat **di bawah pemilih Jenis Surat**, sebelum "Data Surat".
Awalnya di atas tombol Kosongkan / Cetak, lalu dipindah (pemilik, 26-11-2026): di bawah, staf
terlanjur mengisi Nomor Surat sebelum melihat pilihan ini, lalu nomornya tidak terpakai.
Bila dicentang, empat bagian surat diganti kode yang diisi Srikandi saat
naskah ditandatangani elektronik (acuan: template Rekomendasi Srikandi, 26-11-2026):

| Kode | Menggantikan |
|---|---|
| `${nomor_naskah}` | nomor surat (Nomor : ... / NOMOR: ...) |
| `${tanggal_naskah}` | tanggal surat; kota tetap ("Longkib, ${tanggal_naskah}"; N7 tanpa kota) |
| `${ttd_pengirim}` | isi ruang tanda tangan pejabat (`.space.ada-kode`): **3 baris kosong di atasnya** (dari baris jabatan "Kecamatan Longkib,", permintaan pemilik) dan **3 baris di bawahnya**; kode digeser 24,25 pt ke kanan agar QR Srikandi sejajar kiri (lihat *Unggah ke Srikandi*) |
| `${nama_pengirim}` | nama Kepala/Plh di blok tanda tangan (NIP formulir N7 tetap tampil) |

- `app.js`: centang → `form.srikandi` + `data.__srikandi = '1'` (ikut ke URL tab HP). Kolom
  **Nomor Surat & Tanggal Surat disembunyikan** dan tidak wajib (`DIISI_SRIKANDI`); di tempatnya
  muncul catatan "Nomor dan tanggal surat diisi oleh Srikandi." Nilai yang sudah diketik tetap
  tersimpan bila centang dilepas. **Centang otomatis dilepas saat ganti jenis surat maupun
  Kosongkan** (permintaan pemilik 26-11-2026: form baru = dari awal; dilakukan di `buildForm()`).
  Kosongkan yang dibatalkan di dialog tidak melepasnya. Tidak diingat setelah halaman ditutup.
- `surat.js`: konstanta `KODE_SRIKANDI`; `nomorTeks`, `tglTeks`, `namaHTML()`, `ruangTtd()`.
  Template dengan `ttdHTML` sendiri memakai `h.ruangTtd()` (Ikrar: kolom "Mengetahui" Kepala KUA).
- **Sorotan kuning:** saat kotak centang aktif (diklik / dicentang / difokus dengan Tab), pratinjau
  menyorot keempat kode sekaligus (fokus khusus `'__srikandi'` → `sorotKodeSrikandi()` di
  `surat.js`); gulir ke kode pertama hanya bila tidak ada satu pun yang terlihat. Pindah ke kolom
  lain → sorotan pindah. Fokus juga diatur di `change`, karena Safari tidak memfokuskan kotak
  centang yang diklik. (Uji headless: klik pertama harus `Input.dispatchMouseEvent`; `.focus()`
  sebelum halaman pernah diklik tidak memicu `focusin`.)
- Identitas penanda tangan di badan surat (BIMWIN, Memeluk Islam, SIMAS) tetap teks biasa, sama
  seperti template Srikandi yang diketik manual.
- Ikrar: ruang meterai wali ikut 7 baris (`.page.srikandi`) agar nama Kepala & wali sejajar.
- **Catatan TTE (BSrE)** ("Dokumen ini telah ditandatangani secara elektronik ...", contoh
  `Footnote.jpeg`) **tidak ditulis aplikasi**: Srikandi menambahkannya sendiri saat naskah
  ditandatangani (pemilik, 26-11-2026). Sempat dibuat (di ruang tepi bawah lewat `@page
  @bottom-center`), lalu dihapus.

### Unggah ke Srikandi (diuji pemilik 26-11-2026)
- PDF harus **berisi teks**. PDF dari dialog cetak dengan tujuan "Microsoft Print to PDF" berisi
  huruf sebagai gambar, sehingga Srikandi menolak: *"Error: Gagal dapat koordinat QR untuk urutan
  #1"*. Halaman web tidak bisa memilih tujuan cetak (sempat dibuat pengingat "Simpan sebagai PDF",
  lalu diganti), jadi pada Format Srikandi aplikasi **menulis PDF sendiri**: lihat *Unduh PDF*.
- **Cara Srikandi mengisi kode** (diukur dari `Naskah Keluar.pdf`, keluaran TCPDF + PyMuPDF): setiap
  kode dicari di teks PDF, ditutup kotak putih seukuran kode, lalu teks pengganti (Helvetica 12)
  ditulis **mulai dari awal kode** (nomor & tanggal: latar merah selama draf; nama: nama akun +
  gelar). Untuk `${ttd_pengirim}` ditulis penanda "${ttd}" (lebar 28 pt), lalu **QR 27 x 27 mm
  berpusat di penanda itu**: tengah QR 14 pt di kanan awal kode, dan tegak tepat di tengah baris kode.
- Akibatnya (versi pertama): QR bergeser ±8,6 mm ke kiri dari blok dan menimpa nama (jarak bawah
  1,5 baris). Perbaikan di `surat.css`: kode `${ttd_pengirim}` digeser **24,25 pt** ke kanan (tepi
  kiri QR = tepi kiri blok) dan **3 baris kosong di bawah** kode (QR menjulur 13,5 mm dari tengah
  baris). Ramalan dari aturan di atas untuk 9 surat x Kepala/Plh: QR sejajar kiri (selisih 0 mm),
  sela ke jabatan & nama ±3,7 mm (12 pt) / ±2,2 mm (11 pt: Ikrar, N10). **Belum dicek ulang di
  Srikandi** setelah perbaikan.
- Diuji: 9 surat x Kepala/Plh; pratinjau, validasi, lepas centang; form 1366 / 360 / 320 px tanpa
  gulir horizontal.

### Unduh PDF (Format Srikandi, 26-11-2026)
Saat Format Srikandi dicentang, tombol utama menjadi **Unduh PDF** (juga Ctrl+P, dan di tab HP).
Tidak ada dialog cetak: `assets/pdf.js` menulis PDF langsung dari surat yang tertata di layar.
Keputusan pemilik: hanya untuk Format Srikandi; surat 2 halaman pun langsung PDF (tanpa pengecualian,
pengguna tidak mahir komputer).
- **Huruf:** PDF menyatakan **Arial** / **Arial,Bold** (N7: TimesNewRoman), TrueType WinAnsi **tanpa
  file huruf** (lisensi Arial tidak mengizinkan disebarkan). Di Windows tampil & tercetak dengan
  Arial terpasang. Helvetica sengaja tidak dipakai: lebarnya sama dengan Arial tetapi bentuknya beda
  (PMA mewajibkan Arial). `/Widths` diukur dari huruf di browser (canvas, 1000 px).
- **Letak:** setiap kata ditulis di posisinya dari `getClientRects` (rata kanan-kiri ikut persis),
  garis dasar dari probe `jarakBaseline()`, kerning pasangan huruf diukur dari browser dan ditulis
  sebagai geseran `TJ`. Spasi sesudah kata ikut ditulis agar teks bisa dicari/disalin utuh.
- **Lain-lain:** nomor daftar `<ol>` (1. / a.) digambar sendiri, kotak ☑ N7 digambar sebagai kotak
  bercentang, garis bawah nama N7, garis tepi elemen (garis kop, kotak meterai putus-putus), logo
  JPEG (dari canvas; bila tercemar di `file://`, pakai `assets/logo-pdf.js`). Bila `logo-kemenag.png`
  diganti, buat ulang `logo-pdf.js` (JPEG latar putih, lebar ±470 px, base64).
- **Halaman:** ukuran A4/F4 ikut surat; ruang tepi sama dengan `@page` (`TEPI` di pdf.js). Dipenggal
  per baris teks seperti Chrome; blok `break-inside: avoid` (tanda tangan, saksi) utuh; orphans/widows
  2; baris pertama halaman baru diletakkan menurut tinggi barisnya; nomor "- 2 -" di halaman 2 dst.
  (bukan formulir).
- **Alur:** layar lebar: `app.js` kirim `{kua:'pdf', data}` → iframe render + `buatPdf()` → balas
  `{kua:'pdfSiap', bytes, nama}` (ArrayBuffer ditransfer) → induk mengunduh (`KUAUtil.unduh`); gagal →
  `{kua:'pdfGagal'}` → pesan. Tab HP: tombol `btnCetak` menjadi "Unduh PDF". Nama file = judul surat.
- **Diuji:** 9 surat + surat 2 halaman (Memeluk Islam, 30 saksi), dirender mesin PDF Windows
  (`Windows.Data.Pdf`, Arial asli) dan dibandingkan piksel dengan PDF Chrome: beda > 1 piksel
  0,4 sampai 2,5% (pembulatan tepi huruf; Ikrar 8,5% karena huruf 11 pt), pemenggalan halaman sama.
  Unduhan sungguhan (klik mouse & Ctrl+P, dua kali berturut-turut) di `file://` dan http.
  Catatan uji headless: `.click()` lewat skrip tidak dianggap klik pengguna, jadi unduhan bisa diblokir;
  pakai `Input.dispatchMouseEvent`.

## Template yang sudah ada (11)
1. `puskesmas-laki` — Pengantar Puskesmas, calon pengantin **laki-laki** (pemeriksaan kesehatan).
2. `puskesmas-perempuan` — Pengantar Puskesmas, calon pengantin **perempuan** (imunisasi TT & cek kehamilan).
3. `dispensasi-nikah` — Permohonan **Dispensasi Nikah** ke Camat (2 orang: calon suami & istri,
   rencana akad, 2 paragraf isi).
4. `n7-penolakan-kehendak` — **Formulir Model N7** (pemberitahuan/penolakan kehendak nikah/rujuk).
   Pakai tata letak formulir (`formLayout`): kop tengah tanpa logo & tanpa garis, ada `lampiranRef`,
   `judulFormulir`, `modelKode`, `kopBaris`, `tanggalTanpaKota`. Dua blok pilihan dengan daftar
   syarat **dinamis** dari field `list`; blok hanya tampil bila daftarnya diisi, dan blok yang tampil
   otomatis bertanda ☑. Penutup `wassalam: true`.

5. `keterangan-bimwin` — **Surat Keterangan Sudah Mengikuti Bimbingan Catin** (BIMWIN).
   Judul + nomor di tengah (`judulSurat`), tanpa tujuan & tanpa salam, tanggal hanya di atas
   blok tanda tangan (`tanggalDiTtd`). Badan surat memuat **dua blok identitas**: penanda tangan
   (otomatis ikut pilihan Kepala/Plh lewat `KUAUtil.ttdAktif`) lalu calon pengantin.
   Field `pihak` memilih "Calon Suami"/"Calon Istri" — dipakai di kalimat pengantar sekaligus isi.
   Nama hari pelaksanaan bimbingan dihitung otomatis dari tanggal (`KUAUtil.hariIndo`).

   > Surat contoh dari KUA menulis "Calon Istri" pada blok data padahal isinya calon suami, dan
   > memuat beberapa salah ketik ("Tersusun", "di selerenggarakan"). Di template ini ejaan sudah
   > dirapikan dan pilihan suami/istri dijadikan satu field agar tidak lagi bisa keliru.
   > Kota pada tanda tangan mengikuti `config.js` (**Longkib**), bukan "Subulussalam" seperti
   > pada surat contoh, supaya konsisten dengan surat lain.

6. `keterangan-memeluk-islam` — **Surat Keterangan Memeluk Agama Islam** (dari contoh
   `SURAT Pernyataan memeluk agama islam.docx`; isinya keterangan dari Kepala KUA, jadi berbentuk
   Surat Keterangan). Data yang bersangkutan (+ NIK, jenis kelamin, agama sebelumnya), lalu
   "Berdasarkan data yang diterima Kantor Urusan Agama Kecamatan Longkib, ..." + Hari/Tanggal
   (hari dihitung otomatis — contoh lama salah menulis "Jum'at 13 Agustus 2026", padahal Kamis),
   Tempat, **Dibimbing oleh**, Saksi-saksi (field `list`, dinomori otomatis).
7. `ikrar-taukil-wali` — **Surat Ikrar Taukil Wali** (dari `SURAT WAKILAH.docx`). Wali nasab yang
   berhalangan hadir mewakilkan akad kepada KUA tempat akad. `hubunganWali` (dropdown: ayah,
   kakek, saudara, keponakan, paman, sepupu) mengubah frasa "adalah wali nasab (...)" dan sebutan
   di ikrar ("anak perempuan saya", "cucu perempuan saya", dst. — lihat `HUBUNGAN_WALI`).
   Mahar teks bebas + `pembayaranMahar` (Dibayar Tunai/Terutang). Tanda tangan khusus lewat
   `ttdHTML`: [Mengetahui Kepala KUA | Wali + kotak Meterai Rp10.000], lalu judul
   **"SAKSI-SAKSI IKRAR:"** dan [Saksi I | Saksi II], masing-masing data diri + **"Tanda Tangan
   Saksi I:"** di atas ruang tanda tangan (mengikuti `SURAT WAKILAH.docx`; dua label ini sempat
   terlewat saat template dibuat dan dikembalikan 16-11-2026). Judul + kolom saksi dibungkus
   `.saksi-blok` agar tidak terpisah antarhalaman.
   Bukan naskah dinas KUA, jadi memakai `hurufKecil` (11 pt) + `compact` agar muat 1 halaman,
   ditambah `kertasF4BilaTumpah`: bila data sangat panjang, kertas otomatis diganti ke F4 agar
   tanda tangan saksi tidak terpisah sendirian di halaman 2 (lihat *Kertas otomatis F4*).
   > **11 pt adalah keputusan pemilik (16-11-2026).** 12 pt sudah diukur: data normal pun tidak
   > muat A4 (selalu F4), dan data panjang tetap 2 halaman meski di F4. Jangan ubah tanpa bertanya.
8. `rekomendasi-simas` — **Rekomendasi Bantuan Masjid (SIMAS)** (dari `Surat Rekomendasi SIMAS.pdf`).
   Bentuk Rekomendasi PMA: **Dasar** (field `list` opsional — tidak tampil bila kosong) dan
   **Menimbang** (disusun otomatis: masjid terdaftar di SIMAS + berada di wilayah kerja KUA),
   identitas pemberi, "Dengan ini memberikan rekomendasi kepada:", paragraf "Untuk ...".
   > Nomor juknis bantuan masjid 2026 tidak dipublikasikan daring (yang ditemukan hanya juknis
   > lama, mis. Kepdirjen Bimas Islam 224/2022). Bila juknis 2026 sudah didapat, isi kolom Dasar,
   > atau jadikan isi tetap di fungsi `items` pada `konsiderans` template ini.

9. `rekomendasi-nikah` — **Rekomendasi Nikah (Model N10)** (dari `Surat Rekomendasi Nikah.pdf`,
   keluaran SIMKAH; ditambahkan 26-11-2026). Di menu: kelompok **Lampiran Kep. Dirjen Bimas Islam**,
   tepat di bawah N7 (permintaan pemilik; di `KUA_TEMPLATES` objeknya langsung setelah N7).
   Keputusan pemilik: **bentuk mengikuti contoh** (bukan
   surat dinas PMA), **calon pengantin dari Longkib bisa suami atau istri** (`asalCatin`), nama &
   alamat **huruf awal kapital** (contoh kapital semua). Kop PMA biasa + "Model N10" tebal kanan atas,
   tanggal tanpa kota sebaris Nomor, `metaRows` Nomor Pendaftaran (**tidak wajib**; bila kosong
   barisnya tetap tampil dengan isian kosong) / Lampiran "1 Berkas" / Perihal
   "Rekomendasi" (tebal), "Yth." sebaris sendiri + "Kepala KUA Kecamatan/PPN Perwakilan RI" + "KUA
   [kuaAkad]". Dua blok data (`barisCatinN10`): blok pertama = yang datang ke KUA Longkib ("telah
   datang ke kantor kami seorang Laki-laki/Perempuan"), blok kedua = pasangannya. Kalimat pengantar
   & penutup tebal, rata kiri seperti contoh; koma ditambahkan setelah "PMA Nomor 30 Tahun 2024".
   Tanda tangan bentuk biasa (jabatan dari `config.js`, ikut Kepala/Plh; contoh menulis
   "Kepala/Penghulu" + nama bergelar).
   > **11 pt (`hurufKecil`) adalah keputusan pemilik (26-11-2026).** Di 12 pt dengan ruang tepi PMA,
   > isi N10 selalu F4 (contoh SIMKAH memakai ±11 pt dan ruang tepi sempit). Di 11 pt: data biasa A4
   > sisa ±14 mm (Format Srikandi ±7 mm); alamat & nama sangat panjang A4 sisa ±1 mm, dengan Format
   > Srikandi pindah ke F4 (`kertasF4BilaTumpah`). Semua 1 halaman, dicek lewat PDF sungguhan.

10. `surat-tugas-penyuluh`: **Surat Tugas Penyuluh Agama Islam** (dari `surat Tugas Penyuluh.docx`,
    ditambahkan 1-12-2026). Kategori menu **Kepegawaian**. Contohnya draf yang masih bercampur kalimat SK
    pengangkatan ("nama-nama yang tercantum dalam lampiran Keputusan ini"), Dasar berupa kalimat
    penjelasan, salah ketik, dan tanggal diketik manual. Keputusan pemilik: **disusun ulang**, untuk
    **satu orang**, baris "Peran" diganti **Pangkat/Golongan (PNS dan PPPK)**, **tugas diisi staf**.
    - Bentuk surat tugas: `jenisNaskah: 'Surat Tugas'` + NOMOR, lalu **Menimbang** (a, b; tetap),
      **Dasar** (1, 2; tetap), "Memberi Tugas" di tengah, **Kepada** (tabel Nama/NIP/Pangkat/Jabatan),
      **Untuk** (daftar tugas dari field `tugas`), penutup dari contoh (ejaan dirapikan), tanggal di
      atas jabatan. Semua blok lewat `konsiderans` (lihat *Properti naskah berjudul*).
    - **Dasar** (diperiksa 1-12-2026): PermenPANRB 9/2021 tentang Jabatan Fungsional Penyuluh Agama
      (dicabut sebagian oleh PermenPANRB 1/2023, masih dirujuk Permenag 11/2025) dan PMA 24/2024 tentang
      Organisasi dan Tata Kerja KUA (pengganti PMA 34/2016 jo. 22/2021). Bila berubah, edit `items`
      blok Dasar di template ini.
    - **Pangkat/Golongan** satu dropdown berkelompok (`group`): **PNS** I/a sampai IV/e ("Penata Muda
      (III/a)") dan **PPPK** golongan I sampai XVII (nilai `pppk:IX`). Di surat: PNS → baris
      "Pangkat/Golongan", PPPK → baris "Golongan : IX" (PPPK tidak berpangkat; `barisPangkat()`).
    - **NIP** 18 digit, label "NIP" untuk PNS maupun PPPK (seperti contoh; BKN menyebut nomor PPPK
      "NI PPPK", ganti label bila kantor memakainya). Jabatan bawaan "Penyuluh Agama Islam".
    - `kertasF4BilaTumpah`: daftar tugas panjang → F4. Data biasa (2 tugas) A4 dengan sisa ±25 mm
      (Format Srikandi).
    - Diuji 1-12-2026 (Chrome headless + DevTools, server lokal): validasi kolom wajib & NIP 17 digit,
      sorotan pratinjau semua kolom (termasuk "IX" PPPK dan "Untuk" saat daftar kosong), 9 tugas → F4
      lalu kembali A4, Unduh PDF dengan klik mouse (PDF berisi teks, tata letak sama dengan pratinjau),
      form 360 px tanpa gulir horizontal. Rekomendasi SIMAS (pemakai `konsiderans` lain) tetap sama.

11. `formulir-cuti`: **Formulir Permintaan dan Pemberian Cuti** (dari `Formulir Cuti.docx`, ditambahkan
    1-12-2026). Kategori **Kepegawaian**. Bentuk formulir BKN seperti contoh: tanpa kop, "Subulussalam,
    [tanggal]" + "Kepada Yth. Kepala Kantor Kementerian Agama Kota Subulussalam" di kanan atas, judul, lalu
    delapan bagian bertabel (I Data Pegawai sampai VIII Keputusan Pejabat). Disusun lewat `susun` (lihat
    *Properti lain*), bukan bentuk surat PMA. Semua keputusan di bawah dari pemilik (1-12-2026).
    - **Kertas & huruf:** A4, **Arial 10 pt** (contoh: F4, 9 pt), F4 otomatis bila tumpah. Ruang tepi
      15/15/15/20 mm (`@page cuti`), celah sel 0,2 mm, jarak antarbagian 2 mm, ruang tanda tangan 3 baris:
      data contoh A4 dengan sisa ±7 mm; alasan 3 baris → F4. **Tanpa Format Srikandi** (`tanpaSrikandi`).
    - **Ikuti contoh:** tempat "Subulussalam", nama pejabat **bergelar** (`namaGelar` Kepala KUA di config,
      `pejabatCuti` Kepala Kantor "Munawar, S.E., M.Si."), lama cuti "Selama 4 (empat) | Hari" untuk semua
      jenis cuti. Nama tanpa tanda kurung; label baris sisa N-2/N-1/N (contoh: "N2", "N1", "2026").
    - **Jenis ASN** PNS/PPPK **tanpa nilai bawaan**; **NIP terkunci** (`aktifBila`, "Pilih Jenis ASN dulu")
      sampai Jenis ASN dipilih (hanya di surat yang punya kolom Jenis ASN; Surat Tugas tidak).
    - **Masa kerja otomatis** (`masaKerja()`) sampai tanggal surat, "04 Tahun 05 Bulan" (contoh docx lama
      menulis 04 Tahun 07 Bulan; pemilik: hitungan NIP yang benar). PNS: NIP digit 9-12 & 13-14, TMT tanggal 1.
      PPPK: NI PPPK hanya memuat tahun (digit 13-14 = kode "21"), jadi muncul kolom **TMT PPPK** yang diketik
      staf (pemilik: data TMT per angkatan tidak tersedia, kolom ketik cukup; kalender maks hari ini; harus
      sebelum tanggal surat).
    - **Penjagaan PNS + NIP PPPK** (`cekNipPns()`): kolom NIP langsung merah saat digit ke-18 diketik atau
      Jenis ASN diganti (`periksaLangsung`): "Bukan NIP PNS. Pilih Jenis ASN PPPK." (pesan ringkas, permintaan
      pemilik).
    - **Penjagaan Jenis ASN lewat rekap** (`cekJenisAsn()`, perbaikan bug yang dilaporkan pemilik 1-12-2026:
      nama & NIP PNS benar lalu Jenis ASN diganti PPPK tetap bisa dicetak). Pilihan pemilik: cara (b), dari rekap,
      bukan dari kode NIP (aturan kode NI PPPK tidak ada di sumber resmi). Apps Script v7 mengirim `jenis` dari
      kolom **"Pangkat / Golongan"** (`jenisDariGolongan`: "III/a" / "Penata Muda (III/a)" = PNS, angka Romawi
      "IX" / "Golongan V" = PPPK, lainnya kosong), **hanya bila nama & NIP cocok**. Jenis ASN berbeda → kolom NIP
      merah "Di rekap cuti pegawai ini PNS. Pilih Jenis ASN PNS." (atau PPPK), Cetak ditolak. Diperiksa langsung
      saat Jenis ASN / Nama diganti dan saat jawaban rekap tiba (`periksaLangsung: ['jenisAsn', 'nama']`,
      `periksaUlang`). **Cadangan dari kode NIP** (cara (a), ditambahkan atas permintaan pemilik 2-12-2026): bila
      rekap tidak memberi jenis (NIP tidak ada di rekap, rekap tak terbaca / masih dimuat, nama tidak cocok),
      PPPK dengan digit 13-14 NIP = bulan (01-12) ditolak "Ini NIP PNS. Pilih Jenis ASN PNS." (NI PPPK berkode
      "21"). Jawaban rekap selalu didahulukan; arah PNS + NI PPPK tetap lewat `cekNipPns`. Diuji MCP: NIP PNS di
      luar rekap + PPPK merah, + PNS bersih; NI PPPK di luar rekap + PNS merah, + PPPK bersih; nama salah → Nama
      merah dan NIP merah (cadangan); nama benar → pesan rekap; fetch gagal (internet putus) → cadangan berlaku. Rekap 2-12-2026: 65 pegawai, 25 "x/y" semuanya NIP PNS, 40 Romawi
      semuanya NI PPPK ("21"); web app menjawab `jenis` benar 65/65, tidak ada `jenis` untuk nama salah/kosong.
      Diuji lewat Chrome DevTools MCP: PNS → PPPK merah & Cetak ditolak (satu-satunya kolom merah), kembali PNS →
      tercetak, masa kerja dari NIP; PPPK → PNS merah ("Bukan NIP PNS"); nama orang lain → hanya Nama merah;
      nama dikembalikan → NIP merah lagi tanpa menunggu; NIP belum lengkap tidak merah saat mengetik Nama.
      Uji `uji-akhir.mjs` 42/42 lulus, 10 surat lain identik (20/20).
    - `periksaLangsung` (app.js): kolom bermaxlength (NIP) yang belum lengkap tidak diperiksa pada event `input`,
      baik dari kolom itu sendiri maupun kolom pemicu (Nama); diperiksa saat kolom ditinggalkan (`change`) atau
      Cetak. `periksaUlang` juga melewati kolom yang belum lengkap.
    - **Jabatan** dropdown berkelompok: Penghulu / Penyuluh Agama Islam (Ahli Pertama sampai Ahli Utama,
      "Penghulu - Ahli Pertama") dan Penata Layanan Operasional ("Penatapa" di pesan = salah ketik).
    - **Lamanya cuti otomatis** (tidak diketik; `lamaCuti()` → `KUAUtil.hariKerja`): hari kerja Senin-Jumat
      dikurangi **libur nasional & cuti bersama** di `assets/libur.js` (SKB 3 Menteri 2026 & 2027, setneg.go.id).
      Keterangan form ringkas: "3 hari kerja" / "Tidak dihitung: Sabtu/Minggu, 14 Mei (libur), 15 Mei (cuti
      bersama)." Ditolak langsung: selesai sebelum mulai ("Harus sesudah tanggal mulai."), tanpa hari kerja,
      dan **tahun tanpa data libur** ("Data libur 2028 belum ada. Hubungi pengelola aplikasi.").
      > **Pembaruan tahunan: Pull Request otomatis** (pilihan pemilik): `.github/workflows/libur.yml` setiap
      > Senin September-Desember menjalankan `.github/scripts/perbarui-libur.mjs` (baca artikel SKB di
      > setneg.go.id, slug `inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_<tahun>`) dan membuka PR
      > cabang `libur-<tahun>` untuk diperiksa pemilik. Hanya bila jumlah tanggal terbaca = jumlah yang disebut
      > artikel; 404 = belum terbit; gagal = email GitHub, tambah manual. Diuji dengan halaman 2026 (bentuk
      > "1. 21-22 Maret (Sabtu-Minggu): ...") & 2027 (bentuk "Rabu-Kamis, 10-11 Maret 2027: ..."): sama persis
      > dengan data. Syarat sekali setelah push: Settings > Actions > General > "Allow GitHub Actions to create
      > and approve pull requests". Uji lokal: `node .github/scripts/perbarui-libur.mjs --uji <html> <tahun>`.
      > Dicocokkan dengan rekap cuti Kankemenag 2026 (tab Kantor Kemenag, 115 kelompok): 109 sama. 6 beda:
      > 4 menghitung hari Sabtu (2 pegawai, tampaknya 6 hari kerja), 2 tampak salah hitung di rekap.
    - **Sisa cuti otomatis dari rekap** lewat **Google Apps Script** (lihat bagian *Google Apps Script (rekap
      cuti)*): Google Sheet "Pendataan Cuti Tahunan ASN Kemenag Subulussalam", **tab KUA** (semua KUA; 64 pegawai
      per 1-12-2026). `assets/rekap-cuti.js` bertanya ke web app per NIP (`config.js` → `rekapCutiUrl`) dan
      menerima angka NIP itu saja, tanpa nama. **Alamat sheet tidak ada di repo** (keputusan pemilik: repo publik;
      sempat dicoba "tempel tautan per perangkat", diganti Apps Script). Kolom N di sheet = 12 dikurangi cuti
      yang sudah diambil; di formulir ditulis **sisa sebelum cuti ini** (cuti tercatat yang mulai pada/sesudah
      tanggal mulai ditambahkan kembali). Cocok dengan contoh docx (cuti 31 Agustus: 6/6/6). "-" (PPPK baru)
      ditulis "-". Bila ada: kolom terisi & terkunci (`otomatis`). **Pagar:** tahun cuti ≠ tahun rekap ("Rekap
      cuti 2027 belum ada. Isi manual."), NIP tidak ada, atau rekap gagal dibaca (dicoba lagi 30 detik
      kemudian) → kolom dibuka, isi manual. Jalan juga saat dibuka dari file:// (web app mengizinkan semua asal).
      > Tanggal salah ketik di luar tahun rekap (mis. 2027 di sheet 2026) diabaikan. Diperiksa 1-12-2026: jawaban
      > web app sama dengan sheet untuk 64 dari 64 NIP (sisa N-2/N-1/N & semua tanggal cuti).
    - **Nama & NIP harus milik orang yang sama** (pemilik, 1-12-2026): nama ketikan ikut ditanyakan ke web app
      (`&nama=`), skrip menjawab `namaCocok`/`namaMirip` (nama di rekap tidak pernah dikirim). `bandingNama` (v6):
      **cocok** = sama setelah dirapikan (huruf besar/kecil, spasi termasuk spasi hilang, tanda baca & petik, gelar:
      sesudah koma / kata bertitik / daftar `GELAR` seperti SH, SHI, SE; variasi Muhammad/Mhd/Moh); **mirip** = salah
      ketik <= 1 huruf (nama < 12 huruf) atau <= 2 huruf (huruf tertukar = 1), atau nama tengah kurang/lebih asal >= 2
      kata sama berurutan → data tetap diberikan, kolom Nama diberi **petunjuk kuning** "Ejaan nama sedikit berbeda
      dengan rekap cuti. Periksa kembali." (`petunjuk`, tidak memblokir cetak; rekap sendiri bisa salah ketik);
      **beda** → ditolak. Diuji lokal 1-12-2026: nama sendiri 64/64 & versi ketikan 64/64 cocok, 4.032 pasangan NIP +
      nama pegawai lain semuanya "beda" (tidak ada yang keliru mirip). Tidak cocok → kolom Nama merah "Nama tidak cocok
      dengan NIP di rekap cuti.", sisa cuti tidak diisi, Cetak ditolak. NIP tidak ada di rekap / rekap tidak
      terbaca → tidak diperiksa. Pertanyaan ditunda 0,6 detik sesudah berhenti mengetik. **Skrip hanya memberi angka
      sisa & tanggal cuti bila nama & NIP cocok** (v5, keputusan pemilik: alamat web app ada di repo publik, NIP saja
      tidak boleh cukup untuk melihat data cuti seseorang); aplikasi baru bertanya setelah Nama & NIP terisi. Diperiksa 1-12-2026 untuk
      64 pegawai: nama di sheet & versi ketikan ("Huruf Awal, Gelar") cocok 64/64, nama pegawai lain ditolak 64/64.
    - **Plh. Kepala KUA** (berlaku semua surat, lihat *Penanda tangan*) dan **Plh. Kepala Kantor** (bagian VIII,
      `pejabatCuti` → `plh`): nama & NIP diketik staf; kolom muncul saat Plh dipilih dan wajib diisi.
    - Isian kosong di formulir diganti spasi tak terputus (`isian()`), agar sorotan pratinjau jatuh di tempat
      isian (mis. nama Plh), bukan di kata sebelumnya ("Subulussalam").
    - Diuji 1-12-2026 (Chrome headless + DevTools, server lokal, `uji-akhir.mjs` di scratchpad sesi): 41
      pemeriksaan lulus, lalu 42 setelah aturan nama & NIP (semua ketentuan di atas, web app Apps Script
      sungguhan, file://, HP 320 px). Juga diuji lewat **Chrome DevTools MCP** (klik & ketik di Chrome yang
      bisa ditonton pemilik) untuk 30 aturan pemilik; PDF A4 1
      halaman; ke-10 surat lama identik dengan versi sebelumnya (dengan & tanpa Srikandi, Plh diketik). Sorotan
      26 kolom tanggal di 11 surat tepat di teks tanggalnya (skrip, `focus()`).
    - **Sorotan kolom tanggal lewat Chrome DevTools MCP** (2-12-2026, situs live, klik sungguhan pada kolom
      tanggal, yang juga membuka kalender): 27 kolom di 11 surat (26 + TMT PPPK) semuanya lulus, sorotan tepat di
      teks tanggalnya ("24 Agustus 2026", "3 September 2026", "7 Agustus 1988") dan terlihat di pratinjau. TMT PPPK
      tidak tercetak sebagai tanggal, sorotannya di hasil hitungan Masa Kerja ("03 Tahun 04 Bulan"), sesuai.
      Memilih tanggal lewat kalender (klik angka 11) → sorotan pindah ke "11 September 2026", kalender tertutup,
      lamanya cuti ikut berubah. Pratinjau digulir ke bawah lalu klik Tanggal Surat → pratinjau menggulir naik
      sendiri (635 → 0), sorotan terlihat. Catatan uji: jendela Chrome MCP di laptop ini hanya ±638 px CSS
      (skala 150%), jadi tampilan lebar diuji dengan emulasi 1366 px; kolom di bawah bilah tombol yang menempel
      di bawah layar perlu digulir dulu sebelum diklik (klik MCP tanpa gulir mengenai tombol Cetak).

### Properti khusus tata letak formulir (dipakai N7)
- `formLayout: true` → kop teks rata tengah tanpa logo/garis (bukan kop 3 kolom standar).
- `lampiranRef: [...]` → teks kecil kiri atas (mis. "Lampiran XI" / dasar hukum).
- `judulFormulir`, `modelKode` → judul formulir di tengah + kode model di kanan.
- `kopBaris: [...]` → baris instansi pada kop polos (terpisah dari `config.js`).
- `tanggalTanpaKota: true` → tanggal tampil tanpa awalan kota ("Longkib, ").
- `metaRows: [{label,value(d)}]` → baris meta tambahan setelah "Nomor" (mis. Lampiran, Perihal).
- `checklist: [{heading, listKey}]` → blok □ + daftar bernomor; `listKey` menunjuk field `list`.
- `wassalam: true` → tampilkan "Wassalam," di atas blok tanda tangan.
- `tujuan`/`pembuka` kini boleh berisi **fungsi** `function(d)` untuk baris/paragraf dinamis.

### Properti surat dinas (Puskesmas, Dispensasi, Rekomendasi Nikah)
- `hal` → baris "Hal"; `sifat` (bawaan "Biasa") dan `lampiran` (bawaan "-") boleh diisi.
- `metaRows: [{label, value(d), tebal}]` → **menggantikan** Sifat/Lampiran/Hal di bawah baris Nomor
  (N10: Nomor Pendaftaran, Lampiran, Perihal tebal).
- `modelKode` di luar formulir → kode model tebal di kanan atas, di bawah kop (N10).
- `kelas: 'n10'` → kelas tambahan pada `.page` untuk gaya khusus satu template (`surat.css`).
- `letterRows` boleh **fungsi(d)** yang mengembalikan daftar baris (urutan blok bergantung isian),
  dan `{heading}` boleh fungsi. `isi` dengan `cls: 'tebal'` → paragraf tebal.
- `yth: ['Camat Longkib', 'di Tempat']` → blok "Yth." (bentuk lama `tujuan` hanya dipakai N7).

### Properti naskah berjudul (surat keterangan, rekomendasi, ikrar)
- `jenisNaskah: 'Surat Keterangan'` → baris tebal kapital di tengah; `judulSurat` (string/fungsi)
  → baris judul kapital di bawahnya; lalu "NOMOR: ...". Nomor tidak tampil di kiri atas.
- `tanggalDiTtd: true` → tempat-tanggal di atas jabatan pada blok tanda tangan.
- `konsiderans: [{label, items(d), gaya:'huruf'}]` → blok "Dasar :" / "Menimbang :" bernomor
  1. 2. / a. b.; butir kosong dibuang, tanda baca akhir dirapikan (";" lalu "."). Blok tanpa butir
  tidak tampil, kecuali diberi `selaluTampil: true` (Untuk pada surat tugas, agar tempatnya terlihat
  di pratinjau). Bentuk lain di daftar yang sama (surat tugas): `{tengah: 'Memberi Tugas'}` → baris
  di tengah; `{label: 'Kepada', baris(d)}` → tabel `[label, nilai]` di kanan label (`surat.css`:
  `table.konsiderans table.data`).
- `letterRows` menerima `{ text: '...' | function(d), indent: true }` → kalimat biasa di antara
  dua tabel data (mis. "dengan ini menerangkan bahwa:"); `indent` = alinea menjorok.
- Konstanta `BARIS_PENANDA_TANGAN` (Nama/NIP/Jabatan, ikut Kepala/Plh) dipakai ulang.

### Properti lain
- `isi` boleh berisi objek `{ text, cls }`: `cls: 'tanpa-indent'` (lanjutan kalimat setelah tabel,
  paragraf "Untuk ..."), `cls: 'ikrar'` (blok kutipan menjorok kiri-kanan). `penutup` boleh fungsi.
- `ttdHTML: function(d, h)` → tata letak tanda tangan khusus; `h` berisi `esc`, `tabel(rows, cls)`,
  `tglTeks`, `ttd`, `jabatanHTML(ttd)`, `namaHTML(ttd)`, `ruangTtd()` (ruang tanda tangan pejabat;
  berisi `${ttd_pengirim}` pada Format Srikandi). Dipakai taukil wali.
- `hurufKecil: true` → huruf 11 pt (hanya untuk formulir non-naskah-dinas yang panjang).
- `kertasF4BilaTumpah: true` → kertas A4 otomatis diganti ke F4 / Folio bila isi tidak muat
  1 halaman A4; huruf tidak diubah (lihat *Kertas otomatis F4*). Bila F4 pun tidak muat, garis batas
  & badge "Lebih dari 1 halaman" tetap muncul. Saat ini Ikrar, N10, Dispensasi; surat lain cukup ditambah
  properti ini bila perlu.
- `placeholder: { nomor: '...' }` → contoh isian per template (mis. format nomor SKet/Rek).
- `susun: function(d, h)` → template menyusun **seluruh isi lembar** sendiri (formulir cuti); bagian
  bawaan (kop, nomor, tanda tangan) tidak dipakai. `h` = `esc`, `nl2br`, `tglTeks` ("Longkib, ..."), `ttd`
  (Kepala/Plh pilihan form). Nilai pilihan yang dibandingkan pakai `polos()` (buang penanda pratinjau).
- `tepi: 'cuti'` → kunci ruang tepi atas+bawah di `TEPI_ATAS_BAWAH` (`surat.js`) untuk garis batas
  halaman 1 & peralihan F4 (cuti: 30 mm → A4 267 mm, F4 300 mm); pasangannya `@page cuti` di `surat.css`.
  Bawaan: `formulir` (N7) atau `biasa`. `pdf.js` belum mengenal `tepi` (cuti tidak memakai Unduh PDF).
- `tanpaSrikandi: true` → pilihan Format Srikandi disembunyikan untuk surat ini (`form.tanpa-srikandi`).

### Helper di `util.js`
- `KUAUtil.tglIndo(iso)` → "8 Juni 2026"; `KUAUtil.hariIndo(iso)` → "Senin".
- `KUAUtil.terbilang(n)` → 4 → "empat", 12 → "dua belas" (1 sampai 999; formulir cuti).
- `KUAUtil.hariKerja(mulai, selesai)` → `{hari, akhirPekan, dilewati, tanpaData}`: hari kerja Senin-Jumat
  dikurangi `window.KUA_LIBUR` (`assets/libur.js`, dimuat di index.html & surat.html sebelum templates.js).
- `KUAUtil.ttdAktif(d)` → entri penanda tangan yang berlaku (pilihan form, atau entri pertama
  `config.js`). Dipakai `surat.js` untuk blok tanda tangan, dan oleh template yang perlu
  menyebut identitas penanda tangan di badan surat.
- `KUAUtil.nipSaja(nip)` → buang awalan "NIP. " untuk baris yang sudah berlabel "NIP".
- `KUAUtil.konfirmasi({judul, isiHTML, teks, lanjut, batal}, fn)` → dialog `<dialog>` dua tombol
  (gaya `.kua-dialog` ada di `styles.css` **dan** `surat.css`); `fn` dipanggil setelah dialog dihapus.
  `KUAUtil.konfirmasiF4(fn)` → pengingat kertas F4 sebelum mencetak.
  `KUAUtil.unduh(byte, nama, jenis)` → simpan sebagai file unduhan; `KUAUtil.namaFile(judul, '.pdf')`
  → nama file aman (tanpa `/ \ : * ? " < > |`, titik di akhir dibuang agar "S.Ag." tidak jadi "S.Ag..pdf").

## Cara menambah template baru
1. (Bila perlu field baru) tambahkan di `KUA_FIELDS` (`assets/templates.js`).
2. Tambahkan satu objek baru ke `KUA_TEMPLATES` (sudah ada contoh pola di file).
3. Untuk surat panjang yang berisiko tumpah ke halaman 2, set `compact: true`.
4. Tes (lihat di bawah), lalu commit & push.

## Tampilan surat & cetak (`surat.css`)
- Halaman A4 (F4 otomatis untuk template `kertasF4BilaTumpah`), Arial 12, kop PMA (logo kiri, teks
  tengah, satu garis). Ruang tepi lewat `@page` agar berlaku di setiap halaman; halaman pertama
  atas 12 mm.
- Badan surat **rata kanan-kiri (justify)**, **spasi baris 1.15**, alinea menjorok 1,27 cm.
- Blok tanda tangan di kanan, `break-inside: avoid` agar tidak terbelah antar-halaman.
- **Mode `compact`** (`.page.compact`): jarak antar-bagian diringkas untuk surat panjang;
  ruang tepi & ruang tanda tangan tetap sesuai PMA.

## Cara tes hasil ke PDF (verifikasi cepat)
Render `surat.html` dengan data contoh memakai Chrome headless (Windows PowerShell):
```powershell
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = Join-Path $env:TEMP ("kuaP" + [guid]::NewGuid().ToString("N"))
$url = "file:///D:/Projects/kua-longkib/surat.html?__t=puskesmas-laki&nomor=B/123&tanggal=2026-06-12&nama=Budi+Santoso&nik=1207230807880002&tempatLahir=Subulussalam&tanggalLahir=1988-08-07&pekerjaan=ASN&alamat=Subulussalam"
Start-Process -FilePath $chrome -Wait -NoNewWindow -ArgumentList @('--headless', '--disable-gpu',
  '--no-first-run', "--user-data-dir=$prof", '--no-pdf-header-footer',
  '--print-to-pdf=D:\Projects\kua-longkib\__tes.pdf', $url)
```
> Dulu `--virtual-time-budget` membatalkan cetak headless karena `window.print()` otomatis ikut
> terpicu. Cetak otomatis sudah dihapus (lihat *Pratinjau langsung*), tetapi tetap tidak perlu flag itu.
> Untuk menguji pratinjau (klik, ketik, cetak dari iframe) pakai Chrome headless + DevTools
> Protocol dari Node (Node v26 punya `WebSocket` bawaan) dengan server statis lokal, agar
> iframe sama-origin seperti di GitHub Pages.
File uji berpola `__*.pdf`, `__*.png`, `cek-*.pdf`, `contoh-*.pdf` di-*ignore* oleh `.gitignore`.

## Google Apps Script (rekap cuti)
Web app yang menjawab sisa cuti per NIP untuk Formulir Cuti (dibuat 1-12-2026 lewat `clasp`).
- **Akun:** kuakecamatanlongkib@gmail.com (sama dengan akun repo GitHub, keputusan pemilik). Proyek
  "Rekap Cuti KUA Longkib", scriptId `1mhnqKYZSRq595k_YonuVbNQfEQaugb8EsTXVGJmtaFyBj_bwPE-fnlb5`
  (editor: script.google.com/d/<scriptId>/edit). Deployment web app (alamat tetap):
  `AKfycbwt4QmjvpgNu2vS7hoklPUIhhldIhqbpce2TjlOoPOGn8mz41nvRjklWikzlNQSyZs9wg` → `config.js` → `rekapCutiUrl`.
- **Kode** di repo: `apps-script/rekap-cuti.gs` + `apps-script/appsscript.json`, dengan `SHEET_ID = 'ISI_ID_SHEET'`
  (penanda; ID asli hanya di skrip yang terpasang). Izin hanya `spreadsheets.readonly`; sheet dibaca lewat
  layanan lanjutan **Sheets API** (`SpreadsheetApp.openById` menuntut izin baca-tulis, sengaja dihindari).
  Web app: jalan sebagai pemilik, akses "siapa saja"; jawaban disimpan sementara 5 menit (CacheService).
  Angka & tanggal cuti hanya untuk pasangan nama + NIP yang cocok (v5); NIP tak terdaftar dijawab `ada:false`.
  Riwayat deploy: v1 SpreadsheetApp (gagal: perlu izin tulis), v2 Sheets API, v3 Properti Skrip, v4 namaCocok, v5 wajib nama, v6 nama mirip (salah ketik kecil), v7 `jenis` (PNS/PPPK) dari kolom Pangkat / Golongan (2-12-2026; kunci cache `rekap4`).
- **File rekap berganti:** editor skrip > Setelan Project > Properti Skrip > `SHEET_ID` = ID file baru (dan
  `NAMA_TAB` bila nama tab bukan "KUA") > Simpan. Tanpa deploy ulang; alamat web app & aplikasi tetap.
  Diuji 1-12-2026 (pemilik mengubah setelan di Chrome biasa, hasil diperiksa lewat MCP di situs live): `NAMA_TAB` =
  "Kantor Kemenag" → langsung dibaca tab itu (pegawai KUA "NIP tidak ada di rekap cuti. Isi manual.", pegawai
  Kankemenag ada); properti dihapus → kembali ke tab KUA. Google menolak login di Chrome yang dikendalikan MCP
  ("This browser or app may not be secure"), jadi setelan skrip diubah pemilik sendiri.
- **Ubah kode:** salin `apps-script/` ke folder di LUAR repo, isi `SHEET_ID` asli, lalu `clasp push --force` dan
  `clasp update-deployment <deploymentId>` (alamat tetap). `clasp` login dengan akun KUA di atas. Login
  `clasp` akun klinik (hajaraswadklinikgigi@gmail.com) sudah dihapus dari komputer ini atas permintaan pemilik.

## Deploy (update situs live)
```powershell
cd D:\Projects\kua-longkib
git add -A
git commit -m "pesan perubahan"      # tanpa baris co-author
git push origin main                 # login GitHub bila diminta
```
GitHub Pages otomatis membangun ulang dari `main`. Bila pernah me-*rewrite* history,
gunakan `git push --force-with-lease origin main`.

## Ide / kemungkinan lanjutan
- Tambah template surat lain sesuai kebutuhan.
- Penanda abu-abu `[Nama]` untuk kolom kosong di pratinjau (sudah dibahas; diputuskan kosong dulu).
- Opsi nomor surat otomatis (mis. simpan di `localStorage`) bila diinginkan.
- Arsip ke Google Sheets / simpan PDF ke Drive → perlu Google Apps Script (saat ini belum).
