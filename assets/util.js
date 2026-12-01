/* Helper bersama, dipakai oleh index.html dan surat.html (classic script, aman di file://). */
(function () {
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
               'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function todayISO() {
    var t = new Date();
    return t.getFullYear() + '-' +
      String(t.getMonth() + 1).padStart(2, '0') + '-' +
      String(t.getDate()).padStart(2, '0');
  }

  // '2026-06-12' -> '12 Juni 2026'
  function tglIndo(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var d = parseInt(p[2], 10);
    var m = parseInt(p[1], 10) - 1;
    var y = p[0];
    if (isNaN(d) || isNaN(m) || !BULAN[m]) return iso;
    return d + ' ' + BULAN[m] + ' ' + y;
  }

  // '2026-06-08' -> 'Senin'
  function hariIndo(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return '';
    var t = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return isNaN(t.getTime()) ? '' : HARI[t.getDay()];
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function nl2br(s) {
    return esc(s).replace(/\n/g, '<br />');
  }

  function capWords(s) {
    return s.toLowerCase().replace(/\S+/g, function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    });
  }

  // Huruf besar di setiap awal kata: "budi santoso" -> "Budi Santoso".
  // Gelar akademik selalu ditulis setelah koma, jadi bagian SETELAH koma
  // pertama dibiarkan apa adanya: "andi, S.H., M.Kom" -> "Andi, S.H., M.Kom".
  function titleCase(s) {
    s = String(s == null ? '' : s);
    var i = s.indexOf(',');
    if (i === -1) return capWords(s);
    return capWords(s.slice(0, i)) + s.slice(i);
  }

  // Singkatan yang di alamat selalu ditulis kapital semua. Tambahkan di sini bila perlu.
  var SINGKATAN_ALAMAT = ['RT', 'RW'];
  // Angka Romawi I–XXXIX (Dusun II, Lorong IV, Lingkungan XII): hanya huruf I, V, X.
  var ROMAWI = /^x{0,3}(ix|iv|v?i{0,3})$/i;

  // Title Case untuk ALAMAT: setiap kata diawali huruf besar (termasuk setelah koma),
  // kecuali singkatan RT/RW dan angka Romawi yang ditulis kapital semua.
  //   "dusun ii rt 002/rw 001, desa longkib" -> "Dusun II RT 002/RW 001, Desa Longkib"
  // Panjang teks tidak berubah, jadi aman untuk transform langsung saat mengetik.
  function titleCaseAlamat(s) {
    return capWords(String(s == null ? '' : s))
      .replace(/(^|[^A-Za-z])([A-Za-z]+)(?=[^A-Za-z]|$)/g, function (m, awal, kata) {
        var besar = kata.toUpperCase();
        if (SINGKATAN_ALAMAT.indexOf(besar) !== -1 || (kata.length > 1 && ROMAWI.test(kata))) {
          return awal + besar;
        }
        return m;
      });
  }

  // Angka -> kata (1 sampai 999): 4 -> 'empat', 12 -> 'dua belas', 115 -> 'seratus lima belas'.
  // Dipakai "Selama 4 (empat) Hari" pada formulir cuti. Di luar rentang -> angka apa adanya.
  var SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Number(n));
    if (isNaN(n) || n < 0 || n > 999) return String(n);
    if (n < 12) return SATUAN[n];
    if (n < 20) return SATUAN[n - 10] + ' belas';
    if (n < 100) return SATUAN[Math.floor(n / 10)] + ' puluh' + (n % 10 ? ' ' + SATUAN[n % 10] : '');
    var ratus = Math.floor(n / 100), sisa = n % 100;
    return (ratus === 1 ? 'seratus' : SATUAN[ratus] + ' ratus') + (sisa ? ' ' + terbilang(sisa) : '');
  }

  // Hari kerja dari tanggal mulai sampai selesai (keduanya ikut dihitung): Senin sampai Jumat,
  // dikurangi libur nasional & cuti bersama di window.KUA_LIBUR (assets/libur.js).
  // -> null bila tanggal belum lengkap / terbalik, atau
  //    { hari, akhirPekan (jumlah Sabtu/Minggu), dilewati: [{iso, nama, jenis:'libur'|'cuti bersama'}],
  //      tanpaData: [tahun yang belum ada datanya] }
  function hariKerja(mulai, selesai) {
    function keTanggal(iso) {
      var p = String(iso || '').split('-');
      if (p.length !== 3) return null;
      var t = new Date(+p[0], +p[1] - 1, +p[2]);
      return isNaN(t.getTime()) ? null : t;
    }
    var a = keTanggal(mulai), b = keTanggal(selesai);
    if (!a || !b || b < a) return null;
    var data = window.KUA_LIBUR || {};
    var hasil = { hari: 0, akhirPekan: 0, dilewati: [], tanpaData: [] };
    for (var t = a, n = 0; t <= b && n < 4000; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1), n++) {
      var th = t.getFullYear();
      var iso = th + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
      var dt = data[th];
      if (!dt && hasil.tanpaData.indexOf(th) === -1) hasil.tanpaData.push(th);
      if (t.getDay() === 0 || t.getDay() === 6) { hasil.akhirPekan++; continue; }
      var libur = dt && dt.liburNasional && dt.liburNasional[iso];
      var cuti = dt && dt.cutiBersama && dt.cutiBersama[iso];
      if (libur || cuti) {
        hasil.dilewati.push({ iso: iso, nama: libur || cuti, jenis: libur ? 'libur' : 'cuti bersama' });
        continue;
      }
      hasil.hari++;
    }
    return hasil;
  }

  // Gabungan "Tempat, Tanggal Lahir" yang sering dipakai antar-template.
  function tempatTanggalLahir(d) {
    var t = d.tempatLahir || '';
    var tg = tglIndo(d.tanggalLahir || '');
    return t + (t && tg ? ', ' : '') + tg;
  }

  // Penanda tangan yang berlaku untuk sebuah surat: pilihan pada form
  // (data.penandatangan, mis. 'plh'), atau entri pertama config sebagai default.
  // Dipakai surat.js untuk blok tanda tangan, dan oleh template yang perlu
  // menyebut identitas penanda tangan di badan surat.
  // Entri ber-`manual: true` (Plh): nama & NIP diambil dari isian form (namaPlhKua, nipPlhKua).
  function ttdAktif(d) {
    var daftar = (window.KUA_CONFIG && window.KUA_CONFIG.penandatangan) || [];
    var dipilih = daftar.filter(function (p) { return p.id === (d && d.penandatangan); })[0];
    var t = dipilih || daftar[0] || {};
    if (!t.manual) return t;
    var salin = {};
    for (var k in t) salin[k] = t[k];
    salin.nama = (d && d.namaPlhKua) || '';
    salin.nip = (d && d.nipPlhKua) || '';
    return salin;
  }

  // 'NIP. 199606192022031003' -> '199606192022031003' (untuk baris berlabel "NIP")
  function nipSaja(s) {
    return String(s == null ? '' : s).replace(/^NIP\.?\s*/i, '');
  }

  // Dialog konfirmasi sederhana (dipakai index.html & surat.html). opsi: judul, isiHTML,
  // teks (cadangan window.confirm), lanjut, batal, bahaya (tombol lanjut merah). Gaya .kua-dialog ada
  // di styles.css dan surat.css. `lanjut` dipanggil SETELAH dialog dihapus, jadi bila isinya
  // window.print(), dialog tidak ikut tercetak.
  function konfirmasi(opsi, lanjut) {
    var dlg = document.createElement('dialog');
    if (typeof dlg.showModal !== 'function') {          // peramban lama tanpa <dialog>
      if (window.confirm(opsi.teks)) lanjut();
      return;
    }
    dlg.className = 'kua-dialog';
    dlg.innerHTML = '<h2>' + esc(opsi.judul) + '</h2>' + opsi.isiHTML +
      '<div class="kua-dialog-aksi">' +
        '<button type="button" data-ok="0">' + esc(opsi.batal || 'Batal') + '</button>' +
        '<button type="button" data-ok="1" class="utama' + (opsi.bahaya ? ' bahaya' : '') + '">' +
          esc(opsi.lanjut || 'Lanjut') + '</button>' +
      '</div>';
    function tutup(ok) {
      dlg.close();
      if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
      if (ok) lanjut();
    }
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ok]');
      if (b) tutup(b.getAttribute('data-ok') === '1');
    });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); tutup(false); });   // tombol Esc
    document.body.appendChild(dlg);
    dlg.showModal();
    // Aksi berbahaya (mis. menghapus isian): fokus awal di "Batal" agar Enter tidak langsung menghapus.
    dlg.querySelector(opsi.bahaya ? '[data-ok="0"]' : '.utama').focus();
  }

  // Pengingat sebelum mencetak surat yang otomatis memakai kertas F4 (lihat surat.js).
  function konfirmasiF4(lanjut) {
    konfirmasi({
      judul: 'Surat ini memakai kertas F4',
      isiHTML:
        '<p>Isi surat tidak muat di kertas A4, jadi ukuran kertas otomatis diganti ke ' +
        '<strong>F4 / Folio (215 × 330 mm)</strong>. Ukuran huruf tidak diubah.</p>' +
        '<ul>' +
          '<li><strong>Simpan sebagai PDF:</strong> ukuran F4 sudah otomatis.</li>' +
          '<li><strong>Cetak ke printer:</strong> pasang kertas F4 di printer. Bila dialog cetak ' +
            'menampilkan pilihan <em>Ukuran kertas</em>, pilih F4 / Folio.</li>' +
        '</ul>',
      teks: 'Surat ini memakai kertas F4 / Folio (215 x 330 mm) karena isinya tidak muat di A4.\n' +
        'Pasang kertas F4 di printer sebelum mencetak. Lanjut cetak?',
      lanjut: 'Lanjut cetak',
      batal: 'Batal'
    }, lanjut);
  }

  // Simpan data sebagai file unduhan (dipakai "Unduh PDF" pada Format Srikandi).
  function unduh(isi, nama, jenis) {
    var url = URL.createObjectURL(new Blob([isi], { type: jenis || 'application/octet-stream' }));
    var a = document.createElement('a');
    a.href = url; a.download = nama; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  // Judul surat -> nama file yang aman di Windows/HP (tanpa / \ : * ? " < > |).
  function namaFile(judul, ekstensi) {
    // Titik di akhir dibuang: nama bergelar ("..., S.Ag.") tidak menjadi "S.Ag..pdf".
    var s = String(judul || 'Surat').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim()
      .replace(/[.\s]+$/, '');
    return (s || 'Surat') + (ekstensi || '');
  }

  window.KUAUtil = {
    BULAN: BULAN,
    HARI: HARI,
    todayISO: todayISO,
    tglIndo: tglIndo,
    hariIndo: hariIndo,
    terbilang: terbilang,
    hariKerja: hariKerja,
    titleCase: titleCase,
    titleCaseAll: titleCaseAlamat,   // transform 'titlecaseall' (hanya dipakai kolom alamat)
    esc: esc,
    nl2br: nl2br,
    tempatTanggalLahir: tempatTanggalLahir,
    ttdAktif: ttdAktif,
    nipSaja: nipSaja,
    konfirmasi: konfirmasi,
    konfirmasiF4: konfirmasiF4,
    unduh: unduh,
    namaFile: namaFile
  };
})();
