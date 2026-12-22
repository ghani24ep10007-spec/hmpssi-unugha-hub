(function () {
  var STORE_KEY = "hmpssi_dynamic_hub_v2";
  var SUPA_KEY = "hmpssi_supabase_cfg_v1";
  var ROLE_KEY = "hmpssi_active_role_v1";
  var activeTab = "dashboard";
  var currentRole = localStorage.getItem(ROLE_KEY) || "super_admin";
  var suratQuery = "";
  var chartInst = null;

  var NAV_ITEMS = [
    { id: "dashboard", label: "Dashboard & Audit", short: "Home", mobile: true },
    { id: "kas", label: "E-Kas & Iuran WA", short: "Kas", mobile: true },
    { id: "surat", label: "E-Persuratan PDF/QR", short: "Surat", mobile: true },
    { id: "events", label: "Event & E-Ticket QR", short: "Event", mobile: true },
    { id: "inventaris", label: "Inventaris Aset", short: "Aset", mobile: true },
    { id: "proker", label: "Proker & Anti-Bentrok", short: "Proker", mobile: false },
    { id: "presensi", label: "Presensi & Denda", short: "Rapat", mobile: false },
    { id: "crm", label: "CRM & Medsos", short: "CRM", mobile: false },
    { id: "proyek", label: "Karya Mahasiswa SI", short: "Karya", mobile: false },
    { id: "aspirasi", label: "Aspirasi Anonim", short: "Aspirasi", mobile: false },
    { id: "audit", label: "Audit & Sync DB", short: "Audit", mobile: false }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(v) {
    return String(v === null || v === undefined ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function csvSafe(v) {
    var s = String(v === null || v === undefined ? "" : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function fmtIDR(n) { return "Rp " + Number(n || 0).toLocaleString("id-ID"); }
  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function randCode(prefix, len) {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = prefix;
    for (var i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  function buildInitialState() {
    var s = clone(window.HMPSSI_SEED);
    s.dues = {};
    s.pengurus.forEach(function (p) {
      s.dues[p.id] = {};
      s.meta.months.forEach(function (m) { s.dues[p.id][m] = true; });
    });
    s.auditLogs = [{ ts: new Date().toLocaleString("id-ID"), role: "system", action: "INIT", table: "workspace", detail: "Seed LPJ AKHIR HMPSSI 2026 dimuat." }];
    return s;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return buildInitialState();
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.pengurus || !parsed.kasTransactions) return buildInitialState();
      return parsed;
    } catch (e) { return buildInitialState(); }
  }

  var state = loadState();
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { toast("Penyimpanan lokal penuh! Export Backup JSON dulu.", true); }
  }

  function logAudit(action, table, detail) {
    state.auditLogs.unshift({
      ts: new Date().toLocaleString("id-ID"),
      role: currentRole,
      action: action,
      table: table,
      detail: detail
    });
    if (state.auditLogs.length > 200) state.auditLogs.length = 200;
    saveState();
  }

  function toast(msg, isErr) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.className = "fixed top-4 right-4 z-50 max-w-xs px-4 py-3 rounded-xl shadow-lg text-xs font-bold " +
      (isErr ? "bg-rose-700 text-white" : "bg-[#065f46] text-white");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(window.__tTimer);
    window.__tTimer = setTimeout(function () { el.classList.add("hidden"); }, 3200);
  }

  function can(area) {
    if (currentRole === "super_admin") return true;
    if (currentRole === "pembina_dosen" || currentRole === "public") return area === "aspirasi_send" || area === "event_reg";
    var map = {
      kas: ["bendahara"],
      surat: ["sekretaris"],
      events: ["sekretaris", "kadiv_internal", "kadiv_eksternal", "kadiv_medifo", "kadiv_science"],
      inventaris: ["sekretaris"],
      proker: ["sekretaris", "kadiv_internal", "kadiv_eksternal", "kadiv_medifo", "kadiv_science"],
      presensi: ["sekretaris", "kadiv_internal"],
      crm: ["kadiv_eksternal", "kadiv_medifo", "kadiv_science"],
      proyek: ["kadiv_science", "kadiv_medifo"],
      aspirasi_reply: ["super_admin"]
    };
    if (area === "aspirasi_send" || area === "event_reg") return true;
    return (map[area] || []).indexOf(currentRole) >= 0;
  }

  function nextId(arr) {
    var max = 0;
    arr.forEach(function (x) { if ((x.id || 0) > max) max = x.id; });
    return max + 1;
  }

  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }

  function makeQrDataUrl(text, size) {
    var sz = size || 160;
    try {
      if (typeof QRCode !== "undefined") {
        var box = document.getElementById("qr-scratch");
        box.innerHTML = "";
        new QRCode(box, { text: text, width: sz, height: sz, colorDark: "#0f172a", colorLight: "#ffffff" });
        var cv = box.querySelector("canvas");
        if (cv) return cv.toDataURL("image/png");
        var im = box.querySelector("img");
        if (im && im.src) return im.src;
      }
    } catch (e) {}
    var label = String(text).slice(-18).replace(/[^A-Za-z0-9\-_\/.:]/g, "");
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 160 160">'
      + '<rect width="160" height="160" fill="#f8fafc" stroke="#065f46" stroke-width="5" rx="8"/>'
      + '<text x="80" y="72" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#0f172a">QR VERIFY</text>'
      + '<text x="80" y="96" text-anchor="middle" font-family="monospace" font-size="9" fill="#065f46">' + label + '</text></svg>';
    return "data:image/svg+xml;base64," + btoa(svg);
  }

  function openPrint(title, bodyHtml, pageSpec) {
    var w = window.open("", "_blank", "width=900,height=700");
    if (!w) { toast("Popup diblokir browser. Izinkan popup untuk cetak PDF.", true); return; }
    w.document.open();
    w.document.write('<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + esc(title) + '</title>'
      + '<style>@page{size:' + (pageSpec || "A4 portrait") + ';margin:14mm;}body{font-family:Arial,sans-serif;color:#0f172a;font-size:11px;line-height:1.5;}'
      + 'table{width:100%;border-collapse:collapse;margin:8px 0;}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;}'
      + 'th{background:#0f172a;color:#fff;}.r{text-align:right;}.kop{border-bottom:3px solid #065f46;padding-bottom:8px;margin-bottom:14px;text-align:center;}'
      + '.kop h2{margin:0;color:#065f46;font-size:15px;}.kop h3{margin:2px 0;font-size:12px;}.kop p{margin:2px 0;font-size:9px;color:#475569;}'
      + '.cert{border:8px solid #065f46;padding:6px;}.cert-in{border:2px solid #d97706;padding:28px;text-align:center;}'
      + '@media print{.noprint{display:none;}}</style></head><body>'
      + '<div class="noprint" style="margin-bottom:10px;text-align:right;"><button onclick="window.print()" style="padding:8px 16px;background:#065f46;color:#fff;border:0;border-radius:6px;font-weight:bold;cursor:pointer;">Cetak / Simpan PDF</button></div>'
      + bodyHtml + '</body></html>');
    w.document.close();
  }

  function showModal(html) {
    var m = document.getElementById("modal-root");
    m.innerHTML = '<div class="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">'
      + '<button data-action="close-modal" class="absolute top-3 right-3 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-xs">X</button>'
      + html + '</div>';
    m.classList.remove("hidden");
  }
  function closeModal() {
    var m = document.getElementById("modal-root");
    m.classList.add("hidden"); m.innerHTML = "";
  }

  function computeFinance() {
    var posList = ["kas", "event", "pdh", "sisa_2024"];
    var labels = ["Kas Anggota", "Event & DKM", "PDH HMPS", "Sisa 2024"];
    var masuk = [], keluar = [], sisa = [], totM = 0, totK = 0, pending = 0;
    posList.forEach(function (pos) {
      var m = 0, k = 0;
      state.kasTransactions.forEach(function (tx) {
        if (tx.status !== "terverifikasi") { if (pos === "kas") pending++; return; }
        if (tx.pos === pos) { if (tx.jenis === "masuk") m += Number(tx.nominal); else k += Number(tx.nominal); }
      });
      masuk.push(m); keluar.push(k); sisa.push(m - k); totM += m; totK += k;
    });
    var matrixPaid = 0;
    state.pengurus.forEach(function (p) {
      state.meta.months.forEach(function (mo) { if (state.dues[p.id] && state.dues[p.id][mo]) matrixPaid += 10000; });
    });
    return { labels: labels, masuk: masuk, keluar: keluar, sisa: sisa, totM: totM, totK: totK, saldo: totM - totK, pending: pending, matrixPaid: matrixPaid, selisihKas: matrixPaid - masuk[0] };
  }

  function findConflicts() {
    var blocks = state.academicEvents.filter(function (e) { return e.kategori === "kkn" || e.kategori === "uts" || e.kategori === "uas"; });
    var hits = [];
    state.programs.forEach(function (p) {
      var pEnd = p.selesai || p.mulai;
      blocks.forEach(function (b) {
        var bEnd = b.selesai || b.mulai;
        if (p.mulai <= bEnd && pEnd >= b.mulai) hits.push({ progId: p.id, prog: p.nama, tgl: p.mulai, event: b.judul });
      });
    });
    return hits;
  }

  function printLpj() {
    var f = computeFinance();
    var qr = makeQrDataUrl(window.location.href, 96);
    var rowsFin = f.labels.map(function (lb, i) {
      return '<tr><td>' + esc(lb) + '</td><td class="r">' + fmtIDR(f.masuk[i]) + '</td><td class="r">' + fmtIDR(f.keluar[i]) + '</td><td class="r"><strong>' + fmtIDR(f.sisa[i]) + '</strong></td></tr>';
    }).join("");
    var rowsPeng = state.pengurus.map(function (u, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(u.nama) + '</td><td>' + esc(u.nim) + '</td><td>' + esc(u.divisi) + '</td><td>' + esc(u.jabatan) + '</td></tr>';
    }).join("");
    var rowsPr = state.programs.map(function (p) {
      return '<tr><td>' + esc(p.divisi) + '</td><td>' + esc(p.nama) + '</td><td>' + esc(p.mulai) + '</td><td>' + p.peserta + '</td><td>' + esc(p.status) + '</td></tr>';
    }).join("");
    var rowsAst = state.assets.map(function (a) {
      return '<tr><td>' + esc(a.kode) + '</td><td>' + esc(a.nama) + '</td><td>' + esc(a.kondisi) + '</td><td>' + a.tersedia + '/' + a.total + '</td></tr>';
    }).join("");
    var body = '<div class="kop"><h2>LAPORAN PERTANGGUNGJAWABAN HMPS SI UNUGHA CILACAP</h2><h3>' + esc(state.meta.periodLabel) + ' | SK ' + esc(state.meta.skNumber) + '</h3><p>Dicetak: ' + esc(new Date().toLocaleString("id-ID")) + ' | Web Prodi: ' + esc(state.meta.prodiUrl) + '</p></div>'
      + '<h4>1. Rekapitulasi Keuangan Terverifikasi</h4><table><tr><th>Pos</th><th class="r">Masuk</th><th class="r">Keluar</th><th class="r">Sisa</th></tr>' + rowsFin
      + '<tr><th>TOTAL</th><th class="r">' + fmtIDR(f.totM) + '</th><th class="r">' + fmtIDR(f.totK) + '</th><th class="r">' + fmtIDR(f.saldo) + '</th></tr></table>'
      + (f.selisihKas !== 0 ? '<p style="background:#fffbeb;border:1px solid #d97706;padding:6px;font-size:9px;"><strong>Audit Rekonsiliasi:</strong> Matriks iuran lunas ' + fmtIDR(f.matrixPaid) + ' vs mutasi kas masuk ' + fmtIDR(f.masuk[0]) + ' (selisih ' + fmtIDR(f.selisihKas) + ').</p>' : '')
      + '<h4>2. Pengurus Resmi (' + state.pengurus.length + ') & Surat (' + state.letters.length + ' di database lokal)</h4><table><tr><th>No</th><th>Nama</th><th>NIM</th><th>Divisi</th><th>Jabatan</th></tr>' + rowsPeng + '</table>'
      + '<h4>3. Realisasi Program Kerja (' + state.programs.length + ')</h4><table><tr><th>Divisi</th><th>Kegiatan</th><th>Tanggal</th><th>Peserta</th><th>Status</th></tr>' + rowsPr + '</table>'
      + '<h4>4. Inventaris Aset (' + state.assets.length + ' Jenis)</h4><table><tr><th>Kode</th><th>Nama</th><th>Kondisi</th><th>Stok</th></tr>' + rowsAst + '</table>'
      + '<table style="border:none;margin-top:24px;"><tr><td style="border:none;text-align:center;" width="34%">Pembina / Kaprodi SI<br><br><br><strong><u>Abdul Haq, M.Cs.</u></strong><br>NIDN. 0606067701</td>'
      + '<td style="border:none;text-align:center;" width="32%"><img src="' + qr + '" style="width:68px;height:68px;"><br><span style="font-size:8px;">QR Verifikasi Portal</span></td>'
      + '<td style="border:none;text-align:center;" width="34%">Ketua Himpunan<br><br><br><strong><u>Ahmad Faqih</u></strong><br>NIM. 24EP10001</td></tr></table>';
    openPrint("LPJ HMPS SI UNUGHA 2026", body, "A4 portrait");
  }

  function renderNav() {
    var desk = document.getElementById("nav-desktop");
    var tab = document.getElementById("nav-tablet");
    var mob = document.getElementById("nav-mobile");
    if (desk) desk.innerHTML = NAV_ITEMS.map(function (it) {
      return '<button data-action="tab" data-tab="' + it.id + '" class="w-full text-left px-3 py-2 rounded-lg ' +
        (activeTab === it.id ? "bg-[#065f46] text-white font-bold" : "text-slate-200 hover:bg-slate-800") + '">' + esc(it.label) + '</button>';
    }).join("");
    if (tab) tab.innerHTML = NAV_ITEMS.map(function (it) {
      return '<button data-action="tab" data-tab="' + it.id + '" class="px-3 py-1.5 rounded whitespace-nowrap ' +
        (activeTab === it.id ? "bg-[#065f46] text-white font-bold" : "hover:bg-slate-800") + '">' + esc(it.short) + '</button>';
    }).join("");
    if (mob) mob.innerHTML = NAV_ITEMS.filter(function (i) { return i.mobile; }).map(function (it) {
      return '<button data-action="tab" data-tab="' + it.id + '" class="py-2.5 text-center ' +
        (activeTab === it.id ? "text-[#065f46] bg-emerald-50" : "text-slate-600") + '">' + esc(it.short) + '</button>';
    }).join("");
    var rs = document.getElementById("role-select");
    var rm = document.getElementById("role-select-mobile");
    var rl = document.getElementById("mobile-role-label");
    if (rs) rs.value = currentRole;
    if (rm) rm.value = currentRole;
    if (rl) rl.textContent = currentRole;
  }

  function viewDashboard() {
    var f = computeFinance();
    var conflicts = findConflicts();
    var totalDenda = state.attendances.reduce(function (a, b) { return a + Number(b.denda || 0); }, 0);
    var aspBaru = state.aspirations.filter(function (a) { return a.status === "Masuk"; }).length;
    var suratK = state.letters.filter(function (l) { return l.jenis === "keluar"; }).length;
    var suratM = state.letters.filter(function (l) { return l.jenis === "masuk"; }).length;

    return ''
      + '<div class="bg-gradient-to-r from-[#065f46] via-emerald-800 to-[#0f172a] text-white rounded-2xl p-5 md:p-6 shadow">'
      + '  <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">'
      + '    <div><div class="text-[11px] font-bold uppercase text-amber-300">SK ' + esc(state.meta.skNumber) + ' | ' + esc(state.meta.periodLabel) + '</div>'
      + '    <h1 class="text-xl md:text-2xl font-extrabold mt-1">Portal Data Dinamis HMPS SI UNUGHA</h1>'
      + '    <p class="text-xs text-emerald-100 mt-1">Seluruh fitur Tahap 1 & 2 aktif: E-Kas, E-Persuratan PDF/QR, Event E-Ticket, Inventaris Aset, Anti-Bentrok, CRM & Audit Log.</p></div>'
      + '    <div class="flex flex-wrap gap-2 text-xs">'
      + '      <button data-action="print-lpj" class="px-3.5 py-2 rounded-lg bg-[#d97706] hover:bg-amber-700 text-slate-950 font-extrabold">Cetak PDF LPJ</button>'
      + '      <button data-action="tab" data-tab="events" class="px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 font-bold">Event & E-Ticket</button>'
      + '    </div></div></div>'
      + '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">'
      + '  <div class="bg-white p-4 rounded-xl border border-slate-200"><div class="text-[11px] text-slate-500 font-semibold">Saldo Terverifikasi</div><div class="text-lg md:text-2xl font-extrabold text-[#065f46] mt-1">' + fmtIDR(f.saldo) + '</div><div class="text-[10px] text-slate-500">' + f.pending + ' menunggu verifikasi</div></div>'
      + '  <div class="bg-white p-4 rounded-xl border border-slate-200"><div class="text-[11px] text-slate-500 font-semibold">Arsip Surat</div><div class="text-lg md:text-2xl font-extrabold text-[#0f172a] mt-1">' + state.letters.length + ' Berkas</div><div class="text-[10px] text-slate-500">' + suratK + ' keluar | ' + suratM + ' masuk (LPJ total 81)</div></div>'
      + '  <div class="bg-white p-4 rounded-xl border border-slate-200"><div class="text-[11px] text-slate-500 font-semibold">Total Aset / Denda</div><div class="text-lg md:text-2xl font-extrabold text-[#d97706] mt-1">' + state.assets.length + ' Jenis</div><div class="text-[10px] text-rose-700 font-semibold">Denda rapat: ' + fmtIDR(totalDenda) + '</div></div>'
      + '  <div class="bg-white p-4 rounded-xl border border-slate-200"><div class="text-[11px] text-slate-500 font-semibold">Karya SI / Aspirasi</div><div class="text-lg md:text-2xl font-extrabold text-slate-900 mt-1">' + state.projects.length + ' Proyek</div><div class="text-[10px] text-amber-700 font-semibold">' + aspBaru + ' aspirasi baru</div></div>'
      + '</div>'
      + (f.selisihKas !== 0 ? '<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs"><strong>Detektor Rekonsiliasi Kas Otomatis:</strong> Matriks iuran lunas = <strong>' + fmtIDR(f.matrixPaid) + '</strong> vs mutasi kas masuk = <strong>' + fmtIDR(f.masuk[0]) + '</strong> (selisih <strong>' + fmtIDR(f.selisihKas) + '</strong>).</div>' : '')
      + (conflicts.length ? '<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs"><strong>Peringatan Bentrok Jadwal Akademik:</strong> ' + conflicts.map(function (c) { return esc(c.prog) + ' (' + c.tgl + ') vs ' + esc(c.event); }).join(" | ") + '</div>' : '')
      + '<div class="grid grid-cols-1 lg:grid-cols-3 gap-5">'
      + '  <div class="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200"><h2 class="font-bold text-sm mb-3">Grafik Pemasukan vs Pengeluaran per Pos</h2><canvas id="keuChart" height="125"></canvas></div>'
      + '  <div class="bg-white p-5 rounded-xl border border-slate-200 space-y-2.5"><h2 class="font-bold text-sm">Catatan Audit Kritis LPJ</h2>'
      + state.auditNotes.map(function (a) {
          return '<div class="p-2.5 rounded-lg border text-xs ' + (a.level === "PERHATIAN" ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-slate-50 border-slate-200") + '"><strong>' + esc(a.level) + ': ' + esc(a.title) + '</strong><p class="mt-0.5 text-[11px]">' + esc(a.detail) + '</p></div>';
        }).join("")
      + '  <div class="p-2.5 rounded-lg bg-[#0f172a] text-slate-100 text-[11px]"><div class="font-bold text-amber-400">Identitas Resmi</div><div>Pelindung: ' + esc(state.meta.pelindung) + '</div><div>Pembina: ' + esc(state.meta.pembina) + '</div></div>'
      + '  </div></div>';
  }

  function viewKas() {
    var f = computeFinance();
    var write = can("kas");
    var form = write ? (
      '<form data-form="kas" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<input name="tanggal" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<select name="jenis" class="px-3 py-2 border rounded-lg"><option value="masuk">Pemasukan</option><option value="keluar">Pengeluaran</option></select>'
      + '<select name="pos" class="px-3 py-2 border rounded-lg"><option value="kas">Kas Anggota</option><option value="event">Event & DKM</option><option value="pdh">PDH</option><option value="sisa_2024">Sisa 2024</option></select>'
      + '<input name="nominal" type="number" min="1" placeholder="Nominal (Rp)" required class="px-3 py-2 border rounded-lg">'
      + '<input name="keterangan" placeholder="Keterangan transaksi" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<button class="md:col-span-6 py-2 rounded-lg bg-[#065f46] text-white font-bold">Simpan Transaksi Kas</button></form>'
    ) : '<div class="p-3 rounded-xl bg-slate-100 text-xs text-slate-600">Mode <strong>' + esc(currentRole) + '</strong> bersifat baca-saja untuk E-Kas. Ganti ke Bendahara/Super Admin di panel peran untuk input.</div>';

    var txRows = state.kasTransactions.slice().sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); }).map(function (tx) {
      return '<tr class="border-b border-slate-100"><td class="p-2">' + esc(tx.tanggal) + '</td><td class="p-2 uppercase font-semibold">' + esc(tx.pos) + '</td><td class="p-2">' + esc(tx.keterangan) + '</td>'
        + '<td class="p-2 text-right font-bold ' + (tx.jenis === "masuk" ? "text-[#065f46]" : "text-rose-700") + '">' + (tx.jenis === "masuk" ? "+" : "-") + fmtIDR(tx.nominal) + '</td>'
        + '<td class="p-2"><span class="px-2 py-0.5 rounded-full ' + (tx.status === "terverifikasi" ? "bg-emerald-100 text-[#065f46]" : "bg-amber-100 text-amber-800") + '">' + esc(tx.status) + '</span></td>'
        + '<td class="p-2 text-center whitespace-nowrap">' + (write ? (tx.status !== "terverifikasi" ? '<button data-action="kas-verif" data-id="' + tx.id + '" class="px-2 py-1 mr-1 rounded bg-[#065f46] text-white font-bold">Verif</button>' : '') + '<button data-action="kas-del" data-id="' + tx.id + '" class="px-2 py-1 rounded bg-rose-600 text-white">Hapus</button>' : '-') + '</td></tr>';
    }).join("");

    var mHead = state.meta.months.map(function (m) { return '<th class="p-1 text-center">' + m.slice(5) + '</th>'; }).join("");
    var mRows = state.pengurus.map(function (p) {
      var cells = state.meta.months.map(function (m) {
        var paid = state.dues[p.id] && state.dues[p.id][m];
        return '<td class="p-1 text-center">' + (write ? '<button data-action="due-toggle" data-uid="' + p.id + '" data-mo="' + m + '" class="w-6 h-6 rounded ' + (paid ? "bg-[#065f46] text-white" : "bg-slate-200 text-slate-500") + '">' + (paid ? "V" : "-") + '</button>' : '<span class="inline-block w-6 h-6 leading-6 rounded ' + (paid ? "bg-emerald-100 text-[#065f46]" : "bg-slate-100 text-slate-400") + '">' + (paid ? "V" : "-") + '</span>') + '</td>';
      }).join("");
      var wa = encodeURIComponent("Assalamualaikum " + p.nama + " (" + p.divisi + "), pengingat kas rutin HMPS SI UNUGHA Rp 10.000/bulan (maks. tgl 29). Terima kasih!");
      return '<tr class="border-b border-slate-100"><td class="p-2 font-semibold whitespace-nowrap">' + esc(p.nama) + ' <span class="text-slate-400">(' + esc(p.divisi) + ')</span></td>' + cells + '<td class="p-2 text-center"><a target="_blank" rel="noopener" href="https://wa.me/?text=' + wa + '" class="px-2 py-1 rounded bg-emerald-600 text-white font-bold">Tagih</a></td></tr>';
    }).join("");

    return '<div class="flex flex-wrap justify-between items-center gap-2"><div><h1 class="text-xl font-extrabold">E-Kas & Matriks Iuran Pengurus</h1><p class="text-xs text-slate-500">Saldo: <strong>' + fmtIDR(f.saldo) + '</strong> | Masuk: ' + fmtIDR(f.totM) + ' | Keluar: ' + fmtIDR(f.totK) + '</p></div><button data-action="exp-kas" class="px-3.5 py-2 rounded-lg bg-[#065f46] text-white text-xs font-bold">Export CSV</button></div>'
      + form
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><h2 class="font-bold text-sm mb-2">Buku Mutasi Kas</h2><table class="w-full text-xs text-left min-w-[680px]"><thead class="bg-slate-100"><tr><th class="p-2">Tanggal</th><th class="p-2">Pos</th><th class="p-2">Keterangan</th><th class="p-2 text-right">Nominal</th><th class="p-2">Status</th><th class="p-2 text-center">Aksi</th></tr></thead><tbody>' + txRows + '</tbody></table></div>'
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><h2 class="font-bold text-sm mb-2">Matriks Iuran (Rp 10.000/bulan) & Tagih WA 1-Klik</h2><table class="w-full text-[11px] text-left min-w-[780px]"><thead class="bg-slate-100"><tr><th class="p-2">Pengurus</th>' + mHead + '<th class="p-2 text-center">WA</th></tr></thead><tbody>' + mRows + '</tbody></table></div>';
  }

  function viewSurat() {
    var write = can("surat");
    var nextNo = String(state.letters.filter(function (l) { return l.jenis === "keluar"; }).length + 56).padStart(3, "0");
    var q = suratQuery.toLowerCase();
    var filtered = state.letters.filter(function (l) {
      return !q || (l.nomor + " " + l.pihak + " " + l.perihal + " " + l.jenis).toLowerCase().indexOf(q) >= 0;
    });
    var form = write ? (
      '<form data-form="surat" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<select name="jenis" class="px-3 py-2 border rounded-lg"><option value="keluar">Surat Keluar</option><option value="masuk">Surat Masuk</option></select>'
      + '<input name="nomor" value="' + nextNo + '/PAN.KEG/HMPS.SI/XII/2026" required class="px-3 py-2 border rounded-lg md:col-span-2 font-mono">'
      + '<input name="tanggal" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<input name="kode" placeholder="Kode (RAKOR/KI)" class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="pihak" placeholder="Tujuan / Pengirim" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="perihal" placeholder="Perihal surat" required class="px-3 py-2 border rounded-lg md:col-span-3">'
      + '<button class="px-3 py-2 rounded-lg bg-[#065f46] text-white font-bold">Simpan Arsip</button></form>'
    ) : '<div class="p-3 rounded-xl bg-slate-100 text-xs text-slate-600">Mode <strong>' + esc(currentRole) + '</strong> hanya dapat mencari & mencetak PDF surat. Ganti ke Sekretaris/Super Admin untuk menambah arsip.</div>';

    var rows = filtered.map(function (l) {
      return '<tr class="border-b border-slate-100"><td class="p-2 uppercase font-bold">' + esc(l.jenis) + '</td><td class="p-2 font-mono">' + esc(l.nomor) + '</td><td class="p-2">' + esc(l.tanggal) + '</td><td class="p-2">' + esc(l.pihak) + '</td><td class="p-2">' + esc(l.perihal) + '</td>'
        + '<td class="p-2 whitespace-nowrap text-center"><button data-action="surat-pdf" data-id="' + l.id + '" class="px-2 py-1 mr-1 rounded bg-[#d97706] text-slate-950 font-bold">PDF+QR</button>'
        + (write ? '<button data-action="surat-del" data-id="' + l.id + '" class="px-2 py-1 rounded bg-rose-600 text-white">Hapus</button>' : '') + '</td></tr>';
    }).join("");

    return '<div class="flex flex-wrap justify-between items-center gap-2"><h1 class="text-xl font-extrabold">E-Persuratan SOP & Cetak PDF QR</h1><button data-action="exp-surat" class="px-3.5 py-2 rounded-lg bg-[#0f172a] text-white text-xs font-bold">Export CSV</button></div>'
      + form
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 space-y-3 overflow-x-auto">'
      + '<div class="flex gap-2 max-w-md text-xs"><input id="surat-q" value="' + esc(suratQuery) + '" placeholder="Cari nomor, pihak, perihal..." class="flex-1 px-3 py-2 border rounded-lg"><button data-action="surat-search" class="px-4 py-2 bg-[#0f172a] text-white rounded-lg font-bold">Cari</button></div>'
      + '<table class="w-full text-xs text-left min-w-[740px]"><thead class="bg-slate-100"><tr><th class="p-2">Jenis</th><th class="p-2">Nomor Surat</th><th class="p-2">Tanggal</th><th class="p-2">Pihak</th><th class="p-2">Perihal</th><th class="p-2 text-center">Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function viewEvents() {
    var write = can("events");
    var adminForm = write ? (
      '<form data-form="checkin" class="bg-emerald-50 border border-emerald-300 p-3.5 rounded-xl flex flex-col sm:flex-row gap-2 text-xs">'
      + '<input name="code" placeholder="Kode Tiket Check-In (mis. TIK-DEMO2026)" required class="flex-1 px-3 py-2 border rounded-lg bg-white font-mono uppercase">'
      + '<button class="px-4 py-2 rounded-lg bg-[#065f46] text-white font-extrabold">Check-In & Terbitkan Sertifikat</button></form>'
      + '<form data-form="event-add" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<input name="nama" placeholder="Nama Event / Workshop" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<select name="divisi" class="px-3 py-2 border rounded-lg"><option>Science</option><option>MEDIFO</option><option>Internal</option><option>Eksternal</option><option>BPH</option></select>'
      + '<input name="tanggal" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<input name="kuota" type="number" value="60" min="1" required class="px-3 py-2 border rounded-lg">'
      + '<input name="lokasi" placeholder="Lokasi / Zoom" class="px-3 py-2 border rounded-lg">'
      + '<input name="pemateri" placeholder="Pemateri" class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="desc" placeholder="Deskripsi singkat" class="px-3 py-2 border rounded-lg md:col-span-3">'
      + '<button class="px-3 py-2 rounded-lg bg-[#d97706] text-slate-950 font-extrabold">Buat Event</button></form>'
    ) : '';

    var cards = state.events.map(function (ev) {
      var regs = state.registrations.filter(function (r) { return r.eventId === ev.id; });
      var regForm = ev.open && regs.length < ev.kuota ? (
        '<form data-form="event-reg" data-eid="' + ev.id + '" class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">'
        + '<input name="nama" placeholder="Nama Lengkap" required class="px-2.5 py-1.5 border rounded bg-white">'
        + '<input name="nim" placeholder="NIM / Instansi" required class="px-2.5 py-1.5 border rounded bg-white">'
        + '<input name="wa" placeholder="No WA (opsional)" class="px-2.5 py-1.5 border rounded bg-white">'
        + '<button class="py-1.5 rounded bg-[#065f46] text-white font-bold">Daftar & E-Ticket QR</button></form>'
      ) : '<div class="mt-2 text-xs text-slate-500 font-semibold">Pendaftaran ditutup / kuota penuh.</div>';
      return '<div class="bg-white p-4 rounded-xl border border-slate-200 space-y-2 text-xs">'
        + '<div class="flex flex-wrap justify-between gap-2"><span class="font-bold text-[#065f46]">' + esc(ev.divisi) + ' | ' + esc(ev.tanggal) + '</span><span class="px-2 py-0.5 rounded-full bg-slate-100 font-bold">' + regs.length + ' / ' + ev.kuota + ' Peserta</span></div>'
        + '<div class="text-base font-extrabold">' + esc(ev.nama) + '</div><p class="text-slate-600">' + esc(ev.desc) + ' | Lokasi: ' + esc(ev.lokasi) + ' | Pemateri: ' + esc(ev.pemateri) + '</p>'
        + regForm + '</div>';
    }).join("");

    var regRows = state.registrations.map(function (r) {
      var ev = state.events.find(function (e) { return e.id === r.eventId; });
      return '<tr class="border-b border-slate-100"><td class="p-2 font-mono font-bold">' + esc(r.code) + '</td><td class="p-2 font-semibold">' + esc(r.nama) + '</td><td class="p-2">' + esc(r.nim) + '</td><td class="p-2">' + esc(ev ? ev.nama : "-") + '</td>'
        + '<td class="p-2 font-bold uppercase ' + (r.hadir ? "text-[#065f46]" : "text-amber-700") + '">' + (r.hadir ? "Hadir" : "Terdaftar") + '</td>'
        + '<td class="p-2 whitespace-nowrap text-center"><button data-action="ticket-view" data-id="' + r.id + '" class="px-2 py-1 mr-1 rounded bg-[#0f172a] text-white font-bold">Tiket QR</button>'
        + (r.hadir ? '<button data-action="cert-pdf" data-id="' + r.id + '" class="px-2 py-1 rounded bg-[#d97706] text-slate-950 font-bold">Sertifikat</button>' : (write ? '<button data-action="checkin-id" data-id="' + r.id + '" class="px-2 py-1 rounded bg-[#065f46] text-white font-bold">Check-In</button>' : ''))
        + '</td></tr>';
    }).join("");

    return '<h1 class="text-xl font-extrabold">Event, E-Ticket QR & E-Sertifikat PDF</h1>' + adminForm + cards
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><h2 class="font-bold text-sm mb-2">Daftar Peserta & Tiket QR</h2><table class="w-full text-xs text-left min-w-[700px]"><thead class="bg-slate-100"><tr><th class="p-2">Kode</th><th class="p-2">Nama</th><th class="p-2">NIM / Instansi</th><th class="p-2">Event</th><th class="p-2">Status</th><th class="p-2 text-center">Aksi</th></tr></thead><tbody>' + regRows + '</tbody></table></div>';
  }

  function viewInventaris() {
    var write = can("inventaris");
    var form = write ? (
      '<form data-form="asset-add" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<input name="kode" placeholder="AST-HMPS-006" required class="px-3 py-2 border rounded-lg font-mono">'
      + '<input name="nama" placeholder="Nama Aset" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<select name="kategori" class="px-3 py-2 border rounded-lg"><option>Atribut</option><option>Administrasi</option><option>Publikasi</option><option>Logistik</option><option>MEDIFO</option></select>'
      + '<select name="kondisi" class="px-3 py-2 border rounded-lg"><option>Baik</option><option>Perlu Servis</option><option>Rusak Ringan</option></select>'
      + '<input name="total" type="number" value="1" min="1" required class="px-3 py-2 border rounded-lg">'
      + '<input name="lokasi" placeholder="Lokasi simpan" class="px-3 py-2 border rounded-lg md:col-span-4">'
      + '<button class="md:col-span-2 py-2 rounded-lg bg-[#065f46] text-white font-bold">Tambah Aset</button></form>'
    ) : '';

    var aRows = state.assets.map(function (a) {
      return '<tr class="border-b border-slate-100"><td class="p-2 font-mono font-bold">' + esc(a.kode) + '</td><td class="p-2 font-semibold">' + esc(a.nama) + '<div class="text-slate-400 font-normal">' + esc(a.kategori) + '</div></td><td class="p-2">' + esc(a.kondisi) + '</td>'
        + '<td class="p-2 font-bold ' + (a.tersedia > 0 ? "text-[#065f46]" : "text-rose-600") + '">' + a.tersedia + ' / ' + a.total + '</td><td class="p-2">' + esc(a.lokasi) + '</td>'
        + '<td class="p-2 text-center whitespace-nowrap"><button data-action="asset-qr" data-id="' + a.id + '" class="px-2 py-1 mr-1 rounded bg-[#0f172a] text-white font-bold">QR PDF</button>'
        + (write && a.tersedia > 0 ? '<button data-action="asset-loan-open" data-id="' + a.id + '" class="px-2 py-1 rounded bg-[#d97706] text-slate-950 font-bold">Pinjam</button>' : '') + '</td></tr>';
    }).join("");

    var lRows = state.assetLoans.length ? state.assetLoans.map(function (ln) {
      var a = state.assets.find(function (x) { return x.id === ln.assetId; });
      var wa = encodeURIComponent("Halo " + ln.peminjam + ", pengingat pengembalian aset HMPS SI UNUGHA: " + (a ? a.nama : "Aset") + " (batas " + ln.tempo + "). Terima kasih!");
      return '<tr class="border-b border-slate-100"><td class="p-2 font-semibold">' + esc(a ? a.nama : "-") + '</td><td class="p-2">' + esc(ln.peminjam) + ' (' + esc(ln.kontak) + ')</td><td class="p-2">' + ln.qty + '</td><td class="p-2">' + esc(ln.tempo) + '</td><td class="p-2 uppercase font-bold">' + esc(ln.status) + '</td>'
        + '<td class="p-2 text-center whitespace-nowrap">' + (ln.status === "dipinjam" ? '<a target="_blank" rel="noopener" href="https://wa.me/?text=' + wa + '" class="px-2 py-1 mr-1 rounded bg-emerald-600 text-white font-bold">WA</a>' + (write ? '<button data-action="loan-return" data-id="' + ln.id + '" class="px-2 py-1 rounded bg-[#0f172a] text-white font-bold">Kembali</button>' : '') : esc(ln.kembali || "Selesai")) + '</td></tr>';
    }).join("") : '<tr><td colspan="6" class="p-4 text-center text-slate-500">Belum ada riwayat peminjaman aset.</td></tr>';

    return '<div class="flex flex-wrap justify-between items-center gap-2"><h1 class="text-xl font-extrabold">Inventaris & Peminjaman Aset HMPS SI</h1><button data-action="exp-aset" class="px-3.5 py-2 rounded-lg bg-[#0f172a] text-white text-xs font-bold">Export CSV</button></div>'
      + form
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left min-w-[680px]"><thead class="bg-slate-100"><tr><th class="p-2">Kode</th><th class="p-2">Nama</th><th class="p-2">Kondisi</th><th class="p-2">Stok</th><th class="p-2">Lokasi</th><th class="p-2 text-center">Aksi</th></tr></thead><tbody>' + aRows + '</tbody></table></div>'
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><h2 class="font-bold text-sm mb-2">Riwayat Peminjaman & Pengingat WA</h2><table class="w-full text-xs text-left min-w-[620px]"><thead class="bg-slate-100"><tr><th class="p-2">Aset</th><th class="p-2">Peminjam</th><th class="p-2">Qty</th><th class="p-2">Jatuh Tempo</th><th class="p-2">Status</th><th class="p-2 text-center">Aksi</th></tr></thead><tbody>' + lRows + '</tbody></table></div>';
  }

  function viewProker() {
    var write = can("proker");
    var conflicts = findConflicts();
    var pForm = write ? (
      '<form data-form="proker" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<select name="divisi" class="px-3 py-2 border rounded-lg"><option>BPH</option><option>Internal</option><option>Eksternal</option><option>MEDIFO</option><option>Science</option></select>'
      + '<input name="nama" placeholder="Nama Program Kerja" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="mulai" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<input name="lokasi" placeholder="Lokasi" class="px-3 py-2 border rounded-lg">'
      + '<button class="py-2 rounded-lg bg-[#065f46] text-white font-bold">Tambah</button></form>'
    ) : '';
    var pRows = state.programs.map(function (p) {
      var hit = conflicts.find(function (c) { return c.progId === p.id; });
      return '<tr class="border-b border-slate-100"><td class="p-2 font-bold">' + esc(p.divisi) + '</td><td class="p-2 font-semibold">' + esc(p.nama) + '<div class="text-slate-400 font-normal">' + esc(p.lokasi) + '</div></td><td class="p-2">' + esc(p.mulai) + '</td><td class="p-2">' + p.peserta + '/' + p.target + '</td><td class="p-2"><span class="px-2 py-0.5 rounded-full bg-emerald-100 text-[#065f46] font-bold">' + esc(p.status) + '</span>' + (hit ? '<div class="mt-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">Bentrok: ' + esc(hit.event) + '</div>' : '') + '</td></tr>';
    }).join("");
    var evCards = state.academicEvents.map(function (e) {
      var isBlk = e.kategori === "kkn" || e.kategori === "uts" || e.kategori === "uas";
      return '<div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"><div class="font-bold uppercase ' + (isBlk ? "text-rose-700" : "text-[#065f46]") + '">' + esc(e.kategori) + ' | ' + esc(e.mulai) + '</div><div class="font-bold mt-0.5">' + esc(e.judul) + '</div><div class="text-slate-500">' + esc(e.ket) + '</div></div>';
    }).join("");
    var eForm = write ? (
      '<form data-form="academic" class="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">'
      + '<input name="judul" placeholder="Agenda KKN/UTS/Hari Besar MEDIFO" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<select name="kategori" class="px-3 py-2 border rounded-lg"><option value="kkn">KKN</option><option value="uts">UTS</option><option value="uas">UAS</option><option value="krs">KRS</option><option value="hari_besar_medifo">Hari Besar MEDIFO</option></select>'
      + '<input name="mulai" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<button class="py-2 rounded-lg bg-[#d97706] text-slate-950 font-extrabold">Simpan Agenda</button></form>'
    ) : '';
    return '<h1 class="text-xl font-extrabold">Program Kerja & Kalender Anti-Bentrok</h1>' + pForm
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left min-w-[660px]"><thead class="bg-slate-100"><tr><th class="p-2">Divisi</th><th class="p-2">Program Kerja</th><th class="p-2">Tanggal</th><th class="p-2">Peserta</th><th class="p-2">Status / Bentrok</th></tr></thead><tbody>' + pRows + '</tbody></table></div>'
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 space-y-3"><h2 class="font-bold text-sm">Kalender Akademik & Hari Besar MEDIFO</h2>' + eForm + '<div class="grid grid-cols-1 md:grid-cols-3 gap-2">' + evCards + '</div></div>';
  }

  function viewPresensi() {
    var write = can("presensi");
    var tot = state.attendances.reduce(function (a, b) { return a + Number(b.denda || 0); }, 0);
    var opts = state.pengurus.map(function (p) { return '<option>' + esc(p.nama) + '</option>'; }).join("");
    var form = write ? (
      '<form data-form="presensi" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">'
      + '<input name="rapat" placeholder="Nama Rapat (mis. Rakor #5)" required class="px-3 py-2 border rounded-lg">'
      + '<input name="tanggal" type="date" value="' + todayStr() + '" required class="px-3 py-2 border rounded-lg">'
      + '<select name="nama" class="px-3 py-2 border rounded-lg">' + opts + '</select>'
      + '<select name="status" class="px-3 py-2 border rounded-lg"><option value="hadir">Hadir (Rp 0)</option><option value="izin">Izin Bukti (Rp 0)</option><option value="terlambat">Terlambat &gt;15m (Rp 5.000)</option><option value="alpa">Alpa (Rp 10.000)</option></select>'
      + '<button class="py-2 rounded-lg bg-[#065f46] text-white font-bold">Catat</button></form>'
    ) : '';
    var rows = state.attendances.length ? state.attendances.map(function (r) {
      return '<tr class="border-b border-slate-100"><td class="p-2">' + esc(r.tanggal) + '</td><td class="p-2">' + esc(r.rapat) + '</td><td class="p-2 font-semibold">' + esc(r.nama) + '</td><td class="p-2 uppercase">' + esc(r.status) + '</td><td class="p-2 text-right font-bold ' + (r.denda > 0 ? "text-rose-700" : "text-[#065f46]") + '">' + fmtIDR(r.denda) + '</td></tr>';
    }).join("") : '<tr><td colspan="5" class="p-4 text-center text-slate-500">Belum ada presensi rapat.</td></tr>';
    return '<div class="flex flex-wrap justify-between items-center gap-2"><h1 class="text-xl font-extrabold">Presensi Rapat & Kalkulator Denda</h1><span class="px-3 py-1.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">Total Denda: ' + fmtIDR(tot) + '</span></div>'
      + form + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left min-w-[540px]"><thead class="bg-slate-100"><tr><th class="p-2">Tanggal</th><th class="p-2">Rapat</th><th class="p-2">Pengurus</th><th class="p-2">Status</th><th class="p-2 text-right">Denda</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function viewCrm() {
    var write = can("crm");
    var form = write ? (
      '<form data-form="crm" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">'
      + '<select name="kategori" class="px-3 py-2 border rounded-lg"><option value="industri">Industri</option><option value="alumni">Alumni</option><option value="pemateri">Pemateri</option><option value="kampus_mitra">Kampus Mitra</option><option value="sekolah_pmb">Sekolah PMB</option></select>'
      + '<input name="nama" placeholder="Nama Instansi / Alumni" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="pic" placeholder="PIC / WA" class="px-3 py-2 border rounded-lg">'
      + '<input name="status" value="Aktif" required class="px-3 py-2 border rounded-lg">'
      + '<input name="catatan" placeholder="Catatan tindak lanjut MoU / PKL / Seminar" class="px-3 py-2 border rounded-lg md:col-span-4">'
      + '<button class="py-2 rounded-lg bg-[#065f46] text-white font-bold">Simpan Mitra</button></form>'
    ) : '';
    var cCards = state.crm.map(function (c) {
      return '<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-1"><div class="flex justify-between"><span class="font-bold uppercase text-[#065f46]">' + esc(c.kategori) + '</span><span class="px-2 py-0.5 rounded-full bg-slate-100">' + esc(c.status) + '</span></div><div class="text-sm font-extrabold">' + esc(c.nama) + '</div><div>PIC: ' + esc(c.pic || "-") + '</div><p class="text-slate-500">' + esc(c.catatan) + '</p></div>';
    }).join("");
    var sCards = state.socials.map(function (s) {
      return '<div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between"><div><div class="font-bold">' + esc(s.platform) + '</div><div class="text-slate-500">' + esc(s.before) + ' -> ' + esc(s.after) + '</div></div><span class="font-bold text-[#065f46]">' + esc(s.growth) + '</span></div>';
    }).join("");
    return '<h1 class="text-xl font-extrabold">CRM Mitra, Alumni & Performa Media Sosial</h1>' + form
      + '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">' + cCards + '</div>'
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 space-y-2"><h2 class="font-bold text-sm">Pertumbuhan Medsos MEDIFO (LPJ 2026)</h2><div class="grid grid-cols-1 md:grid-cols-2 gap-2">' + sCards + '</div></div>';
  }

  function viewProyek() {
    var write = can("proyek");
    var form = write ? (
      '<form data-form="proyek" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">'
      + '<input name="judul" placeholder="Judul Aplikasi / Riset" required class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="tim" placeholder="Tim / Penulis" required class="px-3 py-2 border rounded-lg">'
      + '<input name="nim" placeholder="NIM Ketua" class="px-3 py-2 border rounded-lg">'
      + '<input name="angkatan" value="2024" required class="px-3 py-2 border rounded-lg">'
      + '<select name="kategori" class="px-3 py-2 border rounded-lg"><option>Web App</option><option>Data Science</option><option>Mobile App</option><option>UI/UX Figma</option><option>IoT / Jaringan</option></select>'
      + '<input name="repo" placeholder="URL GitHub" class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="demo" placeholder="URL Live Demo" class="px-3 py-2 border rounded-lg md:col-span-2">'
      + '<input name="desc" placeholder="Deskripsi singkat" class="px-3 py-2 border rounded-lg">'
      + '<button class="py-2 rounded-lg bg-[#065f46] text-white font-bold">Simpan</button></form>'
    ) : '';
    var cards = state.projects.map(function (p) {
      return '<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-1.5"><div class="font-bold text-[#065f46]">' + esc(p.kategori) + ' | Angkatan ' + esc(p.angkatan) + '</div><div class="text-sm font-extrabold">' + esc(p.judul) + '</div><div>Tim: ' + esc(p.tim) + ' (' + esc(p.nim || "-") + ')</div><p class="text-slate-500">' + esc(p.desc) + '</p><div class="flex gap-3">'
        + (p.repo ? '<a href="' + esc(p.repo) + '" target="_blank" rel="noopener" class="font-bold underline">GitHub</a>' : '')
        + (p.demo ? '<a href="' + esc(p.demo) + '" target="_blank" rel="noopener" class="text-[#065f46] font-bold underline">Live Demo</a>' : '') + '</div></div>';
    }).join("");
    return '<div class="flex flex-wrap justify-between items-center gap-2"><h1 class="text-xl font-extrabold">Repository Karya Mahasiswa Prodi SI</h1><button data-action="exp-proyek" class="px-3.5 py-2 rounded-lg bg-[#0f172a] text-white text-xs font-bold">Export JSON Akreditasi</button></div>'
      + form + '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + cards + '</div>';
  }

  function viewAspirasi() {
    var canReply = currentRole === "super_admin";
    var list = state.aspirations.length ? state.aspirations.map(function (a) {
      return '<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-1.5"><div class="flex justify-between"><span class="font-bold text-[#065f46]">' + esc(a.target) + ' | ' + esc(a.kategori) + '</span><span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">' + esc(a.status) + '</span></div><p class="text-sm">' + esc(a.pesan) + '</p>'
        + (a.tanggapan ? '<div class="text-slate-600"><strong>Tanggapan BPH:</strong> ' + esc(a.tanggapan) + '</div>' : '')
        + (canReply ? '<form data-form="asp-reply" data-id="' + a.id + '" class="flex gap-2 pt-2"><select name="status" class="px-2 py-1 border rounded"><option>Masuk</option><option>Dibahas</option><option>Selesai</option></select><input name="tanggapan" placeholder="Tanggapan BPH..." value="' + esc(a.tanggapan || "") + '" class="flex-1 px-2 py-1 border rounded"><button class="px-3 py-1 bg-[#0f172a] text-white rounded font-bold">Simpan</button></form>' : '')
        + '</div>';
    }).join("") : '<div class="bg-white p-5 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">Belum ada aspirasi anonim masuk.</div>';
    return '<h1 class="text-xl font-extrabold">Kotak Aspirasi Anonim (Tanpa Identitas Pengirim)</h1>'
      + '<form data-form="aspirasi" class="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs">'
      + '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><select name="target" class="px-3 py-2 border rounded-lg"><option>BPH & Rapat Koordinasi</option><option>Divisi Internal</option><option>Divisi Eksternal</option><option>Divisi MEDIFO</option><option>Divisi Science</option><option>Prodi Sistem Informasi</option></select>'
      + '<select name="kategori" class="px-3 py-2 border rounded-lg"><option>Saran</option><option>Akademik</option><option>Kegiatan</option></select></div>'
      + '<textarea name="pesan" rows="3" required placeholder="Sampaikan saran/evaluasi rapat secara terbuka tanpa rasa sungkan..." class="w-full px-3 py-2 border rounded-lg"></textarea>'
      + '<button class="px-4 py-2 rounded-lg bg-[#065f46] text-white font-bold">Kirim Secara Anonim</button></form>'
      + '<div class="space-y-3">' + list + '</div>';
  }

  function viewAudit() {
    var supaCfg = {};
    try { supaCfg = JSON.parse(localStorage.getItem(SUPA_KEY) || "{}"); } catch (e) {}
    var rows = state.auditLogs.slice(0, 60).map(function (l) {
      return '<tr class="border-b border-slate-100"><td class="p-2 whitespace-nowrap">' + esc(l.ts) + '</td><td class="p-2 uppercase font-bold">' + esc(l.role) + '</td><td class="p-2 font-bold text-[#065f46]">' + esc(l.action) + '</td><td class="p-2 font-mono">' + esc(l.table) + '</td><td class="p-2">' + esc(l.detail) + '</td></tr>';
    }).join("");
    return '<h1 class="text-xl font-extrabold">Audit Log Immutable, Backup JSON & Konektor Supabase</h1>'
      + '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">'
      + '  <div class="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs"><h2 class="font-bold text-sm">Backup, Restore & Reset Data</h2><p class="text-slate-500">Data tersimpan di browser perangkat ini. Gunakan Backup JSON sebelum pindah HP/laptop.</p>'
      + '    <div class="flex flex-wrap gap-2"><button data-action="backup-json" class="px-3 py-2 rounded-lg bg-[#065f46] text-white font-bold">Download Backup JSON</button>'
      + '    <label class="px-3 py-2 rounded-lg bg-[#0f172a] text-white font-bold cursor-pointer">Import Restore JSON<input id="restore-file" type="file" accept=".json" class="hidden"></label>'
      + '    <button data-action="reset-seed" class="px-3 py-2 rounded-lg bg-rose-600 text-white font-bold">Reset ke LPJ 2026</button></div></div>'
      + '  <form data-form="supabase-cfg" class="bg-white p-4 rounded-xl border border-slate-200 space-y-2 text-xs"><h2 class="font-bold text-sm">Konektor Cloud Supabase (Opsional)</h2>'
      + '    <input name="url" value="' + esc(supaCfg.url || "") + '" placeholder="https://xxxx.supabase.co" class="w-full px-3 py-2 border rounded-lg">'
      + '    <input name="anon" value="' + esc(supaCfg.anon || "") + '" placeholder="Supabase Anon Public Key (bukan service_role!)" class="w-full px-3 py-2 border rounded-lg">'
      + '    <button class="px-3 py-2 rounded-lg bg-[#d97706] text-slate-950 font-extrabold">Simpan Konfigurasi & Uji</button></form></div>'
      + '<div class="bg-white p-4 rounded-xl border border-slate-200 overflow-x-auto"><h2 class="font-bold text-sm mb-2">Log Aktivitas Terbaru (Maks. 60 baris)</h2><table class="w-full text-xs text-left min-w-[660px]"><thead class="bg-slate-100"><tr><th class="p-2">Waktu</th><th class="p-2">Role</th><th class="p-2">Aksi</th><th class="p-2">Modul</th><th class="p-2">Detail</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function render() {
    renderNav();
    var root = document.getElementById("view-root");
    if (!root) return;
    if (activeTab === "dashboard") root.innerHTML = viewDashboard();
    else if (activeTab === "kas") root.innerHTML = viewKas();
    else if (activeTab === "surat") root.innerHTML = viewSurat();
    else if (activeTab === "events") root.innerHTML = viewEvents();
    else if (activeTab === "inventaris") root.innerHTML = viewInventaris();
    else if (activeTab === "proker") root.innerHTML = viewProker();
    else if (activeTab === "presensi") root.innerHTML = viewPresensi();
    else if (activeTab === "crm") root.innerHTML = viewCrm();
    else if (activeTab === "proyek") root.innerHTML = viewProyek();
    else if (activeTab === "aspirasi") root.innerHTML = viewAspirasi();
    else if (activeTab === "audit") root.innerHTML = viewAudit();

    if (activeTab === "dashboard") {
      var ctx = document.getElementById("keuChart");
      if (ctx && typeof Chart !== "undefined") {
        if (chartInst) { chartInst.destroy(); chartInst = null; }
        var f = computeFinance();
        chartInst = new Chart(ctx, {
          type: "bar",
          data: {
            labels: f.labels,
            datasets: [
              { label: "Pemasukan (Rp)", data: f.masuk, backgroundColor: "#065f46" },
              { label: "Pengeluaran (Rp)", data: f.keluar, backgroundColor: "#d97706" },
              { label: "Sisa Saldo (Rp)", data: f.sisa, backgroundColor: "#0f172a" }
            ]
          },
          options: { responsive: true, scales: { y: { beginAtZero: true } } }
        });
      }
    }
    var rf = document.getElementById("restore-file");
    if (rf) {
      rf.addEventListener("change", function (ev) {
        var file = ev.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var imp = JSON.parse(reader.result);
            if (!imp.pengurus || !imp.kasTransactions) throw new Error("Format tidak sesuai");
            state = imp;
            logAudit("RESTORE", "workspace", "Import backup JSON: " + file.name);
            toast("Backup JSON berhasil dipulihkan!");
            render();
          } catch (e) { toast("File JSON tidak valid: " + e.message, true); }
        };
        reader.readAsText(file);
      });
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var act = btn.getAttribute("data-action");
    var id = Number(btn.getAttribute("data-id") || 0);

    if (act === "tab") { activeTab = btn.getAttribute("data-tab"); render(); window.scrollTo(0, 0); }
    else if (act === "close-modal") { closeModal(); }
    else if (act === "print-lpj") { printLpj(); }
    else if (act === "kas-verif") {
      var k = state.kasTransactions.find(function (x) { return x.id === id; });
      if (k) { k.status = "terverifikasi"; logAudit("VERIFY", "kas_transactions", k.keterangan); toast("Transaksi diverifikasi."); render(); }
    } else if (act === "kas-del") {
      state.kasTransactions = state.kasTransactions.filter(function (x) { return x.id !== id; });
      logAudit("DELETE", "kas_transactions", "ID " + id); toast("Transaksi dihapus."); render();
    } else if (act === "due-toggle") {
      var uid = btn.getAttribute("data-uid"), mo = btn.getAttribute("data-mo");
      if (!state.dues[uid]) state.dues[uid] = {};
      state.dues[uid][mo] = !state.dues[uid][mo];
      logAudit("TOGGLE_DUE", "kas_dues", "UID " + uid + " bulan " + mo + " => " + (state.dues[uid][mo] ? "Lunas" : "Belum"));
      render();
    } else if (act === "exp-kas") {
      var lines = ["Tanggal,Jenis,Pos,Nominal,Keterangan,Status"];
      state.kasTransactions.forEach(function (t) { lines.push([t.tanggal, t.jenis, t.pos, t.nominal, t.keterangan, t.status].map(csvSafe).join(",")); });
      downloadFile("kas-hmpssi-unugha.csv", lines.join("\n"), "text/csv;charset=utf-8;");
    } else if (act === "surat-search") {
      var qi = document.getElementById("surat-q");
      suratQuery = qi ? qi.value : ""; render();
    } else if (act === "surat-del") {
      state.letters = state.letters.filter(function (x) { return x.id !== id; });
      logAudit("DELETE", "letters", "ID " + id); toast("Arsip surat dihapus."); render();
    } else if (act === "surat-pdf") {
      var l = state.letters.find(function (x) { return x.id === id; });
      if (l) {
        var qr = makeQrDataUrl("HMPSSI-SURAT|" + l.nomor + "|" + (l.token || ""), 130);
        openPrint("Surat " + l.nomor, '<div class="kop"><h2>HIMPUNAN MAHASISWA PROGRAM STUDI SISTEM INFORMASI</h2><h3>FMIKOM UNUGHA CILACAP</h3><p>Jl. Kemerdekaan Barat No.17 Kesugihan, Cilacap 53274 | si.unugha.ac.id | hmpssisteminformasi@unugha.id</p></div>'
          + '<table style="border:none;"><tr><td style="border:none;" width="110">Nomor</td><td style="border:none;">: <strong>' + esc(l.nomor) + '</strong></td></tr>'
          + '<tr><td style="border:none;">Tanggal</td><td style="border:none;">: ' + esc(l.tanggal) + '</td></tr>'
          + '<tr><td style="border:none;">Perihal</td><td style="border:none;">: <strong>' + esc(l.perihal) + '</strong></td></tr>'
          + '<tr><td style="border:none;">Kepada / Dari</td><td style="border:none;">: ' + esc(l.pihak) + '</td></tr></table>'
          + '<p style="margin-top:20px;">Assalamu\'alaikum Warahmatullahi Wabarakatuh,<br><br>Lembar ini merupakan salinan arsip elektronik resmi HMPS Sistem Informasi FMIKOM UNUGHA Cilacap dengan token verifikasi <strong>' + esc(l.token || "VERIFIED") + '</strong>.<br><br>Wallahul Muwafieq Ilaa Aqwamith Tharieq.</p>'
          + '<table style="border:none;margin-top:34px;"><tr><td style="border:none;" width="55%"><img src="' + qr + '" style="width:92px;height:92px;"><div style="font-size:8px;">QR Verifikasi Arsip</div></td><td style="border:none;text-align:center;">Cilacap, ' + esc(l.tanggal) + '<br>Ketua Himpunan<br><br><br><strong><u>Ahmad Faqih</u></strong><br>NIM. 24EP10001</td></tr></table>', "A4 portrait");
      }
    } else if (act === "exp-surat") {
      var sl = ["Jenis,Nomor,Tanggal,Kode,Pihak,Perihal,Token"];
      state.letters.forEach(function (x) { sl.push([x.jenis, x.nomor, x.tanggal, x.kode, x.pihak, x.perihal, x.token].map(csvSafe).join(",")); });
      downloadFile("arsip-surat-hmpssi-unugha.csv", sl.join("\n"), "text/csv;charset=utf-8;");
    } else if (act === "ticket-view") {
      var r = state.registrations.find(function (x) { return x.id === id; });
      if (r) {
        var ev = state.events.find(function (x) { return x.id === r.eventId; });
        var qrT = makeQrDataUrl(r.code, 180);
        showModal('<div class="text-center space-y-3"><div class="text-[10px] font-bold uppercase text-[#065f46]">E-Ticket Resmi HMPS SI UNUGHA</div>'
          + '<img src="' + qrT + '" class="w-44 h-44 mx-auto border-2 border-[#065f46] rounded-xl p-2">'
          + '<div class="font-mono text-lg font-extrabold">' + esc(r.code) + '</div>'
          + '<div class="text-xs bg-slate-50 p-3 rounded-xl border text-left space-y-1"><div><strong>Peserta:</strong> ' + esc(r.nama) + '</div><div><strong>NIM/Instansi:</strong> ' + esc(r.nim) + '</div><div><strong>Event:</strong> ' + esc(ev ? ev.nama : "-") + '</div><div><strong>Status:</strong> ' + (r.hadir ? "Hadir" : "Terdaftar") + '</div></div>'
          + '<button onclick="window.print()" class="w-full py-2 rounded-xl bg-[#0f172a] text-white text-xs font-bold">Cetak / Screenshot Tiket</button></div>');
      }
    } else if (act === "checkin-id") {
      var rg = state.registrations.find(function (x) { return x.id === id; });
      if (rg) { rg.hadir = true; if (!rg.certCode) rg.certCode = randCode("CERT-", 8); logAudit("CHECK_IN", "registrations", rg.code + " => " + rg.nama); toast("Check-in berhasil! Sertifikat aktif."); render(); }
    } else if (act === "cert-pdf") {
      var rc = state.registrations.find(function (x) { return x.id === id; });
      if (rc) {
        var evc = state.events.find(function (x) { return x.id === rc.eventId; });
        var qrC = makeQrDataUrl("HMPSSI-CERT|" + rc.certCode + "|" + rc.nama, 110);
        openPrint("E-Sertifikat " + rc.nama, '<div class="cert"><div class="cert-in"><div style="font-size:10px;color:#065f46;font-weight:bold;letter-spacing:2px;">HMPS SISTEM INFORMASI - FMIKOM - UNUGHA CILACAP</div>'
          + '<h1 style="font-size:34px;margin:10px 0 4px 0;letter-spacing:3px;">SERTIFIKAT</h1>'
          + '<div style="font-size:11px;color:#d97706;font-weight:bold;margin-bottom:14px;">Nomor: ' + esc(evc ? evc.prefix : "HMPS.SI/SERT") + '/' + esc(rc.certCode) + '</div>'
          + '<div>Diberikan kepada:</div><div style="font-size:28px;color:#065f46;font-weight:bold;border-bottom:2px solid #d97706;display:inline-block;padding:4px 24px;margin:8px 0;">' + esc(rc.nama) + '</div>'
          + '<div style="font-size:11px;color:#475569;">' + esc(rc.nim) + '</div>'
          + '<p style="max-width:650px;margin:14px auto 22px auto;font-size:12px;">Sebagai <strong>PESERTA</strong> dalam kegiatan <strong>' + esc(evc ? evc.nama : "HMPS SI") + '</strong> pada tanggal ' + esc(evc ? evc.tanggal : "-") + ' di ' + esc(evc ? evc.lokasi : "UNUGHA Cilacap") + '.</p>'
          + '<table style="border:none;"><tr><td style="border:none;text-align:center;" width="35%">Pembina HMPS SI<br><br><br><strong><u>Abdul Haq, M.Cs.</u></strong><br>NIDN. 0606067701</td>'
          + '<td style="border:none;text-align:center;" width="30%"><img src="' + qrC + '" style="width:76px;height:76px;"><br><span style="font-size:8px;">QR Validasi</span></td>'
          + '<td style="border:none;text-align:center;" width="35%">Ketua Himpunan<br><br><br><strong><u>Ahmad Faqih</u></strong><br>NIM. 24EP10001</td></tr></table></div></div>', "A4 landscape");
      }
    } else if (act === "asset-qr") {
      var ast = state.assets.find(function (x) { return x.id === id; });
      if (ast) {
        var qrA = makeQrDataUrl("HMPSSI-ASET|" + ast.kode, 140);
        openPrint("Label " + ast.kode, '<div style="border:3px solid #065f46;padding:12px;"><table style="border:none;"><tr><td style="border:none;width:45%;text-align:center;"><img src="' + qrA + '" style="width:120px;height:120px;"></td><td style="border:none;padding-left:10px;"><div style="font-size:9px;color:#475569;font-weight:bold;">INVENTARIS HMPS SI UNUGHA</div><div style="font-size:15px;font-weight:bold;color:#065f46;">' + esc(ast.nama) + '</div><div style="font-family:monospace;color:#d97706;font-weight:bold;">' + esc(ast.kode) + '</div><div>Kondisi: ' + esc(ast.kondisi) + ' | Stok: ' + ast.total + '</div><div>Lokasi: ' + esc(ast.lokasi) + '</div></td></tr></table></div>', "A6 landscape");
      }
    } else if (act === "asset-loan-open") {
      var aLoan = state.assets.find(function (x) { return x.id === id; });
      if (aLoan) showModal('<h2 class="font-extrabold text-sm mb-3">Pinjamkan: ' + esc(aLoan.nama) + '</h2>'
        + '<form data-form="asset-loan" data-id="' + aLoan.id + '" class="space-y-2.5 text-xs">'
        + '<input name="peminjam" placeholder="Nama Peminjam" required class="w-full px-3 py-2 border rounded-lg">'
        + '<input name="kontak" placeholder="No. WhatsApp" required class="w-full px-3 py-2 border rounded-lg">'
        + '<input name="qty" type="number" min="1" max="' + aLoan.tersedia + '" value="1" required class="w-full px-3 py-2 border rounded-lg">'
        + '<input name="tempo" type="date" value="' + todayStr() + '" required class="w-full px-3 py-2 border rounded-lg">'
        + '<button class="w-full py-2.5 rounded-lg bg-[#d97706] text-slate-950 font-extrabold">Catat Peminjaman</button></form>');
    } else if (act === "loan-return") {
      var ln = state.assetLoans.find(function (x) { return x.id === id; });
      if (ln && ln.status === "dipinjam") {
        ln.status = "dikembalikan"; ln.kembali = todayStr();
        var at = state.assets.find(function (x) { return x.id === ln.assetId; });
        if (at) at.tersedia = Math.min(at.total, at.tersedia + Number(ln.qty));
        logAudit("RETURN", "asset_loans", "Loan #" + ln.id + " kembali"); toast("Aset dikembalikan & stok pulih."); render();
      }
    } else if (act === "exp-aset") {
      var al = ["Kode,Nama,Kategori,Kondisi,Total,Tersedia,Lokasi"];
      state.assets.forEach(function (x) { al.push([x.kode, x.nama, x.kategori, x.kondisi, x.total, x.tersedia, x.lokasi].map(csvSafe).join(",")); });
      downloadFile("inventaris-hmpssi-unugha.csv", al.join("\n"), "text/csv;charset=utf-8;");
    } else if (act === "exp-proyek") {
      downloadFile("repository-karya-si-unugha.json", JSON.stringify(state.projects, null, 2), "application/json");
    } else if (act === "backup-json") {
      downloadFile("backup-hmpssi-hub-" + todayStr() + ".json", JSON.stringify(state, null, 2), "application/json");
      toast("File backup JSON diunduh.");
    } else if (act === "reset-seed") {
      if (confirm("Reset seluruh data lokal kembali ke data awal LPJ 2026?")) {
        state = buildInitialState(); saveState(); toast("Data direset ke LPJ 2026."); render();
      }
    }
  });

  document.addEventListener("submit", function (e) {
    var form = e.target;
    var kind = form.getAttribute("data-form");
    if (!kind) return;
    e.preventDefault();
    var fd = new FormData(form);
    var g = function (k) { return String(fd.get(k) || "").trim(); };

    if (kind === "kas") {
      state.kasTransactions.unshift({ id: nextId(state.kasTransactions), tanggal: g("tanggal"), jenis: g("jenis"), pos: g("pos"), nominal: Number(g("nominal")), keterangan: g("keterangan"), status: currentRole === "super_admin" || currentRole === "bendahara" ? "terverifikasi" : "menunggu" });
      logAudit("CREATE", "kas_transactions", g("jenis") + " " + fmtIDR(g("nominal")) + " - " + g("keterangan")); toast("Transaksi kas disimpan."); render();
    } else if (kind === "surat") {
      state.letters.unshift({ id: nextId(state.letters), jenis: g("jenis"), nomor: g("nomor"), tanggal: g("tanggal"), kode: g("kode"), pihak: g("pihak"), perihal: g("perihal"), token: randCode("VRF-", 8) });
      logAudit("CREATE", "letters", g("nomor")); toast("Surat berhasil diarsipkan."); render();
    } else if (kind === "event-add") {
      state.events.unshift({ id: nextId(state.events), nama: g("nama"), divisi: g("divisi"), tanggal: g("tanggal"), kuota: Number(g("kuota")), lokasi: g("lokasi"), pemateri: g("pemateri"), desc: g("desc"), open: true, openCert: true, prefix: "HMPS.SI/SERT/2026" });
      logAudit("CREATE", "events", g("nama")); toast("Event berhasil dibuat."); render();
    } else if (kind === "event-reg") {
      var eid = Number(form.getAttribute("data-eid"));
      var newR = { id: nextId(state.registrations), eventId: eid, nama: g("nama"), nim: g("nim"), wa: g("wa"), code: randCode("TIK-", 8), certCode: "", hadir: false, ts: new Date().toLocaleString("id-ID") };
      state.registrations.unshift(newR);
      logAudit("REGISTER", "event_registrations", newR.code + " - " + newR.nama); toast("E-Ticket QR diterbitkan: " + newR.code); render();
    } else if (kind === "checkin") {
      var code = g("code").toUpperCase();
      var found = state.registrations.find(function (x) { return x.code === code; });
      if (!found) { toast("Kode tiket tidak ditemukan: " + code, true); return; }
      found.hadir = true; if (!found.certCode) found.certCode = randCode("CERT-", 8);
      logAudit("CHECK_IN", "event_registrations", code); toast("Check-in OK: " + found.nama); render();
    } else if (kind === "asset-add") {
      state.assets.push({ id: nextId(state.assets), kode: g("kode").toUpperCase(), nama: g("nama"), kategori: g("kategori"), kondisi: g("kondisi"), total: Number(g("total")), tersedia: Number(g("total")), lokasi: g("lokasi") });
      logAudit("CREATE", "assets", g("kode")); toast("Aset ditambahkan."); render();
    } else if (kind === "asset-loan") {
      var aid = Number(form.getAttribute("data-id"));
      var aObj = state.assets.find(function (x) { return x.id === aid; });
      var qty = Number(g("qty"));
      if (!aObj || qty > aObj.tersedia) { toast("Stok tidak cukup.", true); return; }
      aObj.tersedia -= qty;
      state.assetLoans.unshift({ id: nextId(state.assetLoans), assetId: aid, peminjam: g("peminjam"), kontak: g("kontak"), qty: qty, tempo: g("tempo"), status: "dipinjam", kembali: "" });
      logAudit("LOAN", "asset_loans", aObj.kode + " qty " + qty + " ke " + g("peminjam")); closeModal(); toast("Peminjaman aset dicatat."); render();
    } else if (kind === "proker") {
      state.programs.unshift({ id: nextId(state.programs), divisi: g("divisi"), nama: g("nama"), tipe: "Wajib", mulai: g("mulai"), selesai: g("mulai"), lokasi: g("lokasi"), target: 20, peserta: 0, status: "Terencana" });
      logAudit("CREATE", "programs", g("nama")); toast("Program kerja ditambahkan."); render();
    } else if (kind === "academic") {
      state.academicEvents.push({ id: nextId(state.academicEvents), judul: g("judul"), kategori: g("kategori"), mulai: g("mulai"), selesai: g("mulai"), ket: "Ditambahkan manual" });
      logAudit("CREATE", "academic_events", g("judul")); toast("Agenda akademik disimpan."); render();
    } else if (kind === "presensi") {
      var st = g("status");
      var denda = st === "alpa" ? 10000 : st === "terlambat" ? 5000 : 0;
      state.attendances.unshift({ id: nextId(state.attendances), rapat: g("rapat"), tanggal: g("tanggal"), nama: g("nama"), status: st, denda: denda });
      logAudit("CREATE", "attendances", g("nama") + " - " + st + " (" + fmtIDR(denda) + ")"); toast("Presensi dicatat."); render();
    } else if (kind === "crm") {
      state.crm.unshift({ id: nextId(state.crm), kategori: g("kategori"), nama: g("nama"), pic: g("pic"), status: g("status"), catatan: g("catatan") });
      logAudit("CREATE", "crm", g("nama")); toast("Kontak CRM ditambahkan."); render();
    } else if (kind === "proyek") {
      state.projects.unshift({ id: nextId(state.projects), judul: g("judul"), tim: g("tim"), nim: g("nim"), angkatan: g("angkatan"), kategori: g("kategori"), repo: g("repo"), demo: g("demo"), desc: g("desc") });
      logAudit("CREATE", "projects", g("judul")); toast("Karya mahasiswa ditambahkan."); render();
    } else if (kind === "aspirasi") {
      state.aspirations.unshift({ id: nextId(state.aspirations), target: g("target"), kategori: g("kategori"), pesan: g("pesan"), status: "Masuk", tanggapan: "" });
      logAudit("CREATE_ANON", "aspirations", "Aspirasi anonim ke " + g("target")); toast("Aspirasi terkirim tanpa identitas."); render();
    } else if (kind === "asp-reply") {
      var ap = state.aspirations.find(function (x) { return x.id === Number(form.getAttribute("data-id")); });
      if (ap) { ap.status = g("status"); ap.tanggapan = g("tanggapan"); logAudit("REPLY", "aspirations", "#" + ap.id + " => " + ap.status); toast("Tanggapan disimpan."); render(); }
    } else if (kind === "supabase-cfg") {
      var cfg = { url: g("url").replace(/\/$/, ""), anon: g("anon") };
      localStorage.setItem(SUPA_KEY, JSON.stringify(cfg));
      if (cfg.url && cfg.anon) {
        fetch(cfg.url + "/rest/v1/", { headers: { apikey: cfg.anon } })
          .then(function (r) { toast("Koneksi Supabase: HTTP " + r.status); })
          .catch(function () { toast("Gagal menghubungi URL Supabase.", true); });
      } else { toast("Konfigurasi Supabase disimpan."); }
    }
  });

  function onRoleChange(val) {
    currentRole = val; localStorage.setItem(ROLE_KEY, val);
    toast("Mode peran aktif: " + val); render();
  }
  var rDesk = document.getElementById("role-select");
  var rMob = document.getElementById("role-select-mobile");
  if (rDesk) rDesk.addEventListener("change", function () { onRoleChange(rDesk.value); });
  if (rMob) rMob.addEventListener("change", function () { onRoleChange(rMob.value); });
  var pl1 = document.getElementById("btn-print-lpj-side");
  var pl2 = document.getElementById("btn-print-lpj-mob");
  if (pl1) pl1.addEventListener("click", printLpj);
  if (pl2) pl2.addEventListener("click", printLpj);

  render();
})();