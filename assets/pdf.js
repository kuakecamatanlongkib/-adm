/*
 * Pembuat PDF langsung dari surat yang sudah tertata di layar (tombol "Unduh PDF", Format Srikandi).
 *
 * Kenapa tidak lewat dialog cetak: tujuan "Microsoft Print to PDF" mengubah huruf jadi gambar,
 * sehingga Srikandi tidak menemukan kode ${ttd_pengirim} ("Gagal dapat koordinat QR"), dan halaman
 * web tidak bisa memilih tujuan cetak. Di sini PDF ditulis sendiri, berisi TEKS ASLI:
 *  - letak setiap kata diambil dari tata letak surat di layar (sama dengan pratinjau & hasil cetak);
 *  - huruf dinyatakan sebagai Arial (N7: Times New Roman), sesuai PMA 12/2026. File huruf tidak
 *    disertakan (lisensi Arial tidak mengizinkan disebarkan); di Windows PDF tampil & tercetak
 *    dengan Arial yang terpasang. Lebar tiap huruf diukur dari huruf di komputer ini;
 *  - logo (JPEG), garis kop, kotak meterai, nomor daftar (1. / a.), kotak centang N7;
 *  - halaman berikutnya bila isi melewati halaman 1 (ruang tepi & nomor "- 2 -" seperti @page).
 *
 * Pemakaian: KUAPdf.buat(pageEl, { lebar, tinggi (mm), formulir, judul }) -> Uint8Array
 */
(function () {
  var PX_PT = 0.75;             // 1 px CSS = 0.75 pt
  var MM_PT = 72 / 25.4;
  // Ruang tepi cetak (mm), sama dengan @page di surat.css. Halaman 1 = ruang tepi lembar di layar.
  var TEPI = {
    biasa:    { atas1: 12, atas: 20, kiri: 30, kanan: 20, bawah: 25 },
    formulir: { atas1: 18, atas: 18, kiri: 25, kanan: 22, bawah: 18 }
  };

  // ---------------------------------------------------------------- huruf & encoding
  // WinAnsiEncoding 0x80-0x9F (selain itu sama dengan Latin-1).
  var WIN = {
    0x80: 0x20AC, 0x82: 0x201A, 0x83: 0x0192, 0x84: 0x201E, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021,
    0x88: 0x02C6, 0x89: 0x2030, 0x8A: 0x0160, 0x8B: 0x2039, 0x8C: 0x0152, 0x8E: 0x017D, 0x91: 0x2018,
    0x92: 0x2019, 0x93: 0x201C, 0x94: 0x201D, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x02DC,
    0x99: 0x2122, 0x9A: 0x0161, 0x9B: 0x203A, 0x9C: 0x0153, 0x9E: 0x017E, 0x9F: 0x0178
  };
  var UNI_KE_WIN = {};
  Object.keys(WIN).forEach(function (k) { UNI_KE_WIN[WIN[k]] = +k; });
  function kodeWin(u) {
    if (u === 0xA0) return 32;
    if ((u >= 32 && u < 127) || (u > 0xA0 && u <= 0xFF)) return u;
    return UNI_KE_WIN[u] || 63;   // huruf di luar WinAnsi -> '?'
  }
  function strPdf(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = kodeWin(s.charCodeAt(i));
      if (c === 40 || c === 41 || c === 92) out += '\\' + String.fromCharCode(c);
      else if (c < 32 || c > 126) out += '\\' + ('00' + c.toString(8)).slice(-3);
      else out += String.fromCharCode(c);
    }
    return '(' + out + ')';
  }

  // Nama huruf di PDF (TrueType tanpa disertakan, WinAnsi) + data FontDescriptor standar.
  var HURUF = {
    A:  { nama: 'Arial', flags: 32, bbox: '[-665 -325 2000 1006]', asc: 905, desc: -212, cap: 716, stemV: 88 },
    AB: { nama: 'Arial,Bold', flags: 262176, bbox: '[-628 -376 2000 1018]', asc: 905, desc: -212, cap: 716, stemV: 165 },
    T:  { nama: 'TimesNewRoman', flags: 34, bbox: '[-568 -307 2000 1007]', asc: 891, desc: -216, cap: 662, stemV: 82 },
    TB: { nama: 'TimesNewRoman,Bold', flags: 262178, bbox: '[-558 -328 2000 1056]', asc: 891, desc: -216, cap: 662, stemV: 136 }
  };
  var FAMILI_BAWAAN = { A: 'Arial, "Liberation Sans", Helvetica, sans-serif', T: '"Times New Roman", Times, Georgia, serif' };

  var ctx = document.createElement('canvas').getContext('2d');
  function setFont(famili, tebal, ukuranPx) { ctx.font = (tebal ? 'bold ' : '') + ukuranPx + 'px ' + famili; }
  // Lebar huruf 32..255 (per 1000 em) dari huruf yang benar-benar dipakai browser.
  function lebarHuruf(famili, tebal) {
    setFont(famili, tebal, 1000);
    var w = [];
    for (var c = 32; c <= 255; c++) {
      var u = (c >= 0x80 && c < 0xA0) ? WIN[c] : c;
      w.push(Math.round(ctx.measureText(String.fromCharCode(u || 32)).width));
    }
    return w;
  }

  // Kerning: browser merapatkan pasangan huruf tertentu (Te, Ta, AT, ...). Nilainya diukur dari
  // browser (lebar "ab" - lebar "a" - lebar "b", per 1000 em) lalu ditulis sebagai geseran TJ,
  // sehingga lebar setiap kata di PDF sama dengan di layar.
  var cacheKern = {};
  function kern(famili, tebal, a, b) {
    var k = famili + '|' + (tebal ? 1 : 0) + '|' + a + b;
    if (k in cacheKern) return cacheKern[k];
    setFont(famili, tebal, 1000);
    var v = ctx.measureText(a + b).width - ctx.measureText(a).width - ctx.measureText(b).width;
    return (cacheKern[k] = Math.round(v));
  }
  function teksTJ(it) {
    var tebal = it.huruf.length > 1, s = it.teks, bagian = [], buf = '';
    for (var i = 0; i < s.length; i++) {
      buf += s.charAt(i);
      if (i < s.length - 1) {
        var kv = kern(it.famili, tebal, s.charAt(i), s.charAt(i + 1));
        if (kv) { bagian.push(strPdf(buf)); bagian.push(String(-kv)); buf = ''; }
      }
    }
    if (buf) bagian.push(strPdf(buf));
    return '[' + bagian.join(' ') + '] TJ';
  }

  // Jarak garis dasar (baseline) dari atas kotak teks, diukur sekali per jenis huruf.
  var cacheBaseline = {};
  function jarakBaseline(famili, ukuranPx, berat) {
    var k = famili + '|' + ukuranPx + '|' + berat;
    if (k in cacheBaseline) return cacheBaseline[k];
    var wadah = document.createElement('div');
    wadah.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;';
    var sp = document.createElement('span');
    sp.style.fontFamily = famili; sp.style.fontSize = ukuranPx + 'px'; sp.style.fontWeight = berat;
    sp.appendChild(document.createTextNode('Hxg'));
    var titik = document.createElement('i');
    titik.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
    sp.appendChild(titik);
    wadah.appendChild(sp);
    document.body.appendChild(wadah);
    var rg = document.createRange(); rg.selectNodeContents(sp.firstChild);
    var jarak = titik.getBoundingClientRect().top - rg.getBoundingClientRect().top;
    document.body.removeChild(wadah);
    return (cacheBaseline[k] = jarak);
  }

  function warnaPdf(css) {
    var m = String(css || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return '0 0 0';
    return m[1].split(',').slice(0, 3).map(function (v) { return (Math.round(parseFloat(v) / 255 * 1000) / 1000); }).join(' ');
  }
  function tembus(css) { var m = String(css || '').match(/rgba\([^)]*,\s*([\d.]+)\)/); return m && parseFloat(m[1]) === 0; }
  function n(v) { return String(Math.round(v * 100) / 100); }

  // ---------------------------------------------------------------- gambar (logo)
  function base64KeBytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // JPEG berlatar putih dari <img>. Bila browser melarang membaca isi gambar (file://), pakai
  // salinan logo di assets/logo-pdf.js.
  function jpegDari(img) {
    try {
      var lebar = Math.min(img.naturalWidth, 800), tinggi = Math.round(img.naturalHeight * lebar / img.naturalWidth);
      var c = document.createElement('canvas'); c.width = lebar; c.height = tinggi;
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, lebar, tinggi);
      g.drawImage(img, 0, 0, lebar, tinggi);
      var url = c.toDataURL('image/jpeg', 0.92);   // gagal (SecurityError) bila gambar "tercemar"
      return { bytes: base64KeBytes(url.split(',')[1]), lebar: lebar, tinggi: tinggi };
    } catch (e) {
      var L = window.KUA_LOGO_PDF;
      return L ? { bytes: base64KeBytes(L.jpeg), lebar: L.lebar, tinggi: L.tinggi } : null;
    }
  }

  // ---------------------------------------------------------------- kumpulkan isi surat
  function kumpulkan(pageEl) {
    var pr = pageEl.getBoundingClientRect();
    function kx(v) { return (v - pr.left) * PX_PT; }
    function ky(v) { return (v - pr.top) * PX_PT; }
    var isi = [];

    // Teks: setiap kata diletakkan di posisinya (rata kanan-kiri ikut persis).
    var w = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, null), nd;
    while ((nd = w.nextNode())) {
      var el = nd.parentElement;
      if (!el || el.closest('.batas-halaman') || !/\S/.test(nd.nodeValue)) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility !== 'visible') continue;
      var ukuranPx = parseFloat(cs.fontSize);
      var tebal = (parseInt(cs.fontWeight, 10) || 400) >= 600;
      var kunci = (/times/i.test(cs.fontFamily) ? 'T' : 'A') + (tebal ? 'B' : '');
      var dasar = jarakBaseline(cs.fontFamily, ukuranPx, cs.fontWeight);
      var besar = cs.textTransform === 'uppercase';
      var re = /\S+/g, m;
      while ((m = re.exec(nd.nodeValue))) {
        var rg = document.createRange(); rg.setStart(nd, m.index); rg.setEnd(nd, m.index + m[0].length);
        var r = rg.getClientRects()[0];
        if (!r || !r.width) continue;
        var kata = besar ? m[0].toUpperCase() : m[0];
        // Spasi sesudah kata ikut ditulis (tak terlihat) agar teks PDF terbaca utuh saat disalin
        // atau dicari, bukan "KECAMATANLONGKIB". Letak kata berikutnya tetap dari tata letak layar.
        var sesudah = m.index + m[0].length;
        var spasi = sesudah < nd.nodeValue.length && /\s/.test(nd.nodeValue.charAt(sesudah));
        var item = { x: kx(r.left), y: ky(r.top), w: r.width * PX_PT, h: r.height * PX_PT, ukuran: ukuranPx * PX_PT, el: el,
          // setengah selisih tinggi baris & kotak huruf: baris pertama di halaman baru diletakkan
          // menurut tinggi barisnya (seperti Chrome), bukan menurut kotak hurufnya
          paruh: Math.max(0, ((parseFloat(cs.lineHeight) || r.height) - r.height) / 2) * PX_PT };
        if (/^[☐☑]+$/.test(kata)) {          // kotak (bercentang) formulir N7
          item.jenis = 'kotak'; item.centang = kata.indexOf('☑') !== -1;
        } else {
          item.jenis = 'teks'; item.teks = kata + (spasi ? ' ' : ''); item.huruf = kunci; item.famili = cs.fontFamily;
          item.dasar = ky(r.top) + dasar * PX_PT; item.warna = warnaPdf(cs.color);
        }
        isi.push(item);
      }
      // Garis bawah (nama pejabat di N7)
      if (/underline/.test(cs.textDecorationLine || cs.textDecoration || '')) {
        var rgA = document.createRange(); rgA.selectNodeContents(nd);
        Array.prototype.forEach.call(rgA.getClientRects(), function (r2) {
          if (!r2.width) return;
          var dsr = ky(r2.top) + dasar * PX_PT, uk = ukuranPx * PX_PT;
          isi.push({ jenis: 'isi', x: kx(r2.left), y: dsr + 0.07 * uk, w: r2.width * PX_PT, h: 0.06 * uk,
            warna: warnaPdf(cs.color), el: el });
        });
      }
    }

    // Nomor daftar otomatis (<ol>): penanda "1." / "a." di kiri isi butir, sebaris baris pertamanya.
    pageEl.querySelectorAll('ol').forEach(function (ol) {
      var gaya = getComputedStyle(ol).listStyleType, no = 0;
      Array.prototype.forEach.call(ol.children, function (li) {
        if (li.tagName !== 'LI') return;
        no += 1;
        var pertama = null, tw = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, null), t;
        while ((t = tw.nextNode())) if (/\S/.test(t.nodeValue)) { pertama = t; break; }
        if (!pertama) return;
        var cs = getComputedStyle(li), ukuranPx = parseFloat(cs.fontSize);
        var tebal = (parseInt(cs.fontWeight, 10) || 400) >= 600;
        var teks = (/alpha|latin/.test(gaya) ? String.fromCharCode(96 + no) : String(no)) + '.';
        var awal = pertama.nodeValue.search(/\S/);
        var rg = document.createRange(); rg.setStart(pertama, awal); rg.setEnd(pertama, awal + 1);
        var r = rg.getClientRects()[0];
        if (!r) return;
        var lr = li.getBoundingClientRect();
        setFont(cs.fontFamily, tebal, ukuranPx);
        var lebar = ctx.measureText(teks + ' ').width;   // penanda luar "1. " berakhir di tepi kiri butir
        var kiriIsi = lr.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
        isi.push({ jenis: 'teks', teks: teks, huruf: (/times/i.test(cs.fontFamily) ? 'T' : 'A') + (tebal ? 'B' : ''),
          famili: cs.fontFamily, ukuran: ukuranPx * PX_PT, warna: warnaPdf(cs.color),
          x: kx(kiriIsi - lebar), y: ky(r.top), w: lebar * PX_PT, h: r.height * PX_PT,
          dasar: ky(r.top) + jarakBaseline(cs.fontFamily, ukuranPx, cs.fontWeight) * PX_PT, el: li });
      });
    });

    // Gambar (logo kop): object-fit contain di dalam kotaknya.
    pageEl.querySelectorAll('img').forEach(function (img) {
      if (getComputedStyle(img).visibility !== 'visible' || !img.complete || !img.naturalWidth) return;
      var data = jpegDari(img);
      if (!data) return;
      var r = img.getBoundingClientRect(), x = kx(r.left), y = ky(r.top), bw = r.width * PX_PT, bh = r.height * PX_PT;
      var rasio = img.naturalWidth / img.naturalHeight, gw = bw, gh = bh;
      if (bw / bh > rasio) { gw = bh * rasio; x += (bw - gw) / 2; } else { gh = bw / rasio; y += (bh - gh) / 2; }
      isi.push({ jenis: 'gambar', x: x, y: y, w: gw, h: gh, data: data, el: img });
    });

    // Garis tepi elemen (garis kop, kotak meterai).
    pageEl.querySelectorAll('*').forEach(function (el) {
      if (el.closest('.batas-halaman')) return;
      var cs = getComputedStyle(el), r = null;
      ['Top', 'Right', 'Bottom', 'Left'].forEach(function (sisi) {
        var lw = parseFloat(cs['border' + sisi + 'Width']), gaya = cs['border' + sisi + 'Style'], warna = cs['border' + sisi + 'Color'];
        if (!lw || gaya === 'none' || gaya === 'hidden' || tembus(warna)) return;
        r = r || el.getBoundingClientRect();
        var t = lw * PX_PT, L = kx(r.left), R = kx(r.right), A = ky(r.top), B = ky(r.bottom), g;
        if (sisi === 'Top') g = [L, A + t / 2, R, A + t / 2];
        else if (sisi === 'Bottom') g = [L, B - t / 2, R, B - t / 2];
        else if (sisi === 'Left') g = [L + t / 2, A, L + t / 2, B];
        else g = [R - t / 2, A, R - t / 2, B];
        isi.push({ jenis: 'garis', g: g, tebal: t, putus: gaya === 'dashed' ? 3 * t : (gaya === 'dotted' ? t : 0),
          warna: warnaPdf(warna), x: Math.min(g[0], g[2]), y: Math.min(g[1], g[3]) - t / 2,
          w: Math.abs(g[2] - g[0]), h: Math.abs(g[3] - g[1]) + t, el: el });
      });
    });
    return isi;
  }

  // ---------------------------------------------------------------- pemenggalan halaman
  // Mengikuti cara Chrome mencetak: dipenggal per baris teks (baris tabel yang panjang pun boleh
  // terbelah), kecuali blok ber-break-inside:avoid (tanda tangan, saksi) yang selalu utuh. Paragraf
  // tidak menyisakan 1 baris sendirian di bawah atau di atas halaman (orphans/widows 2, bawaan Chrome).
  function pecahHalaman(isi, pageEl, tinggiPt, tepi) {
    var cacheSatuan = new Map(), cacheBlok = new Map();
    function satuanEl(el) {
      if (cacheSatuan.has(el)) return cacheSatuan.get(el);
      var hindari = null;
      for (var e = el; e && e !== pageEl; e = e.parentElement) {
        var bi = getComputedStyle(e).breakInside;
        if (bi === 'avoid' || bi === 'avoid-page') hindari = e;   // yang terluar
      }
      cacheSatuan.set(el, hindari);
      return hindari;
    }
    function blokEl(el) {   // kotak blok terdekat (paragraf / sel tabel / butir daftar)
      if (cacheBlok.has(el)) return cacheBlok.get(el);
      var e = el;
      while (e && e !== pageEl && /^inline/.test(getComputedStyle(e).display)) e = e.parentElement;
      cacheBlok.set(el, e);
      return e;
    }
    var peta = new Map(), daftar = [];
    isi.forEach(function (it) {
      var s = satuanEl(it.el);
      var baris = it.jenis === 'teks' || it.jenis === 'kotak' || it.jenis === 'isi';
      var kunci = s || (baris ? 'baris:' + Math.round(it.y) : it.el);
      var u = peta.get(kunci);
      if (!u) { u = { atas: Infinity, atasBaris: Infinity, bawah: -Infinity, isi: [], blok: s ? s : blokEl(it.el) }; peta.set(kunci, u); daftar.push(u); }
      u.isi.push(it);
      u.atas = Math.min(u.atas, it.y);
      u.atasBaris = Math.min(u.atasBaris, it.y - (it.paruh || 0));
      u.bawah = Math.max(u.bawah, it.y + it.h);
    });
    daftar.sort(function (a, b) { return a.atas - b.atas; });

    var batasBawah = tinggiPt - tepi.bawah * MM_PT;
    var halaman = [], awalHal = 0, geser = 0, atasHal = tepi.atas1 * MM_PT;
    function sebaris(i, j) { return daftar[i] && daftar[j] && daftar[i].blok === daftar[j].blok; }
    var i = 0;
    while (i < daftar.length) {
      var u = daftar[i];
      if (i > awalHal && u.bawah + geser > batasBawah + 0.5) {
        // Pindah halaman di depan satuan ke-i. Atur supaya paragraf tidak menyisakan 1 baris.
        var mulai = i;
        var sebelum = 0, k = i - 1;
        while (k >= awalHal && sebaris(k, i)) { sebelum++; k--; }
        var sesudah = 0, j = i;
        while (j < daftar.length && sebaris(j, i)) { sesudah++; j++; }
        if (sesudah < 2 && sebelum >= 3) mulai = i - 1;                 // widows: bawa 1 baris lagi
        else if (sebelum === 1 && i - 1 > awalHal) mulai = i - 1;       // orphans: baris pertama ikut pindah
        halaman.push(daftar.slice(awalHal, mulai).map(function (x) { return { u: x, geser: geser }; }));
        awalHal = mulai;
        atasHal = tepi.atas * MM_PT;
        geser = atasHal - daftar[mulai].atasBaris;
        i = mulai + 1;
        continue;
      }
      i++;
    }
    halaman.push(daftar.slice(awalHal).map(function (x) { return { u: x, geser: geser }; }));
    // Ratakan menjadi daftar item per halaman
    return halaman.map(function (hal) {
      var out = [];
      hal.forEach(function (p) { p.u.isi.forEach(function (it) { out.push({ it: it, geser: p.geser }); }); });
      return out;
    });
  }

  // ---------------------------------------------------------------- tulis PDF
  function buat(pageEl, opsi) {
    // Ukur tanpa skala layar (transform tidak mengubah tata letak, hanya tampilan).
    var transformLama = pageEl.style.transform;
    pageEl.style.transform = 'none';
    var isi;
    try { isi = kumpulkan(pageEl); } finally { pageEl.style.transform = transformLama; }

    var W = opsi.lebar * MM_PT, H = opsi.tinggi * MM_PT;
    var tepi = opsi.formulir ? TEPI.formulir : TEPI.biasa;
    var halaman = pecahHalaman(isi, pageEl, H, tepi);

    // Huruf yang dipakai (Arial biasa selalu ada: dipakai nomor halaman).
    var famili = { A: null, AB: null, T: null, TB: null };
    isi.forEach(function (it) { if (it.huruf && !famili[it.huruf]) famili[it.huruf] = it.famili; });
    if (!famili.A) famili.A = FAMILI_BAWAAN.A;
    var dipakai = Object.keys(famili).filter(function (k) { return famili[k]; });
    var lebar = {};
    dipakai.forEach(function (k) { lebar[k] = lebarHuruf(famili[k], k.length > 1); });

    // Gambar unik (logo bisa dipakai di banyak halaman)
    var gambar = [];
    isi.forEach(function (it) {
      if (it.jenis !== 'gambar') return;
      var ada = gambar.filter(function (g) { return g.data === it.data; })[0];
      if (!ada) { ada = { data: it.data, nama: 'Im' + (gambar.length + 1) }; gambar.push(ada); }
      it.namaGambar = ada.nama;
    });

    function isiHalaman(hal, idx) {
      var ops = [];
      hal.forEach(function (p) {
        var it = p.it, g = p.geser;
        if (it.jenis === 'gambar') {
          ops.push('q ' + n(it.w) + ' 0 0 ' + n(it.h) + ' ' + n(it.x) + ' ' + n(H - (it.y + g) - it.h) + ' cm /' + it.namaGambar + ' Do Q');
        } else if (it.jenis === 'garis') {
          var a = it.g;
          ops.push('q ' + it.warna + ' RG ' + n(it.tebal) + ' w ' + (it.putus ? '[' + n(it.putus) + ' ' + n(it.putus) + '] 0 d ' : '') +
            n(a[0]) + ' ' + n(H - (a[1] + g)) + ' m ' + n(a[2]) + ' ' + n(H - (a[3] + g)) + ' l S Q');
        } else if (it.jenis === 'isi') {
          ops.push('q ' + it.warna + ' rg ' + n(it.x) + ' ' + n(H - (it.y + g) - it.h) + ' ' + n(it.w) + ' ' + n(it.h) + ' re f Q');
        } else if (it.jenis === 'kotak') {
          var sisi = 0.72 * it.ukuran, cx = it.x + it.w / 2, cy = H - (it.y + g + it.h / 2), x0 = cx - sisi / 2, y0 = cy - sisi / 2;
          var op = 'q 0 0 0 RG ' + n(0.07 * it.ukuran) + ' w ' + n(x0) + ' ' + n(y0) + ' ' + n(sisi) + ' ' + n(sisi) + ' re S';
          if (it.centang) {
            op += ' ' + n(x0 + 0.2 * sisi) + ' ' + n(y0 + 0.5 * sisi) + ' m ' + n(x0 + 0.42 * sisi) + ' ' + n(y0 + 0.26 * sisi) +
              ' l ' + n(x0 + 0.82 * sisi) + ' ' + n(y0 + 0.78 * sisi) + ' l S';
          }
          ops.push(op + ' Q');
        } else {
          ops.push('BT /F' + it.huruf + ' ' + n(it.ukuran) + ' Tf ' + it.warna + ' rg 1 0 0 1 ' + n(it.x) + ' ' +
            n(H - (it.dasar + g)) + ' Tm ' + teksTJ(it) + ' ET');
        }
      });
      // Nomor halaman "- 2 -" di tengah ruang tepi atas (bukan formulir; halaman 1 tanpa nomor)
      if (!opsi.formulir && idx > 0) {
        var teks = '- ' + (idx + 1) + ' -', uk = 12, lb = 0;
        for (var i = 0; i < teks.length; i++) lb += lebar.A[kodeWin(teks.charCodeAt(i)) - 32] * uk / 1000;
        var tengah = tepi.kiri * MM_PT + (W - (tepi.kiri + tepi.kanan) * MM_PT) / 2;
        var dasarY = tepi.atas * MM_PT / 2 + (0.905 - 0.212) / 2 * uk;
        ops.push('BT /FA ' + uk + ' Tf 0 0 0 rg 1 0 0 1 ' + n(tengah - lb / 2) + ' ' + n(H - dasarY) + ' Tm ' + strPdf(teks) + ' Tj ET');
      }
      return ops.join('\n');
    }

    // --- susun objek PDF ---
    var objek = [];   // { isi: [string|Uint8Array] }
    function tambah(isiObj) { objek.push(isiObj); return objek.length; }
    var noKatalog = tambah(null), noHalaman = tambah(null);
    var noInfo = tambah(['<< /Title ' + teksUnicode(opsi.judul || 'Surat') + ' /Producer (Surat KUA Longkib) /Creator (Surat KUA Longkib) >>']);
    var noHuruf = {};
    dipakai.forEach(function (k) {
      var h = HURUF[k];
      var noDesk = tambah(['<< /Type /FontDescriptor /FontName /' + h.nama + ' /Flags ' + h.flags + ' /FontBBox ' + h.bbox +
        ' /ItalicAngle 0 /Ascent ' + h.asc + ' /Descent ' + h.desc + ' /CapHeight ' + h.cap + ' /StemV ' + h.stemV + ' >>']);
      noHuruf[k] = tambah(['<< /Type /Font /Subtype /TrueType /BaseFont /' + h.nama + ' /FirstChar 32 /LastChar 255 /Widths [' +
        lebar[k].join(' ') + '] /Encoding /WinAnsiEncoding /FontDescriptor ' + noDesk + ' 0 R >>']);
    });
    var noGambar = {};
    gambar.forEach(function (g) {
      noGambar[g.nama] = tambah(['<< /Type /XObject /Subtype /Image /Width ' + g.data.lebar + ' /Height ' + g.data.tinggi +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + g.data.bytes.length + ' >>\nstream\n',
        g.data.bytes, '\nendstream']);
    });
    var sumber = '<< /Font << ' + dipakai.map(function (k) { return '/F' + k + ' ' + noHuruf[k] + ' 0 R'; }).join(' ') + ' >>' +
      (gambar.length ? ' /XObject << ' + gambar.map(function (g) { return '/' + g.nama + ' ' + noGambar[g.nama] + ' 0 R'; }).join(' ') + ' >>' : '') +
      ' /ProcSet [/PDF /Text /ImageC] >>';
    var anak = [];
    halaman.forEach(function (hal, idx) {
      var aliran = isiHalaman(hal, idx);
      var noIsi = tambah(['<< /Length ' + aliran.length + ' >>\nstream\n' + aliran + '\nendstream']);
      anak.push(tambah(['<< /Type /Page /Parent ' + noHalaman + ' 0 R /MediaBox [0 0 ' + n(W) + ' ' + n(H) + '] /Resources ' +
        sumber + ' /Contents ' + noIsi + ' 0 R >>']));
    });
    objek[noKatalog - 1] = ['<< /Type /Catalog /Pages ' + noHalaman + ' 0 R >>'];
    objek[noHalaman - 1] = ['<< /Type /Pages /Kids [' + anak.map(function (a) { return a + ' 0 R'; }).join(' ') + '] /Count ' + anak.length + ' >>'];

    // --- jadikan byte + xref ---
    var potongan = [], posisi = 0, letak = [];
    function tulis(x) {
      var b = typeof x === 'string' ? keByte(x) : x;
      potongan.push(b); posisi += b.length;
    }
    tulis('%PDF-1.4\n%âãÏÓ\n');
    objek.forEach(function (o, i) {
      letak[i] = posisi;
      tulis((i + 1) + ' 0 obj\n');
      o.forEach(tulis);
      tulis('\nendobj\n');
    });
    var awalXref = posisi;
    var xref = 'xref\n0 ' + (objek.length + 1) + '\n0000000000 65535 f \n';
    letak.forEach(function (p) { xref += ('000000000' + p).slice(-10) + ' 00000 n \n'; });
    tulis(xref + 'trailer\n<< /Size ' + (objek.length + 1) + ' /Root ' + noKatalog + ' 0 R /Info ' + noInfo +
      ' 0 R >>\nstartxref\n' + awalXref + '\n%%EOF\n');

    var hasil = new Uint8Array(posisi), o2 = 0;
    potongan.forEach(function (b) { hasil.set(b, o2); o2 += b.length; });
    return hasil;
  }

  function keByte(s) {   // string berisi karakter 0..255 -> byte
    var b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xFF;
    return b;
  }
  function teksUnicode(s) {   // string teks PDF UTF-16BE (judul dokumen)
    var hex = 'FEFF';
    for (var i = 0; i < s.length; i++) hex += ('000' + s.charCodeAt(i).toString(16).toUpperCase()).slice(-4);
    return '<' + hex + '>';
  }

  window.KUAPdf = { buat: buat };
})();
