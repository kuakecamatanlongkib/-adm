/*
 * Sisa cuti otomatis di Formulir Cuti, dari web app Google Apps Script (apps-script/rekap-cuti.gs)
 * yang membaca rekap "Pendataan Cuti Tahunan ASN Kemenag Subulussalam" (tab KUA). Dimuat hanya oleh
 * index.html (halaman form).
 *
 * Alamat sheet TIDAK ada di repo/situs (keputusan pemilik 1-12-2026): tersimpan di skrip (akun
 * kuakecamatanlongkib@gmail.com). Aplikasi hanya tahu alamat web app (config.js -> rekapCutiUrl), yang
 * menjawab satu NIP sekali tanya, tanpa nama:
 *   {ok, tahun, ada, namaCocok, namaMirip, jenis, n2, n1, n, cuti: [{awal, akhir, jumlah}]}
 * jenis = 'PNS' | 'PPPK' | '' menurut kolom "Pangkat / Golongan" rekap; form menolak Jenis ASN yang berbeda.
 * Kolom N di sheet = 12 dikurangi cuti yang sudah diambil. Sisa N yang ditulis di formulir = sisa SEBELUM
 * cuti yang diajukan (sama dengan contoh formulir): cuti tercatat yang mulai pada/sesudah tanggal mulai
 * cuti ini ditambahkan kembali.
 *
 * Nama & NIP harus milik orang yang sama (permintaan pemilik): nama ketikan ikut ditanyakan (&nama=), skrip
 * menjawab namaCocok true/false tanpa mengirim nama di rekap, dan HANYA memberi angka sisa & tanggal cuti
 * bila cocok (alamat web app ada di repo publik; NIP saja tidak cukup untuk melihat data cuti seseorang).
 *
 * KUARekapCuti.pasang(segarkan)     -> dipanggil saat Formulir Cuti dipilih; segarkan() setiap jawaban tiba.
 * KUARekapCuti.cari(nip, iso, nama) -> {status, ...} (jawaban per NIP+nama disimpan selama halaman terbuka):
 *   'ada' {tahun, n2, n1, n, ditambah:[{awal, akhir, hari}], mirip, jenis} | 'tahunBeda' {tahun, tahunData, jenis} |
 *   'namaBeda' (nama tidak cocok dengan NIP) | 'tidakAda' | 'memuat' | 'gagal' | 'mati' (rekapCutiUrl kosong)
 */
window.KUARekapCuti = (function () {
  var simpanan = {};      // 'nip|inti nama' -> { keadaan: 'memuat'|'siap'|'gagal', data, waktu }
  var segarkan = null;
  var COBA_LAGI_MS = 30000;   // gagal (mis. internet putus): coba lagi setelah 30 detik
  var JEDA_MS = 600;          // tunggu staf berhenti mengetik sebelum bertanya ke skrip
  var tunda = null, kunciTunda = null;

  function alamat() { return (window.KUA_CONFIG && window.KUA_CONFIG.rekapCutiUrl) || ''; }
  function pasang(fn) { segarkan = fn; }

  // Inti nama (tanpa gelar, huruf besar), SAMA dengan intiNama di apps-script/rekap-cuti.gs; di sini hanya
  // untuk kunci simpanan, agar mengetik gelar sesudah koma tidak memicu pertanyaan baru.
  var GELAR = ['H', 'HJ', 'DR', 'DRS', 'DRA', 'IR', 'LC', 'SH', 'SHI', 'SE', 'SEI', 'SAG', 'SPD', 'SPDI', 'SSOS',
    'SSOSI', 'SSY', 'SPSI', 'SPSII', 'SFILI', 'SHUM', 'SKOM', 'SIP', 'SKM', 'SS', 'ST', 'SST', 'MH', 'MAG', 'MSI',
    'MPD', 'MPDI', 'MAP', 'MM', 'MA', 'MHI', 'MSY'];
  var VARIAN_MUHAMMAD = ['MUHAMMAD', 'MUHAMAD', 'MUHAMMED', 'MOHAMMAD', 'MOHAMAD', 'MOHAMMED', 'MOCHAMMAD',
    'MOCHAMAD', 'MOHD', 'MOH', 'MOCH', 'MHD', 'MUH', 'MUHD'];
  function intiNama(s) {   // = tokenNama(s).join('') di apps-script/rekap-cuti.gs
    var t = String(s == null ? '' : s).toUpperCase(), koma = t.indexOf(',');
    if (koma !== -1) t = t.slice(0, koma);
    return t.split(/\s+/).filter(function (k) { return k && k.indexOf('.') === -1; })
      .map(function (k) { return k.replace(/[^A-Z]/g, ''); })
      .filter(function (k) { return k && GELAR.indexOf(k) === -1; })
      .map(function (k) { return VARIAN_MUHAMMAD.indexOf(k) !== -1 ? 'MUHAMMAD' : k; }).join('');
  }

  function jadwalkan(kunci, nip, nama) {
    if (kunciTunda === kunci) return;
    clearTimeout(tunda); kunciTunda = kunci;
    tunda = setTimeout(function () { kunciTunda = null; ambil(kunci, nip, nama); }, JEDA_MS);
  }

  function ambil(kunci, nip, nama) {
    var s = simpanan[kunci] = { keadaan: 'memuat', waktu: Date.now() };
    var ctl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    fetch(alamat() + '?nip=' + encodeURIComponent(nip) + (nama ? '&nama=' + encodeURIComponent(nama) : ''),
      ctl ? { signal: ctl.signal } : {})
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.galat) || 'jawaban tidak sah');
        s.keadaan = 'siap'; s.data = j;
      })
      .catch(function (err) {
        if (window.console) console.warn('Rekap cuti:', err);
        s.keadaan = 'gagal';
      })
      .then(function () {
        clearTimeout(batas); s.waktu = Date.now();
        if (segarkan) segarkan();
      });
  }

  function cari(nip, tanggalIso, nama) {
    if (!alamat() || !window.fetch) return { status: 'mati' };
    nip = String(nip || '').replace(/\D/g, '');
    var inti = intiNama(nama), kunci = nip + '|' + inti, s = simpanan[kunci];
    if (!s || (s.keadaan === 'gagal' && Date.now() - s.waktu > COBA_LAGI_MS)) {
      jadwalkan(kunci, nip, String(nama || ''));
      return { status: 'memuat' };
    }
    if (s.keadaan !== 'siap') return { status: s.keadaan };
    var d = s.data;
    if (!d.ada) return { status: 'tidakAda' };
    if (d.namaCocok === false) return { status: 'namaBeda' };   // nama & NIP bukan milik orang yang sama
    // Jenis ASN menurut rekap (tidak bergantung tahun, jadi ikut juga pada 'tahunBeda'); '' = tidak diketahui.
    var jenis = d.jenis === 'PNS' || d.jenis === 'PPPK' ? d.jenis : '';
    var tahun = +String(tanggalIso || '').slice(0, 4);
    if (tahun !== d.tahun) return { status: 'tahunBeda', tahun: tahun, tahunData: d.tahun, jenis: jenis };
    var ditambah = [], n = String(d.n == null ? '' : d.n);
    (d.cuti || []).forEach(function (c) {
      // Cuti yang mulai pada/sesudah cuti ini belum terjadi saat mengajukan; tanggal di luar tahun
      // rekap (salah ketik) diabaikan.
      if (c.awal < tanggalIso || +c.awal.slice(0, 4) !== d.tahun) return;
      var h = c.jumlah != null ? c.jumlah : (KUAUtil.hariKerja(c.awal, c.akhir) || { hari: 0 }).hari;
      ditambah.push({ awal: c.awal, akhir: c.akhir, hari: h });
    });
    if (/^\d+$/.test(n) && ditambah.length) {
      n = String(+n + ditambah.reduce(function (t, c) { return t + c.hari; }, 0));
    }
    // mirip: ejaan nama sedikit berbeda dengan rekap (salah ketik kecil / nama tengah kurang); data tetap dipakai,
    // form menampilkan peringatan kuning di bawah kolom Nama (tidak memblokir cetak).
    return { status: 'ada', tahun: d.tahun, n2: String(d.n2 == null ? '' : d.n2), n1: String(d.n1 == null ? '' : d.n1), n: n,
      ditambah: ditambah, mirip: !!d.namaMirip, jenis: jenis };
  }

  return { pasang: pasang, cari: cari };
})();
