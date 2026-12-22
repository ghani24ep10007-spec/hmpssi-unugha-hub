(function () {
  const DATA = window.HMPSSI_DATA;
  const STORAGE_KEY_SURAT = "hmpssi_custom_surat_v1";
  const STORAGE_KEY_ASPIRASI = "hmpssi_aspirasi_v1";
  const STORAGE_KEY_PRESENSI = "hmpssi_presensi_v1";

  const formatIDR = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  // Navigasi Tab
  const tabs = document.querySelectorAll("[data-tab-btn]");
  const panels = document.querySelectorAll("[data-tab-panel]");
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab-btn");
      tabs.forEach((b) => {
        b.classList.remove("bg-emerald-700", "text-white", "shadow");
        b.classList.add("bg-white", "text-slate-700", "hover:bg-emerald-50");
      });
      btn.classList.remove("bg-white", "text-slate-700", "hover:bg-emerald-50");
      btn.classList.add("bg-emerald-700", "text-white", "shadow");
      panels.forEach((p) => {
        p.classList.toggle("hidden", p.getAttribute("data-tab-panel") !== target);
      });
    });
  });

  // Render Audit Notes
  const auditWrap = document.getElementById("audit-notes-list");
  if (auditWrap) {
    auditWrap.innerHTML = DATA.auditNotes
      .map(
        (a) =>
          '<div class="p-3 rounded-lg border ' +
          (a.level === "PERHATIAN"
            ? "bg-amber-50 border-amber-200 text-amber-900"
            : "bg-slate-50 border-slate-200 text-slate-800") +
          '">' +
          '<div class="font-semibold text-xs uppercase tracking-wide">' +
          a.level +
          " - " +
          a.title +
          "</div>" +
          '<p class="text-xs mt-1 leading-relaxed">' +
          a.detail +
          "</p></div>"
      )
      .join("");
  }

  // Render Grafik Keuangan (Chart.js)
  const ctxKeu = document.getElementById("chartKeuangan");
  if (ctxKeu && window.Chart) {
    new Chart(ctxKeu, {
      type: "bar",
      data: {
        labels: DATA.keuanganRingkas.map((k) => k.pos),
        datasets: [
          {
            label: "Pemasukan (Rp)",
            data: DATA.keuanganRingkas.map((k) => k.masuk),
            backgroundColor: "#059669"
          },
          {
            label: "Pengeluaran (Rp)",
            data: DATA.keuanganRingkas.map((k) => k.keluar),
            backgroundColor: "#d97706"
          },
          {
            label: "Sisa Saldo (Rp)",
            data: DATA.keuanganRingkas.map((k) => k.sisa),
            backgroundColor: "#0f172a"
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  // Render Pengurus + Filter Divisi + Tagih Kas WA
  function renderPengurus(filterDivisi) {
    const tbody = document.getElementById("tbody-pengurus");
    if (!tbody) return;
    const rows =
      filterDivisi === "ALL"
        ? DATA.pengurus
        : DATA.pengurus.filter((p) => p.divisi === filterDivisi);

    tbody.innerHTML = rows
      .map((p) => {
        const waText = encodeURIComponent(
          "Assalamualaikum " +
            p.nama +
            " (" +
            p.divisi +
            "), pengingat kas rutin HMPS SI UNUGHA sebesar Rp 10.000/bulan (maks. tgl 29). Terima kasih atas kerjasamanya!"
        );
        return (
          '<tr class="border-b border-slate-100 hover:bg-emerald-50/40">' +
          '<td class="py-2.5 px-3 font-medium text-slate-900">' + p.nama + "</td>" +
          '<td class="py-2.5 px-3 font-mono text-xs text-slate-600">' + p.nim + "</td>" +
          '<td class="py-2.5 px-3"><span class="px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-800 font-medium">' + p.divisi + "</span></td>" +
          '<td class="py-2.5 px-3 text-slate-700">' + p.jabatan + "</td>" +
          '<td class="py-2.5 px-3 text-right font-semibold text-emerald-700">' + formatIDR(p.kasBulan * 10000) + "</td>" +
          '<td class="py-2.5 px-3 text-center"><a target="_blank" rel="noopener" href="https://wa.me/?text=' + waText + '" class="inline-block px-2.5 py-1 text-xs rounded bg-emerald-600 text-white hover:bg-emerald-700">Tagih WA</a></td>' +
          "</tr>"
        );
      })
      .join("");
  }

  const divFilter = document.getElementById("filter-divisi");
  if (divFilter) {
    divFilter.addEventListener("change", () => renderPengurus(divFilter.value));
    renderPengurus("ALL");
  }

  // Render Tabel Keuangan & Export CSV
  const tbodyKeu = document.getElementById("tbody-keuangan");
  if (tbodyKeu) {
    tbodyKeu.innerHTML = DATA.keuanganRingkas
      .map(
        (k) =>
          '<tr class="border-b border-slate-100">' +
          '<td class="py-2.5 px-3 font-medium text-slate-900">' + k.pos + "</td>" +
          '<td class="py-2.5 px-3 text-right text-emerald-700">' + formatIDR(k.masuk) + "</td>" +
          '<td class="py-2.5 px-3 text-right text-amber-700">' + formatIDR(k.keluar) + "</td>" +
          '<td class="py-2.5 px-3 text-right font-bold text-slate-900">' + formatIDR(k.sisa) + "</td>" +
          "</tr>"
      )
      .join("");
  }

  const btnExportCsv = document.getElementById("btn-export-keuangan");
  if (btnExportCsv) {
    btnExportCsv.addEventListener("click", () => {
      const lines = ["Pos Anggaran,Pemasukan,Pengeluaran,Sisa Saldo"];
      DATA.keuanganRingkas.forEach((k) => {
        lines.push('"' + k.pos + '",' + k.masuk + "," + k.keluar + "," + k.sisa);
      });
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "rekap-keuangan-hmpssi-unugha-2026.csv";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Render Proker
  const tbodyProker = document.getElementById("tbody-proker");
  if (tbodyProker) {
    tbodyProker.innerHTML = DATA.proker
      .map(
        (p) =>
          '<tr class="border-b border-slate-100 hover:bg-slate-50">' +
          '<td class="py-2 px-3"><span class="px-2 py-0.5 text-xs rounded bg-slate-100 font-medium text-slate-700">' + p.divisi + "</span></td>" +
          '<td class="py-2 px-3 font-medium text-slate-900">' + p.nama + "</td>" +
          '<td class="py-2 px-3 text-xs text-slate-600">' + p.tanggal + "</td>" +
          '<td class="py-2 px-3 text-xs text-slate-600">' + p.lokasi + "</td>" +
          '<td class="py-2 px-3 text-center text-xs font-semibold">' + p.peserta + "</td>" +
          '<td class="py-2 px-3 text-center"><span class="px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-800">' + p.status + "</span></td>" +
          "</tr>"
      )
      .join("");
  }

  // Generator Nomor Surat Otomatis + Pencarian Surat
  function renderSurat(keyword) {
    const custom = loadJson(STORAGE_KEY_SURAT, []);
    const allSurat = custom.concat(DATA.suratSampel);
    const q = (keyword || "").toLowerCase();
    const filtered = allSurat.filter(
      (s) =>
        s.nomor.toLowerCase().includes(q) ||
        s.pihak.toLowerCase().includes(q) ||
        s.hal.toLowerCase().includes(q) ||
        s.jenis.toLowerCase().includes(q)
    );
    const tbody = document.getElementById("tbody-surat");
    if (!tbody) return;
    tbody.innerHTML = filtered
      .map(
        (s) =>
          '<tr class="border-b border-slate-100">' +
          '<td class="py-2 px-3"><span class="px-2 py-0.5 text-xs rounded font-semibold ' +
          (s.jenis === "Keluar" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800") +
          '">' + s.jenis + "</span></td>" +
          '<td class="py-2 px-3 font-mono text-xs text-slate-800">' + s.nomor + "</td>" +
          '<td class="py-2 px-3 text-xs text-slate-700">' + s.pihak + "</td>" +
          '<td class="py-2 px-3 text-xs font-medium text-slate-900">' + s.hal + "</td>" +
          "</tr>"
      )
      .join("");
  }

  const searchSurat = document.getElementById("search-surat");
  if (searchSurat) {
    searchSurat.addEventListener("input", () => renderSurat(searchSurat.value));
    renderSurat("");
  }

  const formSurat = document.getElementById("form-generator-surat");
  if (formSurat) {
    formSurat.addEventListener("submit", (e) => {
      e.preventDefault();
      const urut = String(document.getElementById("surat-urut").value || "063").padStart(3, "0");
      const kodeKeg = (document.getElementById("surat-kode").value || "PAN.RAKOR").toUpperCase().trim();
      const bulan = document.getElementById("surat-bulan").value || "XII";
      const tahun = document.getElementById("surat-tahun").value || "2026";
      const pihak = document.getElementById("surat-pihak").value || "Tujuan Surat";
      const hal = document.getElementById("surat-hal").value || "Undangan Kegiatan";
      const nomorJadi = urut + "/" + kodeKeg + "/HMPS.SI/" + bulan + "/" + tahun;

      document.getElementById("hasil-nomor-surat").textContent = nomorJadi;
      const list = loadJson(STORAGE_KEY_SURAT, []);
      list.unshift({ jenis: "Keluar", nomor: nomorJadi, pihak: pihak, hal: hal });
      saveJson(STORAGE_KEY_SURAT, list);
      renderSurat(searchSurat ? searchSurat.value : "");
    });
  }

  // CRM Relasi Eksternal & Medsos
  const crmWrap = document.getElementById("crm-list");
  if (crmWrap) {
    crmWrap.innerHTML = DATA.relasiCrm
      .map(
        (c) =>
          '<div class="p-4 rounded-xl border border-slate-200 bg-white">' +
          '<div class="flex items-center justify-between gap-2">' +
          '<span class="text-xs font-semibold uppercase text-emerald-700">' + c.kategori + "</span>" +
          '<span class="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">' + c.status + "</span>" +
          "</div>" +
          '<div class="font-bold text-slate-900 mt-1">' + c.nama + "</div>" +
          '<p class="text-xs text-slate-600 mt-1">' + c.catatan + "</p></div>"
      )
      .join("");
  }

  const medsosWrap = document.getElementById("medsos-list");
  if (medsosWrap) {
    medsosWrap.innerHTML = DATA.medsosStats
      .map(
        (m) =>
          '<div class="p-3 rounded-lg bg-slate-50 border border-slate-200">' +
          '<div class="flex justify-between items-center">' +
          '<span class="font-bold text-sm text-slate-900">' + m.platform + "</span>" +
          '<span class="text-xs font-semibold text-emerald-700">' + m.growth + "</span>" +
          "</div>" +
          '<div class="text-xs text-slate-500 mt-1">Sebelum: ' + m.before + "</div>" +
          '<div class="text-xs text-slate-800 font-medium">Sesudah: ' + m.after + "</div></div>"
      )
      .join("");
  }

  // Presensi Rapat & Kalkulator Denda (Solusi Kendala Divisi Internal)
  function renderPresensi() {
    const items = loadJson(STORAGE_KEY_PRESENSI, []);
    const wrap = document.getElementById("list-presensi");
    if (!wrap) return;
    if (!items.length) {
      wrap.innerHTML = '<p class="text-xs text-slate-500">Belum ada catatan presensi rapat tersimpan.</p>';
      return;
    }
    wrap.innerHTML = items
      .map(
        (it) =>
          '<div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">' +
          '<div><span class="font-semibold text-slate-900">' + it.nama + '</span> - ' + it.status + ' (' + it.tanggal + ')</div>' +
          '<div class="font-bold ' + (it.denda > 0 ? "text-red-600" : "text-emerald-700") + '">' + formatIDR(it.denda) + "</div></div>"
      )
      .join("");
  }

  const formPresensi = document.getElementById("form-presensi");
  if (formPresensi) {
    formPresensi.addEventListener("submit", (e) => {
      e.preventDefault();
      const nama = document.getElementById("presensi-nama").value;
      const status = document.getElementById("presensi-status").value;
      const denda = status === "Alpa Tanpa Keterangan" ? 10000 : status === "Terlambat > 15 Menit" ? 5000 : 0;
      const items = loadJson(STORAGE_KEY_PRESENSI, []);
      items.unshift({ nama: nama, status: status, denda: denda, tanggal: new Date().toLocaleDateString("id-ID") });
      saveJson(STORAGE_KEY_PRESENSI, items);
      renderPresensi();
    });
    renderPresensi();
  }

  // Kotak Aspirasi Anonim (Solusi Kendala Rasa Sungkan Saat Rapat)
  function renderAspirasi() {
    const items = loadJson(STORAGE_KEY_ASPIRASI, []);
    const wrap = document.getElementById("list-aspirasi");
    if (!wrap) return;
    if (!items.length) {
      wrap.innerHTML = '<p class="text-xs text-slate-500">Belum ada aspirasi anonim. Gunakan form ini untuk menyampaikan saran rapat secara terbuka tanpa rasa sungkan.</p>';
      return;
    }
    wrap.innerHTML = items
      .map(
        (it) =>
          '<div class="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs">' +
          '<div class="flex justify-between text-emerald-800 font-semibold"><span>Target: ' + it.target + '</span><span>' + it.waktu + "</span></div>" +
          '<p class="text-slate-800 mt-1">' + it.pesan + "</p></div>"
      )
      .join("");
  }

  const formAspirasi = document.getElementById("form-aspirasi");
  if (formAspirasi) {
    formAspirasi.addEventListener("submit", (e) => {
      e.preventDefault();
      const target = document.getElementById("aspirasi-target").value;
      const pesan = document.getElementById("aspirasi-pesan").value.trim();
      if (!pesan) return;
      const items = loadJson(STORAGE_KEY_ASPIRASI, []);
      items.unshift({ target: target, pesan: pesan, waktu: new Date().toLocaleString("id-ID") });
      saveJson(STORAGE_KEY_ASPIRASI, items);
      document.getElementById("aspirasi-pesan").value = "";
      renderAspirasi();
    });
    renderAspirasi();
  }
})();