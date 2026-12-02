/**
 * Rekap cuti per NIP untuk aplikasi Surat KUA Longkib (Formulir Cuti: sisa cuti otomatis).
 *
 * Dipasang sebagai Web App di script.google.com oleh akun Google yang bisa membuka sheet
 * "Pendataan Cuti Tahunan ASN Kemenag Subulussalam". Aplikasi memanggil:
 *   <alamat web app>?nip=199001012020011001&nama=Budi%20Santoso
 * Angka sisa & tanggal cuti HANYA diberikan bila nama & NIP milik orang yang sama (keputusan pemilik
 * 1-12-2026: alamat web app ada di repo publik, jadi NIP saja tidak cukup untuk melihat data cuti):
 *   { ok: true, tahun: 2026, ada: true, namaCocok: true, namaMirip: false, jenis: 'PNS', n2: '6', n1: '6', n: '1',
 *     cuti: [{ awal: '2026-01-02', akhir: '2026-01-02', jumlah: 1 }, ...] }
 *   (namaMirip: true -> ejaan sedikit berbeda, lihat bandingNama; data tetap diberikan)
 *   (jenis: 'PNS' | 'PPPK' | '' dari kolom "Pangkat / Golongan", lihat jenisDariGolongan; aplikasi menolak
 *    Jenis ASN yang berbeda)
 *   { ok: true, ada: true, namaCocok: false }       -> nama kosong / tidak cocok: tanpa angka & tanggal
 *   { ok: true, tahun: 2026, ada: false }          -> NIP tidak ada di rekap (staf isi manual)
 *   { ok: false, galat: '...' }                     -> sheet/tab tidak terbaca
 * Nama di rekap tidak pernah dikirim; perbandingan memakai inti nama (tanpa gelar, huruf besar).
 *
 * ID sheet SENGAJA tidak ditulis di repo (repo publik). Isi SHEET_ID di bawah HANYA di script.google.com.
 * Bila Kankemenag membuat file rekap baru (TANPA deploy ulang): editor skrip > Setelan Project (ikon
 * roda gigi) > Properti Skrip > tambah/ubah SHEET_ID = ID file baru (bagian alamat sesudah /d/) > Simpan.
 * Berlaku paling lambat 5 menit kemudian. Properti NAMA_TAB juga bisa diisi bila nama tabnya berubah.
 * Alamat web app tetap sama, aplikasi tidak perlu diubah.
 */
var SHEET_ID = 'ISI_ID_SHEET';   // cadangan bila Properti Skrip SHEET_ID kosong
var NAMA_TAB = 'KUA';            // cadangan bila Properti Skrip NAMA_TAB kosong
var SIMPAN_DETIK = 300;          // rekap disimpan sementara 5 menit agar jawaban cepat

// Properti Skrip (Setelan Project) didahulukan, agar ganti file cukup lewat setelan, tanpa deploy ulang.
function setelan(nama, cadangan) {
  var v = PropertiesService.getScriptProperties().getProperty(nama);
  return (v && String(v).trim()) || cadangan;
}

function doGet(e) {
  var hasil;
  try {
    var nip = String((e && e.parameter && e.parameter.nip) || '').replace(/\D/g, '');
    if (nip.length !== 18) throw new Error('NIP harus 18 digit');
    var rekap = bacaRekap();
    var p = rekap.pegawai[nip];
    var nama = (e && e.parameter && e.parameter.nama) || '';
    var banding = p ? bandingNama(nama, p.token) : 'beda';   // 'cocok' | 'mirip' | 'beda'
    if (!p) hasil = { ok: true, tahun: rekap.tahun, ada: false };
    else if (banding === 'beda') hasil = { ok: true, ada: true, namaCocok: false };
    else hasil = { ok: true, tahun: rekap.tahun, ada: true, namaCocok: true, namaMirip: banding === 'mirip',
      jenis: p.jenis || '', n2: p.n2, n1: p.n1, n: p.n, cuti: p.cuti };
  } catch (err) {
    hasil = { ok: false, galat: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

// Rekap seluruh tab (tanpa nama) -> { tahun, pegawai: { nip: { n2, n1, n, cuti: [...] } } }
// Dibaca lewat layanan lanjutan Sheets API (appsscript.json -> enabledAdvancedServices), bukan
// SpreadsheetApp: SpreadsheetApp.openById menuntut izin baca-TULIS semua spreadsheet, sedangkan Sheets
// API cukup izin baca (spreadsheets.readonly). Nilai yang dibaca = teks seperti tampil di sheet.
function bacaRekap() {
  var id = setelan('SHEET_ID', SHEET_ID), tab = setelan('NAMA_TAB', NAMA_TAB);
  var kunci = 'rekap4:' + id + ':' + tab;   // ganti file/tab -> langsung dibaca ulang (rekap4: ada `jenis`)
  var cache = CacheService.getScriptCache();
  var simpan = cache.get(kunci);
  if (simpan) return JSON.parse(simpan);
  var hasil = Sheets.Spreadsheets.Values.get(id, "'" + tab + "'");
  var rekap = olah(hasil.values || []);
  try { cache.put(kunci, JSON.stringify(rekap), SIMPAN_DETIK); } catch (e) { /* terlalu besar: lewati */ }
  return rekap;
}

function bersih(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

// Gelar tanpa titik yang sering ditulis di rekap ("AHMAD SH", "BUDI SHI"); gelar bertitik
// ("S.Sos.I", "H.", "Lc.") dibuang karena mengandung titik.
var GELAR = ['H', 'HJ', 'DR', 'DRS', 'DRA', 'IR', 'LC', 'SH', 'SHI', 'SE', 'SEI', 'SAG', 'SPD', 'SPDI', 'SSOS',
  'SSOSI', 'SSY', 'SPSI', 'SPSII', 'SFILI', 'SHUM', 'SKOM', 'SIP', 'SKM', 'SS', 'ST', 'SST', 'MH', 'MAG', 'MSI',
  'MPD', 'MPDI', 'MAP', 'MM', 'MA', 'MHI', 'MSY'];
// Penulisan lain "Muhammad" dianggap sama.
var VARIAN_MUHAMMAD = ['MUHAMMAD', 'MUHAMAD', 'MUHAMMED', 'MOHAMMAD', 'MOHAMAD', 'MOHAMMED', 'MOCHAMMAD',
  'MOCHAMAD', 'MOHD', 'MOH', 'MOCH', 'MHD', 'MUH', 'MUHD'];

// "Budi Santoso, S.Sos.I" / "BUDI SANTOSO S.Sos.I" -> ['BUDI', 'SANTOSO'] (kata inti nama untuk dibandingkan):
// huruf besar, tanpa gelar (sesudah koma, kata bertitik, daftar GELAR), tanpa tanda baca & tanda petik.
function tokenNama(s) {
  var t = String(s == null ? '' : s).toUpperCase(), koma = t.indexOf(',');
  if (koma !== -1) t = t.slice(0, koma);   // gelar sesudah koma
  return t.split(/\s+/).filter(function (k) { return k && k.indexOf('.') === -1; })
    .map(function (k) { return k.replace(/[^A-Z]/g, ''); })
    .filter(function (k) { return k && GELAR.indexOf(k) === -1; })
    .map(function (k) { return VARIAN_MUHAMMAD.indexOf(k) !== -1 ? 'MUHAMMAD' : k; });
}

// Nama ketikan vs kata inti nama di rekap (keputusan pemilik 1-12-2026):
//  'cocok' : sama setelah dirapikan (huruf besar/kecil, spasi termasuk spasi hilang, tanda baca, gelar, Muhammad);
//  'mirip' : salah ketik kecil (<= 1 huruf untuk nama < 12 huruf, <= 2 huruf untuk yang lebih panjang; huruf
//            tertukar dihitung 1), atau nama tengah kurang/lebih asal minimal 2 kata sama berurutan;
//  'beda'  : selain itu (nama orang lain). 'mirip' tetap diberi data, aplikasi menampilkan peringatan kuning.
function bandingNama(ketik, rekap) {
  var a = tokenNama(ketik), b = rekap || [];
  if (!a.length || !b.length) return 'beda';
  var sa = a.join(''), sb = b.join('');
  if (sa === sb) return 'cocok';
  var batas = sb.length >= 12 ? 2 : (sb.length >= 5 ? 1 : 0);
  if (jarakEjaan(sa, sb) <= batas) return 'mirip';
  if (Math.min(a.length, b.length) >= 2 && (urutanBagian(a, b) || urutanBagian(b, a))) return 'mirip';
  return 'beda';
}
// Semua kata `kecil` ada di `besar`, berurutan (boleh ada kata lain di sela-selanya).
function urutanBagian(kecil, besar) {
  var i = 0;
  for (var j = 0; j < besar.length && i < kecil.length; j++) if (besar[j] === kecil[i]) i++;
  return i === kecil.length;
}
// Jarak ejaan (Damerau-Levenshtein terbatas): ganti/tambah/hapus satu huruf = 1, dua huruf tertukar = 1.
function jarakEjaan(a, b) {
  var d = [], i, j;
  for (i = 0; i <= a.length; i++) d[i] = [i];
  for (j = 0; j <= b.length; j++) d[0][j] = j;
  for (i = 1; i <= a.length; i++) {
    for (j = 1; j <= b.length; j++) {
      var beda = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + beda);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

// Kolom "Pangkat / Golongan" -> jenis ASN. PNS memakai golongan ruang dengan garis miring ("III/a", juga
// "Penata Muda (III/a)"); PPPK hanya angka Romawi ("IX", "V", "Golongan IX"). Lainnya '' (tidak diperiksa).
// Rekap 1-12-2026: 24 "x/y" semuanya NIP PNS, 40 Romawi semuanya NI PPPK (kode "21").
function jenisDariGolongan(s) {
  var t = bersih(s).toUpperCase();
  if (/\b(IV|III|II|I)\s*\/\s*[A-E]\b/.test(t)) return 'PNS';
  t = t.replace(/^GOL(ONGAN)?\.?\s*/, '');
  if (/^[IVX]+$/.test(t)) return 'PPPK';
  return '';
}

// "2/1/2026" atau "29/01/2026" (hari/bulan/tahun) -> "2026-01-02"
function iso(s) {
  var m = String(s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : null;
}

// Baris judul berisi NIP, Nama, Pangkat / Golongan, (N2), (N1), "... <tahun> Berjalan (N)";
// baris pegawai = NIP 18 digit; baris lanjutan (tanpa NIP) = cuti tambahan pegawai di atasnya.
function olah(baris) {
  var kNip = -1, kNama = -1, kGol = -1, kN2 = -1, kN1 = -1, kN = -1, tahun = 0, mulai = 0, b, k;
  for (b = 0; b < baris.length && kN === -1; b++) {
    for (k = 0; k < baris[b].length; k++) {
      var t = bersih(baris[b][k]);
      if (/^NIP$/i.test(t)) kNip = k;
      else if (/^Nama$/i.test(t)) kNama = k;
      else if (/Pangkat|Golongan/i.test(t)) kGol = k;
      else if (/\(N\s*-?\s*2\)/i.test(t)) kN2 = k;
      else if (/\(N\s*-?\s*1\)/i.test(t)) kN1 = k;
      else if (/Berjalan/i.test(t)) { kN = k; tahun = +((t.match(/(\d{4})/) || [])[1] || 0); }
    }
    mulai = b + 1;
  }
  if (kNip === -1 || kN === -1 || !tahun) throw new Error('Bentuk sheet tidak dikenali');
  var pegawai = {}, kini = null;
  for (var r = mulai; r < baris.length; r++) {
    var row = baris[r], nip = bersih(row[kNip]).replace(/\D/g, '');
    if (nip.length === 18) {
      kini = pegawai[nip] = { n2: bersih(row[kN2]), n1: bersih(row[kN1]), n: bersih(row[kN]), cuti: [],
        jenis: kGol === -1 ? '' : jenisDariGolongan(row[kGol]),
        token: kNama === -1 ? [] : tokenNama(row[kNama]) };   // kata inti nama: hanya untuk namaCocok, tidak dikirim
    } else if (bersih(row[1]) || bersih(row[0])) {
      kini = null;   // judul kelompok (mis. "KUA Kecamatan Penanggalan")
    }
    if (!kini) continue;
    for (k = kN + 1; k + 1 < row.length; k++) {
      var a = iso(row[k]), z = iso(row[k + 1]);
      if (a && z) {
        var j = bersih(row[k + 2]);
        kini.cuti.push({ awal: a, akhir: z, jumlah: /^\d+$/.test(j) ? +j : null });
        k += 2;
      }
    }
  }
  return { tahun: tahun, pegawai: pegawai };
}

// Untuk dicoba di editor (Jalankan > ujiCoba): lihat hasilnya di Log eksekusi.
function ujiCoba() {
  Logger.log(doGet({ parameter: { nip: 'ISI_NIP_UJI' } }).getContent());   // ganti dengan NIP pegawai di rekap
}
