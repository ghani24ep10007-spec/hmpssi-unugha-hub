window.HMPSSI_SEED = {
  meta: {
    orgName: "HMPS Sistem Informasi UNUGHA Cilacap",
    faculty: "Fakultas Matematika dan Ilmu Komputer (FMIKOM)",
    skNumber: "B/454/Ybk.041.10/KM.04.01/2025",
    skDate: "16 Desember 2025",
    periodLabel: "Periode 2025/2026 (s.d. 31 Desember 2026)",
    prodiUrl: "https://si.unugha.ac.id/",
    email: "hmpssisteminformasi@unugha.id",
    pelindung: "Mochamad T.A. Aziz Zein, S.Si., M.Kom. (Dekan FMIKOM)",
    pembina: "Abdul Haq, M.Cs. (Kaprodi SI - NIDN 0606067701)",
    months: ["2026-02","2026-03","2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"]
  },
  auditNotes: [
    { level: "PERHATIAN", title: "Selisih Rekonsiliasi Kas Rp 30.000 & Typo Nominal", detail: "Gambar 7 (13 pengurus x 11 bln x Rp 10.000) = Rp 1.430.000, sedangkan mutasi kas tercatat Rp 1.400.000. Pengeluaran Welcome Days tertulis typo Rp 132.0000 (seharusnya Rp 132.000)." },
    { level: "INFO", title: "Sinkronisasi NIM Berdasarkan SK Resmi", detail: "NIM Lutfi Altofian pada Bab I tertulis 251311008, sedangkan SK Dekan Lampiran I mencatat 255311003. Sistem mengunci data ke SK resmi." },
    { level: "INFO", title: "Standar Label Tahun Periode 2025/2026", detail: "SK ditetapkan 16 Des 2025 untuk Periode 2026. Beberapa bagian LPJ masih menyebut 2025; portal menstandarkan label 2025/2026." }
  ],
  pengurus: [
    { id: 1, nama: "Ahmad Faqih", nim: "24EP10001", divisi: "BPH", jabatan: "Ketua Himpunan", role: "super_admin", wa: "" },
    { id: 2, nama: "Alfina Dinda Merliana", nim: "24EP10010", divisi: "BPH", jabatan: "Sekretaris 1", role: "sekretaris", wa: "" },
    { id: 3, nama: "Endhah Raihanah", nim: "255311005", divisi: "BPH", jabatan: "Sekretaris 2", role: "sekretaris", wa: "" },
    { id: 4, nama: "Andreanis Syafalina Dwi Putri", nim: "24EP10002", divisi: "BPH", jabatan: "Bendahara 1", role: "bendahara", wa: "" },
    { id: 5, nama: "Masyrifatul Husna", nim: "255311001", divisi: "BPH", jabatan: "Bendahara 2", role: "bendahara", wa: "" },
    { id: 6, nama: "Alia Rizki Prasetya", nim: "24EP10008", divisi: "Internal", jabatan: "Ketua Divisi", role: "kadiv_internal", wa: "" },
    { id: 7, nama: "Faiz Syafiqul Albab", nim: "255311004", divisi: "Internal", jabatan: "Anggota", role: "pengurus", wa: "" },
    { id: 8, nama: "Nawalia Nur Fitriyah", nim: "24EP10004", divisi: "Eksternal", jabatan: "Ketua Divisi", role: "kadiv_eksternal", wa: "" },
    { id: 9, nama: "Lutfi Altofian", nim: "255311003", divisi: "Eksternal", jabatan: "Anggota", role: "pengurus", wa: "" },
    { id: 10, nama: "Widadurrohman", nim: "24EP10009", divisi: "MEDIFO", jabatan: "Ketua Divisi", role: "kadiv_medifo", wa: "" },
    { id: 11, nama: "Umi Latifah", nim: "255311002", divisi: "MEDIFO", jabatan: "Anggota", role: "pengurus", wa: "" },
    { id: 12, nama: "Toik Zakiyudin", nim: "24EP10003", divisi: "Science", jabatan: "Ketua Divisi", role: "kadiv_science", wa: "" },
    { id: 13, nama: "Rizqi Ghani Adinata", nim: "24EP10007", divisi: "Science", jabatan: "Anggota", role: "kadiv_science", wa: "" }
  ],
  kasTransactions: [
    { id: 1, tanggal: "2025-12-15", jenis: "masuk", pos: "sisa_2024", nominal: 625000, keterangan: "Sisa Dana Kepengurusan Periode 2024", status: "terverifikasi" },
    { id: 2, tanggal: "2026-12-18", jenis: "masuk", pos: "kas", nominal: 1400000, keterangan: "Rekap Mutasi Kas Anggota 2026 (selisih Rp 30.000 vs matriks Gambar 7)", status: "terverifikasi" },
    { id: 3, tanggal: "2026-05-18", jenis: "keluar", pos: "kas", nominal: 90000, keterangan: "Hadiah Wisuda 2026", status: "terverifikasi" },
    { id: 4, tanggal: "2026-09-15", jenis: "keluar", pos: "kas", nominal: 132000, keterangan: "Konsumsi Welcome Days (koreksi typo LPJ 132.0000)", status: "terverifikasi" },
    { id: 5, tanggal: "2026-12-17", jenis: "masuk", pos: "event", nominal: 9000000, keterangan: "Akumulasi Pemasukan Event, DKM, DOP, Bukber, SWU, PKKMB & Figma", status: "terverifikasi" },
    { id: 6, tanggal: "2026-12-17", jenis: "keluar", pos: "event", nominal: 7486200, keterangan: "Akumulasi Pengeluaran Seluruh Event 2026", status: "terverifikasi" },
    { id: 7, tanggal: "2026-11-04", jenis: "masuk", pos: "pdh", nominal: 1350000, keterangan: "Pemasukan PDH HMPS SI 2026 (9 pcs)", status: "terverifikasi" },
    { id: 8, tanggal: "2026-11-05", jenis: "keluar", pos: "pdh", nominal: 1260000, keterangan: "Nabil Collection Kesugihan (9 PDH @140.000)", status: "terverifikasi" }
  ],
  letters: [
    { id: 1, jenis: "keluar", nomor: "001/HMPS.SI/2026", tanggal: "2026-01-05", kode: "SK", pihak: "Dekan FMIKOM UNUGHA Cilacap", perihal: "Surat Permohonan SK Kepengurusan", token: "VRF-SK-001" },
    { id: 2, jenis: "keluar", nomor: "004/KEG.SOSIALISAI/HMPS.SI/UNUGHA/II/2026", tanggal: "2026-02-10", kode: "SOSIALISASI", pihak: "SMK Komputama Jeruk Legi", perihal: "Permohonan Izin Sosialisasi PMB", token: "VRF-SOS-004" },
    { id: 3, jenis: "keluar", nomor: "006/HMPS.SI/UNUGHA/II/2026", tanggal: "2026-02-15", kode: "DOP", pihak: "Rektor UNUGHA", perihal: "Surat Permohonan DOP", token: "VRF-DOP-006" },
    { id: 4, jenis: "keluar", nomor: "024/PAN.STUDYBANDING/HMPS.SI/VI/2026", tanggal: "2026-06-01", kode: "STUDYBANDING", pihak: "Rektor UNUGHA", perihal: "Permohonan DKM Studi Banding", token: "VRF-SB-024" },
    { id: 5, jenis: "keluar", nomor: "030/PAN.KI/HMPS.SI/VII/2026", tanggal: "2026-07-20", kode: "KI", pihak: "CV. Prabu Bima Tech Purwokerto", perihal: "Permohonan Kunjungan Industri", token: "VRF-KI-030" },
    { id: 6, jenis: "keluar", nomor: "036/PAN.DESAIN.GRAFIS/HMPS.SI/X/2026", tanggal: "2026-10-10", kode: "FIGMA", pihak: "STMIK Widya Utama Purwokerto", perihal: "Permohonan Media Partner Bootcamp Figma", token: "VRF-FG-036" },
    { id: 7, jenis: "keluar", nomor: "051/PAN.REOR/HMPS.SI/XII/2026", tanggal: "2026-12-05", kode: "REOR", pihak: "Rektor UNUGHA", perihal: "Pengajuan DKM Musrang / Reorganisasi", token: "VRF-RE-051" },
    { id: 8, jenis: "masuk", nomor: "02.83/RAKOR/BEM.FMIKOM/UNUGHA/XII/2025", tanggal: "2025-12-12", kode: "RAKOR", pihak: "BEM FMIKOM", perihal: "Undangan Rapat Koordinasi", token: "VRF-MK-001" },
    { id: 9, jenis: "masuk", nomor: "048/02/PK.TSBI/HIMATIKA-HMPSM/V2026", tanggal: "2026-05-12", kode: "PKKMB", pihak: "HIMATIKA", perihal: "Edaran PKKMB", token: "VRF-MK-002" },
    { id: 10, jenis: "masuk", nomor: "012/PAN-PKKMB.04.01/26", tanggal: "2026-09-05", kode: "PKKMB", pihak: "PKKMB UNUGHA", perihal: "Undangan PKKMB 2026", token: "VRF-MK-003" },
    { id: 11, jenis: "masuk", nomor: "02.052/PAN.SEM/UKM.STARLABS/UNUGHA/XI/2026", tanggal: "2026-11-28", kode: "SEMINAR", pihak: "UKM STARLABS", perihal: "Undangan Seminar", token: "VRF-MK-004" }
  ],
  programs: [
    { id: 1, divisi: "BPH", nama: "Pelantikan Pengurus & Rapat Kerja", tipe: "Wajib", mulai: "2026-01-31", selesai: "2026-01-31", lokasi: "Aula 2 & Ruang F2", target: 13, peserta: 13, status: "Terlaksana" },
    { id: 2, divisi: "BPH", nama: "Sosialisasi PMB SMA/SMK", tipe: "Wajib", mulai: "2026-01-07", selesai: "2026-02-26", lokasi: "SMK Tamtama Kroya & SMK Al Munawaroh", target: 70, peserta: 70, status: "Terlaksana" },
    { id: 3, divisi: "Internal", nama: "Buka Bersama Keluarga HMPS SI", tipe: "Wajib", mulai: "2026-03-07", selesai: "2026-03-07", lokasi: "RM Babeh 1", target: 25, peserta: 22, status: "Terlaksana" },
    { id: 4, divisi: "Internal", nama: "Family Gathering Pengurus", tipe: "Wajib", mulai: "2026-07-15", selesai: "2026-07-16", lokasi: "Bukit Jatisewit Cilongok", target: 13, peserta: 10, status: "Terlaksana" },
    { id: 5, divisi: "Internal", nama: "Pekan Harmoni & Sosialisasi KRS", tipe: "Wajib", mulai: "2026-09-15", selesai: "2026-09-15", lokasi: "Auditorium 1 UNUGHA", target: 65, peserta: 67, status: "Terlaksana" },
    { id: 6, divisi: "Internal", nama: "Pembuatan PDH HMPS SI", tipe: "Tambahan", mulai: "2026-11-05", selesai: "2026-11-05", lokasi: "Nabil Collection Kesugihan", target: 13, peserta: 9, status: "Terlaksana" },
    { id: 7, divisi: "Eksternal", nama: "Studi Banding UNUGHA x HMPS SI SWU", tipe: "Wajib", mulai: "2026-06-20", selesai: "2026-06-20", lokasi: "Gedung FKI", target: 50, peserta: 49, status: "Terlaksana" },
    { id: 8, divisi: "Eksternal", nama: "Santunan Panti Asuhan Darul Hadlonah", tipe: "Tambahan", mulai: "2026-03-05", selesai: "2026-03-05", lokasi: "Panti Asuhan Darul Hadlonah", target: 50, peserta: 52, status: "Terlaksana" },
    { id: 9, divisi: "Eksternal", nama: "Bagi Takjil FMIKOM Tebar Berkah", tipe: "Tambahan", mulai: "2026-03-03", selesai: "2026-03-03", lokasi: "Jl. Raya Cantelan", target: 30, peserta: 29, status: "Terlaksana" },
    { id: 10, divisi: "MEDIFO", nama: "Bootcamp Design Graphic Figma", tipe: "Wajib", mulai: "2026-10-23", selesai: "2026-10-24", lokasi: "Zoom Meeting", target: 40, peserta: 40, status: "Terlaksana" },
    { id: 11, divisi: "Science", nama: "Kunjungan Industri CV. Prabu Bima Tech", tipe: "Wajib", mulai: "2026-08-13", selesai: "2026-08-13", lokasi: "Purwokerto", target: 30, peserta: 13, status: "Terlaksana" }
  ],
  academicEvents: [
    { id: 1, judul: "Periode KKN Mahasiswa UNUGHA 2026", kategori: "kkn", mulai: "2026-08-01", selesai: "2026-08-31", ket: "Beririsan dengan Kunjungan Industri (13 peserta). Hindari proker wajib bulan ini." },
    { id: 2, judul: "Hari Santri Nasional (Konten MEDIFO)", kategori: "hari_besar_medifo", mulai: "2026-10-22", selesai: "2026-10-22", ket: "Siapkan desain poster H-7." },
    { id: 3, judul: "Sumpah Pemuda (Konten MEDIFO)", kategori: "hari_besar_medifo", mulai: "2026-10-28", selesai: "2026-10-28", ket: "Jadwal rutin MEDIFO." },
    { id: 4, judul: "Hari Pahlawan Nasional (Konten MEDIFO)", kategori: "hari_besar_medifo", mulai: "2026-11-10", selesai: "2026-11-10", ket: "Jadwal rutin MEDIFO." },
    { id: 5, judul: "Evaluasi Akhir & Musrang HMPS SI", kategori: "krs", mulai: "2026-12-17", selesai: "2026-12-20", ket: "Serah terima LPJ 2025/2026." }
  ],
  events: [
    { id: 1, nama: "Workshop Web Full-Stack Laravel & Data HMPS SI 2026", divisi: "Science", tanggal: "2026-12-28", lokasi: "Lab Komputer FMIKOM UNUGHA", pemateri: "Divisi Science & Alumni SI", kuota: 60, open: true, openCert: true, prefix: "HMPS.SI/SERT/WS/XII/2026", desc: "Praktik portal data organisasi berbasis web modern, QR verification, dan cetak PDF." },
    { id: 2, nama: "Pekan Harmoni & Sosialisasi KRS Prodi SI 2026", divisi: "Internal", tanggal: "2026-09-15", lokasi: "Auditorium 1 UNUGHA", pemateri: "Abdul Haq, M.Cs. & BPH", kuota: 80, open: false, openCert: true, prefix: "HMPS.SI/SERT/PH/IX/2026", desc: "Penyambutan mahasiswa baru Program Studi Sistem Informasi UNUGHA Cilacap." }
  ],
  registrations: [
    { id: 1, eventId: 1, nama: "Contoh Peserta Demo", nim: "255311099", wa: "", code: "TIK-DEMO2026", certCode: "CERT-DEMO01", hadir: true, ts: "2026-12-22 10:00" }
  ],
  assets: [
    { id: 1, kode: "AST-HMPS-001", nama: "Bendera Kebesaran HMPS SI", kategori: "Atribut", kondisi: "Baik", total: 2, tersedia: 2, lokasi: "Sekretariat FMIKOM" },
    { id: 2, kode: "AST-HMPS-002", nama: "Stempel Resmi HMPS SI", kategori: "Administrasi", kondisi: "Baik", total: 1, tersedia: 1, lokasi: "Sekretariat FMIKOM" },
    { id: 3, kode: "AST-HMPS-003", nama: "Banner & Roll-Up Display", kategori: "Publikasi", kondisi: "Baik", total: 3, tersedia: 3, lokasi: "Sekretariat FMIKOM" },
    { id: 4, kode: "AST-HMPS-004", nama: "Kabel Roll & Stop Kontak Event", kategori: "Logistik", kondisi: "Baik", total: 2, tersedia: 2, lokasi: "Sekretariat FMIKOM" },
    { id: 5, kode: "AST-HMPS-005", nama: "Tripod & Holder Dokumentasi HP", kategori: "MEDIFO", kondisi: "Baik", total: 1, tersedia: 1, lokasi: "Divisi MEDIFO" }
  ],
  assetLoans: [],
  attendances: [],
  crm: [
    { id: 1, kategori: "industri", nama: "CV. Prabu Bima Tech Purwokerto", pic: "HR / Tech Lead", status: "Tindak Lanjut MoU & PKL", catatan: "Lokasi Kunjungan Industri 13 Agu 2026." },
    { id: 2, kategori: "kampus_mitra", nama: "HMPS SI STMIK Widya Utama (SWU)", pic: "BPH Eksternal SWU", status: "Aktif Kolaborasi", catatan: "Studi Banding & Media Partner Figma." },
    { id: 3, kategori: "sekolah_pmb", nama: "SMK Tamtama Kroya & SMK Al Munawaroh", pic: "Tim BK / Kesiswaan", status: "Terjalin", catatan: "Sosialisasi PMB (~70 siswa)." },
    { id: 4, kategori: "fakultas", nama: "BEM FMIKOM, HIMATIKA, HIMAFORTIC", pic: "Ketua Himpunan", status: "Sinergi Aktif", catatan: "Bagi Takjil, Santunan, Sakrab, Welcome Days." },
    { id: 5, kategori: "alumni", nama: "Demisioner HMPS SI 2020 - 2025", pic: "Koordinator Alumni", status: "Perlu Update Kontak", catatan: "Target narasumber & mentoring karier." }
  ],
  projects: [
    { id: 1, judul: "HMPS SI UNUGHA Data & Governance Hub", tim: "Divisi Science HMPS SI", nim: "24EP10007", angkatan: "2024", kategori: "Web App", desc: "Portal dinamis keuangan, e-persuratan, event QR, inventaris aset, CRM & LPJ.", repo: "https://github.com/ghani24ep10007-spec/hmpssi-unugha-hub", demo: "https://hmpssi-unugha-hub.vercel.app/" }
  ],
  socials: [
    { platform: "Instagram", before: "262 Followers / 102 Posts", after: "290 Followers / 138 Posts", growth: "+10.7% Followers" },
    { platform: "TikTok", before: "40 Followers / 338 Likes", after: "53 Followers / 2.567 Likes", growth: "+659% Likes" },
    { platform: "LinkedIn", before: "Profil Dasar", after: "8 Koneksi Aktif", growth: "Teroptimasi" },
    { platform: "Facebook", before: "2 Teman", after: "3 Teman", growth: "Perlu Aktivasi Page" }
  ],
  aspirations: [],
  auditLogs: []
};