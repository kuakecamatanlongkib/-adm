/*
 * Hari libur nasional & cuti bersama, dipakai Formulir Cuti untuk menghitung lamanya cuti
 * (hari kerja = Senin sampai Jumat, dikurangi tanggal merah & cuti bersama).
 *
 * Pembaruan tahunan: GitHub Actions (.github/workflows/libur.yml) setiap Senin September-Desember
 * membaca artikel SKB 3 Menteri di setneg.go.id dan membuka Pull Request berisi blok tahun depan;
 * pemilik memeriksa lalu menggabungkannya. Bila gagal (bentuk artikel berubah), tambahkan manual satu
 * blok tahun dengan bentuk yang sama. Bila tanggal cuti jatuh di tahun yang belum ada di sini, form
 * menolak mencetak (lamanya cuti tidak ditebak).
 * Bila Menteri Agama mengubah tanggal Idulfitri/Iduladha, ubah tanggalnya di sini.
 */
window.KUA_LIBUR = {
  // SKB Menteri Agama, Menteri Ketenagakerjaan, Menteri PANRB Nomor 1497, 2, dan 5 Tahun 2025
  // (19 September 2025). Sumber: setneg.go.id. 17 libur nasional + 8 cuti bersama.
  2026: {
    liburNasional: {
      '2026-01-01': 'Tahun Baru 2026 Masehi',
      '2026-01-16': 'Isra Mikraj Nabi Muhammad saw.',
      '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
      '2026-03-19': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
      '2026-03-21': 'Idulfitri 1447 H',
      '2026-03-22': 'Idulfitri 1447 H',
      '2026-04-03': 'Wafat Yesus Kristus',
      '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
      '2026-05-01': 'Hari Buruh Internasional',
      '2026-05-14': 'Kenaikan Yesus Kristus',
      '2026-05-27': 'Iduladha 1447 H',
      '2026-05-31': 'Hari Raya Waisak 2570 BE',
      '2026-06-01': 'Hari Lahir Pancasila',
      '2026-06-16': '1 Muharam Tahun Baru Islam 1448 H',
      '2026-08-17': 'Proklamasi Kemerdekaan',
      '2026-08-25': 'Maulid Nabi Muhammad saw.',
      '2026-12-25': 'Kelahiran Yesus Kristus'
    },
    cutiBersama: {
      '2026-02-16': 'Tahun Baru Imlek 2577 Kongzili',
      '2026-03-18': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
      '2026-03-20': 'Idulfitri 1447 H',
      '2026-03-23': 'Idulfitri 1447 H',
      '2026-03-24': 'Idulfitri 1447 H',
      '2026-05-15': 'Kenaikan Yesus Kristus',
      '2026-05-28': 'Iduladha 1447 H',
      '2026-12-24': 'Kelahiran Yesus Kristus'
    }
  },

  // SKB Menteri Agama, Menteri Ketenagakerjaan, Menteri PANRB Nomor 1205, 3, dan 2 Tahun 2026
  // (15 September 2026). Sumber: setneg.go.id. 18 libur nasional + 8 cuti bersama.
  // Isra Mikraj memang dua kali (1448 H pada Januari, 1449 H pada Desember).
  2027: {
    liburNasional: {
      '2027-01-01': 'Tahun Baru 2027 Masehi',
      '2027-01-05': 'Isra Mikraj Nabi Muhammad saw.',
      '2027-02-06': 'Tahun Baru Imlek 2578 Kongzili',
      '2027-03-08': 'Hari Suci Nyepi (Tahun Baru Saka 1949)',
      '2027-03-10': 'Idulfitri 1448 H',
      '2027-03-11': 'Idulfitri 1448 H',
      '2027-03-26': 'Wafat Yesus Kristus',
      '2027-03-28': 'Kebangkitan Yesus Kristus (Paskah)',
      '2027-05-01': 'Hari Buruh Internasional',
      '2027-05-06': 'Kenaikan Yesus Kristus',
      '2027-05-17': 'Iduladha 1448 H',
      '2027-05-20': 'Hari Raya Waisak 2571 BE',
      '2027-06-01': 'Hari Lahir Pancasila',
      '2027-06-06': '1 Muharam Tahun Baru Islam 1449 H',
      '2027-08-15': 'Maulid Nabi Muhammad saw.',
      '2027-08-17': 'Proklamasi Kemerdekaan',
      '2027-12-25': 'Kelahiran Yesus Kristus',
      '2027-12-26': 'Isra Mikraj Nabi Muhammad saw.'
    },
    cutiBersama: {
      '2027-02-05': 'Tahun Baru Imlek 2578 Kongzili',
      '2027-03-09': 'Idulfitri 1448 H',
      '2027-03-12': 'Idulfitri 1448 H',
      '2027-03-15': 'Idulfitri 1448 H',
      '2027-03-25': 'Wafat Yesus Kristus',
      '2027-05-18': 'Iduladha 1448 H',
      '2027-05-19': 'Hari Raya Waisak 2571 BE',
      '2027-12-24': 'Kelahiran Yesus Kristus'
    }
  }
};
