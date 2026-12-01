// ==========================================
// 1. AUTENTIKASI & LOGOUT
// ==========================================
if (localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "login.html";
}

function logout() {
  if (confirm("Apakah kamu yakin ingin keluar dari akun?")) {
    localStorage.removeItem("isLoggedIn");
    window.location.href = "login.html";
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
function updateRingkasan() {
  const totalKeluar = daftarTransaksi
    .filter((t) => t.tipe === "pengeluaran")
    .reduce((a, b) => a + (Number(b.nominal) || 0), 0);
  const sisaDompet = hitungSaldoDompet();

  // Ringkasan di index.html
  const saldoDompetEl = document.getElementById("saldo-dompet");
  if (saldoDompetEl) {
    saldoDompetEl.textContent = formatRp(sisaDompet);
    saldoDompetEl.className = sisaDompet < 0 ? "card-value text-red" : "card-value text-green";
    document.getElementById("saldo-tabungan").textContent = formatRp(saldoTabungan);
    document.getElementById("total-pengeluaran").textContent = formatRp(totalKeluar);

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

  // Ringkasan di rencana.html
  const rencanaDompetEl = document.getElementById("rencana-saldo-dompet");
  if (rencanaDompetEl) {
    rencanaDompetEl.textContent = formatRp(sisaDompet);
    rencanaDompetEl.className = sisaDompet < 0 ? "card-value text-red" : "card-value text-green";
    document.getElementById("rencana-saldo-tabungan").textContent = formatRp(saldoTabungan);
    document.getElementById("rencana-budget-saat-ini").textContent =
      budgetBulanan > 0 ? formatRp(budgetBulanan) : "Belum diatur";
  }
}

function tampilkanTabel() {
  const tbody = document.getElementById("tabel-transaksi");
  if (!tbody) return;

  tbody.innerHTML = "";

  const filterEl = document.getElementById("filter-tipe");
  const filterTipe = filterEl ? filterEl.value : "semua";

  const transaksiTerurut = [...daftarTransaksi]
    .filter((item) => filterTipe === "semua" || item.tipe === filterTipe)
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

function navigasiDenganAnimasi(urlTujuan) {
  const mainContent = document.querySelector(".main-content");
  tutupMobileMenu();
  tutupSemuaCustomSelect();

  if (!mainContent) {
    window.location.href = urlTujuan;
    return;
  }

  mainContent.classList.add("page-leaving");
  setTimeout(() => {
    window.location.href = urlTujuan;
  }, 150);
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
      mainContent.classList.remove("page-leaving");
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
aturDefaultTanggal();
perbaruiOpsiKategori();
initCustomSelects();
updateRingkasan();
tampilkanTabel();
updateNamaPengguna();
tampilkanFlashPesan();
initAnimasiTransisiHalaman();
