// Perbarui assets/libur.js dengan tanggal merah & cuti bersama tahun berikutnya dari artikel Setneg
// "Inilah SKB 3 Menteri Libur Nasional dan Cuti Bersama <tahun>". Dijalankan GitHub Actions
// (.github/workflows/libur.yml), hasilnya dibuka sebagai Pull Request untuk diperiksa pemilik.
//
//   node .github/scripts/perbarui-libur.mjs                 -> tahun depan (atau TAHUN=2028)
//   node .github/scripts/perbarui-libur.mjs --uji <html> <tahun>  -> cetak hasil baca berkas HTML
//
// Aman: hanya menulis bila jumlah tanggal yang terbaca SAMA dengan jumlah yang disebut artikel
// ("... libur nasional adalah sebanyak 18 hari dan cuti bersama sebanyak 8 hari"). Bila halaman belum
// ada (404) -> selesai tanpa perubahan. Bila bentuk artikel berubah -> gagal (GitHub mengirim email).
import fs from 'node:fs';
import path from 'node:path';

const BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september',
  'oktober', 'november', 'desember'];
const HARI = /\b(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu)\b/gi;

function teksDariHtml(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|tr|td|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&ndash;|&mdash;/g, '-').replace(/&amp;/g, '&')
    .replace(/&[lr]dquo;/g, '"').replace(/&#?\w+;/g, ' ')
    .replace(/[\u2060\u200b\u00ad]/g, '').replace(/[\u2013\u2014]/g, '-')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
}

// "Rabu-Kamis, 10-11 Maret 2027" | "20, 23, dan 24 Maret (Jumat, Senin, dan Selasa)" -> ['2027-03-10', ...]
function tanggalDari(bagian, tahun) {
  const s = bagian.toLowerCase().replace(/\(.*?\)/g, ' ').replace(HARI, ' ');
  const bl = BULAN.findIndex((b) => new RegExp('\\b' + b + '\\b').test(s));
  if (bl === -1) return null;
  const th = +((s.match(/\b(20\d\d)\b/) || [])[1] || tahun);
  const sebelum = s.slice(0, s.search(new RegExp('\\b' + BULAN[bl] + '\\b'))).replace(/\b20\d\d\b/g, ' ');
  const hari = [];
  for (const m of sebelum.matchAll(/(\d{1,2})\s*-\s*(\d{1,2})|(\d{1,2})/g)) {
    if (m[1]) { for (let d = +m[1]; d <= +m[2]; d++) hari.push(d); } else hari.push(+m[3]);
  }
  if (!hari.length) return null;
  return hari.map((d) => {
    const t = new Date(Date.UTC(th, bl, d));
    if (t.getUTCMonth() !== bl || t.getUTCDate() !== d) throw new Error('Tanggal tidak sah: ' + bagian);
    return th + '-' + String(bl + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  });
}

// Baris "<tanggal>: <nama>;" di bawah judul daftar -> { 'yyyy-mm-dd': 'nama' }
function bacaDaftar(baris, tahun) {
  const hasil = {};
  for (const b of baris) {
    const i = b.indexOf(':');
    if (i === -1) continue;
    const tgl = tanggalDari(b.slice(0, i).replace(/^\s*\d+\.\s*/, ''), tahun);
    if (!tgl) continue;
    const nama = b.slice(i + 1).trim().replace(/;$/, '').replace(/\)\.$/, ')').replace(/\s+/g, ' ');
    for (const t of tgl) hasil[t] = nama;
  }
  return hasil;
}

export function bacaLibur(html, tahun) {
  const teks = teksDariHtml(html);
  const jumlah = teks.match(/libur nasional[^.]*?sebanyak\s+(\d+)\s+hari[^.]*?cuti bersama[^.]*?sebanyak\s+(\d+)\s+hari/i);
  if (!jumlah) throw new Error('Kalimat jumlah hari libur & cuti bersama tidak ditemukan');
  const nomor = (teks.match(/Nomor\s+\d+[^.]*?Tahun\s+\d{4}[^.]*?tentang/i) || [''])[0].replace(/\s+tentang$/i, '');
  const baris = teks.split('\n').map((s) => s.trim());
  const awalLibur = baris.findIndex((s) => /daftar[^:]*hari libur nasional[^:]*:\s*$/i.test(s));
  const awalCuti = baris.findIndex((s) => /daftar[^:]*cuti bersama[^:]*:?\s*$/i.test(s) || /cuti bersama \d{4}[^:]*:\s*$/i.test(s));
  if (awalLibur === -1 || awalCuti === -1 || awalCuti < awalLibur) throw new Error('Judul daftar tidak ditemukan');
  let akhir = baris.findIndex((s, i) => i > awalCuti && (/^\(Humas/i.test(s) || !/:/.test(s)));
  if (akhir === -1) akhir = baris.length;
  const liburNasional = bacaDaftar(baris.slice(awalLibur + 1, awalCuti), tahun);
  const cutiBersama = bacaDaftar(baris.slice(awalCuti + 1, akhir), tahun);
  const semua = Object.keys(liburNasional).concat(Object.keys(cutiBersama));
  if (semua.some((t) => !t.startsWith(tahun + '-'))) throw new Error('Ada tanggal di luar tahun ' + tahun);
  const harap = { libur: +jumlah[1], cuti: +jumlah[2] };
  const dapat = { libur: Object.keys(liburNasional).length, cuti: Object.keys(cutiBersama).length };
  if (harap.libur !== dapat.libur || harap.cuti !== dapat.cuti) {
    throw new Error('Jumlah tidak cocok: artikel ' + JSON.stringify(harap) + ', terbaca ' + JSON.stringify(dapat));
  }
  return { tahun, nomor, liburNasional, cutiBersama, harap };
}

function blokJs(h, url) {
  const isi = (o) => Object.keys(o).sort().map((t) => "      '" + t + "': '" + o[t].replace(/'/g, "\\'") + "'").join(',\n');
  return '  // SKB Menteri Agama, Menteri Ketenagakerjaan, Menteri PANRB' + (h.nomor ? ' ' + h.nomor : '') + '.\n' +
    '  // Sumber: ' + url + '\n' +
    '  // ' + h.harap.libur + ' libur nasional + ' + h.harap.cuti + ' cuti bersama. Ditambahkan otomatis (GitHub Actions).\n' +
    '  ' + h.tahun + ': {\n' +
    '    liburNasional: {\n' + isi(h.liburNasional) + '\n    },\n' +
    '    cutiBersama: {\n' + isi(h.cutiBersama) + '\n    }\n' +
    '  }';
}

async function utama() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--uji') {
    console.log(JSON.stringify(bacaLibur(fs.readFileSync(argv[1], 'utf8'), +argv[2]), null, 1));
    return;
  }
  const tahun = +(process.env.TAHUN || new Date().getFullYear() + 1);
  const berkas = path.join(process.cwd(), 'assets', 'libur.js');
  let js = fs.readFileSync(berkas, 'utf8');
  if (new RegExp('\\n\\s*' + tahun + ':\\s*\\{').test(js)) { console.log('Data ' + tahun + ' sudah ada.'); return; }
  const url = 'https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_' + tahun;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (pembaruan libur aplikasi surat KUA)' } });
  if (res.status === 404) { console.log('SKB ' + tahun + ' belum terbit di Setneg (404).'); return; }
  if (!res.ok) throw new Error('Setneg menjawab HTTP ' + res.status);
  const h = bacaLibur(await res.text(), tahun);
  const akhir = js.lastIndexOf('\n};');
  if (akhir === -1) throw new Error('Bentuk assets/libur.js tidak dikenali');
  js = js.slice(0, akhir) + ',\n\n' + blokJs(h, url) + js.slice(akhir);
  // Periksa hasilnya bisa dibaca seperti di browser.
  const w = {};
  new Function('window', js)(w);
  if (!w.KUA_LIBUR || !w.KUA_LIBUR[tahun]) throw new Error('Hasil libur.js tidak terbaca');
  fs.writeFileSync(berkas, js);
  const daftar = (o) => Object.keys(o).sort().map((t) => '- ' + t + ': ' + o[t]).join('\n');
  fs.writeFileSync('ringkasan-libur.md',
    'Tanggal merah dan cuti bersama **' + tahun + '** dibaca otomatis dari [artikel Setneg](' + url + ').\n\n' +
    'Periksa dengan SKB / artikel sebelum menggabungkan (merge). Setelah digabung, situs langsung memakai data ini.\n\n' +
    '**Libur nasional (' + h.harap.libur + ' hari)**\n' + daftar(h.liburNasional) + '\n\n' +
    '**Cuti bersama (' + h.harap.cuti + ' hari)**\n' + daftar(h.cutiBersama) + '\n');
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'tahun=' + tahun + '\n');
  console.log('Data ' + tahun + ' ditambahkan ke assets/libur.js.');
}

utama().catch((e) => { console.error('GAGAL: ' + e.message); process.exit(1); });
