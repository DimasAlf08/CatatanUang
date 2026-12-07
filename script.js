// ==========================================
// 1. AUTENTIKASI & LOGOUT
// ==========================================
if (localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "login.html";
}

function logout() {
  if (confirm("Apakah kamu yakin ingin keluar dari akun?")) {
    localStorage.removeItem("isLoggedIn");
    const mainContent = document.querySelector(".main-content");
    if (mainContent && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      mainContent.classList.add("page-logout");
      setTimeout(() => (window.location.href = "login.html"), 420);
    } else {
      window.location.href = "login.html";
    }
  }
}

// ==========================================
// 2. DATA & HELPER
// ==========================================
function muatDaftarTransaksi() {
  try {
    const raw = localStorage.getItem("dataKeuangan");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

let daftarTransaksi = muatDaftarTransaksi();
let budgetBulanan = Math.max(0, parseInt(localStorage.getItem("budgetBulanan"), 10) || 0);
let saldoTabungan = Math.max(0, parseInt(localStorage.getItem("saldoTabungan"), 10) || 0);

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function dapatkanBulanSekarang() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

function formatBulanTampilan(bulanStr) {
  if (!bulanStr || typeof bulanStr !== "string") return "-";
  if (bulanStr === "semua") return "Semua Bulan";
  const parts = bulanStr.split("-");
  if (parts.length !== 2) return bulanStr;
  const tahun = parts[0];
  const idx = parseInt(parts[1], 10) - 1;
  const nama = NAMA_BULAN[idx] || parts[1];
  return `${nama} ${tahun}`;
}

function muatRekapBulanan() {
  try {
    const raw = localStorage.getItem("rekapBulanan");
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

function simpanRekapBulanan(rekap) {
  localStorage.setItem("rekapBulanan", JSON.stringify(rekap));
}

function hitungRingkasanBulan(bulanStr = "semua") {
  let totalPenambahan = 0;
  let totalPengeluaran = 0;
  daftarTransaksi.forEach((item) => {
    if (bulanStr !== "semua") {
      if (!item.tanggal || !item.tanggal.startsWith(bulanStr)) return;
    }
    const nominal = Number(item.nominal) || 0;
    if (item.tipe === "pemasukan") totalPenambahan += nominal;
    else if (item.tipe === "pengeluaran") totalPengeluaran += nominal;
  });
  return {
    totalPenambahan,
    totalPengeluaran,
    selisih: totalPenambahan - totalPengeluaran,
  };
}

function dapatkanDaftarBulanTersedia() {
  const setBulan = new Set([dapatkanBulanSekarang()]);
  daftarTransaksi.forEach((item) => {
    if (item.tanggal && /^\d{4}-\d{2}/.test(item.tanggal)) {
      setBulan.add(item.tanggal.slice(0, 7));
    }
  });
  const rekap = muatRekapBulanan();
  Object.keys(rekap).forEach((bulan) => {
    if (/^\d{4}-\d{2}$/.test(bulan)) {
      setBulan.add(bulan);
    }
  });
  return Array.from(setBulan).sort((a, b) => b.localeCompare(a));
}

function cekPergantianBulan() {
  const bulanSekarang = dapatkanBulanSekarang();
  let bulanTersimpan = localStorage.getItem("bulanAktif");

  if (!bulanTersimpan) {
    const bulanTransaksi = Array.from(
      new Set(
        daftarTransaksi
          .map((item) => (item.tanggal && /^\d{4}-\d{2}/.test(item.tanggal) ? item.tanggal.slice(0, 7) : null))
          .filter(Boolean)
      )
    ).sort((a, b) => b.localeCompare(a));

    const adaBulanIni = bulanTransaksi.includes(bulanSekarang);
    const bulanLampau = bulanTransaksi.filter((b) => b < bulanSekarang);

    if (!adaBulanIni && bulanLampau.length > 0) {
      bulanTersimpan = bulanLampau[0];
    } else {
      localStorage.setItem("bulanAktif", bulanSekarang);
      return;
    }
  }

  if (bulanTersimpan !== bulanSekarang) {
    const rekap = muatRekapBulanan();
    const hasilBulanLalu = hitungRingkasanBulan(bulanTersimpan);
    const anggaranSebelumnya = budgetBulanan;

    rekap[bulanTersimpan] = {
      bulan: bulanTersimpan,
      totalPenambahan: hasilBulanLalu.totalPenambahan,
      totalPengeluaran: hasilBulanLalu.totalPengeluaran,
      selisih: hasilBulanLalu.selisih,
      anggaran: anggaranSebelumnya,
      diresetPada: new Date().toISOString(),
    };
    simpanRekapBulanan(rekap);

    localStorage.setItem(
      "notifikasiGantiBulan",
      JSON.stringify({
        dariBulan: bulanTersimpan,
        keBulan: bulanSekarang,
        totalPenambahan: hasilBulanLalu.totalPenambahan,
        totalPengeluaran: hasilBulanLalu.totalPengeluaran,
        selisih: hasilBulanLalu.selisih,
        anggaranSebelumnya,
      })
    );

    budgetBulanan = 0;
    localStorage.removeItem("budgetBulanan");
    localStorage.setItem("bulanAktif", bulanSekarang);
  }
}

const formatRp = (angka) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(angka);

function formatTanggalTampilan(tanggalStr) {
  if (!tanggalStr || typeof tanggalStr !== "string") return "-";
  const parts = tanggalStr.split("-");
  if (parts.length !== 3) return tanggalStr;
  const [tahun, bulan, tgl] = parts;
  return `${tgl}/${bulan}/${tahun}`;
}

function tampilkanPesan(pesan, tipe = "success") {
  const banner = document.getElementById("feedback-banner");
  if (!banner) {
    alert(pesan);
    return;
  }
  banner.textContent = pesan;
  banner.className = `feedback-banner show ${tipe}`;
}

function tampilkanFlashPesan() {
  const raw = sessionStorage.getItem("flashMessage");
  if (!raw) return;
  sessionStorage.removeItem("flashMessage");
  try {
    const data = JSON.parse(raw);
    if (data && data.pesan) {
      tampilkanPesan(data.pesan, data.tipe || "success");
    }
  } catch (e) {
    // Abaikan jika format flash message tidak valid
  }
}

function aturDefaultTanggal() {
  const inputTgl = document.getElementById("input-tanggal");
  if (inputTgl && !inputTgl.value) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    inputTgl.value = `${yyyy}-${mm}-${dd}`;
  }
}

function perbaruiOpsiKategori() {
  const tipeEl = document.getElementById("input-tipe");
  const kategoriEl = document.getElementById("input-kategori");
  if (!tipeEl || !kategoriEl) return;

  const opsiPengeluaran = [
    { value: "Makan", label: "Makan & Minum" },
    { value: "Transport", label: "Transportasi" },
    { value: "Jajan", label: "Jajan / Hiburan" },
    { value: "Kebutuhan", label: "Kebutuhan Pokok" },
    { value: "Lainnya", label: "Lainnya" },
  ];

  const opsiPemasukan = [
    { value: "Gaji", label: "Gaji" },
    { value: "Bonus", label: "Bonus" },
    { value: "Uang Saku", label: "Uang Saku" },
    { value: "Investasi", label: "Hasil Investasi" },
    { value: "Lainnya", label: "Lainnya" },
  ];

  const daftarOpsi = tipeEl.value === "pemasukan" ? opsiPemasukan : opsiPengeluaran;
  kategoriEl.innerHTML = "";
  daftarOpsi.forEach((opsi) => {
    const option = document.createElement("option");
    option.value = opsi.value;
    option.textContent = opsi.label;
    kategoriEl.appendChild(option);
  });

  refreshCustomSelect("input-kategori");

  const btnSimpan = document.getElementById("btn-simpan-transaksi");
  if (btnSimpan) {
    btnSimpan.textContent =
      tipeEl.value === "pemasukan" ? "Simpan Pemasukan" : "Simpan Pengeluaran";
  }
}

// ==========================================
// 3. LOGIKA KEUANGAN
// ==========================================
function simpanBudget() {
  const inputEl = document.getElementById("set-budget");
  if (!inputEl) return;

  const val = inputEl.value.trim();
  const budget = parseInt(val, 10);

  if (val === "" || isNaN(budget) || budget <= 0) {
    tampilkanPesan("Masukkan batas anggaran yang valid dan lebih dari 0.", "error");
    inputEl.focus();
    return;
  }

  budgetBulanan = budget;
  localStorage.setItem("budgetBulanan", budgetBulanan);
  inputEl.value = "";
  tampilkanPesan(`Batas pengeluaran bulanan diatur ke ${formatRp(budgetBulanan)}.`, "success");
  updateRingkasan();
}

function hapusBudget() {
  if (budgetBulanan <= 0) {
    tampilkanPesan("Anggaran bulanan saat ini belum diatur.", "error");
    return;
  }

  if (confirm("Yakin ingin menghapus batas anggaran bulanan saat ini?")) {
    budgetBulanan = 0;
    localStorage.removeItem("budgetBulanan");
    tampilkanPesan("Anggaran bulanan berhasil dihapus.", "success");
    updateRingkasan();
  }
}

function nabung() {
  const inputEl = document.getElementById("add-goal");
  if (!inputEl) return;

  const nominalNabung = parseInt(inputEl.value, 10);
  if (isNaN(nominalNabung) || nominalNabung <= 0) {
    tampilkanPesan("Masukkan nominal tabungan yang valid dan lebih dari 0.", "error");
    inputEl.focus();
    return;
  }

  const sisaDompetSaatIni = hitungSaldoDompet();
  if (nominalNabung > sisaDompetSaatIni) {
    tampilkanPesan("Saldo dompet tidak mencukupi untuk dipindahkan ke tabungan.", "error");
    return;
  }

  saldoTabungan += nominalNabung;
  localStorage.setItem("saldoTabungan", saldoTabungan);
  inputEl.value = "";
  tampilkanPesan(`Berhasil memindahkan ${formatRp(nominalNabung)} ke tabungan.`, "success");
  updateRingkasan();
}

function tarikTabungan() {
  const inputEl = document.getElementById("add-goal");
  if (!inputEl) return;

  if (saldoTabungan <= 0) {
    tampilkanPesan("Saldo tabungan saat ini masih Rp 0.", "error");
    return;
  }

  const nominalTarik = parseInt(inputEl.value, 10);
  if (isNaN(nominalTarik) || nominalTarik <= 0) {
    tampilkanPesan("Masukkan nominal yang ingin ditarik dari tabungan.", "error");
    inputEl.focus();
    return;
  }

  if (nominalTarik > saldoTabungan) {
    tampilkanPesan("Saldo tabungan tidak mencukupi untuk nominal penarikan tersebut.", "error");
    return;
  }

  saldoTabungan -= nominalTarik;
  localStorage.setItem("saldoTabungan", saldoTabungan);
  inputEl.value = "";
  tampilkanPesan(`Berhasil menarik ${formatRp(nominalTarik)} dari tabungan ke dompet.`, "success");
  updateRingkasan();
}

function tarikSemuaTabungan() {
  if (saldoTabungan <= 0) {
    tampilkanPesan("Saldo tabungan saat ini masih Rp 0.", "error");
    return;
  }

  if (confirm(`Tarik seluruh saldo tabungan (${formatRp(saldoTabungan)}) ke dompet?`)) {
    const jumlahDitarik = saldoTabungan;
    saldoTabungan = 0;
    localStorage.setItem("saldoTabungan", "0");
    const inputEl = document.getElementById("add-goal");
    if (inputEl) inputEl.value = "";
    tampilkanPesan(`Berhasil menarik seluruh tabungan (${formatRp(jumlahDitarik)}) ke dompet.`, "success");
    updateRingkasan();
  }
}

function tambahTransaksi() {
  const tanggal = document.getElementById("input-tanggal").value;
  const tipe = document.getElementById("input-tipe").value;
  const kategori = document.getElementById("input-kategori").value;
  const keterangan = document.getElementById("input-keterangan").value.trim();
  const nominalVal = document.getElementById("input-nominal").value;

  if (!keterangan) {
    tampilkanPesan("Keterangan transaksi tidak boleh kosong.", "error");
    document.getElementById("input-keterangan").focus();
    return;
  }

  const nominal = parseInt(nominalVal, 10);
  if (isNaN(nominal) || nominal <= 0) {
    tampilkanPesan("Masukkan nominal yang valid dan lebih dari 0.", "error");
    document.getElementById("input-nominal").focus();
    return;
  }

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const tglDefault = `${yyyy}-${mm}-${dd}`;

  const dataBaru = {
    id: Date.now(),
    tanggal: tanggal || tglDefault,
    tipe,
    kategori,
    keterangan,
    nominal,
  };

  daftarTransaksi.push(dataBaru);
  localStorage.setItem("dataKeuangan", JSON.stringify(daftarTransaksi));

  sessionStorage.setItem(
    "flashMessage",
    JSON.stringify({ pesan: "Transaksi berhasil disimpan.", tipe: "success" })
  );
  navigasiDenganAnimasi("riwayat.html");
}

function hapusTransaksi(id) {
  if (confirm("Yakin ingin menghapus catatan transaksi ini?")) {
    daftarTransaksi = daftarTransaksi.filter((item) => item.id !== id);
    localStorage.setItem("dataKeuangan", JSON.stringify(daftarTransaksi));
    isiOpsiBulan();
    tampilkanTabel();
    updateRingkasan();
    tampilkanPesan("Transaksi berhasil dihapus.", "success");
  }
}

function hitungSaldoDompet() {
  let totalMasuk = 0;
  let totalKeluar = 0;
  daftarTransaksi.forEach((item) => {
    if (item.tipe === "pemasukan") totalMasuk += Number(item.nominal) || 0;
    else totalKeluar += Number(item.nominal) || 0;
  });
  return totalMasuk - totalKeluar - saldoTabungan;
}

// ==========================================
// 4. FUNGSI TAMPILAN PER HALAMAN
// ==========================================
function tampilkanBannerGantiBulan() {
  const banner = document.getElementById("banner-ganti-bulan");
  if (!banner) return;

  const raw = localStorage.getItem("notifikasiGantiBulan");
  if (!raw) {
    banner.classList.remove("show");
    return;
  }

  try {
    const info = JSON.parse(raw);
    if (!info || !info.dariBulan) return;

    document.getElementById("banner-ganti-bulan-judul").textContent =
      `Pergantian Bulan: ${formatBulanTampilan(info.dariBulan)} → ${formatBulanTampilan(info.keBulan)}`;
    document.getElementById("banner-ganti-bulan-sub").textContent =
      `Rekap ${formatBulanTampilan(info.dariBulan)} telah dijumlahkan dan anggaran bulanan otomatis direset ke Rp 0.`;

    const masukEl = document.getElementById("rekap-lalu-pemasukan");
    const keluarEl = document.getElementById("rekap-lalu-pengeluaran");
    const selisihEl = document.getElementById("rekap-lalu-selisih");
    const budgetEl = document.getElementById("rekap-lalu-budget");

    masukEl.textContent = `+ ${formatRp(info.totalPenambahan || 0)}`;
    keluarEl.textContent = `- ${formatRp(info.totalPengeluaran || 0)}`;

    const selisih = Number(info.selisih) || 0;
    selisihEl.textContent = `${selisih >= 0 ? "+" : "-"} ${formatRp(Math.abs(selisih))}`;
    selisihEl.className = `monthly-stat-value ${selisih >= 0 ? "text-green" : "text-red"}`;

    const anggaranLalu = Number(info.anggaranSebelumnya) || 0;
    budgetEl.textContent = anggaranLalu > 0 ? formatRp(anggaranLalu) : "Belum diatur";

    banner.classList.add("show");
  } catch (e) {
    banner.classList.remove("show");
  }
}

function tutupBannerGantiBulan() {
  localStorage.removeItem("notifikasiGantiBulan");
  const banner = document.getElementById("banner-ganti-bulan");
  if (banner) {
    banner.classList.remove("show");
  }
}

function isiOpsiBulan() {
  const daftarBulan = dapatkanDaftarBulanTersedia();
  const bulanSekarang = dapatkanBulanSekarang();

  const selectRingkasan = document.getElementById("ringkasan-pilih-bulan");
  if (selectRingkasan) {
    const nilaiSebelumnya = selectRingkasan.value;
    selectRingkasan.innerHTML = "";
    daftarBulan.forEach((bulan) => {
      const opt = document.createElement("option");
      opt.value = bulan;
      opt.textContent =
        bulan === bulanSekarang
          ? `${formatBulanTampilan(bulan)} (Aktif)`
          : formatBulanTampilan(bulan);
      selectRingkasan.appendChild(opt);
    });
    selectRingkasan.value = daftarBulan.includes(nilaiSebelumnya)
      ? nilaiSebelumnya
      : bulanSekarang;
    if (selectRingkasan.dataset.customized === "true") {
      refreshCustomSelect("ringkasan-pilih-bulan");
    }
  }

  const selectFilter = document.getElementById("filter-bulan");
  if (selectFilter) {
    const nilaiSebelumnya = selectFilter.value;
    selectFilter.innerHTML = "";

    const optSemua = document.createElement("option");
    optSemua.value = "semua";
    optSemua.textContent = "Semua Bulan";
    selectFilter.appendChild(optSemua);

    daftarBulan.forEach((bulan) => {
      const opt = document.createElement("option");
      opt.value = bulan;
      opt.textContent =
        bulan === bulanSekarang
          ? `${formatBulanTampilan(bulan)} (Aktif)`
          : formatBulanTampilan(bulan);
      selectFilter.appendChild(opt);
    });

    selectFilter.value =
      nilaiSebelumnya === "semua" || daftarBulan.includes(nilaiSebelumnya)
        ? nilaiSebelumnya
        : "semua";
    if (selectFilter.dataset.customized === "true") {
      refreshCustomSelect("filter-bulan");
    }
  }
}

function tampilkanRingkasanBulanTerpilih() {
  const selectEl = document.getElementById("ringkasan-pilih-bulan");
  if (!selectEl) return;

  const bulanDipilih = selectEl.value || dapatkanBulanSekarang();
  const bulanSekarang = dapatkanBulanSekarang();
  const rekap = muatRekapBulanan();
  const ringkasan = hitungRingkasanBulan(bulanDipilih);

  const masukEl = document.getElementById("ringkasan-bulan-pemasukan");
  const keluarEl = document.getElementById("ringkasan-bulan-pengeluaran");
  const selisihEl = document.getElementById("ringkasan-bulan-selisih");
  const budgetEl = document.getElementById("ringkasan-bulan-budget");

  if (masukEl) masukEl.textContent = `+ ${formatRp(ringkasan.totalPenambahan)}`;
  if (keluarEl) keluarEl.textContent = `- ${formatRp(ringkasan.totalPengeluaran)}`;
  if (selisihEl) {
    const s = ringkasan.selisih;
    selisihEl.textContent = `${s >= 0 ? "+" : "-"} ${formatRp(Math.abs(s))}`;
    selisihEl.className = `monthly-stat-value ${s >= 0 ? "text-green" : "text-red"}`;
  }
  if (budgetEl) {
    if (bulanDipilih === bulanSekarang) {
      budgetEl.textContent = budgetBulanan > 0 ? formatRp(budgetBulanan) : "Belum diatur";
    } else {
      const arsipBudget = rekap[bulanDipilih] ? Number(rekap[bulanDipilih].anggaran) || 0 : 0;
      budgetEl.textContent = arsipBudget > 0 ? `${formatRp(arsipBudget)} (Direset)` : "Tidak ada arsip";
    }
  }
}

function updateRingkasan() {
  const bulanSekarang = dapatkanBulanSekarang();
  const ringkasanBulanIni = hitungRingkasanBulan(bulanSekarang);
  const totalKeluar = ringkasanBulanIni.totalPengeluaran;
  const totalMasuk = ringkasanBulanIni.totalPenambahan;
  const sisaDompet = hitungSaldoDompet();

  const periodeBadge = document.getElementById("periode-bulan-aktif");
  if (periodeBadge) {
    periodeBadge.textContent = `Periode: ${formatBulanTampilan(bulanSekarang)}`;
  }

  // Ringkasan di index.html
  const saldoDompetEl = document.getElementById("saldo-dompet");
  if (saldoDompetEl) {
    saldoDompetEl.textContent = formatRp(sisaDompet);
    saldoDompetEl.className = sisaDompet < 0 ? "card-value text-red" : "card-value text-green";
    document.getElementById("saldo-tabungan").textContent = formatRp(saldoTabungan);
    document.getElementById("total-pengeluaran").textContent = formatRp(totalKeluar);

    const infoMasukEl = document.getElementById("info-pemasukan-bulan-ini");
    if (infoMasukEl) {
      infoMasukEl.textContent = `Penambahan bulan ini: +${formatRp(totalMasuk)}`;
    }

    const sisaBudget = budgetBulanan - totalKeluar;
    document.getElementById("budget-text").textContent =
      `${formatRp(totalKeluar)} / ${formatRp(budgetBulanan)}`;

    const sisaBudgetEl = document.getElementById("sisa-budget");
    const budgetBarEl = document.getElementById("budget-bar");

    if (budgetBulanan > 0) {
      const persen = (totalKeluar / budgetBulanan) * 100;
      budgetBarEl.style.width = Math.min(persen, 100) + "%";
      if (sisaBudget < 0) {
        sisaBudgetEl.textContent = "Melebihi: " + formatRp(Math.abs(sisaBudget));
        sisaBudgetEl.className = "card-value text-red";
        budgetBarEl.style.background = "#e11d48";
      } else {
        sisaBudgetEl.textContent = "Sisa: " + formatRp(sisaBudget);
        sisaBudgetEl.className = "card-value text-green";
        budgetBarEl.style.background = persen > 80 ? "#f59e0b" : "#10b981";
      }
    } else {
      sisaBudgetEl.textContent = "Belum diatur";
      sisaBudgetEl.className = "card-value";
      budgetBarEl.style.width = "0%";
      budgetBarEl.style.background = "#10b981";
    }
  }

  tampilkanRingkasanBulanTerpilih();
  tampilkanRekapBulanan();

  // Ringkasan di rencana.html
  const rencanaDompetEl = document.getElementById("rencana-saldo-dompet");
  if (rencanaDompetEl) {
    rencanaDompetEl.textContent = formatRp(sisaDompet);
    rencanaDompetEl.className = sisaDompet < 0 ? "card-value text-red" : "card-value text-green";
    document.getElementById("rencana-saldo-tabungan").textContent = formatRp(saldoTabungan);
    document.getElementById("rencana-budget-saat-ini").textContent =
      budgetBulanan > 0 ? formatRp(budgetBulanan) : "Belum diatur";
    const rencanaPeriodeEl = document.getElementById("rencana-periode-bulan");
    if (rencanaPeriodeEl) {
      rencanaPeriodeEl.textContent = `Periode: ${formatBulanTampilan(bulanSekarang)} (reset tiap ganti bulan)`;
    }
  }
}

function gantiFilterBulan() {
  tampilkanTabel();
}

function tampilkanRekapBulanan() {
  const tbody = document.getElementById("tabel-rekap-bulanan");
  if (!tbody) return;

  tbody.innerHTML = "";
  const daftarBulan = dapatkanDaftarBulanTersedia();
  const bulanSekarang = dapatkanBulanSekarang();
  const rekap = muatRekapBulanan();

  if (daftarBulan.length === 0) {
    const trKosong = document.createElement("tr");
    const tdKosong = document.createElement("td");
    tdKosong.colSpan = 6;
    tdKosong.className = "table-empty";
    tdKosong.textContent = "Belum ada data rekap bulanan.";
    trKosong.appendChild(tdKosong);
    tbody.appendChild(trKosong);
    return;
  }

  daftarBulan.forEach((bulan) => {
    const tr = document.createElement("tr");
    const ringkasan = hitungRingkasanBulan(bulan);
    const isAktif = bulan === bulanSekarang;

    const tdBulan = document.createElement("td");
    tdBulan.style.fontWeight = "600";
    tdBulan.textContent = formatBulanTampilan(bulan);

    const tdMasuk = document.createElement("td");
    tdMasuk.className = "text-right nominal-masuk";
    tdMasuk.textContent = `+ ${formatRp(ringkasan.totalPenambahan)}`;

    const tdKeluar = document.createElement("td");
    tdKeluar.className = "text-right nominal-keluar";
    tdKeluar.textContent = `- ${formatRp(ringkasan.totalPengeluaran)}`;

    const tdSelisih = document.createElement("td");
    const s = ringkasan.selisih;
    tdSelisih.className = `text-right ${s >= 0 ? "nominal-masuk" : "nominal-keluar"}`;
    tdSelisih.textContent = `${s >= 0 ? "+" : "-"} ${formatRp(Math.abs(s))}`;

    const tdBudget = document.createElement("td");
    tdBudget.className = "text-right";
    if (isAktif) {
      tdBudget.textContent = budgetBulanan > 0 ? formatRp(budgetBulanan) : "Belum diatur";
    } else {
      const arsipBudget = rekap[bulan] ? Number(rekap[bulan].anggaran) || 0 : 0;
      tdBudget.textContent = arsipBudget > 0 ? formatRp(arsipBudget) : "-";
    }

    const tdStatus = document.createElement("td");
    tdStatus.className = "text-center";
    const badge = document.createElement("span");
    badge.className = isAktif ? "badge-status-aktif" : "badge-status-selesai";
    badge.textContent = isAktif ? "Bulan Aktif" : "Selesai & Direset";
    tdStatus.appendChild(badge);

    tr.appendChild(tdBulan);
    tr.appendChild(tdMasuk);
    tr.appendChild(tdKeluar);
    tr.appendChild(tdSelisih);
    tr.appendChild(tdBudget);
    tr.appendChild(tdStatus);
    tbody.appendChild(tr);
  });
}

function tampilkanTabel() {
  const tbody = document.getElementById("tabel-transaksi");
  if (!tbody) return;

  tbody.innerHTML = "";

  const filterEl = document.getElementById("filter-tipe");
  const filterTipe = filterEl ? filterEl.value : "semua";

  const filterBulanEl = document.getElementById("filter-bulan");
  const filterBulan = filterBulanEl ? filterBulanEl.value : "semua";

  // Perbarui ringkasan penambahan & pengeluaran sesuai bulan yang dipilih di riwayat
  const riwayatMasukEl = document.getElementById("riwayat-total-pemasukan");
  if (riwayatMasukEl) {
    const ringkasan = hitungRingkasanBulan(filterBulan);
    riwayatMasukEl.textContent = `+ ${formatRp(ringkasan.totalPenambahan)}`;
    document.getElementById("riwayat-total-pengeluaran").textContent =
      `- ${formatRp(ringkasan.totalPengeluaran)}`;

    const selisihEl = document.getElementById("riwayat-selisih");
    const s = ringkasan.selisih;
    selisihEl.textContent = `${s >= 0 ? "+" : "-"} ${formatRp(Math.abs(s))}`;
    selisihEl.className = `monthly-stat-value ${s >= 0 ? "text-green" : "text-red"}`;

    const budgetEl = document.getElementById("riwayat-budget-bulan");
    if (budgetEl) {
      if (filterBulan === "semua") {
        budgetEl.textContent = budgetBulanan > 0 ? `${formatRp(budgetBulanan)} (Aktif)` : "Belum diatur";
      } else if (filterBulan === dapatkanBulanSekarang()) {
        budgetEl.textContent = budgetBulanan > 0 ? formatRp(budgetBulanan) : "Belum diatur";
      } else {
        const rekap = muatRekapBulanan();
        const arsipBudget = rekap[filterBulan] ? Number(rekap[filterBulan].anggaran) || 0 : 0;
        budgetEl.textContent = arsipBudget > 0 ? `${formatRp(arsipBudget)} (Direset)` : "-";
      }
    }
  }

  const transaksiTerurut = [...daftarTransaksi]
    .filter((item) => {
      const cocokTipe = filterTipe === "semua" || item.tipe === filterTipe;
      const cocokBulan =
        filterBulan === "semua" || (item.tanggal && item.tanggal.startsWith(filterBulan));
      return cocokTipe && cocokBulan;
    })
    .sort((a, b) => {
      if (b.tanggal && a.tanggal && b.tanggal !== a.tanggal) {
        return b.tanggal.localeCompare(a.tanggal);
      }
      return (b.id || 0) - (a.id || 0);
    });

  if (transaksiTerurut.length === 0) {
    const trKosong = document.createElement("tr");
    const tdKosong = document.createElement("td");
    tdKosong.colSpan = 5;
    tdKosong.className = "table-empty";

    const teksKosong = document.createTextNode(
      filterTipe === "semua"
        ? "Belum ada riwayat transaksi. "
        : "Tidak ada transaksi untuk filter ini. "
    );
    tdKosong.appendChild(teksKosong);

    const linkTambah = document.createElement("a");
    linkTambah.href = "transaksi.html";
    linkTambah.className = "btn-link-inline";
    linkTambah.textContent = "Tambah transaksi baru";
    tdKosong.appendChild(linkTambah);

    trKosong.appendChild(tdKosong);
    tbody.appendChild(trKosong);
    return;
  }

  const isDashboard = Boolean(document.getElementById("saldo-dompet"));
  const dataDitampilkan = isDashboard ? transaksiTerurut.slice(0, 5) : transaksiTerurut;

  dataDitampilkan.forEach((item) => {
    const tr = document.createElement("tr");

    const tdTanggal = document.createElement("td");
    tdTanggal.className = "td-date";
    tdTanggal.textContent = formatTanggalTampilan(item.tanggal);

    const tdKategori = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge-kategori";
    badge.textContent = item.kategori || "-";
    tdKategori.appendChild(badge);

    const tdKeterangan = document.createElement("td");
    tdKeterangan.textContent = item.keterangan || "-";

    const tdNominal = document.createElement("td");
    const isMasuk = item.tipe === "pemasukan";
    tdNominal.className = `text-right ${isMasuk ? "nominal-masuk" : "nominal-keluar"}`;
    tdNominal.textContent = `${isMasuk ? "+" : "-"} ${formatRp(Number(item.nominal) || 0)}`;

    const tdAksi = document.createElement("td");
    tdAksi.className = "text-center";
    const btnHapus = document.createElement("button");
    btnHapus.type = "button";
    btnHapus.className = "btn-hapus";
    btnHapus.textContent = "Hapus";
    btnHapus.title = "Hapus catatan transaksi ini";
    btnHapus.addEventListener("click", () => hapusTransaksi(item.id));
    tdAksi.appendChild(btnHapus);

    tr.appendChild(tdTanggal);
    tr.appendChild(tdKategori);
    tr.appendChild(tdKeterangan);
    tr.appendChild(tdNominal);
    tr.appendChild(tdAksi);
    tbody.appendChild(tr);
  });
}

function resetData() {
  const yakin = confirm(
    "PERINGATAN!\n\nApakah kamu yakin ingin menghapus semua data transaksi, anggaran, dan tabungan?"
  );
  if (yakin) {
    localStorage.removeItem("dataKeuangan");
    localStorage.removeItem("budgetBulanan");
    localStorage.removeItem("saldoTabungan");
    localStorage.removeItem("rekapBulanan");
    localStorage.removeItem("notifikasiGantiBulan");
    localStorage.setItem("bulanAktif", dapatkanBulanSekarang());
    sessionStorage.setItem(
      "flashMessage",
      JSON.stringify({ pesan: "Semua data keuangan berhasil direset.", tipe: "success" })
    );
    location.reload();
  }
}

function updateNamaPengguna() {
  const el = document.getElementById("nama-pengguna-teks");
  if (!el) return;

  const dataAkun = localStorage.getItem("akunPengguna");
  if (dataAkun) {
    try {
      const parsed = JSON.parse(dataAkun);
      if (parsed && parsed.username) {
        el.textContent = parsed.username.charAt(0).toUpperCase() + parsed.username.slice(1);
        return;
      }
    } catch (e) {
      // Gunakan fallback jika data akun tidak valid
    }
  }
  el.textContent = "Sobat";
}

// ==========================================
// 5. ANIMASI DROPDOWN & TRANSISI HALAMAN
// ==========================================
function toggleMobileMenu() {
  const menu = document.getElementById("mobile-menu");
  const btn = document.querySelector(".nav-hamburger");
  if (!menu) return;

  const terbuka = menu.classList.toggle("show");
  if (btn) {
    btn.classList.toggle("is-open", terbuka);
    btn.setAttribute("aria-expanded", String(terbuka));
  }
}

function tutupMobileMenu() {
  const menu = document.getElementById("mobile-menu");
  const btn = document.querySelector(".nav-hamburger");
  if (menu) menu.classList.remove("show");
  if (btn) {
    btn.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
  }
}

function tutupSemuaCustomSelect(kecualiWrap = null) {
  document.querySelectorAll(".custom-select.open").forEach((wrap) => {
    if (wrap !== kecualiWrap) {
      wrap.classList.remove("open");
      const trigger = wrap.querySelector(".custom-select-trigger");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    }
  });
}

function buatChevronSvg() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("class", "custom-select-chevron");
  svg.setAttribute("aria-hidden", "true");

  const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  polyline.setAttribute("points", "6 9 12 15 18 9");
  svg.appendChild(polyline);
  return svg;
}

function refreshCustomSelect(selectId) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const wrap = document.querySelector(`.custom-select[data-for="${selectId}"]`);
  if (!wrap) return;

  const labelEl = wrap.querySelector(".custom-select-label");
  const menu = wrap.querySelector(".custom-select-menu");
  const selectedOpt = select.options[select.selectedIndex];
  if (labelEl) {
    labelEl.textContent = selectedOpt ? selectedOpt.textContent : "";
  }
  if (!menu) return;

  menu.innerHTML = "";
  Array.from(select.options).forEach((opt) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "custom-select-option";
    if (opt.value === select.value) {
      item.classList.add("selected");
    }
    item.textContent = opt.textContent;
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      if (select.value !== opt.value) {
        select.value = opt.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      refreshCustomSelect(selectId);
      wrap.classList.remove("open");
      const trigger = wrap.querySelector(".custom-select-trigger");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
    menu.appendChild(item);
  });
}

function initCustomSelects() {
  const selects = document.querySelectorAll("select");
  selects.forEach((select) => {
    if (!select.id || select.dataset.customized === "true") return;
    select.dataset.customized = "true";

    const wrap = document.createElement("div");
    wrap.className = "custom-select";
    if (select.classList.contains("filter-select")) {
      wrap.classList.add("filter-select-wrap");
    }
    wrap.dataset.for = select.id;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "custom-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    if (select.getAttribute("aria-label")) {
      trigger.setAttribute("aria-label", select.getAttribute("aria-label"));
    }

    const labelSpan = document.createElement("span");
    labelSpan.className = "custom-select-label";
    trigger.appendChild(labelSpan);
    trigger.appendChild(buatChevronSvg());

    const menu = document.createElement("div");
    menu.className = "custom-select-menu";
    menu.setAttribute("role", "listbox");

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const akanBuka = !wrap.classList.contains("open");
      tutupSemuaCustomSelect(wrap);
      tutupMobileMenu();
      wrap.classList.toggle("open", akanBuka);
      trigger.setAttribute("aria-expanded", String(akanBuka));
    });

    select.parentNode.insertBefore(wrap, select.nextSibling);
    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    select.classList.add("native-select-hidden");
    select.tabIndex = -1;

    refreshCustomSelect(select.id);
  });
}

const URUTAN_HALAMAN = ["index.html", "transaksi.html", "rencana.html", "riwayat.html"];

function indeksHalaman(url) {
  const nama = (url.split("?")[0].split("#")[0].split("/").pop() || "index.html").toLowerCase();
  return URUTAN_HALAMAN.indexOf(nama);
}

function simpanArahTransisi(arah) {
  try {
    sessionStorage.setItem("arahTransisi", arah);
  } catch (e) {}
}

function navigasiDenganAnimasi(urlTujuan) {
  const mainContent = document.querySelector(".main-content");
  tutupMobileMenu();
  tutupSemuaCustomSelect();

  const dari = indeksHalaman(window.location.pathname);
  const ke = indeksHalaman(urlTujuan);
  const arah = ke !== -1 && dari !== -1 && ke < dari ? "mundur" : "maju";
  simpanArahTransisi(arah);

  if (!mainContent || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.location.href = urlTujuan;
    return;
  }

  mainContent.classList.remove("page-leaving", "page-leaving-back");
  void mainContent.offsetWidth;
  mainContent.classList.add(arah === "mundur" ? "page-leaving-back" : "page-leaving");
  setTimeout(() => {
    window.location.href = urlTujuan;
  }, 360);
}

function initTilt3D() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll(".dashboard-grid .card, .quick-action-card").forEach((el) => {
    el.classList.add("tilt-3d");
    const kuat = el.classList.contains("card-featured") ? 10 : 6;
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - 0.5) * kuat * 2}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * kuat * 2}deg`);
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.classList.add("is-tilting");
    });
    el.addEventListener("mouseleave", () => {
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--rx", "0deg");
      el.classList.remove("is-tilting");
    });
  });
}

function initAnimasiTransisiHalaman() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    if (link.target && link.target !== "_self") return;

    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:")) {
      return;
    }

    e.preventDefault();

    if (link.classList.contains("nav-link")) {
      document.querySelectorAll(".nav-link").forEach((el) => el.classList.remove("active"));
      link.classList.add("active");
    } else if (link.classList.contains("mobile-nav-link")) {
      document.querySelectorAll(".mobile-nav-link").forEach((el) => el.classList.remove("active"));
      link.classList.add("active");
    }

    navigasiDenganAnimasi(link.href);
  });

  window.addEventListener("pageshow", () => {
    const mainContent = document.querySelector(".main-content");
    if (mainContent) {
      mainContent.classList.remove("page-leaving", "page-leaving-back");
    }
  });
}

document.addEventListener("click", (e) => {
  const navbar = document.querySelector(".devstudio-navbar");
  if (navbar && !navbar.contains(e.target)) {
    tutupMobileMenu();
  }
  if (!e.target.closest(".custom-select")) {
    tutupSemuaCustomSelect();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    tutupMobileMenu();
    tutupSemuaCustomSelect();
  }
});

// Inisialisasi halaman
cekPergantianBulan();
aturDefaultTanggal();
perbaruiOpsiKategori();
isiOpsiBulan();
initCustomSelects();
tampilkanBannerGantiBulan();
updateRingkasan();
tampilkanTabel();
updateNamaPengguna();
tampilkanFlashPesan();
initAnimasiTransisiHalaman();
initTilt3D();
